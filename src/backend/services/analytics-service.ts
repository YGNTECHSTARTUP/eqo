// Data Analytics Pipeline Service
// Energy usage analysis, user behavior insights, and performance metrics

import { prisma } from '@/lib/database'
import { subDays, subWeeks, subMonths, startOfDay, endOfDay, format } from 'date-fns'

// Types for analytics data
export interface EnergyAnalytics {
  totalConsumption: number
  averageDaily: number
  peakUsage: number
  efficiency: number
  costSavings: number
  co2Reduction: number
  trendData: Array<{
    date: string
    consumption: number
    cost: number
    efficiency: number
  }>
}

export interface UserBehaviorAnalytics {
  engagementMetrics: {
    dailyActiveTime: number
    questsPerWeek: number
    deviceInteractions: number
    streakDays: number
  }
  gameProgression: {
    level: number
    xpGrowthRate: number
    achievementRate: number
    completionRate: number
  }
  preferences: {
    mostUsedDevices: Array<{ type: string; usage: number }>
    preferredQuestTypes: Array<{ type: string; completion: number }>
    peakActivityHours: Array<{ hour: number; actions: number }>
  }
}

export interface PerformanceMetrics {
  systemHealth: {
    responseTime: number
    uptime: number
    errorRate: number
  }
  userMetrics: {
    totalUsers: number
    activeUsers: number
    newUsers: number
    retentionRate: number
  }
  gameMetrics: {
    totalQuests: number
    completionRate: number
    averageLevel: number
    totalEnergySaved: number
  }
}

export interface PredictiveInsights {
  energyForecast: Array<{
    date: string
    predictedConsumption: number
    confidence: number
  }>
  userRetention: {
    probability: number
    riskFactors: string[]
    recommendations: string[]
  }
  optimizationOpportunities: Array<{
    area: string
    potential: number
    description: string
  }>
}

// Data Analytics Service
export class AnalyticsService {
  
  // Get comprehensive energy analytics for user
  static async getEnergyAnalytics(userId: string, days: number = 30): Promise<EnergyAnalytics | null> {
    try {
      const startDate = subDays(new Date(), days)
      
      // Get energy readings
      const readings = await prisma.energyReading.findMany({
        where: {
          userId,
          timestamp: { gte: startDate }
        },
        orderBy: { timestamp: 'asc' }
      })

      if (readings.length === 0) {
        return null
      }

      // Calculate aggregated metrics
      const totalConsumption = readings.reduce((sum, r) => sum + (r.energyConsumed || 0), 0)
      const averageDaily = totalConsumption / days
      const peakUsage = Math.max(...readings.map(r => r.powerConsumption))
      const totalCost = readings.reduce((sum, r) => sum + (r.cost || 0), 0)

      // Calculate efficiency (simplified)
      const devices = await prisma.smartDevice.findMany({ where: { userId } })
      const avgEfficiency = devices.length > 0 
        ? devices.reduce((sum, d) => sum + d.energyEfficiency, 0) / devices.length 
        : 80

      // Generate trend data (daily aggregations)
      const trendData = await this.generateEnergyTrendData(userId, days)

      // Calculate cost savings and CO2 reduction
      const baselineCost = totalConsumption * 0.20 // Higher rate without optimization
      const costSavings = baselineCost - totalCost
      const co2Reduction = totalConsumption * 0.4 // kg CO2 per kWh

      return {
        totalConsumption,
        averageDaily,
        peakUsage,
        efficiency: avgEfficiency,
        costSavings,
        co2Reduction,
        trendData
      }

    } catch (error) {
      console.error('Failed to get energy analytics:', error)
      return null
    }
  }

  // Generate daily energy trend data
  private static async generateEnergyTrendData(userId: string, days: number) {
    const trendData = []
    
    for (let i = days - 1; i >= 0; i--) {
      const date = subDays(new Date(), i)
      const dayStart = startOfDay(date)
      const dayEnd = endOfDay(date)

      const dayReadings = await prisma.energyReading.aggregate({
        where: {
          userId,
          timestamp: { gte: dayStart, lte: dayEnd }
        },
        _sum: { energyConsumed: true, cost: true },
        _avg: { powerConsumption: true }
      })

      const devices = await prisma.smartDevice.findMany({
        where: { 
          userId,
          updatedAt: { gte: dayStart, lte: dayEnd }
        }
      })

      const avgEfficiency = devices.length > 0
        ? devices.reduce((sum, d) => sum + d.energyEfficiency, 0) / devices.length
        : 80

      trendData.push({
        date: format(date, 'yyyy-MM-dd'),
        consumption: dayReadings._sum.energyConsumed || 0,
        cost: dayReadings._sum.cost || 0,
        efficiency: avgEfficiency
      })
    }

    return trendData
  }

  // Get user behavior analytics
  static async getUserBehaviorAnalytics(userId: string, days: number = 30): Promise<UserBehaviorAnalytics | null> {
    try {
      const startDate = subDays(new Date(), days)

      // Get engagement metrics
      const engagementMetrics = await this.calculateEngagementMetrics(userId, startDate)
      
      // Get game progression
      const gameProgression = await this.calculateGameProgression(userId, startDate)
      
      // Get user preferences
      const preferences = await this.calculateUserPreferences(userId, startDate)

      return {
        engagementMetrics,
        gameProgression,
        preferences
      }

    } catch (error) {
      console.error('Failed to get user behavior analytics:', error)
      return null
    }
  }

  // Calculate engagement metrics
  private static async calculateEngagementMetrics(userId: string, startDate: Date) {
    const [deviceActions, completedQuests, gameProfile] = await Promise.all([
      prisma.deviceAction.count({
        where: {
          userId,
          executedAt: { gte: startDate }
        }
      }),
      prisma.quest.count({
        where: {
          userId,
          status: 'completed',
          completedAt: { gte: startDate }
        }
      }),
      prisma.gameProfile.findUnique({ where: { userId } })
    ])

    const daysSinceStart = Math.ceil((new Date().getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))

    return {
      dailyActiveTime: 30, // Simplified - would calculate from actual session data
      questsPerWeek: (completedQuests / daysSinceStart) * 7,
      deviceInteractions: deviceActions,
      streakDays: gameProfile?.currentStreak || 0
    }
  }

  // Calculate game progression metrics
  private static async calculateGameProgression(userId: string, startDate: Date) {
    const [gameProfile, questStats, achievements] = await Promise.all([
      prisma.gameProfile.findUnique({ where: { userId } }),
      prisma.quest.aggregate({
        where: { userId },
        _count: { _all: true },
        _sum: { xpReward: true }
      }),
      prisma.userAchievement.count({
        where: { 
          userId,
          completed: true,
          unlockedAt: { gte: startDate }
        }
      })
    ])

    const totalAchievements = await prisma.achievement.count()
    const totalQuests = questStats._count._all
    const completedQuests = await prisma.quest.count({
      where: { userId, status: 'completed' }
    })

    const daysSinceStart = Math.ceil((new Date().getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))

    return {
      level: gameProfile?.level || 1,
      xpGrowthRate: (questStats._sum.xpReward || 0) / daysSinceStart,
      achievementRate: (achievements / totalAchievements) * 100,
      completionRate: totalQuests > 0 ? (completedQuests / totalQuests) * 100 : 0
    }
  }

  // Calculate user preferences
  private static async calculateUserPreferences(userId: string, startDate: Date) {
    // Most used device types
    const deviceUsage = await prisma.deviceAction.groupBy({
      by: ['deviceId'],
      where: {
        userId,
        executedAt: { gte: startDate }
      },
      _count: { deviceId: true }
    })

    const deviceDetails = await prisma.smartDevice.findMany({
      where: {
        id: { in: deviceUsage.map(du => du.deviceId) }
      }
    })

    const mostUsedDevices = deviceUsage
      .map(du => ({
        type: deviceDetails.find(d => d.id === du.deviceId)?.type || 'unknown',
        usage: du._count.deviceId
      }))
      .reduce((acc: Array<{ type: string; usage: number }>, curr) => {
        const existing = acc.find(a => a.type === curr.type)
        if (existing) {
          existing.usage += curr.usage
        } else {
          acc.push(curr)
        }
        return acc
      }, [])
      .sort((a, b) => b.usage - a.usage)
      .slice(0, 5)

    // Preferred quest types
    const questTypes = await prisma.quest.groupBy({
      by: ['type'],
      where: {
        userId,
        status: 'completed',
        completedAt: { gte: startDate }
      },
      _count: { type: true }
    })

    const preferredQuestTypes = questTypes
      .map(qt => ({
        type: qt.type,
        completion: qt._count.type
      }))
      .sort((a, b) => b.completion - a.completion)
      .slice(0, 5)

    // Peak activity hours (simplified - would use actual session data)
    const peakActivityHours = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      actions: Math.floor(Math.random() * 10) // Placeholder data
    })).sort((a, b) => b.actions - a.actions).slice(0, 6)

    return {
      mostUsedDevices,
      preferredQuestTypes,
      peakActivityHours
    }
  }

  // Get system performance metrics
  static async getPerformanceMetrics(): Promise<PerformanceMetrics> {
    try {
      const now = new Date()
      const last30Days = subDays(now, 30)
      const last7Days = subDays(now, 7)

      // User metrics
      const [totalUsers, activeUsers, newUsers] = await Promise.all([
        prisma.user.count(),
        prisma.user.count({
          where: {
            lastLogin: { gte: last7Days }
          }
        }),
        prisma.user.count({
          where: {
            createdAt: { gte: last30Days }
          }
        })
      ])

      // Game metrics
      const [totalQuests, completedQuests, avgLevel, totalEnergy] = await Promise.all([
        prisma.quest.count(),
        prisma.quest.count({ where: { status: 'completed' } }),
        prisma.gameProfile.aggregate({
          _avg: { level: true }
        }),
        prisma.energyReading.aggregate({
          _sum: { energyConsumed: true }
        })
      ])

      const completionRate = totalQuests > 0 ? (completedQuests / totalQuests) * 100 : 0

      // Retention rate (simplified calculation)
      const retentionRate = totalUsers > 0 ? (activeUsers / totalUsers) * 100 : 0

      return {
        systemHealth: {
          responseTime: 150, // Would be calculated from actual metrics
          uptime: 99.5,
          errorRate: 0.1
        },
        userMetrics: {
          totalUsers,
          activeUsers,
          newUsers,
          retentionRate
        },
        gameMetrics: {
          totalQuests,
          completionRate,
          averageLevel: avgLevel._avg.level || 1,
          totalEnergySaved: totalEnergy._sum.energyConsumed || 0
        }
      }

    } catch (error) {
      console.error('Failed to get performance metrics:', error)
      throw error
    }
  }

  // Generate predictive insights
  static async getPredictiveInsights(userId: string): Promise<PredictiveInsights | null> {
    try {
      // Energy forecast (simplified linear prediction)
      const energyForecast = await this.generateEnergyForecast(userId, 7)
      
      // User retention analysis
      const userRetention = await this.analyzeUserRetention(userId)
      
      // Optimization opportunities
      const optimizationOpportunities = await this.findOptimizationOpportunities(userId)

      return {
        energyForecast,
        userRetention,
        optimizationOpportunities
      }

    } catch (error) {
      console.error('Failed to generate predictive insights:', error)
      return null
    }
  }

  // Generate energy consumption forecast
  private static async generateEnergyForecast(userId: string, days: number) {
    const historicalData = await prisma.energyReading.findMany({
      where: {
        userId,
        timestamp: { gte: subDays(new Date(), 30) }
      },
      orderBy: { timestamp: 'desc' },
      take: 30
    })

    if (historicalData.length < 7) {
      return []
    }

    // Simple moving average prediction
    const avgConsumption = historicalData.reduce((sum, r) => sum + (r.energyConsumed || 0), 0) / historicalData.length
    const trend = this.calculateTrend(historicalData.map(r => r.energyConsumed || 0))

    const forecast = []
    for (let i = 1; i <= days; i++) {
      const futureDate = new Date()
      futureDate.setDate(futureDate.getDate() + i)
      
      const predictedConsumption = Math.max(0, avgConsumption + (trend * i))
      const confidence = Math.max(0.5, 1 - (i * 0.1)) // Decreasing confidence over time

      forecast.push({
        date: format(futureDate, 'yyyy-MM-dd'),
        predictedConsumption,
        confidence
      })
    }

    return forecast
  }

  // Calculate simple trend from data series
  private static calculateTrend(data: number[]): number {
    if (data.length < 2) return 0
    
    const firstHalf = data.slice(0, Math.floor(data.length / 2))
    const secondHalf = data.slice(Math.floor(data.length / 2))
    
    const firstAvg = firstHalf.reduce((sum, val) => sum + val, 0) / firstHalf.length
    const secondAvg = secondHalf.reduce((sum, val) => sum + val, 0) / secondHalf.length
    
    return (secondAvg - firstAvg) / (data.length / 2)
  }

  // Analyze user retention risk
  private static async analyzeUserRetention(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        gameProfile: true,
        quests: {
          where: { status: { in: ['active', 'completed'] } },
          orderBy: { createdAt: 'desc' }
        }
      }
    })

    if (!user) {
      return { probability: 0, riskFactors: [], recommendations: [] }
    }

    const riskFactors = []
    const recommendations = []
    let retentionScore = 1.0

    // Check last login
    const daysSinceLogin = user.lastLogin 
      ? Math.ceil((new Date().getTime() - user.lastLogin.getTime()) / (1000 * 60 * 60 * 24))
      : 999

    if (daysSinceLogin > 7) {
      riskFactors.push('Inactive for more than 7 days')
      recommendations.push('Send re-engagement notification')
      retentionScore *= 0.7
    }

    // Check quest activity
    const recentQuests = user.quests.filter(q => 
      q.createdAt > subDays(new Date(), 14)
    )

    if (recentQuests.length === 0) {
      riskFactors.push('No recent quest activity')
      recommendations.push('Generate personalized quests')
      retentionScore *= 0.8
    }

    // Check level progression
    const gameProfile = user.gameProfile
    if (gameProfile && gameProfile.level === 1 && gameProfile.xp < 100) {
      riskFactors.push('Low initial engagement')
      recommendations.push('Provide onboarding support')
      retentionScore *= 0.6
    }

    return {
      probability: retentionScore,
      riskFactors,
      recommendations
    }
  }

  // Find optimization opportunities
  private static async findOptimizationOpportunities(userId: string) {
    const opportunities = []

    // Check device efficiency
    const devices = await prisma.smartDevice.findMany({ where: { userId } })
    const lowEfficiencyDevices = devices.filter(d => d.energyEfficiency < 80)

    if (lowEfficiencyDevices.length > 0) {
      opportunities.push({
        area: 'Device Efficiency',
        potential: lowEfficiencyDevices.length * 5, // 5% per device
        description: `${lowEfficiencyDevices.length} devices have efficiency below 80%`
      })
    }

    // Check energy usage patterns
    const recentReadings = await prisma.energyReading.findMany({
      where: {
        userId,
        timestamp: { gte: subDays(new Date(), 7) }
      }
    })

    if (recentReadings.length > 0) {
      const avgConsumption = recentReadings.reduce((sum, r) => sum + (r.energyConsumed || 0), 0) / recentReadings.length
      
      if (avgConsumption > 10) { // High usage threshold
        opportunities.push({
          area: 'Energy Consumption',
          potential: 15,
          description: 'High energy consumption detected - potential for 15% reduction'
        })
      }
    }

    // Check quest engagement
    const activeQuests = await prisma.quest.count({
      where: { userId, status: 'active' }
    })

    if (activeQuests < 3) {
      opportunities.push({
        area: 'Quest Engagement',
        potential: 10,
        description: 'Low quest activity - completing more quests can improve efficiency by 10%'
      })
    }

    return opportunities
  }

  // Generate comprehensive analytics report
  static async generateAnalyticsReport(userId: string): Promise<any> {
    try {
      const [energyAnalytics, behaviorAnalytics, insights] = await Promise.all([
        this.getEnergyAnalytics(userId, 30),
        this.getUserBehaviorAnalytics(userId, 30),
        this.getPredictiveInsights(userId)
      ])

      return {
        userId,
        generatedAt: new Date(),
        energy: energyAnalytics,
        behavior: behaviorAnalytics,
        insights,
        summary: {
          totalEnergySaved: energyAnalytics?.totalConsumption || 0,
          averageEfficiency: energyAnalytics?.efficiency || 0,
          questsCompleted: behaviorAnalytics?.gameProgression.completionRate || 0,
          retentionRisk: insights?.userRetention.probability || 1.0
        }
      }

    } catch (error) {
      console.error('Failed to generate analytics report:', error)
      throw error
    }
  }

  // Get leaderboard analytics
  static async getLeaderboardAnalytics(limit: number = 10) {
    try {
      const topUsers = await prisma.gameProfile.findMany({
        take: limit,
        orderBy: { totalPoints: 'desc' },
        include: {
          user: {
            select: {
              username: true,
              firstName: true,
              lastName: true
            }
          }
        }
      })

      const leaderboard = topUsers.map((profile, index) => ({
        rank: index + 1,
        username: profile.user.username,
        displayName: `${profile.user.firstName || ''} ${profile.user.lastName || ''}`.trim() || profile.user.username,
        level: profile.level,
        totalPoints: profile.totalPoints,
        currentStreak: profile.currentStreak
      }))

      return leaderboard

    } catch (error) {
      console.error('Failed to get leaderboard analytics:', error)
      return []
    }
  }
}

export default AnalyticsService