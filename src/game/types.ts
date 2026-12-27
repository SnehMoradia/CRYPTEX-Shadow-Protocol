export type CipherType =
  | 'caesar'
  | 'atbash'
  | 'vigenere'
  | 'substitution'
  | 'morse'
  | 'binary'
  | 'hex'
  | 'base64';

export type Difficulty = 'analyst' | 'agent' | 'phantom';

export type MissionKind = 'cipher' | 'password' | 'terminal';

export type ScreenId =
  | 'startup'
  | 'menu'
  | 'dashboard'
  | 'campaign'
  | 'cipher'
  | 'password'
  | 'terminal'
  | 'timeattack'
  | 'achievements'
  | 'stats'
  | 'settings';

export interface CipherLayer {
  type: CipherType;
  shift?: number;
  key?: string;
  alphabet?: string;
}

export interface CipherPuzzle {
  id: string;
  title: string;
  briefing: string;
  kind: 'cipher';
  layers: CipherLayer[];
  primaryType: CipherType;
  identifyCipher: boolean;
  ciphertext: string;
  answer: string;
  hints: string[];
  explanation: string;
  difficulty: Difficulty;
  xpReward: number;
  coinReward: number;
  chapter?: number;
  missionNumber?: number;
  storySnippet?: string;
}

export interface PasswordStage {
  prompt: string;
  clues: string[];
  pattern: string;
  answer: string;
  hint: string;
  explanation: string;
}

export interface PasswordPuzzle {
  id: string;
  title: string;
  systemName: string;
  briefing: string;
  kind: 'password';
  stages: PasswordStage[];
  difficulty: Difficulty;
  xpReward: number;
  coinReward: number;
  chapter?: number;
  missionNumber?: number;
  storySnippet?: string;
}

export interface TerminalFile {
  name: string;
  content: string;
  hidden?: boolean;
  locked?: boolean;
}

export interface TerminalMission {
  id: string;
  title: string;
  host: string;
  user: string;
  briefing: string;
  kind: 'terminal';
  files: TerminalFile[];
  objective: string;
  accessCode: string;
  hints: string[];
  explanation: string;
  difficulty: Difficulty;
  xpReward: number;
  coinReward: number;
  chapter?: number;
  missionNumber?: number;
  storySnippet?: string;
}

export type AnyMission = CipherPuzzle | PasswordPuzzle | TerminalMission;

export interface ChapterMeta {
  id: number;
  title: string;
  subtitle: string;
  summary: string;
  accent: string;
}

export interface MissionRecord {
  stars: number;
  bestScore: number;
  attempts: number;
  completedAt: string;
  bestTimeSec: number;
}

export interface LeaderboardEntry {
  id: string;
  codename: string;
  score: number;
  solved: number;
  maxCombo: number;
  difficulty: Difficulty;
  date: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  icon: 'shield' | 'key' | 'terminal' | 'bolt' | 'star' | 'lock' | 'crown' | 'flame' | 'compass' | 'eye';
}

export interface PlayerStats {
  totalSolved: number;
  totalAttempts: number;
  totalHintsUsed: number;
  cipherSolvedByType: Record<CipherType, number>;
  passwordsCracked: number;
  terminalsBreached: number;
  timeAttackRuns: number;
  timeAttackBestScore: number;
  timeAttackBestCombo: number;
  perfectMissions: number;
  currentStreak: number;
  bestStreak: number;
  dailyCompletedDates: string[];
  totalPlaySeconds: number;
}

export interface GameSettings {
  soundEnabled: boolean;
  volume: number;
  difficulty: Difficulty;
  reducedMotion: boolean;
  digitalRain: boolean;
  showVirtualKeyboard: 'auto' | 'always' | 'off';
  codename: string;
}

export interface SaveData {
  version: number;
  xp: number;
  coins: number;
  hintsBalance: number;
  unlockedMission: number;
  missionRecords: Record<string, MissionRecord>;
  achievements: string[];
  leaderboard: LeaderboardEntry[];
  stats: PlayerStats;
  settings: GameSettings;
}

export interface CompletionSnapshot {
  missionTitle: string;
  modeLabel: string;
  stars: number;
  xpEarned: number;
  coinsEarned: number;
  score: number;
  timeSec: number;
  hintsUsed: number;
  mistakes: number;
  explanation: string;
  storySnippet?: string;
  newAchievements: AchievementDef[];
  leveledUp: boolean;
  newLevel: number;
  nextMissionNumber?: number;
  isReplay?: boolean;
  isCampaignFinal?: boolean;
}
