'use client'

import React, { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Trophy, 
  Star, 
  Zap, 
  Crown, 
  Medal, 
  Award,
  Sparkles,
  Target,
  Flame,
  Gem
} from 'lucide-react'
import { CelebrationEvent, Quest, Achievement } from '@/types/game'
import { cn } from '@/lib/utils'

interface CelebrationSystemProps {
  children: React.ReactNode
}

interface ParticleProps {
  id: string
  x: number
  y: number
  color: string
  size: number
  velocity: { x: number; y: number }
  life: number
  maxLife: number
  type: 'confetti' | 'sparkle' | 'star' | 'gem'
}

interface CelebrationAnimation {
  id: string
  type: 'quest_completion' | 'level_up' | 'achievement_unlock' | 'milestone_reached' | 'badge_earned'
  title: string
  subtitle?: string
  icon?: React.ReactNode
  color: string
  intensity: 'low' | 'medium' | 'high' | 'epic'
  duration: number
  particles: ParticleProps[]
  rewards?: {
    xp?: number
    points?: number
    currency?: number
    badges?: string[]
    titles?: string[]
  }
}

export function CelebrationSystem({ children }: CelebrationSystemProps) {
  const [activeAnimations, setActiveAnimations] = useState<CelebrationAnimation[]>([])
  const [particles, setParticles] = useState<ParticleProps[]>([])
  const animationFrameRef = useRef<number>()
  const containerRef = useRef<HTMLDivElement>(null)

  // Particle animation loop
  useEffect(() => {
    const updateParticles = () => {
      setParticles(prevParticles => 
        prevParticles
          .map(particle => ({
            ...particle,
            x: particle.x + particle.velocity.x,
            y: particle.y + particle.velocity.y,
            velocity: {
              x: particle.velocity.x * 0.99,
              y: particle.velocity.y + 0.3 // gravity
            },
            life: particle.life - 1
          }))
          .filter(particle => particle.life > 0 && particle.y < window.innerHeight + 100)
      )
      
      animationFrameRef.current = requestAnimationFrame(updateParticles)
    }

    animationFrameRef.current = requestAnimationFrame(updateParticles)
    
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [])

  const createParticles = (count: number, centerX: number, centerY: number, type: ParticleProps['type'] = 'confetti') => {
    const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FECA57', '#FF9FF3', '#54A0FF']
    const newParticles: ParticleProps[] = []

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5
      const speed = 5 + Math.random() * 10
      const size = type === 'sparkle' ? 2 + Math.random() * 3 : 4 + Math.random() * 6

      newParticles.push({
        id: `particle-${Date.now()}-${i}`,
        x: centerX + (Math.random() - 0.5) * 100,
        y: centerY + (Math.random() - 0.5) * 100,
        color: colors[Math.floor(Math.random() * colors.length)],
        size,
        velocity: {
          x: Math.cos(angle) * speed,
          y: Math.sin(angle) * speed - 5
        },
        life: 120 + Math.random() * 60,
        maxLife: 120,
        type
      })
    }

    setParticles(prev => [...prev, ...newParticles])
  }

  const triggerCelebration = (event: CelebrationEvent) => {
    const centerX = window.innerWidth / 2
    const centerY = window.innerHeight / 2

    const animation: CelebrationAnimation = {
      id: event.id,
      type: event.type,
      title: '',
      color: '',
      intensity: event.intensity,
      duration: event.duration,
      particles: [],
      rewards: event.data?.rewards
    }

    // Configure animation based on event type
    switch (event.type) {
      case 'quest_completion':
        animation.title = 'Quest Complete!'
        animation.subtitle = event.data?.quest?.title || 'Great job!'
        animation.icon = <Target className="h-8 w-8" />
        animation.color = 'from-green-400 to-emerald-600'
        createParticles(event.intensity === 'epic' ? 50 : event.intensity === 'high' ? 30 : 20, centerX, centerY, 'confetti')
        break

      case 'level_up':
        animation.title = `Level ${event.data?.newLevel} Reached!`
        animation.subtitle = 'You\'re becoming a true Eco-Warrior!'
        animation.icon = <Crown className="h-8 w-8" />
        animation.color = 'from-purple-400 to-pink-600'
        createParticles(40, centerX, centerY, 'star')
        break

      case 'achievement_unlock':
        animation.title = 'Achievement Unlocked!'
        animation.subtitle = event.data?.achievement?.name || 'New badge earned!'
        animation.icon = <Award className="h-8 w-8" />
        animation.color = 'from-yellow-400 to-orange-600'
        createParticles(35, centerX, centerY, 'sparkle')
        break

      case 'milestone_reached':
        animation.title = 'Milestone Reached!'
        animation.subtitle = event.data?.milestone?.title || 'Amazing progress!'
        animation.icon = <Medal className="h-8 w-8" />
        animation.color = 'from-blue-400 to-indigo-600'
        createParticles(25, centerX, centerY, 'gem')
        break

      case 'badge_earned':
        animation.title = 'Badge Earned!'
        animation.subtitle = event.data?.badgeName || 'New achievement!'
        animation.icon = <Sparkles className="h-8 w-8" />
        animation.color = 'from-teal-400 to-cyan-600'
        createParticles(20, centerX, centerY, 'sparkle')
        break
    }

    // Add fireworks for epic celebrations
    if (event.intensity === 'epic') {
      setTimeout(() => {
        createParticles(30, centerX - 200, centerY - 100, 'star')
      }, 300)
      setTimeout(() => {
        createParticles(30, centerX + 200, centerY - 100, 'star')
      }, 600)
    }

    setActiveAnimations(prev => [...prev, animation])

    // Remove animation after duration
    setTimeout(() => {
      setActiveAnimations(prev => prev.filter(a => a.id !== animation.id))
    }, animation.duration)

    // Play audio if available
    playAudio(event.type, event.intensity)
  }

  const playAudio = (type: CelebrationEvent['type'], intensity: CelebrationEvent['intensity']) => {
    // Audio implementation would go here
    // For demo purposes, we'll use simple audio or skip it
    try {
      const audio = new Audio()
      switch (type) {
        case 'quest_completion':
          // audio.src = '/sounds/quest-complete.mp3'
          break
        case 'level_up':
          // audio.src = '/sounds/level-up.mp3'
          break
        case 'achievement_unlock':
          // audio.src = '/sounds/achievement.mp3'
          break
      }
      // audio.volume = intensity === 'epic' ? 0.8 : intensity === 'high' ? 0.6 : 0.4
      // audio.play().catch(() => {}) // Silently fail if audio not available
    } catch (error) {
      // Audio not available, continue without sound
    }
  }

  const renderParticle = (particle: ParticleProps) => {
    const opacity = particle.life / particle.maxLife
    const scale = (particle.life / particle.maxLife) * (particle.size / 10)

    let ParticleIcon = Star
    switch (particle.type) {
      case 'sparkle': ParticleIcon = Sparkles; break
      case 'star': ParticleIcon = Star; break
      case 'gem': ParticleIcon = Gem; break
      default: ParticleIcon = Star; break
    }

    return (
      <motion.div
        key={particle.id}
        className="absolute pointer-events-none"
        style={{
          left: particle.x,
          top: particle.y,
          color: particle.color,
          opacity,
          transform: `scale(${scale}) rotate(${particle.life * 5}deg)`
        }}
        initial={{ scale: 0, rotate: 0 }}
        animate={{ scale, rotate: particle.life * 5 }}
      >
        {particle.type === 'confetti' ? (
          <div
            className="w-2 h-4 rounded"
            style={{ backgroundColor: particle.color }}
          />
        ) : (
          <ParticleIcon className="h-4 w-4" />
        )}
      </motion.div>
    )
  }

  const renderCelebration = (animation: CelebrationAnimation) => (
    <motion.div
      key={animation.id}
      className="fixed inset-0 flex items-center justify-center z-50 pointer-events-none"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* Background overlay for epic celebrations */}
      {animation.intensity === 'epic' && (
        <motion.div
          className="absolute inset-0 bg-gradient-to-r from-purple-900/20 to-pink-900/20"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        />
      )}

      {/* Main celebration card */}
      <motion.div
        className={cn(
          "bg-white dark:bg-gray-900 rounded-xl shadow-2xl border-4 max-w-md mx-auto text-center p-8",
          `bg-gradient-to-br ${animation.color} border-white/20`
        )}
        initial={{ scale: 0, y: 50 }}
        animate={{ 
          scale: 1, 
          y: 0,
          rotate: animation.intensity === 'epic' ? [0, 2, -2, 0] : 0
        }}
        exit={{ scale: 0, y: -50 }}
        transition={{ 
          type: "spring", 
          stiffness: 200, 
          damping: 20,
          rotate: { repeat: animation.intensity === 'epic' ? 3 : 0, duration: 0.5 }
        }}
      >
        {/* Icon */}
        <motion.div
          className="flex items-center justify-center w-16 h-16 mx-auto mb-4 bg-white/20 rounded-full text-white"
          initial={{ scale: 0, rotate: 0 }}
          animate={{ 
            scale: 1, 
            rotate: animation.intensity === 'epic' ? 360 : 0 
          }}
          transition={{ delay: 0.2, duration: 0.8 }}
        >
          {animation.icon}
        </motion.div>

        {/* Title */}
        <motion.h2
          className="text-2xl font-bold text-white mb-2"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          {animation.title}
        </motion.h2>

        {/* Subtitle */}
        {animation.subtitle && (
          <motion.p
            className="text-white/80 mb-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            {animation.subtitle}
          </motion.p>
        )}

        {/* Rewards */}
        {animation.rewards && (
          <motion.div
            className="flex items-center justify-center gap-4 text-white/90"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5 }}
          >
            {animation.rewards.xp && (
              <div className="flex items-center gap-1">
                <Star className="h-4 w-4" />
                <span className="text-sm font-medium">+{animation.rewards.xp} XP</span>
              </div>
            )}
            {animation.rewards.points && (
              <div className="flex items-center gap-1">
                <Trophy className="h-4 w-4" />
                <span className="text-sm font-medium">+{animation.rewards.points} pts</span>
              </div>
            )}
            {animation.rewards.currency && (
              <div className="flex items-center gap-1">
                <span className="text-sm font-medium">+₹{animation.rewards.currency}</span>
              </div>
            )}
          </motion.div>
        )}

        {/* Epic celebration extra effects */}
        {animation.intensity === 'epic' && (
          <motion.div
            className="absolute -inset-2 bg-gradient-to-r from-yellow-400/20 to-pink-400/20 rounded-xl -z-10"
            animate={{
              scale: [1, 1.05, 1],
              opacity: [0.5, 0.8, 0.5]
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          />
        )}
      </motion.div>
    </motion.div>
  )

  // Expose the celebration trigger function globally
  useEffect(() => {
    // @ts-ignore
    window.triggerCelebration = triggerCelebration
    
    return () => {
      // @ts-ignore
      delete window.triggerCelebration
    }
  }, [])

  return (
    <div ref={containerRef} className="relative">
      {children}
      
      {/* Particles */}
      {typeof window !== 'undefined' && createPortal(
        <div className="fixed inset-0 pointer-events-none z-40">
          {particles.map(renderParticle)}
        </div>,
        document.body
      )}

      {/* Celebration Animations */}
      {typeof window !== 'undefined' && createPortal(
        <AnimatePresence mode="multiple">
          {activeAnimations.map(renderCelebration)}
        </AnimatePresence>,
        document.body
      )}
    </div>
  )
}

// Helper function to trigger celebrations from anywhere in the app
export const triggerCelebration = (event: Omit<CelebrationEvent, 'id'>) => {
  const celebrationEvent: CelebrationEvent = {
    ...event,
    id: `celebration-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  }
  
  // @ts-ignore
  if (typeof window !== 'undefined' && window.triggerCelebration) {
    // @ts-ignore
    window.triggerCelebration(celebrationEvent)
  }
}

// Pre-built celebration triggers
export const Celebrations = {
  questComplete: (quest: Quest, rewards: any) => {
    triggerCelebration({
      type: 'quest_completion',
      userId: 'current-user',
      data: { quest, rewards },
      intensity: quest.difficulty === 'legendary' ? 'epic' : 
                 quest.difficulty === 'hard' ? 'high' : 'medium',
      animations: [],
      sounds: ['quest_complete'],
      duration: quest.difficulty === 'legendary' ? 5000 : 3000
    })
  },

  levelUp: (newLevel: number, rewards: any) => {
    triggerCelebration({
      type: 'level_up',
      userId: 'current-user',
      data: { newLevel, rewards },
      intensity: newLevel % 10 === 0 ? 'epic' : newLevel % 5 === 0 ? 'high' : 'medium',
      animations: [],
      sounds: ['level_up'],
      duration: 4000
    })
  },

  achievementUnlock: (achievement: Achievement) => {
    triggerCelebration({
      type: 'achievement_unlock',
      userId: 'current-user',
      data: { achievement },
      intensity: achievement.rarity === 'legendary' ? 'epic' : 
                 achievement.rarity === 'epic' ? 'high' : 'medium',
      animations: [],
      sounds: ['achievement'],
      duration: 3500
    })
  },

  milestoneReached: (milestone: any, rewards: any) => {
    triggerCelebration({
      type: 'milestone_reached',
      userId: 'current-user',
      data: { milestone, rewards },
      intensity: 'high',
      animations: [],
      sounds: ['milestone'],
      duration: 3000
    })
  },

  badgeEarned: (badgeName: string) => {
    triggerCelebration({
      type: 'badge_earned',
      userId: 'current-user',
      data: { badgeName },
      intensity: 'medium',
      animations: [],
      sounds: ['badge'],
      duration: 2500
    })
  }
}

export default CelebrationSystem