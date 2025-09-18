// Game Logic Backend Service
// Quest generation, achievement tracking, level progression, and reward systems

import { prisma } from '@/lib/database'
import { AuthUser } from '@/lib/auth'

// Types for game logic
export interface QuestTemplate {
  id: string
  title: string
  description: string
  type: string
  difficulty: 'easy' | 'medium' | 'hard' | 'legendary'
  category: string
  objectives: QuestObjectiveTemplate[]
  rewards: {
    xp: number
    points: number
    currency: number
  }
  duration?: number // hours
  requirements?: {
    level?: number
    completedQuests?: string[]
    deviceTypes?: string[]
  }
}

export interface QuestObjectiveTemplate {
  description: string
  type: 'device_action' | 'energy_saved' | 'efficiency_target' | 'time_based' | 'measurement'
  target: number
  unit?: string
  deviceType?: string
  timeframe?: number // hours
}

export interface AchievementRequirement {
  type: 'energy_saved' | 'quests_completed' | 'devices_connected' | 'streak_maintained' | 'efficiency_achieved'
  target: number
  timeframe?: number // days
  category?: string
}

// Quest Generation Service
export class QuestGenerationService {
  
  // Generate personalized quests for a user
  static async generateQuestsForUser(userId: string, count: number = 3): Promise<any[]> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          gameProfile: true,
          smartDevices: true,
          quests: {
            where: { status: 'active' },
            orderBy: { createdAt: 'desc' }
          }
        }
      })

      if (!user || !user.gameProfile) {
        throw new Error('User or game profile not found')
      }

      // Don't generate more quests if user already has too many active
      if (user.quests.length >= 5) {
        return []
      }

      const questTemplates = this.getQuestTemplates(user)
      const availableTemplates = questTemplates.filter(template => 
        this.isQuestSuitableForUser(template, user)
      )

      const generatedQuests = []
      const selectedTemplates = this.selectDiverseQuests(availableTemplates, count)

      for (const template of selectedTemplates) {
        const quest = await this.createQuestFromTemplate(userId, template)
        generatedQuests.push(quest)
      }

      return generatedQuests

    } catch (error) {
      console.error('Failed to generate quests for user:', error)
      return []
    }
  }

  // Get quest templates based on user's devices and progress
  private static getQuestTemplates(user: any): QuestTemplate[] {
    const templates: QuestTemplate[] = []
    const userLevel = user.gameProfile.level
    const availableDeviceTypes = [...new Set(user.smartDevices.map((d: any) => d.type))]

    // Basic energy saving quests
    if (availableDeviceTypes.length > 0) {
      templates.push({
        id: 'energy_saver_basic',
        title: 'Energy Conservation Champion',
        description: 'Reduce your energy consumption by optimizing your smart devices',
        type: 'energy_optimization',
        difficulty: userLevel < 5 ? 'easy' : 'medium',
        category: 'energy',
        objectives: [
          {
            description: 'Turn off 5 devices when not in use',
            type: 'device_action',
            target: 5
          },
          {
            description: 'Save at least 2 kWh of energy',
            type: 'energy_saved',
            target: 2,
            unit: 'kWh'
          }
        ],
        rewards: {
          xp: userLevel < 5 ? 100 : 150,
          points: userLevel < 5 ? 50 : 75,
          currency: userLevel < 5 ? 25 : 40
        },
        duration: 24
      })
    }

    // Smart lighting quests
    if (availableDeviceTypes.includes('light')) {
      templates.push({
        id: 'smart_lighting',
        title: 'Lighting Optimization Master',
        description: 'Optimize your smart lighting for maximum efficiency',
        type: 'device_control',
        difficulty: 'medium',
        category: 'lighting',
        objectives: [
          {
            description: 'Adjust brightness on 3 smart lights',
            type: 'device_action',
            target: 3,
            deviceType: 'light'
          },
          {
            description: 'Maintain lighting efficiency above 85%',
            type: 'efficiency_target',
            target: 85,
            unit: '%',
            timeframe: 12
          }
        ],
        rewards: {
          xp: 120,
          points: 60,
          currency: 30
        },
        duration: 12,
        requirements: {
          deviceTypes: ['light']
        }
      })
    }

    // Smart thermostat quests
    if (availableDeviceTypes.includes('thermostat')) {
      templates.push({
        id: 'climate_optimizer',
        title: 'Climate Control Specialist',
        description: 'Optimize your home climate for energy efficiency',
        type: 'climate_control',
        difficulty: 'hard',
        category: 'heating_cooling',
        objectives: [
          {
            description: 'Adjust thermostat temperature 3 times',
            type: 'device_action',
            target: 3,
            deviceType: 'thermostat'
          },
          {
            description: 'Reduce heating/cooling energy by 3 kWh',
            type: 'energy_saved',
            target: 3,
            unit: 'kWh'
          }
        ],
        rewards: {
          xp: 200,
          points: 100,
          currency: 50
        },
        duration: 48,
        requirements: {
          level: 3,
          deviceTypes: ['thermostat']
        }
      })
    }

    // Advanced efficiency quest
    if (userLevel >= 10) {
      templates.push({
        id: 'efficiency_master',
        title: 'Energy Efficiency Grandmaster',
        description: 'Achieve peak efficiency across all your smart home devices',
        type: 'efficiency_challenge',
        difficulty: 'legendary',
        category: 'efficiency',
        objectives: [
          {
            description: 'Maintain 90% efficiency for 24 hours',
            type: 'efficiency_target',
            target: 90,
            unit: '%',
            timeframe: 24
          },
          {
            description: 'Control 10 different devices',
            type: 'device_action',
            target: 10
          },
          {
            description: 'Save 10 kWh of energy',
            type: 'energy_saved',
            target: 10,
            unit: 'kWh'
          }
        ],
        rewards: {
          xp: 500,
          points: 250,
          currency: 100
        },
        duration: 48,
        requirements: {
          level: 10
        }
      })
    }

    // Weekly challenge quests
    templates.push({
      id: 'weekly_warrior',
      title: 'Eco Warrior Weekly Challenge',
      description: 'Commit to a week of consistent energy optimization',
      type: 'weekly_challenge',
      difficulty: 'hard',
      category: 'consistency',
      objectives: [
        {
          description: 'Complete daily energy optimization for 7 days',
          type: 'time_based',
          target: 7,
          unit: 'days',
          timeframe: 168 // 7 days in hours
        },
        {
          description: 'Save 20 kWh total',
          type: 'energy_saved',
          target: 20,
          unit: 'kWh'
        }
      ],
      rewards: {
        xp: 300,
        points: 150,
        currency: 75
      },
      duration: 168, // 7 days
      requirements: {
        level: 5
      }
    })

    return templates
  }

  // Check if quest is suitable for user
  private static isQuestSuitableForUser(template: QuestTemplate, user: any): boolean {
    const userLevel = user.gameProfile.level
    const userDeviceTypes = user.smartDevices.map((d: any) => d.type)
    
    // Check level requirement
    if (template.requirements?.level && userLevel < template.requirements.level) {
      return false
    }
    
    // Check device type requirements
    if (template.requirements?.deviceTypes) {
      const hasRequiredDevices = template.requirements.deviceTypes.some(type => 
        userDeviceTypes.includes(type)
      )
      if (!hasRequiredDevices) {
        return false
      }
    }

    // Check if user recently completed similar quest
    const recentSimilarQuests = user.quests.filter((q: any) => 
      q.type === template.type && 
      q.createdAt > new Date(Date.now() - 48 * 60 * 60 * 1000) // 48 hours
    )
    
    if (recentSimilarQuests.length > 0) {
      return false
    }

    return true
  }

  // Select diverse quests to avoid repetition
  private static selectDiverseQuests(templates: QuestTemplate[], count: number): QuestTemplate[] {
    const selected: QuestTemplate[] = []
    const usedCategories = new Set<string>()
    const usedTypes = new Set<string>()

    // First pass: select different categories
    for (const template of templates) {
      if (selected.length >= count) break
      
      if (!usedCategories.has(template.category)) {
        selected.push(template)
        usedCategories.add(template.category)
        usedTypes.add(template.type)
      }
    }

    // Second pass: fill remaining slots with different types
    for (const template of templates) {
      if (selected.length >= count) break
      
      if (!usedTypes.has(template.type) && !selected.includes(template)) {
        selected.push(template)
        usedTypes.add(template.type)
      }
    }

    // Third pass: fill remaining slots randomly
    const remaining = templates.filter(t => !selected.includes(t))
    while (selected.length < count && remaining.length > 0) {
      const randomIndex = Math.floor(Math.random() * remaining.length)
      selected.push(remaining.splice(randomIndex, 1)[0])
    }

    return selected
  }

  // Create quest from template
  private static async createQuestFromTemplate(userId: string, template: QuestTemplate): Promise<any> {
    try {
      const quest = await prisma.quest.create({
        data: {
          userId,
          title: template.title,
          description: template.description,
          type: template.type,
          difficulty: template.difficulty,
          category: template.category,
          xpReward: template.rewards.xp,
          pointsReward: template.rewards.points,
          currencyReward: template.rewards.currency,
          expiresAt: template.duration ? 
            new Date(Date.now() + template.duration * 60 * 60 * 1000) : null,
          objectives: {
            create: template.objectives.map(obj => ({
              description: obj.description,
              type: obj.type,
              target: obj.target,
              unit: obj.unit
            }))
          }
        },
        include: {
          objectives: true
        }
      })

      return quest

    } catch (error) {
      console.error('Failed to create quest from template:', error)
      throw error
    }
  }
}

// Achievement Tracking Service
export class AchievementService {
  
  // Check and unlock achievements for user
  static async checkAchievements(userId: string): Promise<any[]> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          gameProfile: true,
          userAchievements: {
            include: {
              achievement: true
            }
          },
          quests: {
            where: { status: 'completed' }
          },
          smartDevices: true
        }
      })

      if (!user) return []

      const allAchievements = await prisma.achievement.findMany()
      const unlockedAchievements = []

      for (const achievement of allAchievements) {
        const userAchievement = user.userAchievements.find(ua => 
          ua.achievementId === achievement.id
        )

        if (userAchievement?.completed) continue

        const progress = await this.calculateAchievementProgress(user, achievement)
        
        if (progress >= 100) {
          // Unlock achievement
          await prisma.userAchievement.upsert({
            where: {
              userId_achievementId: {
                userId,
                achievementId: achievement.id
              }
            },
            update: {
              progress: 100,
              completed: true,
              unlockedAt: new Date()
            },
            create: {
              userId,
              achievementId: achievement.id,
              progress: 100,
              completed: true,
              unlockedAt: new Date()
            }
          })

          // Award achievement rewards
          await prisma.gameProfile.update({
            where: { userId },
            data: {
              xp: { increment: achievement.xpReward },
              totalPoints: { increment: achievement.pointsReward }
            }
          })

          unlockedAchievements.push(achievement)
        } else if (progress > (userAchievement?.progress || 0)) {
          // Update progress
          await prisma.userAchievement.upsert({
            where: {
              userId_achievementId: {
                userId,
                achievementId: achievement.id
              }
            },
            update: {
              progress
            },
            create: {
              userId,
              achievementId: achievement.id,
              progress
            }
          })
        }
      }

      return unlockedAchievements

    } catch (error) {
      console.error('Failed to check achievements:', error)
      return []
    }
  }

  // Calculate progress for specific achievement
  private static async calculateAchievementProgress(user: any, achievement: any): Promise<number> {
    try {
      switch (achievement.category) {
        case 'getting_started':
          return user.quests.length > 0 ? 100 : 0

        case 'energy':
          const totalEnergySaved = await this.getTotalEnergySaved(user.id)
          if (achievement.name === 'Energy Saver') {
            return Math.min((totalEnergySaved / 100) * 100, 100) // 100 kWh target
          }
          break

        case 'efficiency':
          if (achievement.name === 'Master Optimizer') {
            const avgEfficiency = await this.getAverageEfficiency(user.id, 30)
            return avgEfficiency >= 95 ? 100 : (avgEfficiency / 95) * 100
          }
          break

        case 'consistency':
          if (achievement.name === 'Streak Master') {
            return Math.min((user.gameProfile.currentStreak / 30) * 100, 100)
          }
          break

        case 'devices':
          if (achievement.name === 'Smart Home Master') {
            return Math.min((user.smartDevices.length / 10) * 100, 100)
          }
          break

        case 'environment':
          const co2Reduced = await this.getTotalCO2Reduced(user.id)
          if (achievement.name === 'Eco Warrior') {
            return Math.min((co2Reduced / 50) * 100, 100) // 50kg target
          }
          break
      }

      return 0

    } catch (error) {
      console.error('Failed to calculate achievement progress:', error)
      return 0
    }
  }

  // Helper methods for achievement calculations
  private static async getTotalEnergySaved(userId: string): Promise<number> {
    const result = await prisma.energyReading.aggregate({
      where: { userId },
      _sum: { energyConsumed: true }
    })
    return result._sum.energyConsumed || 0
  }

  private static async getTotalCO2Reduced(userId: string): Promise<number> {
    const energySaved = await this.getTotalEnergySaved(userId)
    return energySaved * 0.4 // Approximate CO2 factor
  }

  private static async getAverageEfficiency(userId: string, days: number): Promise<number> {
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
    
    const devices = await prisma.smartDevice.findMany({
      where: { 
        userId,
        updatedAt: { gte: startDate }
      }
    })

    if (devices.length === 0) return 0
    
    const totalEfficiency = devices.reduce((sum, device) => 
      sum + device.energyEfficiency, 0
    )
    
    return totalEfficiency / devices.length
  }
}

// Level Progression Service
export class LevelProgressionService {
  
  // Calculate level from XP
  static calculateLevel(xp: number): number {
    // Exponential level curve: level = floor(sqrt(xp / 100)) + 1
    return Math.floor(Math.sqrt(xp / 100)) + 1
  }

  // Calculate XP needed for next level
  static calculateXPForNextLevel(currentLevel: number): number {
    return (currentLevel * currentLevel) * 100
  }

  // Get level progression info
  static getLevelInfo(xp: number): {
    currentLevel: number
    xpForCurrentLevel: number
    xpForNextLevel: number
    progressToNextLevel: number
  } {
    const currentLevel = this.calculateLevel(xp)
    const xpForCurrentLevel = ((currentLevel - 1) * (currentLevel - 1)) * 100
    const xpForNextLevel = this.calculateXPForNextLevel(currentLevel)
    const progressToNextLevel = ((xp - xpForCurrentLevel) / (xpForNextLevel - xpForCurrentLevel)) * 100

    return {
      currentLevel,
      xpForCurrentLevel,
      xpForNextLevel,
      progressToNextLevel
    }
  }

  // Check for level up and award rewards
  static async checkLevelUp(userId: string): Promise<boolean> {
    try {
      const gameProfile = await prisma.gameProfile.findUnique({
        where: { userId }
      })

      if (!gameProfile) return false

      const newLevel = this.calculateLevel(gameProfile.xp)
      
      if (newLevel > gameProfile.level) {
        // Level up!
        await prisma.gameProfile.update({
          where: { userId },
          data: {
            level: newLevel,
            totalPoints: { increment: newLevel * 10 } // Bonus points for leveling up
          }
        })

        // Unlock level-based achievements
        await AchievementService.checkAchievements(userId)

        return true
      }

      return false

    } catch (error) {
      console.error('Failed to check level up:', error)
      return false
    }
  }
}

// Game Statistics Service
export class GameStatisticsService {
  
  // Get comprehensive user statistics
  static async getUserStatistics(userId: string): Promise<any> {
    try {
      const [gameProfile, energyStats, questStats, achievementStats, deviceStats] = await Promise.all([
        prisma.gameProfile.findUnique({ where: { userId } }),
        this.getEnergyStatistics(userId),
        this.getQuestStatistics(userId),
        this.getAchievementStatistics(userId),
        this.getDeviceStatistics(userId)
      ])

      const levelInfo = LevelProgressionService.getLevelInfo(gameProfile?.xp || 0)

      return {
        profile: {
          ...gameProfile,
          ...levelInfo
        },
        energy: energyStats,
        quests: questStats,
        achievements: achievementStats,
        devices: deviceStats
      }

    } catch (error) {
      console.error('Failed to get user statistics:', error)
      return null
    }
  }

  private static async getEnergyStatistics(userId: string) {
    const [totalStats, recentStats] = await Promise.all([
      prisma.energyReading.aggregate({
        where: { userId },
        _sum: { energyConsumed: true, cost: true },
        _avg: { powerConsumption: true }
      }),
      prisma.energyReading.aggregate({
        where: { 
          userId,
          timestamp: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
          }
        },
        _sum: { energyConsumed: true, cost: true },
        _avg: { powerConsumption: true }
      })
    ])

    return {
      totalEnergySaved: totalStats._sum.energyConsumed || 0,
      totalCostSaved: totalStats._sum.cost || 0,
      averagePowerConsumption: totalStats._avg.powerConsumption || 0,
      last30Days: {
        energySaved: recentStats._sum.energyConsumed || 0,
        costSaved: recentStats._sum.cost || 0,
        averagePower: recentStats._avg.powerConsumption || 0
      }
    }
  }

  private static async getQuestStatistics(userId: string) {
    const [completedCount, activeCount, totalRewards] = await Promise.all([
      prisma.quest.count({
        where: { userId, status: 'completed' }
      }),
      prisma.quest.count({
        where: { userId, status: 'active' }
      }),
      prisma.quest.aggregate({
        where: { userId, status: 'completed' },
        _sum: { xpReward: true, pointsReward: true, currencyReward: true }
      })
    ])

    return {
      completedQuests: completedCount,
      activeQuests: activeCount,
      totalXPEarned: totalRewards._sum.xpReward || 0,
      totalPointsEarned: totalRewards._sum.pointsReward || 0,
      totalCurrencyEarned: totalRewards._sum.currencyReward || 0
    }
  }

  private static async getAchievementStatistics(userId: string) {
    const [totalCount, unlockedCount] = await Promise.all([
      prisma.achievement.count(),
      prisma.userAchievement.count({
        where: { userId, completed: true }
      })
    ])

    return {
      totalAchievements: totalCount,
      unlockedAchievements: unlockedCount,
      completionPercentage: (unlockedCount / totalCount) * 100
    }
  }

  private static async getDeviceStatistics(userId: string) {
    const [totalDevices, activeDevices, deviceActions] = await Promise.all([
      prisma.smartDevice.count({
        where: { userId }
      }),
      prisma.smartDevice.count({
        where: { userId, isOnline: true }
      }),
      prisma.deviceAction.count({
        where: { userId }
      })
    ])

    return {
      totalDevices,
      activeDevices,
      totalActions: deviceActions
    }
  }
}

export {
  QuestGenerationService,
  AchievementService,
  LevelProgressionService,
  GameStatisticsService
}