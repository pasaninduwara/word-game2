// Game Types

export interface TelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  photo_url?: string;
}

export interface Player {
  id: string;
  gameId: string;
  telegramId: string;
  username?: string;
  firstName: string;
  lastName?: string;
  photoUrl?: string;
  isOnline: boolean;
  isDone: boolean;
  totalScore: number;
  joinedAt: string;
}

export interface Game {
  id: string;
  code: string;
  adminId: string;
  status: 'waiting' | 'playing' | 'countdown' | 'voting' | 'finished';
  currentRound: number;
  totalRounds: number;
  maxPlayers: number;
  letterMode: 'random' | 'manual';
  currentLetter: string | null;
  currentCategory: number;
  countdownEnd: Date | null;
  createdAt: string;
  updatedAt: string;
  players: Player[];
}

export interface Round {
  id: string;
  gameId: string;
  roundNumber: number;
  letter: string;
  status: 'pending' | 'playing' | 'countdown' | 'voting' | 'completed';
  startedAt: Date | null;
  countdownEnd: Date | null;
  completedAt: Date | null;
}

export interface Answer {
  id: string;
  roundId: string;
  playerId: string;
  category: string;
  word: string;
  isValid: boolean | null;
  isDuplicate: boolean;
  points: number;
  player?: Player;
  votes?: Vote[];
}

export interface Vote {
  id: string;
  answerId: string;
  voterId: string;
  isValid: boolean;
}

export interface CategoryAnswer {
  player: Player;
  answer: Answer | null;
}

export type GamePhase = 
  | 'home' 
  | 'lobby' 
  | 'playing' 
  | 'countdown' 
  | 'voting' 
  | 'roundEnd' 
  | 'gameEnd';

export const CATEGORIES = [
  'ගැහැනු',  // Girls' names
  'පිරිමි',   // Boys' names
  'මල්',      // Flowers
  'පලතුරු',   // Fruits
  'සත්තු',    // Animals
  'නගර'      // Cities
] as const;

export type CategoryName = typeof CATEGORIES[number];

export interface GameState {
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
  votingAnswers: Answer[];
}
