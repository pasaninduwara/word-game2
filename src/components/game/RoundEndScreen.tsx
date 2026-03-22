'use client';

import React from 'react';
import { useTelegram, useThemeColors } from '@/contexts/TelegramContext';
import { useGameStore } from '@/store/gameStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Trophy, ChevronRight, Medal, Crown, Sparkles, TrendingUp, TrendingDown, Minus } from 'lucide-react';

export function RoundEndScreen() {
  const { haptic } = useTelegram();
  const colors = useThemeColors();
  const { 
    game, 
    players, 
    currentPlayer,
    isAdmin,
    nextRound 
  } = useGameStore();

  if (!game) return null;

  const sortedPlayers = [...players].sort((a, b) => b.totalScore - a.totalScore);
  const roundWinner = sortedPlayers[0];
  const isLastRound = game.currentRound >= game.totalRounds;
  const myRank = sortedPlayers.findIndex(p => p.telegramId === currentPlayer?.telegramId) + 1;
  const previousRank = myRank; // In a real app, you'd track previous round rank

  const handleNextRound = () => {
    nextRound();
    haptic.notification('success');
  };

  const getRankChange = (currentRank: number) => {
    // Simple visualization - in real app you'd compare with previous round
    if (currentRank === 1) return 'top';
    if (currentRank <= 3) return 'up';
    return 'same';
  };

  return (
    <div 
      className="min-h-screen p-4 flex flex-col"
      style={{ backgroundColor: colors.backgroundColor, color: colors.textColor }}
    >
      {/* Header */}
      <div className="text-center mb-6">
        <Badge variant="outline" className="mb-2 text-sm px-3 py-1">
          Round {game.currentRound} Complete!
        </Badge>
        <h1 className="text-3xl font-bold">Round Results</h1>
        {currentPlayer && (
          <p className="mt-2" style={{ color: colors.hintColor }}>
            Your rank: <span className="font-bold text-lg">#{myRank}</span>
          </p>
        )}
      </div>

      {/* Round Winner */}
      {roundWinner && (
        <Card 
          className="mb-6 overflow-hidden"
          style={{ 
            background: 'linear-gradient(135deg, #fef3c7 0%, #fcd34d 100%)'
          }}
        >
          <CardContent className="p-5">
            <div className="flex items-center justify-center gap-4">
              <Trophy className="w-10 h-10 text-yellow-600" />
              <div className="flex items-center gap-3">
                <Avatar className="w-14 h-14 border-4 border-yellow-500">
                  {roundWinner.photoUrl ? (
                    <AvatarImage src={roundWinner.photoUrl} />
                  ) : null}
                  <AvatarFallback className="bg-yellow-500 text-white text-xl">
                    {roundWinner.firstName.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm text-yellow-700">Round Winner</p>
                  <p className="text-xl font-bold text-yellow-900">{roundWinner.firstName}</p>
                  <p className="text-yellow-700">{roundWinner.totalScore} points</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Scoreboard */}
      <Card 
        className="flex-1"
        style={{ backgroundColor: colors.secondaryBackgroundColor }}
      >
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Medal className="w-5 h-5" style={{ color: colors.buttonColor }} />
            Leaderboard
          </CardTitle>
          <p className="text-sm" style={{ color: colors.hintColor }}>
            Round {game.currentRound} of {game.totalRounds}
          </p>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y" style={{ borderColor: colors.hintColor + '20' }}>
            {sortedPlayers.map((player, index) => {
              const medals = ['🥇', '🥈', '🥉'];
              const isTopThree = index < 3;
              const isMe = player.telegramId === currentPlayer?.telegramId;
              
              return (
                <div 
                  key={player.id}
                  className="flex items-center justify-between p-4 transition-colors"
                  style={{
                    backgroundColor: isMe 
                      ? colors.buttonColor + '15' 
                      : undefined
                  }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 text-center">
                      {isTopThree ? (
                        <span className="text-2xl">{medals[index]}</span>
                      ) : (
                        <span className="font-bold" style={{ color: colors.hintColor }}>{index + 1}</span>
                      )}
                    </div>
                    <Avatar className="w-10 h-10">
                      {player.photoUrl ? (
                        <AvatarImage src={player.photoUrl} />
                      ) : null}
                      <AvatarFallback 
                        style={{ backgroundColor: colors.buttonColor, color: colors.buttonTextColor }}
                      >
                        {player.firstName.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{player.firstName}</span>
                        {player.telegramId === game.adminId && (
                          <Crown className="w-4 h-4 text-yellow-500" />
                        )}
                        {isMe && (
                          <Badge variant="secondary" className="text-xs">You</Badge>
                        )}
                      </div>
                      {player.username && (
                        <span className="text-xs" style={{ color: colors.hintColor }}>
                          @{player.username}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold" style={{ color: isMe ? colors.buttonColor : undefined }}>
                      {player.totalScore}
                    </div>
                    <div className="text-xs" style={{ color: colors.hintColor }}>
                      points
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Next Round Button (Admin Only) */}
      {isAdmin && (
        <Button
          className="w-full h-14 mt-4 text-lg font-medium"
          style={{ backgroundColor: colors.buttonColor, color: colors.buttonTextColor }}
          onClick={handleNextRound}
        >
          {isLastRound ? (
            <>
              <Sparkles className="w-5 h-5 mr-2" />
              See Final Results
            </>
          ) : (
            <>
              Start Round {game.currentRound + 1}
              <ChevronRight className="w-5 h-5 ml-2" />
            </>
          )}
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
