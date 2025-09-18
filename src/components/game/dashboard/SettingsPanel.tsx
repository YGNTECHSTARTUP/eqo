// Settings Panel for EcoQuest RPG
// User preferences, game configuration, and system options management

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { 
  Settings, User, Bell, Shield, Palette, Volume2,
  Home, Zap, Target, Trophy, Globe, Smartphone,
  Save, RefreshCw, Download, Upload, Trash2,
  Eye, EyeOff, Lock, Unlock, AlertTriangle
} from 'lucide-react'
import { GameUser } from '@/types/game'
import { cn } from '@/lib/utils'

interface SettingsPanelProps {
  user: GameUser
  onUserUpdate?: (updatedUser: GameUser) => void
  className?: string
}

interface UserPreferences {
  notifications: {
    email: boolean
    push: boolean
    inApp: boolean
    questReminders: boolean
    achievementAlerts: boolean
    energyAlerts: boolean
    weeklyReports: boolean
  }
  gameplay: {
    difficulty: 'easy' | 'normal' | 'hard' | 'expert'
    autoAcceptQuests: boolean
    showHints: boolean
    celebrationAnimations: boolean
    soundEffects: boolean
    backgroundMusic: boolean
    energyGoal: number
    co2Goal: number
    costSavingsGoal: number
  }
  privacy: {
    shareData: boolean
    publicProfile: boolean
    leaderboardParticipation: boolean
    analyticsTracking: boolean
  }
  display: {
    theme: 'light' | 'dark' | 'auto'
    colorScheme: 'default' | 'eco' | 'blue' | 'purple'
    showAnimations: boolean
    compactMode: boolean
    language: string
    timezone: string
  }
}

interface DeviceSettings {
  smartHome: {
    enabled: boolean
    autoOptimization: boolean
    scheduleControl: boolean
    energyThreshold: number
    costThreshold: number
  }
  integrations: {
    weatherService: boolean
    energyProvider: boolean
    socialMedia: boolean
    calendar: boolean
  }
}

const SettingSection: React.FC<{
  title: string
  description?: string
  icon: React.ReactNode
  children: React.ReactNode
}> = ({ title, description, icon, children }) => (
  <Card className="mb-6">
    <CardHeader>
      <CardTitle className="flex items-center gap-2">
        {icon}
        {title}
      </CardTitle>
      {description && <p className="text-sm text-gray-600">{description}</p>}
    </CardHeader>
    <CardContent className="space-y-4">
      {children}
    </CardContent>
  </Card>
)

const SettingItem: React.FC<{
  label: string
  description?: string
  children: React.ReactNode
}> = ({ label, description, children }) => (
  <div className="flex items-center justify-between py-2">
    <div className="flex-1">
      <Label className="text-sm font-medium">{label}</Label>
      {description && (
        <p className="text-xs text-gray-500 mt-1">{description}</p>
      )}
    </div>
    <div className="flex items-center gap-2">
      {children}
    </div>
  </div>
)

const SliderSetting: React.FC<{
  label: string
  value: number
  min: number
  max: number
  step?: number
  unit?: string
  onChange: (value: number[]) => void
  description?: string
}> = ({ label, value, min, max, step = 1, unit = '', onChange, description }) => (
  <div className="space-y-2">
    <div className="flex justify-between items-center">
      <Label className="text-sm font-medium">{label}</Label>
      <span className="text-sm text-gray-600">
        {value}{unit}
      </span>
    </div>
    <Slider
      value={[value]}
      onValueChange={onChange}
      max={max}
      min={min}
      step={step}
      className="w-full"
    />
    {description && (
      <p className="text-xs text-gray-500">{description}</p>
    )}
  </div>
)

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  user,
  onUserUpdate,
  className
}) => {
  const [preferences, setPreferences] = useState<UserPreferences>({
    notifications: {
      email: user.preferences?.notifications?.email ?? true,
      push: user.preferences?.notifications?.push ?? true,
      inApp: user.preferences?.notifications?.inApp ?? true,
      questReminders: true,
      achievementAlerts: true,
      energyAlerts: true,
      weeklyReports: true
    },
    gameplay: {
      difficulty: 'normal',
      autoAcceptQuests: false,
      showHints: true,
      celebrationAnimations: true,
      soundEffects: true,
      backgroundMusic: false,
      energyGoal: user.preferences?.energyGoal ?? 50,
      co2Goal: user.preferences?.co2Goal ?? 25,
      costSavingsGoal: 100
    },
    privacy: {
      shareData: true,
      publicProfile: false,
      leaderboardParticipation: true,
      analyticsTracking: true
    },
    display: {
      theme: 'light',
      colorScheme: 'default',
      showAnimations: true,
      compactMode: false,
      language: 'en',
      timezone: 'America/New_York'
    }
  })

  const [deviceSettings, setDeviceSettings] = useState<DeviceSettings>({
    smartHome: {
      enabled: true,
      autoOptimization: true,
      scheduleControl: true,
      energyThreshold: 80,
      costThreshold: 50
    },
    integrations: {
      weatherService: true,
      energyProvider: true,
      socialMedia: false,
      calendar: true
    }
  })

  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    setHasUnsavedChanges(true)
  }, [preferences, deviceSettings])

  const handleSave = async () => {
    setIsSaving(true)
    
    try {
      // Update user preferences
      const updatedUser: GameUser = {
        ...user,
        preferences: {
          ...user.preferences,
          energyGoal: preferences.gameplay.energyGoal,
          co2Goal: preferences.gameplay.co2Goal,
          notifications: preferences.notifications
        }
      }
      
      onUserUpdate?.(updatedUser)
      setHasUnsavedChanges(false)
      
      console.log('Settings saved successfully')
    } catch (error) {
      console.error('Failed to save settings:', error)
    } finally {
      setIsSaving(false)
    }
  }

  const handleReset = () => {
    // Reset to default values
    setPreferences({
      notifications: {
        email: true,
        push: true,
        inApp: true,
        questReminders: true,
        achievementAlerts: true,
        energyAlerts: true,
        weeklyReports: true
      },
      gameplay: {
        difficulty: 'normal',
        autoAcceptQuests: false,
        showHints: true,
        celebrationAnimations: true,
        soundEffects: true,
        backgroundMusic: false,
        energyGoal: 50,
        co2Goal: 25,
        costSavingsGoal: 100
      },
      privacy: {
        shareData: true,
        publicProfile: false,
        leaderboardParticipation: true,
        analyticsTracking: true
      },
      display: {
        theme: 'light',
        colorScheme: 'default',
        showAnimations: true,
        compactMode: false,
        language: 'en',
        timezone: 'America/New_York'
      }
    })
    
    setHasUnsavedChanges(false)
  }

  const exportSettings = () => {
    const settings = { preferences, deviceSettings }
    const dataStr = JSON.stringify(settings, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    
    const link = document.createElement('a')
    link.href = URL.createObjectURL(dataBlob)
    link.download = 'ecoquest-settings.json'
    link.click()
  }

  const importSettings = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const settings = JSON.parse(e.target?.result as string)
        setPreferences(settings.preferences)
        setDeviceSettings(settings.deviceSettings)
      } catch (error) {
        console.error('Failed to import settings:', error)
      }
    }
    reader.readAsText(file)
  }

  return (
    <div className={cn('space-y-6', className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Settings className="w-6 h-6" />
            Settings
          </h2>
          <p className="text-gray-600">
            Customize your EcoQuest experience and preferences
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hasUnsavedChanges && (
            <Badge variant="secondary" className="text-xs">
              Unsaved Changes
            </Badge>
          )}
          
          <Button
            variant="outline"
            size="sm"
            onClick={handleReset}
            disabled={isSaving}
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Reset
          </Button>
          
          <Button
            onClick={handleSave}
            disabled={isSaving || !hasUnsavedChanges}
          >
            <Save className="w-4 h-4 mr-2" />
            {isSaving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="general" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="gameplay">Gameplay</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="privacy">Privacy</TabsTrigger>
          <TabsTrigger value="devices">Devices</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="space-y-6">
          <SettingSection
            title="Display & Appearance"
            description="Customize how EcoQuest looks and feels"
            icon={<Palette className="w-5 h-5" />}
          >
            <SettingItem label="Theme" description="Choose your preferred theme">
              <select
                className="px-3 py-1 border rounded text-sm"
                value={preferences.display.theme}
                onChange={(e) =>
                  setPreferences(prev => ({
                    ...prev,
                    display: { ...prev.display, theme: e.target.value as any }
                  }))
                }
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
                <option value="auto">Auto</option>
              </select>
            </SettingItem>

            <SettingItem label="Color Scheme" description="Choose your preferred color palette">
              <select
                className="px-3 py-1 border rounded text-sm"
                value={preferences.display.colorScheme}
                onChange={(e) =>
                  setPreferences(prev => ({
                    ...prev,
                    display: { ...prev.display, colorScheme: e.target.value as any }
                  }))
                }
              >
                <option value="default">Default</option>
                <option value="eco">Eco Green</option>
                <option value="blue">Ocean Blue</option>
                <option value="purple">Deep Purple</option>
              </select>
            </SettingItem>

            <SettingItem label="Show Animations" description="Enable visual animations">
              <Switch
                checked={preferences.display.showAnimations}
                onCheckedChange={(checked) =>
                  setPreferences(prev => ({
                    ...prev,
                    display: { ...prev.display, showAnimations: checked }
                  }))
                }
              />
            </SettingItem>

            <SettingItem label="Compact Mode" description="Use a more compact interface">
              <Switch
                checked={preferences.display.compactMode}
                onCheckedChange={(checked) =>
                  setPreferences(prev => ({
                    ...prev,
                    display: { ...prev.display, compactMode: checked }
                  }))
                }
              />
            </SettingItem>
          </SettingSection>

          <SettingSection
            title="Language & Region"
            description="Set your language and location preferences"
            icon={<Globe className="w-5 h-5" />}
          >
            <SettingItem label="Language" description="Choose your preferred language">
              <select
                className="px-3 py-1 border rounded text-sm"
                value={preferences.display.language}
                onChange={(e) =>
                  setPreferences(prev => ({
                    ...prev,
                    display: { ...prev.display, language: e.target.value }
                  }))
                }
              >
                <option value="en">English</option>
                <option value="es">Español</option>
                <option value="fr">Français</option>
                <option value="de">Deutsch</option>
              </select>
            </SettingItem>

            <SettingItem label="Timezone" description="Your local timezone">
              <select
                className="px-3 py-1 border rounded text-sm"
                value={preferences.display.timezone}
                onChange={(e) =>
                  setPreferences(prev => ({
                    ...prev,
                    display: { ...prev.display, timezone: e.target.value }
                  }))
                }
              >
                <option value="America/New_York">Eastern Time</option>
                <option value="America/Chicago">Central Time</option>
                <option value="America/Denver">Mountain Time</option>
                <option value="America/Los_Angeles">Pacific Time</option>
              </select>
            </SettingItem>
          </SettingSection>
        </TabsContent>

        <TabsContent value="gameplay" className="space-y-6">
          <SettingSection
            title="Game Difficulty"
            description="Adjust challenge level and assistance options"
            icon={<Target className="w-5 h-5" />}
          >
            <SettingItem label="Difficulty Level" description="Overall game difficulty">
              <select
                className="px-3 py-1 border rounded text-sm"
                value={preferences.gameplay.difficulty}
                onChange={(e) =>
                  setPreferences(prev => ({
                    ...prev,
                    gameplay: { ...prev.gameplay, difficulty: e.target.value as any }
                  }))
                }
              >
                <option value="easy">Easy</option>
                <option value="normal">Normal</option>
                <option value="hard">Hard</option>
                <option value="expert">Expert</option>
              </select>
            </SettingItem>

            <SettingItem label="Auto-Accept Quests" description="Automatically accept suitable quests">
              <Switch
                checked={preferences.gameplay.autoAcceptQuests}
                onCheckedChange={(checked) =>
                  setPreferences(prev => ({
                    ...prev,
                    gameplay: { ...prev.gameplay, autoAcceptQuests: checked }
                  }))
                }
              />
            </SettingItem>

            <SettingItem label="Show Hints" description="Display helpful hints and tips">
              <Switch
                checked={preferences.gameplay.showHints}
                onCheckedChange={(checked) =>
                  setPreferences(prev => ({
                    ...prev,
                    gameplay: { ...prev.gameplay, showHints: checked }
                  }))
                }
              />
            </SettingItem>
          </SettingSection>

          <SettingSection
            title="Goals & Targets"
            description="Set your personal energy and environmental goals"
            icon={<Trophy className="w-5 h-5" />}
          >
            <SliderSetting
              label="Daily Energy Goal"
              value={preferences.gameplay.energyGoal}
              min={10}
              max={200}
              step={5}
              unit=" kWh"
              onChange={(value) =>
                setPreferences(prev => ({
                  ...prev,
                  gameplay: { ...prev.gameplay, energyGoal: value[0] }
                }))
              }
              description="Target energy savings per day"
            />

            <SliderSetting
              label="CO₂ Reduction Goal"
              value={preferences.gameplay.co2Goal}
              min={5}
              max={100}
              step={1}
              unit=" kg"
              onChange={(value) =>
                setPreferences(prev => ({
                  ...prev,
                  gameplay: { ...prev.gameplay, co2Goal: value[0] }
                }))
              }
              description="Target CO₂ reduction per month"
            />

            <SliderSetting
              label="Cost Savings Goal"
              value={preferences.gameplay.costSavingsGoal}
              min={10}
              max={500}
              step={10}
              unit=" $"
              onChange={(value) =>
                setPreferences(prev => ({
                  ...prev,
                  gameplay: { ...prev.gameplay, costSavingsGoal: value[0] }
                }))
              }
              description="Target cost savings per month"
            />
          </SettingSection>

          <SettingSection
            title="Audio & Visual Effects"
            description="Control sounds and celebration animations"
            icon={<Volume2 className="w-5 h-5" />}
          >
            <SettingItem label="Sound Effects" description="Play sound effects">
              <Switch
                checked={preferences.gameplay.soundEffects}
                onCheckedChange={(checked) =>
                  setPreferences(prev => ({
                    ...prev,
                    gameplay: { ...prev.gameplay, soundEffects: checked }
                  }))
                }
              />
            </SettingItem>

            <SettingItem label="Background Music" description="Play ambient background music">
              <Switch
                checked={preferences.gameplay.backgroundMusic}
                onCheckedChange={(checked) =>
                  setPreferences(prev => ({
                    ...prev,
                    gameplay: { ...prev.gameplay, backgroundMusic: checked }
                  }))
                }
              />
            </SettingItem>

            <SettingItem label="Celebration Animations" description="Show animations for achievements">
              <Switch
                checked={preferences.gameplay.celebrationAnimations}
                onCheckedChange={(checked) =>
                  setPreferences(prev => ({
                    ...prev,
                    gameplay: { ...prev.gameplay, celebrationAnimations: checked }
                  }))
                }
              />
            </SettingItem>
          </SettingSection>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-6">
          <SettingSection
            title="Notification Channels"
            description="Choose how you want to receive notifications"
            icon={<Bell className="w-5 h-5" />}
          >
            <SettingItem label="Email Notifications" description="Receive updates via email">
              <Switch
                checked={preferences.notifications.email}
                onCheckedChange={(checked) =>
                  setPreferences(prev => ({
                    ...prev,
                    notifications: { ...prev.notifications, email: checked }
                  }))
                }
              />
            </SettingItem>

            <SettingItem label="Push Notifications" description="Receive mobile push notifications">
              <Switch
                checked={preferences.notifications.push}
                onCheckedChange={(checked) =>
                  setPreferences(prev => ({
                    ...prev,
                    notifications: { ...prev.notifications, push: checked }
                  }))
                }
              />
            </SettingItem>

            <SettingItem label="In-App Notifications" description="Show notifications within the app">
              <Switch
                checked={preferences.notifications.inApp}
                onCheckedChange={(checked) =>
                  setPreferences(prev => ({
                    ...prev,
                    notifications: { ...prev.notifications, inApp: checked }
                  }))
                }
              />
            </SettingItem>
          </SettingSection>

          <SettingSection
            title="Notification Types"
            description="Choose which types of notifications to receive"
            icon={<Smartphone className="w-5 h-5" />}
          >
            <SettingItem label="Quest Reminders" description="Reminders about active quests">
              <Switch
                checked={preferences.notifications.questReminders}
                onCheckedChange={(checked) =>
                  setPreferences(prev => ({
                    ...prev,
                    notifications: { ...prev.notifications, questReminders: checked }
                  }))
                }
              />
            </SettingItem>

            <SettingItem label="Achievement Alerts" description="Notifications when achievements are unlocked">
              <Switch
                checked={preferences.notifications.achievementAlerts}
                onCheckedChange={(checked) =>
                  setPreferences(prev => ({
                    ...prev,
                    notifications: { ...prev.notifications, achievementAlerts: checked }
                  }))
                }
              />
            </SettingItem>

            <SettingItem label="Energy Alerts" description="Notifications about energy usage">
              <Switch
                checked={preferences.notifications.energyAlerts}
                onCheckedChange={(checked) =>
                  setPreferences(prev => ({
                    ...prev,
                    notifications: { ...prev.notifications, energyAlerts: checked }
                  }))
                }
              />
            </SettingItem>

            <SettingItem label="Weekly Reports" description="Weekly summary reports">
              <Switch
                checked={preferences.notifications.weeklyReports}
                onCheckedChange={(checked) =>
                  setPreferences(prev => ({
                    ...prev,
                    notifications: { ...prev.notifications, weeklyReports: checked }
                  }))
                }
              />
            </SettingItem>
          </SettingSection>
        </TabsContent>

        <TabsContent value="privacy" className="space-y-6">
          <SettingSection
            title="Data & Privacy"
            description="Control how your data is used and shared"
            icon={<Shield className="w-5 h-5" />}
          >
            <SettingItem 
              label="Share Usage Data" 
              description="Help improve EcoQuest by sharing anonymous usage data"
            >
              <Switch
                checked={preferences.privacy.shareData}
                onCheckedChange={(checked) =>
                  setPreferences(prev => ({
                    ...prev,
                    privacy: { ...prev.privacy, shareData: checked }
                  }))
                }
              />
            </SettingItem>

            <SettingItem 
              label="Public Profile" 
              description="Make your profile visible to other users"
            >
              <Switch
                checked={preferences.privacy.publicProfile}
                onCheckedChange={(checked) =>
                  setPreferences(prev => ({
                    ...prev,
                    privacy: { ...prev.privacy, publicProfile: checked }
                  }))
                }
              />
            </SettingItem>

            <SettingItem 
              label="Leaderboard Participation" 
              description="Participate in community leaderboards"
            >
              <Switch
                checked={preferences.privacy.leaderboardParticipation}
                onCheckedChange={(checked) =>
                  setPreferences(prev => ({
                    ...prev,
                    privacy: { ...prev.privacy, leaderboardParticipation: checked }
                  }))
                }
              />
            </SettingItem>

            <SettingItem 
              label="Analytics Tracking" 
              description="Allow tracking for analytics and improvements"
            >
              <Switch
                checked={preferences.privacy.analyticsTracking}
                onCheckedChange={(checked) =>
                  setPreferences(prev => ({
                    ...prev,
                    privacy: { ...prev.privacy, analyticsTracking: checked }
                  }))
                }
              />
            </SettingItem>
          </SettingSection>

          <SettingSection
            title="Data Management"
            description="Export, import, or delete your data"
            icon={<Download className="w-5 h-5" />}
          >
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" onClick={exportSettings}>
                <Download className="w-4 h-4 mr-2" />
                Export Settings
              </Button>
              
              <Button variant="outline" className="relative">
                <Upload className="w-4 h-4 mr-2" />
                Import Settings
                <input
                  type="file"
                  accept=".json"
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  onChange={importSettings}
                />
              </Button>
              
              <Button variant="outline" className="text-red-600 border-red-200 hover:bg-red-50">
                <Trash2 className="w-4 h-4 mr-2" />
                Delete Account
              </Button>
            </div>
          </SettingSection>
        </TabsContent>

        <TabsContent value="devices" className="space-y-6">
          <SettingSection
            title="Smart Home Integration"
            description="Configure your smart home devices and automation"
            icon={<Home className="w-5 h-5" />}
          >
            <SettingItem 
              label="Smart Home Enabled" 
              description="Enable smart home device integration"
            >
              <Switch
                checked={deviceSettings.smartHome.enabled}
                onCheckedChange={(checked) =>
                  setDeviceSettings(prev => ({
                    ...prev,
                    smartHome: { ...prev.smartHome, enabled: checked }
                  }))
                }
              />
            </SettingItem>

            <SettingItem 
              label="Auto Optimization" 
              description="Automatically optimize device settings for energy savings"
            >
              <Switch
                checked={deviceSettings.smartHome.autoOptimization}
                onCheckedChange={(checked) =>
                  setDeviceSettings(prev => ({
                    ...prev,
                    smartHome: { ...prev.smartHome, autoOptimization: checked }
                  }))
                }
              />
            </SettingItem>

            <SettingItem 
              label="Schedule Control" 
              description="Allow EcoQuest to control device schedules"
            >
              <Switch
                checked={deviceSettings.smartHome.scheduleControl}
                onCheckedChange={(checked) =>
                  setDeviceSettings(prev => ({
                    ...prev,
                    smartHome: { ...prev.smartHome, scheduleControl: checked }
                  }))
                }
              />
            </SettingItem>
          </SettingSection>

          <SettingSection
            title="Automation Thresholds"
            description="Set triggers for automatic device control"
            icon={<Zap className="w-5 h-5" />}
          >
            <SliderSetting
              label="Energy Threshold"
              value={deviceSettings.smartHome.energyThreshold}
              min={50}
              max={100}
              step={5}
              unit="%"
              onChange={(value) =>
                setDeviceSettings(prev => ({
                  ...prev,
                  smartHome: { ...prev.smartHome, energyThreshold: value[0] }
                }))
              }
              description="Trigger optimization when usage exceeds this percentage"
            />

            <SliderSetting
              label="Cost Threshold"
              value={deviceSettings.smartHome.costThreshold}
              min={10}
              max={200}
              step={10}
              unit=" $"
              onChange={(value) =>
                setDeviceSettings(prev => ({
                  ...prev,
                  smartHome: { ...prev.smartHome, costThreshold: value[0] }
                }))
              }
              description="Trigger alerts when daily cost exceeds this amount"
            />
          </SettingSection>

          <SettingSection
            title="External Integrations"
            description="Connect with external services and platforms"
            icon={<Globe className="w-5 h-5" />}
          >
            <SettingItem 
              label="Weather Service" 
              description="Use weather data for smart optimization"
            >
              <Switch
                checked={deviceSettings.integrations.weatherService}
                onCheckedChange={(checked) =>
                  setDeviceSettings(prev => ({
                    ...prev,
                    integrations: { ...prev.integrations, weatherService: checked }
                  }))
                }
              />
            </SettingItem>

            <SettingItem 
              label="Energy Provider" 
              description="Connect to your utility company for real-time data"
            >
              <Switch
                checked={deviceSettings.integrations.energyProvider}
                onCheckedChange={(checked) =>
                  setDeviceSettings(prev => ({
                    ...prev,
                    integrations: { ...prev.integrations, energyProvider: checked }
                  }))
                }
              />
            </SettingItem>

            <SettingItem 
              label="Calendar Integration" 
              description="Use calendar events for automation scheduling"
            >
              <Switch
                checked={deviceSettings.integrations.calendar}
                onCheckedChange={(checked) =>
                  setDeviceSettings(prev => ({
                    ...prev,
                    integrations: { ...prev.integrations, calendar: checked }
                  }))
                }
              />
            </SettingItem>
          </SettingSection>
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default SettingsPanel