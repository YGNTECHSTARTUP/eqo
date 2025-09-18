// Celebration System Integration Examples and Test Functions
// This file demonstrates how to trigger celebrations throughout the EcoQuest app

import { Celebrations } from './CelebrationSystem'
import { Quest, Achievement, GameUser } from '@/types/game'

// Example celebration triggers for testing and demonstration

export class CelebrationExamples {
  
  // Quest completion celebrations
  static triggerQuestComplete(questType: 'easy' | 'medium' | 'hard' | 'legendary' = 'medium') {
    const exampleQuest: Quest = {
      id: 'example-quest',
      title: questType === 'legendary' ? 'Master Energy Saver' : 'Optimize Smart Thermostat',
      description: questType === 'legendary' 
        ? 'Save 100 kWh in a single day!' 
        : 'Adjust your thermostat for optimal energy efficiency',
      type: 'energy_optimization',
      difficulty: questType,
      objectives: [
        { id: '1', description: 'Complete objective', target: 1, current: 1, completed: true, type: 'action' }
      ],
      rewards: {
        xp: questType === 'legendary' ? 500 : questType === 'hard' ? 150 : questType === 'medium' ? 75 : 25,
        points: questType === 'legendary' ? 250 : questType === 'hard' ? 75 : questType === 'medium' ? 40 : 15,
        currency: questType === 'legendary' ? 100 : questType === 'hard' ? 50 : questType === 'medium' ? 25 : 10
      },
      status: 'completed',
      progress: { percentage: 100, completedObjectives: 1, totalObjectives: 1 },
      timeRemaining: 0,
      category: 'energy',
      tags: ['smart-home', 'energy-saving']
    }

    Celebrations.questComplete(exampleQuest, exampleQuest.rewards)
  }

  // Level up celebrations
  static triggerLevelUp(level: number = 5) {
    const rewards = {
      xp: 100 + (level * 10),
      points: 50 + (level * 5),
      currency: 25 + (level * 2)
    }

    Celebrations.levelUp(level, rewards)
  }

  // Achievement unlock celebrations  
  static triggerAchievementUnlock(rarity: 'common' | 'rare' | 'epic' | 'legendary' = 'rare') {
    const exampleAchievement: Achievement = {
      id: `example-${rarity}`,
      name: rarity === 'legendary' 
        ? 'Eco Legend' 
        : rarity === 'epic' 
          ? 'Master Optimizer'
          : rarity === 'rare'
            ? 'Energy Saver'
            : 'First Steps',
      description: rarity === 'legendary'
        ? 'Save 10,000 kWh and become a true environmental champion!'
        : rarity === 'epic'
          ? 'Achieve 95% efficiency across all smart devices for 30 days'
          : rarity === 'rare'
            ? 'Save 1000 kWh through smart home optimization'
            : 'Complete your first energy-saving quest',
      icon: '🏆',
      rarity,
      category: 'energy',
      unlockedAt: new Date(),
      requirements: [
        {
          type: 'energy_saved',
          target: rarity === 'legendary' ? 10000 : rarity === 'epic' ? 5000 : rarity === 'rare' ? 1000 : 50,
          current: rarity === 'legendary' ? 10000 : rarity === 'epic' ? 5000 : rarity === 'rare' ? 1000 : 50,
          unit: 'kWh'
        }
      ],
      rewards: {
        xp: rarity === 'legendary' ? 1000 : rarity === 'epic' ? 500 : rarity === 'rare' ? 200 : 50,
        points: rarity === 'legendary' ? 500 : rarity === 'epic' ? 250 : rarity === 'rare' ? 100 : 25,
        currency: rarity === 'legendary' ? 200 : rarity === 'epic' ? 100 : rarity === 'rare' ? 50 : 15,
        titles: rarity === 'legendary' ? ['Eco Champion', 'Energy Master'] : rarity === 'epic' ? ['Super Saver'] : []
      },
      badge: {
        name: `${rarity.charAt(0).toUpperCase() + rarity.slice(1)} Energy Badge`,
        description: `Awarded for ${rarity} energy achievements`,
        icon: rarity === 'legendary' ? '👑' : rarity === 'epic' ? '⭐' : rarity === 'rare' ? '🌟' : '✨',
        color: rarity === 'legendary' ? '#FFD700' : rarity === 'epic' ? '#9932CC' : rarity === 'rare' ? '#4169E1' : '#808080'
      }
    }

    Celebrations.achievementUnlock(exampleAchievement)
  }

  // Milestone celebrations
  static triggerMilestone(type: 'energy' | 'efficiency' | 'streak' = 'energy') {
    const milestones = {
      energy: {
        title: '1000 kWh Saved!',
        description: 'You\'ve reached a major energy-saving milestone!'
      },
      efficiency: {
        title: '90% Efficiency Achieved!',
        description: 'Your smart home is running at peak efficiency!'
      },
      streak: {
        title: '30-Day Streak!',
        description: 'You\'ve been actively saving energy for a full month!'
      }
    }

    const rewards = {
      xp: 150,
      points: 75,
      currency: 40
    }

    Celebrations.milestoneReached(milestones[type], rewards)
  }

  // Badge earned celebrations
  static triggerBadgeEarned(badgeName: string = 'Energy Efficient') {
    Celebrations.badgeEarned(badgeName)
  }

  // Combo celebration sequence for major accomplishments
  static triggerComboSequence() {
    // Start with quest completion
    setTimeout(() => this.triggerQuestComplete('hard'), 500)
    
    // Follow with level up
    setTimeout(() => this.triggerLevelUp(10), 2000)
    
    // End with achievement unlock
    setTimeout(() => this.triggerAchievementUnlock('epic'), 4000)
    
    // Final milestone
    setTimeout(() => this.triggerMilestone('streak'), 6000)
  }

  // Test all celebration types
  static runFullDemo() {
    console.log('🎉 Starting EcoQuest Celebration Demo...')
    
    setTimeout(() => {
      console.log('🎯 Quest Complete Demo')
      this.triggerQuestComplete('medium')
    }, 1000)
    
    setTimeout(() => {
      console.log('⬆️ Level Up Demo')  
      this.triggerLevelUp(7)
    }, 3000)
    
    setTimeout(() => {
      console.log('🏆 Achievement Demo')
      this.triggerAchievementUnlock('epic')
    }, 5000)
    
    setTimeout(() => {
      console.log('🎊 Milestone Demo')
      this.triggerMilestone('efficiency')
    }, 7000)
    
    setTimeout(() => {
      console.log('🌟 Badge Demo')
      this.triggerBadgeEarned('Smart Home Master')
    }, 9000)
    
    setTimeout(() => {
      console.log('🎆 Legendary Achievement Demo')
      this.triggerAchievementUnlock('legendary')
    }, 11000)
  }
}

// Global functions for easy testing in browser console
if (typeof window !== 'undefined') {
  // @ts-ignore
  window.testCelebrations = CelebrationExamples
  
  // @ts-ignore
  window.quickCelebration = () => CelebrationExamples.triggerQuestComplete('medium')
  
  // @ts-ignore
  window.bigCelebration = () => CelebrationExamples.triggerAchievementUnlock('legendary')
  
  // @ts-ignore
  window.fullDemo = () => CelebrationExamples.runFullDemo()
}

export default CelebrationExamples