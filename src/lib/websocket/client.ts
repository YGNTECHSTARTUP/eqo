import { io, Socket } from 'socket.io-client';
import { authService } from '@/lib/api/auth';
import { toast } from 'sonner';

// WebSocket Event Types
export interface ServerToClientEvents {
  // Connection events
  'connect': () => void;
  'disconnect': (reason: string) => void;
  'reconnect': (attemptNumber: number) => void;
  'connect_error': (error: Error) => void;
  
  // Authentication events
  'auth:success': (data: { userId: string; message: string }) => void;
  'auth:error': (data: { message: string }) => void;
  
  // Device events
  'device:updated': (data: { deviceId: string; status: any; timestamp: string }) => void;
  'device:connected': (data: { deviceId: string; device: any }) => void;
  'device:disconnected': (data: { deviceId: string; reason: string }) => void;
  'device:action:completed': (data: { actionId: string; deviceId: string; result: any; status: string }) => void;
  'device:action:failed': (data: { actionId: string; deviceId: string; error: string }) => void;
  
  // Energy events
  'energy:reading': (data: { deviceId: string; power: number; energy: number; cost: number; timestamp: string }) => void;
  'energy:stats': (data: { userId: string; stats: any; period: string }) => void;
  'energy:alert': (data: { type: string; message: string; deviceId?: string; threshold?: number }) => void;
  
  // Game events
  'quest:started': (data: { questId: string; quest: any; userId: string }) => void;
  'quest:progress': (data: { questId: string; progress: any; userId: string }) => void;
  'quest:completed': (data: { questId: string; quest: any; rewards: any; userId: string }) => void;
  'quest:failed': (data: { questId: string; reason: string; userId: string }) => void;
  
  // Achievement events
  'achievement:unlocked': (data: { achievementId: string; achievement: any; rewards: any; userId: string }) => void;
  'achievement:progress': (data: { achievementId: string; progress: any; userId: string }) => void;
  
  // Level and XP events
  'user:level_up': (data: { userId: string; newLevel: number; rewards: any }) => void;
  'user:xp_gained': (data: { userId: string; xp: number; source: string }) => void;
  'user:coins_gained': (data: { userId: string; coins: number; source: string }) => void;
  
  // Social events
  'user:online': (data: { userId: string; username: string }) => void;
  'user:offline': (data: { userId: string; username: string }) => void;
  'friend:request': (data: { fromUserId: string; fromUsername: string; message: string }) => void;
  'friend:accepted': (data: { userId: string; username: string }) => void;
  
  // System events
  'system:maintenance': (data: { message: string; scheduledAt?: string }) => void;
  'system:notification': (data: { type: string; title: string; message: string; priority: string }) => void;
}

export interface ClientToServerEvents {
  // Authentication
  'auth': (token: string) => void;
  
  // Subscriptions
  'subscribe:devices': (deviceIds: string[]) => void;
  'subscribe:energy': (options: { deviceIds?: string[]; roomIds?: string[] }) => void;
  'subscribe:quests': () => void;
  'subscribe:achievements': () => void;
  'subscribe:user': (userId?: string) => void;
  
  // Unsubscriptions
  'unsubscribe:devices': (deviceIds: string[]) => void;
  'unsubscribe:energy': () => void;
  'unsubscribe:quests': () => void;
  'unsubscribe:achievements': () => void;
  'unsubscribe:user': () => void;
  
  // Heartbeat
  'ping': () => void;
}

// WebSocket Configuration
const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3000';
const WS_PATH = process.env.NEXT_PUBLIC_WS_PATH || '/socket.io';

class WebSocketClient {
  private static instance: WebSocketClient;
  private socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null;
  private connectionPromise: Promise<Socket> | null = null;
  private eventListeners: Map<string, Set<(...args: any[]) => void>> = new Map();
  private subscriptions: Set<string> = new Set();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000; // Start with 1 second
  private isAuthenticated = false;

  private constructor() {}

  static getInstance(): WebSocketClient {
    if (!WebSocketClient.instance) {
      WebSocketClient.instance = new WebSocketClient();
    }
    return WebSocketClient.instance;
  }

  // Initialize WebSocket connection
  async connect(): Promise<Socket> {
    if (this.socket && this.socket.connected) {
      return this.socket;
    }

    if (this.connectionPromise) {
      return this.connectionPromise;
    }

    this.connectionPromise = new Promise((resolve, reject) => {
      try {
        this.socket = io(WS_URL, {
          path: WS_PATH,
          transports: ['websocket', 'polling'],
          upgrade: true,
          rememberUpgrade: true,
          autoConnect: false,
          reconnection: true,
          reconnectionAttempts: this.maxReconnectAttempts,
          reconnectionDelay: this.reconnectDelay,
          reconnectionDelayMax: 10000,
          timeout: 20000,
          forceNew: false,
        });

        this.setupEventHandlers(resolve, reject);
        this.socket.connect();
      } catch (error) {
        console.error('Failed to initialize WebSocket:', error);
        reject(error);
      }
    });

    return this.connectionPromise;
  }

  // Setup core event handlers
  private setupEventHandlers(resolve: (socket: Socket) => void, reject: (error: any) => void) {
    if (!this.socket) return;

    // Connection events
    this.socket.on('connect', () => {
      console.log('🔗 WebSocket connected');
      this.reconnectAttempts = 0;
      this.reconnectDelay = 1000;
      this.authenticate();
      resolve(this.socket!);
    });

    this.socket.on('disconnect', (reason) => {
      console.log('🔌 WebSocket disconnected:', reason);
      this.isAuthenticated = false;
      this.emit('connection:status', { connected: false, reason });
      
      if (reason === 'io server disconnect') {
        // Server initiated disconnect, don't auto-reconnect
        this.socket?.connect();
      }
    });

    this.socket.on('reconnect', (attemptNumber) => {
      console.log('🔄 WebSocket reconnected after', attemptNumber, 'attempts');
      this.reconnectAttempts = 0;
      this.emit('connection:status', { connected: true, reconnected: true });
      toast.success('Connection restored');
    });

    this.socket.on('connect_error', (error) => {
      console.error('❌ WebSocket connection error:', error);
      this.reconnectAttempts++;
      
      if (this.reconnectAttempts >= this.maxReconnectAttempts) {
        console.error('Max reconnection attempts reached');
        this.emit('connection:error', { error, maxAttemptsReached: true });
        toast.error('Unable to connect to server. Please refresh the page.');
        reject(error);
      } else {
        this.emit('connection:error', { error, attempt: this.reconnectAttempts });
        // Exponential backoff
        this.reconnectDelay = Math.min(this.reconnectDelay * 2, 10000);
      }
    });

    // Authentication events
    this.socket.on('auth:success', (data) => {
      console.log('✅ WebSocket authenticated:', data.message);
      this.isAuthenticated = true;
      this.emit('auth:success', data);
      this.restoreSubscriptions();
    });

    this.socket.on('auth:error', (data) => {
      console.error('❌ WebSocket authentication failed:', data.message);
      this.isAuthenticated = false;
      this.emit('auth:error', data);
      toast.error('Authentication failed: ' + data.message);
    });

    // Forward all server events to local event system
    this.setupServerEventForwarding();
  }

  // Forward server events to local event system
  private setupServerEventForwarding() {
    if (!this.socket) return;

    // Device events
    this.socket.on('device:updated', (data) => this.emit('device:updated', data));
    this.socket.on('device:connected', (data) => this.emit('device:connected', data));
    this.socket.on('device:disconnected', (data) => this.emit('device:disconnected', data));
    this.socket.on('device:action:completed', (data) => this.emit('device:action:completed', data));
    this.socket.on('device:action:failed', (data) => this.emit('device:action:failed', data));

    // Energy events
    this.socket.on('energy:reading', (data) => this.emit('energy:reading', data));
    this.socket.on('energy:stats', (data) => this.emit('energy:stats', data));
    this.socket.on('energy:alert', (data) => {
      this.emit('energy:alert', data);
      toast.warning(data.message);
    });

    // Game events
    this.socket.on('quest:started', (data) => this.emit('quest:started', data));
    this.socket.on('quest:progress', (data) => this.emit('quest:progress', data));
    this.socket.on('quest:completed', (data) => {
      this.emit('quest:completed', data);
      toast.success('Quest completed! 🎉');
    });
    this.socket.on('quest:failed', (data) => {
      this.emit('quest:failed', data);
      toast.error('Quest failed: ' + data.reason);
    });

    // Achievement events
    this.socket.on('achievement:unlocked', (data) => {
      this.emit('achievement:unlocked', data);
      toast.success(`Achievement unlocked: ${data.achievement.name} 🏆`);
    });
    this.socket.on('achievement:progress', (data) => this.emit('achievement:progress', data));

    // Level and XP events
    this.socket.on('user:level_up', (data) => {
      this.emit('user:level_up', data);
      toast.success(`Level up! You are now level ${data.newLevel} 🎉`);
    });
    this.socket.on('user:xp_gained', (data) => this.emit('user:xp_gained', data));
    this.socket.on('user:coins_gained', (data) => this.emit('user:coins_gained', data));

    // Social events
    this.socket.on('user:online', (data) => this.emit('user:online', data));
    this.socket.on('user:offline', (data) => this.emit('user:offline', data));
    this.socket.on('friend:request', (data) => {
      this.emit('friend:request', data);
      toast.info(`Friend request from ${data.fromUsername}`);
    });
    this.socket.on('friend:accepted', (data) => {
      this.emit('friend:accepted', data);
      toast.success(`${data.username} accepted your friend request!`);
    });

    // System events
    this.socket.on('system:maintenance', (data) => {
      this.emit('system:maintenance', data);
      toast.warning(data.message);
    });
    this.socket.on('system:notification', (data) => {
      this.emit('system:notification', data);
      if (data.priority === 'high') {
        toast.error(data.message);
      } else if (data.priority === 'medium') {
        toast.warning(data.message);
      } else {
        toast.info(data.message);
      }
    });
  }

  // Authenticate with the server
  private authenticate() {
    if (!this.socket || !this.socket.connected) return;

    const token = authService.getToken();
    if (token) {
      this.socket.emit('auth', token);
    } else {
      console.warn('No authentication token available for WebSocket');
    }
  }

  // Restore subscriptions after reconnection
  private restoreSubscriptions() {
    if (!this.isAuthenticated || !this.socket) return;

    this.subscriptions.forEach(subscription => {
      const [event, ...args] = subscription.split(':');
      this.socket!.emit(event as any, ...args);
    });
  }

  // Generic event emitter for local events
  private emit(event: string, data?: any) {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.forEach(listener => {
        try {
          listener(data);
        } catch (error) {
          console.error(`Error in event listener for ${event}:`, error);
        }
      });
    }
  }

  // Subscribe to server events
  subscribe(event: string, callback: (...args: any[]) => void) {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, new Set());
    }
    this.eventListeners.get(event)!.add(callback);

    // Return unsubscribe function
    return () => {
      const listeners = this.eventListeners.get(event);
      if (listeners) {
        listeners.delete(callback);
        if (listeners.size === 0) {
          this.eventListeners.delete(event);
        }
      }
    };
  }

  // Subscribe to specific data streams
  subscribeToDevices(deviceIds: string[]) {
    if (!this.socket || !this.isAuthenticated) return;
    
    this.socket.emit('subscribe:devices', deviceIds);
    this.subscriptions.add(`subscribe:devices:${deviceIds.join(',')}`);
  }

  subscribeToEnergy(options: { deviceIds?: string[]; roomIds?: string[] } = {}) {
    if (!this.socket || !this.isAuthenticated) return;
    
    this.socket.emit('subscribe:energy', options);
    this.subscriptions.add(`subscribe:energy:${JSON.stringify(options)}`);
  }

  subscribeToQuests() {
    if (!this.socket || !this.isAuthenticated) return;
    
    this.socket.emit('subscribe:quests');
    this.subscriptions.add('subscribe:quests');
  }

  subscribeToAchievements() {
    if (!this.socket || !this.isAuthenticated) return;
    
    this.socket.emit('subscribe:achievements');
    this.subscriptions.add('subscribe:achievements');
  }

  subscribeToUser(userId?: string) {
    if (!this.socket || !this.isAuthenticated) return;
    
    this.socket.emit('subscribe:user', userId);
    this.subscriptions.add(`subscribe:user:${userId || 'self'}`);
  }

  // Unsubscribe from data streams
  unsubscribeFromDevices(deviceIds: string[]) {
    if (!this.socket) return;
    
    this.socket.emit('unsubscribe:devices', deviceIds);
    this.subscriptions.delete(`subscribe:devices:${deviceIds.join(',')}`);
  }

  unsubscribeFromEnergy() {
    if (!this.socket) return;
    
    this.socket.emit('unsubscribe:energy');
    this.subscriptions.forEach(sub => {
      if (sub.startsWith('subscribe:energy:')) {
        this.subscriptions.delete(sub);
      }
    });
  }

  unsubscribeFromQuests() {
    if (!this.socket) return;
    
    this.socket.emit('unsubscribe:quests');
    this.subscriptions.delete('subscribe:quests');
  }

  unsubscribeFromAchievements() {
    if (!this.socket) return;
    
    this.socket.emit('unsubscribe:achievements');
    this.subscriptions.delete('subscribe:achievements');
  }

  unsubscribeFromUser() {
    if (!this.socket) return;
    
    this.socket.emit('unsubscribe:user');
    this.subscriptions.forEach(sub => {
      if (sub.startsWith('subscribe:user:')) {
        this.subscriptions.delete(sub);
      }
    });
  }

  // Connection status
  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  isAuth(): boolean {
    return this.isAuthenticated;
  }

  // Disconnect
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.connectionPromise = null;
    this.isAuthenticated = false;
    this.subscriptions.clear();
    this.eventListeners.clear();
  }

  // Get socket instance for direct access if needed
  getSocket(): Socket<ServerToClientEvents, ClientToServerEvents> | null {
    return this.socket;
  }
}

// Export singleton instance
export const wsClient = WebSocketClient.getInstance();
export default wsClient;