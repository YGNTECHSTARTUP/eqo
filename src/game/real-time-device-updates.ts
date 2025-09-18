// Real-time Device Status Update System
// Event-driven status synchronization for smart devices

import { SmartDevice, DeviceAction, DeviceControlAction, SmartMeterReading, WeatherData } from '@/types/game'
import { homeAutomationControl } from './home-automation-control'
import { dataSimulationService } from './data-simulation'
import { generateId } from '@/lib/utils'

export interface DeviceStatusUpdate {
  id: string
  deviceId: string
  timestamp: Date
  changes: {
    field: string
    oldValue: any
    newValue: any
  }[]
  source: 'user_action' | 'automation' | 'external' | 'simulation' | 'weather_response'
  impactMetrics?: {
    powerDelta: number
    efficiencyChange: number
    estimatedSavings: number
  }
}

export interface DeviceSubscription {
  id: string
  deviceId?: string // If undefined, subscribes to all devices
  callback: (update: DeviceStatusUpdate) => void
  filters?: {
    fields?: string[]
    sources?: DeviceStatusUpdate['source'][]
    minPowerDelta?: number
  }
}

export interface RealtimeDeviceMetrics {
  deviceId: string
  timestamp: Date
  metrics: {
    currentPower: number
    efficiency: number
    temperature?: number
    brightness?: number
    uptime: number
    responseTime: number
    lastAction?: Date
    errorCount: number
    energySavedToday: number
    co2SavedToday: number
    costSavedToday: number
  }
}

export class RealTimeDeviceUpdateService {
  private subscriptions: Map<string, DeviceSubscription> = new Map()
  private deviceMetrics: Map<string, RealtimeDeviceMetrics> = new Map()
  private updateHistory: DeviceStatusUpdate[] = []
  private simulationIntervals: Map<string, NodeJS.Timeout> = new Map()
  private isRunning: boolean = false

  constructor() {
    this.initializeDeviceMetrics()
    this.setupDataSubscriptions()
  }

  private initializeDeviceMetrics() {
    const devices = homeAutomationControl.getDevices()
    
    devices.forEach(device => {
      const metrics: RealtimeDeviceMetrics = {
        deviceId: device.id,
        timestamp: new Date(),
        metrics: {
          currentPower: device.currentPower,
          efficiency: this.calculateCurrentEfficiency(device),
          temperature: device.capabilities.find(c => c.type === 'temperature')?.currentValue,
          brightness: device.capabilities.find(c => c.type === 'brightness')?.currentValue,
          uptime: Math.random() * 24 * 60 * 60 * 1000, // Random uptime in ms
          responseTime: 50 + Math.random() * 200, // 50-250ms response time
          errorCount: 0,
          energySavedToday: Math.random() * 5,
          co2SavedToday: Math.random() * 3,
          costSavedToday: Math.random() * 50
        }
      }
      
      this.deviceMetrics.set(device.id, metrics)
    })

    console.log(`📊 Initialized metrics for ${devices.length} devices`)
  }

  private setupDataSubscriptions() {
    // Subscribe to energy data changes
    const unsubscribeEnergy = dataSimulationService.subscribeToSmartMeterData((reading: SmartMeterReading) => {
      this.handleEnergyDataUpdate(reading)
    })

    // Subscribe to weather data changes
    const unsubscribeWeather = dataSimulationService.subscribeToWeatherData((weather: WeatherData) => {
      this.handleWeatherDataUpdate(weather)
    })
  }

  private calculateCurrentEfficiency(device: SmartDevice): number {
    let efficiency = 80 // Base efficiency
    
    switch (device.type) {
      case 'thermostat':
        const temp = device.capabilities.find(c => c.type === 'temperature')?.currentValue || 24
        efficiency = temp > 25 ? 90 : 70
        break
      case 'lights':
        const brightness = device.capabilities.find(c => c.type === 'brightness')?.currentValue || 80
        efficiency = brightness < 80 ? 85 : 75
        break
      case 'appliance':
        const mode = device.settings.mode
        efficiency = mode === 'eco' ? 95 : mode === 'auto' ? 80 : 65
        break
    }
    
    return efficiency
  }

  // Real-time update methods
  start(): void {
    if (this.isRunning) return
    
    this.isRunning = true
    this.startDeviceSimulation()
    console.log('🔄 Real-time device updates started')
  }

  stop(): void {
    if (!this.isRunning) return
    
    this.isRunning = false
    this.stopDeviceSimulation()
    console.log('⏹️ Real-time device updates stopped')
  }

  private startDeviceSimulation(): void {
    const devices = homeAutomationControl.getDevices()
    
    devices.forEach(device => {
      // Create periodic status updates for each device
      const interval = setInterval(() => {
        this.simulateDeviceStatusChange(device)
      }, 5000 + Math.random() * 10000) // 5-15 seconds
      
      this.simulationIntervals.set(device.id, interval)
    })
  }

  private stopDeviceSimulation(): void {
    for (const interval of this.simulationIntervals.values()) {
      clearInterval(interval)
    }
    this.simulationIntervals.clear()
  }

  private simulateDeviceStatusChange(device: SmartDevice): void {
    const oldMetrics = this.deviceMetrics.get(device.id)
    if (!oldMetrics) return

    const changes: DeviceStatusUpdate['changes'] = []
    
    // Simulate minor power fluctuations
    const powerDelta = (Math.random() - 0.5) * 100 // ±50W
    const newPower = Math.max(0, device.currentPower + powerDelta)
    
    if (Math.abs(powerDelta) > 10) {
      changes.push({
        field: 'currentPower',
        oldValue: device.currentPower,
        newValue: newPower
      })
      
      device.currentPower = newPower
    }

    // Update efficiency based on current settings
    const oldEfficiency = oldMetrics.metrics.efficiency
    const newEfficiency = this.calculateCurrentEfficiency(device)
    
    if (Math.abs(newEfficiency - oldEfficiency) > 2) {
      changes.push({
        field: 'efficiency',
        oldValue: oldEfficiency,
        newValue: newEfficiency
      })
    }

    // Update device status occasionally
    if (Math.random() < 0.05) { // 5% chance
      const possibleStatuses: SmartDevice['status'][] = ['online', 'offline', 'error']
      const newStatus = possibleStatuses[Math.floor(Math.random() * possibleStatuses.length)]
      
      if (newStatus !== device.status) {
        changes.push({
          field: 'status',
          oldValue: device.status,
          newValue: newStatus
        })
        
        device.status = newStatus
      }
    }

    // Update metrics
    const newMetrics: RealtimeDeviceMetrics = {
      ...oldMetrics,
      timestamp: new Date(),
      metrics: {
        ...oldMetrics.metrics,
        currentPower: newPower,
        efficiency: newEfficiency,
        responseTime: 50 + Math.random() * 200,
        energySavedToday: oldMetrics.metrics.energySavedToday + Math.random() * 0.1,
        co2SavedToday: oldMetrics.metrics.co2SavedToday + Math.random() * 0.05,
        costSavedToday: oldMetrics.metrics.costSavedToday + Math.random() * 2
      }
    }
    
    this.deviceMetrics.set(device.id, newMetrics)

    // Emit update if there are changes
    if (changes.length > 0) {
      const update: DeviceStatusUpdate = {
        id: generateId(),
        deviceId: device.id,
        timestamp: new Date(),
        changes,
        source: 'simulation',
        impactMetrics: {
          powerDelta,
          efficiencyChange: newEfficiency - oldEfficiency,
          estimatedSavings: Math.abs(powerDelta) * 0.01 // Rough estimate
        }
      }

      this.emitDeviceUpdate(update)
    }
  }

  private handleEnergyDataUpdate(reading: SmartMeterReading): void {
    // Update device metrics based on total energy consumption changes
    const totalConsumption = reading.powerConsumption
    const devices = homeAutomationControl.getDevices()
    const totalDevicePower = devices.reduce((sum, device) => sum + device.currentPower, 0)
    
    // Distribute consumption changes across devices proportionally
    devices.forEach(device => {
      const proportion = device.currentPower / totalDevicePower
      const deviceConsumption = totalConsumption * proportion
      
      if (Math.abs(deviceConsumption - device.currentPower) > 50) {
        const update: DeviceStatusUpdate = {
          id: generateId(),
          deviceId: device.id,
          timestamp: new Date(),
          changes: [{
            field: 'currentPower',
            oldValue: device.currentPower,
            newValue: deviceConsumption
          }],
          source: 'external',
          impactMetrics: {
            powerDelta: deviceConsumption - device.currentPower,
            efficiencyChange: 0,
            estimatedSavings: Math.abs(deviceConsumption - device.currentPower) * 0.01
          }
        }

        device.currentPower = deviceConsumption
        this.emitDeviceUpdate(update)
      }
    })
  }

  private handleWeatherDataUpdate(weather: WeatherData): void {
    const temperature = weather.current.temperature
    const devices = homeAutomationControl.getDevices()
    
    // Update climate control devices based on weather
    devices.forEach(device => {
      if (device.type === 'thermostat' || device.type === 'appliance') {
        const tempCapability = device.capabilities.find(c => c.type === 'temperature')
        if (!tempCapability) return
        
        let targetAdjustment = 0
        
        // Adjust based on weather conditions
        if (temperature > 35) {
          targetAdjustment = -2 // Lower target temp in extreme heat
        } else if (temperature < 18) {
          targetAdjustment = 2 // Raise target temp in cold weather
        }
        
        if (targetAdjustment !== 0) {
          const newTarget = Math.max(
            tempCapability.range.min,
            Math.min(tempCapability.range.max, tempCapability.currentValue + targetAdjustment)
          )
          
          if (newTarget !== tempCapability.currentValue) {
            const update: DeviceStatusUpdate = {
              id: generateId(),
              deviceId: device.id,
              timestamp: new Date(),
              changes: [{
                field: 'temperature',
                oldValue: tempCapability.currentValue,
                newValue: newTarget
              }],
              source: 'weather_response',
              impactMetrics: {
                powerDelta: targetAdjustment * 50, // Rough estimate
                efficiencyChange: targetAdjustment > 0 ? -5 : 5,
                estimatedSavings: Math.abs(targetAdjustment) * 0.5
              }
            }

            tempCapability.currentValue = newTarget
            device.settings.targetTemperature = newTarget
            this.emitDeviceUpdate(update)
          }
        }
      }
    })
  }

  // Device action tracking
  trackDeviceAction(action: DeviceControlAction): void {
    const device = homeAutomationControl.getDevice(action.deviceId)
    if (!device) return

    const update: DeviceStatusUpdate = {
      id: generateId(),
      deviceId: action.deviceId,
      timestamp: action.timestamp,
      changes: [{
        field: action.action.type,
        oldValue: this.getPreviousValue(device, action.action),
        newValue: action.action.value
      }],
      source: 'user_action',
      impactMetrics: {
        powerDelta: this.calculatePowerDelta(device, action.action),
        efficiencyChange: this.calculateEfficiencyChange(device, action.action),
        estimatedSavings: action.energyImpact.estimatedSavings
      }
    }

    this.emitDeviceUpdate(update)
    this.updateDeviceMetrics(action.deviceId, update)
  }

  private getPreviousValue(device: SmartDevice, action: DeviceAction): any {
    switch (action.type) {
      case 'set_power':
        return device.capabilities.find(c => c.type === 'power_control')?.currentValue
      case 'set_temperature':
        return device.capabilities.find(c => c.type === 'temperature')?.currentValue
      case 'set_brightness':
        return device.capabilities.find(c => c.type === 'brightness')?.currentValue
      case 'set_mode':
        return device.settings.mode
      default:
        return null
    }
  }

  private calculatePowerDelta(device: SmartDevice, action: DeviceAction): number {
    switch (action.type) {
      case 'set_power':
        return action.value ? device.currentPower : -device.currentPower
      case 'set_temperature':
        if (device.type === 'thermostat' || device.type === 'appliance') {
          const currentTemp = device.capabilities.find(c => c.type === 'temperature')?.currentValue || 24
          return (action.value - currentTemp) * -50 // -50W per degree
        }
        break
      case 'set_brightness':
        if (device.type === 'lights') {
          const currentBrightness = device.capabilities.find(c => c.type === 'brightness')?.currentValue || 80
          return (action.value - currentBrightness) * 0.5 // 0.5W per brightness point
        }
        break
    }
    return 0
  }

  private calculateEfficiencyChange(device: SmartDevice, action: DeviceAction): number {
    switch (action.type) {
      case 'set_mode':
        if (action.value === 'eco') return 15
        if (action.value === 'efficiency') return 10
        return -5
      case 'set_temperature':
        // Higher temps in cooling = better efficiency
        return action.value > 24 ? 5 : -5
      case 'set_brightness':
        return action.value < 80 ? 3 : -2
      default:
        return 0
    }
  }

  private updateDeviceMetrics(deviceId: string, update: DeviceStatusUpdate): void {
    const metrics = this.deviceMetrics.get(deviceId)
    if (!metrics) return

    const newMetrics: RealtimeDeviceMetrics = {
      ...metrics,
      timestamp: update.timestamp,
      metrics: {
        ...metrics.metrics,
        lastAction: update.timestamp,
        responseTime: 100 + Math.random() * 100, // Simulate response time
      }
    }

    // Update specific metrics based on update
    if (update.impactMetrics) {
      newMetrics.metrics.currentPower += update.impactMetrics.powerDelta
      newMetrics.metrics.efficiency += update.impactMetrics.efficiencyChange
      newMetrics.metrics.energySavedToday += update.impactMetrics.estimatedSavings
    }

    this.deviceMetrics.set(deviceId, newMetrics)
  }

  private emitDeviceUpdate(update: DeviceStatusUpdate): void {
    // Store update in history
    this.updateHistory.unshift(update)
    if (this.updateHistory.length > 1000) {
      this.updateHistory = this.updateHistory.slice(0, 1000)
    }

    // Notify all relevant subscribers
    for (const subscription of this.subscriptions.values()) {
      if (this.shouldNotifySubscription(subscription, update)) {
        try {
          subscription.callback(update)
        } catch (error) {
          console.error('Error in device update callback:', error)
        }
      }
    }

    console.log(`🔄 Device update: ${update.deviceId} - ${update.changes.length} changes from ${update.source}`)
  }

  private shouldNotifySubscription(subscription: DeviceSubscription, update: DeviceStatusUpdate): boolean {
    // Check device filter
    if (subscription.deviceId && subscription.deviceId !== update.deviceId) {
      return false
    }

    // Check filters
    if (subscription.filters) {
      const { fields, sources, minPowerDelta } = subscription.filters

      if (fields && !update.changes.some(change => fields.includes(change.field))) {
        return false
      }

      if (sources && !sources.includes(update.source)) {
        return false
      }

      if (minPowerDelta && update.impactMetrics && 
          Math.abs(update.impactMetrics.powerDelta) < minPowerDelta) {
        return false
      }
    }

    return true
  }

  // Subscription management
  subscribe(subscription: Omit<DeviceSubscription, 'id'>): string {
    const id = generateId()
    const fullSubscription: DeviceSubscription = { ...subscription, id }
    
    this.subscriptions.set(id, fullSubscription)
    console.log(`📱 Device subscription created: ${id}`)
    
    return id
  }

  unsubscribe(subscriptionId: string): void {
    this.subscriptions.delete(subscriptionId)
    console.log(`📱 Device subscription removed: ${subscriptionId}`)
  }

  // Public API methods
  getDeviceMetrics(deviceId?: string): RealtimeDeviceMetrics[] {
    if (deviceId) {
      const metrics = this.deviceMetrics.get(deviceId)
      return metrics ? [metrics] : []
    }
    
    return Array.from(this.deviceMetrics.values())
  }

  getUpdateHistory(deviceId?: string, limit: number = 50): DeviceStatusUpdate[] {
    let history = this.updateHistory
    
    if (deviceId) {
      history = history.filter(update => update.deviceId === deviceId)
    }
    
    return history.slice(0, limit)
  }

  getCurrentDeviceStatus(deviceId: string): SmartDevice | null {
    return homeAutomationControl.getDevice(deviceId) || null
  }

  getAllDevicesStatus(): SmartDevice[] {
    return homeAutomationControl.getDevices()
  }

  // Utility methods for components
  subscribeToDevice(deviceId: string, callback: (update: DeviceStatusUpdate) => void): string {
    return this.subscribe({
      deviceId,
      callback,
      filters: {
        sources: ['user_action', 'automation', 'weather_response']
      }
    })
  }

  subscribeToAllDevices(callback: (update: DeviceStatusUpdate) => void): string {
    return this.subscribe({
      callback,
      filters: {
        minPowerDelta: 10 // Only notify for significant changes
      }
    })
  }

  // Cleanup
  destroy(): void {
    this.stop()
    this.subscriptions.clear()
    this.deviceMetrics.clear()
    this.updateHistory = []
    console.log('🧹 Real-time device update service destroyed')
  }
}

// Global instance
export const realTimeDeviceUpdates = new RealTimeDeviceUpdateService()

// Export types for external use
export type { DeviceStatusUpdate, DeviceSubscription, RealtimeDeviceMetrics }