// Individual Quest API Routes
// GET /api/quests/[id] - Get quest details with objectives and progress
// PUT /api/quests/[id] - Update quest progress

import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth';
import { prisma } from '@/lib/database';
import { QuestProgressTracker } from '@/lib/quest-utils';
import { QuestResponse, UpdateQuestProgressRequest } from '@/types/quest';

// GET /api/quests/[id] - Get quest details
export const GET = withAuth(async (request: NextRequest, user, { params }) => {
  try {
    const questId = params.id as string;

    if (!questId) {
      return NextResponse.json(
        { error: 'Quest ID is required' },
        { status: 400 }
      );
    }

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

    // Get similar quests (same type/difficulty)
    const similarQuests = await prisma.quest.findMany({
      where: {
        userId: user.id,
        id: { not: questId },
        OR: [
          { type: quest.type },
          { difficulty: quest.difficulty }
        ]
      },
      take: 3,
      orderBy: { createdAt: 'desc' },
      include: { objectives: true }
    });

    // Available actions based on quest status
    const availableActions: string[] = [];
    if (quest.status === 'active') {
      availableActions.push('update_progress', 'abandon');
      if (quest.progressPercentage >= 100) {
        availableActions.push('complete');
      }
    }

    const response: QuestResponse = {
      quest: quest as any,
      availableActions,
      similarQuests: similarQuests as any
    };

    return NextResponse.json({
      success: true,
      data: response
    });

  } catch (error) {
    console.error('Get quest details error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch quest details' },
      { status: 500 }
    );
  }
});

// PUT /api/quests/[id] - Update quest progress
export const PUT = withAuth(async (request: NextRequest, user, { params }) => {
  try {
    const questId = params.id as string;

    if (!questId) {
      return NextResponse.json(
        { error: 'Quest ID is required' },
        { status: 400 }
      );
    }

    const body = await request.json();
    const updateRequest: UpdateQuestProgressRequest = body;

    // Validate the quest belongs to the user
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

    if (quest.status !== 'active') {
      return NextResponse.json(
        { error: 'Quest is not active and cannot be updated' },
        { status: 409 }
      );
    }

    // Update quest progress
    const progressUpdate = await QuestProgressTracker.updateQuestProgress({
      questId,
      objectiveId: updateRequest.objectiveId,
      progressDelta: updateRequest.progress,
      source: 'manual',
      metadata: {
        timestamp: new Date()
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Quest progress updated successfully',
      data: {
        quest: progressUpdate.quest,
        objectiveCompleted: progressUpdate.objectiveCompleted,
        questCompleted: progressUpdate.questCompleted
      }
    });

  } catch (error) {
    console.error('Update quest progress error:', error);
    return NextResponse.json(
      { error: 'Failed to update quest progress' },
      { status: 500 }
    );
  }
});