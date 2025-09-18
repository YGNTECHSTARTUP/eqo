// Quest System Types and Interfaces
// Comprehensive type definitions for quest management and gamification in EcoQuest RPG

export interface Quest {
  id: string;
  userId: string;
  title: string;
  description?: string;
  type: QuestType;
  difficulty: QuestDifficulty;
  category?: QuestCategory;
  status: QuestStatus;
  progressPercentage: number;
  xpReward: number;
  pointsReward: number;
  currencyReward: number; // Coins/EcoPoints
  expiresAt?: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  
  // Quest structure
  objectives: QuestObjective[];
  
  // Metadata for quest generation and tracking
  metadata?: QuestMetadata;
  
  // Achievement unlock potential
  achievementId?: string;
}

export type QuestType = 
  | 'energy_optimization'
  | 'device_control'
  | 'efficiency_improvement'
  | 'cost_reduction'
  | 'environmental_impact'
  | 'automation_setup'
  | 'learning'
  | 'social'
  | 'milestone'
  | 'daily_challenge'
  | 'weekly_challenge'
  | 'special_event';

export type QuestDifficulty = 
  | 'easy'    // 5-15 XP, simple single-action quests
  | 'medium'  // 15-40 XP, multi-step or timed quests
  | 'hard'    // 40-100 XP, complex objectives or long-term goals
  | 'legendary'; // 100+ XP, major achievements or rare challenges

export type QuestCategory = 
  | 'smart_home'
  | 'energy_saving'
  | 'automation'
  | 'learning'
  | 'environmental'
  | 'social'
  | 'personal_goals';

export type QuestStatus = 
  | 'active'      // Currently available and in progress
  | 'completed'   // Successfully completed
  | 'failed'      // Failed due to expiration or conditions
  | 'expired'     // Time limit exceeded
  | 'abandoned'   // Manually abandoned by user
  | 'locked';     // Not yet available (prerequisite not met)

export interface QuestObjective {
  id: string;
  questId: string;
  description: string;
  type: ObjectiveType;
  target?: number;
  current: number;
  unit?: string;
  completed: boolean;
  completedAt?: Date;
  createdAt: Date;
  
  // Objective-specific data
  parameters?: Record<string, any>;
}

export type ObjectiveType = 
  | 'action'           // Perform specific device actions
  | 'measurement'      // Achieve specific energy measurements
  | 'threshold'        // Reach or maintain certain levels
  | 'duration'         // Maintain state for time period
  | 'sequence'         // Complete actions in specific order
  | 'efficiency'       // Achieve efficiency targets
  | 'cost_saving'      // Save specific amount of money
  | 'device_usage'     // Use devices in specific ways
  | 'automation_rule'  // Set up automation rules
  | 'learning_module'; // Complete educational content

export interface QuestMetadata {
  generatedBy?: 'ai' | 'template' | 'user' | 'system';
  weatherConditions?: {
    temperature: number;
    condition: string;
    season: string;
  };
  userContext?: {
    level: number;
    totalDevices: number;
    averageConsumption: number;
    completedQuests: number;
  };
  aiPrompt?: string;
  templateId?: string;
  tags?: string[];
  estimatedDuration?: number; // minutes
  prerequisiteQuests?: string[];
  unlockRequirements?: {
    level?: number;
    achievementIds?: string[];
    completedQuestIds?: string[];
  };
}

export interface QuestReward {
  xp: number;
  points: number;
  currency: number;
  items?: RewardItem[];
  achievements?: string[]; // Achievement IDs to unlock
  unlockFeatures?: string[]; // Features to unlock
}

export interface RewardItem {
  type: 'badge' | 'title' | 'theme' | 'avatar' | 'power_up';
  id: string;
  name: string;
  description: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

// API Request/Response Types
export interface CreateQuestRequest {
  type?: QuestType;
  difficulty?: QuestDifficulty;
  category?: QuestCategory;
  customPrompt?: string;
  useWeatherData?: boolean;
  templateId?: string;
}

export interface UpdateQuestProgressRequest {
  objectiveId: string;
  progress: number;
  completed?: boolean;
}

export interface QuestListResponse {
  quests: Quest[];
  total: number;
  page: number;
  limit: number;
  stats: QuestStats;
}

export interface QuestResponse {
  quest: Quest;
  availableActions?: string[];
  similarQuests?: Quest[];
}

export interface QuestCompletionResponse {
  success: boolean;
  message: string;
  rewards: QuestReward;
  levelUp?: {
    oldLevel: number;
    newLevel: number;
    newXp: number;
  };
  achievementsUnlocked?: Array<{
    id: string;
    name: string;
    description: string;
  }>;
  newQuestsUnlocked?: Quest[];
}

export interface QuestStats {
  totalQuests: number;
  activeQuests: number;
  completedQuests: number;
  failedQuests: number;
  totalXpEarned: number;
  totalCurrencyEarned: number;
  averageCompletionTime: number; // minutes
  questsByType: Record<QuestType, number>;
  questsByDifficulty: Record<QuestDifficulty, number>;
  streakCount: number; // Current daily quest streak
  longestStreak: number;
}

// Quest Template System
export interface QuestTemplate {
  id: string;
  title: string;
  description: string;
  type: QuestType;
  difficulty: QuestDifficulty;
  category: QuestCategory;
  objectives: QuestObjectiveTemplate[];
  rewards: QuestReward;
  requirements?: {
    minLevel?: number;
    devices?: string[]; // Required device types
    achievements?: string[];
  };
  isActive: boolean;
  weight: number; // Selection probability weight
  tags: string[];
}

export interface QuestObjectiveTemplate {
  description: string;
  type: ObjectiveType;
  target?: number;
  unit?: string;
  parameters?: Record<string, any>;
}

// Quest Generation System
export interface QuestGenerationRequest {
  userId: string;
  type?: QuestType;
  difficulty?: QuestDifficulty;
  category?: QuestCategory;
  weatherData?: WeatherData;
  userContext?: UserQuestContext;
  customPrompt?: string;
  templateId?: string;
}

export interface WeatherData {
  temperature: number;
  condition: string;
  humidity: number;
  season: string;
  location: string;
}

export interface UserQuestContext {
  level: number;
  xp: number;
  totalDevices: number;
  deviceTypes: string[];
  averageDailyConsumption: number;
  recentCompletions: number;
  preferredDifficulty?: QuestDifficulty;
  interests: string[];
  playStyle: 'casual' | 'competitive' | 'educational' | 'explorer';
}

// AI Quest Generation
export interface AIQuestPrompt {
  template: string;
  variables: Record<string, any>;
  context: {
    user: UserQuestContext;
    weather?: WeatherData;
    devices: Array<{
      type: string;
      name: string;
      room: string;
      consumption: number;
    }>;
    recentActivity: string[];
  };
}

// Quest Progress Tracking
export interface QuestProgressUpdate {
  questId: string;
  objectiveId?: string;
  progressDelta: number;
  source: 'device_action' | 'manual' | 'automation' | 'measurement';
  metadata?: {
    deviceId?: string;
    actionType?: string;
    energyImpact?: number;
    timestamp: Date;
  };
}

export interface QuestTrigger {
  type: 'device_action' | 'energy_threshold' | 'time_based' | 'achievement';
  conditions: Record<string, any>;
  questIds: string[];
}

// Gamification Integration
export interface LevelSystem {
  level: number;
  currentXp: number;
  xpToNextLevel: number;
  totalXpRequired: number;
  perks: string[];
  unlockedFeatures: string[];
}

export interface CurrencySystem {
  coins: number;
  ecoPoints: number;
  premiumCurrency: number;
  totalEarned: number;
  totalSpent: number;
}

// Quest Analytics
export interface QuestAnalytics {
  completionRate: number;
  averageTimeToComplete: number; // minutes
  popularCategories: Array<{ category: QuestCategory; count: number }>;
  difficultyDistribution: Record<QuestDifficulty, number>;
  seasonalTrends: Array<{
    month: string;
    completions: number;
    averageXp: number;
  }>;
  userEngagement: {
    dailyActiveUsers: number;
    questsPerUser: number;
    retentionRate: number;
  };
}

// Validation Rules
export interface QuestValidationRule {
  field: string;
  required: boolean;
  type: 'string' | 'number' | 'boolean' | 'enum' | 'array';
  min?: number;
  max?: number;
  enumValues?: string[];
  customValidator?: (value: any) => boolean;
}

export const QUEST_VALIDATION_RULES: QuestValidationRule[] = [
  { field: 'title', required: true, type: 'string', min: 1, max: 100 },
  { field: 'type', required: true, type: 'enum', enumValues: [
    'energy_optimization', 'device_control', 'efficiency_improvement',
    'cost_reduction', 'environmental_impact', 'automation_setup',
    'learning', 'social', 'milestone', 'daily_challenge', 'weekly_challenge', 'special_event'
  ]},
  { field: 'difficulty', required: true, type: 'enum', enumValues: ['easy', 'medium', 'hard', 'legendary'] },
  { field: 'xpReward', required: true, type: 'number', min: 1, max: 1000 },
  { field: 'pointsReward', required: true, type: 'number', min: 0, max: 10000 },
  { field: 'currencyReward', required: true, type: 'number', min: 0, max: 1000 },
];

// Quest Difficulty Scaling
export const QUEST_DIFFICULTY_SCALING = {
  easy: {
    xpRange: [5, 15],
    pointsRange: [10, 50],
    currencyRange: [1, 5],
    maxObjectives: 1,
    timeLimit: 24 * 60, // 24 hours in minutes
  },
  medium: {
    xpRange: [15, 40],
    pointsRange: [50, 150],
    currencyRange: [5, 15],
    maxObjectives: 3,
    timeLimit: 48 * 60, // 48 hours in minutes
  },
  hard: {
    xpRange: [40, 100],
    pointsRange: [150, 400],
    currencyRange: [15, 40],
    maxObjectives: 5,
    timeLimit: 168 * 60, // 7 days in minutes
  },
  legendary: {
    xpRange: [100, 250],
    pointsRange: [400, 1000],
    currencyRange: [40, 100],
    maxObjectives: 7,
    timeLimit: 720 * 60, // 30 days in minutes
  }
};

// Default Quest Categories
export const QUEST_CATEGORIES = {
  smart_home: {
    name: 'Smart Home',
    description: 'Master your connected devices',
    icon: '🏠',
    color: '#3B82F6'
  },
  energy_saving: {
    name: 'Energy Saving',
    description: 'Reduce consumption and save money',
    icon: '⚡',
    color: '#10B981'
  },
  automation: {
    name: 'Automation',
    description: 'Set up smart rules and schedules',
    icon: '🤖',
    color: '#8B5CF6'
  },
  learning: {
    name: 'Learning',
    description: 'Expand your eco-knowledge',
    icon: '📚',
    color: '#F59E0B'
  },
  environmental: {
    name: 'Environmental',
    description: 'Reduce your carbon footprint',
    icon: '🌱',
    color: '#059669'
  },
  social: {
    name: 'Social',
    description: 'Connect with the eco-community',
    icon: '👥',
    color: '#DC2626'
  },
  personal_goals: {
    name: 'Personal Goals',
    description: 'Achieve your custom targets',
    icon: '🎯',
    color: '#7C3AED'
  }
};