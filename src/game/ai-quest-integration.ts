// AI Quest Integration Service
// Connects AI Quest Generation with Real-time Data Streams and Game Events

import { aiQuestGenerator, QuestTemplate } from './ai-quest-generator'
import { dataSimulationService } from './data-simulation'
import { Quest, GameUser, WeatherData, SmartMeterReading, UserBehaviorPattern, GameEvent, QuestGenerationContext, CelebrationEvent } from '@/types/game'
import { generateId } from '@/lib/utils'

export interface QuestGenerationSettings {
  maxActiveQuests: number
  generationInterval: number // in milliseconds
  prioritizeWeatherEvents: boolean
  enableSocialQuests: boolean
  adaptToDifficulty: boolean
  userBehaviorWeight: number // 0-1, how much to consider user behavior
}

export interface QuestSchedule {
  id: string
  userId: string
  scheduledTime: Date
  questTemplate?: QuestTemplate
  context: QuestGenerationContext
  priority: 'low' | 'medium' | 'high' | 'critical'
  status: 'pending' | 'generated' | 'cancelled'
}

export class AIQuestIntegrationService {
  private questSchedules: Map<string, QuestSchedule[]> = new Map()
  private userBehaviorProfiles: Map<string, UserBehaviorPattern> = new Map()
  private activeDataSubscriptions: Map<string, () => void> = new Map()
  private questGenerationTimers: Map<string, NodeJS.Timeout> = new Map()
  private settings: QuestGenerationSettings

  constructor() {
    this.settings = {
      maxActiveQuests: 5,
      generationInterval: 2 * 60 * 60 * 1000, // 2 hours
      prioritizeWeatherEvents: true,
      enableSocialQuests: true,
      adaptToDifficulty: true,
      userBehaviorWeight: 0.7
    }

    this.initializeDataSubscriptions()
  }

  private initializeDataSubscriptions() {
    // Subscribe to weather data changes for dynamic quest generation
    const unsubscribeWeather = dataSimulationService.subscribeToWeatherData((weatherData: WeatherData) => {
      this.handleWeatherUpdate(weatherData)
    })
    this.activeDataSubscriptions.set('weather', unsubscribeWeather)

    // Subscribe to smart meter data for energy-based quest triggers
    const unsubscribeEnergy = dataSimulationService.subscribeToSmartMeterData((reading: SmartMeterReading) => {
      this.handleEnergyUpdate(reading)
    })
    this.activeDataSubscriptions.set('energy', unsubscribeEnergy)

    // Subscribe to air quality data for health-focused quests
    const unsubscribeAirQuality = dataSimulationService.subscribeToAirQualityData((airQuality) => {
      this.handleAirQualityUpdate(airQuality)
    })
    this.activeDataSubscriptions.set('airQuality', unsubscribeAirQuality)
  }

  // Initialize quest generation for a user
  async initializeUserQuestGeneration(user: GameUser): Promise<void> {
    const userId = user.id

    // Create or update user behavior pattern
    await this.updateUserBehaviorPattern(user)

    // Generate initial quests
    const initialQuests = await this.generateInitialQuests(userId)
    
    // Setup periodic quest generation
    this.setupPeriodicQuestGeneration(userId)

    // Schedule weather and time-based quests
    await this.scheduleContextualQuests(userId)

    console.log(`🎮 AI Quest Generation initialized for user ${userId}`)
    console.log(`Generated ${initialQuests.length} initial quests`)
  }

  private async generateInitialQuests(userId: string): Promise<Quest[]> {
    try {
      const weatherData = dataSimulationService.getCurrentWeather()
      const energyReading = dataSimulationService.getCurrentEnergyReading()
      const userBehavior = this.userBehaviorProfiles.get(userId)

      if (!weatherData || !energyReading) {
        console.warn('Missing weather or energy data for initial quest generation')
        return []
      }

      const quests = await aiQuestGenerator.generateMultipleQuests(
        userId,
        weatherData,
        energyReading,
        Math.min(this.settings.maxActiveQuests, 3) // Start with fewer quests
      )

      // Emit quest generation events
      quests.forEach(quest => {
        this.emitQuestEvent('quest_generated', userId, {
          quest,
          source: 'initial_generation',
          context: quest.context
        })
      })

      return quests
    } catch (error) {
      console.error('Error generating initial quests:', error)
      return []
    }
  }

  private setupPeriodicQuestGeneration(userId: string): void {
    // Clear existing timer
    const existingTimer = this.questGenerationTimers.get(userId)
    if (existingTimer) {
      clearInterval(existingTimer)
    }

    // Setup new periodic generation
    const timer = setInterval(async () => {
      await this.generatePeriodicQuest(userId)
    }, this.settings.generationInterval)

    this.questGenerationTimers.set(userId, timer)
  }

  private async generatePeriodicQuest(userId: string): Promise<void> {
    try {
      const activeQuests = aiQuestGenerator.getActiveQuests()
      const userActiveQuests = activeQuests.filter(q => q.id.includes(userId))

      // Don't generate if at quest limit
      if (userActiveQuests.length >= this.settings.maxActiveQuests) {
        console.log(`User ${userId} at quest limit (${userActiveQuests.length}/${this.settings.maxActiveQuests})`)
        return
      }

      const weatherData = dataSimulationService.getCurrentWeather()
      const energyReading = dataSimulationService.getCurrentEnergyReading()
      const userBehavior = this.userBehaviorProfiles.get(userId)

      if (!weatherData || !energyReading) {
        console.warn('Missing data for periodic quest generation')
        return
      }

      const quest = await aiQuestGenerator.generateQuest(
        userId,
        weatherData,
        energyReading,
        userBehavior
      )

      if (quest) {
        this.emitQuestEvent('quest_generated', userId, {
          quest,
          source: 'periodic_generation',
          context: quest.context
        })

        console.log(`🎯 Generated periodic quest for user ${userId}: ${quest.title}`)
      }
    } catch (error) {
      console.error('Error in periodic quest generation:', error)
    }
  }

  private async scheduleContextualQuests(userId: string): Promise<void> {
    const userSchedules: QuestSchedule[] = []

    // Schedule morning efficiency quest
    const morningQuest: QuestSchedule = {
      id: generateId(),
      userId,
      scheduledTime: this.getNextScheduleTime(7, 0), // 7:00 AM
      context: {
        triggers: ['time_morning', 'daily_start'],
        timeContext: {
          hour: 7,
          dayOfWeek: new Date().getDay(),
          season: this.getCurrentSeason()
        }
      },
      priority: 'medium',
      status: 'pending'
    }
    userSchedules.push(morningQuest)

    // Schedule evening wind-down quest
    const eveningQuest: QuestSchedule = {
      id: generateId(),
      userId,
      scheduledTime: this.getNextScheduleTime(20, 0), // 8:00 PM
      context: {
        triggers: ['time_evening', 'energy_optimization'],
        timeContext: {
          hour: 20,
          dayOfWeek: new Date().getDay(),
          season: this.getCurrentSeason()
        }
      },
      priority: 'medium',
      status: 'pending'
    }
    userSchedules.push(eveningQuest)

    this.questSchedules.set(userId, userSchedules)
  }

  private getNextScheduleTime(hour: number, minute: number): Date {
    const now = new Date()
    const scheduled = new Date()
    scheduled.setHours(hour, minute, 0, 0)

    // If the time has passed today, schedule for tomorrow
    if (scheduled <= now) {
      scheduled.setDate(scheduled.getDate() + 1)
    }

    return scheduled
  }

  private getCurrentSeason(): string {
    const month = new Date().getMonth()
    if (month >= 2 && month <= 5) return 'summer'
    if (month >= 6 && month <= 9) return 'monsoon'
    return 'winter'
  }

  // Handle real-time data updates for dynamic quest generation
  private async handleWeatherUpdate(weatherData: WeatherData): Promise<void> {
    console.log('🌤️ Weather update received:', weatherData.current.temperature + '°C')

    // Check for extreme weather conditions that should trigger special quests
    const extremeConditions = this.detectExtremeWeatherConditions(weatherData)
    
    if (extremeConditions.length > 0) {
      console.log('🚨 Extreme weather detected:', extremeConditions)
      await this.generateEmergencyWeatherQuests(extremeConditions, weatherData)
    }
  }

  private async handleEnergyUpdate(energyReading: SmartMeterReading): Promise<void> {
    // Detect energy usage patterns that should trigger quests
    const highUsage = energyReading.powerConsumption > 3500
    const lowEfficiency = energyReading.efficiency < 60

    if (highUsage || lowEfficiency) {
      console.log('⚡ High energy usage or low efficiency detected')
      
      // Generate efficiency improvement quests for all active users
      for (const userId of this.userBehaviorProfiles.keys()) {
        const userBehavior = this.userBehaviorProfiles.get(userId)
        const quest = await aiQuestGenerator.generateQuest(
          userId,
          dataSimulationService.getCurrentWeather()!,
          energyReading,
          userBehavior
        )

        if (quest && quest.category === 'energy_saving') {
          this.emitQuestEvent('urgent_quest_generated', userId, {
            quest,
            source: 'energy_trigger',
            reason: highUsage ? 'high_usage' : 'low_efficiency',
            context: quest.context
          })
        }
      }
    }
  }

  private async handleAirQualityUpdate(airQuality: any): Promise<void> {
    if (airQuality.level === 'unhealthy' || airQuality.level === 'very_unhealthy') {
      console.log('💨 Poor air quality detected, generating indoor efficiency quests')
      
      // Generate indoor energy optimization quests
      // (Implementation would create quests focused on indoor air purification and energy efficiency)
    }
  }

  private detectExtremeWeatherConditions(weather: WeatherData): string[] {
    const conditions: string[] = []
    const temp = weather.current.temperature
    const humidity = weather.current.humidity

    if (temp > 38) conditions.push('extreme_heat')
    if (temp < 15) conditions.push('cold_wave')
    if (humidity > 90) conditions.push('high_humidity')
    if (weather.current.windSpeed > 25) conditions.push('high_winds')

    return conditions
  }

  private async generateEmergencyWeatherQuests(conditions: string[], weatherData: WeatherData): Promise<void> {
    const userIds = Array.from(this.userBehaviorProfiles.keys())

    for (const userId of userIds) {
      const userBehavior = this.userBehaviorProfiles.get(userId)
      const energyReading = dataSimulationService.getCurrentEnergyReading()

      if (!energyReading) continue

      const quest = await aiQuestGenerator.generateQuest(
        userId,
        weatherData,
        energyReading,
        userBehavior
      )

      if (quest) {
        // Mark as urgent/priority quest
        quest.type = 'special'
        quest.rewards.xp = Math.round(quest.rewards.xp * 1.5) // Bonus rewards for weather events

        this.emitQuestEvent('emergency_quest_generated', userId, {
          quest,
          source: 'weather_emergency',
          conditions,
          context: quest.context
        })
      }
    }
  }

  // User behavior analysis and pattern recognition
  private async updateUserBehaviorPattern(user: GameUser): Promise<void> {
    const existingPattern = this.userBehaviorProfiles.get(user.id)
    const now = new Date()

    const behaviorPattern: UserBehaviorPattern = {
      userId: user.id,
      patterns: {
        activeHours: this.analyzeActiveHours(user),
        peakUsageTimes: this.analyzePeakUsageTimes(user),
        preferredQuestTypes: this.analyzePreferredQuestTypes(user),
        deviceUsagePatterns: [],
        responseToWeather: []
      },
      lastUpdated: now
    }

    this.userBehaviorProfiles.set(user.id, behaviorPattern)
    console.log(`📊 Updated behavior pattern for user ${user.id}`)
  }

  private analyzeActiveHours(user: GameUser): number[] {
    // Analyze when user is typically active based on game profile
    // For demo purposes, return typical hours
    return [7, 8, 9, 12, 13, 18, 19, 20, 21]
  }

  private analyzePeakUsageTimes(user: GameUser): string[] {
    // Analyze energy usage patterns
    return ['morning', 'evening']
  }

  private analyzePreferredQuestTypes(user: GameUser): string[] {
    // Analyze completed quests to determine preferences
    const preferences = ['energy_saving']
    
    if (user.stats.questsCompleted > 10) preferences.push('device_optimization')
    if (user.stats.questsCompleted > 25) preferences.push('social_challenge')
    
    return preferences
  }

  // Quest progress and completion handling
  async updateQuestProgress(userId: string, questId: string, progressData: any): Promise<void> {
    const quest = await aiQuestGenerator.updateQuestProgress(questId, progressData)
    
    if (quest) {
      this.emitQuestEvent('quest_progress_updated', userId, {
        quest,
        progressData,
        previousProgress: quest.progress.percentage - (progressData.percentage || 0)
      })

      // Check for completion
      if (quest.status === 'completed') {
        await this.handleQuestCompletion(userId, quest)
      }
    }
  }

  private async handleQuestCompletion(userId: string, quest: Quest): Promise<void> {
    console.log(`🎉 Quest completed by user ${userId}: ${quest.title}`)

    // Update user behavior pattern based on completion
    await this.updateBehaviorOnQuestCompletion(userId, quest)

    // Generate celebration event
    const celebration: CelebrationEvent = {
      id: generateId(),
      type: 'quest_completion',
      userId,
      data: {
        quest,
        rewards: quest.rewards,
        difficulty: quest.difficulty
      },
      intensity: this.getCelebrationIntensity(quest),
      animations: this.getCelebrationAnimations(quest),
      sounds: ['quest_complete', 'coins'],
      duration: 3000
    }

    this.emitCelebrationEvent(celebration)

    // Consider generating a follow-up quest
    if (quest.difficulty === 'legendary' || quest.category === 'social_challenge') {
      setTimeout(() => {
        this.generateFollowUpQuest(userId, quest)
      }, 5 * 60 * 1000) // 5 minutes delay
    }
  }

  private async updateBehaviorOnQuestCompletion(userId: string, quest: Quest): Promise<void> {
    const pattern = this.userBehaviorProfiles.get(userId)
    if (!pattern) return

    // Update preferred quest types based on completion
    if (!pattern.patterns.preferredQuestTypes.includes(quest.category)) {
      pattern.patterns.preferredQuestTypes.push(quest.category)
    }

    pattern.lastUpdated = new Date()
    this.userBehaviorProfiles.set(userId, pattern)
  }

  private getCelebrationIntensity(quest: Quest): 'low' | 'medium' | 'high' | 'epic' {
    switch (quest.difficulty) {
      case 'easy': return 'low'
      case 'medium': return 'medium'
      case 'hard': return 'high'
      case 'legendary': return 'epic'
      default: return 'medium'
    }
  }

  private getCelebrationAnimations(quest: Quest): any[] {
    const animations = [
      { type: 'confetti', duration: 2000, config: { colors: ['#4ade80', '#3b82f6', '#f59e0b'] } }
    ]

    if (quest.difficulty === 'legendary') {
      animations.push({ type: 'fireworks', duration: 3000, config: { intensity: 'high' } })
    }

    return animations
  }

  private async generateFollowUpQuest(userId: string, completedQuest: Quest): Promise<void> {
    console.log(`🔄 Generating follow-up quest for user ${userId}`)

    const weatherData = dataSimulationService.getCurrentWeather()
    const energyReading = dataSimulationService.getCurrentEnergyReading()
    const userBehavior = this.userBehaviorProfiles.get(userId)

    if (!weatherData || !energyReading) return

    const quest = await aiQuestGenerator.generateQuest(userId, weatherData, energyReading, userBehavior)
    
    if (quest) {
      // Mark as follow-up quest
      quest.description += ` (Follow-up to: ${completedQuest.title})`
      
      this.emitQuestEvent('followup_quest_generated', userId, {
        quest,
        source: 'quest_completion_followup',
        originalQuest: completedQuest,
        context: quest.context
      })
    }
  }

  // Event emission for integration with other systems
  private emitQuestEvent(type: string, userId: string, data: any): void {
    const event: GameEvent = {
      id: generateId(),
      type: 'quest_progress' as any,
      userId,
      data: { eventType: type, ...data },
      timestamp: new Date(),
      processed: false
    }

    // Emit to event bus or store
    console.log(`📡 Quest Event: ${type}`, { userId, questTitle: data.quest?.title })
    
    // In a real implementation, this would integrate with your state management system
    // this.gameEventBus.emit(event)
  }

  private emitCelebrationEvent(celebration: CelebrationEvent): void {
    console.log(`🎊 Celebration Event: ${celebration.type}`, { 
      userId: celebration.userId, 
      intensity: celebration.intensity 
    })
    
    // In a real implementation, this would trigger UI celebrations
    // this.celebrationSystem.trigger(celebration)
  }

  // Public API methods
  async pauseQuestGeneration(userId: string): Promise<void> {
    const timer = this.questGenerationTimers.get(userId)
    if (timer) {
      clearInterval(timer)
      this.questGenerationTimers.delete(userId)
    }
    console.log(`⏸️ Quest generation paused for user ${userId}`)
  }

  async resumeQuestGeneration(userId: string): Promise<void> {
    this.setupPeriodicQuestGeneration(userId)
    console.log(`▶️ Quest generation resumed for user ${userId}`)
  }

  updateSettings(newSettings: Partial<QuestGenerationSettings>): void {
    this.settings = { ...this.settings, ...newSettings }
    console.log('⚙️ AI Quest settings updated:', newSettings)
  }

  getActiveQuestsForUser(userId: string): Quest[] {
    return aiQuestGenerator.getActiveQuests().filter(quest => 
      quest.id.includes(userId)
    )
  }

  getUserBehaviorPattern(userId: string): UserBehaviorPattern | undefined {
    return this.userBehaviorProfiles.get(userId)
  }

  // Cleanup method
  destroy(): void {
    // Clear all timers
    for (const timer of this.questGenerationTimers.values()) {
      clearInterval(timer)
    }
    this.questGenerationTimers.clear()

    // Unsubscribe from data streams
    for (const unsubscribe of this.activeDataSubscriptions.values()) {
      unsubscribe()
    }
    this.activeDataSubscriptions.clear()

    console.log('🧹 AI Quest Integration Service destroyed')
  }
}

// Global instance
export const aiQuestIntegrationService = new AIQuestIntegrationService()

// Export types for external use
export type { QuestGenerationSettings, QuestSchedule }