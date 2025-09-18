'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Wifi, 
  WifiOff, 
  AlertCircle, 
  CheckCircle, 
  Loader2,
  RefreshCcw,
  X,
  Settings
} from 'lucide-react';
import { useWebSocketConnection, useSystemNotifications } from '@/hooks/useWebSocket';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

interface ConnectionStatusIndicatorProps {
  showDetails?: boolean;
  showSystemNotifications?: boolean;
  position?: 'top-right' | 'bottom-right' | 'top-left' | 'bottom-left';
  compact?: boolean;
}

export function ConnectionStatusIndicator({ 
  showDetails = false,
  showSystemNotifications = true,
  position = 'top-right',
  compact = false
}: ConnectionStatusIndicatorProps) {
  const connectionStatus = useWebSocketConnection();
  const { 
    notifications: systemNotifications, 
    clearNotification: clearSystemNotification,
    clearAllNotifications: clearAllSystemNotifications,
    hasHighPriorityNotifications 
  } = useSystemNotifications();

  const [isExpanded, setIsExpanded] = useState(false);
  const [lastConnectionTime, setLastConnectionTime] = useState<Date | null>(null);

  const { connected, authenticated, error, connecting, reconnected } = connectionStatus;

  // Update last connection time
  useEffect(() => {
    if (connected && authenticated) {
      setLastConnectionTime(new Date());
    }
  }, [connected, authenticated]);

  // Auto-show details on connection issues
  useEffect(() => {
    if (error || (!connected && !connecting)) {
      setIsExpanded(true);
    } else if (connected && authenticated) {
      // Auto-hide after successful connection
      const timer = setTimeout(() => setIsExpanded(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [connected, authenticated, error, connecting]);

  const getStatusColor = () => {
    if (connecting) return 'text-yellow-500';
    if (connected && authenticated) return 'text-green-500';
    if (connected && !authenticated) return 'text-orange-500';
    return 'text-red-500';
  };

  const getStatusBadgeVariant = () => {
    if (connecting) return 'secondary';
    if (connected && authenticated) return 'default';
    if (connected && !authenticated) return 'secondary';
    return 'destructive';
  };

  const getStatusText = () => {
    if (connecting) return 'Connecting...';
    if (connected && authenticated) return 'Connected';
    if (connected && !authenticated) return 'Authenticating...';
    return 'Disconnected';
  };

  const getStatusIcon = () => {
    if (connecting) return <Loader2 className={`w-4 h-4 animate-spin ${getStatusColor()}`} />;
    if (connected && authenticated) return <CheckCircle className={`w-4 h-4 ${getStatusColor()}`} />;
    if (connected && !authenticated) return <AlertCircle className={`w-4 h-4 ${getStatusColor()}`} />;
    return <WifiOff className={`w-4 h-4 ${getStatusColor()}`} />;
  };

  const handleRefresh = () => {
    toast.info('Refreshing page...');
    window.location.reload();
  };

  const positionClasses = {
    'top-right': 'top-4 right-4',
    'bottom-right': 'bottom-4 right-4',
    'top-left': 'top-4 left-4',
    'bottom-left': 'bottom-4 left-4'
  };

  if (compact) {
    return (
      <div className={`fixed ${positionClasses[position]} z-50`}>
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="flex items-center space-x-2"
        >
          <Badge 
            variant={getStatusBadgeVariant()}
            className="cursor-pointer transition-all duration-200 hover:scale-105"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {getStatusIcon()}
            <span className="ml-1">{getStatusText()}</span>
          </Badge>
        </motion.div>
      </div>
    );
  }

  return (
    <div className={`fixed ${positionClasses[position]} z-50 max-w-sm`}>
      <AnimatePresence>
        {(isExpanded || showDetails || error || !connected) && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: position.includes('bottom') ? 20 : -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: position.includes('bottom') ? 20 : -20 }}
            transition={{ duration: 0.2 }}
          >
            <Card className="shadow-lg border-2">
              <CardContent className="p-4">
                <div className="space-y-4">
                  {/* Connection Status */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      {getStatusIcon()}
                      <span className="font-medium">{getStatusText()}</span>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => setIsExpanded(false)}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>

                  {/* Connection Details */}
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">WebSocket:</span>
                      <span className={connected ? 'text-green-600' : 'text-red-600'}>
                        {connected ? 'Connected' : 'Disconnected'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Authentication:</span>
                      <span className={authenticated ? 'text-green-600' : 'text-orange-600'}>
                        {authenticated ? 'Authenticated' : 'Pending'}
                      </span>
                    </div>
                    {lastConnectionTime && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Connected at:</span>
                        <span className="text-xs">
                          {lastConnectionTime.toLocaleTimeString()}
                        </span>
                      </div>
                    )}
                    {reconnected && (
                      <div className="text-green-600 text-xs">
                        ✓ Connection restored
                      </div>
                    )}
                  </div>

                  {/* Error Message */}
                  {error && (
                    <div className="p-2 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded">
                      <div className="flex items-start space-x-2">
                        <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-sm font-medium text-red-700 dark:text-red-300">
                            Connection Error
                          </p>
                          <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                            {error}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex space-x-2">
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={handleRefresh}
                      className="flex-1"
                    >
                      <RefreshCcw className="w-4 h-4 mr-2" />
                      Refresh
                    </Button>
                    <Button size="sm" variant="ghost">
                      <Settings className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* System Notifications */}
      {showSystemNotifications && systemNotifications.length > 0 && (
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="mt-4"
        >
          <Card className={`shadow-lg ${
            hasHighPriorityNotifications 
              ? 'border-red-200 bg-red-50/50 dark:border-red-800 dark:bg-red-950/20' 
              : 'border-blue-200 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-950/20'
          }`}>
            <CardContent className="p-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <AlertCircle className={`w-4 h-4 ${
                      hasHighPriorityNotifications ? 'text-red-500' : 'text-blue-500'
                    }`} />
                    <span className="font-medium text-sm">System Notifications</span>
                    <Badge variant="secondary">{systemNotifications.length}</Badge>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={clearAllSystemNotifications}
                  >
                    Clear All
                  </Button>
                </div>

                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {systemNotifications.slice(0, 5).map((notification, index) => (
                    <div 
                      key={index}
                      className={`p-2 rounded border text-sm ${
                        notification.priority === 'high'
                          ? 'bg-red-100 border-red-200 dark:bg-red-950/20 dark:border-red-800'
                          : notification.priority === 'medium'
                          ? 'bg-orange-100 border-orange-200 dark:bg-orange-950/20 dark:border-orange-800'
                          : 'bg-blue-100 border-blue-200 dark:bg-blue-950/20 dark:border-blue-800'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 pr-2">
                          <p className="font-medium">{notification.title}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {notification.message}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {notification.timestamp?.toLocaleTimeString()}
                          </p>
                        </div>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => clearSystemNotification(index)}
                          className="text-gray-400 hover:text-gray-600 p-1"
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Minimal Status Indicator (when collapsed) */}
      {!isExpanded && !showDetails && !error && connected && (
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="flex items-center space-x-2"
        >
          <Badge 
            variant={getStatusBadgeVariant()}
            className="cursor-pointer transition-all duration-200 hover:scale-105"
            onClick={() => setIsExpanded(true)}
          >
            {getStatusIcon()}
            <span className="ml-1">{getStatusText()}</span>
          </Badge>
          
          {/* High priority notification indicator */}
          {hasHighPriorityNotifications && (
            <div className="relative">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
              <div className="absolute -top-1 -right-1 w-2 h-2 bg-red-600 rounded-full animate-ping" />
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}

export default ConnectionStatusIndicator;