import type {
  AchievementDef,
  CipherType,
  Difficulty,
  LeaderboardEntry,
  MissionRecord,
  SaveData,
} from './types';

export const SAVE_KEY = 'cryptex_shadow_protocol_save_v1';

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_decode',
    title: 'First Signal Decoded',
    description: 'Complete your very first cryptography challenge.',
    rewardCoins: 40,
    icon: 'eye',
  },
  {
    id: 'perfect_solve',
    title: 'Zero Traces',
    description: 'Earn a 3-star rating with no hints or mistakes.',
    rewardCoins: 60,
    icon: 'star',
  },
  {
    id: 'chapter_1',
    title: 'Transmission Open',
    description: 'Complete all 10 missions in Chapter 1.',
    rewardCoins: 120,
    icon: 'compass',
  },
  {
    id: 'cipher_polymath',
    title: 'Cipher Polymath',
    description: 'Solve at least one puzzle across all 8 cipher types.',
    rewardCoins: 200,
    icon: 'key',
  },
  {
    id: 'vault_breaker',
    title: 'Vault Breaker',
    description: 'Crack 5 digital password vaults.',
    rewardCoins: 100,
    icon: 'lock',
  },
  {
    id: 'terminal_ghost',
    title: 'Terminal Ghost',
    description: 'Breach 5 simulated terminal nodes.',
    rewardCoins: 120,
    icon: 'terminal',
  },
  {
    id: 'speed_runner',
    title: 'Pulse Overload',
    description: 'Score 500 or more points in a single Time Attack run.',
    rewardCoins: 150,
    icon: 'bolt',
  },
  {
    id: 'combo_master',
    title: 'Chain Multiplier',
    description: 'Reach a 4x combo multiplier in Time Attack.',
    rewardCoins: 110,
    icon: 'flame',
  },
  {
    id: 'streak_five',
    title: 'Unbroken Chain',
    description: 'Solve 5 challenges in a row without mistakes.',
    rewardCoins: 100,
    icon: 'shield',
  },
  {
    id: 'shadow_protocol',
    title: 'Shadow Protocol',
    description: 'Complete Mission 50 and expose the SHADOW network.',
    rewardCoins: 500,
    icon: 'crown',
  },
];

export const EMPTY_CIPHER_COUNTS: Record<CipherType, number> = {
  caesar: 0,
  atbash: 0,
  vigenere: 0,
  substitution: 0,
  morse: 0,
  binary: 0,
  hex: 0,
  base64: 0,
};

export function createDefaultSave(): SaveData {
  return {
    version: 1,
    xp: 0,
    coins: 120,
    hintsBalance: 5,
    unlockedMission: 1,
    missionRecords: {},
    achievements: [],
    leaderboard: [],
    stats: {
      totalSolved: 0,
      totalAttempts: 0,
      totalHintsUsed: 0,
      cipherSolvedByType: { ...EMPTY_CIPHER_COUNTS },
      passwordsCracked: 0,
      terminalsBreached: 0,
      timeAttackRuns: 0,
      timeAttackBestScore: 0,
      timeAttackBestCombo: 0,
      perfectMissions: 0,
      currentStreak: 0,
      bestStreak: 0,
      dailyCompletedDates: [],
      totalPlaySeconds: 0,
    },
    settings: {
      soundEnabled: true,
      volume: 0.55,
      difficulty: 'agent',
      reducedMotion: false,
      digitalRain: true,
      showVirtualKeyboard: 'auto',
      codename: 'OPERATOR',
    },
  };
}

export function loadSave(): SaveData {
  try {
    const raw = globalThis.localStorage?.getItem(SAVE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const base = createDefaultSave();
    return {
      ...base,
      ...parsed,
      missionRecords: { ...base.missionRecords, ...(parsed.missionRecords ?? {}) },
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
      leaderboard: Array.isArray(parsed.leaderboard) ? parsed.leaderboard : [],
      stats: {
        ...base.stats,
        ...(parsed.stats ?? {}),
        cipherSolvedByType: {
          ...EMPTY_CIPHER_COUNTS,
          ...(parsed.stats?.cipherSolvedByType ?? {}),
        },
        dailyCompletedDates: Array.isArray(parsed.stats?.dailyCompletedDates)
          ? parsed.stats!.dailyCompletedDates
          : [],
      },
      settings: {
        ...base.settings,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(save: SaveData): void {
  try {
    globalThis.localStorage?.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors in restricted sandboxes.
  }
}

export function getLevelFromXp(xp: number): {
  level: number;
  title: string;
  currentXp: number;
  nextLevelXp: number;
  progress: number;
} {
  let level = 1;
  let remaining = Math.max(0, Math.floor(xp));
  let needed = 200;
  while (remaining >= needed && level < 50) {
    remaining -= needed;
    level++;
    needed = 150 + level * 75;
  }
  const titles = [
    'Recruit Analyst',
    'Signal Trainee',
    'Codebreaker',
    'Field Cryptanalyst',
    'Cipher Specialist',
    'Vault Operative',
    'Network Phantom',
    'Shadow Architect',
    'Director Zero',
  ];
  const titleIdx = Math.min(titles.length - 1, Math.floor((level - 1) / 3));
  return {
    level,
    title: titles[titleIdx],
    currentXp: remaining,
    nextLevelXp: needed,
    progress: needed > 0 ? Math.min(1, remaining / needed) : 1,
  };
}

export function calculateStarRating(hintsUsed: number, mistakes: number): number {
  if (hintsUsed === 0 && mistakes === 0) return 3;
  if (hintsUsed <= 1 && mistakes <= 2) return 2;
  return 1;
}

export function calculateDifficultyMultiplier(difficulty: Difficulty): number {
  switch (difficulty) {
    case 'analyst':
      return 1;
    case 'agent':
      return 1.25;
    case 'phantom':
      return 1.6;
  }
}

export function calculateComboMultiplier(combo: number): number {
  if (combo >= 8) return 4;
  if (combo >= 5) return 3;
  if (combo >= 2) return 2;
  return 1;
}

export function calculateMissionRewards(
  baseXp: number,
  baseCoins: number,
  stars: number,
  difficulty: Difficulty,
  isReplay: boolean,
): { xp: number; coins: number; score: number } {
  const starMult = stars === 3 ? 1.25 : stars === 2 ? 1.0 : 0.75;
  const diffMult = calculateDifficultyMultiplier(difficulty);
  const replayMult = isReplay ? 0.35 : 1;
  const xp = Math.round(baseXp * starMult * diffMult * replayMult);
  const coins = Math.round(baseCoins * starMult * diffMult * replayMult);
  const score = Math.round((baseXp + baseCoins) * starMult * diffMult);
  return { xp, coins, score };
}

export function recordMissionCompletion(
  save: SaveData,
  missionId: string,
  missionNumber: number | undefined,
  stars: number,
  score: number,
  timeSec: number,
  hintsUsed: number,
  mistakes: number,
): { isNewBest: boolean; record: MissionRecord } {
  const existing = save.missionRecords[missionId];
  const isNewBest = !existing || score > existing.bestScore || stars > existing.stars;
  const record: MissionRecord = {
    stars: Math.max(existing?.stars ?? 0, stars),
    bestScore: Math.max(existing?.bestScore ?? 0, score),
    attempts: (existing?.attempts ?? 0) + 1,
    completedAt: new Date().toISOString(),
    bestTimeSec: existing ? Math.min(existing.bestTimeSec, timeSec) : timeSec,
  };
  save.missionRecords[missionId] = record;

  if (missionNumber !== undefined && missionNumber >= save.unlockedMission) {
    save.unlockedMission = Math.min(50, missionNumber + 1);
  }
  if (stars === 3 && hintsUsed === 0 && mistakes === 0) {
    save.stats.perfectMissions++;
  }
  return { isNewBest, record };
}

export function checkAndAwardAchievements(save: SaveData): AchievementDef[] {
  const unlockedNow: AchievementDef[] = [];
  const has = (id: string) => save.achievements.includes(id);

  const chapter1Done = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].every(
    (n) => Boolean(save.missionRecords[`camp-${String(n).padStart(2, '0')}`]),
  );
  const allCipherTypesSolved = (Object.values(save.stats.cipherSolvedByType) as number[]).every(
    (c) => c >= 1,
  );

  const conditions: Record<string, boolean> = {
    first_decode: save.stats.totalSolved >= 1,
    perfect_solve: save.stats.perfectMissions >= 1,
    chapter_1: chapter1Done,
    cipher_polymath: allCipherTypesSolved,
    vault_breaker: save.stats.passwordsCracked >= 5,
    terminal_ghost: save.stats.terminalsBreached >= 5,
    speed_runner: save.stats.timeAttackBestScore >= 500,
    combo_master: save.stats.timeAttackBestCombo >= 4,
    streak_five: save.stats.bestStreak >= 5,
    shadow_protocol: Boolean(save.missionRecords['camp-50']),
  };

  for (const def of ACHIEVEMENTS) {
    if (!has(def.id) && conditions[def.id]) {
      save.achievements.push(def.id);
      save.coins += def.rewardCoins;
      unlockedNow.push(def);
    }
  }
  return unlockedNow;
}

export function addLeaderboardEntry(
  save: SaveData,
  entry: Omit<LeaderboardEntry, 'id' | 'date'>,
): LeaderboardEntry[] {
  const full: LeaderboardEntry = {
    ...entry,
    id: `lb-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    date: new Date().toISOString().slice(0, 10),
  };
  save.leaderboard = [...save.leaderboard, full]
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
  return save.leaderboard;
}

export function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function buyHintPack(save: SaveData, count = 1, costCoins = 35): boolean {
  if (save.coins < costCoins) return false;
  save.coins -= costCoins;
  save.hintsBalance += count;
  return true;
}

export function getCampaignProgress(save: SaveData): { completed: number; total: number; stars: number; maxStars: number } {
  let completed = 0;
  let stars = 0;
  for (let i = 1; i <= 50; i++) {
    const rec = save.missionRecords[`camp-${String(i).padStart(2, '0')}`];
    if (rec) {
      completed++;
      stars += rec.stars;
    }
  }
  return { completed, total: 50, stars, maxStars: 150 };
}
