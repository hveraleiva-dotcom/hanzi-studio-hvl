import type { CharacterJson } from 'hanzi-writer';
import type { HanziEntry, HanziLevel, ToneNumber } from '../types';

export function firstHskLevel(entry: HanziEntry): HanziLevel | null {
  const levels = entry.levels ?? [entry.level];
  if (levels.includes('HSK 1')) return 'HSK 1';
  if (levels.includes('HSK 2')) return 'HSK 2';
  if (levels.includes('HSK 3')) return 'HSK 3';
  return null;
}

export function entryMatchesLevel(
  entry: HanziEntry,
  level: HanziLevel,
  cumulative = true,
): boolean {
  if (level === 'Personalizado') return entry.level === 'Personalizado';
  if (level === 'Radicales') {
    return entry.levels ? entry.levels.includes('Radicales') : entry.level === 'Radicales';
  }
  if (!cumulative) {
    return firstHskLevel(entry) === level;
  }
  return entry.levels ? entry.levels.includes(level) : entry.level === level;
}

const memoryCache = new Map<string, CharacterJson>();

export async function loadCharacterStrokeData(char: string): Promise<CharacterJson> {
  const existing = memoryCache.get(char);
  if (existing) return existing;

  const encoded = encodeURIComponent(char);
  const localUrl = `${import.meta.env.BASE_URL}hanzi-data/${encoded}.json`;
  try {
    const res = await fetch(localUrl);
    if (res.ok) {
      const data = (await res.json()) as CharacterJson;
      memoryCache.set(char, data);
      return data;
    }
  } catch {
    // Fallback to CDN below if offline/missing locally
  }

  const cdnUrl = `https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0/${encoded}.json`;
  const cdnRes = await fetch(cdnUrl);
  if (!cdnRes.ok) {
    throw new Error(`No se encontraron datos de trazos para "${char}".`);
  }
  const data = (await cdnRes.json()) as CharacterJson;
  memoryCache.set(char, data);
  return data;
}

export function hanziCharDataLoader(
  char: string,
  onLoad: (data: CharacterJson) => void,
  onError: (err?: unknown) => void,
) {
  loadCharacterStrokeData(char).then(onLoad).catch(onError);
}

export function isCjkChar(char: string): boolean {
  return /^[\u4e00-\u9fff]$/.test(char);
}

export function extractCjkChars(input: string): string[] {
  const matches = input.match(/[\u4e00-\u9fff]/g);
  return matches ? Array.from(new Set(matches)) : [];
}

export function extractCjkSequence(input: string): string[] {
  const matches = input.match(/[\u4e00-\u9fff]/g);
  return matches ?? [];
}

export const TONE_META: Record<
  ToneNumber,
  { label: string; contour: string; badgeClass: string; textClass: string }
> = {
  1: {
    label: '1.º tono (alto y plano)',
    contour: 'ˉ 55',
    badgeClass: 'tone-badge tone-1',
    textClass: 'tone-text-1',
  },
  2: {
    label: '2.º tono (ascendente)',
    contour: 'ˊ 35',
    badgeClass: 'tone-badge tone-2',
    textClass: 'tone-text-2',
  },
  3: {
    label: '3.º tono (bajo y ascendente)',
    contour: 'ˇ 214',
    badgeClass: 'tone-badge tone-3',
    textClass: 'tone-text-3',
  },
  4: {
    label: '4.º tono (descendente firme)',
    contour: 'ˋ 51',
    badgeClass: 'tone-badge tone-4',
    textClass: 'tone-text-4',
  },
  5: {
    label: 'Tono neutro (ligero)',
    contour: '· suave',
    badgeClass: 'tone-badge tone-5',
    textClass: 'tone-text-5',
  },
};
