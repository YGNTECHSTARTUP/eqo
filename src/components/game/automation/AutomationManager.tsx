'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  Bot, 
  Settings, 
  Play, 
  Pause, 
  Calendar, 
  Zap, 
  Thermometer, 
  Clock, 
  TrendingUp, 
  AlertTriangle,
  CheckCircle,
  XCircle,
  Edit,
  Trash2,
  Plus
} from 'lucide-react'
import { AutomationRule, DeviceScene } from '@/game/home-automation-control'
import { homeAutomationControl } from '@/game/home-automation-control'
import { realTimeDeviceUpdates } from '@/game/real-time-device-updates'
import { cn } from '@/lib/utils'

interface AutomationManagerProps {
  userId: string
  className?: string
}

export function AutomationManager({ userId, className }: AutomationManagerProps) {
  const [automationRules, setAutomationRules] = useState<AutomationRule[]>([])
  const [deviceScenes, setDeviceScenes] = useState<DeviceScene[]>([])
  const [selectedRule, setSelectedRule] = useState<AutomationRule | null>(null)
  const [isEditing, setIsEditing] = useState(false)

  useEffect(() => {
    // Load automation rules and scenes
    setAutomationRules(homeAutomationControl.getAutomationRules())
    setDeviceScenes(homeAutomationControl.getScenes())

    // Subscribe to real-time updates
    const subscriptionId = realTimeDeviceUpdates.subscribeToAllDevices(() => {
      // Refresh automation data when devices update
      setAutomationRules(homeAutomationControl.getAutomationRules())
    })

    return () => {
      realTimeDeviceUpdates.unsubscribe(subscriptionId)
    }
  }, [])

  const handleToggleRule = async (ruleId: string, enabled: boolean) => {
    const updatedRules = automationRules.map(rule => 
      rule.id === ruleId ? { ...rule, enabled } : rule
    )
    setAutomationRules(updatedRules)
    
    // In a real implementation, you'd save this to your backend
    console.log(`${enabled ? 'Enabled' : 'Disabled'} automation rule: ${ruleId}`)
  }

  const getConditionIcon = (type: string) => {
    switch (type) {
      case 'time': return <Clock className="h-4 w-4" />
      case 'weather': return <Thermometer className="h-4 w-4" />
      case 'energy_usage': return <Zap className="h-4 w-4" />
      default: return <Settings className="h-4 w-4" />
    }
  }

  const getConditionDescription = (condition: any) => {
    switch (condition.type) {
      case 'time':
        return `Time ${condition.operator.replace('_', ' ')} ${condition.value}:00`
      case 'weather':
        return `Temperature ${condition.operator.replace('_', ' ')} ${condition.value}°C`
      case 'energy_usage':
        return `Energy usage ${condition.operator.replace('_', ' ')} ${condition.value}W`
      default:
        return `${condition.type} ${condition.operator} ${condition.value}`
    }
  }

  const getActionDescription = (action: any) => {
    switch (action.type) {
      case 'set_temperature':
        return `Set temperature to ${action.value}°C`
      case 'set_brightness':
        return `Set brightness to ${action.value}%`
      case 'set_power':
        return action.value ? 'Turn on' : 'Turn off'
      case 'set_mode':
        return `Set mode to ${action.value}`
      default:
        return `${action.type}: ${action.value}`
    }
  }

  const getRulePriorityColor = (priority: number) => {
    if (priority === 1) return 'bg-red-100 text-red-800 border-red-200'
    if (priority === 2) return 'bg-yellow-100 text-yellow-800 border-yellow-200'
    return 'bg-green-100 text-green-800 border-green-200'
  }

  const getRulePriorityLabel = (priority: number) => {
    if (priority === 1) return 'High'
    if (priority === 2) return 'Medium'
    return 'Low'
  }

  const renderAutomationRuleCard = (rule: AutomationRule) => (
    <Card 
      key={rule.id} 
      className={cn(
        "relative overflow-hidden transition-all duration-200 hover:shadow-lg cursor-pointer",
        {
          "ring-2 ring-blue-500": selectedRule?.id === rule.id,
          "opacity-50": !rule.enabled
        }
      )}
      onClick={() => setSelectedRule(selectedRule?.id === rule.id ? null : rule)}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className={cn(
              "p-2 rounded-lg",
              rule.enabled ? "bg-green-100 text-green-600" : "bg-gray-100 text-gray-400"
            )}>
              <Bot className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <CardTitle className="text-base leading-none">
                {rule.name}
              </CardTitle>
              <div className="flex items-center gap-2">
                <Badge 
                  variant="outline" 
                  className={cn("text-xs", getRulePriorityColor(rule.priority))}
                >
                  {getRulePriorityLabel(rule.priority)} Priority
                </Badge>
                {rule.lastTriggered && (
                  <Badge variant="secondary" className="text-xs">
                    Last: {new Date(rule.lastTriggered).toLocaleTimeString()}
                  </Badge>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Switch
              checked={rule.enabled}
              onCheckedChange={(enabled) => handleToggleRule(rule.id, enabled)}
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
        <p className="text-sm text-muted-foreground mt-2">
          {rule.description}
        </p>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Execution Stats */}
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Executions:</span>
          <span className="font-medium">{rule.executionCount}</span>
        </div>

        {/* Energy Saving Potential */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Potential Savings:</span>
            <span className="font-medium text-green-600">
              {rule.energySavingPotential}%
            </span>
          </div>
          <Progress 
            value={rule.energySavingPotential} 
            className="h-2"
          />
        </div>

        {/* Conditions Preview */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium">Conditions ({rule.conditions.length})</h4>
          <div className="space-y-1">
            {rule.conditions.slice(0, 2).map((condition, index) => (
              <div key={index} className="flex items-center gap-2 text-xs text-muted-foreground">
                {getConditionIcon(condition.type)}
                {getConditionDescription(condition)}
              </div>
            ))}
            {rule.conditions.length > 2 && (
              <div className="text-xs text-muted-foreground">
                +{rule.conditions.length - 2} more conditions
              </div>
            )}
          </div>
        </div>

        {/* Actions Preview */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium">Actions ({rule.actions.length})</h4>
          <div className="space-y-1">
            {rule.actions.slice(0, 2).map((action, index) => (
              <div key={index} className="flex items-center gap-2 text-xs text-muted-foreground">
                <Settings className="h-3 w-3" />
                {getActionDescription(action)}
              </div>
            ))}
            {rule.actions.length > 2 && (
              <div className="text-xs text-muted-foreground">
                +{rule.actions.length - 2} more actions
              </div>
            )}
          </div>
        </div>

        {/* Quest Relevance */}
        {rule.questRelevance.length > 0 && (
          <div className="flex items-center gap-2 p-2 bg-blue-50 rounded-lg border">
            <TrendingUp className="h-3 w-3 text-blue-500" />
            <span className="text-xs text-blue-700">
              Relevant to: {rule.questRelevance.join(', ')}
            </span>
          </div>
        )}
      </CardContent>

      {/* Status Indicator */}
      <div className={cn(
        "absolute top-2 right-2 w-3 h-3 rounded-full",
        rule.enabled ? "bg-green-500" : "bg-gray-300"
      )} />
    </Card>
  )

  const renderRuleDetails = () => {
    if (!selectedRule) return null

    return (
      <Card className="mt-4">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Bot className="h-5 w-5" />
              {selectedRule.name}
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm">
                <Edit className="h-4 w-4 mr-2" />
                Edit
              </Button>
              <Button variant="outline" size="sm">
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Detailed Conditions */}
            <div className="space-y-3">
              <h3 className="text-lg font-semibold">Conditions</h3>
              {selectedRule.conditions.map((condition, index) => (
                <div key={index} className="p-3 border rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    {getConditionIcon(condition.type)}
                    <span className="font-medium capitalize">
                      {condition.type.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {getConditionDescription(condition)}
                  </p>
                </div>
              ))}
            </div>

            {/* Detailed Actions */}
            <div className="space-y-3">
              <h3 className="text-lg font-semibold">Actions</h3>
              {selectedRule.actions.map((action, index) => (
                <div key={index} className="p-3 border rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Settings className="h-4 w-4" />
                    <span className="font-medium capitalize">
                      {action.type.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {getActionDescription(action)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Performance Metrics */}
          <div className="grid grid-cols-3 gap-4 p-4 bg-muted rounded-lg">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {selectedRule.energySavingPotential}%
              </div>
              <div className="text-sm text-muted-foreground">
                Energy Savings
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">
                {selectedRule.executionCount}
              </div>
              <div className="text-sm text-muted-foreground">
                Executions
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {getRulePriorityLabel(selectedRule.priority)}
              </div>
              <div className="text-sm text-muted-foreground">
                Priority
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  const renderSceneOverview = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Smart Scenes</h2>
        <Button variant="outline" size="sm">
          <Plus className="h-4 w-4 mr-2" />
          Create Scene
        </Button>
      </div>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {deviceScenes.map((scene) => (
          <Card key={scene.id} className="relative overflow-hidden">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-3">
                <div className="text-2xl">
                  {scene.icon}
                </div>
                <div className="space-y-1">
                  <CardTitle className="text-base">
                    {scene.name}
                  </CardTitle>
                  <Badge variant="outline" className="text-xs">
                    {scene.category.replace('_', ' ')}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-3">
                {scene.description}
              </p>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Devices:</span>
                <span className="font-medium">{scene.devices.length}</span>
              </div>
              <div className="flex items-center justify-between text-sm mt-1">
                <span className="text-muted-foreground">Savings:</span>
                <span className="font-medium text-green-600">
                  ₹{scene.estimatedSavings.costSavings}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )

  const renderSystemStatus = () => {
    const enabledRules = automationRules.filter(r => r.enabled).length
    const totalRules = automationRules.length
    const totalExecutions = automationRules.reduce((sum, rule) => sum + rule.executionCount, 0)
    const avgSavings = automationRules.reduce((sum, rule) => sum + rule.energySavingPotential, 0) / totalRules

    return (
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <div>
                <div className="text-2xl font-bold">{enabledRules}</div>
                <div className="text-sm text-muted-foreground">Active Rules</div>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-blue-500" />
              <div>
                <div className="text-2xl font-bold">{totalRules}</div>
                <div className="text-sm text-muted-foreground">Total Rules</div>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Play className="h-5 w-5 text-purple-500" />
              <div>
                <div className="text-2xl font-bold">{totalExecutions}</div>
                <div className="text-sm text-muted-foreground">Executions</div>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-green-500" />
              <div>
                <div className="text-2xl font-bold">{avgSavings.toFixed(1)}%</div>
                <div className="text-sm text-muted-foreground">Avg Savings</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className={cn("space-y-6", className)}>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Bot className="h-6 w-6" />
          Automation Manager
        </h1>
        <Button variant="outline">
          <Plus className="h-4 w-4 mr-2" />
          Create Rule
        </Button>
      </div>

      <Tabs defaultValue="rules" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="rules">Automation Rules</TabsTrigger>
          <TabsTrigger value="scenes">Smart Scenes</TabsTrigger>
          <TabsTrigger value="status">System Status</TabsTrigger>
        </TabsList>

        <TabsContent value="rules" className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {automationRules.map(renderAutomationRuleCard)}
          </div>
          {renderRuleDetails()}
        </TabsContent>

        <TabsContent value="scenes" className="space-y-6">
          {renderSceneOverview()}
        </TabsContent>

        <TabsContent value="status" className="space-y-6">
          {renderSystemStatus()}
          
          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Recent Automation Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {automationRules
                  .filter(rule => rule.lastTriggered)
                  .sort((a, b) => 
                    new Date(b.lastTriggered!).getTime() - new Date(a.lastTriggered!).getTime()
                  )
                  .slice(0, 5)
                  .map((rule) => (
                    <div key={rule.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-100 rounded-lg">
                          <Bot className="h-4 w-4 text-blue-600" />
                        </div>
                        <div>
                          <div className="font-medium">{rule.name}</div>
                          <div className="text-sm text-muted-foreground">
                            {rule.lastTriggered && new Date(rule.lastTriggered).toLocaleString()}
                          </div>
                        </div>
                      </div>
                      <Badge variant="secondary">
                        {rule.energySavingPotential}% savings
                      </Badge>
                    </div>
                  ))}
                {automationRules.filter(rule => rule.lastTriggered).length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    No recent automation activity
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default AutomationManager