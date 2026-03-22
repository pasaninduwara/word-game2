import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const gameCode = searchParams.get('gameCode');
    const categoryIndex = searchParams.get('categoryIndex');

    if (!gameCode || categoryIndex === null) {
      return NextResponse.json({ error: 'Missing parameters' }, { status: 400 });
    }

    // Get current round
    const game = await db.game.findUnique({
      where: { code: gameCode },
      include: {
        rounds: {
          orderBy: { roundNumber: 'desc' },
          take: 1,
        },
      },
    });

    if (!game || game.rounds.length === 0) {
      return NextResponse.json({ answers: [] });
    }

    const currentRound = game.rounds[0];

    // Get answers for this category
    const answers = await db.answer.findMany({
      where: {
        roundId: currentRound.id,
        category: categoryIndex,
      },
      include: {
        player: {
          select: {
            firstName: true,
            lastName: true,
            photoUrl: true,
            telegramId: true,
          },
        },
      },
    });

    // Check for duplicates
    const wordCounts: Record<string, number> = {};
    answers.forEach(a => {
      const lowerWord = a.word.toLowerCase().trim();
      wordCounts[lowerWord] = (wordCounts[lowerWord] || 0) + 1;
    });

    const answersWithDuplicates = answers.map(a => ({
      id: a.id,
      playerId: a.playerId,
      word: a.word,
      player: a.player,
      isDuplicate: wordCounts[a.word.toLowerCase().trim()] > 1,
    }));

    return NextResponse.json({ answers: answersWithDuplicates });
  } catch (error) {
    console.error('Error fetching answers:', error);
    return NextResponse.json({ error: 'Failed to fetch answers' }, { status: 500 });
  }
}
