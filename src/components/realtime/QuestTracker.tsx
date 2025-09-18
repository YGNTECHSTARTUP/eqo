'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  CheckCircle, 
  Clock, 
  Target, 
  Star, 
  Calendar,
  TrendingUp,
  Trophy,
  X,
  Play,
  Pause
} from 'lucide-react';
import { useQuestUpdates } from '@/hooks/useWebSocket';
import { useStartQuest, useCompleteQuest } from '@/lib/api';
import { format, formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';

interface QuestTrackerProps {
  quests?: any[];
  showNotifications?: boolean;
  maxNotifications?: number;
}

const QuestTypeIcons = {
  DAILY: Calendar,
  WEEKLY: Clock,
  MONTHLY: Target,
  SPECIAL: Star,
  CHALLENGE: Trophy
};

const QuestTypeColors = {
  DAILY: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  WEEKLY: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  MONTHLY: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
  SPECIAL: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
  CHALLENGE: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
};

const DifficultyColors = {
  EASY: 'text-green-600',
  MEDIUM: 'text-yellow-600', 
  HARD: 'text-red-600',
  EXPERT: 'text-purple-600'
};

export function QuestTracker({ 
  quests = [], 
  showNotifications = true, 
  maxNotifications = 5 
}: QuestTrackerProps) {
  const { 
    questUpdates, 
    questNotifications, 
    clearNotification, 
    clearAllNotifications,
    getQuestUpdate 
  } = useQuestUpdates();

  const startQuestMutation = useStartQuest();
  const completeQuestMutation = useCompleteQuest();

  // Merge initial quests with real-time updates
  const mergedQuests = quests.map(quest => {
    const update = getQuestUpdate(quest.id);
    return update ? { ...quest, ...update } : quest;
  });

  const handleStartQuest = async (questId: string) => {
    try {
      await startQuestMutation.mutate(questId);
    } catch (error) {
      console.error('Failed to start quest:', error);
    }
  };

  const handleCompleteQuest = async (questId: string) => {
    try {
      await completeQuestMutation.mutate(questId);
    } catch (error) {
      console.error('Failed to complete quest:', error);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'IN_PROGRESS':
        return <Play className="w-5 h-5 text-blue-500" />;
      case 'AVAILABLE':
        return <Pause className="w-5 h-5 text-gray-400" />;
      default:
        return <Clock className="w-5 h-5 text-gray-400" />;
    }
  };

  const formatDeadline = (deadline: string) => {
    const date = new Date(deadline);
    const isUpcoming = date > new Date();
    return {
      formatted: formatDistanceToNow(date, { addSuffix: true }),
      isUpcoming,
      isUrgent: date.getTime() - Date.now() < 24 * 60 * 60 * 1000 // Less than 24 hours
    };
  };

  return (
    <div className="space-y-6">
      {/* Quest Notifications */}
      {showNotifications && questNotifications.length > 0 && (
        <Card className="border-blue-200 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-950/20">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <TrendingUp className="w-5 h-5 text-blue-500" />
                <CardTitle className="text-lg">Quest Updates</CardTitle>
                <Badge variant="secondary">{questNotifications.length}</Badge>
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={clearAllNotifications}
                className="text-blue-600 hover:text-blue-700"
              >
                Clear All
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {questNotifications.slice(0, maxNotifications).map((notification, index) => (
              <div 
                key={index}
                className={`flex items-center justify-between p-3 rounded-lg border ${
                  notification.type === 'completed' 
                    ? 'bg-green-50 border-green-200 dark:bg-green-950/20 dark:border-green-800'
                    : notification.type === 'failed'
                    ? 'bg-red-50 border-red-200 dark:bg-red-950/20 dark:border-red-800'
                    : 'bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700'
                }`}
              >
                <div className="flex items-center space-x-3">
                  {notification.type === 'completed' && <CheckCircle className="w-5 h-5 text-green-500" />}
                  {notification.type === 'started' && <Play className="w-5 h-5 text-blue-500" />}
                  {notification.type === 'failed' && <X className="w-5 h-5 text-red-500" />}
                  <div>
                    <p className="text-sm font-medium">
                      Quest {notification.type}: {notification.data.quest?.title || 'Unknown Quest'}
                    </p>
                    {notification.data.rewards && (
                      <p className="text-xs text-muted-foreground">
                        +{notification.data.rewards.xp} XP, +{notification.data.rewards.coins} coins
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {format(notification.timestamp, 'HH:mm:ss')}
                    </p>
                  </div>
                </div>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => clearNotification(index)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Active Quests */}
      <div className="grid gap-4">
        {mergedQuests.map((quest) => {
          const TypeIcon = QuestTypeIcons[quest.type] || Target;
          const deadline = quest.deadline ? formatDeadline(quest.deadline) : null;
          
          return (
            <Card 
              key={quest.id}
              className={`transition-all duration-200 ${
                quest.status === 'COMPLETED' 
                  ? 'border-green-200 bg-green-50/50 dark:border-green-800 dark:bg-green-950/20'
                  : quest.status === 'IN_PROGRESS'
                  ? 'border-blue-200 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-950/20'
                  : ''
              }`}
            >
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3">
                    <div className={`p-2 rounded-lg ${
                      quest.status === 'COMPLETED' 
                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                        : quest.status === 'IN_PROGRESS'
                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                        : 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-300'
                    }`}>
                      <TypeIcon className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <CardTitle className="text-lg">{quest.title}</CardTitle>
                        {getStatusIcon(quest.status)}
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">
                        {quest.description}
                      </p>
                      <div className="flex items-center space-x-2">
                        <Badge className={QuestTypeColors[quest.type]}>
                          {quest.type}
                        </Badge>
                        <Badge variant="outline" className={DifficultyColors[quest.difficulty]}>
                          {quest.difficulty}
                        </Badge>
                        {quest.category && (
                          <Badge variant="secondary">{quest.category.replace('_', ' ')}</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-green-600">+{quest.xpReward} XP</p>
                    {quest.coinReward && (
                      <p className="text-sm text-yellow-600">+{quest.coinReward} coins</p>
                    )}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Progress Bar */}
                {quest.progress && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span>Progress</span>
                      <span className="font-medium">
                        {quest.progress.current} / {quest.progress.target}
                      </span>
                    </div>
                    <Progress 
                      value={quest.progress.percentage || 0} 
                      className="h-2"
                    />
                    <p className="text-xs text-muted-foreground">
                      {quest.progress.percentage?.toFixed(1) || 0}% complete
                    </p>
                  </div>
                )}

                {/* Milestones */}
                {quest.progress?.milestones && quest.progress.milestones.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium">Milestones</h4>
                    <div className="space-y-1">
                      {quest.progress.milestones.map((milestone: any, index: number) => (
                        <div 
                          key={index}
                          className={`flex items-center justify-between p-2 rounded text-sm ${
                            milestone.reached 
                              ? 'bg-green-50 text-green-700 dark:bg-green-950/20 dark:text-green-300'
                              : 'bg-gray-50 text-gray-600 dark:bg-gray-900/20 dark:text-gray-400'
                          }`}
                        >
                          <div className="flex items-center space-x-2">
                            {milestone.reached && <CheckCircle className="w-4 h-4" />}
                            <span>{milestone.target} {quest.progress.target > 1 ? 'actions' : 'action'}</span>
                          </div>
                          <span className="font-medium">
                            +{milestone.reward.xp || 0} XP
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Deadline */}
                {deadline && (
                  <div className={`flex items-center space-x-2 text-sm ${
                    !deadline.isUpcoming 
                      ? 'text-red-600'
                      : deadline.isUrgent 
                      ? 'text-orange-600'
                      : 'text-muted-foreground'
                  }`}>
                    <Clock className="w-4 h-4" />
                    <span>
                      {deadline.isUpcoming ? 'Expires' : 'Expired'} {deadline.formatted}
                    </span>
                  </div>
                )}

                {/* Quest Actions */}
                <div className="flex items-center justify-between pt-2 border-t">
                  <div className="text-xs text-muted-foreground">
                    {quest.updatedAt && (
                      <span>Updated {formatDistanceToNow(new Date(quest.updatedAt), { addSuffix: true })}</span>
                    )}
                    {quest.completedAt && (
                      <span>Completed {formatDistanceToNow(new Date(quest.completedAt), { addSuffix: true })}</span>
                    )}
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    {quest.status === 'AVAILABLE' && (
                      <Button
                        size="sm"
                        onClick={() => handleStartQuest(quest.id)}
                        disabled={startQuestMutation.loading}
                      >
                        {startQuestMutation.loading ? (
                          <>
                            <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                            Starting...
                          </>
                        ) : (
                          <>
                            <Play className="w-4 h-4 mr-2" />
                            Start Quest
                          </>
                        )}
                      </Button>
                    )}
                    
                    {quest.status === 'IN_PROGRESS' && quest.progress?.percentage === 100 && (
                      <Button
                        size="sm"
                        variant="default"
                        className="bg-green-600 hover:bg-green-700"
                        onClick={() => handleCompleteQuest(quest.id)}
                        disabled={completeQuestMutation.loading}
                      >
                        {completeQuestMutation.loading ? (
                          <>
                            <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                            Completing...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="w-4 h-4 mr-2" />
                            Complete Quest
                          </>
                        )}
                      </Button>
                    )}
                    
                    {quest.status === 'COMPLETED' && (
                      <Badge variant="default" className="bg-green-600">
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Completed
                      </Badge>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* No Quests Message */}
      {mergedQuests.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <Target className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
            <h3 className="text-lg font-semibold mb-2">No Active Quests</h3>
            <p className="text-muted-foreground">
              Check back later for new quests or complete current objectives to unlock more challenges.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default QuestTracker;