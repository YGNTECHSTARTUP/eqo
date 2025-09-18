// Achievement System Demo Page
// Showcases the achievement system functionality

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { 
  Trophy, Star, Zap, Target, Users, Cpu, 
  Leaf, Calendar, Play, RotateCcw, Award,
  Home, Lightbulb, Settings
} from 'lucide-react'
import { GameUser, Quest } from '@/types/game'
import { AchievementDisplay } from '@/components/game/achievements/AchievementDisplay'
import { AchievementNotification, NotificationQueue } from '@/components/game/achievements/AchievementNotification'
import { useAchievements } from '@/hooks/useAchievements'
import { achievementSystem } from '@/game/achievement-system'

const mockUser: GameUser = {
  id: 'demo-user-123',
  username: 'EcoWarrior',
  email: 'demo@ecoquest.com',
  displayName: 'Demo EcoWarrior',
  profile: {
    level: 5,
    totalPoints: 1250,
    totalXP: 2500,
    streak: { current: 7, longest: 12, lastActive: new Date() },
    avatar: '🌱',
    title: 'Eco Enthusiast'
  },
  preferences: {
    energyGoal: 50,
    co2Goal: 25,
    notifications: { email: true, push: true, inApp: true }
  },
  gameStats: {
    totalEnergySaved: 125.5,
    totalCO2Reduced: 67.8,
    totalCostSaved: 89.25,
    questsCompleted: 23,
    devicesControlled: 156,
    perfectDays: 3
  },
  homeProfile: {
    size: 'medium',
    occupants: 2,
    location: 'Denver, CO',
    utilityCost: 0.12
  },
  createdAt: new Date('2024-01-15'),
  lastActive: new Date()
}

const demoQuests: Quest[] = [
  {
    id: 'demo-quest-1',
    title: 'Save Energy Challenge',
    description: 'Reduce your energy consumption by 20% this week',
    type: 'energy_saving',
    category: 'energy_optimization',
    difficulty: 'medium',
    objectives: [
      { id: '1', description: 'Turn off lights when not needed', completed: true, progress: 100 },
      { id: '2', description: 'Use smart thermostat scheduling', completed: false, progress: 60 }
    ],
    rewards: { xp: 150, points: 100, currency: 25 },
    timeLimit: 7 * 24 * 60 * 60 * 1000, // 7 days
    status: 'active',
    progress: { percentage: 80, completedObjectives: 1, totalObjectives: 2 },
    assignedAt: new Date(),
    expiresAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)
  }
]

export default function AchievementDemoPage() {
  const [currentNotification, setCurrentNotification] = useState<any>(null)
  
  const achievementHook = useAchievements({ 
    userId: mockUser.id,
    enableRealTimeUpdates: false 
  })

  useEffect(() => {
    // Setup achievement notification handler
    const notificationQueue = NotificationQueue.getInstance()
    notificationQueue.setNotificationHandler((achievement, onClose) => {
      setCurrentNotification({ achievement, onClose })
    })
  }, [])

  const simulateQuestComplete = () => {
    achievementHook.onQuestCompleted(demoQuests[0])
  }

  const simulateEnergyUpdate = () => {
    const energySaved = Math.random() * 10 + 5 // 5-15 kWh
    const co2Reduced = energySaved * 0.4 // rough conversion
    achievementHook.onEnergyDataUpdate(energySaved, co2Reduced)
  }

  const simulateDeviceUse = () => {
    achievementHook.onDeviceUsed()
  }

  const simulateSceneActivation = () => {
    achievementHook.onSceneActivated()
  }

  const simulateStreakUpdate = () => {
    const newStreak = Math.floor(Math.random() * 10) + 1
    achievementHook.onStreakUpdated(newStreak)
  }

  const batchSimulation = () => {
    achievementHook.batchUpdate([
      { type: 'quest_completed', data: demoQuests[0] },
      { type: 'energy_saved', data: { energySaved: 15, co2Reduced: 6 } },
      { type: 'device_used', data: null },
      { type: 'scene_activated', data: null },
      { type: 'streak_updated', data: { streakDays: 14 } }
    ])
  }

  const resetProgress = () => {
    // This would reset achievement progress in a real implementation
    achievementHook.refreshAchievements()
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-4xl font-bold mb-4 flex items-center justify-center gap-3">
            <Trophy className="h-8 w-8 text-yellow-500" />
            EcoQuest Achievement System Demo
          </h1>
          <p className="text-lg text-gray-600 mb-6">
            Experience the gamified achievement system that motivates users to save energy
          </p>
          <div className="flex items-center justify-center gap-4">
            <Badge variant="outline" className="px-4 py-2">
              User: {mockUser.displayName} (Level {mockUser.profile.level})
            </Badge>
            <Badge variant="outline" className="px-4 py-2">
              {achievementHook.getStats().completed} Achievements Unlocked
            </Badge>
          </div>
        </div>

        <Tabs defaultValue="demo" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="demo" className="flex items-center gap-2">
              <Play className="h-4 w-4" />
              Interactive Demo
            </TabsTrigger>
            <TabsTrigger value="achievements" className="flex items-center gap-2">
              <Trophy className="h-4 w-4" />
              All Achievements
            </TabsTrigger>
            <TabsTrigger value="stats" className="flex items-center gap-2">
              <Target className="h-4 w-4" />
              Statistics
            </TabsTrigger>
          </TabsList>

          {/* Interactive Demo */}
          <TabsContent value="demo" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Play className="h-5 w-5" />
                    Trigger Actions
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-gray-600 mb-4">
                    Click these buttons to simulate different user actions and see achievements unlock in real-time!
                  </p>
                  
                  <div className="grid gap-3">
                    <Button onClick={simulateQuestComplete} className="flex items-center gap-2">
                      <Target className="h-4 w-4" />
                      Complete Quest
                    </Button>
                    
                    <Button onClick={simulateEnergyUpdate} variant="outline" className="flex items-center gap-2">
                      <Zap className="h-4 w-4" />
                      Save Energy
                    </Button>
                    
                    <Button onClick={simulateDeviceUse} variant="outline" className="flex items-center gap-2">
                      <Home className="h-4 w-4" />
                      Use Smart Device
                    </Button>
                    
                    <Button onClick={simulateSceneActivation} variant="outline" className="flex items-center gap-2">
                      <Lightbulb className="h-4 w-4" />
                      Activate Scene
                    </Button>
                    
                    <Button onClick={simulateStreakUpdate} variant="outline" className="flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      Update Streak
                    </Button>
                    
                    <div className="flex gap-2">
                      <Button onClick={batchSimulation} className="flex-1 flex items-center gap-2">
                        <Star className="h-4 w-4" />
                        Batch Actions
                      </Button>
                      
                      <Button onClick={resetProgress} variant="outline" className="flex items-center gap-2">
                        <RotateCcw className="h-4 w-4" />
                        Reset
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Trophy className="h-5 w-5" />
                    Quick Stats
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4">
                    <div className="flex justify-between items-center p-3 bg-yellow-50 rounded-lg">
                      <span className="font-medium">Achievements Unlocked</span>
                      <span className="text-2xl font-bold text-yellow-600">
                        {achievementHook.getStats().completed}
                      </span>
                    </div>
                    
                    <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                      <span className="font-medium">Badges Earned</span>
                      <span className="text-2xl font-bold text-blue-600">
                        {achievementHook.getStats().badgesEarned}
                      </span>
                    </div>
                    
                    <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                      <span className="font-medium">Total XP</span>
                      <span className="text-2xl font-bold text-green-600">
                        {achievementHook.getStats().totalXP.toLocaleString()}
                      </span>
                    </div>
                    
                    <div className="flex justify-between items-center p-3 bg-purple-50 rounded-lg">
                      <span className="font-medium">Completion Rate</span>
                      <span className="text-2xl font-bold text-purple-600">
                        {achievementHook.getStats().completionRate.toFixed(0)}%
                      </span>
                    </div>
                  </div>

                  {/* Near Completion */}
                  <div className="mt-6">
                    <h4 className="font-semibold mb-3">Close to Unlocking:</h4>
                    {achievementHook.getNearCompletion(70).slice(0, 3).map(achievement => (
                      <div key={achievement.id} className="flex items-center justify-between py-2 border-b last:border-0">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{achievement.icon}</span>
                          <span className="text-sm font-medium">{achievement.name}</span>
                        </div>
                        <span className="text-sm text-gray-500">
                          {Math.round(achievement.progress.percentage)}%
                        </span>
                      </div>
                    ))}
                    {achievementHook.getNearCompletion(70).length === 0 && (
                      <p className="text-sm text-gray-500">No achievements near completion</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>How It Works</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                  <div className="text-center p-4 border rounded-lg">
                    <Target className="h-8 w-8 mx-auto mb-2 text-purple-500" />
                    <h3 className="font-semibold mb-1">Complete Quests</h3>
                    <p className="text-xs text-gray-600">Finish energy-saving challenges</p>
                  </div>
                  
                  <div className="text-center p-4 border rounded-lg">
                    <Zap className="h-8 w-8 mx-auto mb-2 text-yellow-500" />
                    <h3 className="font-semibold mb-1">Save Energy</h3>
                    <p className="text-xs text-gray-600">Reduce consumption and CO₂</p>
                  </div>
                  
                  <div className="text-center p-4 border rounded-lg">
                    <Home className="h-8 w-8 mx-auto mb-2 text-blue-500" />
                    <h3 className="font-semibold mb-1">Use Smart Devices</h3>
                    <p className="text-xs text-gray-600">Control home automation</p>
                  </div>
                  
                  <div className="text-center p-4 border rounded-lg">
                    <Trophy className="h-8 w-8 mx-auto mb-2 text-green-500" />
                    <h3 className="font-semibold mb-1">Unlock Achievements</h3>
                    <p className="text-xs text-gray-600">Earn XP, points, and badges</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* All Achievements */}
          <TabsContent value="achievements" className="space-y-6">
            {achievementHook.isLoading ? (
              <div className="flex items-center justify-center py-16">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
              </div>
            ) : achievementHook.error ? (
              <div className="text-center py-16">
                <p className="text-red-600 mb-4">Failed to load achievements</p>
                <Button onClick={achievementHook.refreshAchievements}>
                  Try Again
                </Button>
              </div>
            ) : (
              <AchievementDisplay
                userId={mockUser.id}
                achievements={achievementHook.achievements}
                badges={achievementHook.badges}
                onAchievementClick={(achievement) => {
                  console.log('Achievement clicked:', achievement.name)
                }}
              />
            )}
          </TabsContent>

          {/* Statistics */}
          <TabsContent value="stats" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              <Card>
                <CardHeader>
                  <CardTitle>Achievement Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {Object.entries(achievementHook.getStats().rarityBreakdown).map(([rarity, count]) => (
                      <div key={rarity} className="flex justify-between items-center">
                        <span className="capitalize">{rarity}</span>
                        <Badge variant="outline">{count}</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Category Progress</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {[
                      { category: 'energy_master', icon: Zap, name: 'Energy Master' },
                      { category: 'milestone', icon: Target, name: 'Milestones' },
                      { category: 'tech_guru', icon: Cpu, name: 'Tech Guru' },
                      { category: 'green_champion', icon: Leaf, name: 'Green Champion' }
                    ].map(({ category, icon: Icon, name }) => {
                      const categoryAchievements = achievementHook.getByCategory(category as any)
                      const completed = categoryAchievements.filter(a => a.status === 'completed').length
                      return (
                        <div key={category} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Icon className="h-4 w-4" />
                            <span className="text-sm">{name}</span>
                          </div>
                          <span className="text-sm font-medium">{completed}/{categoryAchievements.length}</span>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recent Activity</CardTitle>
                </CardHeader>
                <CardContent>
                  {achievementHook.recentUnlocks.length > 0 ? (
                    <div className="space-y-2">
                      {achievementHook.recentUnlocks.slice(0, 5).map((achievement) => (
                        <div key={achievement.id} className="flex items-center gap-2 text-sm">
                          <span className="text-lg">{achievement.icon}</span>
                          <span className="flex-1 truncate">{achievement.name}</span>
                          <Badge variant="secondary" size="sm">New!</Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500">No recent unlocks</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* Achievement Notifications */}
        {currentNotification && (
          <AchievementNotification
            achievement={currentNotification.achievement}
            onClose={() => {
              currentNotification.onClose()
              setCurrentNotification(null)
            }}
            autoCloseDelay={10000} // Longer for demo
          />
        )}
      </div>
    </div>
  )
}