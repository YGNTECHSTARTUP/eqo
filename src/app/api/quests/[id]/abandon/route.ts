// Quest Abandon API Route
// POST /api/quests/[id]/abandon - Abandon an active quest

import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth';
import { prisma } from '@/lib/database';

// POST /api/quests/[id]/abandon - Abandon quest
export const POST = withAuth(async (request: NextRequest, user, { params }) => {
  try {
    const questId = params.id as string;

    if (!questId) {
      return NextResponse.json(
        { error: 'Quest ID is required' },
        { status: 400 }
      );
    }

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
        { error: 'Only active quests can be abandoned' },
        { status: 409 }
      );
    }

    // Mark quest as abandoned
    const abandonedQuest = await prisma.quest.update({
      where: { id: questId },
      data: {
        status: 'abandoned',
        updatedAt: new Date()
      },
      include: { objectives: true }
    });

    return NextResponse.json({
      success: true,
      message: `Quest "${quest.title}" has been abandoned`,
      data: {
        quest: abandonedQuest
      }
    });

  } catch (error) {
    console.error('Abandon quest error:', error);
    return NextResponse.json(
      { error: 'Failed to abandon quest' },
      { status: 500 }
    );
  }
});