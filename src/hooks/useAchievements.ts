// React Hook for Achievement System Integration
// Manages achievement state, progress tracking, and updates

import { useState, useEffect, useCallback, useRef } from 'react'
import { Achievement, Badge, Quest, GameUser, SmartMeterReading } from '@/types/game'
import { achievementSystem } from '@/game/achievement-system'

export interface UseAchievementsOptions {
  userId: string
  enableRealTimeUpdates?: boolean
  pollingInterval?: number
}

export interface AchievementUpdate {
  type: 'quest_completed' | 'energy_saved' | 'device_used' | 'scene_activated' | 'streak_updated'
  data: any
}

export const useAchievements = ({
  userId,
  enableRealTimeUpdates = true,
  pollingInterval = 30000 // 30 seconds
}: UseAchievementsOptions) => {
  const [achievements, setAchievements] = useState<Achievement[]>([])
  const [badges, setBadges] = useState<Badge[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [recentUnlocks, setRecentUnlocks] = useState<Achievement[]>([])
  
  const pollingIntervalRef = useRef<NodeJS.Timeout>()
  const isInitialized = useRef(false)

  // Initialize achievement tracking for user
  const initializeUser = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)

      // Initialize user in achievement system
      achievementSystem.initializeUser(userId)
      
      // Load initial data
      const userAchievements = achievementSystem.getUserAchievements(userId)
      const userBadges = achievementSystem.getUserBadges(userId)
      
      setAchievements(userAchievements)
      setBadges(userBadges)
      isInitialized.current = true
      
      console.log(`🎯 Loaded ${userAchievements.length} achievements and ${userBadges.length} badges for user ${userId}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to initialize achievements')
      console.error('Achievement initialization error:', err)
    } finally {
      setIsLoading(false)
    }
  }, [userId])

  // Refresh achievement data
  const refreshAchievements = useCallback(() => {
    if (!isInitialized.current) return

    try {
      const userAchievements = achievementSystem.getUserAchievements(userId)
      const userBadges = achievementSystem.getUserBadges(userId)
      
      // Check for new unlocks
      const previousCompleted = achievements.filter(a => a.status === 'completed').map(a => a.id)
      const newCompleted = userAchievements.filter(a => a.status === 'completed').map(a => a.id)
      const newUnlocks = userAchievements.filter(a => 
        a.status === 'completed' && !previousCompleted.includes(a.id)
      )

      if (newUnlocks.length > 0) {
        setRecentUnlocks(prev => [...prev, ...newUnlocks])
        console.log(`🎉 ${newUnlocks.length} new achievements unlocked!`)
      }
      
      setAchievements(userAchievements)
      setBadges(userBadges)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to refresh achievements')
      console.error('Achievement refresh error:', err)
    }
  }, [userId, achievements])

  // Track quest completion
  const onQuestCompleted = useCallback((quest: Quest) => {
    if (!isInitialized.current) return

    try {
      achievementSystem.onQuestCompleted(userId, quest)
      
      // Refresh achievements after a short delay to allow processing
      setTimeout(refreshAchievements, 100)
      
      console.log(`📋 Quest completed: ${quest.title}`)
    } catch (err) {
      console.error('Error tracking quest completion:', err)
    }
  }, [userId, refreshAchievements])

  // Track energy savings
  const onEnergyDataUpdate = useCallback((energySaved: number, co2Reduced: number) => {
    if (!isInitialized.current) return

    try {
      achievementSystem.onEnergyDataUpdate(userId, energySaved, co2Reduced)
      
      // Refresh achievements after processing
      setTimeout(refreshAchievements, 100)
      
      console.log(`⚡ Energy update: ${energySaved}kWh saved, ${co2Reduced}kg CO2 reduced`)
    } catch (err) {
      console.error('Error tracking energy data:', err)
    }
  }, [userId, refreshAchievements])

  // Track device usage
  const onDeviceUsed = useCallback(() => {
    if (!isInitialized.current) return

    try {
      achievementSystem.onDeviceUsed(userId)
      
      // Refresh achievements after processing
      setTimeout(refreshAchievements, 100)
    } catch (err) {
      console.error('Error tracking device usage:', err)
    }
  }, [userId, refreshAchievements])

  // Track scene activation
  const onSceneActivated = useCallback(() => {
    if (!isInitialized.current) return

    try {
      achievementSystem.onSceneActivated(userId)
      
      // Refresh achievements after processing
      setTimeout(refreshAchievements, 100)
    } catch (err) {
      console.error('Error tracking scene activation:', err)
    }
  }, [userId, refreshAchievements])

  // Track streak updates
  const onStreakUpdated = useCallback((streakDays: number) => {
    if (!isInitialized.current) return

    try {
      achievementSystem.onStreakUpdated(userId, streakDays)
      
      // Refresh achievements after processing
      setTimeout(refreshAchievements, 100)
      
      console.log(`🔥 Streak updated: ${streakDays} days`)
    } catch (err) {
      console.error('Error tracking streak update:', err)
    }
  }, [userId, refreshAchievements])

  // Batch update multiple achievements
  const batchUpdate = useCallback((updates: AchievementUpdate[]) => {
    if (!isInitialized.current) return

    try {
      updates.forEach(update => {
        switch (update.type) {
          case 'quest_completed':
            achievementSystem.onQuestCompleted(userId, update.data)
            break
          case 'energy_saved':
            achievementSystem.onEnergyDataUpdate(userId, update.data.energySaved, update.data.co2Reduced)
            break
          case 'device_used':
            achievementSystem.onDeviceUsed(userId)
            break
          case 'scene_activated':
            achievementSystem.onSceneActivated(userId)
            break
          case 'streak_updated':
            achievementSystem.onStreakUpdated(userId, update.data.streakDays)
            break
        }
      })
      
      // Single refresh after all updates
      setTimeout(refreshAchievements, 100)
      
      console.log(`📊 Batch updated ${updates.length} achievement events`)
    } catch (err) {
      console.error('Error in batch achievement update:', err)
    }
  }, [userId, refreshAchievements])

  // Clear recent unlocks (call after showing notifications)
  const clearRecentUnlocks = useCallback(() => {
    setRecentUnlocks([])
  }, [])

  // Get achievement statistics
  const getStats = useCallback(() => {
    const completed = achievements.filter(a => a.status === 'completed').length
    const total = achievements.length
    const totalXP = achievements
      .filter(a => a.status === 'completed')
      .reduce((sum, a) => sum + a.rewards.xp, 0)
    const totalPoints = achievements
      .filter(a => a.status === 'completed')
      .reduce((sum, a) => sum + a.rewards.points, 0)
    
    const completionRate = total > 0 ? (completed / total) * 100 : 0
    
    const rarityBreakdown = achievements
      .filter(a => a.status === 'completed')
      .reduce((acc, a) => {
        acc[a.rarity] = (acc[a.rarity] || 0) + 1
        return acc
      }, {} as Record<string, number>)

    return {
      completed,
      total,
      completionRate,
      totalXP,
      totalPoints,
      badgesEarned: badges.length,
      rarityBreakdown
    }
  }, [achievements, badges])

  // Find achievements close to completion
  const getNearCompletion = useCallback((threshold = 80) => {
    return achievements.filter(a => 
      a.status === 'in_progress' && 
      a.progress.percentage >= threshold
    ).sort((a, b) => b.progress.percentage - a.progress.percentage)
  }, [achievements])

  // Get achievements by category
  const getByCategory = useCallback((category: Achievement['category']) => {
    return achievements.filter(a => a.category === category)
  }, [achievements])

  // Get achievements by rarity
  const getByRarity = useCallback((rarity: Achievement['rarity']) => {
    return achievements.filter(a => a.rarity === rarity)
  }, [achievements])

  // Initialize on mount
  useEffect(() => {
    initializeUser()
  }, [initializeUser])

  // Set up polling for real-time updates
  useEffect(() => {
    if (!enableRealTimeUpdates || !isInitialized.current) return

    pollingIntervalRef.current = setInterval(() => {
      refreshAchievements()
    }, pollingInterval)

    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current)
      }
    }
  }, [enableRealTimeUpdates, pollingInterval, refreshAchievements])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current)
      }
    }
  }, [])

  return {
    // Data
    achievements,
    badges,
    recentUnlocks,
    
    // State
    isLoading,
    error,
    
    // Actions
    onQuestCompleted,
    onEnergyDataUpdate,
    onDeviceUsed,
    onSceneActivated,
    onStreakUpdated,
    batchUpdate,
    refreshAchievements,
    clearRecentUnlocks,
    
    // Utilities
    getStats,
    getNearCompletion,
    getByCategory,
    getByRarity
  }
}

export default useAchievements