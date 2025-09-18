import { useEffect, useState, useCallback, useRef } from 'react';
import { useAuth } from '@/lib/api';
import { wsClient } from '@/lib/websocket/client';

// Connection status hook
export interface ConnectionStatus {
  connected: boolean;
  authenticated: boolean;
  reconnected: boolean;
  error: string | null;
  connecting: boolean;
}

export function useWebSocketConnection() {
  const { isAuthenticated } = useAuth();
  const [status, setStatus] = useState<ConnectionStatus>({
    connected: false,
    authenticated: false,
    reconnected: false,
    error: null,
    connecting: false
  });

  useEffect(() => {
    if (!isAuthenticated) {
      // Disconnect when user is not authenticated
      wsClient.disconnect();
      setStatus(prev => ({
        ...prev,
        connected: false,
        authenticated: false,
        error: null
      }));
      return;
    }

    // Connect when user is authenticated
    const connectSocket = async () => {
      try {
        setStatus(prev => ({ ...prev, connecting: true, error: null }));
        await wsClient.connect();
      } catch (error) {
        console.error('WebSocket connection failed:', error);
        setStatus(prev => ({
          ...prev,
          error: error instanceof Error ? error.message : 'Connection failed',
          connecting: false
        }));
      }
    };

    connectSocket();

    // Setup status listeners
    const unsubscribeStatus = wsClient.subscribe('connection:status', (data: any) => {
      setStatus(prev => ({
        ...prev,
        connected: data.connected,
        reconnected: data.reconnected || false,
        connecting: false
      }));
    });

    const unsubscribeAuth = wsClient.subscribe('auth:success', () => {
      setStatus(prev => ({
        ...prev,
        authenticated: true,
        connecting: false
      }));
    });

    const unsubscribeAuthError = wsClient.subscribe('auth:error', (data: any) => {
      setStatus(prev => ({
        ...prev,
        authenticated: false,
        error: data.message,
        connecting: false
      }));
    });

    const unsubscribeError = wsClient.subscribe('connection:error', (data: any) => {
      setStatus(prev => ({
        ...prev,
        error: data.error?.message || 'Connection error',
        connecting: false
      }));
    });

    // Update initial status
    setStatus(prev => ({
      ...prev,
      connected: wsClient.isConnected(),
      authenticated: wsClient.isAuth()
    }));

    return () => {
      unsubscribeStatus();
      unsubscribeAuth();
      unsubscribeAuthError();
      unsubscribeError();
    };
  }, [isAuthenticated]);

  return status;
}

// Generic WebSocket event hook
export function useWebSocketEvent<T = any>(
  event: string,
  handler: (data: T) => void,
  dependencies: any[] = []
) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    const unsubscribe = wsClient.subscribe(event, (data: T) => {
      handlerRef.current(data);
    });

    return unsubscribe;
  }, [event, ...dependencies]);
}

// Device-related hooks
export function useDeviceUpdates(deviceIds: string[] = []) {
  const [deviceStates, setDeviceStates] = useState<Record<string, any>>({});
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  useEffect(() => {
    if (deviceIds.length > 0) {
      wsClient.subscribeToDevices(deviceIds);
    }

    return () => {
      if (deviceIds.length > 0) {
        wsClient.unsubscribeFromDevices(deviceIds);
      }
    };
  }, [deviceIds.join(',')]);

  useWebSocketEvent('device:updated', useCallback((data: any) => {
    setDeviceStates(prev => ({
      ...prev,
      [data.deviceId]: {
        ...prev[data.deviceId],
        ...data.status,
        lastUpdate: data.timestamp
      }
    }));
    setLastUpdate(new Date());
  }, []), []);

  useWebSocketEvent('device:connected', useCallback((data: any) => {
    setDeviceStates(prev => ({
      ...prev,
      [data.deviceId]: {
        ...prev[data.deviceId],
        ...data.device,
        isOnline: true,
        lastUpdate: new Date().toISOString()
      }
    }));
  }, []), []);

  useWebSocketEvent('device:disconnected', useCallback((data: any) => {
    setDeviceStates(prev => ({
      ...prev,
      [data.deviceId]: {
        ...prev[data.deviceId],
        isOnline: false,
        disconnectReason: data.reason,
        lastUpdate: new Date().toISOString()
      }
    }));
  }, []), []);

  return {
    deviceStates,
    lastUpdate,
    getDeviceState: (deviceId: string) => deviceStates[deviceId] || null
  };
}

// Device action feedback hook
export function useDeviceActions() {
  const [actionStates, setActionStates] = useState<Record<string, any>>({});

  useWebSocketEvent('device:action:completed', useCallback((data: any) => {
    setActionStates(prev => ({
      ...prev,
      [data.actionId]: {
        status: 'completed',
        result: data.result,
        deviceId: data.deviceId,
        completedAt: new Date().toISOString()
      }
    }));
  }, []), []);

  useWebSocketEvent('device:action:failed', useCallback((data: any) => {
    setActionStates(prev => ({
      ...prev,
      [data.actionId]: {
        status: 'failed',
        error: data.error,
        deviceId: data.deviceId,
        failedAt: new Date().toISOString()
      }
    }));
  }, []), []);

  return {
    actionStates,
    getActionState: (actionId: string) => actionStates[actionId] || null,
    clearActionState: (actionId: string) => {
      setActionStates(prev => {
        const { [actionId]: _, ...rest } = prev;
        return rest;
      });
    }
  };
}

// Energy monitoring hooks
export function useEnergyMonitoring(options: { deviceIds?: string[]; roomIds?: string[] } = {}) {
  const [energyReadings, setEnergyReadings] = useState<any[]>([]);
  const [energyStats, setEnergyStats] = useState<any>(null);
  const [energyAlerts, setEnergyAlerts] = useState<any[]>([]);

  useEffect(() => {
    wsClient.subscribeToEnergy(options);

    return () => {
      wsClient.unsubscribeFromEnergy();
    };
  }, [JSON.stringify(options)]);

  useWebSocketEvent('energy:reading', useCallback((data: any) => {
    setEnergyReadings(prev => {
      const newReadings = [data, ...prev].slice(0, 100); // Keep last 100 readings
      return newReadings;
    });
  }, []), []);

  useWebSocketEvent('energy:stats', useCallback((data: any) => {
    setEnergyStats(data.stats);
  }, []), []);

  useWebSocketEvent('energy:alert', useCallback((data: any) => {
    setEnergyAlerts(prev => {
      const newAlerts = [{ ...data, timestamp: new Date().toISOString() }, ...prev].slice(0, 50);
      return newAlerts;
    });
  }, []), []);

  const clearAlert = useCallback((index: number) => {
    setEnergyAlerts(prev => prev.filter((_, i) => i !== index));
  }, []);

  const clearAllAlerts = useCallback(() => {
    setEnergyAlerts([]);
  }, []);

  return {
    energyReadings,
    energyStats,
    energyAlerts,
    clearAlert,
    clearAllAlerts,
    latestReading: energyReadings[0] || null
  };
}

// Quest-related hooks
export function useQuestUpdates() {
  const [questUpdates, setQuestUpdates] = useState<Record<string, any>>({});
  const [questNotifications, setQuestNotifications] = useState<any[]>([]);

  useEffect(() => {
    wsClient.subscribeToQuests();

    return () => {
      wsClient.unsubscribeFromQuests();
    };
  }, []);

  useWebSocketEvent('quest:started', useCallback((data: any) => {
    setQuestUpdates(prev => ({
      ...prev,
      [data.questId]: {
        ...data.quest,
        status: 'started',
        startedAt: new Date().toISOString()
      }
    }));
    setQuestNotifications(prev => [...prev, { type: 'started', data, timestamp: new Date() }]);
  }, []), []);

  useWebSocketEvent('quest:progress', useCallback((data: any) => {
    setQuestUpdates(prev => ({
      ...prev,
      [data.questId]: {
        ...prev[data.questId],
        progress: data.progress,
        updatedAt: new Date().toISOString()
      }
    }));
  }, []), []);

  useWebSocketEvent('quest:completed', useCallback((data: any) => {
    setQuestUpdates(prev => ({
      ...prev,
      [data.questId]: {
        ...prev[data.questId],
        ...data.quest,
        status: 'completed',
        rewards: data.rewards,
        completedAt: new Date().toISOString()
      }
    }));
    setQuestNotifications(prev => [...prev, { type: 'completed', data, timestamp: new Date() }]);
  }, []), []);

  useWebSocketEvent('quest:failed', useCallback((data: any) => {
    setQuestUpdates(prev => ({
      ...prev,
      [data.questId]: {
        ...prev[data.questId],
        status: 'failed',
        failureReason: data.reason,
        failedAt: new Date().toISOString()
      }
    }));
    setQuestNotifications(prev => [...prev, { type: 'failed', data, timestamp: new Date() }]);
  }, []), []);

  const clearNotification = useCallback((index: number) => {
    setQuestNotifications(prev => prev.filter((_, i) => i !== index));
  }, []);

  const clearAllNotifications = useCallback(() => {
    setQuestNotifications([]);
  }, []);

  return {
    questUpdates,
    questNotifications,
    clearNotification,
    clearAllNotifications,
    getQuestUpdate: (questId: string) => questUpdates[questId] || null
  };
}

// Achievement hooks
export function useAchievementUpdates() {
  const [achievements, setAchievements] = useState<any[]>([]);
  const [achievementProgress, setAchievementProgress] = useState<Record<string, any>>({});

  useEffect(() => {
    wsClient.subscribeToAchievements();

    return () => {
      wsClient.unsubscribeFromAchievements();
    };
  }, []);

  useWebSocketEvent('achievement:unlocked', useCallback((data: any) => {
    setAchievements(prev => [{
      ...data.achievement,
      rewards: data.rewards,
      unlockedAt: new Date().toISOString()
    }, ...prev]);
  }, []), []);

  useWebSocketEvent('achievement:progress', useCallback((data: any) => {
    setAchievementProgress(prev => ({
      ...prev,
      [data.achievementId]: {
        ...data.progress,
        updatedAt: new Date().toISOString()
      }
    }));
  }, []), []);

  const clearAchievement = useCallback((achievementId: string) => {
    setAchievements(prev => prev.filter(a => a.id !== achievementId));
  }, []);

  const clearAllAchievements = useCallback(() => {
    setAchievements([]);
  }, []);

  return {
    achievements,
    achievementProgress,
    clearAchievement,
    clearAllAchievements,
    latestAchievement: achievements[0] || null
  };
}

// User level and XP hooks
export function useUserProgress() {
  const [userUpdates, setUserUpdates] = useState<{
    levelUps: any[];
    xpGains: any[];
    coinGains: any[];
  }>({
    levelUps: [],
    xpGains: [],
    coinGains: []
  });

  useEffect(() => {
    wsClient.subscribeToUser();

    return () => {
      wsClient.unsubscribeFromUser();
    };
  }, []);

  useWebSocketEvent('user:level_up', useCallback((data: any) => {
    setUserUpdates(prev => ({
      ...prev,
      levelUps: [{ ...data, timestamp: new Date() }, ...prev.levelUps].slice(0, 10)
    }));
  }, []), []);

  useWebSocketEvent('user:xp_gained', useCallback((data: any) => {
    setUserUpdates(prev => ({
      ...prev,
      xpGains: [{ ...data, timestamp: new Date() }, ...prev.xpGains].slice(0, 20)
    }));
  }, []), []);

  useWebSocketEvent('user:coins_gained', useCallback((data: any) => {
    setUserUpdates(prev => ({
      ...prev,
      coinGains: [{ ...data, timestamp: new Date() }, ...prev.coinGains].slice(0, 20)
    }));
  }, []), []);

  return userUpdates;
}

// Social features hooks
export function useSocialUpdates() {
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [friendRequests, setFriendRequests] = useState<any[]>([]);
  const [socialNotifications, setSocialNotifications] = useState<any[]>([]);

  useWebSocketEvent('user:online', useCallback((data: any) => {
    setOnlineUsers(prev => [...new Set([...prev, data.userId])]);
    setSocialNotifications(prev => [...prev, { type: 'user:online', data, timestamp: new Date() }]);
  }, []), []);

  useWebSocketEvent('user:offline', useCallback((data: any) => {
    setOnlineUsers(prev => prev.filter(id => id !== data.userId));
    setSocialNotifications(prev => [...prev, { type: 'user:offline', data, timestamp: new Date() }]);
  }, []), []);

  useWebSocketEvent('friend:request', useCallback((data: any) => {
    setFriendRequests(prev => [...prev, { ...data, timestamp: new Date() }]);
  }, []), []);

  useWebSocketEvent('friend:accepted', useCallback((data: any) => {
    setSocialNotifications(prev => [...prev, { type: 'friend:accepted', data, timestamp: new Date() }]);
    // Remove from friend requests if it was pending
    setFriendRequests(prev => prev.filter(req => req.fromUserId !== data.userId));
  }, []), []);

  return {
    onlineUsers,
    friendRequests,
    socialNotifications,
    clearFriendRequest: (fromUserId: string) => {
      setFriendRequests(prev => prev.filter(req => req.fromUserId !== fromUserId));
    },
    clearSocialNotification: (index: number) => {
      setSocialNotifications(prev => prev.filter((_, i) => i !== index));
    }
  };
}

// System notifications hook
export function useSystemNotifications() {
  const [notifications, setNotifications] = useState<any[]>([]);

  useWebSocketEvent('system:notification', useCallback((data: any) => {
    setNotifications(prev => [...prev, { ...data, timestamp: new Date() }]);
  }, []), []);

  useWebSocketEvent('system:maintenance', useCallback((data: any) => {
    setNotifications(prev => [...prev, { 
      type: 'maintenance', 
      title: 'System Maintenance',
      ...data, 
      priority: 'high',
      timestamp: new Date() 
    }]);
  }, []), []);

  const clearNotification = useCallback((index: number) => {
    setNotifications(prev => prev.filter((_, i) => i !== index));
  }, []);

  const clearAllNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  return {
    notifications,
    clearNotification,
    clearAllNotifications,
    hasHighPriorityNotifications: notifications.some(n => n.priority === 'high')
  };
}

// Combined hook for dashboard
export function useDashboardRealTime(options: {
  deviceIds?: string[];
  roomIds?: string[];
  enableEnergy?: boolean;
  enableQuests?: boolean;
  enableAchievements?: boolean;
  enableSocial?: boolean;
} = {}) {
  const connection = useWebSocketConnection();
  const deviceUpdates = useDeviceUpdates(options.deviceIds);
  const energyData = useEnergyMonitoring(
    options.enableEnergy ? { deviceIds: options.deviceIds, roomIds: options.roomIds } : {}
  );
  const questUpdates = options.enableQuests ? useQuestUpdates() : null;
  const achievementUpdates = options.enableAchievements ? useAchievementUpdates() : null;
  const userProgress = useUserProgress();
  const socialUpdates = options.enableSocial ? useSocialUpdates() : null;
  const systemNotifications = useSystemNotifications();

  return {
    connection,
    devices: deviceUpdates,
    energy: energyData,
    quests: questUpdates,
    achievements: achievementUpdates,
    user: userProgress,
    social: socialUpdates,
    system: systemNotifications
  };
}

// Export WebSocket client for direct access
export { wsClient };