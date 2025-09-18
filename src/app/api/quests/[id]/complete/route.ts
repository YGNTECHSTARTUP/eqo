// Quest Completion API Route
// POST /api/quests/[id]/complete - Complete quest and distribute rewards

import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth';
import { prisma } from '@/lib/database';
import { QuestRewardSystem } from '@/lib/quest-utils';
import { QuestCompletionResponse } from '@/types/quest';

// POST /api/quests/[id]/complete - Complete quest
export const POST = withAuth(async (request: NextRequest, user, { params }) => {
  try {
    const questId = params.id as string;

    if (!questId) {
      return NextResponse.json(
        { error: 'Quest ID is required' },
        { status: 400 }
      );
    }

    // Validate the quest belongs to the user and is ready for completion
    const quest = await prisma.quest.findUnique({
      where: { id: questId },
      include: { objectives: true }
    });

    if (!quest || quest.userId !== user.id) {
      return NextResponse.json(
        { error: 'Quest not found' },
        { status: 404 }
      );
    }

    if (quest.status === 'completed') {
      return NextResponse.json(
        { error: 'Quest is already completed' },
        { status: 409 }
      );
    }

    if (quest.status !== 'active') {
      return NextResponse.json(
        { error: 'Quest is not active and cannot be completed' },
        { status: 409 }
      );
    }

    // Check if all objectives are completed
    const allObjectivesCompleted = quest.objectives.every(obj => obj.completed);
    if (!allObjectivesCompleted) {
      return NextResponse.json(
        { error: 'Quest cannot be completed - not all objectives are finished' },
        { status: 409 }
      );
    }

    // Mark quest as completed
    await prisma.quest.update({
      where: { id: questId },
      data: {
        status: 'completed',
        progressPercentage: 100,
        completedAt: new Date(),
        updatedAt: new Date()
      }
    });

    // Distribute rewards and handle level ups
    const rewardResult = await QuestRewardSystem.distributeQuestRewards(questId);

    // Check for new quests unlocked (simplified logic)
    const newQuestsUnlocked = await checkForUnlockedQuests(user.id, quest);

    const response: QuestCompletionResponse = {
      success: true,
      message: `Quest "${quest.title}" completed successfully!`,
      rewards: rewardResult.rewards,
      levelUp: rewardResult.levelUp,
      achievementsUnlocked: rewardResult.achievementsUnlocked,
      newQuestsUnlocked
    };

    return NextResponse.json({
      success: true,
      data: response
    });

  } catch (error) {
    console.error('Complete quest error:', error);
    return NextResponse.json(
      { error: 'Failed to complete quest' },
      { status: 500 }
    );
  }
});

// Helper function to check for unlocked quests
async function checkForUnlockedQuests(userId: string, completedQuest: any): Promise<any[]> {
  try {
    // Get user's current level and completed quests count
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { gameProfile: true }
    });

    if (!user?.gameProfile) return [];

    const completedQuestsCount = await prisma.quest.count({
      where: { userId, status: 'completed' }
    });

    // Simple quest unlock logic - in a full system this would be more sophisticated
    const newQuests = [];

    // Unlock harder difficulty if user completed enough quests
    if (completedQuest.difficulty === 'easy' && completedQuestsCount >= 3) {
      // Could unlock medium difficulty quests
    }

    if (completedQuest.difficulty === 'medium' && completedQuestsCount >= 10) {
      // Could unlock hard difficulty quests
    }

    // Level-based unlocks
    if (user.gameProfile.level >= 5 && completedQuest.type === 'device_control') {
      // Could unlock automation quests
    }

    // For now, return empty array - full implementation would generate specific quests
    return newQuests;

  } catch (error) {
    console.error('Failed to check unlocked quests:', error);
    return [];
  }
}