'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  Home,
  Target,
  Zap,
  Leaf,
  Trophy,
  Settings,
  Activity,
  TrendingUp,
  Users,
  Clock,
  MapPin,
  Thermometer,
  Wind,
  Droplets,
  Sun,
  Eye,
  AlertTriangle,
  CheckCircle,
  Play,
  Pause,
  BarChart3
} from 'lucide-react'
import { Quest, GameUser, WeatherData, SmartMeterReading, AirQualityData, SmartDevice } from '@/types/game'
import { aiQuestIntegrationService } from '@/game/ai-quest-integration'
import { dataSimulationService } from '@/game/data-simulation'
import { homeAutomationControl } from '@/game/home-automation-control'
import { realTimeDeviceUpdates } from '@/game/real-time-device-updates'
import QuestManagementPanel from './QuestManagementPanel'
import AnalyticsDashboard from './AnalyticsDashboard'
import SettingsPanel from './SettingsPanel'
import SmartDeviceCard from '../device-controls/SmartDeviceCard'
import DeviceSceneControls from '../device-controls/DeviceSceneControls'
import CelebrationSystem, { Celebrations } from '../celebrations/CelebrationSystem'
import AchievementNotification, { NotificationQueue } from '../achievements/AchievementNotification'
import { cn } from '@/lib/utils'

interface GameDashboardProps {
  user: GameUser
  className?: string
}

interface DashboardMetrics {
  totalEnergySaved: number
  totalCO2Reduced: number
  totalCostSaved: number
  questsCompleted: number
  currentStreak: number
  efficiency: number
}

export function GameDashboard({ user, className }: GameDashboardProps) {
  const [activeQuests, setActiveQuests] = useState<Quest[]>([])
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null)
  const [energyReading, setEnergyReading] = useState<SmartMeterReading | null>(null)
  const [airQuality, setAirQuality] = useState<AirQualityData | null>(null)
  const [devices, setDevices] = useState<SmartDevice[]>([])
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalEnergySaved: 0,
    totalCO2Reduced: 0,
    totalCostSaved: 0,
    questsCompleted: 0,
    currentStreak: 0,
    efficiency: 0
  })
  const [selectedTab, setSelectedTab] = useState('overview')
  const [isLoading, setIsLoading] = useState(true)
  const [activeNotifications, setActiveNotifications] = useState<any[]>([])
  const [updatedUser, setUpdatedUser] = useState<GameUser>(user)

  useEffect(() => {
    initializeDashboard()
    setupRealTimeUpdates()
    initializeCelebrationSystem()
  }, [user.id])

  const initializeDashboard = async () => {
    setIsLoading(true)
    
    try {
      // Initialize quest generation for user
      await aiQuestIntegrationService.initializeUserQuestGeneration(user)
      
      // Start real-time device updates
      realTimeDeviceUpdates.start()
      
      // Load initial data
      setActiveQuests(aiQuestIntegrationService.getActiveQuestsForUser(user.id))
      setWeatherData(dataSimulationService.getCurrentWeather())
      setEnergyReading(dataSimulationService.getCurrentEnergyReading())
      setAirQuality(dataSimulationService.getCurrentAirQuality())
      setDevices(homeAutomationControl.getDevices())
      
      // Calculate initial metrics
      updateMetrics()
      
    } catch (error) {
      console.error('Error initializing dashboard:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const setupRealTimeUpdates = () => {
    // Subscribe to weather updates
    const weatherSub = dataSimulationService.subscribeToWeatherData((weather) => {
      setWeatherData(weather)
    })

    // Subscribe to energy updates
    const energySub = dataSimulationService.subscribeToSmartMeterData((reading) => {
      setEnergyReading(reading)
      updateMetrics()
    })

    // Subscribe to air quality updates
    const airSub = dataSimulationService.subscribeToAirQualityData((air) => {
      setAirQuality(air)
    })

    // Subscribe to device updates
    const deviceSub = realTimeDeviceUpdates.subscribeToAllDevices(() => {
      setDevices(homeAutomationControl.getDevices())
      updateMetrics()
    })

    // Periodic quest updates
    const questInterval = setInterval(() => {
      setActiveQuests(aiQuestIntegrationService.getActiveQuestsForUser(user.id))
      updateMetrics()
    }, 10000) // Update every 10 seconds

    return () => {
      weatherSub()
      energySub()
      airSub()
      realTimeDeviceUpdates.unsubscribe(deviceSub)
      clearInterval(questInterval)
    }
  }

  const updateMetrics = () => {
    // Calculate total impact from devices
    const totalImpact = homeAutomationControl.getTotalEnergyImpact()
    
    // Get device metrics for additional data
    const deviceMetrics = realTimeDeviceUpdates.getDeviceMetrics()
    const todaysSavings = deviceMetrics.reduce((sum, metric) => 
      sum + metric.metrics.costSavedToday, 0
    )

    const completedQuests = activeQuests.filter(q => q.status === 'completed').length
    const previousCompleted = metrics.questsCompleted
    
    const avgEfficiency = deviceMetrics.length > 0 
      ? deviceMetrics.reduce((sum, metric) => sum + metric.metrics.efficiency, 0) / deviceMetrics.length
      : 80

    const newMetrics = {
      totalEnergySaved: totalImpact.estimatedSavings + (Math.random() * 10), // Add some realistic variation
      totalCO2Reduced: totalImpact.co2Reduction + (Math.random() * 5),
      totalCostSaved: totalImpact.costSavings + todaysSavings,
      questsCompleted: completedQuests,
      currentStreak: user.profile?.streak?.current || 0,
      efficiency: avgEfficiency
    }
    
    // Check for new quest completions and trigger celebrations
    if (completedQuests > previousCompleted && completedQuests > 0) {
      const newlyCompleted = activeQuests.filter(q => q.status === 'completed').slice(-1)[0]
      if (newlyCompleted) {
        Celebrations.questComplete(newlyCompleted, {
          xp: newlyCompleted.rewards.xp,
          points: newlyCompleted.rewards.points,
          currency: newlyCompleted.rewards.currency
        })
      }
    }
    
    // Check for level up (simplified logic)
    const newLevel = Math.floor(newMetrics.totalEnergySaved / 10) + 1
    const currentLevel = Math.floor(metrics.totalEnergySaved / 10) + 1
    if (newLevel > currentLevel && newLevel > 1) {
      Celebrations.levelUp(newLevel, {
        xp: 100,
        points: 50,
        currency: 25
      })
    }
    
    // Check for efficiency milestones
    if (newMetrics.efficiency >= 90 && metrics.efficiency < 90) {
      Celebrations.milestoneReached(
        { title: 'Energy Master', description: 'Achieved 90% efficiency!' },
        { xp: 50, points: 25, currency: 15 }
      )
    }

    setMetrics(newMetrics)
  }
  
  const initializeCelebrationSystem = () => {
    // Set up notification queue
    const notificationQueue = NotificationQueue.getInstance()
    notificationQueue.setNotificationHandler((achievement, onClose) => {
      setActiveNotifications(prev => [...prev, { achievement, onClose, id: Date.now() }])
    })
    
    // Welcome celebration for first-time users
    if (user.profile.level === 1 && metrics.questsCompleted === 0) {
      setTimeout(() => {
        Celebrations.milestoneReached(
          { title: 'Welcome to EcoQuest!', description: 'Start your journey to become an Eco-Warrior!' },
          { xp: 10, points: 5, currency: 5 }
        )
      }, 2000)
    }
  }
  
  const handleUserUpdate = (newUser: GameUser) => {
    setUpdatedUser(newUser)
    // You could also sync this with a backend here
    console.log('User updated:', newUser)
  }
  
  const removeNotification = (notificationId: number) => {
    setActiveNotifications(prev => prev.filter(n => n.id !== notificationId))
  }

  const getWeatherIcon = (condition: string) => {
    switch (condition.toLowerCase()) {
      case 'sunny':
      case 'clear': return <Sun className="h-5 w-5 text-yellow-500" />
      case 'cloudy': return <Wind className="h-5 w-5 text-gray-500" />
      case 'rainy': return <Droplets className="h-5 w-5 text-blue-500" />
      default: return <Sun className="h-5 w-5 text-yellow-500" />
    }
  }

  const getAirQualityColor = (level: string) => {
    switch (level) {
      case 'good': return 'text-green-600 bg-green-50'
      case 'moderate': return 'text-yellow-600 bg-yellow-50'
      case 'unhealthy_sensitive': return 'text-orange-600 bg-orange-50'
      case 'unhealthy': return 'text-red-600 bg-red-50'
      case 'very_unhealthy': return 'text-red-800 bg-red-100'
      default: return 'text-gray-600 bg-gray-50'
    }
  }

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Hero Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <Leaf className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-green-600">
                  {metrics.totalEnergySaved.toFixed(1)}
                </div>
                <div className="text-sm text-muted-foreground">kWh Saved</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <TrendingUp className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-blue-600">
                  ₹{metrics.totalCostSaved.toFixed(0)}
                </div>
                <div className="text-sm text-muted-foreground">Cost Saved</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Trophy className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-purple-600">
                  {metrics.questsCompleted}
                </div>
                <div className="text-sm text-muted-foreground">Quests Done</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-100 rounded-lg">
                <Activity className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-orange-600">
                  {metrics.efficiency.toFixed(0)}%
                </div>
                <div className="text-sm text-muted-foreground">Efficiency</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Environmental Conditions */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              Weather - Visakhapatnam
            </CardTitle>
          </CardHeader>
          <CardContent>
            {weatherData ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {getWeatherIcon(weatherData.current.condition)}
                    <span className="font-medium">{weatherData.current.condition}</span>
                  </div>
                  <span className="text-2xl font-bold">{weatherData.current.temperature}°C</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="flex items-center gap-1">
                    <Droplets className="h-3 w-3 text-blue-500" />
                    <span>{weatherData.current.humidity}% humidity</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Wind className="h-3 w-3 text-gray-500" />
                    <span>{weatherData.current.windSpeed} km/h</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">Loading weather...</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Zap className="h-4 w-4" />
              Energy Consumption
            </CardTitle>
          </CardHeader>
          <CardContent>
            {energyReading ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-medium">Current Usage</span>
                  <span className="text-2xl font-bold">{energyReading.powerConsumption}W</span>
                </div>
                <Progress value={energyReading.efficiency} className="h-2" />
                <div className="text-sm text-muted-foreground">
                  {energyReading.efficiency}% efficiency
                </div>
                <div className="text-xs text-muted-foreground">
                  Cost: ₹{energyReading.cost.toFixed(2)}/hr
                </div>
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">Loading energy data...</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Eye className="h-4 w-4" />
              Air Quality
            </CardTitle>
          </CardHeader>
          <CardContent>
            {airQuality ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-medium">AQI Level</span>
                  <Badge className={cn("text-xs", getAirQualityColor(airQuality.level))}>
                    {airQuality.level.replace('_', ' ')}
                  </Badge>
                </div>
                <div className="text-2xl font-bold">{airQuality.aqi}</div>
                <div className="text-sm text-muted-foreground">
                  PM2.5: {airQuality.pollutants.pm25} μg/m³
                </div>
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">Loading air quality...</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Active Quests Preview */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Active Quests ({activeQuests.length})
            </CardTitle>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setSelectedTab('quests')}
            >
              View All
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {activeQuests.slice(0, 3).map((quest) => (
              <div key={quest.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="space-y-1">
                  <div className="font-medium">{quest.title}</div>
                  <div className="text-sm text-muted-foreground">
                    {quest.objectives.filter(obj => obj.completed).length}/{quest.objectives.length} objectives
                  </div>
                </div>
                <div className="text-right space-y-1">
                  <Progress value={quest.progress.percentage} className="w-20 h-2" />
                  <div className="text-xs text-muted-foreground">
                    {quest.progress.percentage.toFixed(0)}%
                  </div>
                </div>
              </div>
            ))}
            {activeQuests.length === 0 && (
              <div className="text-center py-6 text-muted-foreground">
                <Target className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <div>No active quests</div>
                <div className="text-xs">New quests will appear automatically</div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )

  if (isLoading) {
    return (
      <div className={cn("flex items-center justify-center min-h-96", className)}>
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto" />
          <div className="text-lg font-medium">Initializing EcoQuest...</div>
          <div className="text-sm text-muted-foreground">
            Setting up your smart home and generating quests
          </div>
        </div>
      </div>
    )
  }

  return (
    <CelebrationSystem>
      <div className={cn("space-y-6", className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <div className="p-2 bg-gradient-to-r from-green-500 to-blue-500 rounded-lg text-white">
              <Home className="h-6 w-6" />
            </div>
            EcoQuest Dashboard
          </h1>
          <p className="text-muted-foreground">
            Welcome back, {user.username}! Level {user.profile.level} Eco-Warrior
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="flex items-center gap-1">
            <Trophy className="h-3 w-3" />
            {user.profile.totalPoints} points
          </Badge>
          <Badge variant="outline" className="flex items-center gap-1">
            <TrendingUp className="h-3 w-3" />
            Level {user.profile.level}
          </Badge>
        </div>
      </div>

      {/* Main Dashboard Tabs */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview" className="flex items-center gap-2">
            <Home className="h-4 w-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="quests" className="flex items-center gap-2">
            <Target className="h-4 w-4" />
            Quests
          </TabsTrigger>
          <TabsTrigger value="devices" className="flex items-center gap-2">
            <Zap className="h-4 w-4" />
            Devices
          </TabsTrigger>
          <TabsTrigger value="analytics" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Analytics
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {renderOverview()}
        </TabsContent>

        <TabsContent value="quests" className="space-y-6">
          <QuestManagementPanel 
            user={user} 
            quests={activeQuests}
                    onQuestUpdate={(questId, progress) => {
                      console.log(`Quest ${questId} updated:`, progress)
                      
                      // Check for quest completion and trigger celebration
                      const quest = activeQuests.find(q => q.id === questId)
                      if (quest && progress.completed && quest.status !== 'completed') {
                        Celebrations.questComplete(quest, {
                          xp: quest.rewards.xp,
                          points: quest.rewards.points,
                          currency: quest.rewards.currency
                        })
                      }
                      
                      // Refresh quests after update
                      setActiveQuests(aiQuestIntegrationService.getActiveQuestsForUser(user.id))
                      updateMetrics()
                    }}
          />
        </TabsContent>

        <TabsContent value="devices" className="space-y-6">
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold flex items-center gap-2">
                  <Zap className="h-6 w-6" />
                  Device Controls
                </h2>
                <p className="text-muted-foreground">
                  {devices.length} devices • Control your smart home and earn quest rewards
                </p>
              </div>
            </div>
            
            {/* Device Scene Controls */}
            <DeviceSceneControls 
              scenes={homeAutomationControl.getScenes()}
              userId={user.id}
              onSceneActivated={(sceneId) => {
                console.log(`Scene ${sceneId} activated`)
                // Refresh metrics
                updateMetrics()
              }}
            />
            
            {/* Individual Device Cards */}
            <div>
              <h3 className="text-lg font-semibold mb-4">Individual Device Controls</h3>
              <div className="grid gap-4 md:grid-cols-2">
                {devices.map(device => (
                  <SmartDeviceCard
                    key={device.id}
                    device={device}
                    userId={user.id}
                    onDeviceAction={(deviceId, action) => {
                      console.log(`Device ${deviceId} action:`, action)
                      
                      // Trigger small celebration for efficient device actions
                      if (action.type === 'optimize' || action.energySaved > 5) {
                        Celebrations.badgeEarned('Energy Saver')
                      }
                      
                      // Refresh metrics and quest progress
                      updateMetrics()
                      setActiveQuests(aiQuestIntegrationService.getActiveQuestsForUser(user.id))
                    }}
                    showEnergyImpact={true}
                    interactive={true}
                  />
                ))}
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <AnalyticsDashboard user={user} />
        </TabsContent>

        <TabsContent value="settings" className="space-y-6">
          <SettingsPanel 
            user={updatedUser} 
            onUserUpdate={handleUserUpdate}
          />
        </TabsContent>
      </Tabs>
      </div>
      
      {/* Achievement Notifications */}
      {activeNotifications.map((notification, index) => (
        <AchievementNotification
          key={notification.id}
          achievement={notification.achievement}
          onClose={() => {
            notification.onClose()
            removeNotification(notification.id)
          }}
          autoCloseDelay={6000}
          className={`${index > 0 ? `mt-${index * 20}` : ''}`}
        />
      ))}
    </CelebrationSystem>
  )
}

export default GameDashboard