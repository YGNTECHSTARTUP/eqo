'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { 
  Thermometer, 
  Lightbulb, 
  Zap, 
  Wifi, 
  WifiOff, 
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Leaf,
  DollarSign,
  Activity
} from 'lucide-react'
import { SmartDevice, DeviceAction, EnergyImpact } from '@/types/game'
import { homeAutomationControl } from '@/game/home-automation-control'
import { realTimeDeviceUpdates, DeviceStatusUpdate, RealtimeDeviceMetrics } from '@/game/real-time-device-updates'
import { cn } from '@/lib/utils'

interface SmartDeviceCardProps {
  device: SmartDevice
  userId: string
  onDeviceAction?: (deviceId: string, action: DeviceAction) => void
  className?: string
  showEnergyImpact?: boolean
  interactive?: boolean
}

export function SmartDeviceCard({ 
  device, 
  userId, 
  onDeviceAction, 
  className,
  showEnergyImpact = true,
  interactive = true 
}: SmartDeviceCardProps) {
  const [isUpdating, setIsUpdating] = useState(false)
  const [localSettings, setLocalSettings] = useState(device.settings)
  const [currentDevice, setCurrentDevice] = useState(device)
  const [deviceMetrics, setDeviceMetrics] = useState<RealtimeDeviceMetrics | null>(null)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)

  useEffect(() => {
    // Subscribe to real-time updates for this device
    const subscriptionId = realTimeDeviceUpdates.subscribeToDevice(
      device.id,
      (update: DeviceStatusUpdate) => {
        console.log(`Device update received for ${device.name}:`, update)
        
        // Update device state based on the update
        const updatedDevice = realTimeDeviceUpdates.getCurrentDeviceStatus(device.id)
        if (updatedDevice) {
          setCurrentDevice(updatedDevice)
          setLocalSettings(updatedDevice.settings)
        }
        
        // Update last update timestamp
        setLastUpdate(update.timestamp)
        
        // Brief visual feedback
        setIsUpdating(true)
        setTimeout(() => setIsUpdating(false), 1000)
      }
    )

    // Get initial metrics
    const metrics = realTimeDeviceUpdates.getDeviceMetrics(device.id)
    if (metrics.length > 0) {
      setDeviceMetrics(metrics[0])
    }

    return () => {
      realTimeDeviceUpdates.unsubscribe(subscriptionId)
    }
  }, [device.id, device.name])

  useEffect(() => {
    // Update metrics periodically
    const metricsInterval = setInterval(() => {
      const metrics = realTimeDeviceUpdates.getDeviceMetrics(device.id)
      if (metrics.length > 0) {
        setDeviceMetrics(metrics[0])
      }
    }, 5000) // Update every 5 seconds

    return () => clearInterval(metricsInterval)
  }, [device.id])

  const getDeviceIcon = () => {
    const iconClass = "h-6 w-6"
    const iconProps = { className: iconClass }

    switch (currentDevice.type) {
      case 'thermostat':
        return <Thermometer {...iconProps} />
      case 'lights':
        return <Lightbulb {...iconProps} />
      case 'plugs':
        return <Zap {...iconProps} />
      case 'appliance':
        return <Thermometer {...iconProps} />
      default:
        return <Zap {...iconProps} />
    }
  }

  const getStatusColor = () => {
    switch (currentDevice.status) {
      case 'online': return 'text-green-500'
      case 'offline': return 'text-red-500'
      case 'error': return 'text-orange-500'
      default: return 'text-gray-500'
    }
  }

  const getStatusIcon = () => {
    switch (currentDevice.status) {
      case 'online': return <Wifi className="h-4 w-4" />
      case 'offline': return <WifiOff className="h-4 w-4" />
      case 'error': return <AlertTriangle className="h-4 w-4" />
      default: return <WifiOff className="h-4 w-4" />
    }
  }

  const handleDeviceAction = async (action: DeviceAction) => {
    if (!interactive || isUpdating) return

    setIsUpdating(true)
    
    try {
      const success = await homeAutomationControl.controlDevice(userId, currentDevice.id, action)
      
      if (success && onDeviceAction) {
        onDeviceAction(currentDevice.id, action)
      }

      // Update local settings optimistically
      const newSettings = { ...localSettings }
      switch (action.type) {
        case 'set_temperature':
          newSettings.targetTemperature = action.value
          break
        case 'set_brightness':
          newSettings.brightness = action.value
          break
        case 'set_power':
          newSettings.power = action.value
          break
        case 'set_mode':
          newSettings.mode = action.value
          break
      }
      setLocalSettings(newSettings)
      
    } catch (error) {
      console.error('Error controlling device:', error)
    } finally {
      setTimeout(() => setIsUpdating(false), 1000) // Keep updating state longer for visual feedback
    }
  }

  const renderControls = () => {
    const powerCapability = currentDevice.capabilities.find(c => c.type === 'power_control')
    const tempCapability = currentDevice.capabilities.find(c => c.type === 'temperature')
    const brightnessCapability = currentDevice.capabilities.find(c => c.type === 'brightness')
    const modeCapability = currentDevice.capabilities.find(c => c.type === 'mode')

    return (
      <div className="space-y-4">
        {/* Power Control */}
        {powerCapability && (
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Power</span>
            <Switch
              checked={powerCapability.currentValue === 1}
              onCheckedChange={(checked) => 
                handleDeviceAction({ type: 'set_power', value: checked })
              }
              disabled={!interactive || isUpdating}
            />
          </div>
        )}

        {/* Temperature Control */}
        {tempCapability && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Temperature</span>
              <span className="text-sm text-muted-foreground">
                {tempCapability.currentValue}°C
              </span>
            </div>
            <Slider
              value={[tempCapability.currentValue]}
              min={tempCapability.range.min}
              max={tempCapability.range.max}
              step={1}
              onValueChange={(values) => 
                handleDeviceAction({ type: 'set_temperature', value: values[0] })
              }
              disabled={!interactive || isUpdating}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{tempCapability.range.min}°C</span>
              <span>{tempCapability.range.max}°C</span>
            </div>
          </div>
        )}

        {/* Brightness Control */}
        {brightnessCapability && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Brightness</span>
              <span className="text-sm text-muted-foreground">
                {brightnessCapability.currentValue}%
              </span>
            </div>
            <Slider
              value={[brightnessCapability.currentValue]}
              min={0}
              max={100}
              step={5}
              onValueChange={(values) => 
                handleDeviceAction({ type: 'set_brightness', value: values[0] })
              }
              disabled={!interactive || isUpdating}
              className="w-full"
            />
          </div>
        )}

        {/* Mode Control */}
        {modeCapability && currentDevice.type === 'thermostat' && (
          <div className="space-y-2">
            <span className="text-sm font-medium">Mode</span>
            <div className="flex gap-2 flex-wrap">
              {['auto', 'cool', 'heat', 'eco', 'off'].map((mode) => (
                <Button
                  key={mode}
                  variant={localSettings.mode === mode ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => handleDeviceAction({ type: 'set_mode', value: mode })}
                  disabled={!interactive || isUpdating}
                  className="capitalize"
                >
                  {mode}
                </Button>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  const renderRealtimeMetrics = () => {
    if (!deviceMetrics || !showEnergyImpact) return null

    return (
      <div className="mt-4 pt-4 border-t">
        <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
          <Activity className="h-4 w-4 text-blue-500" />
          Live Metrics
        </h4>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Efficiency:</span>
              <span className={cn(
                "font-medium",
                deviceMetrics.metrics.efficiency > 80 ? "text-green-600" : 
                deviceMetrics.metrics.efficiency > 60 ? "text-yellow-600" : "text-red-600"
              )}>
                {deviceMetrics.metrics.efficiency.toFixed(1)}%
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Uptime:</span>
              <span className="font-medium">
                {Math.floor(deviceMetrics.metrics.uptime / (1000 * 60 * 60))}h
              </span>
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Response:</span>
              <span className={cn(
                "font-medium",
                deviceMetrics.metrics.responseTime < 100 ? "text-green-600" : 
                deviceMetrics.metrics.responseTime < 200 ? "text-yellow-600" : "text-red-600"
              )}>
                {deviceMetrics.metrics.responseTime.toFixed(0)}ms
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Saved Today:</span>
              <span className="font-medium text-green-600">
                ₹{deviceMetrics.metrics.costSavedToday.toFixed(1)}
              </span>
            </div>
          </div>
        </div>
        {lastUpdate && (
          <div className="mt-2 text-xs text-muted-foreground flex items-center gap-1">
            <Activity className="h-3 w-3" />
            Last update: {lastUpdate.toLocaleTimeString()}
          </div>
        )}
      </div>
    )
  }

  const renderEnergyImpact = () => {
    if (!showEnergyImpact) return null

    const impact = currentDevice.energyImpact
    
    return (
      <div className="mt-4 pt-4 border-t">
        <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
          <Leaf className="h-4 w-4 text-green-500" />
          Energy Impact
        </h4>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="space-y-1">
            <div className="flex items-center justify-center gap-1">
              <TrendingDown className="h-3 w-3 text-green-500" />
              <span className="text-xs text-muted-foreground">Savings</span>
            </div>
            <div className="text-sm font-medium">
              {impact.estimatedSavings.toFixed(1)} kWh
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-center gap-1">
              <Leaf className="h-3 w-3 text-green-500" />
              <span className="text-xs text-muted-foreground">CO₂</span>
            </div>
            <div className="text-sm font-medium">
              -{impact.co2Reduction.toFixed(1)} kg
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-center gap-1">
              <DollarSign className="h-3 w-3 text-green-500" />
              <span className="text-xs text-muted-foreground">Cost</span>
            </div>
            <div className="text-sm font-medium">
              ₹{impact.costSavings}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <Card className={cn("relative overflow-hidden", className, {
      "opacity-50": !interactive,
      "ring-2 ring-blue-500": isUpdating,
      "ring-2 ring-green-500": lastUpdate && (Date.now() - lastUpdate.getTime() < 2000)
    })}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3">
            <div className={cn(
              "p-2 bg-primary/10 rounded-lg transition-colors",
              isUpdating && "bg-blue-500/20"
            )}>
              {getDeviceIcon()}
            </div>
            <div className="space-y-1">
              <CardTitle className="text-lg leading-none">
                {currentDevice.name}
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                {currentDevice.location}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {deviceMetrics && (
              <Badge variant="outline" className="text-xs">
                <Activity className="h-3 w-3 mr-1" />
                {deviceMetrics.metrics.efficiency.toFixed(0)}%
              </Badge>
            )}
            <Badge 
              variant={currentDevice.status === 'online' ? 'default' : 'destructive'}
              className="text-xs"
            >
              <div className={cn("flex items-center gap-1", getStatusColor())}>
                {getStatusIcon()}
                {currentDevice.status}
              </div>
            </Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Power Consumption */}
        <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-orange-500" />
            <span className="text-sm font-medium">Power Usage</span>
          </div>
          <span className={cn(
            "text-sm font-bold transition-colors",
            isUpdating && "text-blue-600"
          )}>
            {currentDevice.currentPower}W
          </span>
        </div>

        {/* Device Controls */}
        {interactive && currentDevice.isControllable && (
          <div className="space-y-4">
            {renderControls()}
          </div>
        )}

        {/* Energy Impact */}
        {renderEnergyImpact()}

        {/* Real-time Metrics */}
        {renderRealtimeMetrics()}

        {/* Loading Overlay */}
        {isUpdating && (
          <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
            <div className="flex items-center gap-2">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary" />
              <span className="text-sm">Updating device...</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default SmartDeviceCard