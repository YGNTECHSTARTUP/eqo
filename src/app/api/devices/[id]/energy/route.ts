// Device Energy Data API Route
// GET /api/devices/[id]/energy - Fetch energy consumption data for specific device

import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth';
import { prisma } from '@/lib/database';
import { 
  DeviceStatsCalculator, 
  DeviceHelper,
  DeviceSimulator 
} from '@/lib/device-utils';
import {
  EnergyStats,
  EnergyReading,
  EnergyAlert
} from '@/types/device';

interface EnergyDataResponse {
  deviceId: string;
  deviceName: string;
  isOnline: boolean;
  currentPower: number;
  stats: EnergyStats;
  recentReadings: EnergyReading[];
  alerts: EnergyAlert[];
  summary: {
    totalConsumption: number; // kWh for period
    totalCost: number; // $ for period
    co2Emissions: number; // kg for period
    efficiency: number; // %
    trend: 'up' | 'down' | 'stable';
    projectedMonthlyCost: number;
  };
}

// GET /api/devices/[id]/energy - Get device energy data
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
    const period = (searchParams.get('period') || 'day') as 'hour' | 'day' | 'week' | 'month';
    const limit = Math.min(parseInt(searchParams.get('limit') || '100'), 1000);
    const includeAlerts = searchParams.get('includeAlerts') !== 'false'; // Default true
    const generateSampleData = searchParams.get('generateSampleData') === 'true';
    
    // If no energy readings exist and generateSampleData is true, create sample data
    if (generateSampleData) {
      await generateSampleEnergyData(deviceId, formattedDevice as Record<string, unknown>);
    }
    
    // Calculate energy stats for the requested period
    const stats = await DeviceStatsCalculator.calculateEnergyStats(deviceId, period);
    
    // Get recent energy readings
    const now = new Date();
    const startDate = getStartDate(period, now);
    
    const recentReadings = await prisma.energyReading.findMany({
      where: {
        deviceId,
        timestamp: {
          gte: startDate,
          lte: now
        }
      },
      orderBy: { timestamp: 'desc' },
      take: limit
    });
    
    // Generate current power reading if device is online
    let currentPower = 0;
    if (device.isOnline) {
      const currentState = DeviceSimulator.simulateRealtimeState(formattedDevice);
      const currentReading = DeviceSimulator.generateEnergyReading(formattedDevice, currentState);
      currentPower = currentReading.powerConsumption;
    }
    
    // Generate energy alerts if requested
    let alerts: EnergyAlert[] = [];
    if (includeAlerts) {
      alerts = await generateEnergyAlerts(deviceId, formattedDevice, stats, recentReadings);
    }
    
    // Calculate summary
    const summary = {
      totalConsumption: stats.totalConsumption,
      totalCost: stats.cost,
      co2Emissions: stats.co2Emissions,
      efficiency: stats.efficiency,
      trend: stats.trend,
      projectedMonthlyCost: calculateProjectedMonthlyCost(stats, period)
    };
    
    const response: EnergyDataResponse = {
      deviceId,
      deviceName: device.name,
      isOnline: device.isOnline,
      currentPower: Math.round(currentPower * 100) / 100,
      stats,
      recentReadings: recentReadings as EnergyReading[],
      alerts,
      summary
    };
    
    return NextResponse.json(response);
    
  } catch (error) {
    console.error('Get device energy data error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch energy data' },
      { status: 500 }
    );
  }
});

// Helper function to get start date for different periods
function getStartDate(period: 'hour' | 'day' | 'week' | 'month', now: Date): Date {
  switch (period) {
    case 'hour':
      return new Date(now.getTime() - 60 * 60 * 1000);
    case 'day':
      return new Date(now.getTime() - 24 * 60 * 60 * 1000);
    case 'week':
      return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    case 'month':
      return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  }
}

// Helper function to calculate projected monthly cost
function calculateProjectedMonthlyCost(stats: EnergyStats, period: 'hour' | 'day' | 'week' | 'month'): number {
  let dailyAverage = 0;
  
  switch (period) {
    case 'hour':
      dailyAverage = stats.cost * 24; // Extrapolate hourly to daily
      break;
    case 'day':
      dailyAverage = stats.cost; // Already daily
      break;
    case 'week':
      dailyAverage = stats.cost / 7; // Average per day
      break;
    case 'month':
      dailyAverage = stats.cost / 30; // Average per day
      break;
  }
  
  return Math.round(dailyAverage * 30 * 100) / 100; // Project to 30-day month
}

// Helper function to generate sample energy data for demonstration
async function generateSampleEnergyData(deviceId: string, device: Record<string, unknown>): Promise<void> {
  try {
    // Check if we already have recent readings
    const existingReadings = await prisma.energyReading.count({
      where: {
        deviceId,
        timestamp: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
        }
      }
    });
    
    // Only generate sample data if no recent readings exist
    if (existingReadings === 0) {
      const readings = [];
      const now = new Date();
      
      // Generate readings for the last 24 hours (every 15 minutes)
      for (let i = 96; i >= 0; i--) {
        const timestamp = new Date(now.getTime() - i * 15 * 60 * 1000);
        const simulatedState = DeviceSimulator.simulateRealtimeState(device);
        const reading = DeviceSimulator.generateEnergyReading(device, simulatedState);
        
        readings.push({
          ...reading,
          timestamp,
          id: undefined // Let Prisma generate
        });
      }
      
      // Batch insert readings
      await prisma.energyReading.createMany({
        data: readings,
        skipDuplicates: true
      });
      
      console.log(`Generated ${readings.length} sample energy readings for device ${deviceId}`);
    }
  } catch (error) {
    console.error('Failed to generate sample energy data:', error);
    // Don't throw - this is non-critical
  }
}

// Helper function to generate energy alerts
async function generateEnergyAlerts(
  deviceId: string, 
  device: Record<string, unknown>, 
  stats: EnergyStats,
  readings: any[]
): Promise<EnergyAlert[]> {
  const alerts: EnergyAlert[] = [];
  
  try {
    // High consumption alert
    if (stats.averagePower > device.powerConsumption * 1.5) {
      alerts.push({
        id: `alert_high_consumption_${deviceId}`,
        type: 'high_consumption',
        severity: stats.averagePower > device.powerConsumption * 2 ? 'high' : 'medium',
        message: `Device is consuming ${Math.round(stats.averagePower)}W, which is ${Math.round(((stats.averagePower / device.powerConsumption) - 1) * 100)}% above normal`,
        deviceId,
        deviceName: device.name,
        threshold: device.powerConsumption * 1.5,
        currentValue: stats.averagePower,
        timestamp: new Date(),
        acknowledged: false
      });
    }
    
    // Efficiency drop alert
    if (stats.efficiency < 70) {
      alerts.push({
        id: `alert_efficiency_drop_${deviceId}`,
        type: 'efficiency_drop',
        severity: stats.efficiency < 50 ? 'high' : 'medium',
        message: `Device efficiency has dropped to ${Math.round(stats.efficiency)}%`,
        deviceId,
        deviceName: device.name,
        threshold: 70,
        currentValue: stats.efficiency,
        timestamp: new Date(),
        acknowledged: false
      });
    }
    
    // Cost spike alert
    const projectedMonthlyCost = calculateProjectedMonthlyCost(stats, 'day');
    if (projectedMonthlyCost > 50) { // $50 monthly threshold
      alerts.push({
        id: `alert_cost_spike_${deviceId}`,
        type: 'cost_spike',
        severity: projectedMonthlyCost > 100 ? 'critical' : 'high',
        message: `Projected monthly cost is $${projectedMonthlyCost.toFixed(2)}`,
        deviceId,
        deviceName: device.name,
        threshold: 50,
        currentValue: projectedMonthlyCost,
        timestamp: new Date(),
        acknowledged: false
      });
    }
    
    // Anomaly detection (simple version)
    if (readings.length > 10) {
      const recent = readings.slice(0, 5);
      const older = readings.slice(5, 10);
      
      const recentAvg = recent.reduce((sum, r) => sum + r.powerConsumption, 0) / recent.length;
      const olderAvg = older.reduce((sum, r) => sum + r.powerConsumption, 0) / older.length;
      
      if (recentAvg > olderAvg * 2) {
        alerts.push({
          id: `alert_anomaly_${deviceId}`,
          type: 'anomaly',
          severity: 'medium',
          message: `Unusual power consumption pattern detected - recent usage is ${Math.round(((recentAvg / olderAvg) - 1) * 100)}% higher than normal`,
          deviceId,
          deviceName: device.name,
          currentValue: recentAvg,
          timestamp: new Date(),
          acknowledged: false
        });
      }
    }
    
  } catch (error) {
    console.error('Failed to generate energy alerts:', error);
    // Return empty alerts array rather than failing
  }
  
  return alerts;
}