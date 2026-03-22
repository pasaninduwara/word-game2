'use client';

import React, { useState, useMemo } from 'react';
import { useTelegram, useThemeColors } from '@/contexts/TelegramContext';
import { useGameStore } from '@/store/gameStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { CATEGORIES } from '@/types/game';
import { ChevronLeft, ChevronRight, Check, AlertTriangle } from 'lucide-react';

export function GamePlayScreen() {
  const { haptic } = useTelegram();
  const colors = useThemeColors();
  const { 
    game, 
    currentRound, 
    letter, 
    currentCategory, 
    answers, 
    players,
    currentPlayer,
    submitAnswer, 
    playerDone,
    setCategory,
    setAnswer,
  } = useGameStore();

  // Get current input value from answers
  const inputValue = useMemo(() => answers[currentCategory] || '', [answers, currentCategory]);

  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('unsaved');

  const handleInputChange = (value: string) => {
    setAnswer(currentCategory, value);
    setSaveStatus('unsaved');
  };

  const handleSaveAnswer = () => {
    if (answers[currentCategory]?.trim()) {
      setSaveStatus('saving');
      submitAnswer(currentCategory, answers[currentCategory].trim());
      setSaveStatus('saved');
      haptic.notification('success');
      setTimeout(() => setSaveStatus('unsaved'), 1500);
    }
  };

  const handlePrevCategory = () => {
    if (currentCategory > 0) {
      if (answers[currentCategory]?.trim()) {
        submitAnswer(currentCategory, answers[currentCategory].trim());
      }
      setCategory(currentCategory - 1);
      haptic.impact('light');
    }
  };

  const handleNextCategory = () => {
    if (currentCategory < 5) {
      handleSaveAnswer();
      setCategory(currentCategory + 1);
      haptic.impact('light');
    }
  };

  const handleImDone = () => {
    // Save current answer first
    if (answers[currentCategory]?.trim()) {
      submitAnswer(currentCategory, answers[currentCategory].trim());
    }
    playerDone();
    haptic.notification('success');
  };

  // Count filled categories
  const filledCount = Object.values(answers).filter(a => a && a.trim().length > 0).length;
  const progressPercent = (filledCount / 6) * 100;

  // Check if player is done
  const isPlayerDone = currentPlayer?.isDone;

  // Count done players
  const donePlayersCount = players.filter(p => p.isDone).length;

  if (!game || !currentRound) return null;

  return (
    <div 
      className="min-h-screen p-4 flex flex-col"
      style={{ backgroundColor: colors.backgroundColor, color: colors.textColor }}
    >
      {/* Header with Letter */}
      <div className="text-center mb-4">
        <Badge variant="outline" className="mb-2">
          Round {game.currentRound} of {game.totalRounds}
        </Badge>
        <div 
          className="text-8xl font-bold mb-1"
          style={{ color: colors.accentColor }}
        >
          {letter}
        </div>
        <p className="text-sm" style={{ color: colors.hintColor }}>
          Words must start with this letter
        </p>
      </div>

      {/* Player Status */}
      {donePlayersCount > 0 && (
        <Card 
          className="mb-4"
          style={{ backgroundColor: '#f59e0b20' }}
        >
          <CardContent className="p-3 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-yellow-500 flex-shrink-0" />
            <span className="text-sm text-yellow-700">
              {donePlayersCount} player{donePlayersCount > 1 ? 's' : ''} finished - hurry up!
            </span>
          </CardContent>
        </Card>
      )}

      {/* Category Navigation */}
      <div className="flex items-center justify-between mb-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={handlePrevCategory}
          disabled={currentCategory === 0}
          className="h-12 w-12"
        >
          <ChevronLeft className="w-6 h-6" />
        </Button>
        
        <div className="text-center flex-1">
          <h2 className="text-2xl font-bold">{CATEGORIES[currentCategory]}</h2>
          <p className="text-sm" style={{ color: colors.hintColor }}>
            {currentCategory + 1} of 6
          </p>
        </div>
        
        <Button
          variant="ghost"
          size="icon"
          onClick={handleNextCategory}
          disabled={currentCategory === 5}
          className="h-12 w-12"
        >
          <ChevronRight className="w-6 h-6" />
        </Button>
      </div>

      {/* Category Pills */}
      <div className="flex gap-2 mb-6 justify-center">
        {CATEGORIES.map((cat, index) => (
          <button
            key={cat}
            onClick={() => {
              if (answers[currentCategory]?.trim()) {
                submitAnswer(currentCategory, answers[currentCategory].trim());
              }
              setCategory(index);
              haptic.impact('light');
            }}
            className={`flex-shrink-0 w-11 h-11 rounded-full flex items-center justify-center text-sm font-medium transition-all ${
              index === currentCategory 
                ? 'ring-2 ring-offset-2 scale-110' 
                : ''
            }`}
            style={{
              backgroundColor: answers[index] 
                ? '#22c55e' 
                : index === currentCategory 
                  ? colors.buttonColor 
                  : colors.secondaryBackgroundColor,
              color: answers[index] 
                ? 'white' 
                : index === currentCategory 
                  ? colors.buttonTextColor 
                  : colors.textColor,
              ringColor: colors.buttonColor,
            }}
          >
            {answers[index] ? <Check className="w-5 h-5" /> : index + 1}
          </button>
        ))}
      </div>

      {/* Input Field */}
      <Card 
        className="mb-4"
        style={{ backgroundColor: colors.secondaryBackgroundColor }}
      >
        <CardContent className="p-4">
          <Input
            placeholder={`Enter ${CATEGORIES[currentCategory]} starting with ${letter}`}
            value={inputValue}
            onChange={(e) => handleInputChange(e.target.value)}
            className="text-lg h-14"
            disabled={isPlayerDone}
          />
          <div className="flex gap-2 mt-3">
            <Button
              className="flex-1 h-12"
              onClick={handleSaveAnswer}
              disabled={!inputValue.trim() || isPlayerDone}
              style={{ backgroundColor: colors.buttonColor, color: colors.buttonTextColor }}
            >
              {saveStatus === 'saving' ? 'Saving...' : saveStatus === 'saved' ? 'Saved!' : 'Save Answer'}
            </Button>
          </div>
          {inputValue && !inputValue.startsWith(letter || '') && (
            <p className="text-sm mt-2 text-yellow-600">
              Warning: Word doesn&apos;t start with {letter}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Progress */}
      <div className="mb-4">
        <div className="flex justify-between text-sm mb-1">
          <span style={{ color: colors.hintColor }}>Progress</span>
          <span className="font-medium">{filledCount}/6 categories</span>
        </div>
        <Progress value={progressPercent} className="h-3" />
      </div>

      {/* I'm Done Button */}
      {filledCount === 6 && !isPlayerDone && (
        <Button
          className="w-full h-14 text-lg font-bold"
          style={{ backgroundColor: '#10b981', color: 'white' }}
          onClick={handleImDone}
        >
          <Check className="w-6 h-6 mr-2" />
          I&apos;m Done!
        </Button>
      )}

      {filledCount < 6 && !isPlayerDone && (
        <div 
          className="w-full h-14 rounded-lg flex items-center justify-center text-sm"
          style={{ backgroundColor: colors.secondaryBackgroundColor, color: colors.hintColor }}
        >
          Fill all 6 categories to finish
        </div>
      )}

      {isPlayerDone && (
        <Card 
          className="text-center"
          style={{ backgroundColor: colors.buttonColor }}
        >
          <CardContent className="p-4">
            <Check className="w-8 h-8 mx-auto mb-2 text-white" />
            <p className="text-white font-medium">
              You&apos;re done! Waiting for other players...
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
