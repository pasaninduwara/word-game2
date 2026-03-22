'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useTelegram, useThemeColors } from '@/contexts/TelegramContext';
import { useGameStore } from '@/store/gameStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { CATEGORIES } from '@/types/game';
import { Check, X, ChevronRight, AlertCircle, Loader2 } from 'lucide-react';

export function VotingScreen() {
  const { haptic, showConfirm } = useTelegram();
  const colors = useThemeColors();
  const { 
    game, 
    currentCategory, 
    currentPlayer,
    isAdmin,
    vote, 
    nextCategory,
    calculateScores,
    votingAnswers,
    requestVotingAnswers
  } = useGameStore();

  const [localVotes, setLocalVotes] = useState<Record<string, boolean>>({});

  // Fetch answers when category changes - using callback
  const fetchAnswers = useCallback(() => {
    if (game) {
      requestVotingAnswers(currentCategory);
    }
  }, [game, currentCategory, requestVotingAnswers]);

  useEffect(() => {
    fetchAnswers();
  }, [fetchAnswers]);

  const handleVote = async (answerId: string, isValid: boolean) => {
    vote(answerId, isValid);
    setLocalVotes(prev => ({
      ...prev,
      [answerId]: isValid
    }));
    haptic.impact('light');
  };

  const handleNextCategory = async () => {
    if (!isAdmin) return;
    
    if (currentCategory === 5) {
      // Last category - calculate scores
      calculateScores();
      haptic.notification('success');
    } else {
      const confirmed = await showConfirm('Move to next category?');
      if (confirmed) {
        nextCategory();
      }
    }
  };

  // Detect duplicates
  const duplicateWords = useMemo(() => {
    const duplicates = new Set<string>();
    const wordCounts: Record<string, number> = {};
    votingAnswers.forEach(a => {
      const lowerWord = a.word.toLowerCase().trim();
      wordCounts[lowerWord] = (wordCounts[lowerWord] || 0) + 1;
    });
    Object.entries(wordCounts).forEach(([word, count]) => {
      if (count > 1) duplicates.add(word);
    });
    return duplicates;
  }, [votingAnswers]);

  // Determine loading state based on answers
  const loading = votingAnswers.length === 0;

  if (!game) return null;

  const isLastCategory = currentCategory === 5;

  return (
    <div 
      className="min-h-screen p-4 flex flex-col"
      style={{ backgroundColor: colors.backgroundColor, color: colors.textColor }}
    >
      {/* Header */}
      <div className="text-center mb-6">
        <Badge variant="outline" className="mb-2">
          Voting Phase - Round {game.currentRound}
        </Badge>
        <h1 className="text-2xl font-bold">{CATEGORIES[currentCategory]}</h1>
        <p className="mt-1" style={{ color: colors.hintColor }}>
          Vote on each answer: Valid (✓) or Invalid (✗)
        </p>
        {game.currentLetter && (
          <div className="mt-2">
            <span style={{ color: colors.hintColor }}>Letter: </span>
            <span 
              className="text-2xl font-bold"
              style={{ color: colors.accentColor }}
            >
              {game.currentLetter}
            </span>
          </div>
        )}
      </div>

      {/* Category Progress */}
      <div className="flex justify-center gap-2 mb-4">
        {CATEGORIES.map((cat, index) => (
          <div
            key={cat}
            className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-all ${
              index === currentCategory 
                ? 'ring-2 ring-offset-2' 
                : ''
            }`}
            style={{
              backgroundColor: index < currentCategory 
                ? '#22c55e' 
                : index === currentCategory 
                  ? colors.buttonColor 
                  : colors.secondaryBackgroundColor,
              color: index <= currentCategory 
                ? 'white' 
                : colors.textColor,
              ringColor: colors.buttonColor,
            }}
          >
            {index < currentCategory ? <Check className="w-4 h-4" /> : index + 1}
          </div>
        ))}
      </div>

      {/* Duplicate Warning */}
      {duplicateWords.size > 0 && (
        <Card 
          className="mb-4"
          style={{ backgroundColor: '#f59e0b20' }}
        >
          <CardContent className="p-3 flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-yellow-500 flex-shrink-0" />
            <span className="text-yellow-700 text-sm">
              Duplicate words (highlighted in yellow) will score 5 points instead of 10
            </span>
          </CardContent>
        </Card>
      )}

      {/* Answers List */}
      <div className="flex-1 space-y-3 overflow-y-auto">
        {loading ? (
          <div className="text-center py-8 flex flex-col items-center gap-3" style={{ color: colors.hintColor }}>
            <Loader2 className="w-8 h-8 animate-spin" />
            Loading answers...
          </div>
        ) : votingAnswers.length === 0 ? (
          <div className="text-center py-8" style={{ color: colors.hintColor }}>
            No answers submitted for this category
          </div>
        ) : (
          votingAnswers.map((answer) => {
            const isDuplicate = duplicateWords.has(answer.word.toLowerCase().trim());
            const myVote = localVotes[answer.id] ?? answer.myVote;
            const isMyAnswer = answer.playerId === currentPlayer?.id;

            return (
              <Card 
                key={answer.id}
                className={isDuplicate ? 'border-2' : ''}
                style={{ 
                  backgroundColor: colors.secondaryBackgroundColor,
                  borderColor: isDuplicate ? '#f59e0b' : undefined
                }}
              >
                <CardContent className="p-3">
                  <div className="flex items-center justify-between gap-2">
                    {/* Player Info */}
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <Avatar className="w-10 h-10 flex-shrink-0">
                        {answer.player?.photoUrl ? (
                          <AvatarImage src={answer.player.photoUrl} />
                        ) : null}
                        <AvatarFallback 
                          style={{ backgroundColor: colors.buttonColor, color: colors.buttonTextColor }}
                        >
                          {answer.player?.firstName?.charAt(0) || '?'}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-sm">{answer.player?.firstName}</span>
                          {isMyAnswer && (
                            <Badge variant="secondary" className="text-xs">You</Badge>
                          )}
                        </div>
                        <div 
                          className="text-lg font-bold truncate mt-1"
                          style={{ color: isDuplicate ? '#f59e0b' : colors.textColor }}
                        >
                          {answer.word || <span style={{ color: colors.hintColor }}>(empty)</span>}
                          {isDuplicate && (
                            <Badge variant="outline" className="ml-2 text-xs text-yellow-600 border-yellow-400">
                              Duplicate
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Vote Buttons */}
                    {!isMyAnswer && answer.word ? (
                      <div className="flex gap-2 flex-shrink-0">
                        <Button
                          variant={myVote === true ? 'default' : 'outline'}
                          size="icon"
                          className={`w-11 h-11 ${myVote === true ? 'bg-green-500 hover:bg-green-600' : ''}`}
                          onClick={() => handleVote(answer.id, true)}
                        >
                          <Check className="w-5 h-5" />
                        </Button>
                        <Button
                          variant={myVote === false ? 'default' : 'outline'}
                          size="icon"
                          className={`w-11 h-11 ${myVote === false ? 'bg-red-500 hover:bg-red-600' : ''}`}
                          onClick={() => handleVote(answer.id, false)}
                        >
                          <X className="w-5 h-5" />
                        </Button>
                      </div>
                    ) : isMyAnswer ? (
                      <Badge variant="secondary" className="flex-shrink-0">
                        Your answer
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="flex-shrink-0 text-red-500 border-red-400">
                        No answer
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Next Category Button (Admin Only) */}
      {isAdmin && (
        <Button
          className="w-full h-14 mt-4 text-lg"
          style={{ backgroundColor: colors.buttonColor, color: colors.buttonTextColor }}
          onClick={handleNextCategory}
        >
          {isLastCategory ? 'Calculate Final Scores' : 'Next Category'}
          <ChevronRight className="w-5 h-5 ml-2" />
        </Button>
      )}

      {!isAdmin && (
        <div 
          className="text-center mt-4 p-3 rounded-lg"
          style={{ backgroundColor: colors.secondaryBackgroundColor, color: colors.hintColor }}
        >
          Waiting for admin to proceed...
        </div>
      )}
    </div>
  );
}
