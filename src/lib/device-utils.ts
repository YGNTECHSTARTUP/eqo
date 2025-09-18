// Device Utilities for EcoQuest RPG
// Utilities for device validation, control simulation, energy calculations, and state management

import { 
  SmartDevice, 
  DeviceState, 
  DeviceControlAction, 
  DeviceActionType,
  CreateDeviceRequest,
  UpdateDeviceRequest,
  DeviceControlRequest,
  DEVICE_VALIDATION_RULES,
  DEVICE_DEFAULTS,
  DEVICE_STATE_TEMPLATES,
  DeviceType,
  EnergyStats,
  EnergyReading,
  DeviceStats
} from '@/types/device';

import { prisma } from '@/lib/database';
import { v4 as uuidv4 } from 'uuid';

export class DeviceValidator {
  
  static validateCreateRequest(data: CreateDeviceRequest): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    for (const rule of DEVICE_VALIDATION_RULES) {
      const value = data[rule.field];
      
      // Required field validation
      if (rule.required && (value === undefined || value === null || value === '')) {
        errors.push(`${rule.field} is required`);
        continue;
      }
      
      // Skip validation if optional field is empty
      if (!rule.required && (value === undefined || value === null || value === '')) {
        continue;
      }
      
      // Type validation
      if (rule.type === 'string' && typeof value !== 'string') {
        errors.push(`${rule.field} must be a string`);
        continue;
      }
      
      if (rule.type === 'number' && typeof value !== 'number') {
        errors.push(`${rule.field} must be a number`);
        continue;
      }
      
      // String validation
      if (rule.type === 'string' && typeof value === 'string') {
        if (rule.minLength && value.length < rule.minLength) {
          errors.push(`${rule.field} must be at least ${rule.minLength} characters`);
        }
        if (rule.maxLength && value.length > rule.maxLength) {
          errors.push(`${rule.field} must be at most ${rule.maxLength} characters`);
        }
      }
      
      // Number validation
      if (rule.type === 'number' && typeof value === 'number') {
        if (rule.min !== undefined && value < rule.min) {
          errors.push(`${rule.field} must be at least ${rule.min}`);
        }
        if (rule.max !== undefined && value > rule.max) {
          errors.push(`${rule.field} must be at most ${rule.max}`);
        }
      }
      
      // Enum validation
      if (rule.type === 'enum' && rule.enumValues && !rule.enumValues.includes(value as string)) {
        errors.push(`${rule.field} must be one of: ${rule.enumValues.join(', ')}`);
      }
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  }
  
  static validateUpdateRequest(data: UpdateDeviceRequest): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    // For update requests, all fields are optional, but if provided, they must be valid
    const createRequest = data as CreateDeviceRequest;
    const validation = this.validateCreateRequest(createRequest);
    
    // Remove "required" errors since all fields are optional in update
    const filteredErrors = validation.errors.filter(error => !error.includes('is required'));
    
    return {
      valid: filteredErrors.length === 0,
      errors: filteredErrors
    };
  }
  
  static validateControlRequest(data: DeviceControlRequest): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    if (!data.action) {
      errors.push('action is required');
    }
    
    if (typeof data.parameters !== 'object' || data.parameters === null) {
      errors.push('parameters must be an object');
    }
    
    // Validate action-specific parameters
    if (data.action && data.parameters) {
      const paramErrors = this.validateActionParameters(data.action, data.parameters);
      errors.push(...paramErrors);
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  }
  
  private static validateActionParameters(action: DeviceActionType, parameters: Record<string, any>): string[] {
    const errors: string[] = [];
    
    switch (action) {
      case 'set_brightness':
        if (typeof parameters.brightness !== 'number' || parameters.brightness < 0 || parameters.brightness > 100) {
          errors.push('brightness must be a number between 0 and 100');
        }
        break;
        
      case 'set_temperature':
        if (typeof parameters.temperature !== 'number' || parameters.temperature < 5 || parameters.temperature > 40) {
          errors.push('temperature must be a number between 5 and 40');
        }
        break;
        
      case 'set_color':
        const { r, g, b } = parameters.color || {};
        if (typeof r !== 'number' || typeof g !== 'number' || typeof b !== 'number' ||
            r < 0 || r > 255 || g < 0 || g > 255 || b < 0 || b > 255) {
          errors.push('color must have r, g, b values between 0 and 255');
        }
        break;
        
      case 'set_fan_speed':
        if (typeof parameters.fanSpeed !== 'number' || parameters.fanSpeed < 0 || parameters.fanSpeed > 100) {
          errors.push('fanSpeed must be a number between 0 and 100');
        }
        break;
        
      case 'set_volume':
        if (typeof parameters.volume !== 'number' || parameters.volume < 0 || parameters.volume > 100) {
          errors.push('volume must be a number between 0 and 100');
        }
        break;
        
      case 'set_mode':
        if (typeof parameters.mode !== 'string' || parameters.mode.trim().length === 0) {
          errors.push('mode must be a non-empty string');
        }
        break;
    }
    
    return errors;
  }
}

export class DeviceSimulator {
  
  static generateInitialState(deviceType: DeviceType): DeviceState {
    const template = DEVICE_STATE_TEMPLATES[deviceType];
    return { ...template };
  }
  
  static simulateDeviceControl(
    currentState: DeviceState, 
    action: DeviceActionType, 
    parameters: Record<string, any>
  ): { newState: DeviceState; energyImpact: number; costImpact: number } {
    const newState = { ...currentState };
    let energyImpact = 0;
    let costImpact = 0;
    
    // Energy rate: $0.15 per kWh
    const energyRate = 0.15;
    
    switch (action) {
      case 'power_on':
        newState.power = true;
        energyImpact = this.calculatePowerOnImpact(newState);
        costImpact = (energyImpact / 1000) * energyRate;
        break;
        
      case 'power_off':
        newState.power = false;
        energyImpact = this.calculatePowerOffImpact(currentState);
        costImpact = (energyImpact / 1000) * energyRate;
        break;
        
      case 'toggle_power':
        newState.power = !currentState.power;
        energyImpact = newState.power 
          ? this.calculatePowerOnImpact(newState)
          : this.calculatePowerOffImpact(currentState);
        costImpact = Math.abs(energyImpact / 1000) * energyRate;
        break;
        
      case 'set_brightness':
        newState.brightness = parameters.brightness;
        energyImpact = this.calculateBrightnessImpact(currentState.brightness || 0, parameters.brightness);
        costImpact = (energyImpact / 1000) * energyRate;
        break;
        
      case 'set_temperature':
        const currentTemp = currentState.targetTemperature || 22;
        newState.targetTemperature = parameters.temperature;
        energyImpact = this.calculateTemperatureImpact(currentTemp, parameters.temperature);
        costImpact = (energyImpact / 1000) * energyRate;
        break;
        
      case 'set_color':
        newState.color = parameters.color;
        energyImpact = 2; // Small impact for LED color change
        costImpact = (energyImpact / 1000) * energyRate;
        break;
        
      case 'set_fan_speed':
        const currentSpeed = currentState.fanSpeed || 0;
        newState.fanSpeed = parameters.fanSpeed;
        energyImpact = this.calculateFanSpeedImpact(currentSpeed, parameters.fanSpeed);
        costImpact = (energyImpact / 1000) * energyRate;
        break;
        
      case 'set_volume':
        newState.volume = parameters.volume;
        energyImpact = 1; // Minimal impact for volume change
        costImpact = (energyImpact / 1000) * energyRate;
        break;
        
      case 'set_mode':
        newState.mode = parameters.mode;
        energyImpact = this.calculateModeImpact(currentState.mode || 'auto', parameters.mode);
        costImpact = (energyImpact / 1000) * energyRate;
        break;
        
      case 'lock':
        newState.locked = true;
        energyImpact = 1;
        costImpact = (energyImpact / 1000) * energyRate;
        break;
        
      case 'unlock':
        newState.locked = false;
        energyImpact = 1;
        costImpact = (energyImpact / 1000) * energyRate;
        break;
    }
    
    return { newState, energyImpact, costImpact };
  }
  
  private static calculatePowerOnImpact(state: DeviceState): number {
    // Base power consumption when turning on
    if (state.brightness) return 60 * (state.brightness / 100);
    if (state.fanSpeed) return 75 * (state.fanSpeed / 100);
    return 50; // Default power consumption
  }
  
  private static calculatePowerOffImpact(state: DeviceState): number {
    // Negative impact (savings) when turning off
    return -this.calculatePowerOnImpact(state);
  }
  
  private static calculateBrightnessImpact(oldBrightness: number, newBrightness: number): number {
    const delta = newBrightness - oldBrightness;
    return (delta / 100) * 60; // 60W max for lights
  }
  
  private static calculateTemperatureImpact(oldTemp: number, newTemp: number): number {
    const delta = Math.abs(newTemp - oldTemp);
    return delta * 25; // 25W per degree change
  }
  
  private static calculateFanSpeedImpact(oldSpeed: number, newSpeed: number): number {
    const delta = newSpeed - oldSpeed;
    return (delta / 100) * 75; // 75W max for fans
  }
  
  private static calculateModeImpact(oldMode: string, newMode: string): number {
    const modeConsumption: Record<string, number> = {
      'eco': -10,
      'auto': 0,
      'performance': 15,
      'boost': 25,
      'sleep': -20
    };
    
    const oldImpact = modeConsumption[oldMode] || 0;
    const newImpact = modeConsumption[newMode] || 0;
    
    return newImpact - oldImpact;
  }
  
  static generateEnergyReading(device: SmartDevice, state?: DeviceState): Omit<EnergyReading, 'id' | 'createdAt'> {
    let basePower = device.powerConsumption;
    
    // Adjust power based on device state
    if (state) {
      if (state.power === false) {
        basePower = basePower * 0.02; // Standby power
      } else if (state.brightness) {
        basePower = basePower * (state.brightness / 100);
      } else if (state.fanSpeed) {
        basePower = basePower * (state.fanSpeed / 100);
      }
    }
    
    // Add some realistic variation (±10%)
    const variation = 0.9 + (Math.random() * 0.2);
    const actualPower = basePower * variation;
    
    // Calculate energy consumed (for 1 minute reading)
    const energyConsumed = (actualPower / 1000) / 60; // kWh per minute
    
    // Simulate realistic electrical values
    const voltage = 220 + (Math.random() * 20 - 10); // 210-230V
    const current = actualPower / voltage;
    const frequency = 50 + (Math.random() * 2 - 1); // 49-51Hz
    const powerFactor = 0.85 + (Math.random() * 0.1); // 0.85-0.95
    
    return {
      userId: device.userId,
      deviceId: device.id,
      timestamp: new Date(),
      powerConsumption: Math.round(actualPower * 100) / 100,
      voltage: Math.round(voltage * 100) / 100,
      current: Math.round(current * 1000) / 1000,
      frequency: Math.round(frequency * 100) / 100,
      powerFactor: Math.round(powerFactor * 1000) / 1000,
      energyConsumed: Math.round(energyConsumed * 10000) / 10000,
      cost: Math.round(energyConsumed * 0.15 * 100) / 100 // $0.15/kWh
    };
  }
  
  static simulateRealtimeState(device: SmartDevice): DeviceState & { 
    lastSeen: Date; 
    signalStrength: number; 
    batteryLevel?: number 
  } {
    const baseState = this.generateInitialState(device.type);
    
    // Add realistic variations
    if (baseState.temperature !== undefined) {
      baseState.temperature = 20 + (Math.random() * 8); // 20-28°C
    }
    
    if (baseState.humidity !== undefined) {
      baseState.humidity = 35 + (Math.random() * 30); // 35-65%
    }
    
    // Random device status
    const isOnline = Math.random() > 0.05; // 95% uptime
    if (baseState.power !== undefined && isOnline) {
      baseState.power = Math.random() > 0.6; // 40% chance of being on
    }
    
    return {
      ...baseState,
      lastSeen: new Date(),
      signalStrength: Math.floor(20 + (Math.random() * 80)), // 20-100%
      batteryLevel: device.type === 'SENSOR' || device.type === 'DOOR_LOCK' 
        ? Math.floor(20 + (Math.random() * 80)) // 20-100%
        : undefined
    };
  }
}

export class DeviceStatsCalculator {
  
  static async calculateDeviceStats(userId: string): Promise<DeviceStats> {
    const devices = await prisma.smartDevice.findMany({
      where: { userId }
    });
    
    const stats: DeviceStats = {
      totalDevices: devices.length,
      onlineDevices: devices.filter(d => d.isOnline).length,
      offlineDevices: devices.filter(d => !d.isOnline).length,
      totalPowerConsumption: devices.reduce((sum, d) => sum + d.powerConsumption, 0),
      averageEfficiency: devices.length > 0 
        ? devices.reduce((sum, d) => sum + d.energyEfficiency, 0) / devices.length 
        : 0,
      devicesByType: {},
      devicesByRoom: {}
    };
    
    // Count devices by type
    for (const device of devices) {
      stats.devicesByType[device.type as DeviceType] = 
        (stats.devicesByType[device.type as DeviceType] || 0) + 1;
    }
    
    // Count devices by room
    for (const device of devices) {
      if (device.room) {
        stats.devicesByRoom[device.room] = 
          (stats.devicesByRoom[device.room] || 0) + 1;
      }
    }
    
    return stats;
  }
  
  static async calculateUserEnergyStats(
    userId: string,
    period: 'day' | 'week' | 'month' | 'year'
  ): Promise<EnergyStats> {
    const now = new Date();
    let startDate: Date;
    
    switch (period) {
      case 'day':
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case 'year':
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        break;
    }
    
    // Get all user devices
    const devices = await prisma.smartDevice.findMany({
      where: { userId },
      select: { id: true }
    });
    
    const deviceIds = devices.map(d => d.id);
    
    if (deviceIds.length === 0) {
      return {
        period,
        totalConsumption: 0,
        averagePower: 0,
        peakPower: 0,
        cost: 0,
        co2Emissions: 0,
        efficiency: 0,
        savings: { energy: 0, cost: 0, co2: 0 },
        trend: 'stable',
        readings: []
      };
    }
    
    // Get all energy readings for user's devices in the period
    const readings = await prisma.energyReading.findMany({
      where: {
        deviceId: { in: deviceIds },
        timestamp: {
          gte: startDate,
          lte: now
        }
      },
      orderBy: { timestamp: 'asc' }
    });
    
    if (readings.length === 0) {
      return {
        period,
        totalConsumption: 0,
        averagePower: 0,
        peakPower: 0,
        cost: 0,
        co2Emissions: 0,
        efficiency: 75, // Default efficiency
        savings: { energy: 0, cost: 0, co2: 0 },
        trend: 'stable',
        readings: []
      };
    }
    
    const totalConsumption = readings.reduce((sum, r) => sum + (r.energyConsumed || 0), 0);
    const averagePower = readings.reduce((sum, r) => sum + r.powerConsumption, 0) / readings.length;
    const peakPower = Math.max(...readings.map(r => r.powerConsumption));
    const totalCost = readings.reduce((sum, r) => sum + (r.cost || 0), 0);
    
    // CO2 emissions: 0.4 kg CO2 per kWh (grid average)
    const co2Emissions = totalConsumption * 0.4;
    
    // Calculate average efficiency across all user devices
    const userDevices = await prisma.smartDevice.findMany({ where: { userId } });
    const avgEfficiency = userDevices.reduce((sum, d) => sum + (d.energyEfficiency || 75), 0) / userDevices.length;
    
    // Calculate potential savings (comparison with 60% efficient baseline)
    const baselineConsumption = totalConsumption * (100 / 60);
    const energySavings = Math.max(0, baselineConsumption - totalConsumption);
    const costSavings = energySavings * 0.15; // $0.15 per kWh
    const co2Savings = energySavings * 0.4;
    
    // Determine trend
    let trend: 'up' | 'down' | 'stable' = 'stable';
    if (readings.length > 10) {
      const midPoint = Math.floor(readings.length / 2);
      const firstHalf = readings.slice(0, midPoint);
      const secondHalf = readings.slice(midPoint);
      
      const firstHalfAvg = firstHalf.reduce((sum, r) => sum + r.powerConsumption, 0) / firstHalf.length;
      const secondHalfAvg = secondHalf.reduce((sum, r) => sum + r.powerConsumption, 0) / secondHalf.length;
      
      const trendThreshold = 0.05; // 5% threshold
      
      if (secondHalfAvg > firstHalfAvg * (1 + trendThreshold)) {
        trend = 'up';
      } else if (secondHalfAvg < firstHalfAvg * (1 - trendThreshold)) {
        trend = 'down';
      }
    }
    
    return {
      period,
      totalConsumption: Math.round(totalConsumption * 1000) / 1000,
      averagePower: Math.round(averagePower * 100) / 100,
      peakPower: Math.round(peakPower * 100) / 100,
      cost: Math.round(totalCost * 100) / 100,
      co2Emissions: Math.round(co2Emissions * 1000) / 1000,
      efficiency: Math.round(avgEfficiency * 100) / 100,
      savings: {
        energy: Math.round(energySavings * 1000) / 1000,
        cost: Math.round(costSavings * 100) / 100,
        co2: Math.round(co2Savings * 1000) / 1000
      },
      trend,
      readings: readings as EnergyReading[]
    };
  }
  
  static async calculateEnergyStats(
    deviceId: string, 
    period: 'hour' | 'day' | 'week' | 'month'
  ): Promise<EnergyStats> {
    const now = new Date();
    let startDate: Date;
    
    switch (period) {
      case 'hour':
        startDate = new Date(now.getTime() - 60 * 60 * 1000);
        break;
      case 'day':
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
    }
    
    const readings = await prisma.energyReading.findMany({
      where: {
        deviceId,
        timestamp: {
          gte: startDate,
          lte: now
        }
      },
      orderBy: { timestamp: 'asc' }
    });
    
    if (readings.length === 0) {
      return {
        deviceId,
        period,
        totalConsumption: 0,
        averagePower: 0,
        peakPower: 0,
        cost: 0,
        co2Emissions: 0,
        efficiency: 0,
        savings: { energy: 0, cost: 0, co2: 0 },
        trend: 'stable',
        readings: []
      };
    }
    
    const totalConsumption = readings.reduce((sum, r) => sum + (r.energyConsumed || 0), 0);
    const averagePower = readings.reduce((sum, r) => sum + r.powerConsumption, 0) / readings.length;
    const peakPower = Math.max(...readings.map(r => r.powerConsumption));
    const totalCost = readings.reduce((sum, r) => sum + (r.cost || 0), 0);
    
    // CO2 emissions: 0.5 kg CO2 per kWh (grid average)
    const co2Emissions = totalConsumption * 0.5;
    
    // Calculate efficiency based on device rating
    const device = await prisma.smartDevice.findUnique({ where: { id: deviceId } });
    const efficiency = device?.energyEfficiency || 75;
    
    // Calculate potential savings (comparison with 60% efficient baseline)
    const baselineConsumption = totalConsumption * (100 / 60);
    const energySavings = Math.max(0, baselineConsumption - totalConsumption);
    const costSavings = energySavings * 0.15;
    const co2Savings = energySavings * 0.5;
    
    // Determine trend
    const midPoint = Math.floor(readings.length / 2);
    const firstHalf = readings.slice(0, midPoint);
    const secondHalf = readings.slice(midPoint);
    
    const firstHalfAvg = firstHalf.reduce((sum, r) => sum + r.powerConsumption, 0) / firstHalf.length;
    const secondHalfAvg = secondHalf.reduce((sum, r) => sum + r.powerConsumption, 0) / secondHalf.length;
    
    let trend: 'up' | 'down' | 'stable' = 'stable';
    const trendThreshold = 0.05; // 5% threshold
    
    if (secondHalfAvg > firstHalfAvg * (1 + trendThreshold)) {
      trend = 'up';
    } else if (secondHalfAvg < firstHalfAvg * (1 - trendThreshold)) {
      trend = 'down';
    }
    
    return {
      deviceId,
      period,
      totalConsumption: Math.round(totalConsumption * 1000) / 1000,
      averagePower: Math.round(averagePower * 100) / 100,
      peakPower: Math.round(peakPower * 100) / 100,
      cost: Math.round(totalCost * 100) / 100,
      co2Emissions: Math.round(co2Emissions * 1000) / 1000,
      efficiency,
      savings: {
        energy: Math.round(energySavings * 1000) / 1000,
        cost: Math.round(costSavings * 100) / 100,
        co2: Math.round(co2Savings * 1000) / 1000
      },
      trend,
      readings: readings as EnergyReading[]
    };
  }
}

export class DeviceHelper {
  
  static mergeWithDefaults(deviceData: CreateDeviceRequest): CreateDeviceRequest {
    const defaults = DEVICE_DEFAULTS[deviceData.type] || {};
    
    return {
      ...defaults,
      ...deviceData,
      // Ensure required fields are not overridden by defaults
      name: deviceData.name,
      type: deviceData.type
    };
  }
  
  static generateDeviceId(): string {
    return `device_${uuidv4().replace(/-/g, '').slice(0, 16)}`;
  }
  
  static formatDeviceForResponse(device: any): SmartDevice {
    return {
      id: device.id,
      userId: device.userId,
      deviceId: device.deviceId,
      name: device.name,
      type: device.type as DeviceType,
      brand: device.brand,
      model: device.model,
      room: device.room,
      isOnline: device.isOnline,
      powerConsumption: device.powerConsumption,
      energyEfficiency: device.energyEfficiency,
      platform: device.platform,
      platformData: device.platformData,
      createdAt: device.createdAt,
      updatedAt: device.updatedAt
    };
  }
  
  static isValidDeviceOwner(device: SmartDevice, userId: string): boolean {
    return device.userId === userId;
  }
  
  static calculateQuestProgress(
    action: DeviceActionType,
    device: SmartDevice,
    energyImpact: number
  ): { questUpdates: Array<{ questId: string; progressDelta: number; completed: boolean }> } {
    // This function is now implemented in the device control API route
    // using the updateQuestProgressForDeviceAction function
    // Keeping this for backward compatibility
    return { questUpdates: [] };
  }
}

export default {
  DeviceValidator,
  DeviceSimulator,
  DeviceStatsCalculator,
  DeviceHelper
};