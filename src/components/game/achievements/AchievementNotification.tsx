// Achievement Notification Component
// Animated toast notifications for achievement unlocks and milestones

import React, { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { 
  Trophy, Star, Zap, Target, X, CheckCircle,
  Sparkles, Award, Crown, Gift
} from 'lucide-react'
import { Achievement } from '@/types/game'
import { cn } from '@/lib/utils'

interface AchievementNotificationProps {
  achievement: Achievement
  onClose: () => void
  autoCloseDelay?: number
  className?: string
}

interface NotificationQueueItem {
  id: string
  achievement: Achievement
  timestamp: number
}

const rarityColors = {
  common: {
    bg: 'from-gray-500 to-gray-700',
    border: 'border-gray-400',
    text: 'text-gray-700',
    glow: 'shadow-gray-500/20'
  },
  rare: {
    bg: 'from-blue-500 to-blue-700',
    border: 'border-blue-400',
    text: 'text-blue-700',
    glow: 'shadow-blue-500/30'
  },
  epic: {
    bg: 'from-purple-500 to-purple-700',
    border: 'border-purple-400',
    text: 'text-purple-700',
    glow: 'shadow-purple-500/40'
  },
  legendary: {
    bg: 'from-yellow-400 to-yellow-600',
    border: 'border-yellow-400',
    text: 'text-yellow-700',
    glow: 'shadow-yellow-500/50'
  }
}

const AchievementNotification: React.FC<AchievementNotificationProps> = ({
  achievement,
  onClose,
  autoCloseDelay = 8000,
  className
}) => {
  const [isVisible, setIsVisible] = useState(false)
  const [isClosing, setIsClosing] = useState(false)
  const [progress, setProgress] = useState(0)

  const colors = rarityColors[achievement.rarity]

  // Animate in on mount
  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100)
    return () => clearTimeout(timer)
  }, [])

  // Auto-close timer with progress bar
  useEffect(() => {
    if (autoCloseDelay <= 0) return

    const interval = setInterval(() => {
      setProgress(prev => {
        const newProgress = prev + (100 / (autoCloseDelay / 100))
        if (newProgress >= 100) {
          handleClose()
          return 100
        }
        return newProgress
      })
    }, 100)

    return () => clearInterval(interval)
  }, [autoCloseDelay])

  const handleClose = () => {
    setIsClosing(true)
    setTimeout(() => {
      setIsVisible(false)
      setTimeout(onClose, 300)
    }, 200)
  }

  return (
    <div
      className={cn(
        'fixed top-4 right-4 z-[9999] transition-all duration-500 ease-out',
        isVisible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0',
        isClosing && 'scale-95',
        className
      )}
    >
      <Card
        className={cn(
          'relative overflow-hidden max-w-sm border-2',
          colors.border,
          colors.glow,
          'shadow-2xl backdrop-blur-sm bg-white/95'
        )}
      >
        {/* Animated background glow */}
        <div
          className={cn(
            'absolute inset-0 bg-gradient-to-br opacity-10',
            colors.bg
          )}
        />
        
        {/* Sparkle effects for epic+ rarities */}
        {(achievement.rarity === 'epic' || achievement.rarity === 'legendary') && (
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            {[...Array(6)].map((_, i) => (
              <Sparkles
                key={i}
                className={cn(
                  'absolute animate-pulse text-yellow-400',
                  i % 2 === 0 ? 'animate-bounce' : 'animate-ping',
                  `top-${(i * 20 + 10) % 80}% left-${(i * 30 + 10) % 80}%`,
                  'w-3 h-3 opacity-60'
                )}
                style={{
                  animationDelay: `${i * 200}ms`,
                  animationDuration: '2s'
                }}
              />
            ))}
          </div>
        )}

        {/* Close button */}
        <Button
          variant="ghost"
          size="sm"
          className="absolute top-2 right-2 z-10 h-6 w-6 p-0 hover:bg-gray-100/50"
          onClick={handleClose}
        >
          <X className="w-4 h-4" />
        </Button>

        <div className="p-6 pb-4">
          {/* Header */}
          <div className="flex items-center gap-3 mb-4">
            <div className="relative">
              <div className={cn(
                'w-16 h-16 rounded-full flex items-center justify-center',
                'bg-gradient-to-br text-white text-2xl',
                colors.bg,
                achievement.rarity === 'legendary' && 'animate-pulse'
              )}>
                {achievement.icon}
              </div>
              
              {/* Achievement type indicator */}
              <div className="absolute -top-1 -right-1">
                <div className={cn(
                  'w-6 h-6 rounded-full flex items-center justify-center',
                  'bg-gradient-to-br text-white',
                  colors.bg
                )}>
                  <Trophy className="w-3 h-3" />
                </div>
              </div>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-bold text-lg truncate">{achievement.name}</h3>
                <Badge className={cn('text-xs', colors.text, 'bg-transparent border')}>
                  {achievement.rarity.toUpperCase()}
                </Badge>
              </div>
              
              <div className="flex items-center gap-2 text-sm font-medium text-green-600">
                <CheckCircle className="w-4 h-4" />
                <span>Achievement Unlocked!</span>
              </div>
            </div>
          </div>

          {/* Description */}
          <p className="text-sm text-gray-600 mb-4 line-clamp-2">
            {achievement.description}
          </p>

          {/* Rewards */}
          <div className="space-y-3">
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-1">
                <Star className="w-4 h-4 text-blue-500" />
                <span className="font-medium">+{achievement.rewards.xp} XP</span>
              </div>
              
              <div className="flex items-center gap-1">
                <Trophy className="w-4 h-4 text-yellow-500" />
                <span className="font-medium">+{achievement.rewards.points} Points</span>
              </div>
              
              {achievement.rewards.currency && (
                <div className="flex items-center gap-1">
                  <Gift className="w-4 h-4 text-green-500" />
                  <span className="font-medium">+{achievement.rewards.currency}</span>
                </div>
              )}
            </div>

            {/* Badge earned */}
            {achievement.badge && (
              <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
                <div className="text-lg">{achievement.badge.icon}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{achievement.badge.name}</p>
                  <p className="text-xs text-gray-500">{achievement.badge.description}</p>
                </div>
              </div>
            )}

            {/* Titles earned */}
            {achievement.rewards.titles && achievement.rewards.titles.length > 0 && (
              <div className="flex items-center gap-2 p-2 bg-purple-50 rounded-lg">
                <Crown className="w-4 h-4 text-purple-500" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-purple-700">
                    New Title{achievement.rewards.titles.length > 1 ? 's' : ''} Unlocked!
                  </p>
                  <p className="text-xs text-purple-600">
                    {achievement.rewards.titles.join(', ')}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Progress bar for auto-close */}
        {autoCloseDelay > 0 && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-200">
            <div
              className={cn('h-full bg-gradient-to-r transition-all', colors.bg)}
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
      </Card>
    </div>
  )
}

// Milestone notification for smaller celebrations
export const MilestoneNotification: React.FC<{
  title: string
  description: string
  progress: number
  reward?: { xp: number; points: number; currency?: number }
  onClose: () => void
  autoCloseDelay?: number
}> = ({
  title,
  description,
  progress,
  reward,
  onClose,
  autoCloseDelay = 5000
}) => {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (autoCloseDelay > 0) {
      const timer = setTimeout(onClose, autoCloseDelay)
      return () => clearTimeout(timer)
    }
  }, [autoCloseDelay, onClose])

  return (
    <div
      className={cn(
        'fixed top-4 right-4 z-[9998] transition-all duration-300',
        isVisible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'
      )}
    >
      <Card className="max-w-sm border border-blue-200 bg-blue-50/95 backdrop-blur-sm">
        <div className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
              <Target className="w-5 h-5 text-blue-600" />
            </div>
            
            <div className="flex-1 min-w-0">
              <h4 className="font-semibold text-blue-900">{title}</h4>
              <p className="text-sm text-blue-700">{description}</p>
              
              {reward && (
                <div className="flex items-center gap-3 mt-2 text-xs text-blue-600">
                  <span>+{reward.xp} XP</span>
                  <span>+{reward.points} Points</span>
                  {reward.currency && <span>+{reward.currency}</span>}
                </div>
              )}
            </div>

            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0"
              onClick={onClose}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}

// Queue manager for multiple notifications
export class NotificationQueue {
  private static instance: NotificationQueue
  private queue: NotificationQueueItem[] = []
  private isProcessing = false
  private onShowNotification?: (achievement: Achievement, onClose: () => void) => void

  static getInstance(): NotificationQueue {
    if (!NotificationQueue.instance) {
      NotificationQueue.instance = new NotificationQueue()
    }
    return NotificationQueue.instance
  }

  setNotificationHandler(handler: (achievement: Achievement, onClose: () => void) => void) {
    this.onShowNotification = handler
  }

  addAchievement(achievement: Achievement) {
    const item: NotificationQueueItem = {
      id: `${achievement.id}-${Date.now()}`,
      achievement,
      timestamp: Date.now()
    }

    this.queue.push(item)
    
    if (!this.isProcessing) {
      this.processQueue()
    }
  }

  private processQueue() {
    if (this.queue.length === 0) {
      this.isProcessing = false
      return
    }

    this.isProcessing = true
    const item = this.queue.shift()!

    if (this.onShowNotification) {
      this.onShowNotification(item.achievement, () => {
        // Wait a bit before showing next notification
        setTimeout(() => this.processQueue(), 1000)
      })
    } else {
      // Fallback: just continue processing
      setTimeout(() => this.processQueue(), 100)
    }
  }
}

export { AchievementNotification as default }
export { AchievementNotification }