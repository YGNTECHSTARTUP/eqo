'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Users, 
  UserPlus, 
  UserMinus,
  MessageSquare,
  Bell,
  Check,
  X,
  Circle,
  Activity,
  Clock,
  Zap
} from 'lucide-react';
import { useSocialUpdates, useUserProgress } from '@/hooks/useWebSocket';
import { format, formatDistanceToNow } from 'date-fns';

interface UserActivityTrackerProps {
  showOnlineUsers?: boolean;
  showFriendRequests?: boolean;
  showXpGains?: boolean;
  maxUsers?: number;
  maxNotifications?: number;
}

export function UserActivityTracker({ 
  showOnlineUsers = true,
  showFriendRequests = true,
  showXpGains = true,
  maxUsers = 10,
  maxNotifications = 5
}: UserActivityTrackerProps) {
  const { 
    onlineUsers, 
    friendRequests, 
    socialNotifications,
    clearFriendRequest,
    clearSocialNotification 
  } = useSocialUpdates();
  
  const { xpGains, coinGains } = useUserProgress();

  const handleAcceptFriendRequest = async (fromUserId: string) => {
    // This would typically call an API endpoint
    console.log('Accepting friend request from:', fromUserId);
    clearFriendRequest(fromUserId);
  };

  const handleDeclineFriendRequest = (fromUserId: string) => {
    clearFriendRequest(fromUserId);
  };

  const getInitials = (username: string) => {
    return username
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="space-y-4">
      {/* Online Users */}
      {showOnlineUsers && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center space-x-2">
              <Users className="w-5 h-5" />
              <span>Online Users</span>
              <Badge variant="secondary">{onlineUsers.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {onlineUsers.length > 0 ? (
              <div className="space-y-2">
                {onlineUsers.slice(0, maxUsers).map((userId) => (
                  <div key={userId} className="flex items-center space-x-3 p-2 hover:bg-accent rounded-lg transition-colors">
                    <div className="relative">
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={`/api/avatars/${userId}`} />
                        <AvatarFallback className="text-xs">
                          {getInitials(`User ${userId.slice(-4)}`)}
                        </AvatarFallback>
                      </Avatar>
                      <Circle className="absolute -bottom-0.5 -right-0.5 w-3 h-3 text-green-500 fill-current" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">User {userId.slice(-4)}</p>
                      <p className="text-xs text-muted-foreground">Online now</p>
                    </div>
                    <Button variant="ghost" size="sm">
                      <MessageSquare className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
                {onlineUsers.length > maxUsers && (
                  <p className="text-xs text-muted-foreground text-center pt-2">
                    +{onlineUsers.length - maxUsers} more users online
                  </p>
                )}
              </div>
            ) : (
              <div className="text-center py-6 text-muted-foreground">
                <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No users currently online</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Friend Requests */}
      {showFriendRequests && friendRequests.length > 0 && (
        <Card className="border-blue-200 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-950/20">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center space-x-2">
              <UserPlus className="w-5 h-5 text-blue-600" />
              <span>Friend Requests</span>
              <Badge variant="secondary">{friendRequests.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {friendRequests.slice(0, maxNotifications).map((request) => (
              <div 
                key={request.fromUserId}
                className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-lg border"
              >
                <div className="flex items-center space-x-3">
                  <Avatar className="w-10 h-10">
                    <AvatarImage src={`/api/avatars/${request.fromUserId}`} />
                    <AvatarFallback>
                      {getInitials(request.fromUsername)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-medium">{request.fromUsername}</p>
                    <p className="text-xs text-muted-foreground">
                      {request.message || 'wants to be your friend'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDistanceToNow(request.timestamp, { addSuffix: true })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    size="sm"
                    variant="default"
                    onClick={() => handleAcceptFriendRequest(request.fromUserId)}
                  >
                    <Check className="w-4 h-4 mr-1" />
                    Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDeclineFriendRequest(request.fromUserId)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Social Notifications */}
      {socialNotifications.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center space-x-2">
              <Bell className="w-5 h-5" />
              <span>Social Activity</span>
              <Badge variant="secondary">{socialNotifications.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {socialNotifications.slice(0, maxNotifications).map((notification, index) => (
              <div 
                key={index}
                className="flex items-center justify-between p-3 bg-accent/50 rounded-lg"
              >
                <div className="flex items-center space-x-3">
                  {notification.type === 'user:online' && (
                    <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded-full">
                      <UserPlus className="w-4 h-4 text-green-600" />
                    </div>
                  )}
                  {notification.type === 'user:offline' && (
                    <div className="p-2 bg-gray-100 dark:bg-gray-900/20 rounded-full">
                      <UserMinus className="w-4 h-4 text-gray-600" />
                    </div>
                  )}
                  {notification.type === 'friend:accepted' && (
                    <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-full">
                      <Check className="w-4 h-4 text-blue-600" />
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-medium">
                      {notification.data.username} {
                        notification.type === 'user:online' ? 'came online' :
                        notification.type === 'user:offline' ? 'went offline' :
                        notification.type === 'friend:accepted' ? 'accepted your friend request' :
                        'updated'
                      }
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDistanceToNow(notification.timestamp, { addSuffix: true })}
                    </p>
                  </div>
                </div>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => clearSocialNotification(index)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* XP and Coin Gains */}
      {showXpGains && (xpGains.length > 0 || coinGains.length > 0) && (
        <Card className="border-green-200 bg-green-50/50 dark:border-green-800 dark:bg-green-950/20">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center space-x-2">
              <Activity className="w-5 h-5 text-green-600" />
              <span>Recent Gains</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* XP Gains */}
            {xpGains.slice(0, 3).map((gain, index) => (
              <div 
                key={`xp-${index}`}
                className="flex items-center justify-between p-2 bg-green-100 dark:bg-green-900/20 rounded-lg"
              >
                <div className="flex items-center space-x-2">
                  <Zap className="w-4 h-4 text-green-600" />
                  <div>
                    <p className="text-sm font-medium text-green-700 dark:text-green-300">
                      +{gain.xp} XP
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {gain.source || 'Unknown source'}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  {formatDistanceToNow(gain.timestamp, { addSuffix: true })}
                </p>
              </div>
            ))}

            {/* Coin Gains */}
            {coinGains.slice(0, 3).map((gain, index) => (
              <div 
                key={`coin-${index}`}
                className="flex items-center justify-between p-2 bg-yellow-100 dark:bg-yellow-900/20 rounded-lg"
              >
                <div className="flex items-center space-x-2">
                  <Circle className="w-4 h-4 text-yellow-600 fill-current" />
                  <div>
                    <p className="text-sm font-medium text-yellow-700 dark:text-yellow-300">
                      +{gain.coins} coins
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {gain.source || 'Unknown source'}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  {formatDistanceToNow(gain.timestamp, { addSuffix: true })}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {onlineUsers.length === 0 && 
       friendRequests.length === 0 && 
       socialNotifications.length === 0 && 
       xpGains.length === 0 && 
       coinGains.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <Users className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
            <h3 className="text-lg font-semibold mb-2">No Social Activity</h3>
            <p className="text-muted-foreground">
              Connect with other players and start interacting to see activity here.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default UserActivityTracker;