// Smart Home API Integration Service
// Centralized service for connecting with various smart home platforms

import axios from 'axios'
import { prisma } from '@/lib/database'

// Types for smart home platforms
export interface SmartHomeDevice {
  id: string
  name: string
  type: 'light' | 'thermostat' | 'plug' | 'switch' | 'sensor' | 'lock' | 'camera'
  brand: string
  model?: string
  room?: string
  isOnline: boolean
  powerConsumption: number // Watts
  energyEfficiency: number // Percentage
  capabilities: string[]
  state: Record<string, any>
  platformData: Record<string, any>
}

export interface DeviceAction {
  type: string
  parameters: Record<string, any>
  energyImpact?: number
  costImpact?: number
}

export interface SmartHomePlatform {
  name: string
  isConnected: boolean
  apiKey?: string
  baseUrl: string
  authToken?: string
  refreshToken?: string
  tokenExpiresAt?: Date
}

// Abstract base class for smart home platform integrations
export abstract class SmartHomePlatformService {
  protected platform: SmartHomePlatform
  protected axios: any

  constructor(platform: SmartHomePlatform) {
    this.platform = platform
    this.axios = axios.create({
      baseURL: platform.baseUrl,
      timeout: 10000,
      headers: {
        'User-Agent': 'EcoQuest-RPG/1.0'
      }
    })
  }

  abstract authenticate(): Promise<boolean>
  abstract getDevices(): Promise<SmartHomeDevice[]>
  abstract executeAction(deviceId: string, action: DeviceAction): Promise<boolean>
  abstract getDeviceState(deviceId: string): Promise<Record<string, any>>
  abstract subscribeToEvents(callback: (event: any) => void): Promise<void>
}

// Philips Hue Integration
export class PhilipsHueService extends SmartHomePlatformService {
  
  async authenticate(): Promise<boolean> {
    try {
      if (!this.platform.apiKey) {
        // Create new user (requires physical button press on bridge)
        const response = await this.axios.post('/', {
          devicetype: 'EcoQuest#RPG'
        })
        
        if (response.data[0]?.error?.type === 101) {
          throw new Error('Please press the link button on your Philips Hue bridge')
        }
        
        this.platform.apiKey = response.data[0]?.success?.username
        return true
      }
      
      // Test existing API key
      const response = await this.axios.get(`/${this.platform.apiKey}/lights`)
      return response.status === 200
      
    } catch (error) {
      console.error('Philips Hue authentication failed:', error)
      return false
    }
  }
  
  async getDevices(): Promise<SmartHomeDevice[]> {
    try {
      const response = await this.axios.get(`/${this.platform.apiKey}/lights`)
      const lights = response.data
      
      return Object.entries(lights).map(([id, light]: [string, any]) => ({
        id: `hue_${id}`,
        name: light.name,
        type: 'light' as const,
        brand: 'Philips',
        model: light.type,
        room: light.config?.room || 'Unknown',
        isOnline: light.state.reachable,
        powerConsumption: this.calculateLightPowerConsumption(light),
        energyEfficiency: 92, // LED lights are typically 92% efficient
        capabilities: ['on_off', 'brightness', 'color', 'color_temperature'],
        state: {
          on: light.state.on,
          brightness: light.state.bri,
          hue: light.state.hue,
          saturation: light.state.sat,
          colorTemperature: light.state.ct
        },
        platformData: light
      }))
      
    } catch (error) {
      console.error('Failed to get Philips Hue devices:', error)
      return []
    }
  }
  
  async executeAction(deviceId: string, action: DeviceAction): Promise<boolean> {
    try {
      const lightId = deviceId.replace('hue_', '')
      const endpoint = `/${this.platform.apiKey}/lights/${lightId}/state`
      
      let stateChange: Record<string, any> = {}
      
      switch (action.type) {
        case 'turn_on':
          stateChange = { on: true, ...action.parameters }
          break
        case 'turn_off':
          stateChange = { on: false }
          break
        case 'set_brightness':
          stateChange = { bri: action.parameters.brightness }
          break
        case 'set_color':
          stateChange = { 
            hue: action.parameters.hue,
            sat: action.parameters.saturation 
          }
          break
        case 'set_color_temperature':
          stateChange = { ct: action.parameters.colorTemperature }
          break
        default:
          throw new Error(`Unsupported action: ${action.type}`)
      }
      
      const response = await this.axios.put(endpoint, stateChange)
      return response.status === 200
      
    } catch (error) {
      console.error('Failed to execute Philips Hue action:', error)
      return false
    }
  }
  
  async getDeviceState(deviceId: string): Promise<Record<string, any>> {
    try {
      const lightId = deviceId.replace('hue_', '')
      const response = await this.axios.get(`/${this.platform.apiKey}/lights/${lightId}`)
      return response.data.state
      
    } catch (error) {
      console.error('Failed to get Philips Hue device state:', error)
      return {}
    }
  }
  
  async subscribeToEvents(callback: (event: any) => void): Promise<void> {
    // Philips Hue doesn't have real-time events, so we'll poll
    const pollInterval = setInterval(async () => {
      try {
        const devices = await this.getDevices()
        callback({ type: 'device_update', devices })
      } catch (error) {
        console.error('Philips Hue polling error:', error)
      }
    }, 30000) // Poll every 30 seconds
    
    // Store interval ID for cleanup
    process.on('SIGINT', () => clearInterval(pollInterval))
  }
  
  private calculateLightPowerConsumption(light: any): number {
    // Estimate power consumption based on brightness and light type
    const maxWattage = light.type === 'Color light' ? 9 : 
                      light.type === 'Dimmable light' ? 9.5 : 6
    const brightness = light.state.bri / 254 // Normalize to 0-1
    const isOn = light.state.on ? 1 : 0
    
    return maxWattage * brightness * isOn
  }
}

// TP-Link Kasa Integration
export class TPLinkKasaService extends SmartHomePlatformService {
  
  async authenticate(): Promise<boolean> {
    try {
      const response = await this.axios.post('/login', {
        appType: 'Kasa_Android',
        cloudUserName: process.env.KASA_USERNAME,
        cloudPassword: process.env.KASA_PASSWORD,
        terminalUUID: 'ecoquest-rpg-uuid'
      })
      
      if (response.data.error_code === 0) {
        this.platform.authToken = response.data.result.token
        return true
      }
      
      return false
      
    } catch (error) {
      console.error('TP-Link Kasa authentication failed:', error)
      return false
    }
  }
  
  async getDevices(): Promise<SmartHomeDevice[]> {
    try {
      const response = await this.axios.post('/getDeviceList', {
        token: this.platform.authToken
      })
      
      if (response.data.error_code !== 0) {
        throw new Error('Failed to get device list')
      }
      
      return response.data.result.deviceList.map((device: any) => ({
        id: `kasa_${device.deviceId}`,
        name: device.alias,
        type: this.mapKasaDeviceType(device.deviceType),
        brand: 'TP-Link',
        model: device.deviceModel,
        room: device.deviceRegion || 'Unknown',
        isOnline: device.status === 1,
        powerConsumption: this.calculateKasaPowerConsumption(device),
        energyEfficiency: 89, // Smart plugs are typically 89% efficient
        capabilities: this.getKasaCapabilities(device.deviceType),
        state: {
          on: device.deviceOn === 1,
          ...device.deviceState
        },
        platformData: device
      }))
      
    } catch (error) {
      console.error('Failed to get TP-Link Kasa devices:', error)
      return []
    }
  }
  
  async executeAction(deviceId: string, action: DeviceAction): Promise<boolean> {
    try {
      const kasaDeviceId = deviceId.replace('kasa_', '')
      
      const requestData: Record<string, any> = {
        token: this.platform.authToken,
        deviceId: kasaDeviceId
      }
      
      switch (action.type) {
        case 'turn_on':
          requestData.state = 1
          break
        case 'turn_off':
          requestData.state = 0
          break
        default:
          throw new Error(`Unsupported action: ${action.type}`)
      }
      
      const response = await this.axios.post('/passthrough', requestData)
      return response.data.error_code === 0
      
    } catch (error) {
      console.error('Failed to execute TP-Link Kasa action:', error)
      return false
    }
  }
  
  async getDeviceState(deviceId: string): Promise<Record<string, any>> {
    try {
      const kasaDeviceId = deviceId.replace('kasa_', '')
      const response = await this.axios.post('/getDeviceInfo', {
        token: this.platform.authToken,
        deviceId: kasaDeviceId
      })
      
      return response.data.result || {}
      
    } catch (error) {
      console.error('Failed to get TP-Link Kasa device state:', error)
      return {}
    }
  }
  
  async subscribeToEvents(callback: (event: any) => void): Promise<void> {
    // TP-Link Kasa doesn't have real-time events, so we'll poll
    const pollInterval = setInterval(async () => {
      try {
        const devices = await this.getDevices()
        callback({ type: 'device_update', devices })
      } catch (error) {
        console.error('TP-Link Kasa polling error:', error)
      }
    }, 60000) // Poll every minute
    
    process.on('SIGINT', () => clearInterval(pollInterval))
  }
  
  private mapKasaDeviceType(deviceType: string): SmartHomeDevice['type'] {
    const typeMap: Record<string, SmartHomeDevice['type']> = {
      'IOT.SMARTPLUGSWITCH': 'plug',
      'IOT.SMARTBULB': 'light',
      'IOT.SMARTSWITCH': 'switch'
    }
    return typeMap[deviceType] || 'plug'
  }
  
  private getKasaCapabilities(deviceType: string): string[] {
    const capabilityMap: Record<string, string[]> = {
      'IOT.SMARTPLUGSWITCH': ['on_off', 'energy_monitoring'],
      'IOT.SMARTBULB': ['on_off', 'brightness'],
      'IOT.SMARTSWITCH': ['on_off']
    }
    return capabilityMap[deviceType] || ['on_off']
  }
  
  private calculateKasaPowerConsumption(device: any): number {
    // Use actual power readings if available, otherwise estimate
    if (device.currentPowerDbm) {
      return device.currentPowerDbm / 1000 // Convert from mW to W
    }
    
    // Estimate based on device type and state
    const estimatedWattage = device.deviceType === 'IOT.SMARTBULB' ? 9 : 0.5
    return device.deviceOn === 1 ? estimatedWattage : 0.1 // Standby power
  }
}

// Main Smart Home Service Manager
export class SmartHomeService {
  private platforms: Map<string, SmartHomePlatformService> = new Map()
  private userId: string
  
  constructor(userId: string) {
    this.userId = userId
  }
  
  // Initialize platform connections
  async initializePlatforms(): Promise<void> {
    try {
      // Initialize Philips Hue
      const hueConfig: SmartHomePlatform = {
        name: 'Philips Hue',
        isConnected: false,
        baseUrl: process.env.PHILIPS_HUE_BRIDGE_URL || 'http://192.168.1.100/api',
        apiKey: process.env.PHILIPS_HUE_API_KEY
      }
      
      const hueService = new PhilipsHueService(hueConfig)
      if (await hueService.authenticate()) {
        hueConfig.isConnected = true
        this.platforms.set('philips_hue', hueService)
      }
      
      // Initialize TP-Link Kasa
      const kasaConfig: SmartHomePlatform = {
        name: 'TP-Link Kasa',
        isConnected: false,
        baseUrl: 'https://wap.tplinkcloud.com'
      }
      
      const kasaService = new TPLinkKasaService(kasaConfig)
      if (await kasaService.authenticate()) {
        kasaConfig.isConnected = true
        this.platforms.set('tplink_kasa', kasaService)
      }
      
    } catch (error) {
      console.error('Failed to initialize smart home platforms:', error)
    }
  }
  
  // Get all devices from all platforms
  async getAllDevices(): Promise<SmartHomeDevice[]> {
    const allDevices: SmartHomeDevice[] = []
    
    for (const [platformName, service] of this.platforms) {
      try {
        const devices = await service.getDevices()
        allDevices.push(...devices)
      } catch (error) {
        console.error(`Failed to get devices from ${platformName}:`, error)
      }
    }
    
    return allDevices
  }
  
  // Synchronize devices with database
  async syncDevicesWithDatabase(): Promise<void> {
    try {
      const devices = await this.getAllDevices()
      
      for (const device of devices) {
        await prisma.smartDevice.upsert({
          where: {
            userId_deviceId: {
              userId: this.userId,
              deviceId: device.id
            }
          },
          update: {
            name: device.name,
            type: device.type,
            brand: device.brand,
            model: device.model,
            room: device.room,
            isOnline: device.isOnline,
            powerConsumption: device.powerConsumption,
            energyEfficiency: device.energyEfficiency,
            platformData: device.platformData,
            updatedAt: new Date()
          },
          create: {
            userId: this.userId,
            deviceId: device.id,
            name: device.name,
            type: device.type,
            brand: device.brand,
            model: device.model,
            room: device.room,
            isOnline: device.isOnline,
            powerConsumption: device.powerConsumption,
            energyEfficiency: device.energyEfficiency,
            platform: this.getPlatformName(device.id),
            platformData: device.platformData
          }
        })
      }
      
    } catch (error) {
      console.error('Failed to sync devices with database:', error)
    }
  }
  
  // Execute device action
  async executeDeviceAction(deviceId: string, action: DeviceAction): Promise<boolean> {
    try {
      const platformName = this.getPlatformName(deviceId)
      const service = this.platforms.get(platformName)
      
      if (!service) {
        throw new Error(`Platform not found for device: ${deviceId}`)
      }
      
      const success = await service.executeAction(deviceId, action)
      
      if (success) {
        // Log the action to database
        await prisma.deviceAction.create({
          data: {
            userId: this.userId,
            deviceId: (await prisma.smartDevice.findFirst({
              where: { deviceId, userId: this.userId }
            }))?.id || '',
            actionType: action.type,
            actionData: action.parameters,
            energyImpact: action.energyImpact,
            costImpact: action.costImpact,
            triggeredBy: 'user'
          }
        })
      }
      
      return success
      
    } catch (error) {
      console.error('Failed to execute device action:', error)
      return false
    }
  }
  
  // Get real-time device state
  async getDeviceState(deviceId: string): Promise<Record<string, any>> {
    try {
      const platformName = this.getPlatformName(deviceId)
      const service = this.platforms.get(platformName)
      
      if (!service) {
        throw new Error(`Platform not found for device: ${deviceId}`)
      }
      
      return await service.getDeviceState(deviceId)
      
    } catch (error) {
      console.error('Failed to get device state:', error)
      return {}
    }
  }
  
  // Subscribe to all platform events
  async subscribeToAllEvents(callback: (event: any) => void): Promise<void> {
    for (const [platformName, service] of this.platforms) {
      try {
        await service.subscribeToEvents((event) => {
          callback({ platform: platformName, ...event })
        })
      } catch (error) {
        console.error(`Failed to subscribe to ${platformName} events:`, error)
      }
    }
  }
  
  private getPlatformName(deviceId: string): string {
    if (deviceId.startsWith('hue_')) return 'philips_hue'
    if (deviceId.startsWith('kasa_')) return 'tplink_kasa'
    return 'unknown'
  }
}

export default SmartHomeService