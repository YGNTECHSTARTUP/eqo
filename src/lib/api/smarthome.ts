import { apiClient, ApiResponse } from './client';

// Smart Home Device types
export interface SmartDevice {
  id: string;
  name: string;
  type: 'LIGHT' | 'THERMOSTAT' | 'PLUG' | 'SENSOR' | 'SWITCH' | 'CAMERA' | 'LOCK' | 'OTHER';
  platform: 'PHILIPS_HUE' | 'TPLINK_KASA' | 'NEST' | 'SMARTTHINGS' | 'GENERIC';
  room: string;
  isOnline: boolean;
  isConnected: boolean;
  status: DeviceStatus;
  capabilities: DeviceCapability[];
  energyData?: EnergyData;
  metadata: DeviceMetadata;
  createdAt: string;
  updatedAt: string;
  lastSeen: string;
}

export interface DeviceStatus {
  power: boolean;
  brightness?: number; // 0-100
  color?: {
    hue: number; // 0-360
    saturation: number; // 0-100
    lightness: number; // 0-100
  };
  temperature?: number; // For thermostats and sensors
  humidity?: number; // For sensors
  targetTemperature?: number; // For thermostats
  mode?: string; // Device-specific modes
  batteryLevel?: number; // 0-100
  signalStrength?: number; // 0-100
}

export interface DeviceCapability {
  type: 'POWER' | 'BRIGHTNESS' | 'COLOR' | 'TEMPERATURE' | 'SCHEDULING' | 'ENERGY_MONITORING';
  supported: boolean;
  readOnly?: boolean;
  min?: number;
  max?: number;
  options?: string[];
}

export interface DeviceMetadata {
  manufacturer: string;
  model: string;
  firmwareVersion?: string;
  hardwareVersion?: string;
  macAddress?: string;
  ipAddress?: string;
  location?: {
    latitude?: number;
    longitude?: number;
  };
  tags?: string[];
}

export interface EnergyData {
  currentPower: number; // Watts
  totalEnergy: number; // kWh
  voltage?: number; // Volts
  current?: number; // Amperes
  powerFactor?: number;
  frequency?: number; // Hz
  cost: number; // Current cost
  efficiency: number; // Efficiency rating 0-100
}

export interface DeviceAction {
  id: string;
  deviceId: string;
  type: 'POWER_ON' | 'POWER_OFF' | 'SET_BRIGHTNESS' | 'SET_COLOR' | 'SET_TEMPERATURE' | 'CUSTOM';
  parameters: Record<string, any>;
  status: 'PENDING' | 'EXECUTING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  result?: any;
  error?: string;
  createdAt: string;
  completedAt?: string;
}

export interface EnergyReading {
  id: string;
  deviceId: string;
  timestamp: string;
  power: number; // Watts
  energy: number; // kWh
  voltage?: number;
  current?: number;
  cost: number;
  metadata?: Record<string, any>;
}

export interface EnergyStats {
  totalConsumption: number; // kWh
  totalCost: number;
  averagePower: number; // Watts
  peakPower: number; // Watts
  efficiency: number; // 0-100
  co2Emissions: number; // kg
  savings: {
    energy: number; // kWh saved
    cost: number; // Money saved
    co2: number; // kg CO2 saved
  };
  trends: {
    period: 'HOUR' | 'DAY' | 'WEEK' | 'MONTH';
    data: Array<{
      timestamp: string;
      consumption: number;
      cost: number;
    }>;
  };
}

export interface DeviceSchedule {
  id: string;
  deviceId: string;
  name: string;
  isActive: boolean;
  type: 'ONCE' | 'DAILY' | 'WEEKLY' | 'MONTHLY';
  cronExpression: string;
  action: {
    type: string;
    parameters: Record<string, any>;
  };
  conditions?: {
    type: 'TIME' | 'ENERGY_PRICE' | 'WEATHER' | 'PRESENCE';
    value: any;
  }[];
  createdAt: string;
  updatedAt: string;
  lastRun?: string;
  nextRun: string;
}

export interface Room {
  id: string;
  name: string;
  type: 'LIVING_ROOM' | 'BEDROOM' | 'KITCHEN' | 'BATHROOM' | 'OFFICE' | 'GARAGE' | 'OTHER';
  devices: SmartDevice[];
  energyData: EnergyStats;
  automations: DeviceSchedule[];
  metadata?: {
    floor?: number;
    size?: number; // Square meters
    description?: string;
  };
}

export interface DeviceFilters {
  type?: SmartDevice['type'][];
  platform?: SmartDevice['platform'][];
  room?: string[];
  isOnline?: boolean;
  isConnected?: boolean;
  hasEnergyData?: boolean;
  sortBy?: 'name' | 'type' | 'room' | 'lastSeen' | 'energyConsumption';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export interface EnergyQuery {
  deviceIds?: string[];
  roomIds?: string[];
  startDate: string;
  endDate: string;
  groupBy?: 'HOUR' | 'DAY' | 'WEEK' | 'MONTH';
  metrics?: ('power' | 'energy' | 'cost' | 'efficiency')[];
}

class SmartHomeService {
  private static instance: SmartHomeService;

  private constructor() {}

  static getInstance(): SmartHomeService {
    if (!SmartHomeService.instance) {
      SmartHomeService.instance = new SmartHomeService();
    }
    return SmartHomeService.instance;
  }

  // Device Management
  async getDevices(filters?: DeviceFilters): Promise<ApiResponse<SmartDevice[]>> {
    try {
      const queryParams = new URLSearchParams();
      
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (Array.isArray(value)) {
            value.forEach(item => queryParams.append(key, item));
          } else if (value !== undefined) {
            queryParams.append(key, String(value));
          }
        });
      }
      
      const url = `/smarthome/devices${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
      return await apiClient.get<SmartDevice[]>(url);
    } catch (error) {
      console.error('Get devices error:', error);
      throw error;
    }
  }

  async getDevice(deviceId: string): Promise<ApiResponse<SmartDevice>> {
    try {
      return await apiClient.get<SmartDevice>(`/smarthome/devices/${deviceId}`);
    } catch (error) {
      console.error('Get device error:', error);
      throw error;
    }
  }

  async addDevice(device: Partial<SmartDevice>): Promise<ApiResponse<SmartDevice>> {
    try {
      return await apiClient.post<SmartDevice>('/smarthome/devices', device);
    } catch (error) {
      console.error('Add device error:', error);
      throw error;
    }
  }

  async updateDevice(deviceId: string, updates: Partial<SmartDevice>): Promise<ApiResponse<SmartDevice>> {
    try {
      return await apiClient.patch<SmartDevice>(`/smarthome/devices/${deviceId}`, updates);
    } catch (error) {
      console.error('Update device error:', error);
      throw error;
    }
  }

  async removeDevice(deviceId: string): Promise<ApiResponse<void>> {
    try {
      return await apiClient.delete<void>(`/smarthome/devices/${deviceId}`);
    } catch (error) {
      console.error('Remove device error:', error);
      throw error;
    }
  }

  async syncDevices(): Promise<ApiResponse<{ synchronized: number; errors: any[] }>> {
    try {
      return await apiClient.post<{ synchronized: number; errors: any[] }>('/smarthome/devices/sync');
    } catch (error) {
      console.error('Sync devices error:', error);
      throw error;
    }
  }

  // Device Control
  async controlDevice(deviceId: string, action: string, parameters?: Record<string, any>): Promise<ApiResponse<DeviceAction>> {
    try {
      return await apiClient.post<DeviceAction>(`/smarthome/devices/${deviceId}/control`, {
        action,
        parameters: parameters || {}
      });
    } catch (error) {
      console.error('Control device error:', error);
      throw error;
    }
  }

  async getDeviceActions(deviceId: string, limit = 50): Promise<ApiResponse<DeviceAction[]>> {
    try {
      return await apiClient.get<DeviceAction[]>(`/smarthome/devices/${deviceId}/actions?limit=${limit}`);
    } catch (error) {
      console.error('Get device actions error:', error);
      throw error;
    }
  }

  async cancelAction(actionId: string): Promise<ApiResponse<DeviceAction>> {
    try {
      return await apiClient.patch<DeviceAction>(`/smarthome/actions/${actionId}/cancel`);
    } catch (error) {
      console.error('Cancel action error:', error);
      throw error;
    }
  }

  // Energy Management
  async getEnergyData(query: EnergyQuery): Promise<ApiResponse<EnergyReading[]>> {
    try {
      return await apiClient.post<EnergyReading[]>('/smarthome/energy/data', query);
    } catch (error) {
      console.error('Get energy data error:', error);
      throw error;
    }
  }

  async getEnergyStats(deviceId?: string, period = '24h'): Promise<ApiResponse<EnergyStats>> {
    try {
      const url = deviceId 
        ? `/smarthome/energy/stats/${deviceId}?period=${period}`
        : `/smarthome/energy/stats?period=${period}`;
      return await apiClient.get<EnergyStats>(url);
    } catch (error) {
      console.error('Get energy stats error:', error);
      throw error;
    }
  }

  async getEnergyTrends(period: 'day' | 'week' | 'month' = 'week'): Promise<ApiResponse<any>> {
    try {
      return await apiClient.get<any>(`/smarthome/energy/trends?period=${period}`);
    } catch (error) {
      console.error('Get energy trends error:', error);
      throw error;
    }
  }

  async getEnergyCost(deviceId?: string): Promise<ApiResponse<{ current: number; daily: number; monthly: number; projected: number }>> {
    try {
      const url = deviceId 
        ? `/smarthome/energy/cost/${deviceId}`
        : '/smarthome/energy/cost';
      return await apiClient.get<{ current: number; daily: number; monthly: number; projected: number }>(url);
    } catch (error) {
      console.error('Get energy cost error:', error);
      throw error;
    }
  }

  // Room Management
  async getRooms(): Promise<ApiResponse<Room[]>> {
    try {
      return await apiClient.get<Room[]>('/smarthome/rooms');
    } catch (error) {
      console.error('Get rooms error:', error);
      throw error;
    }
  }

  async getRoom(roomId: string): Promise<ApiResponse<Room>> {
    try {
      return await apiClient.get<Room>(`/smarthome/rooms/${roomId}`);
    } catch (error) {
      console.error('Get room error:', error);
      throw error;
    }
  }

  async createRoom(room: Partial<Room>): Promise<ApiResponse<Room>> {
    try {
      return await apiClient.post<Room>('/smarthome/rooms', room);
    } catch (error) {
      console.error('Create room error:', error);
      throw error;
    }
  }

  async updateRoom(roomId: string, updates: Partial<Room>): Promise<ApiResponse<Room>> {
    try {
      return await apiClient.patch<Room>(`/smarthome/rooms/${roomId}`, updates);
    } catch (error) {
      console.error('Update room error:', error);
      throw error;
    }
  }

  async deleteRoom(roomId: string): Promise<ApiResponse<void>> {
    try {
      return await apiClient.delete<void>(`/smarthome/rooms/${roomId}`);
    } catch (error) {
      console.error('Delete room error:', error);
      throw error;
    }
  }

  // Automation and Scheduling
  async getSchedules(deviceId?: string): Promise<ApiResponse<DeviceSchedule[]>> {
    try {
      const url = deviceId 
        ? `/smarthome/schedules?deviceId=${deviceId}`
        : '/smarthome/schedules';
      return await apiClient.get<DeviceSchedule[]>(url);
    } catch (error) {
      console.error('Get schedules error:', error);
      throw error;
    }
  }

  async createSchedule(schedule: Partial<DeviceSchedule>): Promise<ApiResponse<DeviceSchedule>> {
    try {
      return await apiClient.post<DeviceSchedule>('/smarthome/schedules', schedule);
    } catch (error) {
      console.error('Create schedule error:', error);
      throw error;
    }
  }

  async updateSchedule(scheduleId: string, updates: Partial<DeviceSchedule>): Promise<ApiResponse<DeviceSchedule>> {
    try {
      return await apiClient.patch<DeviceSchedule>(`/smarthome/schedules/${scheduleId}`, updates);
    } catch (error) {
      console.error('Update schedule error:', error);
      throw error;
    }
  }

  async deleteSchedule(scheduleId: string): Promise<ApiResponse<void>> {
    try {
      return await apiClient.delete<void>(`/smarthome/schedules/${scheduleId}`);
    } catch (error) {
      console.error('Delete schedule error:', error);
      throw error;
    }
  }

  async toggleSchedule(scheduleId: string, active: boolean): Promise<ApiResponse<DeviceSchedule>> {
    try {
      return await apiClient.patch<DeviceSchedule>(`/smarthome/schedules/${scheduleId}`, { isActive: active });
    } catch (error) {
      console.error('Toggle schedule error:', error);
      throw error;
    }
  }

  // Platform Integration
  async getPlatforms(): Promise<ApiResponse<{ platform: string; connected: boolean; deviceCount: number; lastSync: string }[]>> {
    try {
      return await apiClient.get<{ platform: string; connected: boolean; deviceCount: number; lastSync: string }[]>('/smarthome/platforms');
    } catch (error) {
      console.error('Get platforms error:', error);
      throw error;
    }
  }

  async connectPlatform(platform: string, credentials: Record<string, any>): Promise<ApiResponse<{ connected: boolean; message: string }>> {
    try {
      return await apiClient.post<{ connected: boolean; message: string }>(`/smarthome/platforms/${platform}/connect`, credentials);
    } catch (error) {
      console.error('Connect platform error:', error);
      throw error;
    }
  }

  async disconnectPlatform(platform: string): Promise<ApiResponse<void>> {
    try {
      return await apiClient.delete<void>(`/smarthome/platforms/${platform}`);
    } catch (error) {
      console.error('Disconnect platform error:', error);
      throw error;
    }
  }

  async syncPlatform(platform: string): Promise<ApiResponse<{ synchronized: number; errors: any[] }>> {
    try {
      return await apiClient.post<{ synchronized: number; errors: any[] }>(`/smarthome/platforms/${platform}/sync`);
    } catch (error) {
      console.error('Sync platform error:', error);
      throw error;
    }
  }

  // Device Discovery
  async discoverDevices(platform?: string): Promise<ApiResponse<{ discovered: SmartDevice[]; errors: any[] }>> {
    try {
      const url = platform 
        ? `/smarthome/discover?platform=${platform}`
        : '/smarthome/discover';
      return await apiClient.post<{ discovered: SmartDevice[]; errors: any[] }>(url);
    } catch (error) {
      console.error('Discover devices error:', error);
      throw error;
    }
  }

  // Utility Methods
  async testConnection(): Promise<ApiResponse<{ status: 'online' | 'offline'; latency: number }>> {
    try {
      return await apiClient.get<{ status: 'online' | 'offline'; latency: number }>('/smarthome/status');
    } catch (error) {
      console.error('Test connection error:', error);
      throw error;
    }
  }

  async getSystemInfo(): Promise<ApiResponse<{ version: string; uptime: number; deviceCount: number; platformCount: number }>> {
    try {
      return await apiClient.get<{ version: string; uptime: number; deviceCount: number; platformCount: number }>('/smarthome/system');
    } catch (error) {
      console.error('Get system info error:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const smartHomeService = SmartHomeService.getInstance();
export default smartHomeService;