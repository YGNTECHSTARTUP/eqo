// User Achievements API Routes
// GET /api/achievements - List user's achievement progress

import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/auth'
import { prisma } from '@/lib/database'

// GET /api/achievements - Get user's achievement progress
export const GET = withAuth(async (request: NextRequest, user) => {
  try {
    const { searchParams } = new URL(request.url)
    
    const page = parseInt(searchParams.get('page') || '1')
    const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 100)
    const category = searchParams.get('category')
    const completed = searchParams.get('completed')
    
    // Build where clause
  const where: Record<string, unknown> = {
      userId: user.id
    }
    
    if (completed !== null && completed !== undefined) {
      where.completed = completed === 'true'
    }
    
    // Get user achievements with achievement details
    const [userAchievements, total] = await Promise.all([
      prisma.userAchievement.findMany({
        where,
        include: {
          achievement: true
        },
        orderBy: [
          { completed: 'desc' },
          { progress: 'desc' },
          { createdAt: 'desc' }
        ],
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.userAchievement.count({ where })
    ])
    
    // Filter by category if specified
    let filteredAchievements = userAchievements
    if (category) {
      filteredAchievements = userAchievements.filter(ua => 
        ua.achievement.category === category
      )
    }
    
    // Calculate stats
    const completedCount = userAchievements.filter(ua => ua.completed).length
    const totalXpEarned = userAchievements
      .filter(ua => ua.completed)
      .reduce((sum, ua) => sum + ua.achievement.xpReward, 0)
    const totalPointsEarned = userAchievements
      .filter(ua => ua.completed)
      .reduce((sum, ua) => sum + ua.achievement.pointsReward, 0)
    
    // Group by category
    const categories = userAchievements.reduce((acc, ua) => {
      const cat = ua.achievement.category || 'general'
      if (!acc[cat]) {
        acc[cat] = { total: 0, completed: 0 }
      }
      acc[cat].total++
      if (ua.completed) {
        acc[cat].completed++
      }
      return acc
    }, {} as Record<string, { total: number; completed: number }>)
    
    // Group by rarity
    const rarities = userAchievements.reduce((acc, ua) => {
      const rarity = ua.achievement.rarity
      if (!acc[rarity]) {
        acc[rarity] = { total: 0, completed: 0 }
      }
      acc[rarity].total++
      if (ua.completed) {
        acc[rarity].completed++
      }
      return acc
    }, {} as Record<string, { total: number; completed: number }>)
    
    const response = {
      achievements: filteredAchievements.map(ua => ({
        id: ua.id,
        achievement: {
          id: ua.achievement.id,
          name: ua.achievement.name,
          description: ua.achievement.description,
          category: ua.achievement.category,
          rarity: ua.achievement.rarity,
          icon: ua.achievement.icon,
          badgeIcon: ua.achievement.badgeIcon,
          badgeColor: ua.achievement.badgeColor,
          xpReward: ua.achievement.xpReward,
          pointsReward: ua.achievement.pointsReward,
          currencyReward: ua.achievement.currencyReward
        },
        progress: ua.progress,
        completed: ua.completed,
        unlockedAt: ua.unlockedAt,
        createdAt: ua.createdAt
      })),
      total,
      page,
      limit,
      stats: {
        total: userAchievements.length,
        completed: completedCount,
        inProgress: userAchievements.length - completedCount,
        completionRate: userAchievements.length > 0 ? (completedCount / userAchievements.length * 100) : 0,
        totalXpEarned,
        totalPointsEarned,
        categories,
        rarities
      }
    }
    
    return NextResponse.json(response)
    
  } catch (error) {
    console.error('Get achievements error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch achievements' },
      { status: 500 }
    )
  }
})