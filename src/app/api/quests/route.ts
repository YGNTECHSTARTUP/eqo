// Quest API - List and Create (Generate) Quests
// GET /api/quests - List user's quests with filtering and stats
// POST /api/quests - Generate a new quest for the user (AI/template based)

import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/auth';
import { prisma } from '@/lib/database';
import { QuestStatsCalculator, QuestGenerator } from '@/lib/quest-utils';
import { QuestListResponse } from '@/types/quest';

// GET /api/quests
export const GET = withAuth(async (request: NextRequest, user) => {
  try {
    const { searchParams } = new URL(request.url);

    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);
    const status = searchParams.get('status');
    const type = searchParams.get('type');
    const difficulty = searchParams.get('difficulty');
    const includeStats = searchParams.get('includeStats') === 'true';

  const where: Record<string, unknown> = { userId: user.id };
    if (status) where.status = status;
    if (type) where.type = type;
    if (difficulty) where.difficulty = difficulty;

    const [quests, total, stats] = await Promise.all([
      prisma.quest.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: { objectives: true }
      }),
      prisma.quest.count({ where }),
      includeStats ? QuestStatsCalculator.calculateQuestStats(user.id) : Promise.resolve(null)
    ]);

    const response: QuestListResponse = {
      quests,
      total,
      page,
      limit,
      stats: stats || {
        totalQuests: total,
        activeQuests: quests.filter(q => q.status === 'active').length,
        completedQuests: quests.filter(q => q.status === 'completed').length,
        failedQuests: quests.filter(q => ['failed', 'expired', 'abandoned'].includes(q.status)).length,
        totalXpEarned: 0,
        totalCurrencyEarned: 0,
        averageCompletionTime: 0,
        questsByType: {},
        questsByDifficulty: {},
        streakCount: 0,
        longestStreak: 0
      }
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('List quests error:', error);
    return NextResponse.json({ error: 'Failed to fetch quests' }, { status: 500 });
  }
});

// POST /api/quests - generate new quest
export const POST = withAuth(async (request: NextRequest, user) => {
  try {
    const body = await request.json();

    // Generate quest object (not yet persisted)
    const quest = await QuestGenerator.generateQuest({
      userId: user.id,
      type: body.type || undefined,
      difficulty: body.difficulty || undefined,
      category: body.category || undefined,
      customPrompt: body.customPrompt || undefined,
      templateId: body.templateId || undefined,
      weatherData: body.useWeatherData ? body.weatherData || undefined : undefined,
      userContext: body.userContext || undefined
    });

    // Persist quest and objectives
    const created = await prisma.quest.create({
      data: {
        id: quest.id,
        userId: quest.userId,
        title: quest.title,
        description: quest.description,
        type: quest.type,
        difficulty: quest.difficulty,
        category: quest.category || null,
        status: quest.status,
        progressPercentage: quest.progressPercentage,
        xpReward: quest.xpReward,
        pointsReward: quest.pointsReward,
        currencyReward: quest.currencyReward,
        expiresAt: quest.expiresAt || null,
        completedAt: null,
        createdAt: quest.createdAt,
        updatedAt: quest.updatedAt,
        objectives: {
          create: quest.objectives.map(o => ({
            id: o.id,
            description: o.description,
            type: o.type,
            target: o.target || null,
            current: o.current,
            unit: o.unit || null,
            completed: o.completed,
            createdAt: o.createdAt,
            parameters: o.parameters || {}
          }))
        }
      },
      include: { objectives: true }
    });

    return NextResponse.json({ quest: created }, { status: 201 });
  } catch (error) {
    console.error('Create quest error:', error);
    return NextResponse.json({ error: 'Failed to create quest' }, { status: 500 });
  }
});
