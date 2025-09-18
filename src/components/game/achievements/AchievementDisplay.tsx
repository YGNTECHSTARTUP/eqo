// Achievement Display UI for EcoQuest RPG
// React component for showing achievements, badges, and progress with animations

import React, { useState, useEffect, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import { Button } from '@/components/ui/button'
import { 
  Trophy, Star, Zap, Target, Users, Cpu, 
  Leaf, Calendar, Clock, Award, Crown,
  ChevronRight, Lock, CheckCircle, Circle,
  Filter, Search, SortAsc, Eye, EyeOff
} from 'lucide-react'
import { Achievement, Badge as GameBadge } from '@/types/game'
import { achievementSystem } from '@/game/achievement-system'
import { cn } from '@/lib/utils'

interface AchievementDisplayProps {
  userId: string
  achievements: Achievement[]
  badges: GameBadge[]
  className?: string
  onAchievementClick?: (achievement: Achievement) => void
}

const rarityColors = {
  common: 'border-gray-400 bg-gray-50',
  rare: 'border-blue-400 bg-blue-50',
  epic: 'border-purple-400 bg-purple-50',
  legendary: 'border-yellow-400 bg-yellow-50'
}

const rarityBadgeColors = {
  common: 'bg-gray-100 text-gray-700',
  rare: 'bg-blue-100 text-blue-700',
  epic: 'bg-purple-100 text-purple-700',
  legendary: 'bg-yellow-100 text-yellow-700'
}

const categoryIcons = {
  milestone: Target,
  energy_master: Zap,
  tech_guru: Cpu,
  green_champion: Leaf,
  social_leader: Users,
  dedication: Calendar
}

const AchievementCard: React.FC<{
  achievement: Achievement
  onClick?: (achievement: Achievement) => void
}> = ({ achievement, onClick }) => {
  const [isHovered, setIsHovered] = useState(false)
  const CategoryIcon = categoryIcons[achievement.category] || Trophy

  return (
    <Card
      className={cn(
        'relative overflow-hidden transition-all duration-300 cursor-pointer',
        rarityColors[achievement.rarity],
        isHovered && 'scale-105 shadow-lg',
        achievement.status === 'completed' && 'ring-2 ring-green-400'
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => onClick?.(achievement)}
    >
      {achievement.status === 'completed' && (
        <div className="absolute top-2 right-2 z-10">
          <CheckCircle className="w-6 h-6 text-green-500" />
        </div>
      )}

      {achievement.isSecret && achievement.status !== 'completed' && (
        <div className="absolute top-2 right-2 z-10">
          <Lock className="w-4 h-4 text-gray-400" />
        </div>
      )}

      <CardHeader className="pb-3">
        <div className="flex items-start gap-3">
          <div className="text-3xl">{achievement.icon}</div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <CardTitle className="text-lg truncate">{achievement.name}</CardTitle>
              <Badge className={rarityBadgeColors[achievement.rarity]}>
                {achievement.rarity}
              </Badge>
            </div>
            <p className="text-sm text-gray-600 line-clamp-2">
              {achievement.description}
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        <div className="space-y-3">
          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-gray-600">
              <span>Progress</span>
              <span>{Math.round(achievement.progress.percentage)}%</span>
            </div>
            <Progress 
              value={achievement.progress.percentage} 
              className="h-2"
            />
          </div>

          {/* Requirements */}
          <div className="space-y-1">
            {achievement.requirements.map((req, index) => (
              <div key={index} className="flex justify-between text-xs">
                <span className="text-gray-600 capitalize">
                  {req.type.replace('_', ' ')}
                </span>
                <span className={cn(
                  'font-medium',
                  req.current >= req.target ? 'text-green-600' : 'text-gray-800'
                )}>
                  {req.current.toLocaleString()}/{req.target.toLocaleString()} {req.unit}
                </span>
              </div>
            ))}
          </div>

          {/* Milestones */}
          {achievement.progress.milestones.length > 0 && (
            <div className="flex gap-1">
              {achievement.progress.milestones.map((milestone, index) => (
                <div
                  key={index}
                  className={cn(
                    'w-3 h-3 rounded-full border-2 transition-colors',
                    milestone.completed
                      ? 'bg-green-400 border-green-400'
                      : 'border-gray-300'
                  )}
                  title={milestone.title}
                />
              ))}
            </div>
          )}

          {/* Rewards Preview */}
          <div className="flex items-center gap-4 text-xs text-gray-600 pt-2 border-t">
            <div className="flex items-center gap-1">
              <Star className="w-3 h-3" />
              <span>{achievement.rewards.xp} XP</span>
            </div>
            <div className="flex items-center gap-1">
              <Trophy className="w-3 h-3" />
              <span>{achievement.rewards.points} pts</span>
            </div>
            {achievement.rewards.currency && (
              <div className="flex items-center gap-1">
                <Leaf className="w-3 h-3" />
                <span>{achievement.rewards.currency}</span>
              </div>
            )}
          </div>

          {/* Category & Difficulty */}
          <div className="flex items-center justify-between text-xs pt-2 border-t">
            <div className="flex items-center gap-1 text-gray-600">
              <CategoryIcon className="w-3 h-3" />
              <span className="capitalize">{achievement.category.replace('_', ' ')}</span>
            </div>
            {achievement.status !== 'completed' && (
              <div className="flex items-center gap-1 text-gray-500">
                <Clock className="w-3 h-3" />
                <span>{achievement.estimatedTime}</span>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

const BadgeGrid: React.FC<{ badges: GameBadge[] }> = ({ badges }) => {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
      {badges.map((badge) => (
        <Card 
          key={badge.id}
          className="text-center p-4 hover:scale-105 transition-transform"
          style={{ borderColor: badge.color }}
        >
          <div className="text-2xl mb-2">{badge.icon}</div>
          <h3 className="font-semibold text-sm mb-1">{badge.name}</h3>
          <p className="text-xs text-gray-600 line-clamp-2">{badge.description}</p>
          {badge.earnedAt && (
            <div className="text-xs text-gray-500 mt-2">
              Earned {badge.earnedAt.toLocaleDateString()}
            </div>
          )}
        </Card>
      ))}
    </div>
  )
}

const AchievementFilters: React.FC<{
  onFilterChange: (filters: {
    category?: string
    rarity?: string
    status?: string
    showSecret?: boolean
  }) => void
  filters: {
    category?: string
    rarity?: string
    status?: string
    showSecret?: boolean
  }
}> = ({ onFilterChange, filters }) => {
  return (
    <div className="flex flex-wrap gap-2 p-4 bg-gray-50 rounded-lg">
      <select
        className="px-3 py-1 text-sm border rounded"
        value={filters.category || ''}
        onChange={(e) => onFilterChange({ ...filters, category: e.target.value || undefined })}
      >
        <option value="">All Categories</option>
        <option value="milestone">Milestone</option>
        <option value="energy_master">Energy Master</option>
        <option value="tech_guru">Tech Guru</option>
        <option value="green_champion">Green Champion</option>
        <option value="social_leader">Social Leader</option>
      </select>

      <select
        className="px-3 py-1 text-sm border rounded"
        value={filters.rarity || ''}
        onChange={(e) => onFilterChange({ ...filters, rarity: e.target.value || undefined })}
      >
        <option value="">All Rarities</option>
        <option value="common">Common</option>
        <option value="rare">Rare</option>
        <option value="epic">Epic</option>
        <option value="legendary">Legendary</option>
      </select>

      <select
        className="px-3 py-1 text-sm border rounded"
        value={filters.status || ''}
        onChange={(e) => onFilterChange({ ...filters, status: e.target.value || undefined })}
      >
        <option value="">All Status</option>
        <option value="completed">Completed</option>
        <option value="in_progress">In Progress</option>
      </select>

      <Button
        variant="outline"
        size="sm"
        onClick={() => onFilterChange({ ...filters, showSecret: !filters.showSecret })}
        className="flex items-center gap-2"
      >
        {filters.showSecret ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
        {filters.showSecret ? 'Hide' : 'Show'} Secret
      </Button>
    </div>
  )
}

const AchievementStats: React.FC<{
  achievements: Achievement[]
  badges: GameBadge[]
}> = ({ achievements, badges }) => {
  const stats = useMemo(() => {
    const completed = achievements.filter(a => a.status === 'completed').length
    const totalXP = achievements
      .filter(a => a.status === 'completed')
      .reduce((sum, a) => sum + a.rewards.xp, 0)
    const totalPoints = achievements
      .filter(a => a.status === 'completed')
      .reduce((sum, a) => sum + a.rewards.points, 0)

    const rarityCount = achievements.reduce((acc, a) => {
      if (a.status === 'completed') {
        acc[a.rarity] = (acc[a.rarity] || 0) + 1
      }
      return acc
    }, {} as Record<string, number>)

    return { completed, totalXP, totalPoints, rarityCount }
  }, [achievements])

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      <Card className="text-center p-4">
        <Trophy className="w-8 h-8 mx-auto mb-2 text-yellow-500" />
        <div className="text-2xl font-bold">{stats.completed}</div>
        <div className="text-sm text-gray-600">Completed</div>
      </Card>
      
      <Card className="text-center p-4">
        <Star className="w-8 h-8 mx-auto mb-2 text-blue-500" />
        <div className="text-2xl font-bold">{stats.totalXP.toLocaleString()}</div>
        <div className="text-sm text-gray-600">Total XP</div>
      </Card>
      
      <Card className="text-center p-4">
        <Target className="w-8 h-8 mx-auto mb-2 text-green-500" />
        <div className="text-2xl font-bold">{stats.totalPoints.toLocaleString()}</div>
        <div className="text-sm text-gray-600">Total Points</div>
      </Card>
      
      <Card className="text-center p-4">
        <Award className="w-8 h-8 mx-auto mb-2 text-purple-500" />
        <div className="text-2xl font-bold">{badges.length}</div>
        <div className="text-sm text-gray-600">Badges Earned</div>
      </Card>
    </div>
  )
}

export const AchievementDisplay: React.FC<AchievementDisplayProps> = ({
  userId,
  achievements,
  badges,
  className,
  onAchievementClick
}) => {
  const [filters, setFilters] = useState<{
    category?: string
    rarity?: string
    status?: string
    showSecret?: boolean
  }>({ showSecret: false })
  const [searchQuery, setSearchQuery] = useState('')

  const filteredAchievements = useMemo(() => {
    return achievements.filter(achievement => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase()
        if (!achievement.name.toLowerCase().includes(query) &&
            !achievement.description.toLowerCase().includes(query)) {
          return false
        }
      }

      // Category filter
      if (filters.category && achievement.category !== filters.category) {
        return false
      }

      // Rarity filter
      if (filters.rarity && achievement.rarity !== filters.rarity) {
        return false
      }

      // Status filter
      if (filters.status && achievement.status !== filters.status) {
        return false
      }

      // Secret filter
      if (!filters.showSecret && achievement.isSecret && achievement.status !== 'completed') {
        return false
      }

      return true
    })
  }, [achievements, filters, searchQuery])

  const sortedAchievements = useMemo(() => {
    return filteredAchievements.sort((a, b) => {
      // Completed achievements go to bottom
      if (a.status === 'completed' && b.status !== 'completed') return 1
      if (b.status === 'completed' && a.status !== 'completed') return -1
      
      // Sort by progress percentage (descending)
      return b.progress.percentage - a.progress.percentage
    })
  }, [filteredAchievements])

  return (
    <div className={cn('space-y-6', className)}>
      <AchievementStats achievements={achievements} badges={badges} />

      <Tabs defaultValue="achievements" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="achievements" className="flex items-center gap-2">
            <Trophy className="w-4 h-4" />
            Achievements ({achievements.length})
          </TabsTrigger>
          <TabsTrigger value="badges" className="flex items-center gap-2">
            <Award className="w-4 h-4" />
            Badges ({badges.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="achievements" className="space-y-6">
          {/* Search and Filters */}
          <div className="space-y-4">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search achievements..."
                  className="w-full pl-10 pr-4 py-2 border rounded-lg"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
            <AchievementFilters
              filters={filters}
              onFilterChange={setFilters}
            />
          </div>

          {/* Achievement Grid */}
          {sortedAchievements.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {sortedAchievements.map((achievement) => (
                <AchievementCard
                  key={achievement.id}
                  achievement={achievement}
                  onClick={onAchievementClick}
                />
              ))}
            </div>
          ) : (
            <Card className="text-center p-8">
              <Trophy className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-semibold mb-2">No achievements found</h3>
              <p className="text-gray-600 mb-4">
                {achievements.length === 0
                  ? "Start completing quests to unlock your first achievements!"
                  : "Try adjusting your search or filter criteria."
                }
              </p>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="badges" className="space-y-6">
          {badges.length > 0 ? (
            <BadgeGrid badges={badges} />
          ) : (
            <Card className="text-center p-8">
              <Award className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-semibold mb-2">No badges earned yet</h3>
              <p className="text-gray-600">
                Complete achievements to earn your first badges!
              </p>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default AchievementDisplay