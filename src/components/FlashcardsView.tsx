import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  PenTool,
  RotateCw,
  Shuffle,
  Volume2,
} from 'lucide-react';
import type { HanziEntry, HanziLevel, UserStats } from '../types';
import { TONE_META, entryMatchesLevel } from '../utils/hanziData';
import { speakMandarin } from '../utils/speech';

type DeckFilter = 'Todos' | HanziLevel | 'Por repasar' | 'Favoritos';

interface FlashcardsViewProps {
  characters: HanziEntry[];
  stats: UserStats;
  onToggleMastered: (char: string) => void;
  onOpenInWriter: (char: string) => void;
}

const DECK_OPTIONS: DeckFilter[] = [
  'Todos',
  'Radicales',
  'HSK 1',
  'HSK 2',
  'HSK 3',
  'Por repasar',
  'Favoritos',
];

export function FlashcardsView({
  characters,
  stats,
  onToggleMastered,
  onOpenInWriter,
}: FlashcardsViewProps) {
  const [deckFilter, setDeckFilter] = useState<DeckFilter>('HSK 1');
  const [cumulativePdf, setCumulativePdf] = useState(true);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showPinyinFront, setShowPinyinFront] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);

  const deck = useMemo(() => {
    const base = characters.filter((item) => {
      const prog = stats.progressByChar[item.char];
      if (deckFilter === 'Todos') return true;
      if (deckFilter === 'Por repasar') return !prog?.mastered;
      if (deckFilter === 'Favoritos') return Boolean(prog?.favorite);
      return entryMatchesLevel(item, deckFilter, cumulativePdf);
    });

    if (shuffleSeed === 0) return base;
    const copy = [...base];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = (i * 7 + shuffleSeed * 13) % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [characters, deckFilter, cumulativePdf, shuffleSeed, stats.progressByChar]);

  useEffect(() => {
    setIndex(0);
    setFlipped(false);
  }, [deckFilter, cumulativePdf, shuffleSeed]);

  const safeIndex = deck.length > 0 ? Math.min(index, deck.length - 1) : 0;
  const current = deck[safeIndex];

  const goNext = () => {
    if (deck.length === 0) return;
    setFlipped(false);
    setIndex((i) => (i + 1) % deck.length);
  };

  const goPrev = () => {
    if (deck.length === 0) return;
    setFlipped(false);
    setIndex((i) => (i - 1 + deck.length) % deck.length);
  };

  const handleMarkAndNext = () => {
    if (!current) return;
    const isAlreadyMastered = Boolean(stats.progressByChar[current.char]?.mastered);
    if (!isAlreadyMastered) {
      onToggleMastered(current.char);
    }
    goNext();
  };

  return (
    <div className="flashcards-wrap">
      <div className="flashcards-controls">
        <div className="filter-pills-scroll">
          {DECK_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              className={`filter-pill ${deckFilter === opt ? 'is-active' : ''}`}
              onClick={() => setDeckFilter(opt)}
            >
              {opt}
            </button>
          ))}
        </div>

        <div className="flashcards-toggles">
          {(deckFilter === 'HSK 2' || deckFilter === 'HSK 3') && (
            <button
              type="button"
              className={`btn-soft ${!cumulativePdf ? 'is-selected' : ''}`}
              onClick={() => setCumulativePdf((v) => !v)}
            >
              <span>{cumulativePdf ? 'PDF completo' : 'Solo nuevos'}</span>
            </button>
          )}
          <button
            type="button"
            className={`btn-soft ${showPinyinFront ? 'is-selected' : ''}`}
            onClick={() => setShowPinyinFront((v) => !v)}
          >
            {showPinyinFront ? <Eye size={16} /> : <EyeOff size={16} />}
            <span>Pinyin al frente</span>
          </button>
          <button
            type="button"
            className="btn-soft"
            onClick={() => setShuffleSeed((s) => s + 1)}
          >
            <Shuffle size={16} />
            <span>Barajar</span>
          </button>
        </div>
      </div>

      {!current ? (
        <div className="empty-state">
          <p>No quedan tarjetas en este mazo. ¡Prueba otro nivel!</p>
        </div>
      ) : (
        <div className="flashcard-stage">
          <div className="flashcard-counter">
            Tarjeta <strong>{safeIndex + 1}</strong> de {deck.length} ·{' '}
            <span>{current.level}</span>
          </div>

          <div
            className={`flashcard-3d ${flipped ? 'is-flipped' : ''}`}
            onClick={() => setFlipped((f) => !f)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setFlipped((f) => !f);
              }
            }}
            aria-label="Voltear tarjeta"
          >
            {/* Front */}
            <div className="flashcard-face flashcard-front">
              <div className="flashcard-face-top">
                <span className="level-pill">{current.level}</span>
                <button
                  type="button"
                  className="btn-icon"
                  onClick={(e) => {
                    e.stopPropagation();
                    speakMandarin(current.char, 0.9);
                  }}
                  aria-label="Escuchar pronunciación"
                >
                  <Volume2 size={20} />
                </button>
              </div>

              <div className="flashcard-glyph">{current.char}</div>

              {showPinyinFront && (
                <div className={`flashcard-pinyin ${TONE_META[current.tone].textClass}`}>
                  {current.pinyin}
                </div>
              )}

              <div className="flashcard-tap-hint">
                <RotateCw size={14} />
                <span>Toca la tarjeta para ver significado y trazos</span>
              </div>
            </div>

            {/* Back */}
            <div className="flashcard-face flashcard-back">
              <div className="flashcard-back-header">
                <span className="flashcard-back-glyph">{current.char}</span>
                <div>
                  <div className={`flashcard-pinyin ${TONE_META[current.tone].textClass}`}>
                    {current.pinyin}
                  </div>
                  <span className={TONE_META[current.tone].badgeClass}>
                    {TONE_META[current.tone].label}
                  </span>
                </div>
              </div>

              <div className="flashcard-meaning">{current.meaning}</div>

              <div className="flashcard-meta-line">
                Radical: <strong>{current.radical}</strong> ·{' '}
                <strong>{current.strokes}</strong> trazos
              </div>

              <p className="flashcard-tip">{current.tip}</p>

              {current.examples[0] && (
                <div className="flashcard-example">
                  <strong>{current.examples[0].hanzi}</strong> ({current.examples[0].pinyin})
                  — {current.examples[0].meaning}
                </div>
              )}
            </div>
          </div>

          <div className="flashcard-actions">
            <button type="button" className="btn-icon" onClick={goPrev} aria-label="Anterior">
              <ChevronLeft size={22} />
            </button>

            <button
              type="button"
              className="btn-soft"
              onClick={() => onOpenInWriter(current.char)}
            >
              <PenTool size={16} />
              <span>Escribir</span>
            </button>

            <button
              type="button"
              className={`btn-soft ${
                stats.progressByChar[current.char]?.mastered ? 'is-mastered' : ''
              }`}
              onClick={() => onToggleMastered(current.char)}
            >
              <CheckCircle2 size={16} />
              <span>
                {stats.progressByChar[current.char]?.mastered ? 'Dominado' : 'Repasar'}
              </span>
            </button>

            <button type="button" className="btn-primary" onClick={handleMarkAndNext}>
              <span>Lo sé · Siguiente</span>
            </button>

            <button type="button" className="btn-icon" onClick={goNext} aria-label="Siguiente">
              <ChevronRight size={22} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
