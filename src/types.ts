export type HanziLevel = 'Radicales' | 'HSK 1' | 'HSK 2' | 'HSK 3' | 'Personalizado';

export type ToneNumber = 1 | 2 | 3 | 4 | 5;

export interface ExampleWord {
  hanzi: string;
  pinyin: string;
  meaning: string;
}

export interface HanziEntry {
  char: string;
  pinyin: string;
  pinyinAscii: string;
  tone: ToneNumber;
  meaning: string;
  level: HanziLevel;
  levels?: HanziLevel[];
  radical: string;
  strokes: number;
  tip: string;
  examples: ExampleWord[];
}

export interface CharacterProgress {
  practicedCount: number;
  quizCorrect: number;
  mastered: boolean;
  favorite: boolean;
  lastPracticedAt?: string;
}

export interface UserStats {
  streakDays: number;
  lastStudyDate: string | null;
  totalStrokesDrawn: number;
  totalQuizzesCompleted: number;
  progressByChar: Record<string, CharacterProgress>;
  customChars: HanziEntry[];
}

export type AppTab = 'learn' | 'write' | 'flashcards' | 'games' | 'rules';

export type GridStyle = 'tianzige' | 'mizige' | 'none';
