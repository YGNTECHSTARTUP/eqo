// Device Management Types and Interfaces
// Comprehensive type definitions for smart device management in EcoQuest RPG

export interface SmartDevice {
  id: string;
  userId: string;
  deviceId?: string;
  name: string;
  type: DeviceType;
  brand?: string;
  model?: string;
  room?: string;
  isOnline: boolean;
  powerConsumption: number; // Watts
  energyEfficiency: number; // Percentage
  platform?: string;
  platformData?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
  
  // Runtime state (not stored in DB)
  currentState?: DeviceState;
  lastSeen?: Date;
  signalStrength?: number;
  batteryLevel?: number;
}

export type DeviceType = 
  | 'THERMOSTAT'
  | 'LIGHT'
  | 'PLUG'
  | 'SWITCH'
  | 'FAN'
  | 'SECURITY_CAMERA'
  | 'DOOR_LOCK'
  | 'SENSOR'
  | 'SPEAKER'
  | 'TV'
  | 'APPLIANCE';

export interface DeviceState {
  power?: boolean;
  brightness?: number; // 0-100
  temperature?: number; // Celsius
  targetTemperature?: number;
  fanSpeed?: number; // 0-100
  volume?: number; // 0-100
  mode?: string;
  color?: {
    r: number;
    g: number;
    b: number;
  };
  locked?: boolean;
  motion?: boolean;
  contact?: boolean; // for door/window sensors
  humidity?: number;
  airQuality?: number;
  [key: string]: any;
}

export interface DeviceControlAction {
  type: DeviceActionType;
  parameters: Record<string, any>;
  energyImpact?: number;
  costImpact?: number;
}

export type DeviceActionType =
  | 'power_on'
  | 'power_off'
  | 'toggle_power'
  | 'set_brightness'
  | 'set_temperature'
  | 'set_color'
  | 'set_mode'
  | 'set_fan_speed'
  | 'set_volume'
  | 'lock'
  | 'unlock'
  | 'schedule_action';

export interface EnergyReading {
  id: string;
  userId: string;
  deviceId?: string;
  timestamp: Date;
  powerConsumption: number; // Watts
  voltage?: number;
  current?: number;
  frequency?: number;
  powerFactor?: number;
  energyConsumed?: number; // kWh
  cost?: number;
  createdAt: Date;
}

export interface DeviceStats {
  totalDevices: number;
  onlineDevices: number;
  offlineDevices: number;
  totalPowerConsumption: number;
  averageEfficiency: number;
  devicesByType: Record<DeviceType, number>;
  devicesByRoom: Record<string, number>;
}

export interface EnergyStats {
  deviceId?: string;
  period: 'hour' | 'day' | 'week' | 'month';
  totalConsumption: number; // kWh
  averagePower: number; // Watts
  peakPower: number; // Watts
  cost: number;
  co2Emissions: number; // kg
  efficiency: number; // percentage
  savings: {
    energy: number; // kWh saved
    cost: number; // money saved
    co2: number; // kg CO2 saved
  };
  trend: 'up' | 'down' | 'stable';
  readings: EnergyReading[];
}

// API Request/Response Types
export interface CreateDeviceRequest {
  name: string;
  type: DeviceType;
  brand?: string;
  model?: string;
  room?: string;
  deviceId?: string;
  platform?: string;
  powerConsumption?: number;
  energyEfficiency?: number;
}

export interface UpdateDeviceRequest {
  name?: string;
  type?: DeviceType;
  brand?: string;
  model?: string;
  room?: string;
  powerConsumption?: number;
  energyEfficiency?: number;
  platform?: string;
  isOnline?: boolean;
}

export interface DeviceControlRequest {
  action: DeviceActionType;
  parameters: Record<string, any>;
  triggeredBy?: 'user' | 'automation' | 'quest';
  questId?: string;
}

export interface DeviceListResponse {
  devices: SmartDevice[];
  total: number;
  page: number;
  limit: number;
  stats: DeviceStats;
}

export interface DeviceResponse {
  device: SmartDevice;
  energyStats?: EnergyStats;
  recentActions?: DeviceAction[];
}

export interface DeviceControlResponse {
  success: boolean;
  message: string;
  deviceState?: DeviceState;
  actionId: string;
  energyImpact?: number;
  costImpact?: number;
  questProgress?: {
    questId: string;
    progressDelta: number;
    completed: boolean;
  };
}

export interface DeviceAction {
  id: string;
  userId: string;
  deviceId: string;
  actionType: string;
  actionData?: Record<string, any>;
  energyImpact?: number;
  costImpact?: number;
  triggeredBy?: string;
  questId?: string;
  executedAt: Date;
  createdAt: Date;
}

export interface EnergyAlert {
  id: string;
  type: 'high_consumption' | 'anomaly' | 'efficiency_drop' | 'cost_spike';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  deviceId?: string;
  deviceName?: string;
  threshold?: number;
  currentValue: number;
  timestamp: Date;
  acknowledged: boolean;
  resolvedAt?: Date;
}

// Device Validation Rules
export interface DeviceValidationRule {
  field: keyof CreateDeviceRequest;
  required: boolean;
  type: 'string' | 'number' | 'boolean' | 'enum';
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  enumValues?: string[];
}

export const DEVICE_VALIDATION_RULES: DeviceValidationRule[] = [
  { field: 'name', required: true, type: 'string', minLength: 1, maxLength: 100 },
  { field: 'type', required: true, type: 'enum', enumValues: [
    'THERMOSTAT', 'LIGHT', 'PLUG', 'SWITCH', 'FAN', 'SECURITY_CAMERA', 
    'DOOR_LOCK', 'SENSOR', 'SPEAKER', 'TV', 'APPLIANCE'
  ]},
  { field: 'brand', required: false, type: 'string', maxLength: 50 },
  { field: 'model', required: false, type: 'string', maxLength: 50 },
  { field: 'room', required: false, type: 'string', maxLength: 50 },
  { field: 'deviceId', required: false, type: 'string', maxLength: 100 },
  { field: 'platform', required: false, type: 'string', maxLength: 50 },
  { field: 'powerConsumption', required: false, type: 'number', min: 0, max: 10000 },
  { field: 'energyEfficiency', required: false, type: 'number', min: 0, max: 100 },
];

// Default device configurations
export const DEVICE_DEFAULTS: Record<DeviceType, Partial<CreateDeviceRequest>> = {
  THERMOSTAT: {
    powerConsumption: 25,
    energyEfficiency: 85
  },
  LIGHT: {
    powerConsumption: 60,
    energyEfficiency: 80
  },
  PLUG: {
    powerConsumption: 5,
    energyEfficiency: 95
  },
  SWITCH: {
    powerConsumption: 2,
    energyEfficiency: 98
  },
  FAN: {
    powerConsumption: 75,
    energyEfficiency: 75
  },
  SECURITY_CAMERA: {
    powerConsumption: 15,
    energyEfficiency: 70
  },
  DOOR_LOCK: {
    powerConsumption: 3,
    energyEfficiency: 90
  },
  SENSOR: {
    powerConsumption: 1,
    energyEfficiency: 95
  },
  SPEAKER: {
    powerConsumption: 30,
    energyEfficiency: 85
  },
  TV: {
    powerConsumption: 150,
    energyEfficiency: 70
  },
  APPLIANCE: {
    powerConsumption: 100,
    energyEfficiency: 75
  }
};

// Device state templates for simulation
export const DEVICE_STATE_TEMPLATES: Record<DeviceType, DeviceState> = {
  THERMOSTAT: {
    power: true,
    temperature: 22,
    targetTemperature: 22,
    mode: 'auto'
  },
  LIGHT: {
    power: false,
    brightness: 80,
    color: { r: 255, g: 255, b: 255 }
  },
  PLUG: {
    power: false
  },
  SWITCH: {
    power: false
  },
  FAN: {
    power: false,
    fanSpeed: 50,
    mode: 'auto'
  },
  SECURITY_CAMERA: {
    power: true,
    motion: false
  },
  DOOR_LOCK: {
    power: true,
    locked: false
  },
  SENSOR: {
    power: true,
    temperature: 22,
    humidity: 45,
    motion: false,
    contact: false
  },
  SPEAKER: {
    power: false,
    volume: 50,
    mode: 'standby'
  },
  TV: {
    power: false,
    volume: 25,
    mode: 'tv'
  },
  APPLIANCE: {
    power: false,
    mode: 'off'
  }
};