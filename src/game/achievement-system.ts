// Achievement System for EcoQuest RPG
// Badge tracking, milestone progression, and reward management

import { Achievement, AchievementRequirement, Badge, GameUser, Quest, SmartMeterReading } from '@/types/game'
import { generateId } from '@/lib/utils'
import { Celebrations } from '@/components/game/celebrations/CelebrationSystem'

export interface AchievementProgress {
  achievementId: string
  progress: { [key: string]: number }
  completed: boolean
  unlockedAt?: Date
  milestones: AchievementMilestone[]
}

export interface AchievementMilestone {
  percentage: number
  title: string
  completed: boolean
  reward?: {
    xp: number
    points: number
    currency?: number
  }
}

export interface AchievementTemplate {
  id: string
  name: string
  description: string
  category: Achievement['category']
  rarity: Achievement['rarity']
  icon: string
  requirements: AchievementRequirement[]
  rewards: {
    xp: number
    points: number
    currency?: number
    badges?: string[]
    titles?: string[]
  }
  milestones?: AchievementMilestone[]
  isSecret?: boolean
  prerequisites?: string[]
}

export class AchievementSystem {
  private achievements: Map<string, AchievementTemplate> = new Map()
  private userProgress: Map<string, Map<string, AchievementProgress>> = new Map()
  private availableBadges: Map<string, Badge> = new Map()

  constructor() {
    this.initializeAchievements()
    this.initializeBadges()
  }

  private initializeAchievements() {
    const achievementTemplates: AchievementTemplate[] = [
      // Energy Master Achievements
      {
        id: 'first-quest',
        name: 'First Steps',
        description: 'Complete your very first quest',
        category: 'milestone',
        rarity: 'common',
        icon: '🎯',
        requirements: [
          { type: 'quests_completed', target: 1, current: 0, unit: 'quest' }
        ],
        rewards: {
          xp: 100,
          points: 50,
          badges: ['newcomer']
        }
      },
      {
        id: 'energy-saver-bronze',
        name: 'Energy Saver',
        description: 'Save 50 kWh of energy through smart management',
        category: 'energy_master',
        rarity: 'common',
        icon: '⚡',
        requirements: [
          { type: 'energy_saved', target: 50, current: 0, unit: 'kWh' }
        ],
        rewards: {
          xp: 250,
          points: 200,
          currency: 25,
          badges: ['energy_saver_bronze']
        },
        milestones: [
          { percentage: 25, title: '25% Progress', completed: false, reward: { xp: 50, points: 25 } },
          { percentage: 50, title: '50% Progress', completed: false, reward: { xp: 75, points: 50 } },
          { percentage: 75, title: '75% Progress', completed: false, reward: { xp: 100, points: 75 } }
        ]
      },
      {
        id: 'energy-saver-silver',
        name: 'Energy Guardian',
        description: 'Save 200 kWh of energy - you\'re becoming a true guardian!',
        category: 'energy_master',
        rarity: 'rare',
        icon: '🛡️',
        requirements: [
          { type: 'energy_saved', target: 200, current: 0, unit: 'kWh' }
        ],
        rewards: {
          xp: 500,
          points: 400,
          currency: 75,
          badges: ['energy_saver_silver'],
          titles: ['Energy Guardian']
        },
        prerequisites: ['energy-saver-bronze']
      },
      {
        id: 'energy-saver-gold',
        name: 'Energy Master',
        description: 'Save 500 kWh of energy - mastery achieved!',
        category: 'energy_master',
        rarity: 'epic',
        icon: '👑',
        requirements: [
          { type: 'energy_saved', target: 500, current: 0, unit: 'kWh' }
        ],
        rewards: {
          xp: 1000,
          points: 800,
          currency: 150,
          badges: ['energy_saver_gold'],
          titles: ['Energy Master']
        },
        prerequisites: ['energy-saver-silver']
      },

      // Quest Achievements
      {
        id: 'quest-hunter',
        name: 'Quest Hunter',
        description: 'Complete 10 quests of any type',
        category: 'milestone',
        rarity: 'common',
        icon: '🏹',
        requirements: [
          { type: 'quests_completed', target: 10, current: 0, unit: 'quests' }
        ],
        rewards: {
          xp: 300,
          points: 250,
          badges: ['quest_hunter']
        }
      },
      {
        id: 'quest-master',
        name: 'Quest Master',
        description: 'Complete 50 quests - true dedication!',
        category: 'milestone',
        rarity: 'rare',
        icon: '🎖️',
        requirements: [
          { type: 'quests_completed', target: 50, current: 0, unit: 'quests' }
        ],
        rewards: {
          xp: 750,
          points: 600,
          currency: 100,
          badges: ['quest_master'],
          titles: ['Quest Master']
        },
        prerequisites: ['quest-hunter']
      },

      // Device Optimization Achievements
      {
        id: 'smart-home-rookie',
        name: 'Smart Home Rookie',
        description: 'Use device controls 25 times',
        category: 'tech_guru',
        rarity: 'common',
        icon: '🏠',
        requirements: [
          { type: 'device_usage', target: 25, current: 0, unit: 'uses' }
        ],
        rewards: {
          xp: 200,
          points: 150,
          badges: ['smart_home_rookie']
        }
      },
      {
        id: 'automation-expert',
        name: 'Automation Expert',
        description: 'Activate 10 different smart scenes',
        category: 'tech_guru',
        rarity: 'rare',
        icon: '🤖',
        requirements: [
          { type: 'scenes_activated', target: 10, current: 0, unit: 'scenes' }
        ],
        rewards: {
          xp: 400,
          points: 300,
          currency: 50,
          badges: ['automation_expert']
        }
      },

      // Environmental Achievements
      {
        id: 'carbon-warrior',
        name: 'Carbon Warrior',
        description: 'Reduce CO₂ emissions by 100kg',
        category: 'green_champion',
        rarity: 'rare',
        icon: '🌱',
        requirements: [
          { type: 'co2_reduced', target: 100, current: 0, unit: 'kg' }
        ],
        rewards: {
          xp: 600,
          points: 500,
          currency: 75,
          badges: ['carbon_warrior'],
          titles: ['Carbon Warrior']
        }
      },
      {
        id: 'eco-legend',
        name: 'Eco Legend',
        description: 'Reduce CO₂ emissions by 500kg - legendary status!',
        category: 'green_champion',
        rarity: 'legendary',
        icon: '🏆',
        requirements: [
          { type: 'co2_reduced', target: 500, current: 0, unit: 'kg' }
        ],
        rewards: {
          xp: 2000,
          points: 1500,
          currency: 300,
          badges: ['eco_legend'],
          titles: ['Eco Legend', 'Planet Protector']
        },
        prerequisites: ['carbon-warrior']
      },

      // Streak Achievements
      {
        id: 'consistent-eco-warrior',
        name: 'Consistent Eco-Warrior',
        description: 'Maintain a 7-day activity streak',
        category: 'milestone',
        rarity: 'rare',
        icon: '🔥',
        requirements: [
          { type: 'streak_days', target: 7, current: 0, unit: 'days' }
        ],
        rewards: {
          xp: 350,
          points: 300,
          currency: 40,
          badges: ['consistent_warrior']
        }
      },
      {
        id: 'dedication-master',
        name: 'Dedication Master',
        description: 'Maintain a 30-day activity streak - incredible dedication!',
        category: 'milestone',
        rarity: 'epic',
        icon: '💎',
        requirements: [
          { type: 'streak_days', target: 30, current: 0, unit: 'days' }
        ],
        rewards: {
          xp: 1000,
          points: 800,
          currency: 150,
          badges: ['dedication_master'],
          titles: ['Dedication Master']
        },
        prerequisites: ['consistent-eco-warrior']
      },

      // Social Achievements
      {
        id: 'community-helper',
        name: 'Community Helper',
        description: 'Complete 5 social challenge quests',
        category: 'social_leader',
        rarity: 'rare',
        icon: '🤝',
        requirements: [
          { type: 'social_quests_completed', target: 5, current: 0, unit: 'quests' }
        ],
        rewards: {
          xp: 400,
          points: 350,
          badges: ['community_helper']
        }
      },

      // Secret Achievements
      {
        id: 'night-owl',
        name: 'Night Owl',
        description: 'Complete a quest between 2 AM and 4 AM',
        category: 'milestone',
        rarity: 'rare',
        icon: '🦉',
        requirements: [
          { type: 'night_quest_completed', target: 1, current: 0, unit: 'quest' }
        ],
        rewards: {
          xp: 300,
          points: 250,
          currency: 30,
          badges: ['night_owl']
        },
        isSecret: true
      },
      {
        id: 'perfect-day',
        name: 'Perfect Day',
        description: 'Complete all daily objectives in a single day',
        category: 'milestone',
        rarity: 'epic',
        icon: '⭐',
        requirements: [
          { type: 'perfect_day_achieved', target: 1, current: 0, unit: 'day' }
        ],
        rewards: {
          xp: 800,
          points: 700,
          currency: 100,
          badges: ['perfect_day'],
          titles: ['Perfectionist']
        },
        isSecret: true
      }
    ]

    achievementTemplates.forEach(template => {
      this.achievements.set(template.id, template)
    })

    console.log(`🏆 Initialized ${achievementTemplates.length} achievement templates`)
  }

  private initializeBadges() {
    const badges: Badge[] = [
      { id: 'newcomer', name: 'Newcomer', description: 'Welcome to EcoQuest!', icon: '🌟', color: '#4ECDC4', rarity: 'common', category: 'milestone' },
      { id: 'energy_saver_bronze', name: 'Energy Saver', description: 'Saved 50 kWh of energy', icon: '⚡', color: '#CD853F', rarity: 'common', category: 'energy' },
      { id: 'energy_saver_silver', name: 'Energy Guardian', description: 'Saved 200 kWh of energy', icon: '🛡️', color: '#C0C0C0', rarity: 'rare', category: 'energy' },
      { id: 'energy_saver_gold', name: 'Energy Master', description: 'Saved 500 kWh of energy', icon: '👑', color: '#FFD700', rarity: 'epic', category: 'energy' },
      { id: 'quest_hunter', name: 'Quest Hunter', description: 'Completed 10 quests', icon: '🏹', color: '#8B4513', rarity: 'common', category: 'quests' },
      { id: 'quest_master', name: 'Quest Master', description: 'Completed 50 quests', icon: '🎖️', color: '#DAA520', rarity: 'rare', category: 'quests' },
      { id: 'smart_home_rookie', name: 'Smart Home Rookie', description: 'Used device controls 25 times', icon: '🏠', color: '#20B2AA', rarity: 'common', category: 'technology' },
      { id: 'automation_expert', name: 'Automation Expert', description: 'Activated 10 smart scenes', icon: '🤖', color: '#4169E1', rarity: 'rare', category: 'technology' },
      { id: 'carbon_warrior', name: 'Carbon Warrior', description: 'Reduced 100kg of CO₂', icon: '🌱', color: '#228B22', rarity: 'rare', category: 'environment' },
      { id: 'eco_legend', name: 'Eco Legend', description: 'Reduced 500kg of CO₂', icon: '🏆', color: '#FF6347', rarity: 'legendary', category: 'environment' },
      { id: 'consistent_warrior', name: 'Consistent Warrior', description: '7-day activity streak', icon: '🔥', color: '#FF4500', rarity: 'rare', category: 'dedication' },
      { id: 'dedication_master', name: 'Dedication Master', description: '30-day activity streak', icon: '💎', color: '#9932CC', rarity: 'epic', category: 'dedication' },
      { id: 'community_helper', name: 'Community Helper', description: 'Completed 5 social quests', icon: '🤝', color: '#FF69B4', rarity: 'rare', category: 'social' },
      { id: 'night_owl', name: 'Night Owl', description: 'Quest completed at night', icon: '🦉', color: '#4B0082', rarity: 'rare', category: 'special' },
      { id: 'perfect_day', name: 'Perfect Day', description: 'All objectives in one day', icon: '⭐', color: '#FFD700', rarity: 'epic', category: 'special' }
    ]

    badges.forEach(badge => {
      this.availableBadges.set(badge.id, badge)
    })

    console.log(`🎖️ Initialized ${badges.length} badges`)
  }

  // Initialize user achievement tracking
  initializeUser(userId: string): void {
    if (this.userProgress.has(userId)) return

    const userAchievements = new Map<string, AchievementProgress>()

    // Initialize progress for all achievements
    this.achievements.forEach((template, id) => {
      const progress: AchievementProgress = {
        achievementId: id,
        progress: {},
        completed: false,
        milestones: template.milestones?.map(m => ({ ...m })) || []
      }

      // Initialize progress tracking for each requirement
      template.requirements.forEach(req => {
        progress.progress[req.type] = 0
      })

      userAchievements.set(id, progress)
    })

    this.userProgress.set(userId, userAchievements)
    console.log(`🎯 Initialized achievement tracking for user ${userId}`)
  }

  // Update progress for a specific achievement type
  updateProgress(userId: string, type: AchievementRequirement['type'], value: number): void {
    const userAchievements = this.userProgress.get(userId)
    if (!userAchievements) return

    const completedAchievements: string[] = []

    userAchievements.forEach((progress, achievementId) => {
      if (progress.completed) return

      const template = this.achievements.get(achievementId)
      if (!template) return

      // Check if this achievement tracks this type of progress
      const requirement = template.requirements.find(req => req.type === type)
      if (!requirement) return

      // Update progress
      const previousValue = progress.progress[type] || 0
      progress.progress[type] = Math.max(previousValue, value)

      // Check milestone completion
      this.checkMilestones(progress, template)

      // Check if achievement is completed
      const isCompleted = template.requirements.every(req => {
        const current = progress.progress[req.type] || 0
        return current >= req.target
      })

      if (isCompleted && !progress.completed) {
        progress.completed = true
        progress.unlockedAt = new Date()
        completedAchievements.push(achievementId)

        // Trigger celebration
        this.celebrateAchievement(template)
        
        console.log(`🎉 Achievement unlocked: ${template.name}`)
      }
    })

    // Check for newly unlocked achievements (prerequisites)
    if (completedAchievements.length > 0) {
      this.checkPrerequisites(userId, completedAchievements)
    }
  }

  private checkMilestones(progress: AchievementProgress, template: AchievementTemplate): void {
    if (!progress.milestones || progress.milestones.length === 0) return

    const totalProgress = template.requirements.reduce((sum, req) => {
      const current = progress.progress[req.type] || 0
      return sum + (current / req.target)
    }, 0)

    const overallPercentage = (totalProgress / template.requirements.length) * 100

    progress.milestones.forEach(milestone => {
      if (!milestone.completed && overallPercentage >= milestone.percentage) {
        milestone.completed = true
        
        // Award milestone reward
        if (milestone.reward) {
          Celebrations.milestoneReached(milestone, milestone.reward)
          console.log(`🎯 Milestone reached: ${milestone.title} for ${template.name}`)
        }
      }
    })
  }

  private checkPrerequisites(userId: string, completedAchievements: string[]): void {
    const userAchievements = this.userProgress.get(userId)
    if (!userAchievements) return

    this.achievements.forEach((template, id) => {
      const progress = userAchievements.get(id)
      if (!progress || progress.completed) return

      // Check if prerequisites are met
      if (template.prerequisites) {
        const prerequisitesMet = template.prerequisites.every(prereqId => 
          completedAchievements.includes(prereqId) ||
          userAchievements.get(prereqId)?.completed
        )

        if (prerequisitesMet) {
          console.log(`🔓 Achievement unlocked by prerequisites: ${template.name}`)
        }
      }
    })
  }

  private celebrateAchievement(template: AchievementTemplate): void {
    // Create mock achievement object for celebration
    const achievement: Achievement = {
      id: template.id,
      name: template.name,
      description: template.description,
      category: template.category,
      rarity: template.rarity,
      icon: template.icon,
      badge: this.availableBadges.get(template.rewards.badges?.[0] || '') || {
        id: 'default',
        name: template.name,
        description: template.description,
        icon: template.icon,
        color: '#4ECDC4',
        rarity: template.rarity,
        category: 'achievement'
      },
      requirements: template.requirements,
      rewards: template.rewards,
      progress: {
        percentage: 100,
        currentValues: {},
        milestones: []
      },
      status: 'completed',
      unlockedAt: new Date(),
      isSecret: template.isSecret || false,
      difficulty: template.rarity === 'legendary' ? 10 : 
                  template.rarity === 'epic' ? 8 :
                  template.rarity === 'rare' ? 6 : 4,
      estimatedTime: 'Completed!'
    }

    Celebrations.achievementUnlock(achievement)
  }

  // Quest completion tracking
  onQuestCompleted(userId: string, quest: Quest): void {
    this.updateProgress(userId, 'quests_completed', this.getUserProgress(userId, 'quests_completed') + 1)

    // Check for special quest types
    if (quest.category === 'social_challenge') {
      this.updateProgress(userId, 'social_quests_completed', this.getUserProgress(userId, 'social_quests_completed') + 1)
    }

    // Check for night owl achievement (2 AM - 4 AM)
    const hour = new Date().getHours()
    if (hour >= 2 && hour <= 4) {
      this.updateProgress(userId, 'night_quest_completed', 1)
    }

    // Award XP and currency from quest
    if (quest.rewards.xp) {
      // XP tracking could be added here if needed
    }
  }

  // Device interaction tracking
  onDeviceUsed(userId: string): void {
    this.updateProgress(userId, 'device_usage', this.getUserProgress(userId, 'device_usage') + 1)
  }

  // Scene activation tracking
  onSceneActivated(userId: string): void {
    this.updateProgress(userId, 'scenes_activated', this.getUserProgress(userId, 'scenes_activated') + 1)
  }

  // Energy and environmental tracking
  onEnergyDataUpdate(userId: string, energySaved: number, co2Reduced: number): void {
    this.updateProgress(userId, 'energy_saved', this.getUserProgress(userId, 'energy_saved') + energySaved)
    this.updateProgress(userId, 'co2_reduced', this.getUserProgress(userId, 'co2_reduced') + co2Reduced)
  }

  // Streak tracking
  onStreakUpdated(userId: string, streakDays: number): void {
    this.updateProgress(userId, 'streak_days', streakDays)
  }

  // Helper method to get current progress
  private getUserProgress(userId: string, type: AchievementRequirement['type']): number {
    const userAchievements = this.userProgress.get(userId)
    if (!userAchievements) return 0

    let total = 0
    userAchievements.forEach(progress => {
      total += progress.progress[type] || 0
    })

    return total
  }

  // Public API methods
  getUserAchievements(userId: string): Achievement[] {
    const userAchievements = this.userProgress.get(userId)
    if (!userAchievements) return []

    const achievements: Achievement[] = []

    userAchievements.forEach((progress, achievementId) => {
      const template = this.achievements.get(achievementId)
      if (!template) return

      // Don't show secret achievements unless completed or nearly completed
      if (template.isSecret && !progress.completed) {
        const totalProgress = template.requirements.reduce((sum, req) => {
          const current = progress.progress[req.type] || 0
          return sum + (current / req.target)
        }, 0)
        const overallPercentage = (totalProgress / template.requirements.length) * 100
        
        if (overallPercentage < 80) return
      }

      const achievement: Achievement = {
        id: template.id,
        name: template.name,
        description: template.description,
        category: template.category,
        rarity: template.rarity,
        icon: template.icon,
        badge: this.availableBadges.get(template.rewards.badges?.[0] || '') || {
          id: 'default',
          name: template.name,
          description: template.description,
          icon: template.icon,
          color: '#4ECDC4',
          rarity: template.rarity,
          category: 'achievement'
        },
        requirements: template.requirements.map(req => ({
          ...req,
          current: progress.progress[req.type] || 0
        })),
        rewards: template.rewards,
        progress: {
          percentage: this.calculateOverallProgress(template, progress),
          currentValues: progress.progress,
          milestones: progress.milestones
        },
        status: progress.completed ? 'completed' : 'in_progress',
        unlockedAt: progress.unlockedAt,
        isSecret: template.isSecret || false,
        difficulty: template.rarity === 'legendary' ? 10 : 
                    template.rarity === 'epic' ? 8 :
                    template.rarity === 'rare' ? 6 : 4,
        estimatedTime: this.estimateTimeToCompletion(template, progress)
      }

      achievements.push(achievement)
    })

    return achievements.sort((a, b) => {
      if (a.status === 'completed' && b.status !== 'completed') return 1
      if (b.status === 'completed' && a.status !== 'completed') return -1
      return b.progress.percentage - a.progress.percentage
    })
  }

  private calculateOverallProgress(template: AchievementTemplate, progress: AchievementProgress): number {
    const totalProgress = template.requirements.reduce((sum, req) => {
      const current = Math.min(progress.progress[req.type] || 0, req.target)
      return sum + (current / req.target)
    }, 0)

    return (totalProgress / template.requirements.length) * 100
  }

  private estimateTimeToCompletion(template: AchievementTemplate, progress: AchievementProgress): string {
    if (progress.completed) return 'Completed!'

    const overallProgress = this.calculateOverallProgress(template, progress)
    
    if (overallProgress < 10) return '2-4 weeks'
    if (overallProgress < 30) return '1-2 weeks'
    if (overallProgress < 60) return '3-7 days'
    if (overallProgress < 90) return '1-3 days'
    return 'Almost there!'
  }

  getUserBadges(userId: string): Badge[] {
    const userAchievements = this.userProgress.get(userId)
    if (!userAchievements) return []

    const badges: Badge[] = []

    userAchievements.forEach(progress => {
      if (progress.completed) {
        const template = this.achievements.get(progress.achievementId)
        if (template?.rewards.badges) {
          template.rewards.badges.forEach(badgeId => {
            const badge = this.availableBadges.get(badgeId)
            if (badge) {
              badges.push({
                ...badge,
                earnedAt: progress.unlockedAt
              })
            }
          })
        }
      }
    })

    return badges
  }

  getCompletedAchievementCount(userId: string): number {
    const userAchievements = this.userProgress.get(userId)
    if (!userAchievements) return 0

    return Array.from(userAchievements.values()).filter(progress => progress.completed).length
  }

  // Cleanup
  destroy(): void {
    this.achievements.clear()
    this.userProgress.clear()
    this.availableBadges.clear()
    console.log('🧹 Achievement system destroyed')
  }
}

// Global achievement system instance
export const achievementSystem = new AchievementSystem()

export default achievementSystem