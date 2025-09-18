// Database utilities and Prisma client configuration
// Centralized database connection and utilities for EcoQuest backend

import { PrismaClient } from '@prisma/client'

// Global variable to store the Prisma client instance
declare global {
  var prisma: PrismaClient | undefined
}

// Create Prisma client with optimized configuration
export const prisma = 
  globalThis.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  })

// In development, store the client on the global object to prevent
// multiple instances due to hot reloading
if (process.env.NODE_ENV !== 'production') {
  globalThis.prisma = prisma
}

// Database health check
export async function checkDatabaseConnection(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`
    console.log('✅ Database connection successful')
    return true
  } catch (error) {
    console.error('❌ Database connection failed:', error)
    return false
  }
}

// Database seeding utilities
export class DatabaseSeeder {
  
  // Seed initial achievements
  static async seedAchievements() {
    const achievements = [
      {
        name: 'First Steps',
        description: 'Complete your first energy-saving quest',
        category: 'getting_started',
        rarity: 'common',
        icon: '🌟',
        badgeIcon: '🏅',
        badgeColor: '#10B981',
        xpReward: 50,
        pointsReward: 25,
        currencyReward: 10
      },
      {
        name: 'Energy Saver',
        description: 'Save 100 kWh through smart home optimization',
        category: 'energy',
        rarity: 'rare',
        icon: '⚡',
        badgeIcon: '🔋',
        badgeColor: '#3B82F6',
        xpReward: 200,
        pointsReward: 100,
        currencyReward: 50
      },
      {
        name: 'Eco Warrior',
        description: 'Reduce CO₂ emissions by 50kg through efficient device usage',
        category: 'environment',
        rarity: 'epic',
        icon: '🌍',
        badgeIcon: '🛡️',
        badgeColor: '#8B5CF6',
        xpReward: 500,
        pointsReward: 250,
        currencyReward: 100
      },
      {
        name: 'Master Optimizer',
        description: 'Achieve 95% efficiency across all smart devices for 30 days',
        category: 'efficiency',
        rarity: 'legendary',
        icon: '👑',
        badgeIcon: '🏆',
        badgeColor: '#F59E0B',
        xpReward: 1000,
        pointsReward: 500,
        currencyReward: 200
      },
      {
        name: 'Streak Master',
        description: 'Maintain a 30-day energy optimization streak',
        category: 'consistency',
        rarity: 'epic',
        icon: '🔥',
        badgeIcon: '📅',
        badgeColor: '#EF4444',
        xpReward: 300,
        pointsReward: 150,
        currencyReward: 75
      },
      {
        name: 'Smart Home Master',
        description: 'Connect and optimize 10 different smart devices',
        category: 'devices',
        rarity: 'rare',
        icon: '🏠',
        badgeIcon: '🔌',
        badgeColor: '#06B6D4',
        xpReward: 150,
        pointsReward: 75,
        currencyReward: 40
      }
    ]

    for (const achievement of achievements) {
      await prisma.achievement.upsert({
        where: { name: achievement.name },
        update: achievement,
        create: achievement
      })
    }

    console.log('✅ Achievements seeded successfully')
  }

  // Create sample user for development
  static async createSampleUser() {
    const bcrypt = await import('bcryptjs')
    const hashedPassword = await bcrypt.hash('demo123', 12)

    const user = await prisma.user.upsert({
      where: { email: 'demo@ecoquest.com' },
      update: {},
      create: {
        email: 'demo@ecoquest.com',
        username: 'eco_warrior_demo',
        passwordHash: hashedPassword,
        firstName: 'Demo',
        lastName: 'User',
        emailVerified: true,
        gameProfile: {
          create: {
            level: 1,
            xp: 0,
            totalPoints: 0,
            energyGoal: 50.0,
            co2Goal: 25.0,
            costSavingsGoal: 100.0,
            title: 'Eco Beginner'
          }
        },
        userSettings: {
          create: {
            settingsData: {
              notifications: {
                email: true,
                push: true,
                inApp: true,
                questReminders: true,
                achievementAlerts: true,
                energyAlerts: true,
                weeklyReports: true
              },
              gameplay: {
                difficulty: 'medium',
                autoAcceptQuests: false,
                showHints: true,
                celebrationAnimations: true,
                soundEffects: true,
                backgroundMusic: false
              },
              privacy: {
                shareData: true,
                publicProfile: false,
                leaderboardParticipation: true,
                analyticsTracking: true
              },
              display: {
                theme: 'light',
                colorScheme: 'default',
                showAnimations: true,
                compactMode: false,
                language: 'en',
                timezone: 'America/New_York'
              }
            }
          }
        }
      }
    })

    // Add some sample devices
    const devices = [
      {
        userId: user.id,
        name: 'Living Room Thermostat',
        type: 'thermostat',
        brand: 'Nest',
        model: 'Learning Thermostat',
        room: 'Living Room',
        powerConsumption: 45.5,
        energyEfficiency: 87.2,
        platform: 'nest',
        platformData: {
          deviceId: 'nest_thermostat_001',
          currentTemp: 22.5,
          targetTemp: 21.0,
          mode: 'heat'
        }
      },
      {
        userId: user.id,
        name: 'Bedroom Smart Lights',
        type: 'light',
        brand: 'Philips',
        model: 'Hue Color',
        room: 'Bedroom',
        powerConsumption: 9.0,
        energyEfficiency: 92.1,
        platform: 'philips_hue',
        platformData: {
          deviceId: 'hue_light_bedroom_001',
          brightness: 75,
          color: { r: 255, g: 255, b: 255 },
          isOn: true
        }
      },
      {
        userId: user.id,
        name: 'Kitchen Smart Plug',
        type: 'plug',
        brand: 'TP-Link',
        model: 'Kasa Smart Plug',
        room: 'Kitchen',
        powerConsumption: 125.3,
        energyEfficiency: 89.8,
        platform: 'kasa',
        platformData: {
          deviceId: 'kasa_plug_kitchen_001',
          isOn: true,
          schedule: null
        }
      }
    ]

    for (const device of devices) {
      await prisma.smartDevice.create({
        data: device
      })
    }

    console.log('✅ Sample user and devices created successfully')
    return user
  }

  // Run all seeding functions
  static async seedDatabase() {
    console.log('🌱 Starting database seeding...')
    
    try {
      await this.seedAchievements()
      await this.createSampleUser()
      
      console.log('✅ Database seeding completed successfully')
    } catch (error) {
      console.error('❌ Database seeding failed:', error)
      throw error
    }
  }
}

// Database cleanup utilities
export class DatabaseCleaner {
  
  // Clean up expired quests
  static async cleanExpiredQuests() {
    const result = await prisma.quest.updateMany({
      where: {
        expiresAt: {
          lt: new Date()
        },
        status: 'active'
      },
      data: {
        status: 'expired'
      }
    })
    
    console.log(`🧹 Cleaned up ${result.count} expired quests`)
    return result.count
  }
  
  // Archive old energy readings (older than 1 year)
  static async archiveOldEnergyReadings() {
    const oneYearAgo = new Date()
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1)
    
    const result = await prisma.energyReading.deleteMany({
      where: {
        createdAt: {
          lt: oneYearAgo
        }
      }
    })
    
    console.log(`🗄️ Archived ${result.count} old energy readings`)
    return result.count
  }
  
  // Run all cleanup functions
  static async cleanDatabase() {
    console.log('🧹 Starting database cleanup...')
    
    try {
      const expiredQuests = await this.cleanExpiredQuests()
      const archivedReadings = await this.archiveOldEnergyReadings()
      
      console.log('✅ Database cleanup completed')
      return { expiredQuests, archivedReadings }
    } catch (error) {
      console.error('❌ Database cleanup failed:', error)
      throw error
    }
  }
}

// User statistics aggregation utilities
export class StatsAggregator {
  
  // Calculate user's total impact statistics
  static async calculateUserImpact(userId: string) {
    const [energyReadings, deviceActions, quests] = await Promise.all([
      prisma.energyReading.findMany({
        where: { userId },
        select: {
          energyConsumed: true,
          cost: true,
          createdAt: true
        }
      }),
      prisma.deviceAction.count({
        where: { userId }
      }),
      prisma.quest.findMany({
        where: { 
          userId,
          status: 'completed'
        },
        select: {
          completedAt: true,
          xpReward: true,
          pointsReward: true
        }
      })
    ])

    const totalEnergyConsumed = energyReadings.reduce((sum, reading) => 
      sum + (reading.energyConsumed || 0), 0
    )
    
    const totalCost = energyReadings.reduce((sum, reading) => 
      sum + (reading.cost || 0), 0
    )

    const totalXP = quests.reduce((sum, quest) => sum + quest.xpReward, 0)
    const totalPoints = quests.reduce((sum, quest) => sum + quest.pointsReward, 0)

    return {
      totalEnergyConsumed,
      totalCost,
      totalDeviceActions: deviceActions,
      totalQuestsCompleted: quests.length,
      totalXP,
      totalPoints,
      averageEnergyPerDay: energyReadings.length > 0 ? totalEnergyConsumed / energyReadings.length : 0
    }
  }
  
  // Update daily statistics for a user
  static async updateDailyStats(userId: string, date: Date = new Date()) {
    const startOfDay = new Date(date)
    startOfDay.setHours(0, 0, 0, 0)
    
    const endOfDay = new Date(date)
    endOfDay.setHours(23, 59, 59, 999)

    const [energyData, questsData, achievementsData, actionsData] = await Promise.all([
      prisma.energyReading.aggregate({
        where: {
          userId,
          createdAt: { gte: startOfDay, lte: endOfDay }
        },
        _sum: {
          energyConsumed: true,
          cost: true
        }
      }),
      prisma.quest.count({
        where: {
          userId,
          completedAt: { gte: startOfDay, lte: endOfDay },
          status: 'completed'
        }
      }),
      prisma.userAchievement.count({
        where: {
          userId,
          unlockedAt: { gte: startOfDay, lte: endOfDay }
        }
      }),
      prisma.deviceAction.count({
        where: {
          userId,
          executedAt: { gte: startOfDay, lte: endOfDay }
        }
      })
    ])

    await prisma.gameStatistics.upsert({
      where: {
        userId_date: {
          userId,
          date: startOfDay
        }
      },
      update: {
        totalEnergySaved: energyData._sum.energyConsumed || 0,
        totalCostSaved: energyData._sum.cost || 0,
        questsCompleted: questsData,
        achievementsUnlocked: achievementsData,
        deviceActions: actionsData
      },
      create: {
        userId,
        date: startOfDay,
        totalEnergySaved: energyData._sum.energyConsumed || 0,
        totalCostSaved: energyData._sum.cost || 0,
        questsCompleted: questsData,
        achievementsUnlocked: achievementsData,
        deviceActions: actionsData
      }
    })
  }
}

export default prisma