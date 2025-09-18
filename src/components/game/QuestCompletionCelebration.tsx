'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  Trophy, 
  Crown, 
  Star, 
  Sparkles, 
  Zap, 
  Gift,
  ArrowRight,
  Award,
  Medal
} from 'lucide-react'

interface Reward {
  type: 'xp' | 'coins' | 'badge' | 'achievement'
  amount?: number
  title: string
  description?: string
  icon?: React.ElementType
  rarity?: 'common' | 'rare' | 'epic' | 'legendary'
}

interface QuestCompletionCelebrationProps {
  isVisible: boolean
  title: string
  subtitle?: string
  rewards: Reward[]
  onComplete: () => void
  celebrationType?: 'onboarding' | 'quest' | 'achievement'
}

// Confetti particle component
const ConfettiParticle = ({ delay = 0 }) => {
  const colors = ['#FFD700', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD']
  const color = colors[Math.floor(Math.random() * colors.length)]
  
  return (
    <motion.div
      className="absolute w-3 h-3 rounded-full pointer-events-none"
      style={{ backgroundColor: color }}
      initial={{
        x: Math.random() * (typeof window !== 'undefined' ? window.innerWidth : 1920),
        y: -20,
        rotate: 0,
        opacity: 1
      }}
      animate={{
        y: (typeof window !== 'undefined' ? window.innerHeight : 1080) + 20,
        x: Math.random() * (typeof window !== 'undefined' ? window.innerWidth : 1920),
        rotate: 360,
        opacity: 0
      }}
      transition={{
        duration: 3 + Math.random() * 2,
        delay,
        ease: "easeIn"
      }}
    />
  )
}

// Firework explosion effect
const FireworkExplosion = ({ x, y, delay = 0 }: { x: number, y: number, delay?: number }) => {
  const particleCount = 12
  const particles = Array.from({ length: particleCount }, (_, i) => i)
  
  return (
    <div className="absolute pointer-events-none" style={{ left: x, top: y }}>
      {particles.map(i => (
        <motion.div
          key={i}
          className="absolute w-2 h-2 bg-yellow-400 rounded-full"
          initial={{ scale: 0, opacity: 1 }}
          animate={{
            x: Math.cos((i * 360) / particleCount * Math.PI / 180) * (50 + Math.random() * 50),
            y: Math.sin((i * 360) / particleCount * Math.PI / 180) * (50 + Math.random() * 50),
            scale: [0, 1, 0],
            opacity: [1, 1, 0]
          }}
          transition={{
            duration: 1.5,
            delay: delay + Math.random() * 0.5,
            ease: "easeOut"
          }}
        />
      ))}
    </div>
  )
}

// Reward card component
const RewardCard = ({ reward, index }: { reward: Reward, index: number }) => {
  const getRarityColor = (rarity: string = 'common') => {
    switch (rarity) {
      case 'legendary': return 'from-yellow-400 to-orange-500'
      case 'epic': return 'from-purple-400 to-pink-500'
      case 'rare': return 'from-blue-400 to-cyan-500'
      default: return 'from-gray-400 to-gray-600'
    }
  }

  const getRewardIcon = (type: string) => {
    switch (type) {
      case 'xp': return Star
      case 'coins': return Zap
      case 'badge': return Medal
      case 'achievement': return Award
      default: return Gift
    }
  }

  const RewardIcon = reward.icon || getRewardIcon(reward.type)

  return (
    <motion.div
      className="relative"
      initial={{ scale: 0, rotate: -180, opacity: 0 }}
      animate={{ scale: 1, rotate: 0, opacity: 1 }}
      transition={{ 
        duration: 0.6, 
        delay: index * 0.2 + 1,
        type: "spring",
        bounce: 0.4
      }}
      whileHover={{ scale: 1.05 }}
    >
      <Card className={`bg-gradient-to-br ${getRarityColor(reward.rarity)} p-1 shadow-xl`}>
        <Card className="bg-gray-900/90 backdrop-blur-xl m-0">
          <CardContent className="p-4 text-center">
            <motion.div
              className="w-16 h-16 mx-auto mb-3 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center"
              animate={{ 
                rotate: [0, 10, -10, 0],
                scale: [1, 1.1, 1]
              }}
              transition={{ 
                duration: 2, 
                repeat: Infinity,
                delay: index * 0.3
              }}
            >
              <RewardIcon className="h-8 w-8 text-white" />
            </motion.div>
            
            <h4 className="font-bold text-white mb-2">{reward.title}</h4>
            
            {reward.amount && (
              <div className={`text-2xl font-bold mb-2 ${
                reward.type === 'xp' ? 'text-yellow-400' : 
                reward.type === 'coins' ? 'text-green-400' : 'text-purple-400'
              }`}>
                +{reward.amount}
              </div>
            )}
            
            {reward.description && (
              <p className="text-gray-300 text-sm">{reward.description}</p>
            )}
            
            {reward.rarity && reward.rarity !== 'common' && (
              <Badge 
                variant="secondary" 
                className={`mt-2 capitalize bg-gradient-to-r ${getRarityColor(reward.rarity)} text-white`}
              >
                {reward.rarity}
              </Badge>
            )}
          </CardContent>
        </Card>
      </Card>
    </motion.div>
  )
}

export default function QuestCompletionCelebration({ 
  isVisible, 
  title, 
  subtitle, 
  rewards, 
  onComplete,
  celebrationType = 'quest'
}: QuestCompletionCelebrationProps) {
  const [showFireworks, setShowFireworks] = useState(false)
  const [confettiCount, setConfettiCount] = useState(0)

  useEffect(() => {
    if (isVisible) {
      // Start confetti
      setConfettiCount(50)
      
      // Add fireworks after a delay
      setTimeout(() => setShowFireworks(true), 1000)
      
      // Stop confetti after celebration
      setTimeout(() => setConfettiCount(0), 8000)
    }
  }, [isVisible])

  if (!isVisible) return null

  return (
    <motion.div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* Confetti */}
      {Array.from({ length: confettiCount }).map((_, i) => (
        <ConfettiParticle key={i} delay={Math.random() * 3} />
      ))}

      {/* Fireworks */}
      {showFireworks && (
        <>
          <FireworkExplosion x={200} y={150} delay={0} />
          <FireworkExplosion x={window.innerWidth - 200} y={200} delay={0.5} />
          <FireworkExplosion x={window.innerWidth / 2} y={100} delay={1} />
          <FireworkExplosion x={300} y={window.innerHeight - 200} delay={1.5} />
          <FireworkExplosion x={window.innerWidth - 300} y={window.innerHeight - 150} delay={2} />
        </>
      )}

      {/* Main celebration content */}
      <motion.div
        className="text-center text-white max-w-4xl w-full"
        initial={{ scale: 0.5, y: 100 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ duration: 0.8, type: "spring", bounce: 0.3 }}
      >
        {/* Main trophy/crown icon */}
        <motion.div
          className="mb-8"
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ duration: 1, delay: 0.3 }}
        >
          {celebrationType === 'onboarding' ? (
            <motion.div
              className="text-8xl mx-auto w-32 h-32 flex items-center justify-center"
              animate={{ 
                rotate: [0, 10, -10, 0],
                scale: [1, 1.1, 1]
              }}
              transition={{ duration: 3, repeat: Infinity }}
            >
              👑
            </motion.div>
          ) : (
            <Trophy className="h-24 w-24 text-yellow-400 mx-auto" />
          )}
        </motion.div>

        {/* Title */}
        <motion.h1
          className="text-5xl md:text-7xl font-bold mb-4 bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500 bg-clip-text text-transparent"
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
        >
          {title}
        </motion.h1>

        {/* Subtitle */}
        {subtitle && (
          <motion.p
            className="text-2xl text-gray-300 mb-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.7 }}
          >
            {subtitle}
          </motion.p>
        )}

        {/* Rewards grid */}
        {rewards.length > 0 && (
          <motion.div
            className="mb-8"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.9 }}
          >
            <h3 className="text-2xl font-semibold mb-6 flex items-center justify-center gap-2">
              <Gift className="h-6 w-6" />
              Epic Rewards Unlocked!
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 max-w-4xl mx-auto">
              {rewards.map((reward, index) => (
                <RewardCard key={index} reward={reward} index={index} />
              ))}
            </div>
          </motion.div>
        )}

        {/* Action buttons */}
        <motion.div
          className="flex flex-col sm:flex-row gap-4 justify-center items-center"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 2 }}
        >
          <Button
            onClick={onComplete}
            size="lg"
            className="px-8 py-4 text-xl bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-400 hover:to-emerald-400 text-white font-bold rounded-xl shadow-2xl transform hover:scale-105 transition-all duration-300"
          >
            <Crown className="mr-3 h-6 w-6" />
            {celebrationType === 'onboarding' ? 'Enter Your Kingdom' : 'Continue Adventure'}
            <ArrowRight className="ml-3 h-6 w-6" />
          </Button>
        </motion.div>

        {/* Sparkle effects around the content */}
        <div className="absolute inset-0 pointer-events-none">
          {Array.from({ length: 8 }).map((_, i) => (
            <motion.div
              key={i}
              className="absolute text-yellow-400"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`
              }}
              animate={{
                scale: [0, 1, 0],
                opacity: [0, 1, 0],
                rotate: 360
              }}
              transition={{
                duration: 2,
                delay: Math.random() * 3 + 1,
                repeat: Infinity,
                repeatDelay: Math.random() * 2
              }}
            >
              <Sparkles className="h-4 w-4" />
            </motion.div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  )
}

// Utility hook for managing celebration state
export const useCelebration = () => {
  const [isVisible, setIsVisible] = useState(false)
  const [celebrationData, setCelebrationData] = useState<{
    title: string
    subtitle?: string
    rewards: Reward[]
    type?: 'onboarding' | 'quest' | 'achievement'
  } | null>(null)

  const showCelebration = (data: {
    title: string
    subtitle?: string
    rewards: Reward[]
    type?: 'onboarding' | 'quest' | 'achievement'
  }) => {
    setCelebrationData(data)
    setIsVisible(true)
  }

  const hideCelebration = () => {
    setIsVisible(false)
    setCelebrationData(null)
  }

  return {
    isVisible,
    celebrationData,
    showCelebration,
    hideCelebration
  }
}