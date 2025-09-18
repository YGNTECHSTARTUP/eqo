'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useDashboard, useDemoLogin } from '@/hooks/useApiData'
import { 
  Zap, 
  Home, 
  Trophy, 
  Target, 
  Settings,
  Bell,
  User,
  ChevronRight,
  Activity,
  Leaf,
  Bolt,
  Star,
  TrendingUp,
  TrendingDown,
  Thermometer,
  Wind,
  Sun,
  Cloud,
  Droplets,
  Power,
  Lightbulb,
  Wifi,
  Shield,
  Award,
  Crown
} from 'lucide-react'
import { formatNumber, formatEnergy, formatCurrency, formatPercentage } from '@/lib/utils'

export default function GameDashboard() {
  const { data: dashboardData, loading, error, refetch } = useDashboard()
  const { loginAsDemo } = useDemoLogin()

  // Extract data from dashboard response
  const user = dashboardData?.user
  const currentQuests = dashboardData?.quests?.filter(q => q.status === 'active') || []
  const energyData = dashboardData?.energyData
  const liveMetrics = dashboardData?.liveMetrics
  
  const [currentTime, setCurrentTime] = useState(new Date())
  const [activeTab, setActiveTab] = useState('overview')
  const [celebrationActive, setCelebrationActive] = useState(false)

  // Update time every second
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  // Auto-login demo user if not authenticated
  useEffect(() => {
    if (error && error.includes('Unauthorized')) {
      loginAsDemo()
        .then(() => {
          console.log('Demo user logged in successfully')
          refetch() // Refresh dashboard data
        })
        .catch(err => console.error('Demo login failed:', err))
    }
  }, [error, loginAsDemo, refetch])

  // Handle quest completion
  const handleQuestClick = (questId: string) => {
    // For demo purposes, show celebration
    setCelebrationActive(true)
    setTimeout(() => setCelebrationActive(false), 3000)
  }

  // Loading state
  if (loading || !dashboardData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-emerald-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-16 h-16 border-4 border-green-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <h2 className="text-2xl font-heading text-gray-700">Loading your eco-adventure...</h2>
          {error && (
            <p className="text-red-600 mt-2 text-sm">
              {error.includes('Unauthorized') ? 'Logging in with demo account...' : error}
            </p>
          )}
        </div>
      </div>
    )
  }

  // Error state (non-auth errors)
  if (error && !error.includes('Unauthorized')) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-emerald-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <h2 className="text-2xl font-heading text-red-700 mb-2">Oops! Something went wrong</h2>
          <p className="text-red-600 mb-4">{error}</p>
          <Button onClick={() => refetch()} variant="outline">
            Try Again
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-emerald-50 relative">
      {/* Celebration Overlay */}
      <AnimatePresence>
        {celebrationActive && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          >
            <motion.div
              initial={{ y: -50 }}
              animate={{ y: 0 }}
              className="bg-white rounded-2xl p-12 text-center shadow-2xl max-w-md mx-4"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.3 }}
                className="text-6xl mb-6"
              >
                🎉
              </motion.div>
              <h3 className="text-3xl font-heading font-bold text-gradient mb-4">Quest Completed!</h3>
              <p className="text-gray-600 mb-6">You've earned 500 points and unlocked a new achievement!</p>
              <Button 
                onClick={() => setCelebrationActive(false)}
                variant="legendary"
                size="lg"
              >
                <Star className="mr-2 h-5 w-5" />
                Awesome!
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-green-200/50 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center text-white text-xl font-bold">
                  ⚡
                </div>
                <div>
                  <h1 className="text-xl font-heading font-bold text-gradient">EcoQuest RPG</h1>
                  <p className="text-sm text-gray-600">{currentTime.toLocaleTimeString()}</p>
                </div>
              </div>

              {/* Navigation Tabs */}
              <nav className="hidden md:flex items-center gap-2 bg-gray-100 rounded-lg p-1">
                {[
                  { id: 'overview', name: 'Overview', icon: Home },
                  { id: 'quests', name: 'Quests', icon: Target },
                  { id: 'devices', name: 'Devices', icon: Zap },
                  { id: 'achievements', name: 'Achievements', icon: Trophy }
                ].map(tab => {
                  const Icon = tab.icon
                  return (
                    <Button
                      key={tab.id}
                      variant={activeTab === tab.id ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => setActiveTab(tab.id)}
                      className="flex items-center gap-2"
                    >
                      <Icon className="h-4 w-4" />
                      {tab.name}
                    </Button>
                  )
                })}
              </nav>
            </div>

            {/* User Info */}
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm">
                <Bell className="h-4 w-4 mr-2" />
                3
              </Button>
              
              <div className="flex items-center gap-3 bg-white/60 rounded-lg px-4 py-2">
                <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg flex items-center justify-center text-white text-sm font-bold">
                  {user.avatar.icon}
                </div>
                <div>
                  <p className="font-semibold text-sm">{user.username}</p>
                  <p className="text-xs text-gray-600">Level {user.profile.level} • {user.profile.title}</p>
                </div>
                <Button variant="ghost" size="sm">
                  <Settings className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column - Live Metrics */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* Hero Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
              >
                <Card className="bg-gradient-to-br from-green-500 to-emerald-600 text-white border-0 shadow-lg">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Activity className="h-5 w-5" />
                        <span className="text-sm font-medium">Live Power</span>
                      </div>
                      <div className="text-right">
                        <TrendingDown className="h-4 w-4 text-green-200" />
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="text-3xl font-bold">
                        {formatNumber(liveMetrics?.currentPower || 0)}W
                      </div>
                      <p className="text-green-100 text-sm">Real-time consumption</p>
                      <div className="w-full bg-green-400/30 rounded-full h-2">
                        <div className="bg-white h-2 rounded-full" style={{width: '65%'}}></div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1 }}
              >
                <Card className="bg-gradient-to-br from-blue-500 to-cyan-600 text-white border-0 shadow-lg">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Bolt className="h-5 w-5" />
                        <span className="text-sm font-medium">Efficiency</span>
                      </div>
                      <div className="text-right">
                        <TrendingUp className="h-4 w-4 text-blue-200" />
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="text-3xl font-bold">
                        {formatPercentage(liveMetrics?.efficiency || 0)}
                      </div>
                      <p className="text-blue-100 text-sm">Device efficiency avg</p>
                      <div className="w-full bg-blue-400/30 rounded-full h-2">
                        <div className="bg-white h-2 rounded-full" style={{width: `${liveMetrics?.efficiency || 0}%`}}></div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
              >
                <Card className="bg-gradient-to-br from-yellow-500 to-orange-600 text-white border-0 shadow-lg">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Star className="h-5 w-5" />
                        <span className="text-sm font-medium">Savings</span>
                      </div>
                      <div className="text-right">
                        <TrendingUp className="h-4 w-4 text-yellow-200" />
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="text-3xl font-bold">
                        {formatCurrency(liveMetrics?.todaysSavings || 0)}
                      </div>
                      <p className="text-yellow-100 text-sm">Today's savings</p>
                      <div className="flex items-center gap-2 text-sm">
                        <Crown className="h-4 w-4" />
                        <span>{liveMetrics?.streak || 0} day streak!</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </div>

            {/* Active Quests */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
            >
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Target className="h-5 w-5 text-blue-500" />
                        Active Quests
                      </CardTitle>
                      <CardDescription>Your current energy-saving missions</CardDescription>
                    </div>
                    <Button variant="outline" size="sm">
                      <ChevronRight className="h-4 w-4" />
                      View All
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {currentQuests.slice(0, 3).map((quest, index) => {
                      const timeLeft = quest.expiresAt 
                        ? Math.max(0, Math.floor((new Date(quest.expiresAt).getTime() - Date.now()) / (1000 * 60))) 
                        : null;
                      const timeLeftText = timeLeft 
                        ? timeLeft > 60 
                          ? `${Math.floor(timeLeft / 60)}h ${timeLeft % 60}m` 
                          : `${timeLeft}m`
                        : 'No deadline';
                      
                      return (
                        <motion.div
                          key={quest.id}
                          className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg p-4 border border-gray-200 hover:shadow-md transition-all cursor-pointer"
                          whileHover={{ scale: 1.02 }}
                          onClick={() => handleQuestClick(quest.id)}
                        >
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <h4 className="font-semibold text-gray-900">{quest.title}</h4>
                                <span className={`px-2 py-1 rounded text-xs font-medium ${
                                  quest.difficulty === 'easy' ? 'bg-green-100 text-green-700' :
                                  quest.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                                  quest.difficulty === 'hard' ? 'bg-red-100 text-red-700' :
                                  'bg-purple-100 text-purple-700'
                                }`}>
                                  {quest.difficulty}
                                </span>
                              </div>
                              <p className="text-sm text-gray-600 mb-2">{quest.description}</p>
                              <div className="flex items-center gap-4 text-sm">
                                <div className="flex items-center gap-1 text-yellow-600">
                                  <Star className="h-4 w-4" />
                                  <span>{quest.rewards?.points || 0} points</span>
                                </div>
                                <div className="flex items-center gap-1 text-blue-600">
                                  <Activity className="h-4 w-4" />
                                  <span>{timeLeftText} left</span>
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-gray-600">Progress</span>
                              <span className="font-medium">{Math.round(quest.progress?.percentage || 0)}%</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                              <motion.div
                                className="h-full bg-gradient-to-r from-green-500 to-emerald-500 rounded-full"
                                initial={{ width: 0 }}
                                animate={{ width: `${quest.progress?.percentage || 0}%` }}
                                transition={{ duration: 1, delay: index * 0.1 }}
                              />
                            </div>
                          </div>
                        </motion.div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Smart Devices */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Zap className="h-5 w-5 text-yellow-500" />
                    Smart Devices
                  </CardTitle>
                  <CardDescription>Control your connected devices</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {(dashboardData?.devices || []).slice(0, 4).map((device, index) => {
                      // Get appropriate icon based on device type
                      const getDeviceIcon = (type: string) => {
                        switch (type.toLowerCase()) {
                          case 'thermostat': return Thermometer
                          case 'light': return Lightbulb
                          case 'plug': return Power
                          case 'fan': return Wind
                          case 'camera': return Shield
                          default: return Zap
                        }
                      }
                      
                      const Icon = getDeviceIcon(device.type)
                      const isOnline = device.isOnline
                      
                      return (
                        <motion.div
                          key={device.id}
                          className="bg-white border-2 border-gray-100 rounded-lg p-4 text-center hover:border-green-300 transition-colors cursor-pointer"
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          <div className={`inline-flex items-center justify-center w-12 h-12 rounded-full mb-3 ${
                            isOnline ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'
                          }`}>
                            <Icon className="h-6 w-6" />
                          </div>
                          <h4 className="font-medium text-sm mb-1">{device.name}</h4>
                          <p className="text-xs text-gray-600 mb-1">{Math.round(device.powerConsumption)}W</p>
                          <p className="text-xs text-gray-500 mb-2">{device.room}</p>
                          <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            isOnline ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                          }`}>
                            <div className={`w-2 h-2 rounded-full mr-1 ${
                              isOnline ? 'bg-green-500' : 'bg-gray-400'
                            }`}></div>
                            {isOnline ? 'Online' : 'Offline'}
                          </div>
                        </motion.div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Right Column - User Profile & Weather */}
          <div className="space-y-6">
            
            {/* User Profile Card */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.5 }}
            >
              <Card className="bg-gradient-to-br from-purple-500 to-pink-600 text-white border-0">
                <CardHeader className="text-center">
                  <div className="w-20 h-20 bg-white/20 rounded-full mx-auto mb-4 flex items-center justify-center text-4xl">
                    {user.avatar.icon}
                  </div>
                  <CardTitle className="text-2xl">{user.username}</CardTitle>
                  <CardDescription className="text-white/80">
                    {user.profile.title} • Level {user.profile.level}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span>XP Progress</span>
                      <span>{user.profile.currentXP}/{user.profile.currentXP + user.profile.xpToNextLevel}</span>
                    </div>
                    <div className="w-full bg-white/20 rounded-full h-3">
                      <div 
                        className="bg-white h-3 rounded-full" 
                        style={{width: `${(user.profile.currentXP / (user.profile.currentXP + user.profile.xpToNextLevel)) * 100}%`}}
                      ></div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 text-center">
                    <div>
                      <div className="text-2xl font-bold">{formatNumber(user.stats.totalPoints)}</div>
                      <div className="text-xs text-white/80">Total Points</div>
                    </div>
                    <div>
                      <div className="text-2xl font-bold">{user.stats.questsCompleted}</div>
                      <div className="text-xs text-white/80">Quests Done</div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/20">
                    <div className="flex items-center justify-between text-sm">
                      <span>Energy Saved</span>
                      <span className="font-semibold">{formatEnergy(user.stats.energySaved)}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span>CO₂ Reduced</span>
                      <span className="font-semibold">{user.stats.co2Reduced} kg</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span>Money Saved</span>
                      <span className="font-semibold">{formatCurrency(user.stats.moneySaved)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Weather & Environment */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.6 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Sun className="h-5 w-5 text-yellow-500" />
                    Visakhapatnam Today
                  </CardTitle>
                  <CardDescription>Environmental conditions affecting your quests</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
                        <Sun className="h-6 w-6 text-yellow-600" />
                      </div>
                      <div>
                        <div className="text-2xl font-bold">{liveMetrics?.weatherTemp || 28}°C</div>
                        <div className="text-sm text-gray-600 capitalize">{liveMetrics?.weatherCondition || 'sunny'}</div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <Wind className="h-4 w-4 text-blue-500" />
                        <span>Wind</span>
                      </div>
                      <span>12 km/h</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <Droplets className="h-4 w-4 text-blue-500" />
                        <span>Humidity</span>
                      </div>
                      <span>65%</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <Leaf className="h-4 w-4 text-green-500" />
                        <span>Air Quality</span>
                      </div>
                      <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs font-medium">
                        {(liveMetrics?.airQuality || 'good').toUpperCase()}
                      </span>
                    </div>
                  </div>

                  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <div className="flex items-start gap-2">
                      <Lightbulb className="h-4 w-4 text-green-600 mt-0.5" />
                      <div className="text-sm">
                        <p className="font-medium text-green-800">Perfect conditions for solar!</p>
                        <p className="text-green-700 text-xs">Consider running energy-intensive tasks now.</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Recent Achievements */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.7 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Trophy className="h-5 w-5 text-yellow-500" />
                    Recent Achievements
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {[
                      { name: 'Energy Saver', icon: '🌱', rarity: 'common', timeAgo: '2 hours ago' },
                      { name: 'Smart Controller', icon: '🎛️', rarity: 'rare', timeAgo: '1 day ago' },
                      { name: 'Eco Warrior', icon: '⚡', rarity: 'epic', timeAgo: '3 days ago' }
                    ].map((achievement, index) => (
                      <motion.div
                        key={achievement.name}
                        className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 transition-colors"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.8 + index * 0.1 }}
                      >
                        <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
                          <span className="text-lg">{achievement.icon}</span>
                        </div>
                        <div className="flex-1">
                          <div className="font-medium text-sm">{achievement.name}</div>
                          <div className="text-xs text-gray-600">{achievement.timeAgo}</div>
                        </div>
                        <div className={`px-2 py-1 rounded text-xs font-medium ${
                          achievement.rarity === 'common' ? 'bg-gray-100 text-gray-700' :
                          achievement.rarity === 'rare' ? 'bg-blue-100 text-blue-700' :
                          'bg-purple-100 text-purple-700'
                        }`}>
                          {achievement.rarity}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </main>
    </div>
  )
}