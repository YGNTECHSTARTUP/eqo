// Home Automation Control System for EcoQuest RPG
// Smart device management and automation with quest integration

import { SmartDevice, DeviceAction, Automation, Schedule, EnergyImpact, DeviceCapability } from '@/types/game'
import { aiQuestIntegrationService } from './ai-quest-integration'
import { dataSimulationService } from './data-simulation'
import { generateId } from '@/lib/utils'

export interface DeviceControlAction {
  id: string
  deviceId: string
  action: DeviceAction
  timestamp: Date
  userId: string
  energyImpact: EnergyImpact
  questObjectives?: string[] // Quest objectives this action affects
}

export interface AutomationRule {
  id: string
  name: string
  description: string
  enabled: boolean
  priority: number
  conditions: AutomationCondition[]
  actions: DeviceAction[]
  schedule?: Schedule
  energySavingPotential: number
  questRelevance: string[]
  lastTriggered?: Date
  executionCount: number
}

export interface AutomationCondition {
  type: 'time' | 'weather' | 'energy_usage' | 'device_state' | 'quest_progress' | 'user_presence'
  operator: 'equals' | 'greater_than' | 'less_than' | 'between' | 'contains'
  value: any
  deviceId?: string
}

export interface DeviceControlSettings {
  enableAutomation: boolean
  energyOptimizationMode: 'eco' | 'balanced' | 'performance' | 'custom'
  questIntegrationLevel: 'none' | 'basic' | 'full'
  automationSensitivity: 'conservative' | 'moderate' | 'aggressive'
  safetyOverrides: boolean
}

export interface DeviceScene {
  id: string
  name: string
  description: string
  icon: string
  category: 'energy_saving' | 'comfort' | 'security' | 'entertainment' | 'custom'
  devices: {
    deviceId: string
    settings: { [key: string]: any }
    priority: number
  }[]
  estimatedSavings: EnergyImpact
  questBonus?: {
    category: string
    multiplier: number
  }
}

export class HomeAutomationControlSystem {
  private devices: Map<string, SmartDevice> = new Map()
  private automationRules: Map<string, AutomationRule> = new Map()
  private deviceScenes: Map<string, DeviceScene> = new Map()
  private controlHistory: DeviceControlAction[] = []
  private activeAutomations: Set<string> = new Set()
  private settings: DeviceControlSettings
  private eventSubscriptions: Map<string, () => void> = new Map()

  constructor() {
    this.settings = {
      enableAutomation: true,
      energyOptimizationMode: 'balanced',
      questIntegrationLevel: 'full',
      automationSensitivity: 'moderate',
      safetyOverrides: true
    }

    this.initializeDefaultDevices()
    this.initializeDefaultAutomations()
    this.initializeDefaultScenes()
    this.setupEventSubscriptions()
  }

  private initializeDefaultDevices() {
    const defaultDevices: SmartDevice[] = [
      {
        id: 'thermostat-main',
        name: 'Living Room Thermostat',
        type: 'thermostat',
        location: 'Living Room',
        status: 'online',
        currentPower: 150,
        isControllable: true,
        capabilities: [
          {
            type: 'temperature',
            currentValue: 24,
            range: { min: 16, max: 32 },
            unit: '°C'
          },
          {
            type: 'mode',
            currentValue: 'auto',
            range: { min: 0, max: 4 },
            unit: 'mode'
          }
        ],
        settings: {
          targetTemperature: 24,
          mode: 'auto',
          schedules: [],
          automations: []
        },
        energyImpact: {
          estimatedSavings: 5.2,
          co2Reduction: 3.8,
          costSavings: 45
        }
      },
      {
        id: 'lights-living',
        name: 'Living Room Lights',
        type: 'lights',
        location: 'Living Room',
        status: 'online',
        currentPower: 60,
        isControllable: true,
        capabilities: [
          {
            type: 'brightness',
            currentValue: 80,
            range: { min: 0, max: 100 },
            unit: '%'
          },
          {
            type: 'power_control',
            currentValue: 1,
            range: { min: 0, max: 1 },
            unit: 'boolean'
          }
        ],
        settings: {
          brightness: 80,
          color: '#ffffff',
          schedules: [],
          automations: []
        },
        energyImpact: {
          estimatedSavings: 1.5,
          co2Reduction: 1.1,
          costSavings: 12
        }
      },
      {
        id: 'smart-plug-1',
        name: 'Entertainment Center',
        type: 'plugs',
        location: 'Living Room',
        status: 'online',
        currentPower: 85,
        isControllable: true,
        capabilities: [
          {
            type: 'power_control',
            currentValue: 1,
            range: { min: 0, max: 1 },
            unit: 'boolean'
          }
        ],
        settings: {
          autoShutoff: true,
          schedules: [],
          automations: []
        },
        energyImpact: {
          estimatedSavings: 2.1,
          co2Reduction: 1.5,
          costSavings: 18
        }
      },
      {
        id: 'ac-bedroom',
        name: 'Bedroom AC',
        type: 'appliance',
        location: 'Bedroom',
        status: 'online',
        currentPower: 1200,
        isControllable: true,
        capabilities: [
          {
            type: 'temperature',
            currentValue: 22,
            range: { min: 16, max: 30 },
            unit: '°C'
          },
          {
            type: 'power_control',
            currentValue: 1,
            range: { min: 0, max: 1 },
            unit: 'boolean'
          }
        ],
        settings: {
          targetTemperature: 22,
          mode: 'cool',
          schedules: [],
          automations: []
        },
        energyImpact: {
          estimatedSavings: 8.5,
          co2Reduction: 6.2,
          costSavings: 75
        }
      }
    ]

    defaultDevices.forEach(device => {
      this.devices.set(device.id, device)
    })

    console.log(`🏠 Initialized ${defaultDevices.length} default smart devices`)
  }

  private initializeDefaultAutomations() {
    const defaultAutomations: AutomationRule[] = [
      {
        id: 'evening-energy-saver',
        name: 'Evening Energy Saver',
        description: 'Automatically optimize devices for evening energy savings',
        enabled: true,
        priority: 1,
        conditions: [
          {
            type: 'time',
            operator: 'greater_than',
            value: 18
          },
          {
            type: 'energy_usage',
            operator: 'greater_than',
            value: 3000
          }
        ],
        actions: [
          {
            type: 'set_temperature',
            value: 26
          },
          {
            type: 'set_brightness',
            value: 70
          }
        ],
        energySavingPotential: 15.5,
        questRelevance: ['energy_saving', 'device_optimization'],
        executionCount: 0
      },
      {
        id: 'weather-adaptive-cooling',
        name: 'Weather Adaptive Cooling',
        description: 'Adjust cooling based on weather conditions',
        enabled: true,
        priority: 2,
        conditions: [
          {
            type: 'weather',
            operator: 'greater_than',
            value: 35
          }
        ],
        actions: [
          {
            type: 'set_temperature',
            value: 24
          },
          {
            type: 'set_mode',
            value: 'eco'
          }
        ],
        energySavingPotential: 20.0,
        questRelevance: ['weather_adaptive'],
        executionCount: 0
      },
      {
        id: 'night-mode-automation',
        name: 'Night Mode Automation',
        description: 'Optimize all devices for night time energy savings',
        enabled: true,
        priority: 3,
        conditions: [
          {
            type: 'time',
            operator: 'greater_than',
            value: 22
          }
        ],
        actions: [
          {
            type: 'set_power',
            value: false
          },
          {
            type: 'set_temperature',
            value: 26
          }
        ],
        energySavingPotential: 25.0,
        questRelevance: ['energy_saving'],
        executionCount: 0
      }
    ]

    defaultAutomations.forEach(automation => {
      this.automationRules.set(automation.id, automation)
    })

    console.log(`🤖 Initialized ${defaultAutomations.length} automation rules`)
  }

  private initializeDefaultScenes() {
    const defaultScenes: DeviceScene[] = [
      {
        id: 'eco-mode',
        name: 'Eco Mode',
        description: 'Maximum energy savings while maintaining comfort',
        icon: '🌱',
        category: 'energy_saving',
        devices: [
          {
            deviceId: 'thermostat-main',
            settings: { targetTemperature: 26, mode: 'eco' },
            priority: 1
          },
          {
            deviceId: 'lights-living',
            settings: { brightness: 60, power: true },
            priority: 2
          },
          {
            deviceId: 'ac-bedroom',
            settings: { targetTemperature: 25, mode: 'eco' },
            priority: 1
          }
        ],
        estimatedSavings: {
          estimatedSavings: 12.5,
          co2Reduction: 9.2,
          costSavings: 110
        },
        questBonus: {
          category: 'energy_saving',
          multiplier: 1.5
        }
      },
      {
        id: 'comfort-mode',
        name: 'Comfort Mode',
        description: 'Balanced comfort and efficiency',
        icon: '🏡',
        category: 'comfort',
        devices: [
          {
            deviceId: 'thermostat-main',
            settings: { targetTemperature: 24, mode: 'auto' },
            priority: 1
          },
          {
            deviceId: 'lights-living',
            settings: { brightness: 80, power: true },
            priority: 2
          },
          {
            deviceId: 'ac-bedroom',
            settings: { targetTemperature: 22, mode: 'cool' },
            priority: 1
          }
        ],
        estimatedSavings: {
          estimatedSavings: 6.5,
          co2Reduction: 4.8,
          costSavings: 55
        }
      },
      {
        id: 'away-mode',
        name: 'Away Mode',
        description: 'Minimal energy usage when away from home',
        icon: '🚶‍♂️',
        category: 'energy_saving',
        devices: [
          {
            deviceId: 'thermostat-main',
            settings: { targetTemperature: 28, mode: 'away' },
            priority: 1
          },
          {
            deviceId: 'lights-living',
            settings: { power: false },
            priority: 2
          },
          {
            deviceId: 'smart-plug-1',
            settings: { power: false },
            priority: 3
          },
          {
            deviceId: 'ac-bedroom',
            settings: { power: false },
            priority: 1
          }
        ],
        estimatedSavings: {
          estimatedSavings: 18.0,
          co2Reduction: 13.2,
          costSavings: 160
        },
        questBonus: {
          category: 'energy_saving',
          multiplier: 2.0
        }
      }
    ]

    defaultScenes.forEach(scene => {
      this.deviceScenes.set(scene.id, scene)
    })

    console.log(`🎬 Initialized ${defaultScenes.length} device scenes`)
  }

  private setupEventSubscriptions() {
    // Subscribe to weather updates for automation triggers
    const weatherSub = dataSimulationService.subscribeToWeatherData((weather) => {
      this.handleWeatherUpdate(weather)
    })
    this.eventSubscriptions.set('weather', weatherSub)

    // Subscribe to energy updates for automation triggers
    const energySub = dataSimulationService.subscribeToSmartMeterData((reading) => {
      this.handleEnergyUpdate(reading)
    })
    this.eventSubscriptions.set('energy', energySub)

    console.log('📡 Event subscriptions established')
  }

  // Device Control Methods
  async controlDevice(userId: string, deviceId: string, action: DeviceAction): Promise<boolean> {
    const device = this.devices.get(deviceId)
    if (!device || !device.isControllable) {
      console.warn(`Device ${deviceId} not found or not controllable`)
      return false
    }

    try {
      // Apply the action to the device
      const success = await this.applyDeviceAction(device, action)
      
      if (success) {
        // Record the control action
        const controlAction: DeviceControlAction = {
          id: generateId(),
          deviceId,
          action,
          timestamp: new Date(),
          userId,
          energyImpact: this.calculateEnergyImpact(device, action),
          questObjectives: this.identifyAffectedQuestObjectives(userId, device, action)
        }

        this.controlHistory.push(controlAction)

        // Update quest progress if applicable
        if (this.settings.questIntegrationLevel !== 'none') {
          await this.updateQuestProgress(userId, controlAction)
        }

        // Log the action
        console.log(`🎮 Device controlled: ${device.name} - ${action.type}:${action.value}`)
        
        // Simulate device response update
        this.simulateDeviceResponse(device, action)
        
        return true
      }
      
      return false
    } catch (error) {
      console.error(`Error controlling device ${deviceId}:`, error)
      return false
    }
  }

  private async applyDeviceAction(device: SmartDevice, action: DeviceAction): Promise<boolean> {
    // Update device capabilities based on action
    switch (action.type) {
      case 'set_power':
        device.currentPower = action.value ? device.currentPower : 0
        const powerCapability = device.capabilities.find(c => c.type === 'power_control')
        if (powerCapability) powerCapability.currentValue = action.value ? 1 : 0
        break

      case 'set_temperature':
        const tempCapability = device.capabilities.find(c => c.type === 'temperature')
        if (tempCapability) {
          tempCapability.currentValue = Math.max(
            tempCapability.range.min,
            Math.min(tempCapability.range.max, action.value)
          )
        }
        device.settings.targetTemperature = action.value
        break

      case 'set_brightness':
        const brightnessCapability = device.capabilities.find(c => c.type === 'brightness')
        if (brightnessCapability) {
          brightnessCapability.currentValue = Math.max(0, Math.min(100, action.value))
        }
        device.settings.brightness = action.value
        break

      case 'set_mode':
        device.settings.mode = action.value
        break

      default:
        console.warn(`Unknown action type: ${action.type}`)
        return false
    }

    // Update device in storage
    this.devices.set(device.id, device)
    return true
  }

  private calculateEnergyImpact(device: SmartDevice, action: DeviceAction): EnergyImpact {
    const baseImpact = device.energyImpact
    let multiplier = 1.0

    // Calculate impact based on action type
    switch (action.type) {
      case 'set_power':
        multiplier = action.value ? 1.0 : 0.1
        break
      case 'set_temperature':
        // Higher temperatures in cooling mode = more savings
        if (device.type === 'thermostat' || device.type === 'appliance') {
          const currentTemp = device.capabilities.find(c => c.type === 'temperature')?.currentValue || 24
          const tempDiff = action.value - currentTemp
          multiplier = 1.0 - (tempDiff * 0.05) // 5% savings per degree
        }
        break
      case 'set_brightness':
        multiplier = action.value / 100
        break
      default:
        multiplier = 1.0
    }

    return {
      estimatedSavings: baseImpact.estimatedSavings * multiplier,
      co2Reduction: baseImpact.co2Reduction * multiplier,
      costSavings: baseImpact.costSavings * multiplier
    }
  }

  private identifyAffectedQuestObjectives(userId: string, device: SmartDevice, action: DeviceAction): string[] {
    const activeQuests = aiQuestIntegrationService.getActiveQuestsForUser(userId)
    const affectedObjectives: string[] = []

    activeQuests.forEach(quest => {
      quest.objectives.forEach(objective => {
        // Check if this device action affects the quest objective
        if (
          (objective.type === 'use_device' && action.type !== 'set_power') ||
          (objective.type === 'reduce_consumption' && this.isEnergySavingAction(device, action)) ||
          (objective.type === 'maintain_efficiency' && this.isEfficiencyAction(device, action))
        ) {
          affectedObjectives.push(objective.id)
        }
      })
    })

    return affectedObjectives
  }

  private isEnergySavingAction(device: SmartDevice, action: DeviceAction): boolean {
    switch (action.type) {
      case 'set_power':
        return !action.value // Turning off saves energy
      case 'set_temperature':
        // Higher temps in summer (cooling), lower in winter (heating)
        return action.value > 24 // Assuming cooling mode
      case 'set_brightness':
        return action.value < 80
      default:
        return false
    }
  }

  private isEfficiencyAction(device: SmartDevice, action: DeviceAction): boolean {
    return action.type === 'set_mode' && 
           (action.value === 'eco' || action.value === 'efficiency')
  }

  private async updateQuestProgress(userId: string, controlAction: DeviceControlAction): Promise<void> {
    if (!controlAction.questObjectives || controlAction.questObjectives.length === 0) return

    const energyImpact = controlAction.energyImpact
    const device = this.devices.get(controlAction.deviceId)
    
    // Update each affected quest objective
    for (const objectiveId of controlAction.questObjectives) {
      const activeQuests = aiQuestIntegrationService.getActiveQuestsForUser(userId)
      
      for (const quest of activeQuests) {
        const objective = quest.objectives.find(obj => obj.id === objectiveId)
        if (!objective) continue

        let progressValue = 0
        
        switch (objective.type) {
          case 'use_device':
            progressValue = objective.current + 1
            break
          case 'reduce_consumption':
            progressValue = objective.current + energyImpact.estimatedSavings
            break
          case 'save_amount':
            progressValue = objective.current + energyImpact.costSavings
            break
          case 'maintain_efficiency':
            // Calculate efficiency based on device state
            progressValue = this.calculateDeviceEfficiency(device!)
            break
        }

        // Update quest progress
        const progressPercentage = Math.min(100, (progressValue / objective.target.value) * 100)
        
        await aiQuestIntegrationService.updateQuestProgress(userId, quest.id, {
          percentage: progressPercentage,
          completedObjectives: quest.objectives.filter(obj => 
            obj.completed || obj.id === objectiveId
          ).length,
          lastUpdate: new Date()
        })

        console.log(`🎯 Updated quest progress: ${quest.title} - ${objective.type}: ${progressValue}/${objective.target.value}`)
      }
    }
  }

  private calculateDeviceEfficiency(device: SmartDevice): number {
    // Calculate efficiency based on device type and current settings
    let efficiency = 80 // Base efficiency

    switch (device.type) {
      case 'thermostat':
        const temp = device.capabilities.find(c => c.type === 'temperature')?.currentValue || 24
        efficiency = temp > 25 ? 90 : 70 // Higher efficiency with higher temps in cooling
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

  private simulateDeviceResponse(device: SmartDevice, action: DeviceAction): void {
    // Simulate realistic device response time and power consumption changes
    setTimeout(() => {
      const currentReading = dataSimulationService.getCurrentEnergyReading()
      if (currentReading) {
        // Update power consumption based on device action
        let powerDelta = 0
        
        switch (action.type) {
          case 'set_power':
            powerDelta = action.value ? device.currentPower : -device.currentPower
            break
          case 'set_temperature':
            // Temperature changes affect AC/heating power
            if (device.type === 'thermostat' || device.type === 'appliance') {
              powerDelta = (action.value - 24) * -50 // -50W per degree above 24°C
            }
            break
          case 'set_brightness':
            // Brightness changes affect lighting power
            if (device.type === 'lights') {
              powerDelta = (action.value - 80) * 0.5 // 0.5W per brightness point
            }
            break
        }

        // Update simulated power consumption
        if (powerDelta !== 0) {
          // This would integrate with the data simulation service
          console.log(`⚡ Simulated power change: ${powerDelta}W from device ${device.name}`)
        }
      }
    }, 1000) // 1-second delay to simulate device response
  }

  // Scene Management
  async activateScene(userId: string, sceneId: string): Promise<boolean> {
    const scene = this.deviceScenes.get(sceneId)
    if (!scene) {
      console.warn(`Scene ${sceneId} not found`)
      return false
    }

    console.log(`🎬 Activating scene: ${scene.name}`)
    
    let success = true
    const sceneActions: DeviceControlAction[] = []

    // Apply scene to all devices
    for (const deviceConfig of scene.devices) {
      const device = this.devices.get(deviceConfig.deviceId)
      if (!device) continue

      // Convert device settings to actions
      const actions = this.settingsToActions(deviceConfig.settings)
      
      for (const action of actions) {
        const controlSuccess = await this.controlDevice(userId, deviceConfig.deviceId, action)
        if (!controlSuccess) success = false
      }
    }

    if (success) {
      console.log(`✅ Scene ${scene.name} activated successfully`)
      
      // Award quest bonus if applicable
      if (scene.questBonus && this.settings.questIntegrationLevel === 'full') {
        await this.awardSceneBonus(userId, scene)
      }
    }

    return success
  }

  private settingsToActions(settings: { [key: string]: any }): DeviceAction[] {
    const actions: DeviceAction[] = []

    Object.entries(settings).forEach(([key, value]) => {
      switch (key) {
        case 'targetTemperature':
          actions.push({ type: 'set_temperature', value })
          break
        case 'brightness':
          actions.push({ type: 'set_brightness', value })
          break
        case 'power':
          actions.push({ type: 'set_power', value })
          break
        case 'mode':
          actions.push({ type: 'set_mode', value })
          break
      }
    })

    return actions
  }

  private async awardSceneBonus(userId: string, scene: DeviceScene): Promise<void> {
    const activeQuests = aiQuestIntegrationService.getActiveQuestsForUser(userId)
    
    const relevantQuests = activeQuests.filter(quest => 
      quest.category === scene.questBonus!.category
    )

    for (const quest of relevantQuests) {
      const bonusProgress = 5 * scene.questBonus!.multiplier
      
      await aiQuestIntegrationService.updateQuestProgress(userId, quest.id, {
        percentage: quest.progress.percentage + bonusProgress,
        lastUpdate: new Date()
      })

      console.log(`🌟 Scene bonus applied: ${quest.title} +${bonusProgress}%`)
    }
  }

  // Automation System
  private async handleWeatherUpdate(weather: any): Promise<void> {
    if (!this.settings.enableAutomation) return

    const temperature = weather.current.temperature
    const relevantRules = Array.from(this.automationRules.values()).filter(rule => 
      rule.enabled && rule.conditions.some(condition => condition.type === 'weather')
    )

    for (const rule of relevantRules) {
      if (this.shouldTriggerRule(rule, { weather: temperature })) {
        await this.executeAutomationRule(rule)
      }
    }
  }

  private async handleEnergyUpdate(energyReading: any): Promise<void> {
    if (!this.settings.enableAutomation) return

    const consumption = energyReading.powerConsumption
    const relevantRules = Array.from(this.automationRules.values()).filter(rule => 
      rule.enabled && rule.conditions.some(condition => condition.type === 'energy_usage')
    )

    for (const rule of relevantRules) {
      if (this.shouldTriggerRule(rule, { energy: consumption })) {
        await this.executeAutomationRule(rule)
      }
    }
  }

  private shouldTriggerRule(rule: AutomationRule, context: any): boolean {
    return rule.conditions.every(condition => {
      let actualValue: any

      switch (condition.type) {
        case 'weather':
          actualValue = context.weather
          break
        case 'energy_usage':
          actualValue = context.energy
          break
        case 'time':
          actualValue = new Date().getHours()
          break
        default:
          return false
      }

      return this.evaluateCondition(actualValue, condition.operator, condition.value)
    })
  }

  private evaluateCondition(actual: any, operator: string, expected: any): boolean {
    switch (operator) {
      case 'equals': return actual === expected
      case 'greater_than': return actual > expected
      case 'less_than': return actual < expected
      case 'between': 
        return Array.isArray(expected) && actual >= expected[0] && actual <= expected[1]
      default: return false
    }
  }

  private async executeAutomationRule(rule: AutomationRule): Promise<void> {
    if (this.activeAutomations.has(rule.id)) {
      console.log(`⏳ Automation rule ${rule.name} already executing`)
      return
    }

    this.activeAutomations.add(rule.id)
    console.log(`🤖 Executing automation rule: ${rule.name}`)

    try {
      // Apply actions to all relevant devices
      for (const device of this.devices.values()) {
        for (const action of rule.actions) {
          await this.applyDeviceAction(device, action)
        }
      }

      rule.executionCount++
      rule.lastTriggered = new Date()
      this.automationRules.set(rule.id, rule)

      console.log(`✅ Automation rule ${rule.name} executed successfully`)
    } catch (error) {
      console.error(`❌ Error executing automation rule ${rule.name}:`, error)
    } finally {
      this.activeAutomations.delete(rule.id)
    }
  }

  // Public API Methods
  getDevices(): SmartDevice[] {
    return Array.from(this.devices.values())
  }

  getDevice(deviceId: string): SmartDevice | undefined {
    return this.devices.get(deviceId)
  }

  getScenes(): DeviceScene[] {
    return Array.from(this.deviceScenes.values())
  }

  getAutomationRules(): AutomationRule[] {
    return Array.from(this.automationRules.values())
  }

  getControlHistory(limit?: number): DeviceControlAction[] {
    const history = [...this.controlHistory].reverse()
    return limit ? history.slice(0, limit) : history
  }

  updateSettings(newSettings: Partial<DeviceControlSettings>): void {
    this.settings = { ...this.settings, ...newSettings }
    console.log('⚙️ Home automation settings updated:', newSettings)
  }

  getSettings(): DeviceControlSettings {
    return { ...this.settings }
  }

  // Energy Impact Calculations
  getTotalEnergyImpact(): EnergyImpact {
    const devices = Array.from(this.devices.values())
    
    return devices.reduce((total, device) => ({
      estimatedSavings: total.estimatedSavings + device.energyImpact.estimatedSavings,
      co2Reduction: total.co2Reduction + device.energyImpact.co2Reduction,
      costSavings: total.costSavings + device.energyImpact.costSavings
    }), {
      estimatedSavings: 0,
      co2Reduction: 0,
      costSavings: 0
    })
  }

  // Cleanup
  destroy(): void {
    // Clear automation executions
    this.activeAutomations.clear()
    
    // Unsubscribe from events
    for (const unsubscribe of this.eventSubscriptions.values()) {
      unsubscribe()
    }
    this.eventSubscriptions.clear()

    console.log('🧹 Home Automation Control System destroyed')
  }
}

// Global instance
export const homeAutomationControl = new HomeAutomationControlSystem()

// Export types for external use
export type { 
  DeviceControlAction, 
  AutomationRule, 
  AutomationCondition, 
  DeviceControlSettings, 
  DeviceScene 
}