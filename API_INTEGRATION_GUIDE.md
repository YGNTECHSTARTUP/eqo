# EcoQuest RPG - API Integration Guide

This guide provides comprehensive documentation for integrating frontend components with the EcoQuest backend API services.

## Overview

The API integration layer includes:
- **API Client**: Base HTTP client with interceptors and error handling
- **Service Layer**: Domain-specific services for authentication, game data, and smart home
- **React Hooks**: Custom hooks for data fetching, mutations, and real-time updates
- **Authentication Context**: React context for user authentication and protected routes

## 🔧 Setup

### 1. Environment Variables

Add to your `.env.local` file:

```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api
```

### 2. Provider Setup

Wrap your app with the AuthProvider in `src/app/layout.tsx`:

```tsx
import { AuthProvider } from '@/lib/api';

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
```

## 📚 API Services

### Authentication Service

```tsx
import { authService } from '@/lib/api';

// Login
const response = await authService.login({ 
  email: 'user@example.com', 
  password: 'password' 
});

// Register
const response = await authService.register({
  email: 'user@example.com',
  username: 'username',
  password: 'password',
  acceptTerms: true
});

// Get current user
const user = await authService.getCurrentUser();

// Logout
await authService.logout();
```

### Game Service

```tsx
import { gameService } from '@/lib/api';

// Get quests
const quests = await gameService.getQuests({ 
  status: ['AVAILABLE'], 
  type: ['DAILY'] 
});

// Start quest
const quest = await gameService.startQuest('quest-id');

// Complete quest
const completedQuest = await gameService.completeQuest('quest-id');

// Get achievements
const achievements = await gameService.getAchievements();

// Get user game profile
const profile = await gameService.getGameProfile();
```

### Smart Home Service

```tsx
import { smartHomeService } from '@/lib/api';

// Get devices
const devices = await smartHomeService.getDevices({ 
  type: ['LIGHT'], 
  isOnline: true 
});

// Control device
const action = await smartHomeService.controlDevice(
  'device-id', 
  'POWER_ON', 
  { brightness: 80 }
);

// Get energy stats
const stats = await smartHomeService.getEnergyStats('device-id', '24h');

// Get rooms
const rooms = await smartHomeService.getRooms();
```

## 🎣 React Hooks

### Authentication Hooks

```tsx
import { useAuth, useLogin, useRegister, useLogout } from '@/lib/api';

function LoginComponent() {
  const { user, isAuthenticated, loading } = useAuth();
  const loginMutation = useLogin();

  const handleLogin = async (email, password) => {
    const success = await loginMutation.mutate({ email, password });
    if (success) {
      // Handle successful login
    }
  };

  if (loading) return <div>Loading...</div>;
  
  return (
    <div>
      {isAuthenticated ? (
        <p>Welcome, {user.username}!</p>
      ) : (
        <LoginForm onSubmit={handleLogin} />
      )}
    </div>
  );
}
```

### Game Data Hooks

```tsx
import { useQuests, useStartQuest, useGameProfile } from '@/lib/api';

function QuestsDashboard() {
  const { data: quests, loading, error, refetch } = useQuests({
    status: ['AVAILABLE', 'IN_PROGRESS']
  });
  const startQuestMutation = useStartQuest();
  const { data: profile } = useGameProfile();

  const handleStartQuest = async (questId) => {
    await startQuestMutation.mutate(questId);
    refetch(); // Refresh quests list
  };

  if (loading) return <QuestsSkeleton />;
  if (error) return <ErrorMessage error={error} />;

  return (
    <div>
      <UserStats profile={profile} />
      <QuestsList 
        quests={quests} 
        onStartQuest={handleStartQuest}
        startingQuest={startQuestMutation.loading}
      />
    </div>
  );
}
```

### Smart Home Hooks

```tsx
import { useDevices, useControlDevice, useEnergyStats } from '@/lib/api';

function SmartHomePanel() {
  const { data: devices, loading } = useDevices({ isOnline: true });
  const controlDeviceMutation = useControlDevice();
  const { data: energyStats } = useEnergyStats();

  const handleDeviceControl = async (deviceId, action, params) => {
    await controlDeviceMutation.mutate({ deviceId, action, parameters: params });
  };

  return (
    <div>
      <EnergyOverview stats={energyStats} />
      <DeviceGrid 
        devices={devices}
        onDeviceControl={handleDeviceControl}
        loading={loading}
      />
    </div>
  );
}
```

### Advanced Hooks

```tsx
import { usePaginatedQuests, useDebounce, useOnlineStatus } from '@/lib/api';

function QuestsBrowser() {
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);
  const isOnline = useOnlineStatus();
  
  const {
    data: quests,
    loading,
    page,
    totalPages,
    nextPage,
    prevPage,
    filters,
    setFilters
  } = usePaginatedQuests({
    search: debouncedSearch
  });

  return (
    <div>
      <ConnectionStatus online={isOnline} />
      <SearchInput 
        value={searchTerm} 
        onChange={setSearchTerm} 
      />
      <FilterPanel 
        filters={filters} 
        onChange={setFilters} 
      />
      <QuestsList quests={quests} loading={loading} />
      <Pagination 
        page={page}
        totalPages={totalPages}
        onNext={nextPage}
        onPrev={prevPage}
      />
    </div>
  );
}
```

## 🔒 Protected Routes

### Basic Protection

```tsx
import { ProtectedRoute } from '@/lib/api';

function DashboardPage() {
  return (
    <ProtectedRoute>
      <Dashboard />
    </ProtectedRoute>
  );
}
```

### Email Verification Required

```tsx
import { ProtectedRoute } from '@/lib/api';

function SettingsPage() {
  return (
    <ProtectedRoute requireEmailVerification>
      <UserSettings />
    </ProtectedRoute>
  );
}
```

### Role-Based Access

```tsx
import { RoleGuard } from '@/lib/api';

function AdminPanel() {
  return (
    <RoleGuard 
      allowedRoles={['admin', 'moderator']}
      fallback={<AccessDenied />}
    >
      <AdminDashboard />
    </RoleGuard>
  );
}
```

### Public Routes

```tsx
import { PublicRoute } from '@/lib/api';

function LoginPage() {
  return (
    <PublicRoute redirectTo="/dashboard">
      <LoginForm />
    </PublicRoute>
  );
}
```

## 🎛️ API Configuration

### Custom API Client

```tsx
import { apiClient } from '@/lib/api';

// Set custom base URL
const customClient = apiClient.getAxiosInstance();
customClient.defaults.baseURL = 'https://api.ecoquest.com';

// Add custom headers
customClient.defaults.headers.common['X-Custom-Header'] = 'value';

// Custom request
const response = await apiClient.post('/custom/endpoint', {
  data: 'custom data'
});
```

### Error Handling

```tsx
import { useApi } from '@/lib/api';

function DataComponent() {
  const { data, loading, error, refetch } = useApi(
    () => gameService.getQuests(),
    [],
    {
      onError: (error) => {
        console.error('Failed to load quests:', error);
        // Custom error handling
      },
      onSuccess: (data) => {
        console.log('Quests loaded successfully:', data);
      }
    }
  );

  if (error) {
    return (
      <ErrorBoundary 
        error={error}
        onRetry={refetch}
      />
    );
  }

  return <QuestsList quests={data} />;
}
```

### Cache Management

```tsx
import { useInvalidateCache } from '@/lib/api';

function RefreshButton() {
  const invalidateCache = useInvalidateCache();

  const handleRefreshAll = () => {
    invalidateCache(); // Clear all cache
  };

  const handleRefreshQuests = () => {
    invalidateCache('getQuests'); // Clear specific cache
  };

  return (
    <div>
      <button onClick={handleRefreshAll}>Refresh All</button>
      <button onClick={handleRefreshQuests}>Refresh Quests</button>
    </div>
  );
}
```

## 🚨 Error Handling Patterns

### Global Error Handling

```tsx
// In your root layout or error boundary
import { toast } from 'sonner';

function GlobalErrorHandler({ error, reset }) {
  useEffect(() => {
    // Log error to monitoring service
    console.error('Global error:', error);
    
    // Show user-friendly message
    toast.error('Something went wrong. Please try again.');
  }, [error]);

  return (
    <div>
      <h2>Something went wrong!</h2>
      <button onClick={reset}>Try again</button>
    </div>
  );
}
```

### Component-Level Error Handling

```tsx
function DataComponent() {
  const { data, loading, error } = useQuests();

  if (loading) return <Skeleton />;
  
  if (error) {
    if (error.status === 404) {
      return <NoQuestsFound />;
    }
    
    if (error.status === 403) {
      return <AccessDenied />;
    }
    
    return <GenericError error={error} />;
  }

  return <QuestsList quests={data} />;
}
```

## 🔄 Real-Time Updates

For real-time functionality, combine API hooks with WebSocket connections:

```tsx
import { useEffect } from 'react';
import { useGameProfile, useQuests } from '@/lib/api';
import { useWebSocket } from '@/hooks/useWebSocket';

function RealTimeDashboard() {
  const { data: profile, refetch: refetchProfile } = useGameProfile();
  const { data: quests, refetch: refetchQuests } = useQuests();
  const socket = useWebSocket();

  useEffect(() => {
    socket.on('quest:completed', () => {
      refetchQuests();
      refetchProfile();
    });

    socket.on('achievement:unlocked', () => {
      refetchProfile();
    });

    return () => {
      socket.off('quest:completed');
      socket.off('achievement:unlocked');
    };
  }, [socket, refetchQuests, refetchProfile]);

  return (
    <div>
      <UserProfile profile={profile} />
      <QuestsList quests={quests} />
    </div>
  );
}
```

## 📊 Performance Optimization

### Data Prefetching

```tsx
import { queryClient } from '@/lib/api';

// Prefetch data before navigation
const prefetchQuests = () => {
  queryClient.prefetchQuery(['quests'], () => 
    gameService.getQuests()
  );
};

// Use in navigation components
function NavigationMenu() {
  return (
    <nav>
      <Link 
        href="/quests"
        onMouseEnter={prefetchQuests}
      >
        Quests
      </Link>
    </nav>
  );
}
```

### Optimistic Updates

```tsx
function QuestCard({ quest }) {
  const startQuestMutation = useStartQuest();

  const handleStart = async () => {
    // Optimistic update
    startQuestMutation.mutate(quest.id, {
      onSuccess: () => {
        toast.success('Quest started!');
      },
      onError: () => {
        toast.error('Failed to start quest');
      }
    });
  };

  return (
    <Card>
      <QuestInfo quest={quest} />
      <Button 
        onClick={handleStart}
        loading={startQuestMutation.loading}
      >
        Start Quest
      </Button>
    </Card>
  );
}
```

## 🧪 Testing

### Mocking API Calls

```tsx
import { jest } from '@jest/globals';
import { gameService } from '@/lib/api';

// Mock the service
jest.mock('@/lib/api', () => ({
  gameService: {
    getQuests: jest.fn(),
    startQuest: jest.fn()
  }
}));

// Test component with mocked data
test('renders quests correctly', async () => {
  gameService.getQuests.mockResolvedValue({
    success: true,
    data: [
      { id: '1', title: 'Save Energy', status: 'AVAILABLE' }
    ]
  });

  render(<QuestsList />);
  
  await waitFor(() => {
    expect(screen.getByText('Save Energy')).toBeInTheDocument();
  });
});
```

## 🏗️ Next Steps

1. **Integrate with existing components**: Update dashboard, quest, and achievement components to use API hooks
2. **Add real-time WebSocket integration**: Connect Socket.IO client for live updates
3. **Implement comprehensive error boundaries**: Add error handling at component and page levels
4. **Add loading states and skeletons**: Improve user experience during data loading
5. **Set up authentication pages**: Create login, register, and profile management pages
6. **Add offline support**: Implement service workers and offline caching
7. **Performance monitoring**: Add analytics and performance tracking
8. **Testing coverage**: Add unit and integration tests for API integration

This API integration layer provides a robust foundation for connecting your frontend components with the EcoQuest backend services, ensuring type safety, error handling, caching, and an excellent developer experience.