// Device Management API Routes
// GET /api/devices - List user devices with filtering and pagination
// POST /api/devices - Add new smart device to user's account

import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth';
import { prisma } from '@/lib/database';
import { 
  DeviceValidator, 
  DeviceStatsCalculator, 
  DeviceHelper,
  DeviceSimulator 
} from '@/lib/device-utils';
import {
  CreateDeviceRequest,
  DeviceListResponse,
  DeviceResponse,
  SmartDevice,
  DeviceType
} from '@/types/device';

// GET /api/devices - List user devices
export const GET = withAuth(async (request: NextRequest, user) => {
  try {
    const { searchParams } = new URL(request.url);
    
    // Query parameters
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);
    const type = searchParams.get('type') as DeviceType;
    const room = searchParams.get('room');
    const isOnline = searchParams.get('online');
    const search = searchParams.get('search');
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = searchParams.get('sortOrder') || 'desc';
    
    // Build where clause
  const where: Record<string, unknown> = {
      userId: user.id
    };
    
    if (type) {
      where.type = type;
    }
    
    if (room) {
      where.room = room;
    }
    
    if (isOnline !== null && isOnline !== undefined) {
      where.isOnline = isOnline === 'true';
    }
    
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { brand: { contains: search, mode: 'insensitive' } },
        { model: { contains: search, mode: 'insensitive' } },
        { room: { contains: search, mode: 'insensitive' } }
      ];
    }
    
    // Build orderBy clause
  const orderBy: Record<string, string> = {};
    orderBy[sortBy] = sortOrder;
    
    // Execute queries
    const [devices, total, stats] = await Promise.all([
      prisma.smartDevice.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.smartDevice.count({ where }),
      DeviceStatsCalculator.calculateDeviceStats(user.id)
    ]);
    
    // Format devices for response
    const formattedDevices: SmartDevice[] = devices.map(device => {
      const formatted = DeviceHelper.formatDeviceForResponse(device);
      
      // Add real-time state simulation for online devices
      if (formatted.isOnline) {
        const realtimeState = DeviceSimulator.simulateRealtimeState(formatted);
        formatted.currentState = realtimeState;
        formatted.lastSeen = realtimeState.lastSeen;
        formatted.signalStrength = realtimeState.signalStrength;
        formatted.batteryLevel = realtimeState.batteryLevel;
      }
      
      return formatted;
    });
    
    const response: DeviceListResponse = {
      devices: formattedDevices,
      total,
      page,
      limit,
      stats
    };
    
    return NextResponse.json(response);
    
  } catch (error) {
    console.error('Get devices error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch devices' },
      { status: 500 }
    );
  }
});

// POST /api/devices - Add new device
export const POST = withAuth(async (request: NextRequest, user) => {
  try {
    const body = await request.json();
    const deviceData = body as CreateDeviceRequest;
    
    // Validate device data
    const validation = DeviceValidator.validateCreateRequest(deviceData);
    if (!validation.valid) {
      return NextResponse.json(
        { 
          error: 'Validation failed', 
          details: validation.errors 
        },
        { status: 400 }
      );
    }
    
    // Merge with defaults for device type
    const deviceWithDefaults = DeviceHelper.mergeWithDefaults(deviceData);
    
    // Generate device ID if not provided
    const finalDeviceData = {
      ...deviceWithDefaults,
      deviceId: deviceWithDefaults.deviceId || DeviceHelper.generateDeviceId()
    };
    
    // Check if device with same deviceId already exists for this user
    if (finalDeviceData.deviceId) {
      const existingDevice = await prisma.smartDevice.findFirst({
        where: {
          userId: user.id,
          deviceId: finalDeviceData.deviceId
        }
      });
      
      if (existingDevice) {
        return NextResponse.json(
          { error: 'Device with this device ID already exists' },
          { status: 409 }
        );
      }
    }
    
    // Create device in database
    const createdDevice = await prisma.smartDevice.create({
      data: {
        userId: user.id,
        name: finalDeviceData.name,
        type: finalDeviceData.type,
        brand: finalDeviceData.brand,
        model: finalDeviceData.model,
        room: finalDeviceData.room,
        deviceId: finalDeviceData.deviceId,
        platform: finalDeviceData.platform,
        powerConsumption: finalDeviceData.powerConsumption || 0,
        energyEfficiency: finalDeviceData.energyEfficiency || 75,
        isOnline: true, // New devices start online
        platformData: {}
      }
    });
    
    // Format device for response
    const formattedDevice = DeviceHelper.formatDeviceForResponse(createdDevice);
    
    // Add initial real-time state
    const initialState = DeviceSimulator.simulateRealtimeState(formattedDevice);
    formattedDevice.currentState = initialState;
    formattedDevice.lastSeen = initialState.lastSeen;
    formattedDevice.signalStrength = initialState.signalStrength;
    formattedDevice.batteryLevel = initialState.batteryLevel;
    
    // Generate initial energy reading
    const energyReading = DeviceSimulator.generateEnergyReading(
      formattedDevice, 
      initialState
    );
    
    // Save initial energy reading
    await prisma.energyReading.create({
      data: {
        ...energyReading,
        id: undefined // Let Prisma generate the ID
      }
    });
    
    // Log device creation action
    await prisma.deviceAction.create({
      data: {
        userId: user.id,
        deviceId: createdDevice.id,
        actionType: 'device_added',
        actionData: {
          deviceType: createdDevice.type,
          deviceName: createdDevice.name
        },
        triggeredBy: 'user',
        executedAt: new Date()
      }
    });
    
    const response: DeviceResponse = {
      device: formattedDevice
    };
    
    return NextResponse.json(response, { status: 201 });
    
  } catch (error) {
    console.error('Create device error:', error);
    
    // Handle unique constraint errors
    if (error instanceof Error && error.message.includes('Unique constraint')) {
      return NextResponse.json(
        { error: 'Device with this name or device ID already exists' },
        { status: 409 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to create device' },
      { status: 500 }
    );
  }
});