// Energy Management API Routes
// GET /api/energy - Get overall energy consumption data and statistics

import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth';
import { prisma } from '@/lib/database';
import { DeviceStatsCalculator } from '@/lib/device-utils';
import { EnergyStats } from '@/types/device';

interface EnergyOverviewResponse {
  totalConsumption: {
    daily: number;
    weekly: number;
    monthly: number;
    yearly: number;
  };
  totalCost: {
    daily: number;
    weekly: number;
    monthly: number;
    yearly: number;
  };
  co2Emissions: {
    daily: number;
    weekly: number;
    monthly: number;
    yearly: number;
  };
  deviceStats: {
    totalDevices: number;
    activeDevices: number;
    topConsumers: Array<{
      deviceId: string;
      deviceName: string;
      consumption: number;
      cost: number;
    }>;
  };
  trends: {
    consumptionTrend: 'up' | 'down' | 'stable';
    costTrend: 'up' | 'down' | 'stable';
    efficiencyTrend: 'up' | 'down' | 'stable';
  };
  savings: {
    energySaved: number; // kWh
    moneySaved: number; // $
    co2Reduced: number; // kg
  };
  efficiency: {
    overall: number; // percentage
    improvement: number; // percentage change
  };
  alerts: {
    highConsumption: number;
    costSpikes: number;
    efficiencyDrops: number;
    anomalies: number;
  };
  recentReadings: Array<{
    timestamp: Date;
    totalPower: number;
    cost: number;
  }>;
}

// GET /api/energy - Get energy overview
export const GET = withAuth(async (request: NextRequest, user) => {
  try {
    const { searchParams } = new URL(request.url);
    const period = (searchParams.get('period') || 'month') as 'day' | 'week' | 'month' | 'year';
    const includeDeviceBreakdown = searchParams.get('includeDevices') !== 'false';
    const includeAlerts = searchParams.get('includeAlerts') !== 'false';
    
    // Get user's devices
    const devices = await prisma.smartDevice.findMany({
      where: { userId: user.id }
    });
    
    if (devices.length === 0) {
      // Return empty data structure if no devices
      const emptyResponse: EnergyOverviewResponse = {
        totalConsumption: { daily: 0, weekly: 0, monthly: 0, yearly: 0 },
        totalCost: { daily: 0, weekly: 0, monthly: 0, yearly: 0 },
        co2Emissions: { daily: 0, weekly: 0, monthly: 0, yearly: 0 },
        deviceStats: {
          totalDevices: 0,
          activeDevices: 0,
          topConsumers: []
        },
        trends: {
          consumptionTrend: 'stable',
          costTrend: 'stable',
          efficiencyTrend: 'stable'
        },
        savings: {
          energySaved: 0,
          moneySaved: 0,
          co2Reduced: 0
        },
        efficiency: {
          overall: 0,
          improvement: 0
        },
        alerts: {
          highConsumption: 0,
          costSpikes: 0,
          efficiencyDrops: 0,
          anomalies: 0
        },
        recentReadings: []
      };
      
      return NextResponse.json(emptyResponse);
    }
    
    // Calculate energy stats for different periods
    const [dailyStats, weeklyStats, monthlyStats, yearlyStats] = await Promise.all([
      DeviceStatsCalculator.calculateUserEnergyStats(user.id, 'day'),
      DeviceStatsCalculator.calculateUserEnergyStats(user.id, 'week'),
      DeviceStatsCalculator.calculateUserEnergyStats(user.id, 'month'),
      DeviceStatsCalculator.calculateUserEnergyStats(user.id, 'year')
    ]);
    
    // Get device consumption ranking
    const deviceConsumptionData = includeDeviceBreakdown ? 
      await getTopConsumingDevices(user.id, period) : [];
    
    // Get recent energy readings (last 24 hours)
    const recentReadings = await getRecentEnergyReadings(user.id, 24);
    
    // Calculate trends based on comparison periods
    const trends = await calculateEnergyTrends(user.id, period);
    
    // Calculate savings (compared to baseline or previous period)
    const savings = await calculateEnergySavings(user.id, period);
    
    // Get alerts count if requested
    const alerts = includeAlerts ? await getEnergyAlertsCount(user.id) : {
      highConsumption: 0,
      costSpikes: 0,
      efficiencyDrops: 0,
      anomalies: 0
    };
    
    const response: EnergyOverviewResponse = {
      totalConsumption: {
        daily: dailyStats.totalConsumption,
        weekly: weeklyStats.totalConsumption,
        monthly: monthlyStats.totalConsumption,
        yearly: yearlyStats.totalConsumption
      },
      totalCost: {
        daily: dailyStats.cost,
        weekly: weeklyStats.cost,
        monthly: monthlyStats.cost,
        yearly: yearlyStats.cost
      },
      co2Emissions: {
        daily: dailyStats.co2Emissions,
        weekly: weeklyStats.co2Emissions,
        monthly: monthlyStats.co2Emissions,
        yearly: yearlyStats.co2Emissions
      },
      deviceStats: {
        totalDevices: devices.length,
        activeDevices: devices.filter(d => d.isOnline).length,
        topConsumers: deviceConsumptionData
      },
      trends,
      savings,
      efficiency: {
        overall: monthlyStats.efficiency,
        improvement: trends.efficiencyTrend === 'up' ? 5 : 
                    trends.efficiencyTrend === 'down' ? -3 : 0
      },
      alerts,
      recentReadings
    };
    
    return NextResponse.json(response);
    
  } catch (error) {
    console.error('Get energy overview error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch energy data' },
      { status: 500 }
    );
  }
});

// Helper functions
async function getTopConsumingDevices(userId: string, period: 'day' | 'week' | 'month' | 'year', limit: number = 5) {
  try {
    const devices = await prisma.smartDevice.findMany({
      where: { userId },
      select: { id: true, name: true }
    });
    
    const deviceConsumption = await Promise.all(
      devices.map(async (device) => {
        const stats = await DeviceStatsCalculator.calculateEnergyStats(device.id, period);
        return {
          deviceId: device.id,
          deviceName: device.name,
          consumption: stats.totalConsumption,
          cost: stats.cost
        };
      })
    );
    
    return deviceConsumption
      .sort((a, b) => b.consumption - a.consumption)
      .slice(0, limit);
  } catch (error) {
    console.error('Error getting top consuming devices:', error);
    return [];
  }
}

async function getRecentEnergyReadings(userId: string, hours: number = 24) {
  try {
    const startTime = new Date(Date.now() - hours * 60 * 60 * 1000);
    
    // Get devices for this user
    const devices = await prisma.smartDevice.findMany({
      where: { userId },
      select: { id: true }
    });
    
    const deviceIds = devices.map(d => d.id);
    
    if (deviceIds.length === 0) {
      return [];
    }
    
    // Aggregate readings by hour
    const readings = await prisma.energyReading.groupBy({
      by: ['timestamp'],
      where: {
        deviceId: { in: deviceIds },
        timestamp: { gte: startTime }
      },
      _sum: {
        powerConsumption: true,
        cost: true
      },
      orderBy: {
        timestamp: 'desc'
      },
      take: 24 // Last 24 data points
    });
    
    return readings.map(reading => ({
      timestamp: reading.timestamp,
      totalPower: reading._sum.powerConsumption || 0,
      cost: reading._sum.cost || 0
    }));
  } catch (error) {
    console.error('Error getting recent readings:', error);
    return [];
  }
}

async function calculateEnergyTrends(userId: string, period: 'day' | 'week' | 'month' | 'year') {
  try {
    // Get current period stats
    const currentStats = await DeviceStatsCalculator.calculateUserEnergyStats(userId, period);
    
    // Get previous period stats for comparison
    let previousPeriodStart: Date;
    let previousPeriodEnd: Date;
    const now = new Date();
    
    switch (period) {
      case 'day':
        previousPeriodEnd = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        previousPeriodStart = new Date(previousPeriodEnd.getTime() - 24 * 60 * 60 * 1000);
        break;
      case 'week':
        previousPeriodEnd = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        previousPeriodStart = new Date(previousPeriodEnd.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        previousPeriodEnd = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        previousPeriodStart = new Date(previousPeriodEnd.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case 'year':
        previousPeriodEnd = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        previousPeriodStart = new Date(previousPeriodEnd.getTime() - 365 * 24 * 60 * 60 * 1000);
        break;
    }
    
    // For now, return simple trends based on current stats
    // In a real implementation, you'd compare with historical data
    return {
      consumptionTrend: currentStats.trend,
      costTrend: currentStats.trend,
      efficiencyTrend: currentStats.efficiency > 75 ? 'up' : 
                      currentStats.efficiency < 50 ? 'down' : 'stable'
    } as const;
  } catch (error) {
    console.error('Error calculating trends:', error);
    return {
      consumptionTrend: 'stable' as const,
      costTrend: 'stable' as const,
      efficiencyTrend: 'stable' as const
    };
  }
}

async function calculateEnergySavings(userId: string, period: 'day' | 'week' | 'month' | 'year') {
  try {
    const currentStats = await DeviceStatsCalculator.calculateUserEnergyStats(userId, period);
    
    // For demo purposes, calculate some baseline savings
    // In a real app, this would compare against historical baselines or targets
    const baselineMultiplier = 1.2; // Assume 20% higher consumption as baseline
    const baselineConsumption = currentStats.totalConsumption * baselineMultiplier;
    const baselineCost = currentStats.cost * baselineMultiplier;
    
    return {
      energySaved: Math.max(0, baselineConsumption - currentStats.totalConsumption),
      moneySaved: Math.max(0, baselineCost - currentStats.cost),
      co2Reduced: Math.max(0, (baselineConsumption - currentStats.totalConsumption) * 0.4) // ~0.4 kg CO2 per kWh
    };
  } catch (error) {
    console.error('Error calculating savings:', error);
    return {
      energySaved: 0,
      moneySaved: 0,
      co2Reduced: 0
    };
  }
}

async function getEnergyAlertsCount(userId: string) {
  try {
    // This is a simplified implementation
    // In a real app, you'd have an alerts table
    const devices = await prisma.smartDevice.findMany({
      where: { userId }
    });
    
    const alertCounts = {
      highConsumption: 0,
      costSpikes: 0,
      efficiencyDrops: 0,
      anomalies: 0
    };
    
    for (const device of devices) {
      const stats = await DeviceStatsCalculator.calculateEnergyStats(device.id, 'day');
      
      // Count different types of alerts
      if (stats.averagePower > device.powerConsumption * 1.5) {
        alertCounts.highConsumption++;
      }
      if (stats.cost > 10) { // $10 daily threshold
        alertCounts.costSpikes++;
      }
      if (stats.efficiency < 70) {
        alertCounts.efficiencyDrops++;
      }
      // Anomaly detection would need more sophisticated logic
    }
    
    return alertCounts;
  } catch (error) {
    console.error('Error getting alert counts:', error);
    return {
      highConsumption: 0,
      costSpikes: 0,
      efficiencyDrops: 0,
      anomalies: 0
    };
  }
}