// API Client
export { default as apiClient, type ApiResponse, type ApiError } from './client';

// Services
export { default as authService, type User, type LoginCredentials, type RegisterData } from './auth';
export { default as gameService, type Quest, type Achievement, type UserGameProfile } from './game';
export { default as smartHomeService, type SmartDevice, type EnergyStats, type Room } from './smarthome';

// Authentication Context
export { 
  useAuth, 
  AuthProvider, 
  ProtectedRoute, 
  PublicRoute, 
  RoleGuard,
  type AuthContextType 
} from '../auth/AuthContext';

// API Hooks
export {
  useApi,
  useMutation,
  useInvalidateCache,
  useOnlineStatus,
  useDebounce,
  usePagination,
  type UseApiState,
  type UseApiOptions,
  type UseMutationState,
  type UseMutationOptions
} from '../../hooks/useApi';

// Specific API Hooks
export {
  // Auth hooks
  useCurrentUser,
  useLogin,
  useRegister,
  useLogout,
  useUpdateProfile,
  
  // Game hooks
  useQuests,
  useQuest,
  useStartQuest,
  useCompleteQuest,
  useUpdateQuestProgress,
  useAchievements,
  useAchievement,
  useClaimAchievement,
  useGameProfile,
  useLeaderboard,
  useGameStats,
  useCheckIn,
  useCheckInStatus,
  
  // Smart Home hooks
  useDevices,
  useDevice,
  useControlDevice,
  useAddDevice,
  useRemoveDevice,
  useSyncDevices,
  useEnergyStats,
  useEnergyTrends,
  useEnergyCost,
  useRooms,
  useRoom,
  useCreateRoom,
  useUpdateRoom,
  useDeleteRoom,
  useDiscoverDevices,
  usePlatforms,
  useConnectPlatform,
  useDisconnectPlatform,
  
  // Pagination hooks
  usePaginatedQuests,
  usePaginatedDevices
} from '../../hooks/useApiHooks';