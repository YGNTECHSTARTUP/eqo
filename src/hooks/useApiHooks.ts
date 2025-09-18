import { useState } from 'react';
import { useApi, useMutation, useInvalidateCache, usePagination } from './useApi';
import { authService, User, LoginCredentials, RegisterData } from '@/lib/api/auth';
import { gameService, Quest, Achievement, UserGameProfile, QuestFilters, AchievementFilters } from '@/lib/api/game';
import { smartHomeService, SmartDevice, EnergyStats, Room, DeviceFilters } from '@/lib/api/smarthome';

// Authentication Hooks
export function useCurrentUser() {
  return useApi(
    () => authService.getCurrentUser(),
    [],
    {
      immediate: false, // Don't auto-fetch, let auth context handle it
      showToast: false,
      staleTime: 300000, // 5 minutes
    }
  );
}

export function useLogin() {
  const invalidateCache = useInvalidateCache();
  
  return useMutation(
    (credentials: LoginCredentials) => authService.login(credentials),
    {
      onSuccess: (data) => {
        invalidateCache(); // Clear all cached data on login
      },
      showToast: true,
    }
  );
}

export function useRegister() {
  const invalidateCache = useInvalidateCache();
  
  return useMutation(
    (data: RegisterData) => authService.register(data),
    {
      onSuccess: (data) => {
        invalidateCache(); // Clear all cached data on register
      },
      showToast: true,
    }
  );
}

export function useLogout() {
  const invalidateCache = useInvalidateCache();
  
  return useMutation(
    () => authService.logout(),
    {
      onSuccess: () => {
        invalidateCache(); // Clear all cached data on logout
      },
      showToast: true,
    }
  );
}

export function useUpdateProfile() {
  const invalidateCache = useInvalidateCache();
  
  return useMutation(
    (data: Partial<User>) => authService.updateProfile(data),
    {
      onSuccess: () => {
        invalidateCache('getCurrentUser');
      },
      showToast: true,
    }
  );
}

// Game Data Hooks
export function useQuests(filters?: QuestFilters) {
  return useApi(
    () => gameService.getQuests(filters),
    [filters],
    {
      refetchOnWindowFocus: true,
      refetchInterval: 60000, // Refetch every minute
      showToast: false,
    }
  );
}

export function useQuest(questId: string) {
  return useApi(
    () => gameService.getQuest(questId),
    [questId],
    {
      refetchOnWindowFocus: true,
      showToast: false,
    }
  );
}

export function useStartQuest() {
  const invalidateCache = useInvalidateCache();
  
  return useMutation(
    (questId: string) => gameService.startQuest(questId),
    {
      onSuccess: () => {
        invalidateCache('getQuests');
        invalidateCache('getGameProfile');
      },
      showToast: true,
    }
  );
}

export function useCompleteQuest() {
  const invalidateCache = useInvalidateCache();
  
  return useMutation(
    (questId: string) => gameService.completeQuest(questId),
    {
      onSuccess: () => {
        invalidateCache('getQuests');
        invalidateCache('getGameProfile');
        invalidateCache('getAchievements');
      },
      showToast: true,
    }
  );
}

export function useUpdateQuestProgress() {
  const invalidateCache = useInvalidateCache();
  
  return useMutation(
    ({ questId, progress }: { questId: string; progress: number }) => 
      gameService.updateQuestProgress(questId, progress),
    {
      onSuccess: () => {
        invalidateCache('getQuests');
        invalidateCache('getQuest');
      },
      showToast: false, // Don't show toast for progress updates
    }
  );
}

export function useAchievements(filters?: AchievementFilters) {
  return useApi(
    () => gameService.getAchievements(filters),
    [filters],
    {
      refetchOnWindowFocus: true,
      showToast: false,
    }
  );
}

export function useAchievement(achievementId: string) {
  return useApi(
    () => gameService.getAchievement(achievementId),
    [achievementId],
    {
      showToast: false,
    }
  );
}

export function useClaimAchievement() {
  const invalidateCache = useInvalidateCache();
  
  return useMutation(
    (achievementId: string) => gameService.claimAchievement(achievementId),
    {
      onSuccess: () => {
        invalidateCache('getAchievements');
        invalidateCache('getGameProfile');
      },
      showToast: true,
    }
  );
}

export function useGameProfile(userId?: string) {
  return useApi(
    () => gameService.getGameProfile(userId),
    [userId],
    {
      refetchOnWindowFocus: true,
      refetchInterval: 30000, // Refetch every 30 seconds
      showToast: false,
    }
  );
}

export function useLeaderboard(type: 'level' | 'xp' | 'energy_saved', limit = 50) {
  return useApi(
    () => gameService.getLeaderboard(type, limit),
    [type, limit],
    {
      refetchOnWindowFocus: true,
      refetchInterval: 120000, // Refetch every 2 minutes
      showToast: false,
    }
  );
}

export function useGameStats() {
  return useApi(
    () => gameService.getGameStats(),
    [],
    {
      refetchOnWindowFocus: true,
      refetchInterval: 300000, // Refetch every 5 minutes
      showToast: false,
    }
  );
}

export function useCheckIn() {
  const invalidateCache = useInvalidateCache();
  
  return useMutation(
    () => gameService.checkIn(),
    {
      onSuccess: () => {
        invalidateCache('getGameProfile');
        invalidateCache('getCheckInStatus');
      },
      showToast: true,
    }
  );
}

export function useCheckInStatus() {
  return useApi(
    () => gameService.getCheckInStatus(),
    [],
    {
      refetchOnWindowFocus: true,
      showToast: false,
    }
  );
}

// Smart Home Hooks
export function useDevices(filters?: DeviceFilters) {
  return useApi(
    () => smartHomeService.getDevices(filters),
    [filters],
    {
      refetchOnWindowFocus: true,
      refetchInterval: 30000, // Refetch every 30 seconds for real-time updates
      showToast: false,
    }
  );
}

export function useDevice(deviceId: string) {
  return useApi(
    () => smartHomeService.getDevice(deviceId),
    [deviceId],
    {
      refetchOnWindowFocus: true,
      refetchInterval: 10000, // Refetch every 10 seconds for device status
      showToast: false,
    }
  );
}

export function useControlDevice() {
  const invalidateCache = useInvalidateCache();
  
  return useMutation(
    ({ deviceId, action, parameters }: { deviceId: string; action: string; parameters?: Record<string, any> }) =>
      smartHomeService.controlDevice(deviceId, action, parameters),
    {
      onSuccess: () => {
        invalidateCache('getDevices');
        invalidateCache('getDevice');
        invalidateCache('getRooms');
        invalidateCache('getEnergyStats');
      },
      showToast: true,
    }
  );
}

export function useAddDevice() {
  const invalidateCache = useInvalidateCache();
  
  return useMutation(
    (device: Partial<SmartDevice>) => smartHomeService.addDevice(device),
    {
      onSuccess: () => {
        invalidateCache('getDevices');
        invalidateCache('getRooms');
      },
      showToast: true,
    }
  );
}

export function useRemoveDevice() {
  const invalidateCache = useInvalidateCache();
  
  return useMutation(
    (deviceId: string) => smartHomeService.removeDevice(deviceId),
    {
      onSuccess: () => {
        invalidateCache('getDevices');
        invalidateCache('getRooms');
      },
      showToast: true,
    }
  );
}

export function useSyncDevices() {
  const invalidateCache = useInvalidateCache();
  
  return useMutation(
    () => smartHomeService.syncDevices(),
    {
      onSuccess: () => {
        invalidateCache('getDevices');
        invalidateCache('getRooms');
      },
      showToast: true,
    }
  );
}

export function useEnergyStats(deviceId?: string, period = '24h') {
  return useApi(
    () => smartHomeService.getEnergyStats(deviceId, period),
    [deviceId, period],
    {
      refetchOnWindowFocus: true,
      refetchInterval: 60000, // Refetch every minute
      showToast: false,
    }
  );
}

export function useEnergyTrends(period: 'day' | 'week' | 'month' = 'week') {
  return useApi(
    () => smartHomeService.getEnergyTrends(period),
    [period],
    {
      refetchOnWindowFocus: true,
      refetchInterval: 300000, // Refetch every 5 minutes
      showToast: false,
    }
  );
}

export function useEnergyCost(deviceId?: string) {
  return useApi(
    () => smartHomeService.getEnergyCost(deviceId),
    [deviceId],
    {
      refetchOnWindowFocus: true,
      refetchInterval: 60000, // Refetch every minute
      showToast: false,
    }
  );
}

export function useRooms() {
  return useApi(
    () => smartHomeService.getRooms(),
    [],
    {
      refetchOnWindowFocus: true,
      refetchInterval: 60000, // Refetch every minute
      showToast: false,
    }
  );
}

export function useRoom(roomId: string) {
  return useApi(
    () => smartHomeService.getRoom(roomId),
    [roomId],
    {
      refetchOnWindowFocus: true,
      refetchInterval: 30000, // Refetch every 30 seconds
      showToast: false,
    }
  );
}

export function useCreateRoom() {
  const invalidateCache = useInvalidateCache();
  
  return useMutation(
    (room: Partial<Room>) => smartHomeService.createRoom(room),
    {
      onSuccess: () => {
        invalidateCache('getRooms');
      },
      showToast: true,
    }
  );
}

export function useUpdateRoom() {
  const invalidateCache = useInvalidateCache();
  
  return useMutation(
    ({ roomId, updates }: { roomId: string; updates: Partial<Room> }) =>
      smartHomeService.updateRoom(roomId, updates),
    {
      onSuccess: () => {
        invalidateCache('getRooms');
        invalidateCache('getRoom');
      },
      showToast: true,
    }
  );
}

export function useDeleteRoom() {
  const invalidateCache = useInvalidateCache();
  
  return useMutation(
    (roomId: string) => smartHomeService.deleteRoom(roomId),
    {
      onSuccess: () => {
        invalidateCache('getRooms');
      },
      showToast: true,
    }
  );
}

export function useDiscoverDevices() {
  const invalidateCache = useInvalidateCache();
  
  return useMutation(
    (platform?: string) => smartHomeService.discoverDevices(platform),
    {
      onSuccess: () => {
        invalidateCache('getDevices');
      },
      showToast: true,
    }
  );
}

export function usePlatforms() {
  return useApi(
    () => smartHomeService.getPlatforms(),
    [],
    {
      refetchOnWindowFocus: true,
      showToast: false,
    }
  );
}

export function useConnectPlatform() {
  const invalidateCache = useInvalidateCache();
  
  return useMutation(
    ({ platform, credentials }: { platform: string; credentials: Record<string, any> }) =>
      smartHomeService.connectPlatform(platform, credentials),
    {
      onSuccess: () => {
        invalidateCache('getPlatforms');
        invalidateCache('getDevices');
      },
      showToast: true,
    }
  );
}

export function useDisconnectPlatform() {
  const invalidateCache = useInvalidateCache();
  
  return useMutation(
    (platform: string) => smartHomeService.disconnectPlatform(platform),
    {
      onSuccess: () => {
        invalidateCache('getPlatforms');
        invalidateCache('getDevices');
      },
      showToast: true,
    }
  );
}

// Utility hook for paginated data
export function usePaginatedQuests(initialFilters?: QuestFilters) {
  const pagination = usePagination();
  const [filters, setFilters] = useState(initialFilters || {});
  
  const questsQuery = useApi(
    () => gameService.getQuests({
      ...filters,
      limit: pagination.pageSize,
      offset: pagination.offset,
    }),
    [filters, pagination.pageSize, pagination.offset],
    {
      onSuccess: (data) => {
        // Assuming the API returns total count in metadata
        if (Array.isArray(data)) {
          pagination.setTotal(data.length);
        }
      },
    }
  );

  return {
    ...questsQuery,
    ...pagination,
    filters,
    setFilters,
  };
}

export function usePaginatedDevices(initialFilters?: DeviceFilters) {
  const pagination = usePagination();
  const [filters, setFilters] = useState(initialFilters || {});
  
  const devicesQuery = useApi(
    () => smartHomeService.getDevices({
      ...filters,
      limit: pagination.pageSize,
      offset: pagination.offset,
    }),
    [filters, pagination.pageSize, pagination.offset],
    {
      onSuccess: (data) => {
        // Assuming the API returns total count in metadata
        if (Array.isArray(data)) {
          pagination.setTotal(data.length);
        }
      },
    }
  );

  return {
    ...devicesQuery,
    ...pagination,
    filters,
    setFilters,
  };
}