// EcoQuest RPG Database Seeding Script
// Populates database with initial demo data for hackathon presentation

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting EcoQuest RPG database seeding...')

  // Clear existing data
  await prisma.userAchievement.deleteMany({})
  await prisma.deviceAction.deleteMany({})
  await prisma.energyReading.deleteMany({})
  await prisma.questObjective.deleteMany({})
  await prisma.quest.deleteMany({})
  await prisma.smartDevice.deleteMany({})
  await prisma.gameStatistics.deleteMany({})
  await prisma.userSettings.deleteMany({})
  await prisma.environmentalData.deleteMany({})
  await prisma.gameProfile.deleteMany({})
  await prisma.achievement.deleteMany({})
  await prisma.user.deleteMany({})

  // Create Achievements
  console.log('🏆 Creating achievements...')
  const achievements = [
    {
      id: 'first-login',
      name: 'Welcome Eco-Warrior',
      description: 'Complete your first login to EcoQuest',
      category: 'onboarding',
      rarity: 'common',
      icon: '🌱',
      badgeIcon: 'leaf',
      badgeColor: 'green',
      xpReward: 10,
      pointsReward: 50,
      currencyReward: 5
    },
    {
      id: 'energy-saver',
      name: 'Energy Saver',
      description: 'Save 10 kWh of energy',
      category: 'energy',
      rarity: 'common',
      icon: '⚡',
      badgeIcon: 'zap',
      badgeColor: 'yellow',
      xpReward: 25,
      pointsReward: 100,
      currencyReward: 10
    },
    {
      id: 'smart-controller',
      name: 'Smart Controller',
      description: 'Control 5 different smart devices',
      category: 'devices',
      rarity: 'rare',
      icon: '🎛️',
      badgeIcon: 'settings',
      badgeColor: 'blue',
      xpReward: 50,
      pointsReward: 200,
      currencyReward: 20
    },
    {
      id: 'eco-warrior',
      name: 'Eco Warrior',
      description: 'Complete 10 energy-saving quests',
      category: 'quests',
      rarity: 'epic',
      icon: '🌍',
      badgeIcon: 'globe',
      badgeColor: 'purple',
      xpReward: 100,
      pointsReward: 500,
      currencyReward: 50
    },
    {
      id: 'legendary-optimizer',
      name: 'Legendary Optimizer',
      description: 'Achieve 95% energy efficiency rating',
      category: 'efficiency',
      rarity: 'legendary',
      icon: '👑',
      badgeIcon: 'crown',
      badgeColor: 'gold',
      xpReward: 200,
      pointsReward: 1000,
      currencyReward: 100
    }
  ]

  for (const achievement of achievements) {
    await prisma.achievement.create({ data: achievement })
  }

  // Create Demo User
  console.log('👤 Creating demo user...')
  const hashedPassword = await bcrypt.hash('demo123', 12)
  
  const demoUser = await prisma.user.create({
    data: {
      email: 'demo@ecoquest.com',
      username: 'EcoWarrior2024',
      passwordHash: hashedPassword,
      firstName: 'Alex',
      lastName: 'Green',
      isActive: true,
      emailVerified: true,
      lastLogin: new Date()
    }
  })

  // Create Game Profile
  console.log('🎮 Creating game profile...')
  await prisma.gameProfile.create({
    data: {
      userId: demoUser.id,
      level: 5,
      xp: 1250,
      totalPoints: 3750,
      currentStreak: 8,
      longestStreak: 12,
      energyGoal: 50.0,
      co2Goal: 25.0,
      costSavingsGoal: 100.0,
      title: 'Energy Guardian'
    }
  })

  // Create Smart Devices
  console.log('🏠 Creating smart devices...')
  const devices = [
    {
      userId: demoUser.id,
      deviceId: 'hue-living-room-1',
      name: 'Living Room Smart Light',
      type: 'LIGHT',
      brand: 'Philips',
      model: 'Hue Color',
      room: 'Living Room',
      isOnline: true,
      powerConsumption: 60,
      energyEfficiency: 85,
      platform: 'philips_hue',
      platformData: { brightness: 80, color: { hue: 120, saturation: 75 } }
    },
    {
      userId: demoUser.id,
      deviceId: 'nest-main-thermostat',
      name: 'Smart Thermostat',
      type: 'THERMOSTAT',
      brand: 'Nest',
      model: 'Learning Thermostat',
      room: 'Hallway',
      isOnline: true,
      powerConsumption: 25,
      energyEfficiency: 92,
      platform: 'nest',
      platformData: { temperature: 22, targetTemperature: 21, mode: 'heat' }
    },
    {
      userId: demoUser.id,
      deviceId: 'kasa-bedroom-plug',
      name: 'Bedroom Smart Plug',
      type: 'PLUG',
      brand: 'TP-Link',
      model: 'Kasa Smart Plug',
      room: 'Bedroom',
      isOnline: true,
      powerConsumption: 120,
      energyEfficiency: 78,
      platform: 'kasa',
      platformData: { isOn: true, scheduledTasks: [] }
    },
    {
      userId: demoUser.id,
      deviceId: 'smart-fan-kitchen',
      name: 'Kitchen Ceiling Fan',
      type: 'FAN',
      brand: 'Hunter',
      model: 'Smart Fan Pro',
      room: 'Kitchen',
      isOnline: true,
      powerConsumption: 75,
      energyEfficiency: 88,
      platform: 'generic',
      platformData: { speed: 2, oscillating: false }
    }
  ]

  const createdDevices = []
  for (const device of devices) {
    const created = await prisma.smartDevice.create({ data: device })
    createdDevices.push(created)
  }

  // Create Energy Readings
  console.log('📊 Creating energy readings...')
  const now = new Date()
  for (const device of createdDevices) {
    for (let i = 0; i < 24; i++) { // Last 24 hours of data
      const timestamp = new Date(now.getTime() - i * 60 * 60 * 1000) // Every hour
      const baseConsumption = device.powerConsumption
      const variation = (Math.random() - 0.5) * 0.2 // ±10% variation
      const powerConsumption = baseConsumption * (1 + variation)
      
      await prisma.energyReading.create({
        data: {
          userId: demoUser.id,
          deviceId: device.id,
          timestamp,
          powerConsumption,
          voltage: 220 + (Math.random() - 0.5) * 20,
          current: powerConsumption / 220,
          frequency: 50 + (Math.random() - 0.5) * 2,
          powerFactor: 0.85 + Math.random() * 0.15,
          energyConsumed: powerConsumption / 1000, // Convert to kWh
          cost: (powerConsumption / 1000) * 0.15 // $0.15 per kWh
        }
      })
    }
  }

  // Create Quests
  console.log('🎯 Creating quests...')
  const quests = [
    {
      userId: demoUser.id,
      title: 'Morning Efficiency Master',
      description: 'Reduce energy consumption by 20% during morning hours (6-12 PM)',
      type: 'energy_optimization',
      difficulty: 'easy',
      category: 'daily',
      status: 'completed',
      progressPercentage: 100,
      xpReward: 25,
      pointsReward: 100,
      currencyReward: 10,
      completedAt: new Date(now.getTime() - 2 * 60 * 60 * 1000), // 2 hours ago
      expiresAt: new Date(now.getTime() + 22 * 60 * 60 * 1000) // 22 hours from now
    },
    {
      userId: demoUser.id,
      title: 'Smart Thermostat Challenge',
      description: 'Optimize heating/cooling for maximum efficiency while maintaining comfort',
      type: 'device_control',
      difficulty: 'medium',
      category: 'automation',
      status: 'active',
      progressPercentage: 65,
      xpReward: 50,
      pointsReward: 200,
      currencyReward: 25,
      expiresAt: new Date(now.getTime() + 6 * 60 * 60 * 1000) // 6 hours from now
    },
    {
      userId: demoUser.id,
      title: 'Weather Adaptive Hero',
      description: 'Adjust energy usage based on today\'s weather conditions in Visakhapatnam',
      type: 'environmental',
      difficulty: 'hard',
      category: 'adaptive',
      status: 'active',
      progressPercentage: 85,
      xpReward: 75,
      pointsReward: 350,
      currencyReward: 40,
      expiresAt: new Date(now.getTime() + 2 * 60 * 60 * 1000) // 2 hours from now
    }
  ]

  const createdQuests = []
  for (const quest of quests) {
    const created = await prisma.quest.create({ data: quest })
    createdQuests.push(created)
  }

  // Create Quest Objectives
  console.log('🎲 Creating quest objectives...')
  const objectives = [
    // Morning Efficiency Master objectives
    {
      questId: createdQuests[0].id,
      description: 'Reduce thermostat temperature by 2°C during morning',
      type: 'action',
      target: 1,
      current: 1,
      unit: 'action',
      completed: true,
      completedAt: new Date(now.getTime() - 2 * 60 * 60 * 1000)
    },
    {
      questId: createdQuests[0].id,
      description: 'Turn off unused lights in living areas',
      type: 'action',
      target: 3,
      current: 3,
      unit: 'devices',
      completed: true,
      completedAt: new Date(now.getTime() - 2 * 60 * 60 * 1000)
    },
    // Smart Thermostat Challenge objectives
    {
      questId: createdQuests[1].id,
      description: 'Maintain temperature within 1°C of target',
      type: 'threshold',
      target: 90,
      current: 65,
      unit: 'percentage',
      completed: false
    },
    {
      questId: createdQuests[1].id,
      description: 'Reduce HVAC energy consumption by 15%',
      type: 'measurement',
      target: 15,
      current: 12,
      unit: 'percentage',
      completed: false
    },
    // Weather Adaptive Hero objectives
    {
      questId: createdQuests[2].id,
      description: 'Use natural cooling during sunny weather',
      type: 'action',
      target: 1,
      current: 1,
      unit: 'action',
      completed: true,
      completedAt: new Date(now.getTime() - 1 * 60 * 60 * 1000)
    },
    {
      questId: createdQuests[2].id,
      description: 'Optimize device scheduling based on weather forecast',
      type: 'action',
      target: 2,
      current: 1,
      unit: 'schedules',
      completed: false
    }
  ]

  for (const objective of objectives) {
    await prisma.questObjective.create({ data: objective })
  }

  // Create User Achievements
  console.log('🏅 Creating user achievements...')
  const userAchievements = [
    {
      userId: demoUser.id,
      achievementId: achievements[0].id, // Welcome Eco-Warrior
      progress: 100,
      completed: true,
      unlockedAt: new Date(now.getTime() - 24 * 60 * 60 * 1000) // 1 day ago
    },
    {
      userId: demoUser.id,
      achievementId: achievements[1].id, // Energy Saver
      progress: 100,
      completed: true,
      unlockedAt: new Date(now.getTime() - 12 * 60 * 60 * 1000) // 12 hours ago
    },
    {
      userId: demoUser.id,
      achievementId: achievements[2].id, // Smart Controller
      progress: 80,
      completed: false
    },
    {
      userId: demoUser.id,
      achievementId: achievements[3].id, // Eco Warrior
      progress: 30,
      completed: false
    }
  ]

  for (const userAchievement of userAchievements) {
    await prisma.userAchievement.create({ data: userAchievement })
  }

  // Create Device Actions
  console.log('🔧 Creating device actions...')
  const deviceActions = [
    {
      userId: demoUser.id,
      deviceId: createdDevices[0].id, // Smart Light
      actionType: 'set_brightness',
      actionData: { brightness: 60 },
      energyImpact: -15.5,
      costImpact: -0.002,
      triggeredBy: 'user',
      questId: createdQuests[0].id,
      executedAt: new Date(now.getTime() - 2 * 60 * 60 * 1000)
    },
    {
      userId: demoUser.id,
      deviceId: createdDevices[1].id, // Thermostat
      actionType: 'set_temperature',
      actionData: { temperature: 20 },
      energyImpact: -25.0,
      costImpact: -0.004,
      triggeredBy: 'user',
      questId: createdQuests[1].id,
      executedAt: new Date(now.getTime() - 1 * 60 * 60 * 1000)
    },
    {
      userId: demoUser.id,
      deviceId: createdDevices[2].id, // Smart Plug
      actionType: 'power_off',
      actionData: {},
      energyImpact: -120.0,
      costImpact: -0.018,
      triggeredBy: 'automation',
      executedAt: new Date(now.getTime() - 30 * 60 * 1000) // 30 minutes ago
    }
  ]

  for (const action of deviceActions) {
    await prisma.deviceAction.create({ data: action })
  }

  // Create Environmental Data
  console.log('🌤️ Creating environmental data...')
  await prisma.environmentalData.create({
    data: {
      userId: demoUser.id,
      location: 'Visakhapatnam, India',
      timestamp: now,
      temperature: 28.5,
      humidity: 65,
      airQualityIndex: 85,
      pm25: 45.2,
      co2Level: 410,
      weatherCondition: 'sunny',
      windSpeed: 12.5
    }
  })

  // Create User Settings
  console.log('⚙️ Creating user settings...')
  await prisma.userSettings.create({
    data: {
      userId: demoUser.id,
      settingsData: {
        notifications: {
          questReminders: true,
          achievementAlerts: true,
          energyAlerts: true,
          deviceOffline: true
        },
        preferences: {
          theme: 'light',
          language: 'en',
          currency: 'USD',
          temperatureUnit: 'celsius',
          energyUnit: 'kWh'
        },
        privacy: {
          shareStats: false,
          publicProfile: false,
          dataCollection: true
        },
        automation: {
          smartScheduling: true,
          weatherAdaptation: true,
          efficiencyOptimization: true
        }
      }
    }
  })

  // Create Game Statistics
  console.log('📈 Creating game statistics...')
  for (let i = 0; i < 7; i++) { // Last 7 days
    const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000)
    await prisma.gameStatistics.create({
      data: {
        userId: demoUser.id,
        date,
        totalEnergySaved: 15.5 + Math.random() * 10,
        totalCo2Reduced: 8.2 + Math.random() * 5,
        totalCostSaved: 2.33 + Math.random() * 1.5,
        questsCompleted: Math.floor(Math.random() * 3) + 1,
        achievementsUnlocked: i === 0 ? 1 : 0, // One achievement today
        deviceActions: Math.floor(Math.random() * 8) + 2,
        timeSpentMinutes: Math.floor(Math.random() * 45) + 15
      }
    })
  }

  console.log('✅ Database seeding completed successfully!')
  console.log('')
  console.log('🎮 Demo Account Created:')
  console.log('  Email: demo@ecoquest.com')
  console.log('  Password: demo123')
  console.log('  Username: EcoWarrior2024')
  console.log('')
  console.log('📊 Database contains:')
  console.log(`  - ${achievements.length} achievements`)
  console.log(`  - ${devices.length} smart devices`)
  console.log(`  - ${quests.length} quests with objectives`)
  console.log('  - 24 hours of energy readings per device')
  console.log('  - 7 days of game statistics')
  console.log('  - Environmental data from Visakhapatnam')
  console.log('')
  console.log('🚀 Your EcoQuest RPG database is ready for the hackathon demo!')
}

main()
  .catch((e) => {
    console.error('❌ Error during database seeding:')
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
