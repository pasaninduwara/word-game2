'use client';

import React, { useState } from 'react';
import { useTelegram, useThemeColors } from '@/contexts/TelegramContext';
import { useGameStore } from '@/store/gameStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Users, Plus, LogIn, Settings, Loader2, Check, Crown, Zap } from 'lucide-react';

interface HomeScreenProps {
  onShowSettings: () => void;
}

export function HomeScreen({ onShowSettings }: HomeScreenProps) {
  const { user } = useTelegram();
  const colors = useThemeColors();
  const { createGame, joinGame, error, isConnected, connect } = useGameStore();
  
  const [joinCode, setJoinCode] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [totalRounds, setTotalRounds] = useState(3);
  const [maxPlayers, setMaxPlayers] = useState(6);
  const [letterMode, setLetterMode] = useState<'random' | 'manual'>('random');
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);

  React.useEffect(() => {
    if (!isConnected) {
      connect();
    }
  }, [isConnected, connect]);

  const handleCreateGame = () => {
    if (!user) return;
    setIsCreating(true);
    createGame({
      telegramId: user.id.toString(),
      username: user.username,
      firstName: user.first_name,
      lastName: user.last_name,
      photoUrl: user.photo_url,
      totalRounds,
      maxPlayers,
      letterMode,
    });
    // Reset after a timeout in case of error
    setTimeout(() => setIsCreating(false), 5000);
  };

  const handleJoinGame = () => {
    if (!user || !joinCode.trim()) return;
    setIsJoining(true);
    joinGame({
      code: joinCode.trim().toUpperCase(),
      telegramId: user.id.toString(),
      username: user.username,
      firstName: user.first_name,
      lastName: user.last_name,
      photoUrl: user.photo_url,
    });
    // Reset after a timeout in case of error
    setTimeout(() => setIsJoining(false), 5000);
  };

  return (
    <div 
      className="min-h-screen p-4 flex flex-col"
      style={{ backgroundColor: colors.backgroundColor, color: colors.textColor }}
    >
      <div className="flex-1 flex flex-col items-center justify-center max-w-md mx-auto w-full gap-6">
        {/* Logo and Title */}
        <div className="text-center space-y-3">
          <div 
            className="w-20 h-20 rounded-2xl mx-auto flex items-center justify-center text-4xl"
            style={{ backgroundColor: colors.buttonColor }}
          >
            🎯
          </div>
          <h1 className="text-3xl font-bold" style={{ color: colors.accentColor }}>
            වචන ක්‍රීඩාව
          </h1>
          <p style={{ color: colors.hintColor }}>
            Multiplayer Word Game
          </p>
        </div>

        {/* User Info */}
        <Card 
          className="w-full"
          style={{ backgroundColor: colors.secondaryBackgroundColor }}
        >
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Avatar className="w-14 h-14">
                {user?.photo_url ? (
                  <AvatarImage src={user.photo_url} />
                ) : null}
                <AvatarFallback 
                  className="text-xl"
                  style={{ backgroundColor: colors.buttonColor, color: colors.buttonTextColor }}
                >
                  {user?.first_name?.charAt(0) || '?'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <p className="font-semibold text-lg">{user?.first_name} {user?.last_name}</p>
                {user?.username && (
                  <p className="text-sm" style={{ color: colors.hintColor }}>
                    @{user.username}
                  </p>
                )}
              </div>
              {isConnected && (
                <Badge variant="outline" className="text-green-600 border-green-500">
                  <Check className="w-3 h-3 mr-1" />
                  Online
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>

        {error && (
          <div 
            className="w-full p-3 rounded-lg text-center"
            style={{ backgroundColor: colors.destructiveColor + '20', color: colors.destructiveColor }}
          >
            {error}
          </div>
        )}

        {/* Create Game Form */}
        {showCreateForm ? (
          <Card 
            className="w-full"
            style={{ backgroundColor: colors.secondaryBackgroundColor }}
          >
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="w-5 h-5" />
                Create New Game
              </CardTitle>
              <CardDescription>
                Set up your game lobby
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Rounds (1-10)</Label>
                <Select value={totalRounds.toString()} onValueChange={(v) => setTotalRounds(parseInt(v))}>
                  <SelectTrigger className="h-12">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[1,2,3,4,5,6,7,8,9,10].map(n => (
                      <SelectItem key={n} value={n.toString()}>{n} Round{n > 1 ? 's' : ''}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label>Max Players (3-12)</Label>
                <Select value={maxPlayers.toString()} onValueChange={(v) => setMaxPlayers(parseInt(v))}>
                  <SelectTrigger className="h-12">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[3,4,5,6,7,8,9,10,11,12].map(n => (
                      <SelectItem key={n} value={n.toString()}>{n} Players</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Letter Selection</Label>
                <Select value={letterMode} onValueChange={(v) => setLetterMode(v as 'random' | 'manual')}>
                  <SelectTrigger className="h-12">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="random">🎲 Random Selection</SelectItem>
                    <SelectItem value="manual">🔄 Manual Rotation</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex gap-2 pt-2">
                <Button 
                  variant="outline" 
                  className="flex-1 h-12"
                  onClick={() => setShowCreateForm(false)}
                >
                  Cancel
                </Button>
                <Button 
                  className="flex-1 h-12"
                  style={{ backgroundColor: colors.buttonColor, color: colors.buttonTextColor }}
                  onClick={handleCreateGame}
                  disabled={!isConnected || isCreating}
                >
                  {isCreating ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      <Crown className="w-4 h-4 mr-2" />
                      Create
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Action Buttons */}
            <Button 
              className="w-full h-14 text-lg font-medium"
              style={{ backgroundColor: colors.buttonColor, color: colors.buttonTextColor }}
              onClick={() => setShowCreateForm(true)}
              disabled={!isConnected}
            >
              <Plus className="w-5 h-5 mr-2" />
              Create New Game
            </Button>

            <div className="w-full flex items-center gap-3">
              <div className="flex-1 h-px" style={{ backgroundColor: colors.hintColor + '40' }} />
              <span className="text-sm" style={{ color: colors.hintColor }}>OR</span>
              <div className="flex-1 h-px" style={{ backgroundColor: colors.hintColor + '40' }} />
            </div>

            {/* Join Game */}
            <Card 
              className="w-full"
              style={{ backgroundColor: colors.secondaryBackgroundColor }}
            >
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <LogIn className="w-5 h-5" />
                  Join Game
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Input
                  placeholder="Enter 6-character code"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase().slice(0, 6))}
                  maxLength={6}
                  className="text-center text-xl tracking-widest uppercase h-14"
                />
                <Button 
                  className="w-full h-12"
                  style={{ backgroundColor: colors.buttonColor, color: colors.buttonTextColor }}
                  onClick={handleJoinGame}
                  disabled={!isConnected || joinCode.length !== 6 || isJoining}
                >
                  {isJoining ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      <Users className="w-4 h-4 mr-2" />
                      Join Game
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </>
        )}

        {/* Game Rules */}
        <Card 
          className="w-full"
          style={{ backgroundColor: colors.secondaryBackgroundColor }}
        >
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Zap className="w-4 h-4" style={{ color: colors.buttonColor }} />
              How to Play
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm space-y-2" style={{ color: colors.hintColor }}>
            <p>• Fill 6 categories with words starting from a letter</p>
            <p>• First to finish triggers a 20-second countdown</p>
            <p>• Vote on answers: Unique = 10 pts, Duplicate = 5 pts</p>
            <p>• Highest score after all rounds wins!</p>
          </CardContent>
        </Card>

        {/* Connection Status */}
        <div className="flex items-center gap-2 text-sm" style={{ color: colors.hintColor }}>
          <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500 animate-pulse'}`} />
          {isConnected ? 'Connected to server' : 'Connecting...'}
        </div>
      </div>
    </div>
  );
}
