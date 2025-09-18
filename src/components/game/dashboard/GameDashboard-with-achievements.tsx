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
  BarChart3,
  Award
} from 'lucide-react'
import { Quest, GameUser, WeatherData, SmartMeterReading, AirQualityData, SmartDevice } from '@/types/game'
import { aiQuestIntegrationService } from '@/game/ai-quest-integration'
import { dataSimulationService } from '@/game/data-simulation'
import { homeAutomationControl } from '@/game/home-automation-control'
import { realTimeDeviceUpdates } from '@/game/real-time-device-updates'
import { AchievementDisplay } from '@/components/game/achievements/AchievementDisplay'
import { AchievementNotification, NotificationQueue } from '@/components/game/achievements/AchievementNotification'
import { useAchievements } from '@/hooks/useAchievements'
import QuestManagementPanel from './QuestManagementPanel'
import AnalyticsDashboard from './AnalyticsDashboard'
import SmartDeviceCard from '../device-controls/SmartDeviceCard'
import DeviceSceneControls from '../device-controls/DeviceSceneControls'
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

export function GameDashboardWithAchievements({ user, className }: GameDashboardProps) {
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
  const [currentNotification, setCurrentNotification] = useState<any>(null)

  // Achievement system integration
  const achievementHook = useAchievements({ 
    userId: user.id,
    enableRealTimeUpdates: true 
  })

  useEffect(() => {
    initializeDashboard()
    setupRealTimeUpdates()
    
    // Setup achievement notification handler
    const notificationQueue = NotificationQueue.getInstance()
    notificationQueue.setNotificationHandler((achievement, onClose) => {
      setCurrentNotification({ achievement, onClose })
    })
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

    // Subscribe to energy updates with achievement tracking
    const energySub = dataSimulationService.subscribeToSmartMeterData((reading) => {
      setEnergyReading(reading)
      
      // Track energy savings in achievement system
      const energySaved = reading.energySavingsToday || 0
      const co2Reduced = reading.co2Reduction || 0
      
      if (energySaved > 0 || co2Reduced > 0) {
        achievementHook.onEnergyDataUpdate(energySaved, co2Reduced)
      }
      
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
    const avgEfficiency = deviceMetrics.length > 0 
      ? deviceMetrics.reduce((sum, metric) => sum + metric.metrics.efficiency, 0) / deviceMetrics.length
      : 80

    setMetrics({
      totalEnergySaved: totalImpact.estimatedSavings + (Math.random() * 10),
      totalCO2Reduced: totalImpact.co2Reduction + (Math.random() * 5),
      totalCostSaved: totalImpact.costSavings + todaysSavings,
      questsCompleted: completedQuests,
      currentStreak: user.profile?.streak?.current || 0,
      efficiency: avgEfficiency
    })

    // Update streak in achievement system
    if (user.profile?.streak?.current) {
      achievementHook.onStreakUpdated(user.profile.streak.current)
    }
  }

  const handleQuestComplete = (quest: Quest) => {
    // Track quest completion for achievements
    achievementHook.onQuestCompleted(quest)
    
    // Update dashboard metrics
    updateMetrics()
    
    console.log(`📋 Quest completed: ${quest.title}`)
  }

  const handleDeviceAction = (deviceId: string, action: string) => {
    // Track device usage for achievements
    achievementHook.onDeviceUsed()
    
    // Update metrics and quest progress
    updateMetrics()
    setActiveQuests(aiQuestIntegrationService.getActiveQuestsForUser(user.id))
    
    console.log(`🏠 Device ${deviceId} action: ${action}`)
  }

  const handleSceneActivated = (sceneId: string) => {
    // Track scene activation for achievements
    achievementHook.onSceneActivated()
    
    // Refresh metrics
    updateMetrics()
    
    console.log(`🎬 Scene ${sceneId} activated`)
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
                <div className="text-sm text-muted-foreground">Energy Saved</div>
                <div className="text-xl font-bold">{metrics.totalEnergySaved.toFixed(1)} kWh</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Zap className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Cost Savings</div>
                <div className="text-xl font-bold">${metrics.totalCostSaved.toFixed(2)}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Target className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Quests Done</div>
                <div className="text-xl font-bold">{metrics.questsCompleted}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-100 rounded-lg">
                <TrendingUp className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Efficiency</div>
                <div className="text-xl font-bold">{metrics.efficiency.toFixed(0)}%</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Achievement Progress Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5" />
            Achievement Progress
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="text-center p-4 bg-yellow-50 rounded-lg">
              <Trophy className="h-8 w-8 mx-auto mb-2 text-yellow-500" />
              <div className="text-2xl font-bold">{achievementHook.getStats().completed}</div>
              <div className="text-sm text-gray-600">Achievements Unlocked</div>
            </div>
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <Award className="h-8 w-8 mx-auto mb-2 text-blue-500" />
              <div className="text-2xl font-bold">{achievementHook.getStats().badgesEarned}</div>
              <div className="text-sm text-gray-600">Badges Earned</div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <TrendingUp className="h-8 w-8 mx-auto mb-2 text-green-500" />
              <div className="text-2xl font-bold">{achievementHook.getStats().totalXP.toLocaleString()}</div>
              <div className="text-sm text-gray-600">Total XP</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Environmental Conditions */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Weather */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Current Weather
            </CardTitle>
          </CardHeader>
          <CardContent>
            {weatherData ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  {getWeatherIcon(weatherData.condition)}
                  <div>
                    <div className="font-medium capitalize">{weatherData.condition}</div>
                    <div className="text-sm text-muted-foreground">
                      Feels like {weatherData.feelsLike}°F
                    </div>
                  </div>
                  <div className="ml-auto text-2xl font-bold">
                    {weatherData.temperature}°F
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="text-muted-foreground">Humidity</div>
                    <div className="font-medium">{weatherData.humidity}%</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Wind Speed</div>
                    <div className="font-medium">{weatherData.windSpeed} mph</div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-4 text-muted-foreground">
                Loading weather data...
              </div>
            )}
          </CardContent>
        </Card>

        {/* Air Quality */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5" />
              Air Quality
            </CardTitle>
          </CardHeader>
          <CardContent>
            {airQuality ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className={cn(
                      "inline-flex px-2 py-1 rounded-full text-xs font-medium",
                      getAirQualityColor(airQuality.level)
                    )}>
                      {airQuality.level.replace('_', ' ').toUpperCase()}
                    </div>
                    <div className="text-sm text-muted-foreground mt-1">
                      AQI: {airQuality.aqi}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold">{airQuality.aqi}</div>
                    <div className="text-xs text-muted-foreground">AQI</div>
                  </div>
                </div>
                <div className="text-xs text-muted-foreground">
                  Primary pollutant: {airQuality.primaryPollutant}
                </div>
              </div>
            ) : (
              <div className="text-center py-4 text-muted-foreground">
                Loading air quality data...
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Active Quests Preview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Active Quests ({activeQuests.filter(q => q.status === 'active').length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {activeQuests.filter(q => q.status === 'active').slice(0, 3).map(quest => (
              <div key={quest.id} className="flex items-center gap-3 p-3 border rounded-lg">
                <div className="text-2xl">{quest.type === 'energy_saving' ? '⚡' : '🎯'}</div>
                <div className="flex-1 min-w-0">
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
            {activeQuests.filter(q => q.status === 'active').length === 0 && (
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
          {achievementHook.getStats().completed > 0 && (
            <Badge variant="outline" className="flex items-center gap-1">
              <Award className="h-3 w-3" />
              {achievementHook.getStats().completed} achievements
            </Badge>
          )}
        </div>
      </div>

      {/* Main Dashboard Tabs */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-6">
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
          <TabsTrigger value="achievements" className="flex items-center gap-2">
            <Trophy className="h-4 w-4" />
            Achievements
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
              // Refresh quests after update
              setActiveQuests(aiQuestIntegrationService.getActiveQuestsForUser(user.id))
            }}
            onQuestComplete={handleQuestComplete}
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
              onSceneActivated={handleSceneActivated}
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
                    onDeviceAction={handleDeviceAction}
                    showEnergyImpact={true}
                    interactive={true}
                  />
                ))}
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="achievements" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="h-5 w-5" />
                Achievement Progress
              </CardTitle>
            </CardHeader>
            <CardContent>
              {achievementHook.isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
                </div>
              ) : achievementHook.error ? (
                <div className="text-center py-8">
                  <p className="text-red-600 mb-4">Failed to load achievements</p>
                  <Button onClick={achievementHook.refreshAchievements}>
                    Try Again
                  </Button>
                </div>
              ) : (
                <AchievementDisplay
                  userId={user.id}
                  achievements={achievementHook.achievements}
                  badges={achievementHook.badges}
                  onAchievementClick={(achievement) => {
                    console.log('Achievement clicked:', achievement.name)
                  }}
                />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <AnalyticsDashboard user={user} />
        </TabsContent>

        <TabsContent value="settings" className="space-y-6">
          <div className="text-center py-12 text-muted-foreground">
            <Settings className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <div className="text-lg font-medium mb-2">Game Settings</div>
            <div>User preferences and game configuration will be implemented here</div>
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
          autoCloseDelay={8000}
        />
      )}
    </div>
  )
}

export default GameDashboardWithAchievements