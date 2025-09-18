// Enhanced Device Control Panel for EcoQuest RPG
// Advanced smart device management with quick actions, grouping, and energy insights

import React, { useState, useEffect, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { Input } from '@/components/ui/input'
import { 
  Home, Zap, Thermometer, Lightbulb, Tv, Fan,
  Search, Filter, Settings, Power, Wifi, WifiOff,
  TrendingUp, TrendingDown, Leaf, DollarSign,
  Play, Pause, RotateCcw, AlertTriangle, CheckCircle,
  Grid3X3, List, MapPin, Clock, Activity
} from 'lucide-react'
import { SmartDevice, DeviceAction, GameUser } from '@/types/game'
import { homeAutomationControl } from '@/game/home-automation-control'
import { realTimeDeviceUpdates } from '@/game/real-time-device-updates'
import SmartDeviceCard from './SmartDeviceCard'
import DeviceSceneControls from './DeviceSceneControls'
import { cn } from '@/lib/utils'

interface DeviceControlPanelProps {
  user: GameUser
  devices: SmartDevice[]
  onDeviceAction?: (deviceId: string, action: DeviceAction) => void
  onSceneActivated?: (sceneId: string) => void
  className?: string
}

interface QuickAction {
  id: string
  name: string
  icon: React.ReactNode
  description: string
  devices: string[]
  action: () => Promise<void>
  energyImpact: 'positive' | 'negative' | 'neutral'
  estimatedSavings?: number
}

const deviceTypeIcons = {
  thermostat: Thermometer,
  lights: Lightbulb,
  plugs: Zap,
  appliance: Fan,
  entertainment: Tv,
  security: Home
}

const QuickActionCard: React.FC<{
  action: QuickAction
  isExecuting: boolean
  onExecute: (actionId: string) => void
}> = ({ action, isExecuting, onExecute }) => {
  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'positive': return 'text-green-600 bg-green-50 border-green-200'
      case 'negative': return 'text-red-600 bg-red-50 border-red-200'
      default: return 'text-gray-600 bg-gray-50 border-gray-200'
    }
  }

  return (
    <Card className={cn(
      'cursor-pointer transition-all duration-200 hover:shadow-md',
      isExecuting && 'opacity-50 pointer-events-none'
    )}>
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            {action.icon}
          </div>
          
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm truncate">{action.name}</h3>
            <p className="text-xs text-gray-600 line-clamp-2">{action.description}</p>
            
            <div className="flex items-center gap-2 mt-2">
              <Badge className={cn('text-xs', getImpactColor(action.energyImpact))}>
                {action.energyImpact === 'positive' ? '⬇️' : action.energyImpact === 'negative' ? '⬆️' : '➡️'} 
                Energy
              </Badge>
              {action.estimatedSavings && (
                <Badge variant="outline" className="text-xs">
                  ${action.estimatedSavings}/month
                </Badge>
              )}
            </div>
          </div>
          
          <Button
            size="sm"
            onClick={() => onExecute(action.id)}
            disabled={isExecuting}
          >
            {isExecuting ? 'Running...' : 'Execute'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

const DeviceGroupCard: React.FC<{
  groupName: string
  devices: SmartDevice[]
  icon: React.ReactNode
  onGroupAction: (action: string, devices: SmartDevice[]) => void
}> = ({ groupName, devices, icon, onGroupAction }) => {
  const onlineDevices = devices.filter(d => d.status === 'online')
  const onDevices = devices.filter(d => 
    d.capabilities.find(c => c.type === 'power_control')?.currentValue === 1
  )

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              {icon}
            </div>
            <div>
              <CardTitle className="text-lg">{groupName}</CardTitle>
              <p className="text-sm text-gray-600">
                {onlineDevices.length}/{devices.length} online • {onDevices.length} active
              </p>
            </div>
          </div>
          
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onGroupAction('turn_on', devices)}
              disabled={onDevices.length === devices.length}
            >
              All On
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onGroupAction('turn_off', devices)}
              disabled={onDevices.length === 0}
            >
              All Off
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        <div className="grid grid-cols-2 gap-2">
          {devices.slice(0, 4).map(device => (
            <div key={device.id} className="flex items-center gap-2 text-sm">
              <div className={cn(
                'w-2 h-2 rounded-full',
                device.status === 'online' ? 'bg-green-500' : 'bg-red-500'
              )} />
              <span className="truncate">{device.name}</span>
            </div>
          ))}
          {devices.length > 4 && (
            <div className="text-xs text-gray-500 col-span-2">
              +{devices.length - 4} more devices
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

const DeviceStatusOverview: React.FC<{
  devices: SmartDevice[]
}> = ({ devices }) => {
  const stats = useMemo(() => {
    const online = devices.filter(d => d.status === 'online').length
    const offline = devices.filter(d => d.status === 'offline').length
    const error = devices.filter(d => d.status === 'error').length
    const total = devices.length
    
    const consuming = devices.filter(d => {
      const powerCap = d.capabilities.find(c => c.type === 'power_control')
      return powerCap?.currentValue === 1
    }).length

    return { online, offline, error, total, consuming }
  }, [devices])

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
      <Card className="text-center p-4">
        <Home className="w-8 h-8 mx-auto mb-2 text-blue-500" />
        <div className="text-2xl font-bold">{stats.total}</div>
        <div className="text-sm text-gray-600">Total Devices</div>
      </Card>
      
      <Card className="text-center p-4">
        <Wifi className="w-8 h-8 mx-auto mb-2 text-green-500" />
        <div className="text-2xl font-bold">{stats.online}</div>
        <div className="text-sm text-gray-600">Online</div>
      </Card>
      
      <Card className="text-center p-4">
        <WifiOff className="w-8 h-8 mx-auto mb-2 text-red-500" />
        <div className="text-2xl font-bold">{stats.offline}</div>
        <div className="text-sm text-gray-600">Offline</div>
      </Card>
      
      <Card className="text-center p-4">
        <Power className="w-8 h-8 mx-auto mb-2 text-yellow-500" />
        <div className="text-2xl font-bold">{stats.consuming}</div>
        <div className="text-sm text-gray-600">Active</div>
      </Card>
      
      <Card className="text-center p-4">
        <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-orange-500" />
        <div className="text-2xl font-bold">{stats.error}</div>
        <div className="text-sm text-gray-600">Errors</div>
      </Card>
    </div>
  )
}

export const DeviceControlPanel: React.FC<DeviceControlPanelProps> = ({
  user,
  devices,
  onDeviceAction,
  onSceneActivated,
  className
}) => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedType, setSelectedType] = useState<string>('')
  const [executingActions, setExecutingActions] = useState<Set<string>>(new Set())

  const quickActions: QuickAction[] = [
    {
      id: 'energy-saver-mode',
      name: 'Energy Saver Mode',
      icon: <Leaf className="w-4 h-4 text-green-600" />,
      description: 'Optimize all devices for maximum energy efficiency',
      devices: devices.map(d => d.id),
      energyImpact: 'positive',
      estimatedSavings: 45,
      action: async () => {
        // Implement energy saver logic
        const promises = devices.map(device => {
          const actions: DeviceAction[] = []
          
          if (device.type === 'thermostat') {
            actions.push({ type: 'set_temperature', value: 68 })
          } else if (device.type === 'lights') {
            actions.push({ type: 'set_brightness', value: 60 })
          }
          
          return Promise.all(
            actions.map(action => 
              homeAutomationControl.controlDevice(user.id, device.id, action)
            )
          )
        })
        
        await Promise.all(promises)
      }
    },
    {
      id: 'bedtime-routine',
      name: 'Bedtime Routine',
      icon: <Power className="w-4 h-4 text-purple-600" />,
      description: 'Turn off non-essential devices and dim lights',
      devices: devices.filter(d => d.type === 'lights' || d.type === 'entertainment').map(d => d.id),
      energyImpact: 'positive',
      estimatedSavings: 25,
      action: async () => {
        const promises = devices
          .filter(d => d.type === 'lights' || d.type === 'entertainment')
          .map(device => {
            if (device.type === 'lights') {
              return homeAutomationControl.controlDevice(user.id, device.id, { type: 'set_brightness', value: 20 })
            } else {
              return homeAutomationControl.controlDevice(user.id, device.id, { type: 'set_power', value: false })
            }
          })
        
        await Promise.all(promises)
      }
    },
    {
      id: 'away-mode',
      name: 'Away Mode',
      icon: <Home className="w-4 h-4 text-blue-600" />,
      description: 'Turn off all non-security devices when leaving',
      devices: devices.filter(d => d.type !== 'security').map(d => d.id),
      energyImpact: 'positive',
      estimatedSavings: 60,
      action: async () => {
        const promises = devices
          .filter(d => d.type !== 'security')
          .map(device => 
            homeAutomationControl.controlDevice(user.id, device.id, { type: 'set_power', value: false })
          )
        
        await Promise.all(promises)
      }
    },
    {
      id: 'comfort-mode',
      name: 'Comfort Mode',
      icon: <Thermometer className="w-4 h-4 text-orange-600" />,
      description: 'Optimize temperature and lighting for comfort',
      devices: devices.filter(d => d.type === 'thermostat' || d.type === 'lights').map(d => d.id),
      energyImpact: 'negative',
      action: async () => {
        const promises = devices
          .filter(d => d.type === 'thermostat' || d.type === 'lights')
          .map(device => {
            if (device.type === 'thermostat') {
              return homeAutomationControl.controlDevice(user.id, device.id, { type: 'set_temperature', value: 72 })
            } else {
              return homeAutomationControl.controlDevice(user.id, device.id, { type: 'set_brightness', value: 90 })
            }
          })
        
        await Promise.all(promises)
      }
    }
  ]

  const executeQuickAction = async (actionId: string) => {
    const action = quickActions.find(a => a.id === actionId)
    if (!action) return

    setExecutingActions(prev => new Set(prev).add(actionId))
    
    try {
      await action.action()
      console.log(`Executed quick action: ${action.name}`)
    } catch (error) {
      console.error('Failed to execute quick action:', error)
    } finally {
      setTimeout(() => {
        setExecutingActions(prev => {
          const newSet = new Set(prev)
          newSet.delete(actionId)
          return newSet
        })
      }, 2000)
    }
  }

  const handleGroupAction = async (action: string, groupDevices: SmartDevice[]) => {
    const promises = groupDevices.map(device => {
      const deviceAction: DeviceAction = action === 'turn_on' 
        ? { type: 'set_power', value: true }
        : { type: 'set_power', value: false }
      
      return homeAutomationControl.controlDevice(user.id, device.id, deviceAction)
    })

    try {
      await Promise.all(promises)
      console.log(`Executed group action: ${action} on ${groupDevices.length} devices`)
    } catch (error) {
      console.error('Failed to execute group action:', error)
    }
  }

  const filteredDevices = useMemo(() => {
    return devices.filter(device => {
      if (searchQuery) {
        const query = searchQuery.toLowerCase()
        if (!device.name.toLowerCase().includes(query) &&
            !device.location.toLowerCase().includes(query)) {
          return false
        }
      }
      
      if (selectedType && device.type !== selectedType) {
        return false
      }
      
      return true
    })
  }, [devices, searchQuery, selectedType])

  const devicesByType = useMemo(() => {
    return filteredDevices.reduce((acc, device) => {
      if (!acc[device.type]) {
        acc[device.type] = []
      }
      acc[device.type].push(device)
      return acc
    }, {} as Record<string, SmartDevice[]>)
  }, [filteredDevices])

  const deviceTypes = Array.from(new Set(devices.map(d => d.type)))

  return (
    <div className={cn('space-y-6', className)}>
      {/* Device Status Overview */}
      <DeviceStatusOverview devices={devices} />

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="w-5 h-5" />
            Quick Actions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {quickActions.map(action => (
              <QuickActionCard
                key={action.id}
                action={action}
                isExecuting={executingActions.has(action.id)}
                onExecute={executeQuickAction}
              />
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Scene Controls */}
      <DeviceSceneControls 
        scenes={homeAutomationControl.getScenes()}
        userId={user.id}
        onSceneActivated={onSceneActivated}
      />

      {/* Device Controls */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Device Controls ({filteredDevices.length})
            </CardTitle>
            
            <div className="flex items-center gap-2">
              <Button
                variant={viewMode === 'grid' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('grid')}
              >
                <Grid3X3 className="w-4 h-4" />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('list')}
              >
                <List className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        
        <CardContent>
          {/* Search and Filters */}
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search devices..."
                className="pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            
            <select
              className="px-3 py-2 border rounded-md"
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
            >
              <option value="">All Types</option>
              {deviceTypes.map(type => (
                <option key={type} value={type}>
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <Tabs defaultValue="individual" className="space-y-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="individual">Individual Devices</TabsTrigger>
              <TabsTrigger value="groups">Device Groups</TabsTrigger>
            </TabsList>

            <TabsContent value="individual" className="space-y-6">
              {viewMode === 'grid' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredDevices.map(device => (
                    <SmartDeviceCard
                      key={device.id}
                      device={device}
                      userId={user.id}
                      onDeviceAction={onDeviceAction}
                      showEnergyImpact={true}
                      interactive={true}
                    />
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredDevices.map(device => (
                    <SmartDeviceCard
                      key={device.id}
                      device={device}
                      userId={user.id}
                      onDeviceAction={onDeviceAction}
                      showEnergyImpact={true}
                      interactive={true}
                      className="flex-row"
                    />
                  ))}
                </div>
              )}
              
              {filteredDevices.length === 0 && (
                <div className="text-center py-8">
                  <Home className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                  <h3 className="text-lg font-semibold mb-2">No devices found</h3>
                  <p className="text-gray-600">
                    {devices.length === 0 
                      ? "No smart devices are connected to your home."
                      : "Try adjusting your search or filter criteria."
                    }
                  </p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="groups" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {Object.entries(devicesByType).map(([type, typeDevices]) => {
                  const IconComponent = deviceTypeIcons[type as keyof typeof deviceTypeIcons] || Home
                  return (
                    <DeviceGroupCard
                      key={type}
                      groupName={type.charAt(0).toUpperCase() + type.slice(1)}
                      devices={typeDevices}
                      icon={<IconComponent className="w-5 h-5" />}
                      onGroupAction={handleGroupAction}
                    />
                  )
                })}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}

export default DeviceControlPanel