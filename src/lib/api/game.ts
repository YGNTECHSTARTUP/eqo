import { apiClient, ApiResponse } from './client';

// Game-related types
export interface Quest {
  id: string;
  title: string;
  description: string;
  type: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'SPECIAL' | 'CHALLENGE';
  category: 'ENERGY_SAVING' | 'AUTOMATION' | 'MONITORING' | 'SOCIAL' | 'EXPLORATION';
  status: 'AVAILABLE' | 'IN_PROGRESS' | 'COMPLETED' | 'EXPIRED' | 'LOCKED';
  difficulty: 'EASY' | 'MEDIUM' | 'HARD' | 'EXPERT';
  priority: number;
  xpReward: number;
  coinReward?: number;
  itemRewards?: string[];
  requirements?: QuestRequirement[];
  progress: QuestProgress;
  deadline?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface QuestRequirement {
  type: 'LEVEL' | 'QUEST' | 'ACHIEVEMENT' | 'DEVICE' | 'ENERGY_SAVING';
  value: string | number;
  description: string;
}

export interface QuestProgress {
  current: number;
  target: number;
  percentage: number;
  milestones?: QuestMilestone[];
}

export interface QuestMilestone {
  target: number;
  reward: {
    xp?: number;
    coins?: number;
    items?: string[];
  };
  reached: boolean;
  reachedAt?: string;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  category: 'ENERGY_SAVER' | 'AUTOMATION_EXPERT' | 'ECO_WARRIOR' | 'SOCIAL' | 'MILESTONE';
  tier: 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM' | 'DIAMOND';
  icon: string;
  rarity: 'COMMON' | 'UNCOMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';
  points: number;
  xpReward: number;
  coinReward?: number;
  itemRewards?: string[];
  requirements: AchievementRequirement[];
  progress: AchievementProgress;
  unlockedAt?: string;
  secret?: boolean;
  createdAt: string;
}

export interface AchievementRequirement {
  type: 'ENERGY_SAVED' | 'QUESTS_COMPLETED' | 'DEVICES_CONNECTED' | 'DAYS_ACTIVE' | 'LEVEL_REACHED';
  value: number;
  description: string;
}

export interface AchievementProgress {
  current: number;
  target: number;
  percentage: number;
}

export interface UserGameProfile {
  id: string;
  userId: string;
  level: number;
  xp: number;
  xpToNextLevel: number;
  totalXp: number;
  coins: number;
  energySaved: number;
  co2Reduced: number;
  moneySaved: number;
  streak: {
    current: number;
    longest: number;
    lastActiveDate: string;
  };
  rank: {
    global: number;
    local?: number;
    percentile: number;
  };
  badges: string[];
  title?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GameStats {
  totalUsers: number;
  totalQuests: number;
  totalAchievements: number;
  totalEnergySaved: number;
  totalCo2Reduced: number;
  averageLevel: number;
  topPlayers: UserRanking[];
  recentAchievements: RecentAchievement[];
}

export interface UserRanking {
  userId: string;
  username: string;
  avatar?: string;
  level: number;
  xp: number;
  energySaved: number;
  rank: number;
}

export interface RecentAchievement {
  userId: string;
  username: string;
  avatar?: string;
  achievement: Achievement;
  unlockedAt: string;
}

export interface QuestFilters {
  status?: Quest['status'][];
  type?: Quest['type'][];
  category?: Quest['category'][];
  difficulty?: Quest['difficulty'][];
  sortBy?: 'priority' | 'xpReward' | 'deadline' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export interface AchievementFilters {
  category?: Achievement['category'][];
  tier?: Achievement['tier'][];
  rarity?: Achievement['rarity'][];
  unlocked?: boolean;
  secret?: boolean;
  sortBy?: 'points' | 'unlockedAt' | 'name';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

class GameService {
  private static instance: GameService;

  private constructor() {}

  static getInstance(): GameService {
    if (!GameService.instance) {
      GameService.instance = new GameService();
    }
    return GameService.instance;
  }

  // Quest Management
  async getQuests(filters?: QuestFilters): Promise<ApiResponse<Quest[]>> {
    try {
      const queryParams = new URLSearchParams();
      
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (Array.isArray(value)) {
            value.forEach(item => queryParams.append(key, item));
          } else if (value !== undefined) {
            queryParams.append(key, String(value));
          }
        });
      }
      
      const url = `/game/quests${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
      return await apiClient.get<Quest[]>(url);
    } catch (error) {
      console.error('Get quests error:', error);
      throw error;
    }
  }

  async getQuest(questId: string): Promise<ApiResponse<Quest>> {
    try {
      return await apiClient.get<Quest>(`/game/quests/${questId}`);
    } catch (error) {
      console.error('Get quest error:', error);
      throw error;
    }
  }

  async startQuest(questId: string): Promise<ApiResponse<Quest>> {
    try {
      return await apiClient.post<Quest>(`/game/quests/${questId}/start`);
    } catch (error) {
      console.error('Start quest error:', error);
      throw error;
    }
  }

  async updateQuestProgress(questId: string, progress: number): Promise<ApiResponse<Quest>> {
    try {
      return await apiClient.patch<Quest>(`/game/quests/${questId}/progress`, { progress });
    } catch (error) {
      console.error('Update quest progress error:', error);
      throw error;
    }
  }

  async completeQuest(questId: string): Promise<ApiResponse<Quest>> {
    try {
      return await apiClient.post<Quest>(`/game/quests/${questId}/complete`);
    } catch (error) {
      console.error('Complete quest error:', error);
      throw error;
    }
  }

  async abandonQuest(questId: string): Promise<ApiResponse<void>> {
    try {
      return await apiClient.delete<void>(`/game/quests/${questId}/abandon`);
    } catch (error) {
      console.error('Abandon quest error:', error);
      throw error;
    }
  }

  // Achievement Management
  async getAchievements(filters?: AchievementFilters): Promise<ApiResponse<Achievement[]>> {
    try {
      const queryParams = new URLSearchParams();
      
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (Array.isArray(value)) {
            value.forEach(item => queryParams.append(key, item));
          } else if (value !== undefined) {
            queryParams.append(key, String(value));
          }
        });
      }
      
      const url = `/game/achievements${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
      return await apiClient.get<Achievement[]>(url);
    } catch (error) {
      console.error('Get achievements error:', error);
      throw error;
    }
  }

  async getAchievement(achievementId: string): Promise<ApiResponse<Achievement>> {
    try {
      return await apiClient.get<Achievement>(`/game/achievements/${achievementId}`);
    } catch (error) {
      console.error('Get achievement error:', error);
      throw error;
    }
  }

  async claimAchievement(achievementId: string): Promise<ApiResponse<Achievement>> {
    try {
      return await apiClient.post<Achievement>(`/game/achievements/${achievementId}/claim`);
    } catch (error) {
      console.error('Claim achievement error:', error);
      throw error;
    }
  }

  // User Game Profile
  async getGameProfile(userId?: string): Promise<ApiResponse<UserGameProfile>> {
    try {
      const url = userId ? `/game/profile/${userId}` : '/game/profile';
      return await apiClient.get<UserGameProfile>(url);
    } catch (error) {
      console.error('Get game profile error:', error);
      throw error;
    }
  }

  async updateGameProfile(data: Partial<UserGameProfile>): Promise<ApiResponse<UserGameProfile>> {
    try {
      return await apiClient.patch<UserGameProfile>('/game/profile', data);
    } catch (error) {
      console.error('Update game profile error:', error);
      throw error;
    }
  }

  async addXp(amount: number, source?: string): Promise<ApiResponse<UserGameProfile>> {
    try {
      return await apiClient.post<UserGameProfile>('/game/profile/xp', { amount, source });
    } catch (error) {
      console.error('Add XP error:', error);
      throw error;
    }
  }

  async addCoins(amount: number, source?: string): Promise<ApiResponse<UserGameProfile>> {
    try {
      return await apiClient.post<UserGameProfile>('/game/profile/coins', { amount, source });
    } catch (error) {
      console.error('Add coins error:', error);
      throw error;
    }
  }

  async spendCoins(amount: number, purpose?: string): Promise<ApiResponse<UserGameProfile>> {
    try {
      return await apiClient.post<UserGameProfile>('/game/profile/coins/spend', { amount, purpose });
    } catch (error) {
      console.error('Spend coins error:', error);
      throw error;
    }
  }

  // Leaderboards and Rankings
  async getLeaderboard(type: 'level' | 'xp' | 'energy_saved', limit = 50): Promise<ApiResponse<UserRanking[]>> {
    try {
      return await apiClient.get<UserRanking[]>(`/game/leaderboard/${type}?limit=${limit}`);
    } catch (error) {
      console.error('Get leaderboard error:', error);
      throw error;
    }
  }

  async getUserRanking(userId?: string): Promise<ApiResponse<UserRanking>> {
    try {
      const url = userId ? `/game/ranking/${userId}` : '/game/ranking';
      return await apiClient.get<UserRanking>(url);
    } catch (error) {
      console.error('Get user ranking error:', error);
      throw error;
    }
  }

  // Game Statistics
  async getGameStats(): Promise<ApiResponse<GameStats>> {
    try {
      return await apiClient.get<GameStats>('/game/stats');
    } catch (error) {
      console.error('Get game stats error:', error);
      throw error;
    }
  }

  async getUserStats(userId?: string): Promise<ApiResponse<any>> {
    try {
      const url = userId ? `/game/stats/user/${userId}` : '/game/stats/user';
      return await apiClient.get<any>(url);
    } catch (error) {
      console.error('Get user stats error:', error);
      throw error;
    }
  }

  // Daily Check-in
  async checkIn(): Promise<ApiResponse<{ reward: any; streak: number }>> {
    try {
      return await apiClient.post<{ reward: any; streak: number }>('/game/checkin');
    } catch (error) {
      console.error('Check-in error:', error);
      throw error;
    }
  }

  async getCheckInStatus(): Promise<ApiResponse<{ canCheckIn: boolean; streak: number; lastCheckIn: string }>> {
    try {
      return await apiClient.get<{ canCheckIn: boolean; streak: number; lastCheckIn: string }>('/game/checkin/status');
    } catch (error) {
      console.error('Get check-in status error:', error);
      throw error;
    }
  }

  // Rewards and Items
  async getInventory(): Promise<ApiResponse<any[]>> {
    try {
      return await apiClient.get<any[]>('/game/inventory');
    } catch (error) {
      console.error('Get inventory error:', error);
      throw error;
    }
  }

  async useItem(itemId: string): Promise<ApiResponse<any>> {
    try {
      return await apiClient.post<any>(`/game/inventory/${itemId}/use`);
    } catch (error) {
      console.error('Use item error:', error);
      throw error;
    }
  }

  // Social Features
  async getFriends(): Promise<ApiResponse<UserRanking[]>> {
    try {
      return await apiClient.get<UserRanking[]>('/game/social/friends');
    } catch (error) {
      console.error('Get friends error:', error);
      throw error;
    }
  }

  async addFriend(userId: string): Promise<ApiResponse<void>> {
    try {
      return await apiClient.post<void>('/game/social/friends', { userId });
    } catch (error) {
      console.error('Add friend error:', error);
      throw error;
    }
  }

  async removeFriend(userId: string): Promise<ApiResponse<void>> {
    try {
      return await apiClient.delete<void>(`/game/social/friends/${userId}`);
    } catch (error) {
      console.error('Remove friend error:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const gameService = GameService.getInstance();
export default gameService;