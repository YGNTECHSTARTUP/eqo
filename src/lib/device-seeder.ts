// Device Seeding Data for EcoQuest RPG
// Sample device data for development, testing, and demonstration purposes

import { prisma } from '@/lib/database';
import { DeviceSimulator } from '@/lib/device-utils';
import { DeviceType, SmartDevice } from '@/types/device';

export interface SeedDeviceData {
  name: string;
  type: DeviceType;
  brand?: string;
  model?: string;
  room: string;
  deviceId?: string;
  platform?: string;
  powerConsumption: number;
  energyEfficiency: number;
  isOnline: boolean;
}

// Sample device configurations for different home setups
export const SAMPLE_DEVICES: SeedDeviceData[] = [
  // Living Room Devices
  {
    name: 'Living Room Smart TV',
    type: 'TV',
    brand: 'Samsung',
    model: 'QN55Q80A',
    room: 'Living Room',
    platform: 'smartthings',
    powerConsumption: 150,
    energyEfficiency: 78,
    isOnline: true
  },
  {
    name: 'Living Room Lights',
    type: 'LIGHT',
    brand: 'Philips',
    model: 'Hue Color',
    room: 'Living Room',
    platform: 'philips_hue',
    powerConsumption: 60,
    energyEfficiency: 85,
    isOnline: true
  },
  {
    name: 'Smart Thermostat',
    type: 'THERMOSTAT',
    brand: 'Nest',
    model: 'Learning Thermostat',
    room: 'Living Room',
    platform: 'nest',
    powerConsumption: 25,
    energyEfficiency: 92,
    isOnline: true
  },
  {
    name: 'Ceiling Fan',
    type: 'FAN',
    brand: 'Hunter',
    model: 'SIMPLEconnect',
    room: 'Living Room',
    platform: 'hunter_fan',
    powerConsumption: 75,
    energyEfficiency: 82,
    isOnline: true
  },
  
  // Kitchen Devices
  {
    name: 'Kitchen Smart Plug',
    type: 'PLUG',
    brand: 'TP-Link',
    model: 'Kasa Smart',
    room: 'Kitchen',
    platform: 'kasa',
    powerConsumption: 5,
    energyEfficiency: 95,
    isOnline: true
  },
  {
    name: 'Coffee Maker',
    type: 'APPLIANCE',
    brand: 'Keurig',
    model: 'K-Supreme Plus',
    room: 'Kitchen',
    platform: 'keurig',
    powerConsumption: 120,
    energyEfficiency: 68,
    isOnline: true
  },
  {
    name: 'Under Cabinet Lights',
    type: 'LIGHT',
    brand: 'LIFX',
    model: 'Strip',
    room: 'Kitchen',
    platform: 'lifx',
    powerConsumption: 45,
    energyEfficiency: 88,
    isOnline: false // Offline for testing
  },
  
  // Bedroom Devices
  {
    name: 'Bedroom Lamp',
    type: 'LIGHT',
    brand: 'Philips',
    model: 'Hue White',
    room: 'Bedroom',
    platform: 'philips_hue',
    powerConsumption: 40,
    energyEfficiency: 89,
    isOnline: true
  },
  {
    name: 'White Noise Machine',
    type: 'SPEAKER',
    brand: 'Sonos',
    model: 'One SL',
    room: 'Bedroom',
    platform: 'sonos',
    powerConsumption: 30,
    energyEfficiency: 86,
    isOnline: true
  },
  {
    name: 'Bedside Smart Switch',
    type: 'SWITCH',
    brand: 'Lutron',
    model: 'Caseta',
    room: 'Bedroom',
    platform: 'lutron',
    powerConsumption: 2,
    energyEfficiency: 98,
    isOnline: true
  },
  
  // Home Office Devices
  {
    name: 'Office Desk Lamp',
    type: 'LIGHT',
    brand: 'BenQ',
    model: 'ScreenBar',
    room: 'Office',
    platform: 'generic',
    powerConsumption: 12,
    energyEfficiency: 92,
    isOnline: true
  },
  {
    name: 'Office Smart Plug',
    type: 'PLUG',
    brand: 'Amazon',
    model: 'Smart Plug',
    room: 'Office',
    platform: 'alexa',
    powerConsumption: 3,
    energyEfficiency: 96,
    isOnline: true
  },
  
  // Security & Outdoor
  {
    name: 'Front Door Camera',
    type: 'SECURITY_CAMERA',
    brand: 'Ring',
    model: 'Video Doorbell Pro',
    room: 'Entrance',
    platform: 'ring',
    powerConsumption: 15,
    energyEfficiency: 76,
    isOnline: true
  },
  {
    name: 'Smart Door Lock',
    type: 'DOOR_LOCK',
    brand: 'August',
    model: 'Smart Lock Pro',
    room: 'Entrance',
    platform: 'august',
    powerConsumption: 3,
    energyEfficiency: 94,
    isOnline: true
  },
  {
    name: 'Motion Sensor',
    type: 'SENSOR',
    brand: 'SmartThings',
    model: 'Motion Sensor',
    room: 'Hallway',
    platform: 'smartthings',
    powerConsumption: 1,
    energyEfficiency: 97,
    isOnline: true
  },
  
  // Bathroom Devices
  {
    name: 'Bathroom Exhaust Fan',
    type: 'FAN',
    brand: 'Broan',
    model: 'SmartSense',
    room: 'Bathroom',
    platform: 'broan',
    powerConsumption: 45,
    energyEfficiency: 79,
    isOnline: true
  },
  {
    name: 'Bathroom Mirror Lights',
    type: 'LIGHT',
    brand: 'Philips',
    model: 'Hue White Ambiance',
    room: 'Bathroom',
    platform: 'philips_hue',
    powerConsumption: 35,
    energyEfficiency: 87,
    isOnline: true
  },
  
  // Garage/Utility Room
  {
    name: 'Garage Door Sensor',
    type: 'SENSOR',
    brand: 'MyQ',
    model: 'Smart Garage',
    room: 'Garage',
    platform: 'myq',
    powerConsumption: 2,
    energyEfficiency: 95,
    isOnline: false // Testing offline devices
  },
  {
    name: 'Water Heater Controller',
    type: 'APPLIANCE',
    brand: 'Rheem',
    model: 'Smart Water Heater',
    room: 'Utility Room',
    platform: 'rheem',
    powerConsumption: 4500, // High power device for testing
    energyEfficiency: 65,
    isOnline: true
  },
];

// Device seeder class
export class DeviceSeeder {
  
  // Seed devices for a specific user
  static async seedDevicesForUser(userId: string, deviceCount?: number): Promise<SmartDevice[]> {
    try {
      console.log(`Starting device seeding for user ${userId}...`);
      
      // Check if user already has devices
      const existingDeviceCount = await prisma.smartDevice.count({
        where: { userId }
      });
      
      if (existingDeviceCount > 0) {
        console.log(`User ${userId} already has ${existingDeviceCount} devices. Skipping seeding.`);
        return [];
      }
      
      // Determine how many devices to create
      const devicesToCreate = deviceCount || Math.min(SAMPLE_DEVICES.length, 12); // Default to 12 devices
      const selectedDevices = SAMPLE_DEVICES.slice(0, devicesToCreate);
      
      const createdDevices: SmartDevice[] = [];
      
      for (const deviceData of selectedDevices) {
        try {
          // Generate unique device ID
          const deviceId = `eco_${deviceData.type.toLowerCase()}_${Math.random().toString(36).substring(2, 8)}`;
          
          // Create device in database
          const createdDevice = await prisma.smartDevice.create({
            data: {
              userId,
              name: deviceData.name,
              type: deviceData.type,
              brand: deviceData.brand,
              model: deviceData.model,
              room: deviceData.room,
              deviceId,
              platform: deviceData.platform,
              powerConsumption: deviceData.powerConsumption,
              energyEfficiency: deviceData.energyEfficiency,
              isOnline: deviceData.isOnline,
              platformData: {
                features: this.getDeviceFeatures(deviceData.type),
                installDate: new Date().toISOString(),
                firmwareVersion: '1.0.0'
              }
            }
          });
          
          createdDevices.push(createdDevice as SmartDevice);
          
          // Generate initial energy readings for online devices
          if (deviceData.isOnline) {
            await this.generateInitialEnergyReadings(createdDevice.id, createdDevice as any);
          }
          
          // Log device creation
          await prisma.deviceAction.create({
            data: {
              userId,
              deviceId: createdDevice.id,
              actionType: 'device_added',
              actionData: {
                deviceType: deviceData.type,
                deviceName: deviceData.name,
                source: 'seeder'
              },
              triggeredBy: 'automation',
              executedAt: new Date()
            }
          });
          
        } catch (error) {
          console.error(`Failed to create device ${deviceData.name}:`, error);
        }
      }
      
      console.log(`Successfully seeded ${createdDevices.length} devices for user ${userId}`);
      return createdDevices;
      
    } catch (error) {
      console.error('Device seeding failed:', error);
      throw error;
    }
  }
  
  // Generate sample energy readings for the last 7 days
  private static async generateInitialEnergyReadings(deviceId: string, device: any): Promise<void> {
    try {
      const readings = [];
      const now = new Date();
      
      // Generate readings for the last 7 days (every 30 minutes)
      for (let i = 336; i >= 0; i--) { // 7 days * 24 hours * 2 readings per hour
        const timestamp = new Date(now.getTime() - i * 30 * 60 * 1000);
        
        // Simulate realistic device state based on time of day
        const hour = timestamp.getHours();
        const isNightTime = hour < 6 || hour > 22;
        const isPeakTime = hour >= 17 && hour <= 21; // Evening peak usage
        
        const deviceState = DeviceSimulator.generateInitialState(device.type);
        
        // Adjust device state based on time patterns
        if (device.type === 'LIGHT') {
          deviceState.power = isPeakTime || (hour >= 18 && hour <= 23);
          deviceState.brightness = isPeakTime ? 80 : isNightTime ? 30 : 50;
        } else if (device.type === 'TV') {
          deviceState.power = isPeakTime || (hour >= 19 && hour <= 23);
        } else if (device.type === 'THERMOSTAT') {
          deviceState.power = true;
          deviceState.temperature = 20 + Math.random() * 8; // 20-28°C
          deviceState.targetTemperature = isNightTime ? 18 : isPeakTime ? 24 : 22;
        } else if (device.type === 'APPLIANCE' && device.name.includes('Coffee')) {
          deviceState.power = hour >= 6 && hour <= 10; // Morning coffee time
        }
        
        const reading = DeviceSimulator.generateEnergyReading(device, deviceState);
        
        readings.push({
          ...reading,
          timestamp,
          id: undefined
        });
      }
      
      // Batch insert readings
      await prisma.energyReading.createMany({
        data: readings,
        skipDuplicates: true
      });
      
      console.log(`Generated ${readings.length} energy readings for device ${device.name}`);
      
    } catch (error) {
      console.error(`Failed to generate energy readings for device ${deviceId}:`, error);
      // Don't throw - this is non-critical
    }
  }
  
  // Get device-specific features for platform data
  private static getDeviceFeatures(deviceType: DeviceType): string[] {
    const featureMap: Record<DeviceType, string[]> = {
      'THERMOSTAT': ['temperature_control', 'scheduling', 'eco_mode', 'remote_control'],
      'LIGHT': ['dimming', 'color_control', 'scheduling', 'scene_control'],
      'PLUG': ['remote_control', 'scheduling', 'energy_monitoring'],
      'SWITCH': ['remote_control', 'dimming', 'scheduling'],
      'FAN': ['speed_control', 'remote_control', 'timer'],
      'SECURITY_CAMERA': ['motion_detection', 'night_vision', 'recording', 'alerts'],
      'DOOR_LOCK': ['keypad', 'remote_lock', 'access_codes', 'auto_lock'],
      'SENSOR': ['motion_detection', 'temperature', 'humidity', 'alerts'],
      'SPEAKER': ['voice_control', 'streaming', 'multi_room', 'eq_control'],
      'TV': ['smart_features', 'voice_control', 'streaming', 'energy_save'],
      'APPLIANCE': ['smart_control', 'scheduling', 'notifications', 'remote_monitoring']
    };
    
    return featureMap[deviceType] || ['basic_control'];
  }
  
  // Remove all seeded devices for a user (useful for testing)
  static async clearUserDevices(userId: string): Promise<void> {
    try {
      console.log(`Clearing all devices for user ${userId}...`);
      
      // This will cascade delete related records (energy readings, actions)
      const deletedCount = await prisma.smartDevice.deleteMany({
        where: { userId }
      });
      
      console.log(`Cleared ${deletedCount.count} devices for user ${userId}`);
      
    } catch (error) {
      console.error('Failed to clear user devices:', error);
      throw error;
    }
  }
  
  // Get device statistics for seeded data
  static async getSeededDeviceStats(userId: string): Promise<{
    totalDevices: number;
    onlineDevices: number;
    devicesByType: Record<string, number>;
    devicesByRoom: Record<string, number>;
  }> {
    try {
      const devices = await prisma.smartDevice.findMany({
        where: { userId }
      });
      
      const stats = {
        totalDevices: devices.length,
        onlineDevices: devices.filter(d => d.isOnline).length,
        devicesByType: {} as Record<string, number>,
        devicesByRoom: {} as Record<string, number>
      };
      
      devices.forEach(device => {
        stats.devicesByType[device.type] = (stats.devicesByType[device.type] || 0) + 1;
        if (device.room) {
          stats.devicesByRoom[device.room] = (stats.devicesByRoom[device.room] || 0) + 1;
        }
      });
      
      return stats;
      
    } catch (error) {
      console.error('Failed to get seeded device stats:', error);
      throw error;
    }
  }
}

export default DeviceSeeder;