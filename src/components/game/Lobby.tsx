'use client';

import React, { useState } from 'react';
import { useTelegram, useThemeColors } from '@/contexts/TelegramContext';
import { useGameStore } from '@/store/gameStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { 
  Copy, 
  Play, 
  Crown, 
  LogOut, 
  Settings,
  Trash2,
  Check,
  Users,
  Timer,
  Shuffle,
  ArrowRightCircle
} from 'lucide-react';

const LETTER_MODE_INFO = {
  random: {
    icon: Shuffle,
    title: 'Random Selection',
    description: 'Letter is randomly selected each round'
  },
  manual: {
    icon: ArrowRightCircle,
    title: 'Manual Rotation',
    description: 'Players take turns choosing the letter'
  }
};

export function Lobby() {
  const { user, showConfirm, showAlert, haptic } = useTelegram();
  const colors = useThemeColors();
  const { 
    game, 
    players, 
    currentPlayer, 
    isAdmin, 
    startGame, 
    leaveGame, 
    updateSettings,
    kickPlayer,
    error 
  } = useGameStore();

  const [showSettings, setShowSettings] = useState(false);
  const [totalRounds, setTotalRounds] = useState(game?.totalRounds || 3);
  const [maxPlayers, setMaxPlayers] = useState(game?.maxPlayers || 6);
  const [letterMode, setLetterMode] = useState<'random' | 'manual'>(game?.letterMode || 'random');
  const [copied, setCopied] = useState(false);

  const canStart = players.length >= 3 && players.length <= (game?.maxPlayers || 12);

  const copyCode = async () => {
    if (game?.code) {
      await navigator.clipboard.writeText(game.code);
      setCopied(true);
      haptic.notification('success');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleStartGame = async () => {
    if (!canStart) {
      await showAlert(`Need at least 3 players to start. Currently: ${players.length}`);
      return;
    }
    haptic.notification('success');
    startGame();
  };

  const handleLeaveGame = async () => {
    const confirmed = await showConfirm('Are you sure you want to leave the game?');
    if (confirmed) {
      leaveGame();
    }
  };

  const handleUpdateSettings = () => {
    if (!game) return;
    updateSettings({
      gameCode: game.code,
      adminId: game.adminId,
      totalRounds,
      maxPlayers,
      letterMode,
    });
    setShowSettings(false);
    haptic.notification('success');
  };

  const handleKickPlayer = async (playerId: string, playerName: string) => {
    const confirmed = await showConfirm(`Remove ${playerName} from the game?`);
    if (confirmed) {
      kickPlayer(playerId);
      haptic.notification('warning');
    }
  };

  if (!game) return null;

  const LetterModeIcon = LETTER_MODE_INFO[game.letterMode as keyof typeof LETTER_MODE_INFO]?.icon || Shuffle;

  return (
    <div 
      className="min-h-screen p-4 flex flex-col"
      style={{ backgroundColor: colors.backgroundColor, color: colors.textColor }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold">Game Lobby</h1>
        <Button 
          variant="ghost" 
          size="icon"
          onClick={handleLeaveGame}
        >
          <LogOut className="w-5 h-5" />
        </Button>
      </div>

      {/* Game Code */}
      <Card 
        className="mb-4"
        style={{ backgroundColor: colors.secondaryBackgroundColor }}
      >
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm" style={{ color: colors.hintColor }}>Share this code</p>
              <p className="text-4xl font-bold tracking-widest">{game.code}</p>
            </div>
            <Button 
              variant="outline"
              size="lg"
              onClick={copyCode}
              className="h-14 w-14"
            >
              {copied ? <Check className="w-6 h-6 text-green-500" /> : <Copy className="w-6 h-6" />}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Game Settings Summary */}
      <Card 
        className="mb-4"
        style={{ backgroundColor: colors.secondaryBackgroundColor }}
      >
        <CardContent className="p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <Timer className="w-4 h-4" style={{ color: colors.hintColor }} />
                <span className="text-sm">{game.totalRounds} rounds</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Users className="w-4 h-4" style={{ color: colors.hintColor }} />
                <span className="text-sm">{players.length}/{game.maxPlayers} players</span>
              </div>
              <div className="flex items-center gap-1.5">
                <LetterModeIcon className="w-4 h-4" style={{ color: colors.hintColor }} />
                <span className="text-sm capitalize">{game.letterMode}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Players List */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium" style={{ color: colors.hintColor }}>Players</span>
        <Badge variant="secondary" className="text-xs">
          {players.length} / {game.maxPlayers}
        </Badge>
      </div>

      <Card 
        className="flex-1 mb-4 overflow-hidden"
        style={{ backgroundColor: colors.secondaryBackgroundColor }}
      >
        <CardContent className="p-0">
          <div className="divide-y" style={{ borderColor: colors.hintColor + '20' }}>
            {players.map((player, index) => (
              <div 
                key={player.id}
                className="flex items-center justify-between p-3"
                style={{
                  backgroundColor: player.telegramId === currentPlayer?.telegramId 
                    ? colors.buttonColor + '10' 
                    : undefined
                }}
              >
                <div className="flex items-center gap-3">
                  <div 
                    className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
                    style={{ backgroundColor: colors.hintColor + '40', color: colors.textColor }}
                  >
                    {index + 1}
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
                      {player.telegramId === currentPlayer?.telegramId && (
                        <Badge variant="outline" className="text-xs">You</Badge>
                      )}
                    </div>
                    {player.username && (
                      <span className="text-xs" style={{ color: colors.hintColor }}>
                        @{player.username}
                      </span>
                    )}
                  </div>
                </div>
                {isAdmin && player.telegramId !== game.adminId && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9"
                    onClick={() => handleKickPlayer(player.id, player.firstName)}
                  >
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Waiting Message */}
      {players.length < 3 && (
        <Card 
          className="mb-4"
          style={{ backgroundColor: '#f59e0b20' }}
        >
          <CardContent className="p-3 flex items-center gap-2">
            <Users className="w-5 h-5 text-yellow-500 flex-shrink-0" />
            <span className="text-sm text-yellow-700">
              Waiting for {3 - players.length} more player{3 - players.length > 1 ? 's' : ''} to join...
            </span>
          </CardContent>
        </Card>
      )}

      {/* Error Message */}
      {error && (
        <div 
          className="mb-4 p-3 rounded-lg text-center"
          style={{ backgroundColor: colors.destructiveColor + '20', color: colors.destructiveColor }}
        >
          {error}
        </div>
      )}

      {/* Admin Controls */}
      {isAdmin && (
        <Button 
          variant="outline"
          className="w-full mb-3 h-12"
          onClick={() => setShowSettings(true)}
        >
          <Settings className="w-4 h-4 mr-2" />
          Game Settings
        </Button>
      )}

      {/* Start Game Button */}
      <Button 
        className="w-full h-14 text-lg font-bold"
        style={{ 
          backgroundColor: canStart 
            ? (isAdmin ? colors.buttonColor : colors.hintColor + '60')
            : colors.hintColor + '40',
          color: colors.buttonTextColor 
        }}
        onClick={handleStartGame}
        disabled={!canStart || !isAdmin}
      >
        <Play className="w-5 h-5 mr-2" />
        {isAdmin 
          ? (canStart ? 'Start Game' : `Need ${3 - players.length} more players`)
          : 'Waiting for host to start...'
        }
      </Button>

      {/* Settings Dialog */}
      <Dialog open={showSettings} onOpenChange={setShowSettings}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Game Settings</DialogTitle>
            <DialogDescription>
              Configure your game lobby settings
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="space-y-3">
              <Label className="text-base">Number of Rounds</Label>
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
            
            <div className="space-y-3">
              <Label className="text-base">Maximum Players</Label>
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

            <div className="space-y-3">
              <Label className="text-base">Letter Selection Mode</Label>
              <div className="grid gap-3">
                <Card 
                  className={`cursor-pointer transition-all ${letterMode === 'random' ? 'ring-2' : ''}`}
                  style={{ 
                    backgroundColor: colors.secondaryBackgroundColor,
                    ringColor: colors.buttonColor
                  }}
                  onClick={() => setLetterMode('random')}
                >
                  <CardContent className="p-3 flex items-center gap-3">
                    <Shuffle className="w-5 h-5" style={{ color: colors.buttonColor }} />
                    <div>
                      <p className="font-medium">Random Selection</p>
                      <p className="text-xs" style={{ color: colors.hintColor }}>
                        Letter is randomly selected each round
                      </p>
                    </div>
                    {letterMode === 'random' && (
                      <Check className="w-5 h-5 ml-auto" style={{ color: colors.buttonColor }} />
                    )}
                  </CardContent>
                </Card>
                <Card 
                  className={`cursor-pointer transition-all ${letterMode === 'manual' ? 'ring-2' : ''}`}
                  style={{ 
                    backgroundColor: colors.secondaryBackgroundColor,
                    ringColor: colors.buttonColor
                  }}
                  onClick={() => setLetterMode('manual')}
                >
                  <CardContent className="p-3 flex items-center gap-3">
                    <ArrowRightCircle className="w-5 h-5" style={{ color: colors.buttonColor }} />
                    <div>
                      <p className="font-medium">Manual Rotation</p>
                      <p className="text-xs" style={{ color: colors.hintColor }}>
                        Players take turns choosing the letter
                      </p>
                    </div>
                    {letterMode === 'manual' && (
                      <Check className="w-5 h-5 ml-auto" style={{ color: colors.buttonColor }} />
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSettings(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateSettings}>
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
