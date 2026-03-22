'use client';

import React from 'react';
import { TelegramProvider, useTelegram } from '@/contexts/TelegramContext';
import { useGameStore } from '@/store/gameStore';
import { HomeScreen } from '@/components/game/HomeScreen';
import { Lobby } from '@/components/game/Lobby';
import { GamePlayScreen } from '@/components/game/GamePlayScreen';
import { CountdownScreen } from '@/components/game/CountdownScreen';
import { VotingScreen } from '@/components/game/VotingScreen';
import { RoundEndScreen } from '@/components/game/RoundEndScreen';
import { GameEndScreen } from '@/components/game/GameEndScreen';

function GameContent() {
  const { isReady, colorScheme } = useTelegram();
  const { phase } = useGameStore();

  // Set theme attribute on document
  React.useEffect(() => {
    document.documentElement.setAttribute('data-theme', colorScheme);
    if (colorScheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [colorScheme]);

  // Loading state
  if (!isReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Render based on game phase
  const renderPhase = () => {
    switch (phase) {
      case 'home':
        return <HomeScreen onShowSettings={() => {}} />;
      case 'lobby':
        return <Lobby />;
      case 'playing':
        return <GamePlayScreen />;
      case 'countdown':
        return <CountdownScreen />;
      case 'voting':
        return <VotingScreen />;
      case 'roundEnd':
        return <RoundEndScreen />;
      case 'gameEnd':
        return <GameEndScreen />;
      default:
        return <HomeScreen onShowSettings={() => {}} />;
    }
  };

  return renderPhase();
}

export default function Home() {
  return (
    <TelegramProvider>
      <GameContent />
    </TelegramProvider>
  );
}
