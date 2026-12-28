import type { CharacterProgress, HanziEntry, UserStats } from '../types';

const STORAGE_KEY = 'hanzi-studio-v1';

const DEFAULT_STATS: UserStats = {
  streakDays: 0,
  lastStudyDate: null,
  totalStrokesDrawn: 0,
  totalQuizzesCompleted: 0,
  progressByChar: {},
  customChars: [],
};

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getYesterdayDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function withUpdatedStreak(stats: UserStats): UserStats {
  const today = getTodayDateString();
  if (stats.lastStudyDate === today) {
    return stats;
  }
  const yesterday = getYesterdayDateString();
  const nextStreak = stats.lastStudyDate === yesterday ? stats.streakDays + 1 : 1;
  return {
    ...stats,
    streakDays: nextStreak,
    lastStudyDate: today,
  };
}

function getProgressEntry(stats: UserStats, char: string): CharacterProgress {
  return (
    stats.progressByChar[char] ?? {
      practicedCount: 0,
      quizCorrect: 0,
      mastered: false,
      favorite: false,
    }
  );
}

export function loadUserStats(): UserStats {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATS;
    const parsed = JSON.parse(raw) as Partial<UserStats>;
    return {
      ...DEFAULT_STATS,
      ...parsed,
      progressByChar: parsed.progressByChar ?? {},
      customChars: Array.isArray(parsed.customChars) ? parsed.customChars : [],
    };
  } catch {
    return DEFAULT_STATS;
  }
}

export function saveUserStats(stats: UserStats): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore quota errors cleanly
  }
}

export function recordPractice(stats: UserStats, char: string, strokesCount: number): UserStats {
  const base = withUpdatedStreak(stats);
  const current = getProgressEntry(base, char);
  const nextCount = current.practicedCount + 1;
  return {
    ...base,
    totalStrokesDrawn: base.totalStrokesDrawn + Math.max(1, strokesCount),
    progressByChar: {
      ...base.progressByChar,
      [char]: {
        ...current,
        practicedCount: nextCount,
        mastered: current.mastered || nextCount >= 3,
        lastPracticedAt: new Date().toISOString(),
      },
    },
  };
}

export function toggleMastered(stats: UserStats, char: string): UserStats {
  const current = getProgressEntry(stats, char);
  return {
    ...stats,
    progressByChar: {
      ...stats.progressByChar,
      [char]: {
        ...current,
        mastered: !current.mastered,
      },
    },
  };
}

export function toggleFavorite(stats: UserStats, char: string): UserStats {
  const current = getProgressEntry(stats, char);
  return {
    ...stats,
    progressByChar: {
      ...stats.progressByChar,
      [char]: {
        ...current,
        favorite: !current.favorite,
      },
    },
  };
}

export function recordQuizResult(stats: UserStats, char: string, isCorrect: boolean): UserStats {
  const base = withUpdatedStreak(stats);
  const current = getProgressEntry(base, char);
  return {
    ...base,
    totalQuizzesCompleted: base.totalQuizzesCompleted + 1,
    progressByChar: {
      ...base.progressByChar,
      [char]: {
        ...current,
        quizCorrect: current.quizCorrect + (isCorrect ? 1 : 0),
        lastPracticedAt: new Date().toISOString(),
      },
    },
  };
}

export function upsertCustomChar(stats: UserStats, entry: HanziEntry): UserStats {
  const filtered = stats.customChars.filter((c) => c.char !== entry.char);
  return {
    ...stats,
    customChars: [entry, ...filtered],
  };
}

export function removeCustomChar(stats: UserStats, char: string): UserStats {
  return {
    ...stats,
    customChars: stats.customChars.filter((c) => c.char !== char),
  };
}

export function resetAllStats(): UserStats {
  saveUserStats(DEFAULT_STATS);
  return DEFAULT_STATS;
}
