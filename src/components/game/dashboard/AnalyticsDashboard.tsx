// Enhanced Analytics Dashboard for EcoQuest RPG
// Energy usage visualization, player impact metrics, and performance insights

import React, { useState, useEffect, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import { 
  TrendingUp, TrendingDown, BarChart3, PieChart, 
  Calendar, Zap, Leaf, DollarSign, Target, Award,
  Activity, Clock, Home, Users, Star, Trophy,
  Filter, Download, Share, RefreshCw
} from 'lucide-react'
import { GameUser } from '@/types/game'
import { dataSimulationService } from '@/game/data-simulation'
import { homeAutomationControl } from '@/game/home-automation-control'
import { realTimeDeviceUpdates } from '@/game/real-time-device-updates'
import { cn } from '@/lib/utils'

interface AnalyticsDashboardProps {
  user: GameUser
  className?: string
}

interface EnergyData {
  date: string
  consumption: number
  savings: number
  cost: number
  co2Reduction: number
}

interface DeviceUsageData {
  deviceName: string
  type: string
  usage: number
  savings: number
  efficiency: number
}

interface QuestPerformanceData {
  category: string
  completed: number
  total: number
  averageTime: number
  successRate: number
}

const MetricCard: React.FC<{
  title: string
  value: string | number
  change?: number
  icon: React.ReactNode
  trend?: 'up' | 'down' | 'neutral'
  description?: string
}> = ({ title, value, change, icon, trend, description }) => {
  const getTrendIcon = () => {
    if (trend === 'up') return <TrendingUp className="w-4 h-4 text-green-500" />
    if (trend === 'down') return <TrendingDown className="w-4 h-4 text-red-500" />
    return null
  }

  const getTrendColor = () => {
    if (trend === 'up') return 'text-green-600'
    if (trend === 'down') return 'text-red-600'
    return 'text-gray-600'
  }

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              {icon}
            </div>
            <div>
              <p className="text-sm text-gray-600">{title}</p>
              <div className="flex items-center gap-2">
                <p className="text-2xl font-bold">{value}</p>
                {change !== undefined && (
                  <div className={cn('flex items-center gap-1 text-sm', getTrendColor())}>
                    {getTrendIcon()}
                    <span>{Math.abs(change)}%</span>
                  </div>
                )}
              </div>
              {description && (
                <p className="text-xs text-gray-500 mt-1">{description}</p>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

const SimpleChart: React.FC<{
  data: { label: string; value: number; color?: string }[]
  type: 'bar' | 'line'
  height?: number
}> = ({ data, type, height = 200 }) => {
  const maxValue = Math.max(...data.map(d => d.value))
  
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-end" style={{ height: `${height}px` }}>
        {data.map((item, index) => {
          const barHeight = (item.value / maxValue) * (height - 40)
          
          return (
            <div key={item.label} className="flex flex-col items-center gap-2">
              <div className="text-xs font-medium">{item.value}</div>
              <div
                className={cn(
                  'w-8 rounded-t transition-all duration-500',
                  item.color || 'bg-blue-500'
                )}
                style={{ height: `${barHeight}px`, minHeight: '4px' }}
              />
              <div className="text-xs text-gray-600 text-center max-w-[60px]">
                {item.label}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

const ProgressRing: React.FC<{
  progress: number
  size?: number
  strokeWidth?: number
  children?: React.ReactNode
}> = ({ progress, size = 120, strokeWidth = 8, children }) => {
  const radius = (size - strokeWidth) / 2
  const circumference = radius * 2 * Math.PI
  const offset = circumference - (progress / 100) * circumference

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="transform -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="transparent"
          className="text-gray-200"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="text-blue-500 transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        {children}
      </div>
    </div>
  )
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  user,
  className
}) => {
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d' | '1y'>('30d')
  const [isLoading, setIsLoading] = useState(true)
  const [energyData, setEnergyData] = useState<EnergyData[]>([])
  const [deviceUsageData, setDeviceUsageData] = useState<DeviceUsageData[]>([])
  const [questData, setQuestData] = useState<QuestPerformanceData[]>([])

  useEffect(() => {
    loadAnalyticsData()
  }, [timeRange, user.id])

  const loadAnalyticsData = async () => {
    setIsLoading(true)
    
    try {
      // Simulate loading analytics data
      const mockEnergyData: EnergyData[] = Array.from({ length: 30 }, (_, i) => {
        const date = new Date()
        date.setDate(date.getDate() - i)
        return {
          date: date.toISOString().split('T')[0],
          consumption: Math.random() * 100 + 50,
          savings: Math.random() * 20 + 5,
          cost: Math.random() * 50 + 20,
          co2Reduction: Math.random() * 10 + 2
        }
      }).reverse()

      const mockDeviceUsage: DeviceUsageData[] = [
        { deviceName: 'Smart Thermostat', type: 'thermostat', usage: 85, savings: 15, efficiency: 92 },
        { deviceName: 'LED Lights', type: 'lights', usage: 60, savings: 25, efficiency: 88 },
        { deviceName: 'Smart Plugs', type: 'plugs', usage: 40, savings: 12, efficiency: 75 },
        { deviceName: 'Smart TV', type: 'entertainment', usage: 35, savings: 8, efficiency: 70 },
        { deviceName: 'Smart AC', type: 'appliance', usage: 90, savings: 20, efficiency: 85 }
      ]

      const mockQuestData: QuestPerformanceData[] = [
        { category: 'Energy Saving', completed: 15, total: 20, averageTime: 2.5, successRate: 75 },
        { category: 'Device Optimization', completed: 8, total: 12, averageTime: 1.8, successRate: 67 },
        { category: 'Environmental Impact', completed: 12, total: 15, averageTime: 3.2, successRate: 80 },
        { category: 'Social Challenge', completed: 5, total: 8, averageTime: 4.1, successRate: 63 },
        { category: 'Learning', completed: 18, total: 22, averageTime: 1.5, successRate: 82 }
      ]

      setEnergyData(mockEnergyData)
      setDeviceUsageData(mockDeviceUsage)
      setQuestData(mockQuestData)
      
    } catch (error) {
      console.error('Failed to load analytics data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const summaryMetrics = useMemo(() => {
    if (!energyData.length) return null

    const totalConsumption = energyData.reduce((sum, d) => sum + d.consumption, 0)
    const totalSavings = energyData.reduce((sum, d) => sum + d.savings, 0)
    const totalCost = energyData.reduce((sum, d) => sum + d.cost, 0)
    const totalCO2Reduction = energyData.reduce((sum, d) => sum + d.co2Reduction, 0)

    const avgConsumption = totalConsumption / energyData.length
    const avgSavings = totalSavings / energyData.length
    
    const savingsPercentage = totalConsumption > 0 ? (totalSavings / totalConsumption) * 100 : 0

    return {
      totalConsumption: Math.round(totalConsumption),
      totalSavings: Math.round(totalSavings),
      totalCost: Math.round(totalCost),
      totalCO2Reduction: Math.round(totalCO2Reduction * 100) / 100,
      avgConsumption: Math.round(avgConsumption),
      avgSavings: Math.round(avgSavings),
      savingsPercentage: Math.round(savingsPercentage)
    }
  }, [energyData])

  const chartData = useMemo(() => {
    const last7Days = energyData.slice(-7)
    return last7Days.map(d => ({
      label: new Date(d.date).toLocaleDateString('en', { weekday: 'short' }),
      value: Math.round(d.savings),
      color: 'bg-green-500'
    }))
  }, [energyData])

  const efficiencyScore = useMemo(() => {
    if (!deviceUsageData.length) return 0
    const avgEfficiency = deviceUsageData.reduce((sum, d) => sum + d.efficiency, 0) / deviceUsageData.length
    return Math.round(avgEfficiency)
  }, [deviceUsageData])

  const questSuccessRate = useMemo(() => {
    if (!questData.length) return 0
    const totalCompleted = questData.reduce((sum, q) => sum + q.completed, 0)
    const totalQuests = questData.reduce((sum, q) => sum + q.total, 0)
    return totalQuests > 0 ? Math.round((totalCompleted / totalQuests) * 100) : 0
  }, [questData])

  if (isLoading) {
    return (
      <div className={cn('flex items-center justify-center min-h-96', className)}>
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto" />
          <div className="text-lg font-medium">Loading Analytics...</div>
        </div>
      </div>
    )
  }

  return (
    <div className={cn('space-y-6', className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="w-6 h-6" />
            Analytics Dashboard
          </h2>
          <p className="text-gray-600">
            Track your energy savings, device performance, and quest progress
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            className="px-3 py-2 border rounded-md text-sm"
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as any)}
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 3 Months</option>
            <option value="1y">Last Year</option>
          </select>
          
          <Button variant="outline" size="sm" onClick={loadAnalyticsData}>
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Summary Metrics */}
      {summaryMetrics && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <MetricCard
            title="Total Energy Saved"
            value={`${summaryMetrics.totalSavings} kWh`}
            change={12}
            trend="up"
            icon={<Zap className="w-5 h-5 text-blue-600" />}
            description={`${summaryMetrics.savingsPercentage}% of consumption`}
          />
          
          <MetricCard
            title="Cost Savings"
            value={`$${summaryMetrics.totalCost}`}
            change={8}
            trend="up"
            icon={<DollarSign className="w-5 h-5 text-green-600" />}
            description="Based on utility rates"
          />
          
          <MetricCard
            title="CO₂ Reduced"
            value={`${summaryMetrics.totalCO2Reduction} kg`}
            change={15}
            trend="up"
            icon={<Leaf className="w-5 h-5 text-green-600" />}
            description="Environmental impact"
          />
          
          <MetricCard
            title="Efficiency Score"
            value={`${efficiencyScore}%`}
            change={5}
            trend="up"
            icon={<Target className="w-5 h-5 text-purple-600" />}
            description="Overall performance"
          />
        </div>
      )}

      <Tabs defaultValue="energy" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="energy">Energy Trends</TabsTrigger>
          <TabsTrigger value="devices">Device Performance</TabsTrigger>
          <TabsTrigger value="quests">Quest Analytics</TabsTrigger>
          <TabsTrigger value="impact">Impact Summary</TabsTrigger>
        </TabsList>

        <TabsContent value="energy" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Energy Savings Chart */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Daily Energy Savings
                </CardTitle>
              </CardHeader>
              <CardContent>
                {chartData.length > 0 && (
                  <SimpleChart data={chartData} type="bar" height={250} />
                )}
              </CardContent>
            </Card>

            {/* Efficiency Ring */}
            <Card>
              <CardHeader>
                <CardTitle>Overall Efficiency</CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <ProgressRing progress={efficiencyScore} size={150}>
                  <div className="text-center">
                    <div className="text-2xl font-bold">{efficiencyScore}%</div>
                    <div className="text-sm text-gray-600">Efficiency</div>
                  </div>
                </ProgressRing>
                <p className="text-sm text-gray-600 mt-4">
                  Based on device optimization and energy usage patterns
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Energy Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle>Energy Consumption Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {deviceUsageData.map((device, index) => (
                  <div key={device.deviceName} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-medium">{device.deviceName}</span>
                      <span className="text-sm text-gray-600">{device.usage}%</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Progress value={device.usage} className="flex-1" />
                      <Badge variant="outline" className="text-xs">
                        -{device.savings}% saved
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="devices" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {deviceUsageData.map((device, index) => (
              <Card key={device.deviceName}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">{device.deviceName}</CardTitle>
                  <Badge className="w-fit text-xs">
                    {device.type.charAt(0).toUpperCase() + device.type.slice(1)}
                  </Badge>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Usage</span>
                        <span>{device.usage}%</span>
                      </div>
                      <Progress value={device.usage} />
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Efficiency</span>
                        <span>{device.efficiency}%</span>
                      </div>
                      <Progress value={device.efficiency} />
                    </div>

                    <div className="flex justify-between items-center pt-2 border-t">
                      <span className="text-sm text-gray-600">Energy Saved</span>
                      <span className="font-medium text-green-600">
                        {device.savings}%
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="quests" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="w-5 h-5" />
                  Quest Performance by Category
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {questData.map((quest, index) => (
                    <div key={quest.category} className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-medium">{quest.category}</span>
                        <div className="flex items-center gap-2 text-sm">
                          <span>{quest.completed}/{quest.total}</span>
                          <Badge variant="outline">
                            {quest.successRate}% success
                          </Badge>
                        </div>
                      </div>
                      <Progress value={quest.successRate} />
                      <div className="flex justify-between text-xs text-gray-600">
                        <span>Avg. completion: {quest.averageTime} days</span>
                        <span>{quest.completed} completed</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Quest Success Rate</CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <ProgressRing progress={questSuccessRate} size={150}>
                  <div className="text-center">
                    <div className="text-2xl font-bold">{questSuccessRate}%</div>
                    <div className="text-sm text-gray-600">Success Rate</div>
                  </div>
                </ProgressRing>
                <p className="text-sm text-gray-600 mt-4">
                  Overall quest completion success rate
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="impact" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Leaf className="w-5 h-5" />
                  Environmental Impact
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-green-600">
                      {summaryMetrics?.totalCO2Reduction || 0} kg
                    </div>
                    <p className="text-sm text-gray-600">CO₂ Emissions Reduced</p>
                    <p className="text-xs text-gray-500 mt-2">
                      Equivalent to planting {Math.round((summaryMetrics?.totalCO2Reduction || 0) / 20)} trees
                    </p>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm">Carbon Footprint Reduction</span>
                      <span className="text-sm font-medium">85%</span>
                    </div>
                    <Progress value={85} />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="w-5 h-5" />
                  Financial Impact
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-green-600">
                      ${summaryMetrics?.totalCost || 0}
                    </div>
                    <p className="text-sm text-gray-600">Total Savings</p>
                    <p className="text-xs text-gray-500 mt-2">
                      Average of ${Math.round((summaryMetrics?.totalCost || 0) / 30)}/day saved
                    </p>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm">Savings Goal Progress</span>
                      <span className="text-sm font-medium">72%</span>
                    </div>
                    <Progress value={72} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Achievements Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="w-5 h-5" />
                Recent Achievements
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex items-center gap-3 p-3 bg-yellow-50 rounded-lg">
                  <Trophy className="w-8 h-8 text-yellow-500" />
                  <div>
                    <p className="font-semibold">Energy Master</p>
                    <p className="text-sm text-gray-600">Saved 500 kWh</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
                  <Leaf className="w-8 h-8 text-green-500" />
                  <div>
                    <p className="font-semibold">Eco Champion</p>
                    <p className="text-sm text-gray-600">100kg CO₂ reduced</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
                  <Star className="w-8 h-8 text-blue-500" />
                  <div>
                    <p className="font-semibold">Quest Master</p>
                    <p className="text-sm text-gray-600">50 quests completed</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default AnalyticsDashboard