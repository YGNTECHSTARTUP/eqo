# EcoQuest RPG - Real-time WebSocket Integration Guide

This guide provides comprehensive documentation for integrating real-time features using WebSocket connections in the EcoQuest RPG platform.

## 🔥 Overview

The real-time integration system includes:
- **WebSocket Client**: Robust Socket.IO client with authentication and reconnection
- **React Hooks**: Custom hooks for managing real-time data and subscriptions
- **Real-time Components**: Pre-built components for device control, energy monitoring, quests, and achievements
- **Connection Management**: Automatic reconnection, error handling, and status indicators

## 🚀 Quick Start

### 1. Environment Setup

Add WebSocket configuration to your `.env.local`:

```env
NEXT_PUBLIC_WS_URL=http://localhost:3000
NEXT_PUBLIC_WS_PATH=/socket.io
```

### 2. Basic Usage

```tsx
import { 
  useDashboardRealTime, 
  DeviceStatusCard, 
  EnergyMonitor,
  ConnectionStatusIndicator 
} from '@/components/realtime';

function Dashboard() {
  const realTimeData = useDashboardRealTime({
    deviceIds: ['device-1', 'device-2'],
    enableEnergy: true,
    enableQuests: true,
    enableAchievements: true
  });

  return (
    <div>
      <ConnectionStatusIndicator position="top-right" />
      <EnergyMonitor deviceIds={['device-1', 'device-2']} />
      <DeviceStatusCard device={myDevice} />
    </div>
  );
}
```

## 🧩 Core Components

### 1. Device Status Card

Real-time device monitoring and control with live state updates.

```tsx
import { DeviceStatusCard, DeviceGrid } from '@/components/realtime';

function DevicePanel() {
  const { data: devices } = useDevices();

  return (
    <div>
      {/* Single device */}
      <DeviceStatusCard 
        device={device} 
        showControls={true}
      />
      
      {/* Multiple devices grid */}
      <DeviceGrid 
        devices={devices}
        showControls={true}
        columns={3}
      />
    </div>
  );
}
```

**Features:**
- ✅ Real-time status updates
- ✅ Interactive controls (power, brightness, temperature)
- ✅ Action feedback with loading states
- ✅ Online/offline indicators
- ✅ Battery and signal strength display

### 2. Energy Monitor

Live energy consumption tracking with charts and statistics.

```tsx
import { EnergyMonitor } from '@/components/realtime';

function EnergyDashboard() {
  return (
    <EnergyMonitor
      deviceIds={['device-1', 'device-2']}
      roomIds={['living-room']}
      showAlerts={true}
      chartHeight={400}
    />
  );
}
```

**Features:**
- 📊 Real-time power consumption charts
- ⚡ Live energy readings and trends
- 💰 Cost tracking and savings calculations
- 🌱 CO₂ emissions and environmental impact
- 🚨 Energy alerts and notifications

### 3. Quest Tracker

Real-time quest progress with live updates and notifications.

```tsx
import { QuestTracker } from '@/components/realtime';

function QuestPanel() {
  const { data: quests } = useQuests();

  return (
    <QuestTracker
      quests={quests}
      showNotifications={true}
      maxNotifications={5}
    />
  );
}
```

**Features:**
- 🎯 Live quest progress tracking
- 🔔 Real-time completion notifications
- ⏰ Deadline warnings
- 🏆 Milestone tracking
- 🎮 Interactive quest actions

### 4. Achievement Notifications

Celebratory achievement unlocks with animations and progress tracking.

```tsx
import { AchievementNotifications } from '@/components/realtime';

function AchievementPanel() {
  return (
    <AchievementNotifications
      showCelebrations={true}
      maxNotifications={5}
      autoHideDuration={8000}
    />
  );
}
```

**Features:**
- 🎉 Confetti celebrations for new achievements
- 🏆 Animated achievement pop-ups
- 📈 Progress tracking for achievements
- 🎁 Reward claiming system
- ✨ Level-up notifications

### 5. User Activity Tracker

Social features with online presence and friend interactions.

```tsx
import { UserActivityTracker } from '@/components/realtime';

function SocialPanel() {
  return (
    <UserActivityTracker
      showOnlineUsers={true}
      showFriendRequests={true}
      showXpGains={true}
      maxUsers={10}
    />
  );
}
```

**Features:**
- 👥 Online users list
- 🤝 Friend request management
- 💬 Social activity feed
- ⚡ XP and coin gain notifications
- 🔔 Real-time social updates

### 6. Connection Status Indicator

WebSocket connection monitoring with automatic reconnection.

```tsx
import { ConnectionStatusIndicator } from '@/components/realtime';

function App() {
  return (
    <div>
      <ConnectionStatusIndicator
        position="top-right"
        showDetails={false}
        showSystemNotifications={true}
        compact={false}
      />
      {/* Your app content */}
    </div>
  );
}
```

**Features:**
- 🌐 Connection status monitoring
- 🔄 Automatic reconnection handling
- 📡 System notifications display
- ⚙️ Connection diagnostics
- 🔧 Manual refresh controls

## 🎣 React Hooks

### Connection Management

```tsx
import { useWebSocketConnection } from '@/components/realtime';

function ConnectionStatus() {
  const { connected, authenticated, error, connecting } = useWebSocketConnection();

  if (connecting) return <div>Connecting...</div>;
  if (error) return <div>Error: {error}</div>;
  if (!connected) return <div>Disconnected</div>;
  if (!authenticated) return <div>Authenticating...</div>;
  
  return <div>Connected ✅</div>;
}
```

### Device Updates

```tsx
import { useDeviceUpdates, useDeviceActions } from '@/components/realtime';

function DeviceController() {
  const { deviceStates, getDeviceState } = useDeviceUpdates(['device-1']);
  const { actionStates, getActionState } = useDeviceActions();

  const deviceState = getDeviceState('device-1');
  
  return (
    <div>
      <p>Power: {deviceState?.power ? 'On' : 'Off'}</p>
      <p>Last Update: {deviceState?.lastUpdate}</p>
    </div>
  );
}
```

### Energy Monitoring

```tsx
import { useEnergyMonitoring } from '@/components/realtime';

function EnergyWidget() {
  const { 
    energyReadings, 
    energyStats, 
    energyAlerts, 
    latestReading 
  } = useEnergyMonitoring({ 
    deviceIds: ['device-1'] 
  });

  return (
    <div>
      <h3>Current Power: {latestReading?.power}W</h3>
      <p>Total Energy: {energyStats?.totalConsumption} kWh</p>
      <p>Alerts: {energyAlerts.length}</p>
    </div>
  );
}
```

### Quest & Achievement Updates

```tsx
import { useQuestUpdates, useAchievementUpdates } from '@/components/realtime';

function GameUpdates() {
  const { questNotifications, getQuestUpdate } = useQuestUpdates();
  const { achievements, latestAchievement } = useAchievementUpdates();

  return (
    <div>
      <p>Quest Notifications: {questNotifications.length}</p>
      <p>Recent Achievements: {achievements.length}</p>
      {latestAchievement && (
        <div>New Achievement: {latestAchievement.name}</div>
      )}
    </div>
  );
}
```

### Comprehensive Dashboard Hook

```tsx
import { useDashboardRealTime } from '@/components/realtime';

function RealTimeDashboard() {
  const realTime = useDashboardRealTime({
    deviceIds: ['device-1', 'device-2'],
    enableEnergy: true,
    enableQuests: true,
    enableAchievements: true,
    enableSocial: true
  });

  const { connection, devices, energy, quests, achievements, user, social, system } = realTime;

  if (!connection.connected) {
    return <div>Connecting to real-time services...</div>;
  }

  return (
    <div>
      <h2>Real-time Dashboard</h2>
      <p>Devices Online: {Object.keys(devices.deviceStates).length}</p>
      <p>Energy Readings: {energy.energyReadings.length}</p>
      <p>Quest Updates: {quests?.questNotifications.length || 0}</p>
      <p>New Achievements: {achievements?.achievements.length || 0}</p>
      <p>Online Users: {social?.onlineUsers.length || 0}</p>
    </div>
  );
}
```

## ⚙️ Advanced Configuration

### Custom Event Handling

```tsx
import { useWebSocketEvent } from '@/components/realtime';

function CustomEventHandler() {
  useWebSocketEvent('custom:event', (data) => {
    console.log('Custom event received:', data);
    // Handle custom event
  });

  return <div>Listening for custom events...</div>;
}
```

### Direct WebSocket Access

```tsx
import { wsClient } from '@/components/realtime';

function DirectWebSocketAccess() {
  useEffect(() => {
    // Subscribe to custom events
    const unsubscribe = wsClient.subscribe('custom:event', (data) => {
      console.log('Direct subscription:', data);
    });

    // Send custom messages
    const socket = wsClient.getSocket();
    if (socket) {
      socket.emit('custom:message', { data: 'hello' });
    }

    return unsubscribe;
  }, []);

  return <div>Direct WebSocket access example</div>;
}
```

### Connection Lifecycle Management

```tsx
import { useEffect } from 'react';
import { wsClient } from '@/components/realtime';

function ConnectionManager() {
  useEffect(() => {
    // Connect on mount
    wsClient.connect();

    // Subscribe to specific data streams
    wsClient.subscribeToDevices(['device-1', 'device-2']);
    wsClient.subscribeToEnergy({ deviceIds: ['device-1'] });
    wsClient.subscribeToQuests();
    wsClient.subscribeToAchievements();

    return () => {
      // Cleanup subscriptions on unmount
      wsClient.unsubscribeFromDevices(['device-1', 'device-2']);
      wsClient.unsubscribeFromEnergy();
      wsClient.unsubscribeFromQuests();
      wsClient.unsubscribeFromAchievements();
    };
  }, []);

  return <div>Connection lifecycle managed</div>;
}
```

## 🎨 Styling and Theming

All components support Tailwind CSS classes and dark mode:

```tsx
// Custom styling example
<DeviceStatusCard 
  device={device}
  className="custom-device-card"
  showControls={true}
/>

// Dark mode is automatically supported
<EnergyMonitor 
  deviceIds={devices}
  chartHeight={400}
  className="dark:bg-gray-900"
/>
```

## 🔧 Error Handling

### Global Error Handling

```tsx
import { useWebSocketConnection } from '@/components/realtime';

function GlobalErrorHandler() {
  const { error, connected } = useWebSocketConnection();

  if (error) {
    return (
      <div className="error-banner">
        <p>Connection Error: {error}</p>
        <button onClick={() => window.location.reload()}>
          Retry Connection
        </button>
      </div>
    );
  }

  return null;
}
```

### Component-Level Error Boundaries

```tsx
import { ErrorBoundary } from 'react-error-boundary';

function ErrorFallback({ error, resetErrorBoundary }) {
  return (
    <div role="alert" className="error-fallback">
      <h2>Something went wrong:</h2>
      <pre>{error.message}</pre>
      <button onClick={resetErrorBoundary}>Try again</button>
    </div>
  );
}

function App() {
  return (
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <EnergyMonitor deviceIds={['device-1']} />
    </ErrorBoundary>
  );
}
```

## 📊 Performance Optimization

### Subscription Management

```tsx
import { useMemo } from 'react';
import { useDeviceUpdates } from '@/components/realtime';

function OptimizedDevicePanel({ selectedDevices }) {
  // Only subscribe to selected devices
  const deviceIds = useMemo(() => 
    selectedDevices.map(device => device.id), 
    [selectedDevices]
  );

  const { deviceStates } = useDeviceUpdates(deviceIds);

  return (
    <div>
      {selectedDevices.map(device => (
        <DeviceStatusCard 
          key={device.id}
          device={device}
          realTimeState={deviceStates[device.id]}
        />
      ))}
    </div>
  );
}
```

### Memory Management

```tsx
import { useEffect } from 'react';
import { useEnergyMonitoring } from '@/components/realtime';

function EnergyChart() {
  const { energyReadings, clearAlert } = useEnergyMonitoring();

  // Clear old alerts to prevent memory leaks
  useEffect(() => {
    const cleanup = setInterval(() => {
      // Clear alerts older than 1 hour
      const oneHourAgo = Date.now() - 60 * 60 * 1000;
      energyAlerts.forEach((alert, index) => {
        if (new Date(alert.timestamp).getTime() < oneHourAgo) {
          clearAlert(index);
        }
      });
    }, 60000); // Check every minute

    return () => clearInterval(cleanup);
  }, []);

  return <div>Energy chart with cleanup</div>;
}
```

## 🧪 Testing

### Mocking WebSocket Connections

```tsx
// __mocks__/websocket.ts
export const mockWsClient = {
  connect: jest.fn(),
  disconnect: jest.fn(),
  subscribe: jest.fn(() => jest.fn()), // Returns unsubscribe function
  isConnected: jest.fn(() => true),
  isAuth: jest.fn(() => true)
};

// Test file
import { render, screen } from '@testing-library/react';
import { DeviceStatusCard } from '@/components/realtime';

jest.mock('@/hooks/useWebSocket', () => ({
  useDeviceUpdates: () => ({
    deviceStates: {
      'device-1': { power: true, brightness: 80 }
    },
    getDeviceState: (id) => ({ power: true, brightness: 80 })
  }),
  useDeviceActions: () => ({
    actionStates: {},
    getActionState: () => null,
    clearActionState: jest.fn()
  })
}));

test('renders device status correctly', () => {
  const device = {
    id: 'device-1',
    name: 'Living Room Light',
    type: 'LIGHT',
    // ... other properties
  };

  render(<DeviceStatusCard device={device} />);
  
  expect(screen.getByText('Living Room Light')).toBeInTheDocument();
  expect(screen.getByText('On')).toBeInTheDocument();
});
```

## 🚀 Deployment Considerations

### Environment Variables

```env
# Production
NEXT_PUBLIC_WS_URL=wss://api.ecoquest.com
NEXT_PUBLIC_WS_PATH=/socket.io

# Development
NEXT_PUBLIC_WS_URL=http://localhost:3000
NEXT_PUBLIC_WS_PATH=/socket.io
```

### Connection Limits

Monitor WebSocket connections in production:

```tsx
import { useEffect } from 'react';
import { wsClient } from '@/components/realtime';

function ConnectionMonitor() {
  useEffect(() => {
    const monitor = setInterval(() => {
      console.log('WebSocket status:', {
        connected: wsClient.isConnected(),
        authenticated: wsClient.isAuth()
      });
    }, 30000); // Log every 30 seconds

    return () => clearInterval(monitor);
  }, []);

  return null;
}
```

## 🔗 Integration Examples

### Complete Dashboard Integration

```tsx
import React from 'react';
import { 
  useDashboardRealTime,
  DeviceGrid,
  EnergyMonitor,
  QuestTracker,
  AchievementNotifications,
  UserActivityTracker,
  ConnectionStatusIndicator
} from '@/components/realtime';

function EcoQuestDashboard() {
  const realTime = useDashboardRealTime({
    enableEnergy: true,
    enableQuests: true,
    enableAchievements: true,
    enableSocial: true
  });

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <ConnectionStatusIndicator position="top-right" />
      
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Energy Monitoring */}
          <div className="lg:col-span-2">
            <EnergyMonitor showAlerts={true} chartHeight={300} />
          </div>

          {/* User Activity */}
          <div>
            <UserActivityTracker maxUsers={5} />
          </div>

          {/* Device Controls */}
          <div className="lg:col-span-2">
            <DeviceGrid devices={devices} columns={2} />
          </div>

          {/* Quests and Achievements */}
          <div className="space-y-6">
            <QuestTracker showNotifications={true} />
            <AchievementNotifications showCelebrations={true} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default EcoQuestDashboard;
```

This real-time integration system provides a complete foundation for building engaging, responsive, and interactive experiences in the EcoQuest RPG platform. All components work together seamlessly to create a unified real-time gaming experience.