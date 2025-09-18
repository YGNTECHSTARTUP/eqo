'use client'

import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { 
  Play, 
  Pause, 
  Settings, 
  Zap, 
  Leaf, 
  DollarSign, 
  Clock,
  Home,
  Moon,
  Sun,
  Gauge,
  Shield
} from 'lucide-react'
import { DeviceScene, EnergyImpact } from '@/types/game'
import { homeAutomationControl } from '@/game/home-automation-control'
import { cn } from '@/lib/utils'

interface DeviceSceneControlsProps {
  scenes: DeviceScene[]
  userId: string
  onSceneActivated?: (sceneId: string) => void
  className?: string
}

export function DeviceSceneControls({ 
  scenes, 
  userId, 
  onSceneActivated, 
  className 
}: DeviceSceneControlsProps) {
  const [activeScene, setActiveScene] = useState<string | null>(null)
  const [activatingScene, setActivatingScene] = useState<string | null>(null)

  const getSceneIcon = (category: DeviceScene['category'], icon?: string) => {
    if (icon) return icon
    
    const iconClass = "h-5 w-5"
    switch (category) {
      case 'energy_saving': return <Leaf className={iconClass} />
      case 'comfort': return <Home className={iconClass} />
      case 'security': return <Shield className={iconClass} />
      case 'entertainment': return <Play className={iconClass} />
      default: return <Settings className={iconClass} />
    }
  }

  const getCategoryColor = (category: DeviceScene['category']) => {
    switch (category) {
      case 'energy_saving': return 'bg-green-100 text-green-800 border-green-200'
      case 'comfort': return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'security': return 'bg-red-100 text-red-800 border-red-200'
      case 'entertainment': return 'bg-purple-100 text-purple-800 border-purple-200'
      default: return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const handleSceneActivation = async (scene: DeviceScene) => {
    if (activatingScene) return

    setActivatingScene(scene.id)
    
    try {
      const success = await homeAutomationControl.activateScene(userId, scene.id)
      
      if (success) {
        setActiveScene(scene.id)
        if (onSceneActivated) {
          onSceneActivated(scene.id)
        }
        
        // Auto-clear active scene after some time
        setTimeout(() => {
          setActiveScene(null)
        }, 5000)
      }
    } catch (error) {
      console.error('Error activating scene:', error)
    } finally {
      setActivatingScene(null)
    }
  }

  const renderEnergyImpact = (impact: EnergyImpact) => (
    <div className="grid grid-cols-3 gap-2 text-center">
      <div className="space-y-1">
        <div className="flex items-center justify-center gap-1">
          <Zap className="h-3 w-3 text-orange-500" />
          <span className="text-xs text-muted-foreground">Energy</span>
        </div>
        <div className="text-sm font-medium">
          -{impact.estimatedSavings.toFixed(1)} kWh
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
          <span className="text-xs text-muted-foreground">Savings</span>
        </div>
        <div className="text-sm font-medium">
          ₹{impact.costSavings}
        </div>
      </div>
    </div>
  )

  const renderQuestBonus = (questBonus: DeviceScene['questBonus']) => {
    if (!questBonus) return null
    
    return (
      <div className="mt-3 p-2 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1 bg-gradient-to-r from-blue-500 to-purple-500 rounded text-white">
              <Gauge className="h-3 w-3" />
            </div>
            <span className="text-xs font-medium text-blue-700">
              Quest Bonus
            </span>
          </div>
          <Badge variant="secondary" className="text-xs">
            {questBonus.multiplier}x {questBonus.category}
          </Badge>
        </div>
      </div>
    )
  }

  const sortedScenes = scenes.sort((a, b) => {
    // Prioritize energy saving scenes
    if (a.category === 'energy_saving' && b.category !== 'energy_saving') return -1
    if (b.category === 'energy_saving' && a.category !== 'energy_saving') return 1
    return a.name.localeCompare(b.name)
  })

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Settings className="h-5 w-5" />
          Smart Scenes
        </h2>
        <Badge variant="outline" className="text-xs">
          {scenes.length} scenes available
        </Badge>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {sortedScenes.map((scene) => (
          <Card 
            key={scene.id} 
            className={cn(
              "relative overflow-hidden transition-all duration-200 hover:shadow-lg",
              {
                "ring-2 ring-blue-500 shadow-lg": activeScene === scene.id,
                "ring-2 ring-orange-500 shadow-md": activatingScene === scene.id,
                "hover:scale-105": activatingScene !== scene.id
              }
            )}
          >
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-gradient-to-br from-primary/10 to-primary/5 rounded-lg text-2xl">
                    {scene.icon || getSceneIcon(scene.category)}
                  </div>
                  <div className="space-y-1">
                    <CardTitle className="text-base leading-none">
                      {scene.name}
                    </CardTitle>
                    <Badge 
                      variant="outline" 
                      className={cn("text-xs", getCategoryColor(scene.category))}
                    >
                      {scene.category.replace('_', ' ')}
                    </Badge>
                  </div>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                {scene.description}
              </p>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Device Count */}
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Devices affected:</span>
                <span className="font-medium">{scene.devices.length}</span>
              </div>

              {/* Energy Impact */}
              <div className="space-y-2">
                <h4 className="text-sm font-medium flex items-center gap-2">
                  <Leaf className="h-4 w-4 text-green-500" />
                  Energy Impact
                </h4>
                {renderEnergyImpact(scene.estimatedSavings)}
              </div>

              {/* Quest Bonus */}
              {renderQuestBonus(scene.questBonus)}

              {/* Activation Button */}
              <Button
                onClick={() => handleSceneActivation(scene)}
                disabled={!!activatingScene}
                className={cn(
                  "w-full transition-all duration-200",
                  {
                    "bg-green-600 hover:bg-green-700": scene.category === 'energy_saving',
                    "bg-blue-600 hover:bg-blue-700": scene.category === 'comfort',
                    "bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600": scene.questBonus
                  }
                )}
                size="sm"
              >
                {activatingScene === scene.id ? (
                  <div className="flex items-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                    <span>Activating...</span>
                  </div>
                ) : activeScene === scene.id ? (
                  <div className="flex items-center gap-2">
                    <Pause className="h-4 w-4" />
                    <span>Active</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Play className="h-4 w-4" />
                    <span>Activate Scene</span>
                  </div>
                )}
              </Button>

              {/* Active Scene Indicator */}
              {activeScene === scene.id && (
                <div className="absolute top-2 right-2">
                  <div className="animate-pulse bg-green-500 text-white text-xs px-2 py-1 rounded-full">
                    Active
                  </div>
                </div>
              )}

              {/* Activating Overlay */}
              {activatingScene === scene.id && (
                <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
                  <div className="flex flex-col items-center gap-2">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
                    <span className="text-sm font-medium">Configuring devices...</span>
                    <Progress value={75} className="w-24 h-1" />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <Card className="border-dashed">
        <CardContent className="pt-6">
          <div className="text-center space-y-3">
            <div className="flex items-center justify-center gap-2 text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span className="text-sm">Quick Energy Actions</span>
            </div>
            <div className="flex gap-2 justify-center flex-wrap">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const ecoScene = scenes.find(s => s.id === 'eco-mode')
                  if (ecoScene) handleSceneActivation(ecoScene)
                }}
                disabled={!!activatingScene}
                className="flex items-center gap-2"
              >
                <Leaf className="h-3 w-3" />
                Eco Mode
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const awayScene = scenes.find(s => s.id === 'away-mode')
                  if (awayScene) handleSceneActivation(awayScene)
                }}
                disabled={!!activatingScene}
                className="flex items-center gap-2"
              >
                <Moon className="h-3 w-3" />
                Away Mode
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const comfortScene = scenes.find(s => s.id === 'comfort-mode')
                  if (comfortScene) handleSceneActivation(comfortScene)
                }}
                disabled={!!activatingScene}
                className="flex items-center gap-2"
              >
                <Sun className="h-3 w-3" />
                Comfort
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default DeviceSceneControls