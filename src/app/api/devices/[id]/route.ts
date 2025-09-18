// Individual Device API Routes
// GET /api/devices/[id] - Get device details with energy stats and recent actions
// PUT /api/devices/[id] - Update device settings and configuration
// DELETE /api/devices/[id] - Delete device (bonus)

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
  UpdateDeviceRequest,
  DeviceResponse,
  SmartDevice,
  EnergyStats,
  DeviceAction
} from '@/types/device';

// GET /api/devices/[id] - Get device details
export const GET = withAuth(async (request: NextRequest, user, { params }) => {
  try {
    const deviceId = params.id as string;
    
    if (!deviceId) {
      return NextResponse.json(
        { error: 'Device ID is required' },
        { status: 400 }
      );
    }
    
    // Find device
    const device = await prisma.smartDevice.findUnique({
      where: { id: deviceId }
    });
    
    if (!device) {
      return NextResponse.json(
        { error: 'Device not found' },
        { status: 404 }
      );
    }
    
    // Check ownership
    const formattedDevice = DeviceHelper.formatDeviceForResponse(device);
    if (!DeviceHelper.isValidDeviceOwner(formattedDevice, user.id)) {
      return NextResponse.json(
        { error: 'Device not found' },
        { status: 404 }
      );
    }
    
    // Get query parameters
    const { searchParams } = new URL(request.url);
    const includeEnergy = searchParams.get('includeEnergy') === 'true';
    const includeActions = searchParams.get('includeActions') === 'true';
    const energyPeriod = (searchParams.get('energyPeriod') || 'day') as 'hour' | 'day' | 'week' | 'month';
    const actionsLimit = Math.min(parseInt(searchParams.get('actionsLimit') || '10'), 50);
    
    // Add real-time state simulation for online devices
    if (formattedDevice.isOnline) {
      const realtimeState = DeviceSimulator.simulateRealtimeState(formattedDevice);
      formattedDevice.currentState = realtimeState;
      formattedDevice.lastSeen = realtimeState.lastSeen;
      formattedDevice.signalStrength = realtimeState.signalStrength;
      formattedDevice.batteryLevel = realtimeState.batteryLevel;
    }
    
    // Build response
    const response: DeviceResponse = {
      device: formattedDevice
    };
    
    // Include energy stats if requested
    if (includeEnergy) {
      try {
        const energyStats = await DeviceStatsCalculator.calculateEnergyStats(deviceId, energyPeriod);
        response.energyStats = energyStats;
      } catch (error) {
        console.error('Failed to calculate energy stats:', error);
        // Continue without energy stats rather than failing the whole request
      }
    }
    
    // Include recent actions if requested
    if (includeActions) {
      try {
        const recentActions = await prisma.deviceAction.findMany({
          where: { deviceId },
          orderBy: { executedAt: 'desc' },
          take: actionsLimit
        });
        
        response.recentActions = recentActions as DeviceAction[];
      } catch (error) {
        console.error('Failed to fetch recent actions:', error);
        // Continue without actions rather than failing the whole request
      }
    }
    
    return NextResponse.json({
      success: true,
      data: response
    });
    
  } catch (error) {
    console.error('Get device details error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch device details' },
      { status: 500 }
    );
  }
});

// PUT /api/devices/[id] - Update device
export const PUT = withAuth(async (request: NextRequest, user, { params }) => {
  try {
    const deviceId = params.id as string;
    
    if (!deviceId) {
      return NextResponse.json(
        { error: 'Device ID is required' },
        { status: 400 }
      );
    }
    
    const body = await request.json();
    const updateData = body as UpdateDeviceRequest;
    
    // Validate update data
    const validation = DeviceValidator.validateUpdateRequest(updateData);
    if (!validation.valid) {
      return NextResponse.json(
        { 
          error: 'Validation failed', 
          details: validation.errors 
        },
        { status: 400 }
      );
    }
    
    // Find existing device
    const existingDevice = await prisma.smartDevice.findUnique({
      where: { id: deviceId }
    });
    
    if (!existingDevice) {
      return NextResponse.json(
        { error: 'Device not found' },
        { status: 404 }
      );
    }
    
    // Check ownership
    if (existingDevice.userId !== user.id) {
      return NextResponse.json(
        { error: 'Device not found' },
        { status: 404 }
      );
    }
    
    // Prepare update data (remove undefined values)
    const cleanUpdateData: any = {};
    Object.keys(updateData).forEach(key => {
      const value = updateData[key as keyof UpdateDeviceRequest];
      if (value !== undefined && value !== null) {
        cleanUpdateData[key] = value;
      }
    });
    
    // Update device
    const updatedDevice = await prisma.smartDevice.update({
      where: { id: deviceId },
      data: {
        ...cleanUpdateData,
        updatedAt: new Date()
      }
    });
    
    // Format device for response
    const formattedDevice = DeviceHelper.formatDeviceForResponse(updatedDevice);
    
    // Add real-time state simulation
    if (formattedDevice.isOnline) {
      const realtimeState = DeviceSimulator.simulateRealtimeState(formattedDevice);
      formattedDevice.currentState = realtimeState;
      formattedDevice.lastSeen = realtimeState.lastSeen;
      formattedDevice.signalStrength = realtimeState.signalStrength;
      formattedDevice.batteryLevel = realtimeState.batteryLevel;
    }
    
    // Log update action
    await prisma.deviceAction.create({
      data: {
        userId: user.id,
        deviceId: deviceId,
        actionType: 'device_updated',
        actionData: {
          updatedFields: Object.keys(cleanUpdateData),
          changes: cleanUpdateData
        },
        triggeredBy: 'user',
        executedAt: new Date()
      }
    });
    
    const response: DeviceResponse = {
      device: formattedDevice
    };
    
    return NextResponse.json({
      success: true,
      message: 'Device updated successfully',
      data: response
    });
    
  } catch (error) {
    console.error('Update device error:', error);
    
    // Handle unique constraint errors
    if (error instanceof Error && error.message.includes('Unique constraint')) {
      return NextResponse.json(
        { error: 'Device with this device ID already exists' },
        { status: 409 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to update device' },
      { status: 500 }
    );
  }
});

// DELETE /api/devices/[id] - Delete device (bonus feature)
export const DELETE = withAuth(async (request: NextRequest, user, { params }) => {
  try {
    const deviceId = params.id as string;
    
    if (!deviceId) {
      return NextResponse.json(
        { error: 'Device ID is required' },
        { status: 400 }
      );
    }
    
    // Find device
    const device = await prisma.smartDevice.findUnique({
      where: { id: deviceId }
    });
    
    if (!device) {
      return NextResponse.json(
        { error: 'Device not found' },
        { status: 404 }
      );
    }
    
    // Check ownership
    if (device.userId !== user.id) {
      return NextResponse.json(
        { error: 'Device not found' },
        { status: 404 }
      );
    }
    
    // Delete device (this will cascade delete related records)
    await prisma.smartDevice.delete({
      where: { id: deviceId }
    });
    
    return NextResponse.json({
      success: true,
      message: 'Device deleted successfully'
    });
    
  } catch (error) {
    console.error('Delete device error:', error);
    return NextResponse.json(
      { error: 'Failed to delete device' },
      { status: 500 }
    );
  }
});