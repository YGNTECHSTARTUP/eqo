'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useGameActions } from '@/stores/gameStore'
import { Zap, Leaf, Shield, Sparkles, Play, Settings, Info } from 'lucide-react'

// Main landing page with epic RPG-style introduction
export default function Home() {
  const [showIntro, setShowIntro] = useState(true)
  const [currentScene, setCurrentScene] = useState(0)
  const { initializeDemo } = useGameActions()

  const introScenes = [
    {
      title: "The World Needs Heroes",
      subtitle: "Energy waste threatens our planet's future",
      description: "But you have the power to change everything...",
      background: "from-red-900 via-orange-800 to-yellow-700",
      icon: "🌍"
    },
    {
      title: "Become an Eco-Warrior",
      subtitle: "Master the art of energy management",
      description: "Your smart home is your battlefield. Every device, a strategic choice.",
      background: "from-green-900 via-emerald-800 to-teal-700",
      icon: "⚡"
    },
    {
      title: "Epic Quests Await",
      subtitle: "AI-generated challenges adapt to your world",
      description: "Weather patterns, energy prices, seasonal changes - all become part of your adventure.",
      background: "from-blue-900 via-cyan-800 to-teal-700",
      icon: "🎯"
    },
    {
      title: "Build Your Legend",
      subtitle: "Level up, unlock achievements, save the world",
      description: "Every kilowatt saved, every efficiency gained, brings you closer to legendary status.",
      background: "from-purple-900 via-indigo-800 to-blue-700",
      icon: "👑"
    }
  ]

  useEffect(() => {
    if (showIntro && currentScene < introScenes.length - 1) {
      const timer = setTimeout(() => {
        setCurrentScene(prev => prev + 1)
      }, 4000)
      return () => clearTimeout(timer)
    }
  }, [showIntro, currentScene, introScenes.length])

  const startGame = () => {
    // Direct users to login to create their account and choose character
    window.location.href = '/login'
  }

  const startDemo = () => {
    setShowIntro(false)
    initializeDemo()
    // Navigate to dashboard for quick demo
    window.location.href = '/dashboard'
  }

  if (showIntro) {
    return (
      <div className="relative min-h-screen overflow-hidden flex items-center justify-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentScene}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.2 }}
            transition={{ duration: 1.5, ease: "easeInOut" }}
            className={`absolute inset-0 bg-gradient-to-br ${introScenes[currentScene].background}`}
          >
            <div className="absolute inset-0 bg-black/30" />
            
            {/* Animated particles */}
            <div className="absolute inset-0">
              {Array.from({ length: 20 }).map((_, i) => (
                <motion.div
                  key={i}
                  className="absolute w-2 h-2 bg-white/30 rounded-full"
                  initial={{
                    x: Math.random() * (typeof window !== 'undefined' ? window.innerWidth : 1920),
                    y: (typeof window !== 'undefined' ? window.innerHeight : 1080) + 20,
                  }}
                  animate={{
                    y: -20,
                    x: Math.random() * (typeof window !== 'undefined' ? window.innerWidth : 1920),
                  }}
                  transition={{
                    duration: Math.random() * 10 + 10,
                    repeat: Infinity,
                    ease: "linear"
                  }}
                />
              ))}
            </div>

            <div className="relative z-10 flex items-center justify-center min-h-screen px-4">
              <div className="text-center text-white">
                <motion.div
                  className="text-8xl mb-6"
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ delay: 0.5, duration: 1 }}
                >
                  {introScenes[currentScene].icon}
                </motion.div>
                
                <motion.h1
                  className="text-6xl md:text-8xl font-heading font-bold mb-6 text-gradient"
                  initial={{ y: 50, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 1, duration: 0.8 }}
                >
                  {introScenes[currentScene].title}
                </motion.h1>
                
                <motion.h2
                  className="text-2xl md:text-3xl font-semibold mb-4 text-yellow-300"
                  initial={{ y: 30, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 1.5, duration: 0.6 }}
                >
                  {introScenes[currentScene].subtitle}
                </motion.h2>
                
                <motion.p
                  className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto text-gray-200"
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 2, duration: 0.6 }}
                >
                  {introScenes[currentScene].description}
                </motion.p>

                {currentScene === introScenes.length - 1 && (
                  <motion.div
                    initial={{ y: 50, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 2.5, duration: 0.8 }}
                    className="flex gap-6 justify-center flex-wrap"
                  >
                    <Button 
                      onClick={startGame}
                      variant="legendary" 
                      size="xl"
                      className="text-xl px-12 py-6"
                    >
                      <Play className="mr-3 h-6 w-6" />
                      Create Your Legend
                    </Button>
                    
                    <Button 
                      onClick={startDemo}
                      variant="energy" 
                      size="xl"
                      className="text-xl px-12 py-6"
                    >
                      <Zap className="mr-3 h-6 w-6" />
                      Quick Demo
                    </Button>
                  </motion.div>
                )}
              </div>
            </div>

            {/* Scene progress indicators */}
            <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 flex space-x-3">
              {introScenes.map((_, index) => (
                <motion.div
                  key={index}
                  className={`w-3 h-3 rounded-full ${
                    index === currentScene ? 'bg-white' : 'bg-white/30'
                  }`}
                  initial={{ scale: 0 }}
                  animate={{ scale: index <= currentScene ? 1 : 0.5 }}
                  transition={{ duration: 0.3 }}
                />
              ))}
            </div>

            {/* Skip button */}
            <Button
              onClick={() => setCurrentScene(introScenes.length - 1)}
              variant="ghost"
              className="absolute top-6 right-6 text-white hover:text-yellow-300"
            >
              Skip Intro
            </Button>
          </motion.div>
        </AnimatePresence>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-emerald-50 relative overflow-hidden">
      {/* Header */}
      <header className="relative z-20 px-6 py-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <motion.div 
            className="flex items-center gap-3"
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center text-white text-2xl font-bold shadow-lg">
              ⚡
            </div>
            <div>
              <h1 className="text-2xl font-heading font-bold text-gradient">EcoQuest RPG</h1>
              <p className="text-sm text-gray-600">Save Energy, Save the World</p>
            </div>
          </motion.div>

          <motion.div
            className="flex items-center gap-4"
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <Button variant="ghost" size="sm">
              <Info className="h-4 w-4 mr-2" />
              About
            </Button>
            <Button variant="ghost" size="sm">
              <Settings className="h-4 w-4 mr-2" />
              Settings
            </Button>
          </motion.div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 px-6 py-12">
        <div className="max-w-7xl mx-auto">
          {/* Hero Section */}
          <motion.div 
            className="text-center mb-16"
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1 }}
          >
            <h2 className="text-5xl md:text-7xl font-heading font-bold mb-6 text-gradient">
              Choose Your Path
            </h2>
            <p className="text-xl md:text-2xl text-gray-700 mb-12 max-w-4xl mx-auto">
              Four legendary classes await. Each with unique abilities to master the art of energy management.
            </p>
          </motion.div>

          {/* Character Classes */}
          <motion.div 
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-16"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
          >
            {[
              {
                type: 'eco_warrior',
                name: 'Eco Warrior',
                icon: '🌱',
                color: 'from-green-500 to-emerald-600',
                description: 'Master of energy conservation and environmental protection',
                ability: 'Energy Sense',
                stats: { energyMastery: 95, techSavvy: 70, greenThumb: 90, leadership: 75 }
              },
              {
                type: 'tech_wizard',
                name: 'Tech Wizard',
                icon: '🔧',
                color: 'from-blue-500 to-cyan-600',
                description: 'Expert in smart home automation and device optimization',
                ability: 'Device Control',
                stats: { energyMastery: 75, techSavvy: 95, greenThumb: 60, leadership: 70 }
              },
              {
                type: 'green_guardian',
                name: 'Green Guardian',
                icon: '🌿',
                color: 'from-emerald-500 to-green-600',
                description: 'Nature\'s protector with deep environmental wisdom',
                ability: 'Nature\'s Wisdom',
                stats: { energyMastery: 85, techSavvy: 60, greenThumb: 95, leadership: 80 }
              },
              {
                type: 'energy_sage',
                name: 'Energy Sage',
                icon: '⚡',
                color: 'from-yellow-500 to-orange-600',
                description: 'Wise leader who inspires others to join the cause',
                ability: 'Inspiration',
                stats: { energyMastery: 80, techSavvy: 75, greenThumb: 85, leadership: 95 }
              }
            ].map((character, index) => (
              <motion.div
                key={character.type}
                initial={{ opacity: 0, y: 50, rotateY: -10 }}
                animate={{ opacity: 1, y: 0, rotateY: 0 }}
                transition={{ duration: 0.6, delay: 0.6 + index * 0.1 }}
                whileHover={{ 
                  scale: 1.05, 
                  rotateY: 5,
                  boxShadow: "0 25px 50px rgba(0,0,0,0.15)"
                }}
                className="cursor-pointer"
              >
                <Card className="h-full bg-glass border-0 shadow-xl hover:shadow-2xl transition-all duration-300 overflow-hidden">
                  <CardHeader className={`bg-gradient-to-br ${character.color} text-white relative`}>
                    <div className="absolute inset-0 bg-black/10" />
                    <div className="relative z-10 text-center">
                      <div className="text-6xl mb-4 animate-float">{character.icon}</div>
                      <CardTitle className="text-2xl font-heading mb-2">{character.name}</CardTitle>
                      <CardDescription className="text-white/90 text-base">
                        {character.description}
                      </CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent className="p-6">
                    <div className="mb-4">
                      <h4 className="font-semibold text-lg mb-2 text-gradient">Special Ability</h4>
                      <p className="text-gray-600">{character.ability}</p>
                    </div>
                    
                    <div className="space-y-3">
                      {Object.entries(character.stats).map(([stat, value]) => (
                        <div key={stat} className="flex items-center justify-between">
                          <span className="text-sm capitalize text-gray-700">
                            {stat.replace(/([A-Z])/g, ' $1').trim()}
                          </span>
                          <div className="flex items-center gap-2">
                            <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                              <motion.div
                                className={`h-full bg-gradient-to-r ${character.color} rounded-full`}
                                initial={{ width: 0 }}
                                animate={{ width: `${value}%` }}
                                transition={{ duration: 1, delay: 1 + index * 0.1 }}
                              />
                            </div>
                            <span className="text-xs font-bold text-gray-800 w-8 text-right">{value}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>

          {/* Action Buttons */}
          <motion.div
            className="text-center"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 1.2 }}
          >
            <div className="flex flex-col sm:flex-row gap-6 justify-center items-center mb-8">
              <Button 
                onClick={startDemo}
                variant="legendary" 
                size="xl"
                className="text-xl px-16 py-8 group"
              >
                <Sparkles className="mr-3 h-6 w-6 group-hover:animate-spin" />
                Start Epic Demo
              </Button>
              
              <Button 
                onClick={startGame}
                variant="energy" 
                size="xl"
                className="text-xl px-16 py-8"
              >
                <Play className="mr-3 h-6 w-6" />
                Join the Adventure
              </Button>
            </div>
            
            <p className="text-gray-600 text-lg max-w-2xl mx-auto">
              Ready to become the ultimate eco-warrior? Your journey to save the planet through smart energy management begins now!
            </p>
          </motion.div>
        </div>
      </main>
    </div>
  )
}
