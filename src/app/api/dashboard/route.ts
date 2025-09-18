// API route for dashboard data
// GET /api/dashboard - Get all dashboard data for authenticated user

import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/auth'
import { prisma } from '@/lib/database'

export const GET = withAuth(async (request: NextRequest, user) => {
  try {
    // Fetch user with complete profile data
    const userWithProfile = await prisma.user.findUnique({
      where: { id: user.id },
      include: {
        gameProfile: true,
        userSettings: true
      }
    })

    // Fetch user's active quests
    const quests = await prisma.quest.findMany({
      where: {
        userId: user.id,
        status: { in: ['active', 'completed'] }
      },
      include: {
        objectives: true
      },
      orderBy: { createdAt: 'desc' },
      take: 10
    })

    // Fetch user's smart devices
    const devices = await prisma.smartDevice.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' }
    })

    // Fetch recent energy readings (last 24 hours)
    const twentyFourHoursAgo = new Date()
    twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24)

    const energyReadings = await prisma.energyReading.findMany({
      where: {
        userId: user.id,
        createdAt: { gte: twentyFourHoursAgo }
      },
      include: {
        device: {
          select: {
            name: true,
            type: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 100
    })

    // Fetch user achievements
    const achievements = await prisma.userAchievement.findMany({
      where: { userId: user.id },
      include: {
        achievement: true
      },
      orderBy: { createdAt: 'desc' }
    })

    // Fetch recent device actions
    const deviceActions = await prisma.deviceAction.findMany({
      where: { userId: user.id },
      include: {
        device: {
          select: {
            name: true,
            type: true
          }
        }
      },
      orderBy: { executedAt: 'desc' },
      take: 10
    })

    // Fetch recent environmental data
    const environmentalData = await prisma.environmentalData.findFirst({
      where: { userId: user.id },
      orderBy: { timestamp: 'desc' }
    })

    // Calculate energy metrics
    const totalEnergyConsumed = energyReadings.reduce((sum, reading) => 
      sum + (reading.energyConsumed || 0), 0
    )
    
    const totalCost = energyReadings.reduce((sum, reading) => 
      sum + (reading.cost || 0), 0
    )

    const currentPowerConsumption = energyReadings.length > 0 
      ? energyReadings[0].powerConsumption
      : 0

    // Calculate efficiency (simplified - based on device efficiency averages)
    const averageEfficiency = devices.length > 0
      ? devices.reduce((sum, device) => sum + device.energyEfficiency, 0) / devices.length
      : 85

    // Calculate today's savings (simplified - compared to average)
    const todaySavings = totalCost > 0 ? totalCost * 0.15 : 12.4

    // Get active quests count
    const activeQuests = quests.filter(quest => quest.status === 'active')
    const completedQuests = quests.filter(quest => quest.status === 'completed')

    // Get completed achievements count
    const completedAchievements = achievements.filter(achievement => achievement.completed)

    // Build dashboard response
    const dashboardData = {
      user: {
        id: userWithProfile?.id,
        email: userWithProfile?.email,
        username: userWithProfile?.username,
        firstName: userWithProfile?.firstName,
        lastName: userWithProfile?.lastName,
        avatar: {
          icon: '⚡', // Default icon, could be customizable
          name: userWithProfile?.gameProfile?.title || 'Energy Guardian'
        },
        profile: {
          level: userWithProfile?.gameProfile?.level || 1,
          title: userWithProfile?.gameProfile?.title || 'Eco Beginner',
          currentXP: userWithProfile?.gameProfile?.xp || 0,
          totalXP: userWithProfile?.gameProfile?.xp || 0,
          xpToNextLevel: Math.max(0, (userWithProfile?.gameProfile?.level || 1) * 100 - (userWithProfile?.gameProfile?.xp || 0))
        },
        stats: {
          totalPoints: userWithProfile?.gameProfile?.totalPoints || 0,
          energySaved: totalEnergyConsumed,
          co2Reduced: totalEnergyConsumed * 0.5, // Simplified calculation
          moneySaved: totalCost,
          questsCompleted: completedQuests.length,
          streakDays: userWithProfile?.gameProfile?.currentStreak || 0
        }
      },
      quests: quests.map(quest => ({
        id: quest.id,
        title: quest.title,
        description: quest.description,
        type: quest.type,
        difficulty: quest.difficulty,
        category: quest.category,
        status: quest.status,
        progress: {
          percentage: quest.progressPercentage,
          completed: quest.status === 'completed',
          lastUpdate: quest.updatedAt
        },
        rewards: {
          xp: quest.xpReward,
          points: quest.pointsReward,
          currency: quest.currencyReward
        },
        expiresAt: quest.expiresAt,
        objectives: quest.objectives.map(obj => ({
          id: obj.id,
          description: obj.description,
          type: obj.type,
          target: obj.target,
          current: obj.current,
          unit: obj.unit,
          completed: obj.completed
        }))
      })),
      devices: devices.map(device => ({
        id: device.id,
        name: device.name,
        type: device.type,
        brand: device.brand,
        model: device.model,
        room: device.room,
        isOnline: device.isOnline,
        powerConsumption: device.powerConsumption,
        energyEfficiency: device.energyEfficiency,
        platform: device.platform,
        platformData: device.platformData,
        lastUpdate: device.updatedAt
      })),
      energyData: {
        current: energyReadings.length > 0 ? {
          powerConsumption: currentPowerConsumption,
          voltage: energyReadings[0].voltage || 220,
          current: energyReadings[0].current || 0,
          frequency: energyReadings[0].frequency || 50,
          powerFactor: energyReadings[0].powerFactor || 0.9,
          timestamp: energyReadings[0].timestamp,
          cost: energyReadings[0].cost || 0
        } : null,
        trends: energyReadings.slice(0, 24).map(reading => ({
          timestamp: reading.timestamp,
          powerConsumption: reading.powerConsumption,
          energyConsumed: reading.energyConsumed || 0,
          cost: reading.cost || 0,
          deviceName: reading.device?.name || 'Unknown'
        })),
        lastUpdate: energyReadings.length > 0 ? energyReadings[0].createdAt : null,
        metrics: {
          totalEnergyConsumed,
          totalCost,
          averageEfficiency,
          todaySavings
        }
      },
      achievements: achievements.map(achievement => ({
        id: achievement.id,
        achievement: {
          id: achievement.achievement.id,
          name: achievement.achievement.name,
          description: achievement.achievement.description,
          category: achievement.achievement.category,
          rarity: achievement.achievement.rarity,
          icon: achievement.achievement.icon,
          badgeIcon: achievement.achievement.badgeIcon,
          badgeColor: achievement.achievement.badgeColor
        },
        progress: achievement.progress,
        completed: achievement.completed,
        unlockedAt: achievement.unlockedAt
      })),
      environmentalData: environmentalData ? {
        location: environmentalData.location,
        temperature: environmentalData.temperature,
        humidity: environmentalData.humidity,
        airQualityIndex: environmentalData.airQualityIndex,
        weatherCondition: environmentalData.weatherCondition,
        windSpeed: environmentalData.windSpeed,
        timestamp: environmentalData.timestamp
      } : null,
      liveMetrics: {
        currentPower: currentPowerConsumption,
        efficiency: averageEfficiency,
        todaysSavings: todaySavings,
        streak: userWithProfile?.gameProfile?.currentStreak || 0,
        weatherTemp: environmentalData?.temperature || 28,
        weatherCondition: environmentalData?.weatherCondition || 'sunny',
        airQuality: environmentalData?.airQualityIndex && environmentalData.airQualityIndex < 100 ? 'good' : 'moderate'
      },
      summary: {
        activeQuests: activeQuests.length,
        completedQuests: completedQuests.length,
        totalDevices: devices.length,
        onlineDevices: devices.filter(d => d.isOnline).length,
        completedAchievements: completedAchievements.length,
        totalAchievements: achievements.length
      }
    }

    return NextResponse.json({
      success: true,
      data: dashboardData
    })
    
  } catch (error) {
    console.error('Dashboard endpoint error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch dashboard data' },
      { status: 500 }
    )
  }
})