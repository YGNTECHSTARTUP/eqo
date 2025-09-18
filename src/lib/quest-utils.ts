// Quest System Utilities for EcoQuest RPG
// Comprehensive utilities for quest validation, generation, progress tracking, and rewards

import { prisma } from '@/lib/database';
import { 
  Quest, 
  QuestObjective,
  QuestType,
  QuestDifficulty,
  QuestCategory,
  QuestStatus,
  ObjectiveType,
  QuestMetadata,
  QuestReward,
  QuestTemplate,
  QuestGenerationRequest,
  UserQuestContext,
  WeatherData,
  QuestProgressUpdate,
  QUEST_VALIDATION_RULES,
  QUEST_DIFFICULTY_SCALING,
  QuestStats,
  LevelSystem,
  CurrencySystem
} from '@/types/quest';
import { DeviceActionType } from '@/types/device';
import { v4 as uuidv4 } from 'uuid';

export class QuestValidator {
  
  static validateQuest(questData: Partial<Quest>): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    for (const rule of QUEST_VALIDATION_RULES) {
      const value = questData[rule.field as keyof Quest];
      
      if (rule.required && (value === undefined || value === null || value === '')) {
        errors.push(`${rule.field} is required`);
        continue;
      }
      
      if (!rule.required && (value === undefined || value === null || value === '')) {
        continue;
      }
      
      // Type validation
      if (rule.type === 'string' && typeof value !== 'string') {
        errors.push(`${rule.field} must be a string`);
        continue;
      }
      
      if (rule.type === 'number' && typeof value !== 'number') {
        errors.push(`${rule.field} must be a number`);
        continue;
      }
      
      // Range validation
      if (rule.type === 'string' && typeof value === 'string') {
        if (rule.min && value.length < rule.min) {
          errors.push(`${rule.field} must be at least ${rule.min} characters`);
        }
        if (rule.max && value.length > rule.max) {
          errors.push(`${rule.field} must be at most ${rule.max} characters`);
        }
      }
      
      if (rule.type === 'number' && typeof value === 'number') {
        if (rule.min !== undefined && value < rule.min) {
          errors.push(`${rule.field} must be at least ${rule.min}`);
        }
        if (rule.max !== undefined && value > rule.max) {
          errors.push(`${rule.field} must be at most ${rule.max}`);
        }
      }
      
      // Enum validation
      if (rule.type === 'enum' && rule.enumValues && !rule.enumValues.includes(value as string)) {
        errors.push(`${rule.field} must be one of: ${rule.enumValues.join(', ')}`);
      }
      
      // Custom validation
      if (rule.customValidator && !rule.customValidator(value)) {
        errors.push(`${rule.field} failed custom validation`);
      }
    }
    
    return { valid: errors.length === 0, errors };
  }
  
  static validateQuestProgress(questId: string, objectiveId: string, progress: number): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    if (!questId) errors.push('Quest ID is required');
    if (!objectiveId) errors.push('Objective ID is required');
    if (typeof progress !== 'number') errors.push('Progress must be a number');
    if (progress < 0) errors.push('Progress cannot be negative');
    
    return { valid: errors.length === 0, errors };
  }
}

export class QuestGenerator {
  
  // Generate quest based on user context and templates
  static async generateQuest(request: QuestGenerationRequest): Promise<Quest> {
    // If template ID is provided, use template-based generation
    if (request.templateId) {
      return await this.generateFromTemplate(request);
    }
    
    // Otherwise, use AI-powered generation
    return await this.generateWithAI(request);
  }
  
  private static async generateFromTemplate(request: QuestGenerationRequest): Promise<Quest> {
    const template = await this.getQuestTemplate(request.templateId!);
    if (!template) {
      throw new Error('Quest template not found');
    }
    
    const quest = this.createQuestFromTemplate(template, request);
    return quest;
  }
  
  private static async generateWithAI(request: QuestGenerationRequest): Promise<Quest> {
    // Get user context
    const userContext = request.userContext || await this.getUserContext(request.userId);
    
    // Generate quest using smart templates with AI enhancement
    const questType = request.type || this.selectQuestType(userContext);
    const difficulty = request.difficulty || this.selectDifficulty(userContext);
    const category = request.category || this.selectCategory(userContext, questType);
    
    // Get appropriate template
    const template = await this.selectBestTemplate(questType, difficulty, category, userContext);
    
    if (!template) {
      // Fallback to basic quest generation
      return this.generateBasicQuest(request.userId, questType, difficulty, category);
    }
    
    // Enhance template with AI and context
    const enhancedQuest = this.enhanceQuestWithAI(template, request, userContext);
    return enhancedQuest;
  }
  
  private static async getQuestTemplate(templateId: string): Promise<QuestTemplate | null> {
    // This would query a quest templates database
    // For now, return from predefined templates
    return QUEST_TEMPLATES.find(t => t.id === templateId) || null;
  }
  
  private static createQuestFromTemplate(template: QuestTemplate, request: QuestGenerationRequest): Quest {
    const scaling = QUEST_DIFFICULTY_SCALING[template.difficulty];
    const questId = uuidv4();
    
    const quest: Quest = {
      id: questId,
      userId: request.userId,
      title: this.personalizeTitle(template.title, request.userContext),
      description: template.description,
      type: template.type,
      difficulty: template.difficulty,
      category: template.category,
      status: 'active',
      progressPercentage: 0,
      xpReward: template.rewards.xp,
      pointsReward: template.rewards.points,
      currencyReward: template.rewards.currency,
      expiresAt: new Date(Date.now() + scaling.timeLimit * 60 * 1000), // Convert minutes to milliseconds
      createdAt: new Date(),
      updatedAt: new Date(),
      objectives: template.objectives.map((objTemplate, index) => ({
        id: uuidv4(),
        questId,
        description: objTemplate.description,
        type: objTemplate.type,
        target: objTemplate.target,
        current: 0,
        unit: objTemplate.unit,
        completed: false,
        createdAt: new Date(),
        parameters: objTemplate.parameters
      })),
      metadata: {
        generatedBy: 'template',
        templateId: template.id,
        weatherConditions: request.weatherData ? {
          temperature: request.weatherData.temperature,
          condition: request.weatherData.condition,
          season: request.weatherData.season
        } : undefined,
        userContext: request.userContext ? {
          level: request.userContext.level,
          totalDevices: request.userContext.totalDevices,
          averageConsumption: request.userContext.averageDailyConsumption,
          completedQuests: request.userContext.recentCompletions
        } : undefined,
        estimatedDuration: this.estimateQuestDuration(template.objectives),
        tags: template.tags
      }
    };
    
    return quest;
  }
  
  private static async getUserContext(userId: string): Promise<UserQuestContext> {
    try {
      const [user, devices, recentQuests] = await Promise.all([
        prisma.user.findUnique({
          where: { id: userId },
          include: { gameProfile: true }
        }),
        prisma.smartDevice.findMany({
          where: { userId },
          select: { type: true, powerConsumption: true }
        }),
        prisma.quest.count({
          where: {
            userId,
            status: 'completed',
            completedAt: {
              gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
            }
          }
        })
      ]);
      
      if (!user) throw new Error('User not found');
      
      const totalConsumption = devices.reduce((sum, d) => sum + d.powerConsumption, 0);
      const deviceTypes = [...new Set(devices.map(d => d.type))];
      
      return {
        level: user.gameProfile?.level || 1,
        xp: user.gameProfile?.xp || 0,
        totalDevices: devices.length,
        deviceTypes,
        averageDailyConsumption: totalConsumption * 24 / 1000, // kWh per day estimate
        recentCompletions: recentQuests,
        interests: this.inferUserInterests(deviceTypes, recentQuests),
        playStyle: this.inferPlayStyle(user.gameProfile?.level || 1, recentQuests)
      };
    } catch (error) {
      console.error('Failed to get user context:', error);
      // Return default context
      return {
        level: 1,
        xp: 0,
        totalDevices: 0,
        deviceTypes: [],
        averageDailyConsumption: 0,
        recentCompletions: 0,
        interests: ['energy_saving'],
        playStyle: 'casual'
      };
    }
  }
  
  private static selectQuestType(context: UserQuestContext): QuestType {
    // Smart quest type selection based on user context
    const weights: Record<QuestType, number> = {
      'device_control': context.totalDevices > 0 ? 30 : 5,
      'energy_optimization': 25,
      'efficiency_improvement': context.level > 3 ? 20 : 10,
      'cost_reduction': 20,
      'environmental_impact': context.level > 5 ? 15 : 5,
      'automation_setup': context.level > 7 ? 15 : 2,
      'learning': context.level < 5 ? 25 : 10,
      'social': context.level > 3 ? 10 : 5,
      'milestone': context.recentCompletions > 5 ? 5 : 15,
      'daily_challenge': 20,
      'weekly_challenge': context.level > 10 ? 10 : 5,
      'special_event': 5
    };
    
    return this.weightedRandomSelection(weights);
  }
  
  private static selectDifficulty(context: UserQuestContext): QuestDifficulty {
    const level = context.level;
    const recentCompletions = context.recentCompletions;
    
    // Adaptive difficulty based on level and recent performance
    const weights: Record<QuestDifficulty, number> = {
      'easy': level < 3 ? 60 : recentCompletions < 2 ? 40 : 20,
      'medium': level > 2 ? 50 : 30,
      'hard': level > 5 && recentCompletions > 3 ? 25 : 5,
      'legendary': level > 15 && recentCompletions > 10 ? 10 : 1
    };
    
    return this.weightedRandomSelection(weights);
  }
  
  private static selectCategory(context: UserQuestContext, questType: QuestType): QuestCategory {
    // Map quest types to appropriate categories
    const typeToCategory: Record<QuestType, QuestCategory[]> = {
      'device_control': ['smart_home'],
      'energy_optimization': ['energy_saving', 'smart_home'],
      'efficiency_improvement': ['energy_saving', 'automation'],
      'cost_reduction': ['energy_saving'],
      'environmental_impact': ['environmental'],
      'automation_setup': ['automation', 'smart_home'],
      'learning': ['learning'],
      'social': ['social'],
      'milestone': ['personal_goals'],
      'daily_challenge': ['energy_saving', 'smart_home'],
      'weekly_challenge': ['personal_goals'],
      'special_event': ['environmental', 'social']
    };
    
    const possibleCategories = typeToCategory[questType] || ['energy_saving'];
    return possibleCategories[Math.floor(Math.random() * possibleCategories.length)];
  }
  
  private static async selectBestTemplate(
    type: QuestType, 
    difficulty: QuestDifficulty, 
    category: QuestCategory, 
    context: UserQuestContext
  ): Promise<QuestTemplate | null> {
    // Filter templates by criteria
    const suitableTemplates = QUEST_TEMPLATES.filter(template => 
      template.type === type &&
      template.difficulty === difficulty &&
      template.category === category &&
      template.isActive &&
      (!template.requirements?.minLevel || context.level >= template.requirements.minLevel) &&
      (!template.requirements?.devices || 
        template.requirements.devices.some(deviceType => 
          context.deviceTypes.includes(deviceType)
        ))
    );
    
    if (suitableTemplates.length === 0) return null;
    
    // Select based on weight
    const weights = suitableTemplates.reduce((acc, template) => {
      acc[template.id] = template.weight;
      return acc;
    }, {} as Record<string, number>);
    
    const selectedId = this.weightedRandomSelection(weights);
    return suitableTemplates.find(t => t.id === selectedId) || suitableTemplates[0];
  }
  
  private static enhanceQuestWithAI(
    template: QuestTemplate, 
    request: QuestGenerationRequest, 
    context: UserQuestContext
  ): Quest {
    // For now, return the template-based quest
    // In a full implementation, this would use AI to personalize the quest
    return this.createQuestFromTemplate(template, request);
  }
  
  private static generateBasicQuest(
    userId: string,
    type: QuestType,
    difficulty: QuestDifficulty,
    category: QuestCategory
  ): Quest {
    const scaling = QUEST_DIFFICULTY_SCALING[difficulty];
    const questId = uuidv4();
    
    // Basic quest generation fallback
    const basicQuests: Record<QuestType, { title: string; objectives: { description: string; type: ObjectiveType; target?: number; unit?: string }[] }> = {
      'device_control': {
        title: 'Device Master',
        objectives: [
          { description: 'Control any smart device', type: 'action', target: difficulty === 'easy' ? 1 : 3 }
        ]
      },
      'energy_optimization': {
        title: 'Energy Saver',
        objectives: [
          { description: 'Reduce energy consumption', type: 'measurement', target: 10, unit: 'kWh' }
        ]
      },
      // Add more basic quest types...
      'learning': {
        title: 'Eco Student',
        objectives: [
          { description: 'Learn about energy efficiency', type: 'learning_module', target: 1 }
        ]
      },
      'daily_challenge': {
        title: 'Daily Energy Challenge',
        objectives: [
          { description: 'Save energy today', type: 'cost_saving', target: 1, unit: 'USD' }
        ]
      },
      'efficiency_improvement': {
        title: 'Efficiency Expert',
        objectives: [
          { description: 'Improve device efficiency', type: 'efficiency', target: 85, unit: '%' }
        ]
      },
      'cost_reduction': {
        title: 'Budget Guardian',
        objectives: [
          { description: 'Reduce energy costs', type: 'cost_saving', target: 5, unit: 'USD' }
        ]
      },
      'environmental_impact': {
        title: 'Planet Protector',
        objectives: [
          { description: 'Reduce CO2 emissions', type: 'measurement', target: 2, unit: 'kg' }
        ]
      },
      'automation_setup': {
        title: 'Automation Pioneer',
        objectives: [
          { description: 'Set up automation rule', type: 'automation_rule', target: 1 }
        ]
      },
      'social': {
        title: 'Community Member',
        objectives: [
          { description: 'Share your achievements', type: 'action', target: 1 }
        ]
      },
      'milestone': {
        title: 'Achievement Hunter',
        objectives: [
          { description: 'Reach a milestone', type: 'threshold', target: 1 }
        ]
      },
      'weekly_challenge': {
        title: 'Weekly Champion',
        objectives: [
          { description: 'Complete weekly goal', type: 'measurement', target: 50, unit: 'kWh' }
        ]
      },
      'special_event': {
        title: 'Special Event Participant',
        objectives: [
          { description: 'Participate in event', type: 'action', target: 1 }
        ]
      }
    };
    
    const questData = basicQuests[type];
    const xpReward = scaling.xpRange[0] + Math.floor(Math.random() * (scaling.xpRange[1] - scaling.xpRange[0]));
    
    return {
      id: questId,
      userId,
      title: questData.title,
      description: `A ${difficulty} ${type.replace('_', ' ')} quest for eco-warriors`,
      type,
      difficulty,
      category,
      status: 'active',
      progressPercentage: 0,
      xpReward,
      pointsReward: xpReward * 2,
      currencyReward: Math.floor(xpReward / 3),
      expiresAt: new Date(Date.now() + scaling.timeLimit * 60 * 1000),
      createdAt: new Date(),
      updatedAt: new Date(),
      objectives: questData.objectives.map((obj, index) => ({
        id: uuidv4(),
        questId,
        description: obj.description,
        type: obj.type,
        target: obj.target,
        current: 0,
        unit: obj.unit,
        completed: false,
        createdAt: new Date()
      })),
      metadata: {
        generatedBy: 'system',
        estimatedDuration: 30,
        tags: [type, difficulty, category]
      }
    };
  }
  
  private static weightedRandomSelection<T extends string>(weights: Record<T, number>): T {
    const totalWeight = Object.values(weights).reduce((sum, weight) => sum + weight, 0);
    let randomWeight = Math.random() * totalWeight;
    
    for (const [item, weight] of Object.entries(weights)) {
      randomWeight -= weight as number;
      if (randomWeight <= 0) {
        return item as T;
      }
    }
    
    // Fallback to first item
    return Object.keys(weights)[0] as T;
  }
  
  private static personalizeTitle(title: string, context?: UserQuestContext): string {
    if (!context) return title;
    
    // Add personalization based on user level
    const levelPrefixes = {
      1: "Beginner's",
      5: "Intermediate",
      10: "Advanced",
      15: "Expert's",
      20: "Master's"
    };
    
    const userLevel = context.level;
    const prefix = Object.entries(levelPrefixes)
      .reverse()
      .find(([level]) => userLevel >= parseInt(level))?.[1];
    
    return prefix ? `${prefix} ${title}` : title;
  }
  
  private static estimateQuestDuration(objectives: any[]): number {
    // Estimate duration in minutes based on objectives
    const baseDuration = 15; // 15 minutes base
    const objectiveDuration = objectives.length * 10; // 10 minutes per objective
    return baseDuration + objectiveDuration;
  }
  
  private static inferUserInterests(deviceTypes: string[], recentCompletions: number): string[] {
    const interests = ['energy_saving']; // Default interest
    
    if (deviceTypes.includes('LIGHT')) interests.push('smart_home');
    if (deviceTypes.includes('THERMOSTAT')) interests.push('automation');
    if (deviceTypes.length > 5) interests.push('smart_home');
    if (recentCompletions > 5) interests.push('learning');
    
    return interests;
  }
  
  private static inferPlayStyle(level: number, recentCompletions: number): 'casual' | 'competitive' | 'educational' | 'explorer' {
    if (recentCompletions > 10) return 'competitive';
    if (level < 5) return 'educational';
    if (level > 15) return 'explorer';
    return 'casual';
  }
}

export class QuestProgressTracker {
  
  static async updateQuestProgress(update: QuestProgressUpdate): Promise<{
    quest: Quest;
    objectiveCompleted: boolean;
    questCompleted: boolean;
  }> {
    try {
      // Get the quest and its objectives
      const quest = await prisma.quest.findUnique({
        where: { id: update.questId },
        include: { objectives: true }
      });
      
      if (!quest) {
        throw new Error('Quest not found');
      }
      
      if (quest.status !== 'active') {
        throw new Error('Quest is not active');
      }
      
      // Update the specific objective or all matching objectives
      let objectiveCompleted = false;
      const updatedObjectives = [...quest.objectives];
      
      if (update.objectiveId) {
        // Update specific objective
        const objectiveIndex = updatedObjectives.findIndex(obj => obj.id === update.objectiveId);
        if (objectiveIndex >= 0) {
          const objective = updatedObjectives[objectiveIndex];
          objective.current = Math.min(objective.current + update.progressDelta, objective.target || objective.current + update.progressDelta);
          
          if (objective.target && objective.current >= objective.target && !objective.completed) {
            objective.completed = true;
            objective.completedAt = new Date();
            objectiveCompleted = true;
          }
          
          // Update in database
          await prisma.questObjective.update({
            where: { id: objective.id },
            data: {
              current: objective.current,
              completed: objective.completed,
              completedAt: objective.completedAt
            }
          });
        }
      } else {
        // Update all matching objectives based on the update source and metadata
        for (const objective of updatedObjectives) {
          if (this.shouldUpdateObjective(objective, update)) {
            objective.current = Math.min(objective.current + update.progressDelta, objective.target || objective.current + update.progressDelta);
            
            if (objective.target && objective.current >= objective.target && !objective.completed) {
              objective.completed = true;
              objective.completedAt = new Date();
              objectiveCompleted = true;
            }
            
            // Update in database
            await prisma.questObjective.update({
              where: { id: objective.id },
              data: {
                current: objective.current,
                completed: objective.completed,
                completedAt: objective.completedAt
              }
            });
          }
        }
      }
      
      // Calculate overall quest progress
      const completedObjectives = updatedObjectives.filter(obj => obj.completed).length;
      const totalObjectives = updatedObjectives.length;
      const progressPercentage = Math.round((completedObjectives / totalObjectives) * 100);
      
      // Check if quest is completed
      const questCompleted = completedObjectives === totalObjectives;
      
      // Update quest progress
      const updatedQuest = await prisma.quest.update({
        where: { id: update.questId },
        data: {
          progressPercentage,
          status: questCompleted ? 'completed' : 'active',
          completedAt: questCompleted ? new Date() : null,
          updatedAt: new Date()
        },
        include: { objectives: true }
      });
      
      return {
        quest: updatedQuest as Quest,
        objectiveCompleted,
        questCompleted
      };
      
    } catch (error) {
      console.error('Quest progress update failed:', error);
      throw error;
    }
  }
  
  private static shouldUpdateObjective(objective: QuestObjective, update: QuestProgressUpdate): boolean {
    if (objective.completed) return false;
    
    // Match objective types to update sources
    const typeMatches: Record<string, ObjectiveType[]> = {
      'device_action': ['action', 'device_usage'],
      'measurement': ['measurement', 'threshold', 'cost_saving', 'efficiency'],
      'automation': ['automation_rule'],
      'manual': ['action', 'measurement', 'threshold']
    };
    
    const matchingTypes = typeMatches[update.source] || [];
    return matchingTypes.includes(objective.type);
  }
}

export class QuestRewardSystem {
  
  static async distributeQuestRewards(questId: string): Promise<{
    rewards: QuestReward;
    levelUp?: { oldLevel: number; newLevel: number; newXp: number };
    achievementsUnlocked?: Array<{ id: string; name: string; description: string }>;
  }> {
    try {
      const quest = await prisma.quest.findUnique({
        where: { id: questId },
        include: { user: { include: { gameProfile: true } } }
      });
      
      if (!quest || quest.status !== 'completed') {
        throw new Error('Quest not found or not completed');
      }
      
      const user = quest.user;
      const gameProfile = user.gameProfile!;
      
      // Calculate rewards
      const rewards: QuestReward = {
        xp: quest.xpReward,
        points: quest.pointsReward,
        currency: quest.currencyReward
      };
      
      // Apply rewards to user profile
      const oldLevel = gameProfile.level;
      const newXp = gameProfile.xp + rewards.xp;
      const newLevel = this.calculateLevel(newXp);
      const newPoints = gameProfile.totalPoints + rewards.points;
      
      // Update user's game profile
      await prisma.gameProfile.update({
        where: { userId: user.id },
        data: {
          xp: newXp,
          level: newLevel,
          totalPoints: newPoints,
          updatedAt: new Date()
        }
      });
      
      // Check for level up
      let levelUp;
      if (newLevel > oldLevel) {
        levelUp = {
          oldLevel,
          newLevel,
          newXp
        };
      }
      
      // Check for achievement unlocks
      const achievementsUnlocked = await this.checkAchievementUnlocks(user.id, quest);
      
      return {
        rewards,
        levelUp,
        achievementsUnlocked
      };
      
    } catch (error) {
      console.error('Quest reward distribution failed:', error);
      throw error;
    }
  }
  
  private static calculateLevel(xp: number): number {
    // Standard RPG leveling formula: level = floor(sqrt(xp / 100)) + 1
    return Math.floor(Math.sqrt(xp / 100)) + 1;
  }
  
  private static async checkAchievementUnlocks(userId: string, quest: Quest): Promise<Array<{ id: string; name: string; description: string }>> {
    // This would check against achievement conditions
    // For now, return empty array - will be implemented with achievement system
    return [];
  }
}

export class QuestStatsCalculator {
  
  static async calculateQuestStats(userId: string): Promise<QuestStats> {
    try {
      const [totalQuests, activeQuests, completedQuests, failedQuests, questsByType, questsByDifficulty] = await Promise.all([
        prisma.quest.count({ where: { userId } }),
        prisma.quest.count({ where: { userId, status: 'active' } }),
        prisma.quest.count({ where: { userId, status: 'completed' } }),
        prisma.quest.count({ where: { userId, status: { in: ['failed', 'expired', 'abandoned'] } } }),
        this.getQuestsByType(userId),
        this.getQuestsByDifficulty(userId)
      ]);
      
      // Calculate XP and currency earned
      const completedQuestData = await prisma.quest.findMany({
        where: { userId, status: 'completed' },
        select: { xpReward: true, currencyReward: true, createdAt: true, completedAt: true }
      });
      
      const totalXpEarned = completedQuestData.reduce((sum, quest) => sum + quest.xpReward, 0);
      const totalCurrencyEarned = completedQuestData.reduce((sum, quest) => sum + quest.currencyReward, 0);
      
      // Calculate average completion time
      const completionTimes = completedQuestData
        .filter(quest => quest.completedAt)
        .map(quest => {
          const created = new Date(quest.createdAt).getTime();
          const completed = new Date(quest.completedAt!).getTime();
          return (completed - created) / (1000 * 60); // minutes
        });
      
      const averageCompletionTime = completionTimes.length > 0 
        ? completionTimes.reduce((sum, time) => sum + time, 0) / completionTimes.length 
        : 0;
      
      // Calculate streak (simplified - would need more complex logic for real streaks)
      const streakCount = await this.calculateCurrentStreak(userId);
      const longestStreak = await this.calculateLongestStreak(userId);
      
      return {
        totalQuests,
        activeQuests,
        completedQuests,
        failedQuests,
        totalXpEarned,
        totalCurrencyEarned,
        averageCompletionTime: Math.round(averageCompletionTime),
        questsByType,
        questsByDifficulty,
        streakCount,
        longestStreak
      };
      
    } catch (error) {
      console.error('Failed to calculate quest stats:', error);
      throw error;
    }
  }
  
  private static async getQuestsByType(userId: string): Promise<Record<QuestType, number>> {
    const quests = await prisma.quest.findMany({
      where: { userId },
      select: { type: true }
    });
    
    const typeCount: Record<QuestType, number> = {
      'energy_optimization': 0,
      'device_control': 0,
      'efficiency_improvement': 0,
      'cost_reduction': 0,
      'environmental_impact': 0,
      'automation_setup': 0,
      'learning': 0,
      'social': 0,
      'milestone': 0,
      'daily_challenge': 0,
      'weekly_challenge': 0,
      'special_event': 0
    };
    
    quests.forEach(quest => {
      typeCount[quest.type as QuestType]++;
    });
    
    return typeCount;
  }
  
  private static async getQuestsByDifficulty(userId: string): Promise<Record<QuestDifficulty, number>> {
    const quests = await prisma.quest.findMany({
      where: { userId },
      select: { difficulty: true }
    });
    
    const difficultyCount: Record<QuestDifficulty, number> = {
      'easy': 0,
      'medium': 0,
      'hard': 0,
      'legendary': 0
    };
    
    quests.forEach(quest => {
      difficultyCount[quest.difficulty as QuestDifficulty]++;
    });
    
    return difficultyCount;
  }
  
  private static async calculateCurrentStreak(userId: string): Promise<number> {
    // Simplified streak calculation - would need more complex date logic
    const recentCompletions = await prisma.quest.count({
      where: {
        userId,
        status: 'completed',
        completedAt: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
        }
      }
    });
    
    return recentCompletions;
  }
  
  private static async calculateLongestStreak(userId: string): Promise<number> {
    // Placeholder - would need complex streak calculation logic
    const totalCompleted = await prisma.quest.count({
      where: { userId, status: 'completed' }
    });
    
    return Math.min(totalCompleted, 30); // Cap at 30 for now
  }
}

// Predefined Quest Templates
export const QUEST_TEMPLATES: QuestTemplate[] = [
  {
    id: 'energy_saver_easy',
    title: 'Energy Saver',
    description: 'Turn off devices when not in use',
    type: 'energy_optimization',
    difficulty: 'easy',
    category: 'energy_saving',
    objectives: [
      {
        description: 'Turn off 3 devices',
        type: 'action',
        target: 3,
        parameters: { actionTypes: ['power_off'] }
      }
    ],
    rewards: { xp: 10, points: 20, currency: 2 },
    isActive: true,
    weight: 100,
    tags: ['beginner', 'devices', 'saving']
  },
  {
    id: 'smart_controller_medium',
    title: 'Smart Controller',
    description: 'Master your smart home devices',
    type: 'device_control',
    difficulty: 'medium',
    category: 'smart_home',
    objectives: [
      {
        description: 'Control 5 different devices',
        type: 'device_usage',
        target: 5
      },
      {
        description: 'Adjust device settings',
        type: 'action',
        target: 3,
        parameters: { actionTypes: ['set_brightness', 'set_temperature', 'set_mode'] }
      }
    ],
    rewards: { xp: 25, points: 75, currency: 8 },
    requirements: { minLevel: 3, devices: ['LIGHT', 'THERMOSTAT'] },
    isActive: true,
    weight: 80,
    tags: ['devices', 'control', 'smart_home']
  },
  // Add more templates...
];

export default {
  QuestValidator,
  QuestGenerator,
  QuestProgressTracker,
  QuestRewardSystem,
  QuestStatsCalculator
};