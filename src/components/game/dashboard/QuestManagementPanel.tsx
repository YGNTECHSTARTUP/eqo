// Enhanced Quest Management Panel for EcoQuest RPG
// Comprehensive quest tracking, objective management, and completion system

import React, { useState, useEffect, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { 
  Target, Clock, Star, Zap, CheckCircle, Circle, 
  AlertTriangle, Calendar, Filter, Search, Plus,
  Award, TrendingUp, Users, Leaf, Home, Brain,
  ChevronRight, Timer, Gift, MapPin
} from 'lucide-react'
import { Quest, GameUser, QuestObjective } from '@/types/game'
import { aiQuestIntegrationService } from '@/game/ai-quest-integration'
import { cn } from '@/lib/utils'

interface QuestManagementPanelProps {
  user: GameUser
  quests: Quest[]
  onQuestUpdate?: (questId: string, progress: any) => void
  onQuestComplete?: (quest: Quest) => void
  className?: string
}

const questTypeIcons = {
  energy_saving: Zap,
  device_optimization: Home,
  environmental_impact: Leaf,
  social_challenge: Users,
  learning: Brain,
  maintenance: Target
}

const questTypeColors = {
  energy_saving: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  device_optimization: 'bg-blue-100 text-blue-800 border-blue-200',
  environmental_impact: 'bg-green-100 text-green-800 border-green-200',
  social_challenge: 'bg-purple-100 text-purple-800 border-purple-200',
  learning: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  maintenance: 'bg-gray-100 text-gray-800 border-gray-200'
}

const difficultyColors = {
  easy: 'bg-green-50 text-green-700 border-green-200',
  medium: 'bg-orange-50 text-orange-700 border-orange-200',
  hard: 'bg-red-50 text-red-700 border-red-200',
  expert: 'bg-purple-50 text-purple-700 border-purple-200'
}

const statusColors = {
  available: 'bg-blue-50 text-blue-700',
  active: 'bg-green-50 text-green-700',
  completed: 'bg-gray-50 text-gray-700',
  expired: 'bg-red-50 text-red-700',
  locked: 'bg-yellow-50 text-yellow-700'
}

const QuestCard: React.FC<{
  quest: Quest
  onComplete: (quest: Quest) => void
  onObjectiveToggle: (questId: string, objectiveId: string) => void
  expanded: boolean
  onToggleExpand: (questId: string) => void
}> = ({ quest, onComplete, onObjectiveToggle, expanded, onToggleExpand }) => {
  const TypeIcon = questTypeIcons[quest.type] || Target
  const timeRemaining = quest.expiresAt ? Math.max(0, quest.expiresAt.getTime() - Date.now()) : 0
  const hoursRemaining = Math.floor(timeRemaining / (1000 * 60 * 60))
  const isExpiringSoon = hoursRemaining < 24 && hoursRemaining > 0

  const handleCompleteObjective = (objectiveId: string) => {
    onObjectiveToggle(quest.id, objectiveId)
  }

  const handleCompleteQuest = () => {
    onComplete(quest)
  }

  return (
    <Card className={cn(
      'transition-all duration-200 hover:shadow-md',
      quest.status === 'completed' && 'opacity-75',
      isExpiringSoon && 'ring-2 ring-orange-200'
    )}>
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3 flex-1">
            <div className={cn(
              'p-2 rounded-lg',
              questTypeColors[quest.type] || questTypeColors.maintenance
            )}>
              <TypeIcon className="w-5 h-5" />
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="font-semibold text-lg truncate">{quest.title}</h3>
                <Badge className={cn('text-xs', statusColors[quest.status])}>
                  {quest.status}
                </Badge>
              </div>
              
              <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                {quest.description}
              </p>
              
              <div className="flex items-center gap-4 text-xs text-gray-500">
                <div className="flex items-center gap-1">
                  <Star className="w-3 h-3" />
                  <span>{quest.rewards.xp} XP</span>
                </div>
                <div className="flex items-center gap-1">
                  <Award className="w-3 h-3" />
                  <span>{quest.rewards.points} pts</span>
                </div>
                {quest.rewards.currency && (
                  <div className="flex items-center gap-1">
                    <Gift className="w-3 h-3" />
                    <span>{quest.rewards.currency}</span>
                  </div>
                )}
                <Badge className={cn('text-xs', difficultyColors[quest.difficulty])}>
                  {quest.difficulty}
                </Badge>
              </div>
            </div>
          </div>
          
          <Button 
            variant="ghost" 
            size="sm"
            onClick={() => onToggleExpand(quest.id)}
            className="ml-2"
          >
            <ChevronRight className={cn(
              'w-4 h-4 transition-transform',
              expanded && 'rotate-90'
            )} />
          </Button>
        </div>
        
        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">Progress</span>
            <span className="font-medium">{quest.progress.percentage.toFixed(0)}%</span>
          </div>
          <Progress value={quest.progress.percentage} className="h-2" />
        </div>
        
        {/* Time Remaining */}
        {quest.expiresAt && quest.status === 'active' && (
          <div className={cn(
            'flex items-center gap-2 text-sm p-2 rounded-lg mt-2',
            isExpiringSoon ? 'bg-orange-50 text-orange-700' : 'bg-gray-50 text-gray-600'
          )}>
            <Timer className="w-4 h-4" />
            <span>
              {hoursRemaining > 24 
                ? `${Math.floor(hoursRemaining / 24)} days remaining`
                : `${hoursRemaining} hours remaining`
              }
            </span>
          </div>
        )}
      </CardHeader>
      
      {expanded && (
        <CardContent className="pt-0">
          <div className="space-y-4">
            {/* Objectives */}
            <div>
              <h4 className="font-semibold mb-3 flex items-center gap-2">
                <Target className="w-4 h-4" />
                Objectives ({quest.objectives.filter(obj => obj.completed).length}/{quest.objectives.length})
              </h4>
              
              <div className="space-y-2">
                {quest.objectives.map((objective) => (
                  <div 
                    key={objective.id}
                    className={cn(
                      'flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-colors',
                      objective.completed 
                        ? 'bg-green-50 border-green-200' 
                        : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                    )}
                    onClick={() => quest.status === 'active' && handleCompleteObjective(objective.id)}
                  >
                    <div className="flex-shrink-0">
                      {objective.completed ? (
                        <CheckCircle className="w-5 h-5 text-green-600" />
                      ) : (
                        <Circle className="w-5 h-5 text-gray-400" />
                      )}
                    </div>
                    
                    <div className="flex-1">
                      <p className={cn(
                        'text-sm font-medium',
                        objective.completed && 'line-through text-gray-500'
                      )}>
                        {objective.description}
                      </p>
                      
                      {!objective.completed && objective.progress > 0 && (
                        <div className="mt-1">
                          <Progress value={objective.progress} className="h-1" />
                          <p className="text-xs text-gray-500 mt-1">
                            {objective.progress.toFixed(0)}% complete
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            {/* Quest Actions */}
            <div className="flex items-center justify-between pt-4 border-t">
              <div className="text-sm text-gray-500">
                Category: {quest.category.replace('_', ' ')}
              </div>
              
              <div className="flex gap-2">
                {quest.status === 'active' && quest.progress.percentage === 100 && (
                  <Button 
                    onClick={handleCompleteQuest}
                    className="flex items-center gap-2"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Complete Quest
                  </Button>
                )}
                
                {quest.status === 'available' && (
                  <Button 
                    variant="outline"
                    onClick={() => aiQuestIntegrationService.acceptQuest(quest.id, quest.userId)}
                    className="flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Accept Quest
                  </Button>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  )
}

const QuestFilters: React.FC<{
  filters: {
    status?: string
    type?: string
    difficulty?: string
    category?: string
  }
  onFiltersChange: (filters: any) => void
}> = ({ filters, onFiltersChange }) => {
  return (
    <div className="flex flex-wrap gap-2 p-4 bg-gray-50 rounded-lg">
      <select
        className="px-3 py-1 text-sm border rounded"
        value={filters.status || ''}
        onChange={(e) => onFiltersChange({ ...filters, status: e.target.value || undefined })}
      >
        <option value="">All Status</option>
        <option value="available">Available</option>
        <option value="active">Active</option>
        <option value="completed">Completed</option>
        <option value="expired">Expired</option>
      </select>

      <select
        className="px-3 py-1 text-sm border rounded"
        value={filters.type || ''}
        onChange={(e) => onFiltersChange({ ...filters, type: e.target.value || undefined })}
      >
        <option value="">All Types</option>
        <option value="energy_saving">Energy Saving</option>
        <option value="device_optimization">Device Optimization</option>
        <option value="environmental_impact">Environmental Impact</option>
        <option value="social_challenge">Social Challenge</option>
        <option value="learning">Learning</option>
        <option value="maintenance">Maintenance</option>
      </select>

      <select
        className="px-3 py-1 text-sm border rounded"
        value={filters.difficulty || ''}
        onChange={(e) => onFiltersChange({ ...filters, difficulty: e.target.value || undefined })}
      >
        <option value="">All Difficulties</option>
        <option value="easy">Easy</option>
        <option value="medium">Medium</option>
        <option value="hard">Hard</option>
        <option value="expert">Expert</option>
      </select>
    </div>
  )
}

const QuestStats: React.FC<{ quests: Quest[] }> = ({ quests }) => {
  const stats = useMemo(() => {
    const totalQuests = quests.length
    const activeQuests = quests.filter(q => q.status === 'active').length
    const completedQuests = quests.filter(q => q.status === 'completed').length
    const availableQuests = quests.filter(q => q.status === 'available').length
    
    const totalXP = quests
      .filter(q => q.status === 'completed')
      .reduce((sum, q) => sum + q.rewards.xp, 0)
    
    const totalPoints = quests
      .filter(q => q.status === 'completed')
      .reduce((sum, q) => sum + q.rewards.points, 0)
    
    const completionRate = totalQuests > 0 ? (completedQuests / totalQuests) * 100 : 0

    return {
      totalQuests,
      activeQuests,
      completedQuests,
      availableQuests,
      totalXP,
      totalPoints,
      completionRate
    }
  }, [quests])

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      <Card className="text-center p-4">
        <Target className="w-8 h-8 mx-auto mb-2 text-blue-500" />
        <div className="text-2xl font-bold">{stats.activeQuests}</div>
        <div className="text-sm text-gray-600">Active</div>
      </Card>
      
      <Card className="text-center p-4">
        <CheckCircle className="w-8 h-8 mx-auto mb-2 text-green-500" />
        <div className="text-2xl font-bold">{stats.completedQuests}</div>
        <div className="text-sm text-gray-600">Completed</div>
      </Card>
      
      <Card className="text-center p-4">
        <Star className="w-8 h-8 mx-auto mb-2 text-yellow-500" />
        <div className="text-2xl font-bold">{stats.totalXP.toLocaleString()}</div>
        <div className="text-sm text-gray-600">Total XP</div>
      </Card>
      
      <Card className="text-center p-4">
        <TrendingUp className="w-8 h-8 mx-auto mb-2 text-purple-500" />
        <div className="text-2xl font-bold">{stats.completionRate.toFixed(0)}%</div>
        <div className="text-sm text-gray-600">Success Rate</div>
      </Card>
    </div>
  )
}

export const QuestManagementPanel: React.FC<QuestManagementPanelProps> = ({
  user,
  quests,
  onQuestUpdate,
  onQuestComplete,
  className
}) => {
  const [expandedQuests, setExpandedQuests] = useState<Set<string>>(new Set())
  const [searchQuery, setSearchQuery] = useState('')
  const [filters, setFilters] = useState<{
    status?: string
    type?: string
    difficulty?: string
    category?: string
  }>({})

  const handleToggleExpand = (questId: string) => {
    setExpandedQuests(prev => {
      const newSet = new Set(prev)
      if (newSet.has(questId)) {
        newSet.delete(questId)
      } else {
        newSet.add(questId)
      }
      return newSet
    })
  }

  const handleObjectiveToggle = async (questId: string, objectiveId: string) => {
    try {
      await aiQuestIntegrationService.updateQuestObjective(questId, objectiveId, true)
      onQuestUpdate?.(questId, { objectiveId, completed: true })
    } catch (error) {
      console.error('Failed to update quest objective:', error)
    }
  }

  const handleQuestComplete = async (quest: Quest) => {
    try {
      await aiQuestIntegrationService.completeQuest(quest.id)
      onQuestComplete?.(quest)
    } catch (error) {
      console.error('Failed to complete quest:', error)
    }
  }

  const filteredQuests = useMemo(() => {
    return quests.filter(quest => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase()
        if (!quest.title.toLowerCase().includes(query) &&
            !quest.description.toLowerCase().includes(query)) {
          return false
        }
      }

      // Status filter
      if (filters.status && quest.status !== filters.status) {
        return false
      }

      // Type filter
      if (filters.type && quest.type !== filters.type) {
        return false
      }

      // Difficulty filter
      if (filters.difficulty && quest.difficulty !== filters.difficulty) {
        return false
      }

      // Category filter
      if (filters.category && quest.category !== filters.category) {
        return false
      }

      return true
    })
  }, [quests, searchQuery, filters])

  const questsByStatus = useMemo(() => {
    return {
      active: filteredQuests.filter(q => q.status === 'active'),
      available: filteredQuests.filter(q => q.status === 'available'),
      completed: filteredQuests.filter(q => q.status === 'completed'),
      all: filteredQuests
    }
  }, [filteredQuests])

  return (
    <div className={cn('space-y-6', className)}>
      {/* Quest Statistics */}
      <QuestStats quests={quests} />

      {/* Search and Filters */}
      <div className="space-y-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              type="text"
              placeholder="Search quests..."
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
        
        <QuestFilters
          filters={filters}
          onFiltersChange={setFilters}
        />
      </div>

      {/* Quest Tabs */}
      <Tabs defaultValue="active" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="active" className="flex items-center gap-2">
            <Target className="w-4 h-4" />
            Active ({questsByStatus.active.length})
          </TabsTrigger>
          <TabsTrigger value="available" className="flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Available ({questsByStatus.available.length})
          </TabsTrigger>
          <TabsTrigger value="completed" className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4" />
            Completed ({questsByStatus.completed.length})
          </TabsTrigger>
          <TabsTrigger value="all" className="flex items-center gap-2">
            <Filter className="w-4 h-4" />
            All ({questsByStatus.all.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-4">
          {questsByStatus.active.length > 0 ? (
            questsByStatus.active.map((quest) => (
              <QuestCard
                key={quest.id}
                quest={quest}
                onComplete={handleQuestComplete}
                onObjectiveToggle={handleObjectiveToggle}
                expanded={expandedQuests.has(quest.id)}
                onToggleExpand={handleToggleExpand}
              />
            ))
          ) : (
            <Card className="text-center py-8">
              <Target className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-semibold mb-2">No active quests</h3>
              <p className="text-gray-600">Check the available tab for new quests to start!</p>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="available" className="space-y-4">
          {questsByStatus.available.length > 0 ? (
            questsByStatus.available.map((quest) => (
              <QuestCard
                key={quest.id}
                quest={quest}
                onComplete={handleQuestComplete}
                onObjectiveToggle={handleObjectiveToggle}
                expanded={expandedQuests.has(quest.id)}
                onToggleExpand={handleToggleExpand}
              />
            ))
          ) : (
            <Card className="text-center py-8">
              <Plus className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-semibold mb-2">No available quests</h3>
              <p className="text-gray-600">New quests will appear based on your activity and progress!</p>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="completed" className="space-y-4">
          {questsByStatus.completed.length > 0 ? (
            questsByStatus.completed.map((quest) => (
              <QuestCard
                key={quest.id}
                quest={quest}
                onComplete={handleQuestComplete}
                onObjectiveToggle={handleObjectiveToggle}
                expanded={expandedQuests.has(quest.id)}
                onToggleExpand={handleToggleExpand}
              />
            ))
          ) : (
            <Card className="text-center py-8">
              <CheckCircle className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-semibold mb-2">No completed quests yet</h3>
              <p className="text-gray-600">Start working on your active quests to see completed ones here!</p>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="all" className="space-y-4">
          {questsByStatus.all.length > 0 ? (
            questsByStatus.all.map((quest) => (
              <QuestCard
                key={quest.id}
                quest={quest}
                onComplete={handleQuestComplete}
                onObjectiveToggle={handleObjectiveToggle}
                expanded={expandedQuests.has(quest.id)}
                onToggleExpand={handleToggleExpand}
              />
            ))
          ) : (
            <Card className="text-center py-8">
              <Filter className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-semibold mb-2">No quests found</h3>
              <p className="text-gray-600">Try adjusting your search or filter criteria.</p>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default QuestManagementPanel