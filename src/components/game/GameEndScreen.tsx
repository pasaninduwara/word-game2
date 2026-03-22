'use client';

import React, { useEffect, useState } from 'react';
import { useTelegram, useThemeColors } from '@/contexts/TelegramContext';
import { useGameStore } from '@/store/gameStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Crown, Trophy, RotateCcw, LogOut, Sparkles, PartyPopper } from 'lucide-react';

export function GameEndScreen() {
  const { haptic, close } = useTelegram();
  const colors = useThemeColors();
  const { 
    game, 
    players, 
    currentPlayer,
    isAdmin,
    playAgain,
    leaveGame 
  } = useGameStore();

  const [animate, setAnimate] = useState(false);
  const [confetti, setConfetti] = useState<Array<{ id: number; left: number; delay: number; color: string }>>([]);
  const [showPodium, setShowPodium] = useState(false);

  useEffect(() => {
    // Trigger animations
    setAnimate(true);
    haptic.notification('success');

    // Generate confetti
    const confettiColors = ['#fbbf24', '#ef4444', '#22c55e', '#3b82f6', '#a855f7', '#ec4899'];
    const confettiArray = Array.from({ length: 60 }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 2,
      color: confettiColors[Math.floor(Math.random() * confettiColors.length)]
    }));
    setConfetti(confettiArray);

    // Show podium after delay
    setTimeout(() => setShowPodium(true), 300);
  }, [haptic]);

  if (!game) return null;

  const sortedPlayers = [...players].sort((a, b) => b.totalScore - a.totalScore);
  const winner = sortedPlayers[0];
  const second = sortedPlayers[1];
  const third = sortedPlayers[2];
  const myRank = sortedPlayers.findIndex(p => p.telegramId === currentPlayer?.telegramId) + 1;
  const isWinner = winner?.telegramId === currentPlayer?.telegramId;

  const handlePlayAgain = () => {
    playAgain();
    haptic.notification('success');
  };

  const handleExit = () => {
    leaveGame();
  };

  return (
    <div 
      className="min-h-screen p-4 flex flex-col relative overflow-hidden"
      style={{ backgroundColor: colors.backgroundColor, color: colors.textColor }}
    >
      {/* Confetti Animation */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {confetti.map((c) => (
          <div
            key={c.id}
            className="absolute w-3 h-3"
            style={{
              left: `${c.left}%`,
              top: '-20px',
              backgroundColor: c.color,
              borderRadius: Math.random() > 0.5 ? '50%' : '0',
              animation: `fall 3s ease-in-out ${c.delay}s infinite`,
            }}
          />
        ))}
      </div>

      <style jsx>{`
        @keyframes fall {
          0% {
            transform: translateY(0) rotate(0deg);
            opacity: 1;
          }
          100% {
            transform: translateY(100vh) rotate(720deg);
            opacity: 0;
          }
        }
        @keyframes scale-in {
          0% {
            transform: scale(0);
            opacity: 0;
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }
        @keyframes slide-up {
          0% {
            transform: translateY(50px);
            opacity: 0;
          }
          100% {
            transform: translateY(0);
            opacity: 1;
          }
        }
        @keyframes bounce-in {
          0% {
            transform: translateY(-100%);
            opacity: 0;
          }
          50% {
            transform: translateY(10%);
          }
          100% {
            transform: translateY(0);
            opacity: 1;
          }
        }
      `}</style>

      {/* Header */}
      <div 
        className="text-center mb-4 relative z-10"
        style={{
          animation: animate ? 'slide-up 0.5s ease-out' : 'none'
        }}
      >
        <div className="flex items-center justify-center gap-2 mb-2">
          <PartyPopper className="w-6 h-6 text-yellow-500" />
          <h1 className="text-3xl font-bold">Game Over!</h1>
          <PartyPopper className="w-6 h-6 text-yellow-500" />
        </div>
        {isWinner ? (
          <Badge 
            className="text-base px-4 py-1.5 bg-yellow-500 text-yellow-900"
          >
            🎉 You Won! 🎉
          </Badge>
        ) : (
          <Badge variant="outline" className="text-base px-4 py-1.5">
            You ranked #{myRank}
          </Badge>
        )}
      </div>

      {/* Winner Podium */}
      <div 
        className="flex items-end justify-center gap-2 mb-6 relative z-10"
        style={{
          animation: showPodium ? 'bounce-in 0.6s ease-out' : 'none',
          opacity: showPodium ? 1 : 0
        }}
      >
        {/* Second Place */}
        {second && (
          <div className="flex flex-col items-center">
            <Avatar className="w-12 h-12 mb-2 border-2 border-gray-300">
              {second.photoUrl ? <AvatarImage src={second.photoUrl} /> : null}
              <AvatarFallback className="bg-gray-400 text-white">
                {second.firstName.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <span className="text-xs font-medium text-center w-16 truncate">{second.firstName}</span>
            <span className="text-sm font-bold">{second.totalScore}</span>
            <div 
              className="w-16 h-14 rounded-t-lg flex items-center justify-center text-xl mt-2"
              style={{ backgroundColor: '#d1d5db' }}
            >
              🥈
            </div>
          </div>
        )}

        {/* First Place */}
        {winner && (
          <div className="flex flex-col items-center -mt-4">
            <Trophy className="w-8 h-8 text-yellow-500 mb-1" />
            <Avatar className="w-16 h-16 mb-2 border-4 border-yellow-500">
              {winner.photoUrl ? <AvatarImage src={winner.photoUrl} /> : null}
              <AvatarFallback className="bg-yellow-500 text-white text-xl">
                {winner.firstName.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <span className="text-sm font-bold text-center w-20 truncate">{winner.firstName}</span>
            <span className="text-lg font-bold">{winner.totalScore}</span>
            <div 
              className="w-20 h-20 rounded-t-lg flex items-center justify-center text-3xl mt-2"
              style={{ backgroundColor: '#fbbf24' }}
            >
              🥇
            </div>
          </div>
        )}

        {/* Third Place */}
        {third && (
          <div className="flex flex-col items-center">
            <Avatar className="w-12 h-12 mb-2 border-2 border-amber-600">
              {third.photoUrl ? <AvatarImage src={third.photoUrl} /> : null}
              <AvatarFallback className="bg-amber-600 text-white">
                {third.firstName.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <span className="text-xs font-medium text-center w-16 truncate">{third.firstName}</span>
            <span className="text-sm font-bold">{third.totalScore}</span>
            <div 
              className="w-16 h-10 rounded-t-lg flex items-center justify-center text-xl mt-2"
              style={{ backgroundColor: '#d97706' }}
            >
              🥉
            </div>
          </div>
        )}
      </div>

      {/* Full Leaderboard */}
      <Card 
        className="flex-1 overflow-auto relative z-10"
        style={{ 
          backgroundColor: colors.secondaryBackgroundColor,
          animation: animate ? 'slide-up 0.5s ease-out 0.3s both' : 'none'
        }}
      >
        <CardContent className="p-0">
          <div className="divide-y" style={{ borderColor: colors.hintColor + '20' }}>
            {sortedPlayers.map((player, index) => {
              const medals = ['🥇', '🥈', '🥉'];
              const isTopThree = index < 3;
              const isMe = player.telegramId === currentPlayer?.telegramId;
              
              return (
                <div 
                  key={player.id}
                  className="flex items-center justify-between p-3"
                  style={{
                    backgroundColor: isMe 
                      ? colors.buttonColor + '15' 
                      : undefined
                  }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-7 text-center">
                      {isTopThree ? (
                        <span className="text-xl">{medals[index]}</span>
                      ) : (
                        <span className="font-bold" style={{ color: colors.hintColor }}>{index + 1}</span>
                      )}
                    </div>
                    <Avatar className="w-9 h-9">
                      {player.photoUrl ? <AvatarImage src={player.photoUrl} /> : null}
                      <AvatarFallback 
                        style={{ backgroundColor: colors.buttonColor, color: colors.buttonTextColor }}
                      >
                        {player.firstName.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">{player.firstName}</span>
                        {player.telegramId === game.adminId && (
                          <Crown className="w-3 h-3 text-yellow-500" />
                        )}
                        {isMe && (
                          <Badge variant="secondary" className="text-xs py-0">You</Badge>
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
                    <div className="text-lg font-bold" style={{ color: isMe ? colors.buttonColor : undefined }}>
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

      {/* Action Buttons */}
      <div 
        className="mt-4 space-y-2 relative z-10"
        style={{
          animation: animate ? 'slide-up 0.5s ease-out 0.5s both' : 'none'
        }}
      >
        {isAdmin && (
          <Button
            className="w-full h-14 text-lg font-medium"
            style={{ backgroundColor: colors.buttonColor, color: colors.buttonTextColor }}
            onClick={handlePlayAgain}
          >
            <RotateCcw className="w-5 h-5 mr-2" />
            Play Again
          </Button>
        )}
        <Button
          variant="outline"
          className="w-full h-12"
          onClick={handleExit}
        >
          <LogOut className="w-4 h-4 mr-2" />
          Exit to Home
        </Button>
      </div>
    </div>
  );
}
