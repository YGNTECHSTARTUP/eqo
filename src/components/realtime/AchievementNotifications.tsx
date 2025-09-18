'use client';

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { 
  Trophy, 
  Star, 
  Crown, 
  Medal, 
  Award,
  Sparkles,
  X,
  Gift,
  Zap,
  Target,
  CheckCircle
} from 'lucide-react';
import { useAchievementUpdates, useUserProgress } from '@/hooks/useWebSocket';
import { useClaimAchievement } from '@/lib/api';
import { format, formatDistanceToNow } from 'date-fns';
import Confetti from 'react-confetti';
import { motion, AnimatePresence } from 'framer-motion';

interface AchievementNotificationsProps {
  showCelebrations?: boolean;
  maxNotifications?: number;
  autoHideDuration?: number;
}

const TierIcons = {
  BRONZE: Medal,
  SILVER: Award,
  GOLD: Trophy,
  PLATINUM: Crown,
  DIAMOND: Sparkles
};

const TierColors = {
  BRONZE: 'text-amber-600 bg-amber-100 border-amber-200 dark:bg-amber-950/20 dark:border-amber-800',
  SILVER: 'text-gray-600 bg-gray-100 border-gray-200 dark:bg-gray-950/20 dark:border-gray-800',
  GOLD: 'text-yellow-600 bg-yellow-100 border-yellow-200 dark:bg-yellow-950/20 dark:border-yellow-800',
  PLATINUM: 'text-blue-600 bg-blue-100 border-blue-200 dark:bg-blue-950/20 dark:border-blue-800',
  DIAMOND: 'text-purple-600 bg-purple-100 border-purple-200 dark:bg-purple-950/20 dark:border-purple-800'
};

const RarityColors = {
  COMMON: 'text-gray-600',
  UNCOMMON: 'text-green-600',
  RARE: 'text-blue-600',
  EPIC: 'text-purple-600',
  LEGENDARY: 'text-orange-600'
};

export function AchievementNotifications({ 
  showCelebrations = true,
  maxNotifications = 5,
  autoHideDuration = 8000
}: AchievementNotificationsProps) {
  const { 
    achievements, 
    achievementProgress, 
    clearAchievement, 
    clearAllAchievements,
    latestAchievement 
  } = useAchievementUpdates();
  
  const { levelUps } = useUserProgress();
  const claimAchievementMutation = useClaimAchievement();

  const [showConfetti, setShowConfetti] = useState(false);
  const [celebratingAchievement, setCelebratingAchievement] = useState<any>(null);

  // Show confetti for new achievements
  useEffect(() => {
    if (latestAchievement && showCelebrations) {
      setShowConfetti(true);
      setCelebratingAchievement(latestAchievement);
      
      const timer = setTimeout(() => {
        setShowConfetti(false);
        setCelebratingAchievement(null);
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [latestAchievement, showCelebrations]);

  // Auto-hide notifications
  useEffect(() => {
    if (achievements.length > 0) {
      const timer = setTimeout(() => {
        clearAchievement(achievements[achievements.length - 1].id);
      }, autoHideDuration);

      return () => clearTimeout(timer);
    }
  }, [achievements, autoHideDuration, clearAchievement]);

  const handleClaimAchievement = async (achievementId: string) => {
    try {
      await claimAchievementMutation.mutate(achievementId);
    } catch (error) {
      console.error('Failed to claim achievement:', error);
    }
  };

  return (
    <>
      {/* Confetti Celebration */}
      {showConfetti && (
        <Confetti
          width={window.innerWidth}
          height={window.innerHeight}
          recycle={false}
          numberOfPieces={200}
          gravity={0.1}
        />
      )}

      {/* Achievement Pop-up Celebration */}
      <AnimatePresence>
        {celebratingAchievement && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5, y: -50 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.5, y: -50 }}
            className="fixed top-4 right-4 z-50"
          >
            <Card className={`w-80 border-2 ${TierColors[celebratingAchievement.tier]} shadow-2xl`}>
              <CardHeader className="pb-3">
                <div className="flex items-center space-x-3">
                  <div className="p-3 rounded-full bg-gradient-to-r from-yellow-400 to-orange-500">
                    <Trophy className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">Achievement Unlocked!</CardTitle>
                    <p className="text-sm text-muted-foreground">🎉 Congratulations!</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <Badge className={TierColors[celebratingAchievement.tier]}>
                      {celebratingAchievement.tier}
                    </Badge>
                    <Badge variant="outline" className={RarityColors[celebratingAchievement.rarity]}>
                      {celebratingAchievement.rarity}
                    </Badge>
                  </div>
                  <h3 className="font-bold text-lg">{celebratingAchievement.name}</h3>
                  <p className="text-sm text-muted-foreground">{celebratingAchievement.description}</p>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-green-600">+{celebratingAchievement.xpReward} XP</span>
                    <span className="font-medium">+{celebratingAchievement.points} points</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Achievement Notifications Panel */}
      <div className="space-y-4">
        {/* Recent Achievements */}
        {achievements.length > 0 && (
          <Card className="border-yellow-200 bg-yellow-50/50 dark:border-yellow-800 dark:bg-yellow-950/20">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Trophy className="w-5 h-5 text-yellow-600" />
                  <CardTitle className="text-lg">Recent Achievements</CardTitle>
                  <Badge variant="secondary">{achievements.length}</Badge>
                </div>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={clearAllAchievements}
                  className="text-yellow-600 hover:text-yellow-700"
                >
                  Clear All
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {achievements.slice(0, maxNotifications).map((achievement, index) => {
                const TierIcon = TierIcons[achievement.tier];
                
                return (
                  <motion.div
                    key={achievement.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className={`p-4 rounded-lg border-2 ${TierColors[achievement.tier]} transition-all duration-200 hover:shadow-md`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-3">
                        <div className="p-2 rounded-lg bg-gradient-to-r from-yellow-400 to-orange-500">
                          <TierIcon className="w-5 h-5 text-white" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <h3 className="font-bold">{achievement.name}</h3>
                            <Badge className={TierColors[achievement.tier]} variant="outline">
                              {achievement.tier}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">
                            {achievement.description}
                          </p>
                          <div className="flex items-center space-x-4 text-sm">
                            <span className="flex items-center text-green-600">
                              <Zap className="w-4 h-4 mr-1" />
                              +{achievement.xpReward} XP
                            </span>
                            <span className="flex items-center text-yellow-600">
                              <Star className="w-4 h-4 mr-1" />
                              +{achievement.points} points
                            </span>
                            {achievement.rewards && (
                              <span className="flex items-center text-purple-600">
                                <Gift className="w-4 h-4 mr-1" />
                                Rewards
                              </span>
                            )}
                          </div>
                          {achievement.unlockedAt && (
                            <p className="text-xs text-muted-foreground mt-2">
                              Unlocked {formatDistanceToNow(new Date(achievement.unlockedAt), { addSuffix: true })}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button
                          size="sm"
                          variant="default"
                          className="bg-yellow-600 hover:bg-yellow-700"
                          onClick={() => handleClaimAchievement(achievement.id)}
                          disabled={claimAchievementMutation.loading}
                        >
                          {claimAchievementMutation.loading ? (
                            <>
                              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                              Claiming...
                            </>
                          ) : (
                            <>
                              <Gift className="w-4 h-4 mr-1" />
                              Claim
                            </>
                          )}
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => clearAchievement(achievement.id)}
                          className="text-gray-400 hover:text-gray-600"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </CardContent>
          </Card>
        )}

        {/* Achievement Progress Tracking */}
        {Object.keys(achievementProgress).length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Target className="w-5 h-5" />
                <span>Achievement Progress</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {Object.entries(achievementProgress).map(([achievementId, progress]) => (
                <div key={achievementId} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">Achievement #{achievementId.slice(-6)}</span>
                    <span className="text-muted-foreground">
                      {progress.current} / {progress.target}
                    </span>
                  </div>
                  <Progress value={progress.percentage} className="h-2" />
                  <p className="text-xs text-muted-foreground">
                    {progress.percentage.toFixed(1)}% complete
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Level Up Notifications */}
        {levelUps.length > 0 && (
          <Card className="border-blue-200 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-950/20">
            <CardHeader className="pb-3">
              <div className="flex items-center space-x-2">
                <Crown className="w-5 h-5 text-blue-600" />
                <CardTitle className="text-lg">Level Up!</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              {levelUps.slice(0, 3).map((levelUp, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="p-3 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg text-white mb-3 last:mb-0"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-lg">Level {levelUp.newLevel}!</h3>
                      <p className="text-sm opacity-90">
                        Congratulations on reaching level {levelUp.newLevel}!
                      </p>
                    </div>
                    <Crown className="w-8 h-8" />
                  </div>
                  {levelUp.rewards && (
                    <div className="mt-2 text-sm">
                      <p>Rewards: {JSON.stringify(levelUp.rewards)}</p>
                    </div>
                  )}
                </motion.div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Empty State */}
        {achievements.length === 0 && Object.keys(achievementProgress).length === 0 && levelUps.length === 0 && (
          <Card>
            <CardContent className="text-center py-12">
              <Trophy className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
              <h3 className="text-lg font-semibold mb-2">No Recent Achievements</h3>
              <p className="text-muted-foreground">
                Complete quests and challenges to unlock achievements and track your progress here.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}

export default AchievementNotifications;