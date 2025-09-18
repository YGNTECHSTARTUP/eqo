// Core Game Types for EcoQuest RPG
// Based on the game folder documentation

export type UserId = string;
export type QuestId = string;
export type AchievementId = string;
export type DeviceId = string;

// Player Avatar & Character System
export interface PlayerAvatar {
  id: string;
  name: string;
  type: 'eco_warrior' | 'tech_wizard' | 'green_guardian' | 'energy_sage';
  appearance: {
    skinTone: string;
    hairColor: string;
    outfit: string;
    accessories: string[];
  };
  stats: {
    energyMastery: number;
    techSavvy: number;
    greenThumb: number;
    leadership: number;
  };
  backstory: string;
  specialAbility: string;
}

// User Profile & Game State
export interface GameUser {
  id: UserId;
  email: string;
  username: string;
  avatar: PlayerAvatar;
  profile: {
    level: number;
    totalXP: number;
    currentXP: number;
    xpToNextLevel: number;
    title: string;
    joinDate: Date;
  };
  stats: {
    totalPoints: number;
    energySaved: number; // in kWh
    co2Reduced: number; // in kg
    moneySaved: number; // in currency
    questsCompleted: number;
    achievementsUnlocked: number;
    streakDays: number;
  };
  badges: Badge[];
  achievements: Achievement[];
  preferences: UserPreferences;
  gameSettings: GameSettings;
}

export interface UserPreferences {
  notifications: {
    questUpdates: boolean;
    achievements: boolean;
    dailyReminders: boolean;
    celebrations: boolean;
  };
  audio: {
    soundEffects: boolean;
    backgroundMusic: boolean;
    volume: number;
  };
  accessibility: {
    highContrast: boolean;
    largeText: boolean;
    reducedMotion: boolean;
  };
}

export interface GameSettings {
  theme: 'light' | 'dark' | 'auto';
  language: string;
  difficulty: 'easy' | 'normal' | 'hard' | 'expert';
  autoSave: boolean;
  tutorialCompleted: boolean;
}

// Smart Meter & Energy Data
export interface SmartMeterReading {
  timestamp: Date;
  deviceId: DeviceId;
  powerConsumption: number; // in watts
  voltage: number;
  current: number;
  frequency: number;
  powerFactor: number;
  energyUsed: number; // kWh for this reading period
  cost: number;
  efficiency: number; // percentage
  metadata: {
    temperature?: number;
    humidity?: number;
    location?: string;
  };
}

export interface EnergyTrend {
  period: 'hourly' | 'daily' | 'weekly' | 'monthly';
  data: {
    timestamp: Date;
    consumption: number;
    cost: number;
    efficiency: number;
  }[];
  trend: 'increasing' | 'decreasing' | 'stable';
  changePercentage: number;
}

// Home Automation & Smart Devices
export interface SmartDevice {
  id: DeviceId;
  name: string;
  type: 'thermostat' | 'lights' | 'plugs' | 'appliance' | 'solar' | 'battery';
  location: string;
  status: 'online' | 'offline' | 'error';
  currentPower: number;
  isControllable: boolean;
  capabilities: DeviceCapability[];
  settings: DeviceSettings;
  energyImpact: EnergyImpact;
}

export interface DeviceCapability {
  type: 'power_control' | 'temperature' | 'brightness' | 'schedule' | 'mode';
  currentValue: any;
  range: {
    min: number;
    max: number;
  };
  unit: string;
}

export interface DeviceSettings {
  [key: string]: any;
  schedules?: Schedule[];
  automations?: Automation[];
}

export interface Schedule {
  id: string;
  name: string;
  days: number[]; // 0-6 (Sunday-Saturday)
  time: string;
  action: DeviceAction;
  enabled: boolean;
}

export interface Automation {
  id: string;
  name: string;
  trigger: AutomationTrigger;
  conditions: AutomationCondition[];
  actions: DeviceAction[];
  enabled: boolean;
}

export interface AutomationTrigger {
  type: 'time' | 'sensor' | 'energy_usage' | 'weather' | 'quest_progress';
  value: any;
}

export interface AutomationCondition {
  type: 'time_range' | 'weather' | 'energy_price' | 'occupancy';
  operator: 'equals' | 'greater_than' | 'less_than' | 'between';
  value: any;
}

export interface DeviceAction {
  type: 'set_power' | 'set_temperature' | 'set_brightness' | 'set_mode';
  value: any;
}

export interface EnergyImpact {
  estimatedSavings: number; // per day in kWh
  co2Reduction: number; // kg per day
  costSavings: number; // currency per day
}

// Weather & Environmental Data
export interface WeatherData {
  location: {
    city: string;
    country: string;
    coordinates: {
      lat: number;
      lon: number;
    };
  };
  current: {
    temperature: number;
    humidity: number;
    windSpeed: number;
    condition: string;
    icon: string;
    uvIndex: number;
    pressure: number;
    visibility: number;
  };
  forecast: WeatherForecast[];
  alerts: WeatherAlert[];
  timestamp: Date;
}

export interface WeatherForecast {
  date: Date;
  high: number;
  low: number;
  condition: string;
  icon: string;
  precipitation: number;
  humidity: number;
  windSpeed: number;
}

export interface WeatherAlert {
  id: string;
  type: 'heatwave' | 'cold_snap' | 'storm' | 'high_wind' | 'air_quality';
  severity: 'low' | 'moderate' | 'high' | 'extreme';
  title: string;
  description: string;
  startTime: Date;
  endTime: Date;
  recommendations: string[];
}

export interface AirQualityData {
  aqi: number; // Air Quality Index
  level: 'good' | 'moderate' | 'unhealthy_sensitive' | 'unhealthy' | 'very_unhealthy' | 'hazardous';
  pollutants: {
    pm25: number;
    pm10: number;
    no2: number;
    so2: number;
    co: number;
    o3: number;
  };
  healthRecommendations: string[];
  timestamp: Date;
}

// Quest System
export interface Quest {
  id: QuestId;
  title: string;
  description: string;
  type: 'daily' | 'weekly' | 'special' | 'achievement' | 'social';
  category: 'energy_saving' | 'device_optimization' | 'weather_adaptive' | 'social_challenge' | 'learning';
  difficulty: 'easy' | 'medium' | 'hard' | 'legendary';
  
  // Quest mechanics
  objectives: QuestObjective[];
  rewards: QuestReward;
  
  // Timing
  startDate: Date;
  endDate: Date;
  duration: number; // in milliseconds
  
  // Progress tracking
  progress: QuestProgress;
  status: 'available' | 'active' | 'completed' | 'expired' | 'locked';
  
  // AI Generation metadata
  generatedBy: 'ai' | 'system' | 'user';
  context: QuestGenerationContext;
  
  // Requirements
  prerequisites: QuestPrerequisite[];
  
  // Narrative elements
  narrative: {
    intro: string;
    completion: string;
    flavor: string;
  };
}

export interface QuestObjective {
  id: string;
  description: string;
  type: 'reduce_consumption' | 'maintain_efficiency' | 'use_device' | 'save_amount' | 'streak' | 'social';
  target: {
    value: number;
    unit: string;
    comparator: 'less_than' | 'greater_than' | 'equals' | 'maintain';
  };
  current: number;
  completed: boolean;
  weight: number; // for calculating overall progress
}

export interface QuestProgress {
  percentage: number;
  completedObjectives: number;
  totalObjectives: number;
  milestones: QuestMilestone[];
  startTime: Date;
  lastUpdate: Date;
}

export interface QuestMilestone {
  percentage: number;
  title: string;
  reward: QuestReward;
  achieved: boolean;
  achievedAt?: Date;
}

export interface QuestReward {
  xp: number;
  points: number;
  currency?: number;
  items?: RewardItem[];
  badges?: string[];
  titles?: string[];
  unlocks?: string[]; // New features, quests, etc.
}

export interface RewardItem {
  id: string;
  name: string;
  type: 'avatar_item' | 'decoration' | 'boost' | 'resource';
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  description: string;
  icon: string;
}

export interface QuestPrerequisite {
  type: 'level' | 'achievement' | 'quest_completed' | 'device_connected' | 'tutorial_completed';
  value: any;
}

export interface QuestGenerationContext {
  triggers: string[]; // What triggered this quest generation
  weatherConditions?: WeatherData;
  energyPatterns?: EnergyTrend[];
  userBehavior?: UserBehaviorPattern;
  seasonality?: string;
  communityGoals?: CommunityGoal[];
}

// Achievement System
export interface Achievement {
  id: AchievementId;
  name: string;
  description: string;
  category: 'energy_master' | 'tech_guru' | 'green_champion' | 'social_leader' | 'milestone';
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  
  // Visual representation
  icon: string;
  badge: Badge;
  
  // Requirements
  requirements: AchievementRequirement[];
  
  // Rewards
  rewards: QuestReward;
  
  // Progress
  progress: AchievementProgress;
  
  // Status
  status: 'locked' | 'in_progress' | 'completed';
  unlockedAt?: Date;
  
  // Metadata
  isSecret: boolean; // Hidden achievements
  difficulty: number; // 1-10 scale
  estimatedTime: string;
}

export interface AchievementRequirement {
  type: 'energy_saved' | 'quests_completed' | 'streak_days' | 'device_usage' | 'social_interaction';
  target: number;
  current: number;
  unit: string;
}

export interface AchievementProgress {
  percentage: number;
  currentValues: { [key: string]: number };
  milestones: AchievementMilestone[];
}

export interface AchievementMilestone {
  name: string;
  percentage: number;
  completed: boolean;
  reward?: QuestReward;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  category: string;
  earnedAt?: Date;
}

// Social & Community Features
export interface CommunityGoal {
  id: string;
  title: string;
  description: string;
  target: {
    type: 'energy_saved' | 'co2_reduced' | 'participants' | 'quests_completed';
    value: number;
    unit: string;
  };
  current: number;
  participants: number;
  startDate: Date;
  endDate: Date;
  rewards: QuestReward;
  status: 'active' | 'completed' | 'expired';
}

export interface UserBehaviorPattern {
  userId: UserId;
  patterns: {
    activeHours: number[];
    peakUsageTimes: string[];
    preferredQuestTypes: string[];
    deviceUsagePatterns: DeviceUsagePattern[];
    responseToWeather: WeatherResponsePattern[];
  };
  lastUpdated: Date;
}

export interface DeviceUsagePattern {
  deviceType: string;
  usageHours: number[];
  efficiency: number;
  controlFrequency: number;
}

export interface WeatherResponsePattern {
  weatherType: string;
  energyChangePercentage: number;
  deviceAdjustments: string[];
}

// Real-time Game Events
export interface GameEvent {
  id: string;
  type: 'quest_progress' | 'achievement_unlock' | 'device_status' | 'weather_alert' | 'community_update';
  userId: UserId;
  data: any;
  timestamp: Date;
  processed: boolean;
}

// Celebration & Notification System
export interface CelebrationEvent {
  id: string;
  type: 'quest_completion' | 'level_up' | 'achievement_unlock' | 'milestone_reached' | 'badge_earned';
  userId: UserId;
  data: any;
  intensity: 'low' | 'medium' | 'high' | 'epic';
  animations: CelebrationAnimation[];
  sounds: string[];
  duration: number;
}

export interface CelebrationAnimation {
  type: 'confetti' | 'fireworks' | 'glow' | 'particles' | 'text_animation';
  duration: number;
  config: any;
}

export interface Notification {
  id: string;
  userId: UserId;
  type: 'info' | 'success' | 'warning' | 'error' | 'achievement';
  title: string;
  message: string;
  data?: any;
  timestamp: Date;
  read: boolean;
  actionButton?: {
    text: string;
    action: string;
  };
  priority: 'low' | 'medium' | 'high' | 'critical';
  channels: ('in_app' | 'push' | 'email')[];
}

// Demo & Testing
export interface DemoSession {
  id: string;
  scenario: string;
  user: GameUser;
  startTime: Date;
  endTime?: Date;
  steps: DemoStep[];
  currentStep: number;
  autoMode: boolean;
  config: DemoConfig;
}

export interface DemoStep {
  id: string;
  name: string;
  type: string;
  data: any;
  duration: number;
  completed: boolean;
  timestamp?: Date;
}

export interface DemoConfig {
  acceleratedTime: boolean;
  simulatedData: boolean;
  showMetrics: boolean;
  audienceMode: boolean;
  autoProgress: boolean;
}

// API Response Types
export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  timestamp: Date;
}

// Game Store State
export interface GameState {
  user: GameUser | null;
  isAuthenticated: boolean;
  currentQuests: Quest[];
  activeDevices: SmartDevice[];
  weatherData: WeatherData | null;
  airQualityData: AirQualityData | null;
  energyData: {
    current: SmartMeterReading | null;
    trends: EnergyTrend[];
    lastUpdate: Date | null;
  };
  notifications: Notification[];
  celebrationQueue: CelebrationEvent[];
  demoSession: DemoSession | null;
  gameSettings: GameSettings;
  isLoading: boolean;
  lastSync: Date | null;
}