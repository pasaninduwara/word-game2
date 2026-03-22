'use client';

import { create } from 'zustand';
import { io, Socket } from 'socket.io-client';
import { Game, Player, Round, Answer, GamePhase, CATEGORIES } from '@/types/game';

interface VotingAnswer {
  id: string;
  playerId: string;
  word: string;
  player?: {
    id: string;
    firstName: string;
    lastName?: string;
    photoUrl?: string;
    telegramId: string;
  };
  isDuplicate?: boolean;
  myVote?: boolean | null;
}

interface GameStore {
  // Socket
  socket: Socket | null;
  isConnected: boolean;
  
  // Game State
  phase: GamePhase;
  game: Game | null;
  currentRound: Round | null;
  currentCategory: number;
  letter: string;
  answers: Record<number, string>;
  players: Player[];
  currentPlayer: Player | null;
  isAdmin: boolean;
  error: string | null;
  countdown: number;
  votingAnswers: VotingAnswer[];
  countdownEnd: string | null;
  firstDonePlayer: Player | null;
  
  // Actions
  connect: () => void;
  disconnect: () => void;
  createGame: (data: CreateGameData) => void;
  joinGame: (data: JoinGameData) => void;
  leaveGame: () => void;
  updateSettings: (data: UpdateSettingsData) => void;
  kickPlayer: (playerId: string) => void;
  startGame: () => void;
  submitAnswer: (categoryIndex: number, word: string) => void;
  playerDone: () => void;
  vote: (answerId: string, isValid: boolean) => void;
  nextCategory: () => void;
  calculateScores: () => void;
  nextRound: () => void;
  playAgain: () => void;
  setError: (error: string | null) => void;
  setAnswer: (categoryIndex: number, word: string) => void;
  setCategory: (index: number) => void;
  requestVotingAnswers: (categoryIndex: number) => void;
}

interface CreateGameData {
  telegramId: string;
  username?: string;
  firstName: string;
  lastName?: string;
  photoUrl?: string;
  totalRounds?: number;
  maxPlayers?: number;
  letterMode?: 'random' | 'manual';
}

interface JoinGameData {
  code: string;
  telegramId: string;
  username?: string;
  firstName: string;
  lastName?: string;
  photoUrl?: string;
}

interface UpdateSettingsData {
  gameCode: string;
  adminId: string;
  totalRounds?: number;
  maxPlayers?: number;
  letterMode?: 'random' | 'manual';
}

export const useGameStore = create<GameStore>((set, get) => ({
  // Initial state
  socket: null,
  isConnected: false,
  phase: 'home',
  game: null,
  currentRound: null,
  currentCategory: 0,
  letter: '',
  answers: {},
  players: [],
  currentPlayer: null,
  isAdmin: false,
  error: null,
  countdown: 0,
  votingAnswers: [],
  countdownEnd: null,
  firstDonePlayer: null,

  // Connect to WebSocket
  connect: () => {
    const existingSocket = get().socket;
    if (existingSocket?.connected) return;

    const socket = io('/?XTransformPort=3003', {
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      set({ isConnected: true, error: null });
      console.log('Connected to game server');
    });

    socket.on('disconnect', () => {
      set({ isConnected: false });
      console.log('Disconnected from game server');
    });

    socket.on('error', (data: { message: string }) => {
      set({ error: data.message });
    });

    socket.on('game_created', (data: { game: Game; player: Player }) => {
      set({
        game: data.game,
        currentPlayer: data.player,
        players: [data.player],
        isAdmin: true,
        phase: 'lobby',
        error: null,
      });
    });

    socket.on('game_joined', (data: { game: Game; player: Player }) => {
      set({
        game: data.game,
        currentPlayer: data.player,
        players: data.game.players || [],
        isAdmin: data.game.adminId === data.player.telegramId,
        phase: 'lobby',
        error: null,
      });
    });

    socket.on('player_joined', (data: { game: Game; player: Player }) => {
      set((state) => ({
        game: data.game,
        players: data.game?.players || state.players,
      }));
    });

    socket.on('player_left', (data: { game: Game; telegramId: string }) => {
      set((state) => ({
        game: data.game,
        players: data.game?.players || state.players.filter(p => p.telegramId !== data.telegramId),
      }));
    });

    socket.on('player_kicked', (data: { game: Game; playerId: string }) => {
      set((state) => ({
        game: data.game,
        players: data.game?.players || state.players.filter(p => p.id !== data.playerId),
      }));
    });

    socket.on('kicked', (data: { message: string }) => {
      set({
        phase: 'home',
        game: null,
        players: [],
        currentPlayer: null,
        isAdmin: false,
        error: data.message,
      });
    });

    socket.on('settings_updated', (data: { game: Game }) => {
      set({ game: data.game });
    });

    socket.on('game_started', (data: { game: Game; round: Round; letter: string; categories: typeof CATEGORIES }) => {
      set({
        game: data.game,
        currentRound: data.round,
        letter: data.letter,
        phase: 'playing',
        currentCategory: 0,
        answers: {},
        error: null,
        players: data.game.players || [],
        countdown: 0,
        countdownEnd: null,
        firstDonePlayer: null,
      });
    });

    socket.on('countdown_started', (data: { countdownEnd: string; firstDonePlayer: Player }) => {
      const countdownEnd = new Date(data.countdownEnd);
      const now = new Date();
      const seconds = Math.max(0, Math.floor((countdownEnd.getTime() - now.getTime()) / 1000));
      set({ 
        phase: 'countdown', 
        countdown: seconds,
        countdownEnd: data.countdownEnd,
        firstDonePlayer: data.firstDonePlayer
      });
    });

    socket.on('player_finished', (data: { telegramId: string }) => {
      set((state) => ({
        players: state.players.map(p => 
          p.telegramId === data.telegramId ? { ...p, isDone: true } : p
        ),
      }));
    });

    socket.on('countdown_ended', (data: { roundId: string }) => {
      set({ 
        phase: 'voting', 
        currentCategory: 0, 
        countdown: 0,
        countdownEnd: null 
      });
    });

    socket.on('category_changed', (data: { categoryIndex: number }) => {
      set({ 
        currentCategory: data.categoryIndex,
        votingAnswers: [] 
      });
      // Request new answers for the category
      get().requestVotingAnswers(data.categoryIndex);
    });

    socket.on('vote_cast', (data: { voterTelegramId: string; answerId: string; isValid: boolean }) => {
      // Update voting answers with new vote
      set((state) => ({
        votingAnswers: state.votingAnswers.map(va => 
          va.id === data.answerId 
            ? { ...va, myVote: data.isValid }
            : va
        )
      }));
    });

    socket.on('scores_calculated', (data: { players: Player[] }) => {
      set((state) => ({
        players: data.players,
        phase: 'roundEnd',
      }));
    });

    socket.on('round_started', (data: { game: Game; round: Round; letter: string }) => {
      set({
        game: data.game,
        currentRound: data.round,
        letter: data.letter,
        phase: 'playing',
        currentCategory: 0,
        answers: {},
        players: data.game.players || [],
        countdown: 0,
        countdownEnd: null,
        firstDonePlayer: null,
        votingAnswers: [],
      });
    });

    socket.on('game_finished', (data: { players: Player[] }) => {
      set({
        phase: 'gameEnd',
        players: data.players,
      });
    });

    socket.on('game_reset', (data: { game: Game }) => {
      set({
        phase: 'lobby',
        game: data.game,
        currentRound: null,
        letter: '',
        answers: {},
        countdown: 0,
        players: (data.game.players || []).map(p => ({ ...p, totalScore: 0 })),
        countdownEnd: null,
        firstDonePlayer: null,
        votingAnswers: [],
      });
    });

    socket.on('voting_answers', (data: { answers: VotingAnswer[]; categoryIndex: number }) => {
      const { currentCategory } = get();
      if (data.categoryIndex === currentCategory) {
        set({ votingAnswers: data.answers });
      }
    });

    set({ socket });
  },

  disconnect: () => {
    const { socket } = get();
    if (socket) {
      socket.disconnect();
      set({ socket: null, isConnected: false });
    }
  },

  // Create game
  createGame: (data: CreateGameData) => {
    const { socket } = get();
    if (!socket) return;
    socket.emit('create_game', data);
  },

  // Join game
  joinGame: (data: JoinGameData) => {
    const { socket } = get();
    if (!socket) return;
    socket.emit('join_game', data);
  },

  // Leave game
  leaveGame: () => {
    const { socket, game, currentPlayer } = get();
    if (!socket || !game || !currentPlayer) return;
    socket.emit('leave_game', {
      gameCode: game.code,
      telegramId: currentPlayer.telegramId,
    });
    set({
      phase: 'home',
      game: null,
      players: [],
      currentPlayer: null,
      isAdmin: false,
      answers: {},
    });
  },

  // Update settings (admin only)
  updateSettings: (data: UpdateSettingsData) => {
    const { socket } = get();
    if (!socket) return;
    socket.emit('update_settings', data);
  },

  // Kick player
  kickPlayer: (playerId: string) => {
    const { socket, game } = get();
    if (!socket || !game) return;
    socket.emit('kick_player', {
      gameCode: game.code,
      adminId: game.adminId,
      playerId,
    });
  },

  // Start game
  startGame: () => {
    const { socket, game } = get();
    if (!socket || !game) return;
    socket.emit('start_game', {
      gameCode: game.code,
      adminId: game.adminId,
    });
  },

  // Submit answer
  submitAnswer: (categoryIndex: number, word: string) => {
    const { socket, game, currentRound, currentPlayer } = get();
    if (!socket || !game || !currentRound || !currentPlayer) return;
    socket.emit('submit_answer', {
      gameCode: game.code,
      telegramId: currentPlayer.telegramId,
      roundId: currentRound.id,
      categoryIndex,
      word,
    });
    set((state) => ({
      answers: { ...state.answers, [categoryIndex]: word },
    }));
  },

  // Player done
  playerDone: () => {
    const { socket, game, currentPlayer } = get();
    if (!socket || !game || !currentPlayer) return;
    socket.emit('player_done', {
      gameCode: game.code,
      telegramId: currentPlayer.telegramId,
    });
  },

  // Vote
  vote: (answerId: string, isValid: boolean) => {
    const { socket, game, currentPlayer } = get();
    if (!socket || !game || !currentPlayer) return;
    socket.emit('vote', {
      gameCode: game.code,
      voterTelegramId: currentPlayer.telegramId,
      answerId,
      isValid,
    });
  },

  // Next category
  nextCategory: () => {
    const { socket, game } = get();
    if (!socket || !game) return;
    socket.emit('next_category', {
      gameCode: game.code,
      adminId: game.adminId,
    });
  },

  // Calculate scores
  calculateScores: () => {
    const { socket, game, currentRound } = get();
    if (!socket || !game || !currentRound) return;
    socket.emit('calculate_scores', {
      gameCode: game.code,
      roundId: currentRound.id,
    });
  },

  // Next round
  nextRound: () => {
    const { socket, game } = get();
    if (!socket || !game) return;
    socket.emit('next_round', {
      gameCode: game.code,
      adminId: game.adminId,
    });
  },

  // Play again
  playAgain: () => {
    const { socket, game } = get();
    if (!socket || !game) return;
    socket.emit('play_again', {
      gameCode: game.code,
      adminId: game.adminId,
    });
  },

  // Set error
  setError: (error: string | null) => {
    set({ error });
  },

  // Set answer locally
  setAnswer: (categoryIndex: number, word: string) => {
    set((state) => ({
      answers: { ...state.answers, [categoryIndex]: word },
    }));
  },

  // Set category
  setCategory: (index: number) => {
    set({ currentCategory: index });
  },

  // Request voting answers
  requestVotingAnswers: (categoryIndex: number) => {
    const { socket, game, currentPlayer } = get();
    if (!socket || !game || !currentPlayer) return;
    socket.emit('get_voting_answers', {
      gameCode: game.code,
      categoryIndex,
      telegramId: currentPlayer.telegramId,
    });
  },
}));
