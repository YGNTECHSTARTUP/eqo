// EcoQuest RPG Game Store
// Comprehensive state management for all game systems

import { create } from 'zustand';
import { persist, subscribeWithSelector } from 'zustand/middleware';
import type { 
  GameState, 
  GameUser, 
  Quest, 
  SmartDevice, 
  WeatherData, 
  AirQualityData, 
  SmartMeterReading, 
  EnergyTrend,
  Notification,
  CelebrationEvent,
  DemoSession,
  GameSettings,
  PlayerAvatar
} from '@/types/game';

interface GameStore extends GameState {
  // Authentication & User Management
  setUser: (user: GameUser | null) => void;
  updateUserProfile: (updates: Partial<GameUser>) => void;
  setAuthenticated: (authenticated: boolean) => void;
  
  // Quest System
  setCurrentQuests: (quests: Quest[]) => void;
  addQuest: (quest: Quest) => void;
  updateQuestProgress: (questId: string, progress: Partial<Quest['progress']>) => void;
  completeQuest: (questId: string) => void;
  removeQuest: (questId: string) => void;
  
  // Smart Meter & Energy Data
  setCurrentEnergyReading: (reading: SmartMeterReading) => void;
  addEnergyTrend: (trend: EnergyTrend) => void;
  setEnergyTrends: (trends: EnergyTrend[]) => void;
  updateLastSync: () => void;
  
  // Smart Devices & Home Automation
  setActiveDevices: (devices: SmartDevice[]) => void;
  updateDevice: (deviceId: string, updates: Partial<SmartDevice>) => void;
  addDevice: (device: SmartDevice) => void;
  removeDevice: (deviceId: string) => void;
  
  // Weather & Environmental Data
  setWeatherData: (weather: WeatherData) => void;
  setAirQualityData: (airQuality: AirQualityData) => void;
  
  // Notifications
  addNotification: (notification: Notification) => void;
  markNotificationRead: (notificationId: string) => void;
  clearNotifications: () => void;
  removeNotification: (notificationId: string) => void;
  
  // Celebrations & Achievements
  addCelebration: (celebration: CelebrationEvent) => void;
  processCelebrationQueue: () => CelebrationEvent | null;
  clearCelebrations: () => void;
  
  // Demo & Testing
  setDemoSession: (session: DemoSession | null) => void;
  updateDemoStep: (stepIndex: number, updates: Partial<DemoSession['steps'][0]>) => void;
  
  // Game Settings
  updateGameSettings: (settings: Partial<GameSettings>) => void;
  
  // Loading States
  setLoading: (loading: boolean) => void;
  
  // Utility Actions
  resetGameState: () => void;
  initializeDemo: () => void;
  exportGameData: () => string;
  importGameData: (data: string) => void;
}

// Default game settings
const defaultGameSettings: GameSettings = {
  theme: 'auto',
  language: 'en',
  difficulty: 'normal',
  autoSave: true,
  tutorialCompleted: false,
};

// Initial state
const initialState: GameState = {
  user: null,
  isAuthenticated: false,
  currentQuests: [],
  activeDevices: [],
  weatherData: null,
  airQualityData: null,
  energyData: {
    current: null,
    trends: [],
    lastUpdate: null,
  },
  notifications: [],
  celebrationQueue: [],
  demoSession: null,
  gameSettings: defaultGameSettings,
  isLoading: false,
  lastSync: null,
};

export const useGameStore = create<GameStore>()(
  subscribeWithSelector(
    persist(
      (set, get) => ({
        ...initialState,
        
        // Authentication & User Management
        setUser: (user) => 
          set({ user, isAuthenticated: user !== null }),
          
        updateUserProfile: (updates) => 
          set((state) => ({
            user: state.user ? { ...state.user, ...updates } : null
          })),
          
        setAuthenticated: (isAuthenticated) => 
          set({ isAuthenticated }),
        
        // Quest System
        setCurrentQuests: (currentQuests) => 
          set({ currentQuests }),
          
        addQuest: (quest) => 
          set((state) => ({
            currentQuests: [...state.currentQuests, quest]
          })),
          
        updateQuestProgress: (questId, progressUpdates) => 
          set((state) => ({
            currentQuests: state.currentQuests.map(quest =>
              quest.id === questId 
                ? { ...quest, progress: { ...quest.progress, ...progressUpdates } }
                : quest
            )
          })),
          
        completeQuest: (questId) => 
          set((state) => {
            const completedQuest = state.currentQuests.find(q => q.id === questId);
            if (!completedQuest) return state;
            
            // Update quest status
            const updatedQuests = state.currentQuests.map(quest =>
              quest.id === questId 
                ? { ...quest, status: 'completed' as const, progress: { ...quest.progress, percentage: 100 } }
                : quest
            );
            
            // Add celebration event
            const celebration: CelebrationEvent = {
              id: `celebration-${Date.now()}`,
              type: 'quest_completion',
              userId: state.user?.id || '',
              data: { quest: completedQuest },
              intensity: completedQuest.difficulty === 'legendary' ? 'epic' : 'high',
              animations: [
                { type: 'confetti', duration: 3000, config: {} },
                { type: 'text_animation', duration: 2000, config: { text: 'Quest Completed!' } }
              ],
              sounds: ['quest_complete'],
              duration: 5000,
            };
            
            // Update user stats if user exists
            const updatedUser = state.user ? {
              ...state.user,
              stats: {
                ...state.user.stats,
                questsCompleted: state.user.stats.questsCompleted + 1,
                totalPoints: state.user.stats.totalPoints + completedQuest.rewards.points,
              },
              profile: {
                ...state.user.profile,
                currentXP: state.user.profile.currentXP + completedQuest.rewards.xp,
                totalXP: state.user.profile.totalXP + completedQuest.rewards.xp,
              }
            } : null;
            
            return {
              currentQuests: updatedQuests,
              celebrationQueue: [...state.celebrationQueue, celebration],
              user: updatedUser,
            };
          }),
          
        removeQuest: (questId) => 
          set((state) => ({
            currentQuests: state.currentQuests.filter(quest => quest.id !== questId)
          })),
        
        // Smart Meter & Energy Data
        setCurrentEnergyReading: (reading) => 
          set((state) => ({
            energyData: {
              ...state.energyData,
              current: reading,
              lastUpdate: new Date(),
            }
          })),
          
        addEnergyTrend: (trend) => 
          set((state) => ({
            energyData: {
              ...state.energyData,
              trends: [...state.energyData.trends, trend],
            }
          })),
          
        setEnergyTrends: (trends) => 
          set((state) => ({
            energyData: {
              ...state.energyData,
              trends,
            }
          })),
          
        updateLastSync: () => 
          set({ lastSync: new Date() }),
        
        // Smart Devices & Home Automation
        setActiveDevices: (activeDevices) => 
          set({ activeDevices }),
          
        updateDevice: (deviceId, updates) => 
          set((state) => ({
            activeDevices: state.activeDevices.map(device =>
              device.id === deviceId 
                ? { ...device, ...updates }
                : device
            )
          })),
          
        addDevice: (device) => 
          set((state) => ({
            activeDevices: [...state.activeDevices, device]
          })),
          
        removeDevice: (deviceId) => 
          set((state) => ({
            activeDevices: state.activeDevices.filter(device => device.id !== deviceId)
          })),
        
        // Weather & Environmental Data
        setWeatherData: (weatherData) => 
          set({ weatherData }),
          
        setAirQualityData: (airQualityData) => 
          set({ airQualityData }),
        
        // Notifications
        addNotification: (notification) => 
          set((state) => ({
            notifications: [notification, ...state.notifications].slice(0, 50) // Keep max 50 notifications
          })),
          
        markNotificationRead: (notificationId) => 
          set((state) => ({
            notifications: state.notifications.map(notification =>
              notification.id === notificationId 
                ? { ...notification, read: true }
                : notification
            )
          })),
          
        clearNotifications: () => 
          set({ notifications: [] }),
          
        removeNotification: (notificationId) => 
          set((state) => ({
            notifications: state.notifications.filter(notification => notification.id !== notificationId)
          })),
        
        // Celebrations & Achievements
        addCelebration: (celebration) => 
          set((state) => ({
            celebrationQueue: [...state.celebrationQueue, celebration]
          })),
          
        processCelebrationQueue: () => {
          const state = get();
          const nextCelebration = state.celebrationQueue[0];
          
          if (nextCelebration) {
            set((state) => ({
              celebrationQueue: state.celebrationQueue.slice(1)
            }));
          }
          
          return nextCelebration || null;
        },
        
        clearCelebrations: () => 
          set({ celebrationQueue: [] }),
        
        // Demo & Testing
        setDemoSession: (demoSession) => 
          set({ demoSession }),
          
        updateDemoStep: (stepIndex, updates) => 
          set((state) => {
            if (!state.demoSession) return state;
            
            const updatedSteps = [...state.demoSession.steps];
            updatedSteps[stepIndex] = { ...updatedSteps[stepIndex], ...updates };
            
            return {
              demoSession: {
                ...state.demoSession,
                steps: updatedSteps,
              }
            };
          }),
        
        // Game Settings
        updateGameSettings: (settings) => 
          set((state) => ({
            gameSettings: { ...state.gameSettings, ...settings }
          })),
        
        // Loading States
        setLoading: (isLoading) => 
          set({ isLoading }),
        
        // Utility Actions
        resetGameState: () => 
          set(initialState),
          
        initializeDemo: () => {
          // Create a demo user and initialize demo state
          const demoAvatar: PlayerAvatar = {
            id: 'demo-avatar',
            name: 'Eco Warrior',
            type: 'eco_warrior',
            appearance: {
              skinTone: 'medium',
              hairColor: 'brown',
              outfit: 'eco_suit',
              accessories: ['energy_badge', 'smart_watch']
            },
            stats: {
              energyMastery: 85,
              techSavvy: 70,
              greenThumb: 90,
              leadership: 75
            },
            backstory: 'A passionate environmental advocate dedicated to fighting climate change through smart energy management.',
            specialAbility: 'Energy Sense - Can detect energy waste and optimize consumption patterns'
          };
          
          const demoUser: GameUser = {
            id: 'demo-user',
            email: 'demo@ecoquest.com',
            username: 'EcoChampion',
            avatar: demoAvatar,
            profile: {
              level: 12,
              totalXP: 15600,
              currentXP: 1100,
              xpToNextLevel: 2400,
              title: 'Energy Master',
              joinDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
            },
            stats: {
              totalPoints: 24500,
              energySaved: 847.5,
              co2Reduced: 423.8,
              moneySaved: 156.25,
              questsCompleted: 47,
              achievementsUnlocked: 23,
              streakDays: 12,
            },
            badges: [],
            achievements: [],
            preferences: {
              notifications: {
                questUpdates: true,
                achievements: true,
                dailyReminders: true,
                celebrations: true,
              },
              audio: {
                soundEffects: true,
                backgroundMusic: true,
                volume: 0.7,
              },
              accessibility: {
                highContrast: false,
                largeText: false,
                reducedMotion: false,
              },
            },
            gameSettings: {
              ...defaultGameSettings,
              tutorialCompleted: true,
            },
          };
          
          set({
            user: demoUser,
            isAuthenticated: true,
            gameSettings: { ...defaultGameSettings, tutorialCompleted: true },
          });
        },
        
        exportGameData: () => {
          const state = get();
          return JSON.stringify({
            user: state.user,
            currentQuests: state.currentQuests,
            gameSettings: state.gameSettings,
            lastSync: state.lastSync,
          });
        },
        
        importGameData: (data) => {
          try {
            const importedData = JSON.parse(data);
            set((state) => ({
              ...state,
              ...importedData,
            }));
          } catch (error) {
            console.error('Failed to import game data:', error);
          }
        },
      }),
      {
        name: 'ecoquest-game-store',
        partialize: (state) => ({
          user: state.user,
          currentQuests: state.currentQuests,
          gameSettings: state.gameSettings,
          lastSync: state.lastSync,
        }),
      }
    )
  )
);

// Selectors for common use cases
export const useUser = () => useGameStore((state) => state.user);
export const useIsAuthenticated = () => useGameStore((state) => state.isAuthenticated);
export const useCurrentQuests = () => useGameStore((state) => state.currentQuests);
export const useActiveDevices = () => useGameStore((state) => state.activeDevices);
export const useWeatherData = () => useGameStore((state) => state.weatherData);
export const useEnergyData = () => useGameStore((state) => state.energyData);
export const useNotifications = () => useGameStore((state) => state.notifications);
export const useCelebrationQueue = () => useGameStore((state) => state.celebrationQueue);
export const useGameSettings = () => useGameStore((state) => state.gameSettings);
export const useIsLoading = () => useGameStore((state) => state.isLoading);
export const useDemoSession = () => useGameStore((state) => state.demoSession);

// Action selectors
export const useGameActions = () => useGameStore((state) => ({
  setUser: state.setUser,
  updateUserProfile: state.updateUserProfile,
  setAuthenticated: state.setAuthenticated,
  addQuest: state.addQuest,
  updateQuestProgress: state.updateQuestProgress,
  completeQuest: state.completeQuest,
  setCurrentEnergyReading: state.setCurrentEnergyReading,
  updateDevice: state.updateDevice,
  setWeatherData: state.setWeatherData,
  addNotification: state.addNotification,
  addCelebration: state.addCelebration,
  processCelebrationQueue: state.processCelebrationQueue,
  setDemoSession: state.setDemoSession,
  updateGameSettings: state.updateGameSettings,
  setLoading: state.setLoading,
  initializeDemo: state.initializeDemo,
  resetGameState: state.resetGameState,
}));

// Quest-specific actions
export const useQuestActions = () => useGameStore((state) => ({
  addQuest: state.addQuest,
  updateQuestProgress: state.updateQuestProgress,
  completeQuest: state.completeQuest,
  removeQuest: state.removeQuest,
  setCurrentQuests: state.setCurrentQuests,
}));

// Device-specific actions
export const useDeviceActions = () => useGameStore((state) => ({
  setActiveDevices: state.setActiveDevices,
  updateDevice: state.updateDevice,
  addDevice: state.addDevice,
  removeDevice: state.removeDevice,
}));

// Notification-specific actions
export const useNotificationActions = () => useGameStore((state) => ({
  addNotification: state.addNotification,
  markNotificationRead: state.markNotificationRead,
  clearNotifications: state.clearNotifications,
  removeNotification: state.removeNotification,
}));