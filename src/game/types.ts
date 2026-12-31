export type ScreenId =
  | 'splash'
  | 'login'
  | 'home'
  | 'create'
  | 'join'
  | 'lobby'
  | 'games'
  | 'play'
  | 'scoreboard'
  | 'winner'
  | 'profile'
  | 'settings';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type WordCategory = 'Animals' | 'Food' | 'Objects' | 'Nature' | 'Daily Life';

export type GameModeId = 'drawing' | 'blitz';

export type DrawerSelectionMode = 'rotate' | 'host' | 'manual';

export type RoomPhase = 'lobby' | 'playing' | 'round_summary' | 'finished';

export type ConnectionState = 'connected' | 'connecting' | 'reconnecting' | 'offline';

export type PlayerRole = 'DRAWER' | 'GUESSER';

export interface WordEntry {
  word: string;
  category: WordCategory;
  difficulty: Difficulty;
}

export interface TeamConfig {
  id: string;
  name: string;
  color: string;
  maxPlayers: number; // 1 to 10
  leaderId: string | null;
  order: number;
}

export interface TeamRanking {
  teamId: string;
  name: string;
  color: string;
  maxPlayers: number;
  leaderId: string | null;
  memberCount: number;
  connectedCount: number;
  score: number;
  correctAnswers: number;
  questionsPlayed: number;
}

export interface PlayerProfile {
  guestId: string;
  playerId: string;
  nickname: string;
  avatarId: string;
  stats: {
    gamesPlayed: number;
    wins: number;
    wordsGuessed: number;
    bestScore: number;
    totalScore: number;
  };
}

export interface RoomSettings {
  difficulty: Difficulty;
  maxPlayers: number;
  totalRounds: number; // Default 10 questions
  roundDurationSec: number; // Default 60s
  gameMode: GameModeId;
  categories: WordCategory[];
  teamsEnabled: boolean;
  teams: TeamConfig[]; // Up to 6 teams
  drawerMode: DrawerSelectionMode;
  selectedDrawerId: string | null;
  randomWords: boolean;
  showScores: boolean;
}

export interface RoomPlayer {
  playerId: string;
  guestId: string;
  nickname: string;
  avatarId: string;
  teamId: string | null;
  isHost: boolean;
  isReady: boolean;
  connected: boolean;
  role?: PlayerRole;
  score: number;
  roundPoints: number;
  correctAnswers: number;
  questionsPlayed: number;
  hasGuessedCurrent: boolean;
  guessRank: number | null;
  streak: number;
}

export interface StrokePoint {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
}

export interface DrawStroke {
  id: string;
  tool: 'pencil' | 'eraser';
  color: string;
  size: number;
  points: StrokePoint[];
}

export interface ChatMessage {
  id: string;
  type: 'guess' | 'correct' | 'wrong' | 'close' | 'system' | 'join' | 'leave';
  playerId?: string;
  nickname?: string;
  avatarId?: string;
  text: string;
  pointsAwarded?: number;
  rank?: number;
  timestamp: number;
}

export interface CorrectAnswerEntry {
  playerId: string;
  nickname: string;
  teamId: string | null;
  teamName: string | null;
  points: number;
  rank: number;
  elapsedSeconds: number;
  submittedAt: number;
}

export interface RoundSummary {
  round: number;
  drawerId: string;
  drawerNickname: string;
  word: string;
  category: WordCategory;
  guessersCount: number;
  correctAnswers: CorrectAnswerEntry[];
  standings: RoomPlayer[];
  teamRankings: TeamRanking[];
}

export interface RoomPublicState {
  code: string;
  hostId: string;
  phase: RoomPhase;
  settings: RoomSettings;
  players: RoomPlayer[];
  teamRankings: TeamRanking[];
  currentRound: number;
  currentQuestionId: string | null;
  drawerId: string | null;
  category: WordCategory | null;
  wordLength: number;
  maskedWord: string;
  firstCorrectAt: number | null;
  roundEndsAt: number | null;
  serverNow: number;
  nextPhaseAt: number | null;
  secretWord: string | null; // ONLY populated for the drawer (or round_summary/finished)
  strokes: DrawStroke[];
  chat: ChatMessage[];
  correctAnswersCurrent: CorrectAnswerEntry[];
  lastSummary: RoundSummary | null;
  winner: RoomPlayer | null;
  winningTeam: TeamRanking | null;
  practiceMode: boolean;
  usedWordsCount: number;
  totalCorrectInMatch: number;
}

export interface AppSettings {
  soundEnabled: boolean;
  defaultDifficulty: Difficulty;
  defaultDurationSec: number;
  defaultRounds: number;
  showScores: boolean;
  accentTheme: 'violet' | 'cyan' | 'pink';
  backendPreference: 'auto' | 'websocket' | 'firebase';
}
