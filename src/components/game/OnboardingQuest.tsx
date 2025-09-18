'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import QuestCompletionCelebration from './QuestCompletionCelebration'
import { 
  Zap, 
  Home, 
  Target, 
  Sparkles, 
  CheckCircle, 
  ArrowRight, 
  Star,
  Trophy,
  Gift,
  Lightbulb,
  Thermometer,
  Wifi,
  Crown,
  Award
} from 'lucide-react'

interface OnboardingStep {
  id: string
  title: string
  description: string
  icon: React.ElementType
  content: React.ReactNode
  action?: string
  reward?: {
    xp: number
    coins: number
    title: string
  }
}

interface OnboardingQuestProps {
  onComplete: () => void
  userClass?: string
}

// Floating particles component
const QuestParticles = ({ count = 10 }) => (
  <div className="absolute inset-0 pointer-events-none">
    {Array.from({ length: count }).map((_, i) => (
      <motion.div
        key={i}
        className="absolute w-1 h-1 bg-yellow-400 rounded-full"
        initial={{
          x: Math.random() * (typeof window !== 'undefined' ? window.innerWidth : 1920),
          y: (typeof window !== 'undefined' ? window.innerHeight : 1080) + 10,
          opacity: 0
        }}
        animate={{
          y: -10,
          opacity: [0, 1, 0],
          scale: [0.5, 1, 0.5]
        }}
        transition={{
          duration: 3 + Math.random() * 2,
          repeat: Infinity,
          ease: "linear",
          delay: Math.random() * 2
        }}
      />
    ))}
  </div>
)

// Step completion animation
const StepCompletionEffect = ({ isVisible }: { isVisible: boolean }) => (
  <AnimatePresence>
    {isVisible && (
      <motion.div
        className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          className="text-6xl"
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          exit={{ scale: 0, rotate: 180 }}
          transition={{ duration: 0.5 }}
        >
          ⭐
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
)

export default function OnboardingQuest({ onComplete, userClass: initialUserClass = 'eco_warrior' }: OnboardingQuestProps) {
  const [currentStep, setCurrentStep] = useState(0)
  const [completedSteps, setCompletedSteps] = useState<string[]>([])
  const [showCompletionEffect, setShowCompletionEffect] = useState(false)
  const [showFinalCelebration, setShowFinalCelebration] = useState(false)
  const [totalXP, setTotalXP] = useState(0)
  const [totalCoins, setTotalCoins] = useState(0)
  const [userClass, setUserClass] = useState(initialUserClass)

  const onboardingSteps: OnboardingStep[] = [
    {
      id: 'character-selection',
      title: 'Choose Your Legend',
      description: 'Select your character class to define your eco-warrior path',
      icon: Crown,
      content: (
        <div className="space-y-6">
          <div className="text-center mb-6">
            <p className="text-lg text-gray-300 mb-8">
              Four legendary classes await. Choose your path to becoming an eco-warrior:
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                type: 'eco_warrior',
                name: 'Eco Warrior',
                icon: '🌱',
                color: 'from-green-500 to-emerald-600',
                description: 'Master of energy conservation and environmental protection',
                ability: 'Energy Sense'
              },
              {
                type: 'tech_wizard',
                name: 'Tech Wizard',
                icon: '🔧',
                color: 'from-blue-500 to-cyan-600',
                description: 'Expert in smart home automation and device optimization',
                ability: 'Device Control'
              },
              {
                type: 'green_guardian',
                name: 'Green Guardian',
                icon: '🌿',
                color: 'from-emerald-500 to-green-600',
                description: 'Nature\'s protector with deep environmental wisdom',
                ability: 'Nature\'s Wisdom'
              },
              {
                type: 'energy_sage',
                name: 'Energy Sage',
                icon: '⚡',
                color: 'from-yellow-500 to-orange-600',
                description: 'Wise leader who inspires others to join the cause',
                ability: 'Inspiration'
              }
            ].map((character) => (
              <motion.div
                key={character.type}
                className={`cursor-pointer p-4 rounded-lg border-2 transition-all ${
                  userClass === character.type ? 'border-purple-400 bg-purple-500/20' : 'border-gray-600 bg-gray-800/50 hover:border-purple-500/50'
                }`}
                whileHover={{ scale: 1.02 }}
                onClick={() => setUserClass(character.type)}
              >
                <div className="text-center">
                  <div className="text-4xl mb-2">{character.icon}</div>
                  <h4 className="font-bold text-white mb-2">{character.name}</h4>
                  <p className="text-gray-300 text-sm mb-2">{character.description}</p>
                  <div className="text-purple-300 text-xs font-medium">Special: {character.ability}</div>
                </div>
              </motion.div>
            ))}
          </div>
          {userClass && (
            <div className="text-center">
              <p className="text-green-400 font-medium">
                ✓ You have chosen the path of the <span className="capitalize font-bold">{userClass.replace('_', ' ')}</span>
              </p>
            </div>
          )}
        </div>
      ),
      action: 'Confirm Selection',
      reward: { xp: 100, coins: 50, title: 'Character Chosen' }
    },
    {
      id: 'welcome',
      title: 'Welcome to EcoQuest, Hero!',
      description: 'Begin your legendary journey as your chosen character',
      icon: Sparkles,
      content: (
        <div className="text-center space-y-6">
          <motion.div
            className="text-8xl mb-4"
            animate={{ rotate: [0, 10, -10, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            🌟
          </motion.div>
          <p className="text-lg text-gray-300">
            Perfect! You have chosen the path of the <span className="text-green-400 font-bold capitalize">{userClass.replace('_', ' ')}</span>.
          </p>
          <p className="text-gray-400">
            This tutorial will teach you everything you need to save the world through smart energy management as your chosen character.
          </p>
        </div>
      ),
      action: 'Begin Tutorial',
      reward: { xp: 50, coins: 25, title: 'Journey Started' }
    },
    {
      id: 'setup_home',
      title: 'Set Up Your Smart Home',
      description: 'Connect your devices and establish your energy command center',
      icon: Home,
      content: (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {[
              { device: 'Smart Thermostat', icon: '🌡️', status: 'Connected' },
              { device: 'LED Lights', icon: '💡', status: 'Connected' },
              { device: 'Smart Plugs', icon: '🔌', status: 'Connected' },
              { device: 'Energy Monitor', icon: '⚡', status: 'Connected' }
            ].map(({ device, icon, status }) => (
              <motion.div
                key={device}
                className="bg-gray-800/50 rounded-lg p-4 border border-green-500/30"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: Math.random() * 0.5 }}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{icon}</span>
                  <div>
                    <p className="font-medium text-white">{device}</p>
                    <Badge variant="secondary" className="bg-green-500/20 text-green-400">
                      {status}
                    </Badge>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
          <p className="text-center text-gray-400 mt-4">
            Great! Your smart home network is now active and ready for energy optimization.
          </p>
        </div>
      ),
      action: 'Confirm Setup',
      reward: { xp: 100, coins: 50, title: 'Home Master' }
    },
    {
      id: 'first_quest',
      title: 'Complete Your First Quest',
      description: 'Reduce energy consumption by 15% during peak hours',
      icon: Target,
      content: (
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-lg p-4 border border-purple-500/30">
            <div className="flex items-center gap-3 mb-3">
              <Target className="h-6 w-6 text-purple-400" />
              <h4 className="text-lg font-semibold text-white">Quest: Peak Hour Challenge</h4>
            </div>
            <p className="text-gray-300 mb-4">
              During peak hours (6-9 PM), smart energy management can make the biggest impact. 
              Your challenge is to reduce consumption by optimizing device usage.
            </p>
            <div className="space-y-2">
              {[
                'Lower thermostat by 2°F ✅',
                'Switch to LED mode for all lights ✅', 
                'Activate eco-mode on smart appliances ✅',
                'Schedule non-essential devices for off-peak ✅'
              ].map((task, index) => (
                <motion.div
                  key={task}
                  className="flex items-center gap-2 text-green-400"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.2 }}
                >
                  <CheckCircle className="h-4 w-4" />
                  <span className="text-sm">{task}</span>
                </motion.div>
              ))}
            </div>
          </div>
          
          <div className="bg-green-500/20 rounded-lg p-4 border border-green-500/30 text-center">
            <h5 className="text-green-400 font-semibold mb-2">Quest Complete! 🎉</h5>
            <p className="text-gray-300">Energy reduction achieved: 18%</p>
            <p className="text-green-400 text-sm">Exceeded target by 3%!</p>
          </div>
        </div>
      ),
      action: 'Claim Rewards',
      reward: { xp: 200, coins: 100, title: 'Energy Saver' }
    },
    {
      id: 'learn_features',
      title: 'Master the Dashboard',
      description: 'Explore the key features of your energy command center',
      icon: Sparkles,
      content: (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                title: 'Real-time Monitoring',
                desc: 'Track energy usage live',
                icon: '📊',
                color: 'from-blue-500 to-cyan-500'
              },
              {
                title: 'Smart Automation',
                desc: 'AI-powered optimizations',
                icon: '🤖',
                color: 'from-purple-500 to-pink-500'
              },
              {
                title: 'Achievement System',
                desc: 'Unlock rewards and badges',
                icon: '🏆',
                color: 'from-yellow-500 to-orange-500'
              },
              {
                title: 'Social Leaderboards',
                desc: 'Compete with friends',
                icon: '🥇',
                color: 'from-green-500 to-emerald-500'
              }
            ].map(({ title, desc, icon, color }) => (
              <motion.div
                key={title}
                className={`bg-gradient-to-br ${color} bg-opacity-10 rounded-lg p-4 border border-white/10`}
                whileHover={{ scale: 1.02 }}
                transition={{ duration: 0.2 }}
              >
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-2xl">{icon}</span>
                  <h5 className="font-semibold text-white">{title}</h5>
                </div>
                <p className="text-gray-400 text-sm">{desc}</p>
              </motion.div>
            ))}
          </div>
          <p className="text-center text-gray-400">
            These tools will help you become the ultimate energy master!
          </p>
        </div>
      ),
      action: 'Got It!',
      reward: { xp: 150, coins: 75, title: 'Dashboard Expert' }
    }
  ]

  const currentStepData = onboardingSteps[currentStep]
  const progress = ((currentStep + 1) / onboardingSteps.length) * 100

  const handleStepComplete = () => {
    if (currentStepData.reward) {
      setTotalXP(prev => prev + currentStepData.reward!.xp)
      setTotalCoins(prev => prev + currentStepData.reward!.coins)
    }

    setCompletedSteps(prev => [...prev, currentStepData.id])
    setShowCompletionEffect(true)

    setTimeout(() => {
      setShowCompletionEffect(false)
      if (currentStep < onboardingSteps.length - 1) {
        setCurrentStep(prev => prev + 1)
      } else {
        // Quest complete - show epic celebration!
        setShowFinalCelebration(true)
      }
    }, 1000)
  }

  const isQuestComplete = currentStep === onboardingSteps.length - 1 && 
                          completedSteps.includes(currentStepData.id)

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-blue-900 relative overflow-hidden">
      {/* Background Effects */}
      <QuestParticles count={15} />
      
      {/* Header */}
      <div className="relative z-10 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center">
                <Trophy className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">Onboarding Quest</h1>
                <p className="text-purple-300">Step {currentStep + 1} of {onboardingSteps.length}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-2 bg-yellow-500/20 px-3 py-1 rounded-full">
                <Star className="h-4 w-4 text-yellow-400" />
                <span className="text-yellow-400 font-medium">{totalXP} XP</span>
              </div>
              <div className="flex items-center gap-2 bg-green-500/20 px-3 py-1 rounded-full">
                <Zap className="h-4 w-4 text-green-400" />
                <span className="text-green-400 font-medium">{totalCoins} Coins</span>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mb-8">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-gray-400">Quest Progress</span>
              <span className="text-sm text-purple-300">{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="h-3 bg-gray-700" />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 px-6 pb-6">
        <div className="max-w-4xl mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.5 }}
            >
              <Card className="bg-black/40 backdrop-blur-xl border-purple-500/30 shadow-2xl">
                <CardHeader className="text-center">
                  <motion.div
                    className="mx-auto w-20 h-20 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center mb-4"
                    animate={{ 
                      scale: [1, 1.05, 1],
                      boxShadow: [
                        "0 0 20px rgba(147, 51, 234, 0.3)",
                        "0 0 30px rgba(147, 51, 234, 0.5)",
                        "0 0 20px rgba(147, 51, 234, 0.3)"
                      ]
                    }}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    <currentStepData.icon className="h-10 w-10 text-white" />
                  </motion.div>
                  
                  <CardTitle className="text-3xl font-bold text-white mb-2">
                    {currentStepData.title}
                  </CardTitle>
                  <CardDescription className="text-purple-200 text-lg">
                    {currentStepData.description}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-6">
                  {currentStepData.content}

                  {/* Reward Info */}
                  {currentStepData.reward && !completedSteps.includes(currentStepData.id) && (
                    <div className="bg-gradient-to-r from-yellow-500/10 to-orange-500/10 rounded-lg p-4 border border-yellow-500/30">
                      <div className="flex items-center gap-3 mb-2">
                        <Gift className="h-5 w-5 text-yellow-400" />
                        <h4 className="font-semibold text-white">Quest Rewards</h4>
                      </div>
                      <div className="flex items-center gap-4 text-sm">
                        <span className="text-yellow-400">+{currentStepData.reward.xp} XP</span>
                        <span className="text-green-400">+{currentStepData.reward.coins} Coins</span>
                        <Badge variant="secondary" className="bg-purple-500/20 text-purple-300">
                          {currentStepData.reward.title}
                        </Badge>
                      </div>
                    </div>
                  )}

                  {/* Action Button */}
                  <div className="text-center pt-4">
                    {!completedSteps.includes(currentStepData.id) ? (
                      <Button
                        onClick={handleStepComplete}
                        disabled={currentStepData.id === 'character-selection' && !userClass}
                        className="px-8 py-3 bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-400 hover:to-blue-400 text-white font-semibold rounded-xl shadow-lg transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                      >
                        {currentStepData.action || 'Continue'}
                        <ArrowRight className="ml-2 h-5 w-5" />
                      </Button>
                    ) : isQuestComplete ? (
                      <motion.div
                        className="text-center space-y-4"
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ duration: 0.5 }}
                      >
                        <div className="text-6xl">🎉</div>
                        <h3 className="text-2xl font-bold text-white">Step Complete!</h3>
                        <p className="text-purple-200">
                          All onboarding steps finished. Preparing your epic reward ceremony...
                        </p>
                        <div className="animate-spin w-8 h-8 border-2 border-white/30 border-t-white rounded-full mx-auto" />
                      </motion.div>
                    ) : (
                      <div className="flex items-center justify-center gap-2 text-green-400">
                        <CheckCircle className="h-5 w-5" />
                        <span>Step Completed!</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <StepCompletionEffect isVisible={showCompletionEffect} />
      
      {/* Epic Final Celebration */}
      <QuestCompletionCelebration
        isVisible={showFinalCelebration}
        title="Welcome, Hero!"
        subtitle="You have mastered the basics of energy management and are ready to save the world!"
        celebrationType="onboarding"
        rewards={[
          {
            type: 'xp',
            amount: totalXP,
            title: 'Experience Points',
            description: 'Knowledge gained from your journey',
            rarity: 'epic'
          },
          {
            type: 'coins',
            amount: totalCoins,
            title: 'Energy Coins',
            description: 'Currency for the eco-marketplace',
            rarity: 'rare'
          },
          {
            type: 'achievement',
            title: 'Onboarding Master',
            description: 'Completed the legendary tutorial quest',
            rarity: 'legendary'
          },
          {
            type: 'badge',
            title: `${userClass.replace('_', ' ')} Initiate`,
            description: 'Your chosen class specialization',
            rarity: 'epic'
          }
        ]}
        onComplete={onComplete}
      />
    </div>
  )
}
