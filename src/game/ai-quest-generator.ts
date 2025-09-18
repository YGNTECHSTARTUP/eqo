// AI Quest Generation System for EcoQuest RPG
// Dynamic quest creation based on weather, energy usage, and user patterns

import { Quest, WeatherData, SmartMeterReading, UserBehaviorPattern, QuestGenerationContext } from '@/types/game'
import { generateId } from '@/lib/utils'

export interface QuestTemplate {
  id: string
  name: string
  category: Quest['category']
  difficulty: Quest['difficulty']
  baseReward: number
  duration: number // in milliseconds
  triggers: string[]
  conditions: QuestCondition[]
  objectiveTemplates: ObjectiveTemplate[]
  narrativeTemplates: NarrativeTemplate
}

export interface QuestCondition {
  type: 'weather' | 'time' | 'energy_usage' | 'user_behavior' | 'season'
  operator: 'equals' | 'greater_than' | 'less_than' | 'between'
  value: any
}

export interface ObjectiveTemplate {
  type: 'reduce_consumption' | 'maintain_efficiency' | 'use_device' | 'save_amount' | 'streak'
  target: {
    baseValue: number
    scalingFactor: number
    unit: string
    comparator: 'less_than' | 'greater_than' | 'equals' | 'maintain'
  }
  weight: number
}

export interface NarrativeTemplate {
  intro: string[]
  completion: string[]
  flavor: string[]
}

export class AIQuestGenerator {
  private questTemplates: QuestTemplate[] = []
  private activeQuests: Map<string, Quest> = new Map()
  private userBehaviorCache: Map<string, UserBehaviorPattern> = new Map()
  
  constructor() {
    this.initializeQuestTemplates()
  }

  private initializeQuestTemplates() {
    this.questTemplates = [
      // Weather-Based Quests
      {
        id: 'heatwave-hero',
        name: 'Heatwave Hero',
        category: 'weather_adaptive',
        difficulty: 'medium',
        baseReward: 750,
        duration: 8 * 60 * 60 * 1000, // 8 hours
        triggers: ['weather_heatwave', 'temperature_high'],
        conditions: [
          { type: 'weather', operator: 'greater_than', value: 35 }
        ],
        objectiveTemplates: [
          {
            type: 'reduce_consumption',
            target: {
              baseValue: 15,
              scalingFactor: 1.2,
              unit: '%',
              comparator: 'less_than'
            },
            weight: 0.6
          },
          {
            type: 'use_device',
            target: {
              baseValue: 3,
              scalingFactor: 1.0,
              unit: 'times',
              comparator: 'greater_than'
            },
            weight: 0.4
          }
        ],
        narrativeTemplates: {
          intro: [
            'The scorching heat demands your expertise! Visakhapatnam is experiencing extreme temperatures.',
            'The city needs eco-warriors like you to combat this heatwave efficiently.',
            'Your smart energy management can make the difference between comfort and waste.'
          ],
          completion: [
            'Excellent work, Eco-Warrior! You\'ve mastered the art of cool efficiency.',
            'Your strategic cooling approach saved both energy and comfort for everyone.',
            'The city thanks you for being a true Heatwave Hero!'
          ],
          flavor: [
            'Remember: Smart cooling beats brute force cooling every time.',
            'Every degree matters when temperatures soar.',
            'Coastal cities like Vizag need special energy strategies during heat waves.'
          ]
        }
      },

      // Energy Efficiency Quests
      {
        id: 'morning-efficiency-master',
        name: 'Morning Efficiency Master',
        category: 'energy_saving',
        difficulty: 'easy',
        baseReward: 400,
        duration: 4 * 60 * 60 * 1000, // 4 hours
        triggers: ['time_morning', 'energy_peak'],
        conditions: [
          { type: 'time', operator: 'between', value: [6, 10] }
        ],
        objectiveTemplates: [
          {
            type: 'maintain_efficiency',
            target: {
              baseValue: 80,
              scalingFactor: 1.1,
              unit: '%',
              comparator: 'greater_than'
            },
            weight: 0.7
          },
          {
            type: 'reduce_consumption',
            target: {
              baseValue: 10,
              scalingFactor: 1.0,
              unit: '%',
              comparator: 'less_than'
            },
            weight: 0.3
          }
        ],
        narrativeTemplates: {
          intro: [
            'Dawn breaks over Visakhapatnam, and so does your quest for morning efficiency!',
            'The early hours are crucial for setting your daily energy patterns.',
            'Show the city how a true eco-warrior starts their day!'
          ],
          completion: [
            'Fantastic! Your morning routine is now a model of efficiency.',
            'You\'ve proven that sustainable mornings lead to sustainable days.',
            'The sunrise witnessed your mastery of energy management!'
          ],
          flavor: [
            'Early birds save the most energy - and the planet!',
            'Morning habits define your entire day\'s energy footprint.',
            'Vizag\'s coastal breeze supports your efficient morning routine.'
          ]
        }
      },

      // Device Optimization Quests
      {
        id: 'smart-thermostat-wizard',
        name: 'Smart Thermostat Wizard',
        category: 'device_optimization',
        difficulty: 'medium',
        baseReward: 600,
        duration: 6 * 60 * 60 * 1000, // 6 hours
        triggers: ['device_thermostat', 'weather_change'],
        conditions: [
          { type: 'weather', operator: 'between', value: [25, 35] }
        ],
        objectiveTemplates: [
          {
            type: 'use_device',
            target: {
              baseValue: 5,
              scalingFactor: 1.0,
              unit: 'adjustments',
              comparator: 'greater_than'
            },
            weight: 0.5
          },
          {
            type: 'save_amount',
            target: {
              baseValue: 20,
              scalingFactor: 1.3,
              unit: '₹',
              comparator: 'greater_than'
            },
            weight: 0.5
          }
        ],
        narrativeTemplates: {
          intro: [
            'Your thermostat holds the key to perfect climate control and energy savings.',
            'Master the delicate balance between comfort and conservation.',
            'Visakhapatnam\'s changing weather requires your expertise!'
          ],
          completion: [
            'Incredible! You\'ve become a true Thermostat Wizard.',
            'Your precision control saved energy while maintaining perfect comfort.',
            'The smart home ecosystem bows to your mastery!'
          ],
          flavor: [
            'Every degree saved is a step toward a greener future.',
            'Smart thermostats are only as smart as their users.',
            'Coastal humidity requires special thermostat strategies.'
          ]
        }
      },

      // Social Challenge Quests
      {
        id: 'neighborhood-champion',
        name: 'Neighborhood Champion',
        category: 'social_challenge',
        difficulty: 'hard',
        baseReward: 1000,
        duration: 24 * 60 * 60 * 1000, // 24 hours
        triggers: ['social_competition', 'community_goal'],
        conditions: [
          { type: 'user_behavior', operator: 'equals', value: 'competitive' }
        ],
        objectiveTemplates: [
          {
            type: 'reduce_consumption',
            target: {
              baseValue: 25,
              scalingFactor: 1.5,
              unit: '%',
              comparator: 'less_than'
            },
            weight: 0.8
          },
          {
            type: 'streak',
            target: {
              baseValue: 3,
              scalingFactor: 1.0,
              unit: 'days',
              comparator: 'greater_than'
            },
            weight: 0.2
          }
        ],
        narrativeTemplates: {
          intro: [
            'Your neighborhood needs a champion to lead the charge against energy waste!',
            'Rally your community and show them the power of collective action.',
            'Visakhapatnam\'s eco-warriors unite under your leadership!'
          ],
          completion: [
            'Outstanding! You\'ve proven yourself as a true Neighborhood Champion.',
            'Your leadership inspired an entire community to save energy.',
            'The city celebrates your incredible achievement!'
          ],
          flavor: [
            'Great leaders inspire others to be their best selves.',
            'Community action multiplies individual impact exponentially.',
            'Vizag\'s neighborhoods are stronger with champions like you.'
          ]
        }
      },

      // Monsoon Season Quests
      {
        id: 'monsoon-master',
        name: 'Monsoon Master',
        category: 'weather_adaptive',
        difficulty: 'medium',
        baseReward: 650,
        duration: 12 * 60 * 60 * 1000, // 12 hours
        triggers: ['weather_rain', 'season_monsoon'],
        conditions: [
          { type: 'weather', operator: 'greater_than', value: 80 }, // humidity
          { type: 'season', operator: 'equals', value: 'monsoon' }
        ],
        objectiveTemplates: [
          {
            type: 'maintain_efficiency',
            target: {
              baseValue: 75,
              scalingFactor: 1.2,
              unit: '%',
              comparator: 'greater_than'
            },
            weight: 0.6
          },
          {
            type: 'use_device',
            target: {
              baseValue: 4,
              scalingFactor: 1.0,
              unit: 'optimizations',
              comparator: 'greater_than'
            },
            weight: 0.4
          }
        ],
        narrativeTemplates: {
          intro: [
            'The monsoon brings life to Visakhapatnam - and challenges for energy management!',
            'Navigate the humid conditions with skill and efficiency.',
            'Show the rains that you\'re the master of monsoon energy optimization!'
          ],
          completion: [
            'Magnificent! You\'ve mastered the art of monsoon energy management.',
            'Your skills turned challenging weather into an opportunity for savings.',
            'The city\'s monsoon season is brighter thanks to your expertise!'
          ],
          flavor: [
            'Humidity challenges require creative energy solutions.',
            'Monsoon efficiency is an art form in coastal cities.',
            'Every raindrop reminds us of nature\'s power and our responsibility.'
          ]
        }
      }
    ]
  }

  // Main quest generation method
  async generateQuest(
    userId: string, 
    weatherData: WeatherData, 
    energyReading: SmartMeterReading,
    userBehavior?: UserBehaviorPattern
  ): Promise<Quest | null> {
    
    const context: QuestGenerationContext = {
      triggers: this.identifyTriggers(weatherData, energyReading),
      weatherConditions: weatherData,
      userBehavior
    }

    // Find applicable quest templates
    const applicableTemplates = this.findApplicableTemplates(context)
    
    if (applicableTemplates.length === 0) {
      return this.generateFallbackQuest(userId, context)
    }

    // Select best template based on context and user behavior
    const selectedTemplate = this.selectBestTemplate(applicableTemplates, context)
    
    // Generate quest from template
    return this.buildQuestFromTemplate(userId, selectedTemplate, context)
  }

  private identifyTriggers(weatherData: WeatherData, energyReading: SmartMeterReading): string[] {
    const triggers: string[] = []
    const hour = new Date().getHours()
    const temp = weatherData.current.temperature
    const humidity = weatherData.current.humidity

    // Time-based triggers
    if (hour >= 6 && hour <= 10) triggers.push('time_morning')
    if (hour >= 12 && hour <= 14) triggers.push('time_lunch')
    if (hour >= 18 && hour <= 22) triggers.push('time_evening')
    if (hour >= 23 || hour <= 5) triggers.push('time_night')

    // Weather triggers
    if (temp > 35) triggers.push('weather_heatwave', 'temperature_high')
    if (temp < 20) triggers.push('weather_cool', 'temperature_low')
    if (humidity > 85) triggers.push('weather_rain', 'humidity_high')
    if (weatherData.current.windSpeed > 20) triggers.push('weather_windy')

    // Energy usage triggers
    if (energyReading.powerConsumption > 3000) triggers.push('energy_peak', 'consumption_high')
    if (energyReading.efficiency < 70) triggers.push('efficiency_low')
    if (energyReading.powerConsumption < 1500) triggers.push('consumption_low')

    // Seasonal triggers
    const month = new Date().getMonth()
    if (month >= 2 && month <= 5) triggers.push('season_summer')
    if (month >= 6 && month <= 9) triggers.push('season_monsoon')
    if (month >= 10 && month <= 1) triggers.push('season_winter')

    return triggers
  }

  private findApplicableTemplates(context: QuestGenerationContext): QuestTemplate[] {
    return this.questTemplates.filter(template => {
      // Check if template triggers match context triggers
      const hasMatchingTrigger = template.triggers.some(trigger => 
        context.triggers.includes(trigger)
      )
      
      if (!hasMatchingTrigger) return false

      // Check template conditions
      return template.conditions.every(condition => 
        this.evaluateCondition(condition, context)
      )
    })
  }

  private evaluateCondition(condition: QuestCondition, context: QuestGenerationContext): boolean {
    switch (condition.type) {
      case 'weather':
        if (!context.weatherConditions) return false
        const temp = context.weatherConditions.current.temperature
        return this.compareValue(temp, condition.operator, condition.value)
        
      case 'time':
        const hour = new Date().getHours()
        if (condition.operator === 'between' && Array.isArray(condition.value)) {
          return hour >= condition.value[0] && hour <= condition.value[1]
        }
        return this.compareValue(hour, condition.operator, condition.value)
        
      case 'season':
        const month = new Date().getMonth()
        let season = 'winter'
        if (month >= 2 && month <= 5) season = 'summer'
        if (month >= 6 && month <= 9) season = 'monsoon'
        return season === condition.value
        
      default:
        return true
    }
  }

  private compareValue(actual: number, operator: string, expected: number): boolean {
    switch (operator) {
      case 'equals': return actual === expected
      case 'greater_than': return actual > expected
      case 'less_than': return actual < expected
      case 'between': 
        if (Array.isArray(expected)) {
          return actual >= expected[0] && actual <= expected[1]
        }
        return false
      default: return false
    }
  }

  private selectBestTemplate(templates: QuestTemplate[], context: QuestGenerationContext): QuestTemplate {
    // Score templates based on relevance
    const scoredTemplates = templates.map(template => ({
      template,
      score: this.scoreTemplate(template, context)
    }))

    // Sort by score and return the best
    scoredTemplates.sort((a, b) => b.score - a.score)
    return scoredTemplates[0].template
  }

  private scoreTemplate(template: QuestTemplate, context: QuestGenerationContext): number {
    let score = 0

    // Base score for matching triggers
    const matchingTriggers = template.triggers.filter(trigger => 
      context.triggers.includes(trigger)
    ).length
    score += matchingTriggers * 10

    // Bonus for weather relevance
    if (context.weatherConditions) {
      const temp = context.weatherConditions.current.temperature
      if (template.triggers.includes('weather_heatwave') && temp > 35) score += 15
      if (template.triggers.includes('weather_rain') && context.weatherConditions.current.humidity > 85) score += 15
    }

    // Difficulty variety bonus (prefer different difficulties)
    const recentDifficulties = Array.from(this.activeQuests.values()).map(q => q.difficulty)
    if (!recentDifficulties.includes(template.difficulty)) score += 5

    return score
  }

  private async buildQuestFromTemplate(
    userId: string, 
    template: QuestTemplate, 
    context: QuestGenerationContext
  ): Promise<Quest> {
    
    const questId = generateId()
    const startDate = new Date()
    const endDate = new Date(startDate.getTime() + template.duration)

    // Build objectives from templates
    const objectives = template.objectiveTemplates.map((objTemplate, index) => {
      const scaledValue = this.scaleObjectiveValue(objTemplate, context)
      
      return {
        id: `${questId}-obj-${index}`,
        description: this.generateObjectiveDescription(objTemplate, scaledValue),
        type: objTemplate.type,
        target: {
          value: scaledValue,
          unit: objTemplate.target.unit,
          comparator: objTemplate.target.comparator
        },
        current: 0,
        completed: false,
        weight: objTemplate.weight
      }
    })

    // Select narrative based on context
    const narrative = this.selectNarrative(template.narrativeTemplates, context)

    const quest: Quest = {
      id: questId,
      title: template.name,
      description: narrative.intro,
      type: this.getQuestType(template),
      category: template.category,
      difficulty: template.difficulty,
      objectives,
      rewards: {
        xp: Math.round(template.baseReward * 0.8),
        points: template.baseReward,
        currency: Math.round(template.baseReward * 0.1),
        badges: this.selectRewardBadges(template),
        titles: this.selectRewardTitles(template)
      },
      startDate,
      endDate,
      duration: template.duration,
      progress: {
        percentage: 0,
        completedObjectives: 0,
        totalObjectives: objectives.length,
        milestones: this.generateMilestones(template.baseReward),
        startTime: startDate,
        lastUpdate: startDate
      },
      status: 'active',
      generatedBy: 'ai',
      context,
      prerequisites: [],
      narrative: {
        intro: narrative.intro,
        completion: narrative.completion,
        flavor: narrative.flavor
      }
    }

    this.activeQuests.set(questId, quest)
    return quest
  }

  private scaleObjectiveValue(template: ObjectiveTemplate, context: QuestGenerationContext): number {
    let baseValue = template.target.baseValue
    
    // Scale based on weather conditions
    if (context.weatherConditions) {
      const temp = context.weatherConditions.current.temperature
      if (temp > 35 && template.type === 'reduce_consumption') {
        baseValue *= 1.2 // Higher reduction targets in extreme heat
      }
      if (context.weatherConditions.current.humidity > 85 && template.type === 'maintain_efficiency') {
        baseValue *= 0.9 // Lower efficiency targets in high humidity
      }
    }

    return Math.round(baseValue * template.target.scalingFactor)
  }

  private generateObjectiveDescription(template: ObjectiveTemplate, scaledValue: number): string {
    const descriptions = {
      reduce_consumption: `Reduce energy consumption by ${scaledValue}${template.target.unit}`,
      maintain_efficiency: `Maintain efficiency above ${scaledValue}${template.target.unit}`,
      use_device: `Optimize devices ${scaledValue} ${template.target.unit}`,
      save_amount: `Save ₹${scaledValue} on energy costs`,
      streak: `Maintain streak for ${scaledValue} ${template.target.unit}`
    }

    return descriptions[template.type] || `Complete ${template.type} objective`
  }

  private selectNarrative(templates: NarrativeTemplate, context: QuestGenerationContext) {
    return {
      intro: templates.intro[Math.floor(Math.random() * templates.intro.length)],
      completion: templates.completion[Math.floor(Math.random() * templates.completion.length)],
      flavor: templates.flavor[Math.floor(Math.random() * templates.flavor.length)]
    }
  }

  private getQuestType(template: QuestTemplate): Quest['type'] {
    const hour = new Date().getHours()
    if (hour < 24) return 'daily'
    if (template.duration > 24 * 60 * 60 * 1000) return 'weekly'
    return 'special'
  }

  private selectRewardBadges(template: QuestTemplate): string[] {
    const badges = []
    
    if (template.category === 'weather_adaptive') {
      badges.push('weather_warrior')
    }
    if (template.difficulty === 'hard' || template.difficulty === 'legendary') {
      badges.push('challenge_master')
    }
    if (template.category === 'social_challenge') {
      badges.push('community_leader')
    }

    return badges
  }

  private selectRewardTitles(template: QuestTemplate): string[] {
    const titles = []
    
    if (template.difficulty === 'legendary') {
      titles.push('Legendary Eco-Warrior')
    }
    if (template.category === 'energy_saving' && template.difficulty === 'hard') {
      titles.push('Energy Master')
    }

    return titles
  }

  private generateMilestones(baseReward: number) {
    return [
      {
        percentage: 25,
        title: 'Getting Started',
        reward: { xp: Math.round(baseReward * 0.1), points: Math.round(baseReward * 0.15) },
        achieved: false
      },
      {
        percentage: 50,
        title: 'Halfway There',
        reward: { xp: Math.round(baseReward * 0.2), points: Math.round(baseReward * 0.25) },
        achieved: false
      },
      {
        percentage: 75,
        title: 'Nearly Complete',
        reward: { xp: Math.round(baseReward * 0.15), points: Math.round(baseReward * 0.2) },
        achieved: false
      }
    ]
  }

  private async generateFallbackQuest(userId: string, context: QuestGenerationContext): Promise<Quest> {
    // Generate a generic energy-saving quest when no templates match
    const baseTemplate = this.questTemplates.find(t => t.category === 'energy_saving') || this.questTemplates[0]
    return this.buildQuestFromTemplate(userId, baseTemplate, context)
  }

  // Public methods for quest management
  async generateMultipleQuests(
    userId: string,
    weatherData: WeatherData,
    energyReading: SmartMeterReading,
    count: number = 3
  ): Promise<Quest[]> {
    const quests: Quest[] = []
    const usedTemplates = new Set<string>()

    for (let i = 0; i < count; i++) {
      const availableTemplates = this.questTemplates.filter(t => !usedTemplates.has(t.id))
      if (availableTemplates.length === 0) break

      const quest = await this.generateQuest(userId, weatherData, energyReading)
      if (quest) {
        quests.push(quest)
        usedTemplates.add(quest.id)
      }
    }

    return quests
  }

  getActiveQuests(): Quest[] {
    return Array.from(this.activeQuests.values())
  }

  removeQuest(questId: string): void {
    this.activeQuests.delete(questId)
  }

  async updateQuestProgress(questId: string, progress: Partial<Quest['progress']>): Promise<Quest | null> {
    const quest = this.activeQuests.get(questId)
    if (!quest) return null

    quest.progress = { ...quest.progress, ...progress }
    
    // Check for completion
    if (quest.progress.percentage >= 100) {
      quest.status = 'completed'
    }

    return quest
  }
}

// Global AI quest generator instance
export const aiQuestGenerator = new AIQuestGenerator()