// Quest Seeding Data for EcoQuest RPG
// Sample quest data and templates for development, testing, and demonstration

import { prisma } from '@/lib/database';
import { QuestGenerator } from '@/lib/quest-utils';
import { 
  Quest, 
  QuestTemplate, 
  QuestType, 
  QuestDifficulty, 
  QuestCategory,
  UserQuestContext 
} from '@/types/quest';
import { v4 as uuidv4 } from 'uuid';

export interface SeedQuestData {
  title: string;
  description: string;
  type: QuestType;
  difficulty: QuestDifficulty;
  category: QuestCategory;
  objectives: Array<{
    description: string;
    type: string;
    target?: number;
    unit?: string;
    parameters?: Record<string, any>;
  }>;
  xpReward: number;
  pointsReward: number;
  currencyReward: number;
  expiresInHours?: number;
}

// Sample quest templates for different levels and scenarios
export const SAMPLE_QUEST_TEMPLATES: SeedQuestData[] = [
  // Easy Beginner Quests
  {
    title: "First Steps",
    description: "Welcome to EcoQuest! Start your energy-saving journey by controlling your first smart device.",
    type: "device_control",
    difficulty: "easy",
    category: "smart_home",
    objectives: [
      {
        description: "Turn on or off any smart device",
        type: "action",
        target: 1,
        parameters: { actionTypes: ["power_on", "power_off", "toggle_power"] }
      }
    ],
    xpReward: 10,
    pointsReward: 25,
    currencyReward: 2,
    expiresInHours: 24
  },
  {
    title: "Energy Awareness",
    description: "Learn to monitor your energy consumption and make your first savings.",
    type: "energy_optimization",
    difficulty: "easy",
    category: "energy_saving",
    objectives: [
      {
        description: "Save 1 kWh of energy",
        type: "measurement",
        target: 1,
        unit: "kWh"
      }
    ],
    xpReward: 15,
    pointsReward: 30,
    currencyReward: 3,
    expiresInHours: 48
  },
  {
    title: "Light Manager",
    description: "Master your lighting system by adjusting brightness and saving energy.",
    type: "device_control",
    difficulty: "easy",
    category: "smart_home",
    objectives: [
      {
        description: "Adjust light brightness 3 times",
        type: "action",
        target: 3,
        parameters: { actionTypes: ["set_brightness"] }
      }
    ],
    xpReward: 12,
    pointsReward: 35,
    currencyReward: 3,
    expiresInHours: 24
  },

  // Medium Intermediate Quests
  {
    title: "Smart Controller",
    description: "Show your mastery over different types of smart devices.",
    type: "device_control",
    difficulty: "medium",
    category: "smart_home",
    objectives: [
      {
        description: "Control 5 different devices",
        type: "device_usage",
        target: 5
      },
      {
        description: "Perform advanced device settings",
        type: "action",
        target: 3,
        parameters: { actionTypes: ["set_temperature", "set_mode", "set_fan_speed"] }
      }
    ],
    xpReward: 30,
    pointsReward: 80,
    currencyReward: 8,
    expiresInHours: 48
  },
  {
    title: "Cost Saver",
    description: "Reduce your energy costs through smart device management.",
    type: "cost_reduction",
    difficulty: "medium",
    category: "energy_saving",
    objectives: [
      {
        description: "Save $5.00 in energy costs",
        type: "cost_saving",
        target: 5,
        unit: "USD"
      }
    ],
    xpReward: 25,
    pointsReward: 70,
    currencyReward: 7,
    expiresInHours: 72
  },
  {
    title: "Efficiency Expert",
    description: "Optimize your devices for maximum energy efficiency.",
    type: "efficiency_improvement",
    difficulty: "medium",
    category: "energy_saving",
    objectives: [
      {
        description: "Achieve 85% average device efficiency",
        type: "efficiency",
        target: 85,
        unit: "%"
      },
      {
        description: "Control devices efficiently",
        type: "action",
        target: 10,
        parameters: { actionTypes: ["set_mode", "set_temperature", "set_brightness"] }
      }
    ],
    xpReward: 35,
    pointsReward: 90,
    currencyReward: 10,
    expiresInHours: 96
  },

  // Hard Advanced Quests
  {
    title: "Energy Optimization Master",
    description: "Achieve significant energy savings through advanced optimization techniques.",
    type: "energy_optimization",
    difficulty: "hard",
    category: "energy_saving",
    objectives: [
      {
        description: "Save 25 kWh of energy",
        type: "measurement",
        target: 25,
        unit: "kWh"
      },
      {
        description: "Maintain 90%+ efficiency",
        type: "efficiency",
        target: 90,
        unit: "%"
      },
      {
        description: "Perform 50 energy-saving actions",
        type: "action",
        target: 50,
        parameters: { actionTypes: ["power_off", "set_mode"] }
      }
    ],
    xpReward: 75,
    pointsReward: 200,
    currencyReward: 20,
    expiresInHours: 168 // 1 week
  },
  {
    title: "Planet Protector",
    description: "Make a significant environmental impact by reducing your carbon footprint.",
    type: "environmental_impact",
    difficulty: "hard",
    category: "environmental",
    objectives: [
      {
        description: "Reduce CO2 emissions by 10 kg",
        type: "measurement",
        target: 10,
        unit: "kg"
      },
      {
        description: "Save $15 in energy costs",
        type: "cost_saving",
        target: 15,
        unit: "USD"
      }
    ],
    xpReward: 80,
    pointsReward: 220,
    currencyReward: 22,
    expiresInHours: 168
  },

  // Legendary Epic Quests
  {
    title: "EcoQuest Champion",
    description: "Prove your mastery as the ultimate eco-warrior by achieving legendary status.",
    type: "milestone",
    difficulty: "legendary",
    category: "personal_goals",
    objectives: [
      {
        description: "Save 100 kWh of energy",
        type: "measurement",
        target: 100,
        unit: "kWh"
      },
      {
        description: "Control devices 200 times",
        type: "device_usage",
        target: 200
      },
      {
        description: "Save $50 in energy costs",
        type: "cost_saving",
        target: 50,
        unit: "USD"
      },
      {
        description: "Achieve 95% efficiency rating",
        type: "efficiency",
        target: 95,
        unit: "%"
      }
    ],
    xpReward: 200,
    pointsReward: 500,
    currencyReward: 50,
    expiresInHours: 720 // 30 days
  },

  // Daily Challenge Quests
  {
    title: "Daily Energy Saver",
    description: "Complete your daily energy-saving challenge.",
    type: "daily_challenge",
    difficulty: "easy",
    category: "energy_saving",
    objectives: [
      {
        description: "Turn off 5 devices today",
        type: "action",
        target: 5,
        parameters: { actionTypes: ["power_off"] }
      }
    ],
    xpReward: 8,
    pointsReward: 20,
    currencyReward: 2,
    expiresInHours: 24
  },
  {
    title: "Daily Smart Home Hero",
    description: "Show your smart home expertise with today's challenge.",
    type: "daily_challenge",
    difficulty: "medium",
    category: "smart_home",
    objectives: [
      {
        description: "Control 3 different device types",
        type: "device_usage",
        target: 3
      },
      {
        description: "Save 2 kWh today",
        type: "measurement",
        target: 2,
        unit: "kWh"
      }
    ],
    xpReward: 20,
    pointsReward: 50,
    currencyReward: 5,
    expiresInHours: 24
  },

  // Weekly Challenge Quests
  {
    title: "Weekly Efficiency Challenge",
    description: "Maintain high efficiency throughout the week.",
    type: "weekly_challenge",
    difficulty: "medium",
    category: "energy_saving",
    objectives: [
      {
        description: "Maintain 80%+ efficiency for 7 days",
        type: "efficiency",
        target: 80,
        unit: "%"
      },
      {
        description: "Save 15 kWh this week",
        type: "measurement",
        target: 15,
        unit: "kWh"
      }
    ],
    xpReward: 50,
    pointsReward: 125,
    currencyReward: 15,
    expiresInHours: 168
  },

  // Learning Quests
  {
    title: "Energy Education",
    description: "Learn about energy efficiency and smart home technologies.",
    type: "learning",
    difficulty: "easy",
    category: "learning",
    objectives: [
      {
        description: "Complete energy basics module",
        type: "learning_module",
        target: 1
      }
    ],
    xpReward: 15,
    pointsReward: 40,
    currencyReward: 4,
    expiresInHours: 72
  }
];

// Quest seeder class
export class QuestSeeder {
  
  // Seed quests for a specific user
  static async seedQuestsForUser(userId: string, questCount?: number): Promise<Quest[]> {
    try {
      console.log(`Starting quest seeding for user ${userId}...`);
      
      // Check if user already has quests
      const existingQuestCount = await prisma.quest.count({
        where: { userId }
      });
      
      if (existingQuestCount > 0) {
        console.log(`User ${userId} already has ${existingQuestCount} quests. Skipping seeding.`);
        return [];
      }
      
      // Get user context for personalized quest generation
      const userContext = await this.getUserContext(userId);
      
      // Determine how many quests to create
      const questsToCreate = questCount || Math.min(SAMPLE_QUEST_TEMPLATES.length, 8);
      
      // Select appropriate quest templates based on user level
      const suitableTemplates = this.selectSuitableTemplates(userContext, questsToCreate);
      
      const createdQuests: Quest[] = [];
      
      for (const template of suitableTemplates) {
        try {
          const quest = await this.createQuestFromTemplate(userId, template);
          createdQuests.push(quest);
        } catch (error) {
          console.error(`Failed to create quest ${template.title}:`, error);
        }
      }
      
      console.log(`Successfully seeded ${createdQuests.length} quests for user ${userId}`);
      return createdQuests;
      
    } catch (error) {
      console.error('Quest seeding failed:', error);
      throw error;
    }
  }
  
  private static async getUserContext(userId: string): Promise<UserQuestContext> {
    try {
      const [user, devices] = await Promise.all([
        prisma.user.findUnique({
          where: { id: userId },
          include: { gameProfile: true }
        }),
        prisma.smartDevice.findMany({
          where: { userId },
          select: { type: true }
        })
      ]);
      
      if (!user) throw new Error('User not found');
      
      const deviceTypes = [...new Set(devices.map(d => d.type))];
      
      return {
        level: user.gameProfile?.level || 1,
        xp: user.gameProfile?.xp || 0,
        totalDevices: devices.length,
        deviceTypes,
        averageDailyConsumption: 0, // Will be calculated from actual data
        recentCompletions: 0,
        interests: ['energy_saving'],
        playStyle: 'casual'
      };
    } catch (error) {
      console.error('Failed to get user context for seeding:', error);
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
  
  private static selectSuitableTemplates(context: UserQuestContext, count: number): SeedQuestData[] {
    const level = context.level;
    const hasDevices = context.totalDevices > 0;
    
    // Filter templates based on user level and device availability
    let suitableTemplates = SAMPLE_QUEST_TEMPLATES.filter(template => {
      // Level-based filtering
      if (template.difficulty === 'medium' && level < 3) return false;
      if (template.difficulty === 'hard' && level < 8) return false;
      if (template.difficulty === 'legendary' && level < 15) return false;
      
      // Device-based filtering
      if (template.type === 'device_control' && !hasDevices) return false;
      
      return true;
    });
    
    // Ensure we have some easy quests for beginners
    if (level < 5) {
      const easyQuests = suitableTemplates.filter(t => t.difficulty === 'easy');
      const otherQuests = suitableTemplates.filter(t => t.difficulty !== 'easy');
      
      // Prioritize easy quests for beginners
      suitableTemplates = [
        ...easyQuests.slice(0, Math.ceil(count * 0.7)),
        ...otherQuests.slice(0, Math.floor(count * 0.3))
      ];
    }
    
    // Add variety
    const questsByType = new Map<QuestType, SeedQuestData[]>();
    suitableTemplates.forEach(quest => {
      if (!questsByType.has(quest.type)) {
        questsByType.set(quest.type, []);
      }
      questsByType.get(quest.type)!.push(quest);
    });
    
    // Select diverse quest types
    const selectedQuests: SeedQuestData[] = [];
    const types = Array.from(questsByType.keys());
    
    for (let i = 0; i < count && selectedQuests.length < count; i++) {
      const typeIndex = i % types.length;
      const questType = types[typeIndex];
      const questsOfType = questsByType.get(questType) || [];
      
      if (questsOfType.length > 0) {
        const randomIndex = Math.floor(Math.random() * questsOfType.length);
        const selectedQuest = questsOfType.splice(randomIndex, 1)[0];
        selectedQuests.push(selectedQuest);
      }
    }
    
    // Fill remaining slots if needed
    const remainingTemplates = Array.from(questsByType.values()).flat();
    while (selectedQuests.length < count && remainingTemplates.length > 0) {
      const randomIndex = Math.floor(Math.random() * remainingTemplates.length);
      const selectedQuest = remainingTemplates.splice(randomIndex, 1)[0];
      selectedQuests.push(selectedQuest);
    }
    
    return selectedQuests.slice(0, count);
  }
  
  private static async createQuestFromTemplate(userId: string, template: SeedQuestData): Promise<Quest> {
    const questId = uuidv4();
    const expiresAt = template.expiresInHours 
      ? new Date(Date.now() + template.expiresInHours * 60 * 60 * 1000)
      : null;
    
    // Create quest with objectives
    const createdQuest = await prisma.quest.create({
      data: {
        id: questId,
        userId,
        title: template.title,
        description: template.description,
        type: template.type,
        difficulty: template.difficulty,
        category: template.category,
        status: 'active',
        progressPercentage: 0,
        xpReward: template.xpReward,
        pointsReward: template.pointsReward,
        currencyReward: template.currencyReward,
        expiresAt,
        createdAt: new Date(),
        updatedAt: new Date(),
        objectives: {
          create: template.objectives.map(obj => ({
            id: uuidv4(),
            description: obj.description,
            type: obj.type,
            target: obj.target || null,
            current: 0,
            unit: obj.unit || null,
            completed: false,
            createdAt: new Date(),
            parameters: obj.parameters || {}
          }))
        }
      },
      include: { objectives: true }
    });
    
    return createdQuest as Quest;
  }
  
  // Generate daily quests for a user
  static async generateDailyQuests(userId: string): Promise<Quest[]> {
    try {
      // Remove existing daily quests
      await prisma.quest.deleteMany({
        where: {
          userId,
          type: 'daily_challenge',
          status: 'active'
        }
      });
      
      const userContext = await this.getUserContext(userId);
      const dailyTemplates = SAMPLE_QUEST_TEMPLATES.filter(t => t.type === 'daily_challenge');
      
      // Select 1-2 daily quests based on user level
      const questCount = userContext.level >= 5 ? 2 : 1;
      const selectedTemplates = dailyTemplates
        .filter(t => {
          if (t.difficulty === 'medium' && userContext.level < 3) return false;
          if (t.type === 'device_control' && userContext.totalDevices === 0) return false;
          return true;
        })
        .slice(0, questCount);
      
      const dailyQuests: Quest[] = [];
      for (const template of selectedTemplates) {
        const quest = await this.createQuestFromTemplate(userId, template);
        dailyQuests.push(quest);
      }
      
      console.log(`Generated ${dailyQuests.length} daily quests for user ${userId}`);
      return dailyQuests;
      
    } catch (error) {
      console.error('Failed to generate daily quests:', error);
      throw error;
    }
  }
  
  // Clear all quests for a user (useful for testing)
  static async clearUserQuests(userId: string): Promise<void> {
    try {
      console.log(`Clearing all quests for user ${userId}...`);
      
      const deletedCount = await prisma.quest.deleteMany({
        where: { userId }
      });
      
      console.log(`Cleared ${deletedCount.count} quests for user ${userId}`);
      
    } catch (error) {
      console.error('Failed to clear user quests:', error);
      throw error;
    }
  }
  
  // Get quest statistics for seeded data
  static async getSeededQuestStats(userId: string): Promise<{
    totalQuests: number;
    activeQuests: number;
    completedQuests: number;
    questsByType: Record<string, number>;
    questsByDifficulty: Record<string, number>;
  }> {
    try {
      const quests = await prisma.quest.findMany({
        where: { userId },
        select: { type: true, difficulty: true, status: true }
      });
      
      const stats = {
        totalQuests: quests.length,
        activeQuests: quests.filter(q => q.status === 'active').length,
        completedQuests: quests.filter(q => q.status === 'completed').length,
        questsByType: {} as Record<string, number>,
        questsByDifficulty: {} as Record<string, number>
      };
      
      quests.forEach(quest => {
        stats.questsByType[quest.type] = (stats.questsByType[quest.type] || 0) + 1;
        stats.questsByDifficulty[quest.difficulty] = (stats.questsByDifficulty[quest.difficulty] || 0) + 1;
      });
      
      return stats;
      
    } catch (error) {
      console.error('Failed to get seeded quest stats:', error);
      throw error;
    }
  }
}

export default QuestSeeder;