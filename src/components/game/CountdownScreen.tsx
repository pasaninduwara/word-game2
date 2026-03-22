'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useTelegram, useThemeColors } from '@/contexts/TelegramContext';
import { useGameStore } from '@/store/gameStore';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Clock, AlertTriangle, User, Volume2 } from 'lucide-react';

export function CountdownScreen() {
  const { haptic } = useTelegram();
  const colors = useThemeColors();
  const { game, letter, countdownEnd, firstDonePlayer } = useGameStore();
  
  // Calculate initial countdown value
  const initialCountdown = useMemo(() => {
    if (!countdownEnd) return 20;
    const endTime = new Date(countdownEnd).getTime();
    const now = Date.now();
    return Math.max(0, Math.floor((endTime - now) / 1000));
  }, [countdownEnd]);
  
  const [countdown, setCountdown] = useState(initialCountdown);
  const alert10TriggeredRef = useRef(false);
  const alert5TriggeredRef = useRef(false);
  const [inputValue, setInputValue] = useState('');
  const audioContextRef = useRef<AudioContext | null>(null);

  // Initialize audio context
  useEffect(() => {
    audioContextRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    return () => {
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  // Play beep sound
  const playBeep = (frequency: number, duration: number, count: number = 1) => {
    if (!audioContextRef.current) return;
    
    const ctx = audioContextRef.current;
    
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);
        
        oscillator.frequency.value = frequency;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);
        
        oscillator.start(ctx.currentTime);
        oscillator.stop(ctx.currentTime + duration);
      }, i * 200);
    }
  };

  // Countdown timer
  useEffect(() => {
    if (!countdownEnd) {
      return;
    }

    const endTime = new Date(countdownEnd).getTime();

    const timer = setInterval(() => {
      const now = Date.now();
      const remaining = Math.max(0, Math.floor((endTime - now) / 1000));
      setCountdown(remaining);
      
      // 10 second alert
      if (remaining === 10 && !alert10TriggeredRef.current) {
        alert10TriggeredRef.current = true;
        haptic.notification('warning');
        playBeep(880, 0.15, 2); // Two beeps
      }
      
      // 5 second alert
      if (remaining === 5 && !alert5TriggeredRef.current) {
        alert5TriggeredRef.current = true;
        haptic.notification('error');
        playBeep(440, 0.2, 1); // One longer beep
      }

      // Countdown beeps for last 5 seconds
      if (remaining > 0 && remaining <= 5) {
        playBeep(660, 0.1, 1);
        haptic.impact('heavy');
      }

      if (remaining === 0) {
        clearInterval(timer);
        playBeep(220, 0.5, 1); // Final beep
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [countdownEnd, haptic]);

  // Calculate color based on time
  const getTimerColor = () => {
    if (countdown <= 5) return colors.destructiveColor;
    if (countdown <= 10) return '#f59e0b'; // amber
    return colors.buttonColor;
  };

  const progressPercent = (countdown / 20) * 100;

  // Count filled categories
  const answers = useGameStore.getState().answers;
  const filledCount = Object.values(answers).filter(a => a && a.trim().length > 0).length;

  return (
    <div 
      className="min-h-screen p-4 flex flex-col"
      style={{ backgroundColor: colors.backgroundColor, color: colors.textColor }}
    >
      {/* Header */}
      <div className="text-center mb-4">
        <Badge variant="outline" className="mb-2">
          Round {game?.currentRound} of {game?.totalRounds}
        </Badge>
      </div>

      {/* Timer Section */}
      <div className="flex-1 flex flex-col items-center justify-center">
        {/* Alert Banner */}
        {countdown <= 10 && (
          <div 
            className="w-full max-w-md mb-6 p-3 rounded-lg flex items-center gap-2"
            style={{ 
              backgroundColor: countdown <= 5 
                ? colors.destructiveColor + '20' 
                : '#f59e0b20',
              color: getTimerColor(),
              animation: countdown <= 5 ? 'pulse 0.5s ease-in-out infinite' : undefined
            }}
          >
            <AlertTriangle className="w-5 h-5 flex-shrink-0" />
            <span className="font-medium text-sm">
              {countdown <= 5 
                ? 'Hurry! Time is almost up!' 
                : '10 seconds remaining!'}
            </span>
          </div>
        )}

        {/* Timer Circle */}
        <div 
          className="relative w-56 h-56 rounded-full flex items-center justify-center mb-6"
          style={{ 
            backgroundColor: colors.secondaryBackgroundColor,
            boxShadow: `0 0 0 8px ${getTimerColor()}40, 0 0 0 16px ${getTimerColor()}20`
          }}
        >
          <svg className="absolute inset-0 w-full h-full -rotate-90">
            <circle
              cx="50%"
              cy="50%"
              r="45%"
              fill="none"
              stroke={colors.secondaryBackgroundColor}
              strokeWidth="8"
            />
            <circle
              cx="50%"
              cy="50%"
              r="45%"
              fill="none"
              stroke={getTimerColor()}
              strokeWidth="8"
              strokeDasharray={`${progressPercent * 2.83} 283`}
              strokeLinecap="round"
              style={{ transition: 'stroke-dasharray 0.3s ease' }}
            />
          </svg>
          <div className="text-center z-10">
            <Clock 
              className="w-10 h-10 mx-auto mb-2"
              style={{ color: getTimerColor() }}
            />
            <div 
              className="text-6xl font-bold tabular-nums"
              style={{ color: getTimerColor() }}
            >
              {countdown}
            </div>
            <div className="text-sm" style={{ color: colors.hintColor }}>
              seconds
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full max-w-md mb-6">
          <Progress 
            value={progressPercent} 
            className="h-3"
          />
        </div>

        {/* First Done Player */}
        {firstDonePlayer && (
          <Card 
            className="w-full max-w-md mb-4"
            style={{ backgroundColor: colors.buttonColor + '20' }}
          >
            <CardContent className="p-3 flex items-center gap-2">
              <User className="w-5 h-5" style={{ color: colors.buttonColor }} />
              <span className="text-sm">
                <strong>{firstDonePlayer.firstName}</strong> finished first!
              </span>
            </CardContent>
          </Card>
        )}

        {/* Letter and Progress */}
        <Card 
          className="w-full max-w-md text-center"
          style={{ backgroundColor: colors.secondaryBackgroundColor }}
        >
          <CardContent className="p-4">
            <h2 className="text-lg font-bold mb-2">Time Running Out!</h2>
            {letter && (
              <div className="mb-3">
                <span style={{ color: colors.hintColor }}>Letter: </span>
                <span 
                  className="text-3xl font-bold"
                  style={{ color: colors.accentColor }}
                >
                  {letter}
                </span>
              </div>
            )}
            <div className="flex items-center justify-center gap-2 text-sm" style={{ color: colors.hintColor }}>
              <span>{filledCount}/6 categories filled</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Sound Indicator */}
      <div className="text-center text-xs" style={{ color: colors.hintColor }}>
        <Volume2 className="w-3 h-3 inline mr-1" />
        Sound alerts enabled
      </div>
    </div>
  );
}
