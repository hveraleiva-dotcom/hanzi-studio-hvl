import { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, Check, Flame, RefreshCw, Volume2, X } from 'lucide-react';
import type { HanziEntry, HanziLevel, ToneNumber } from '../types';
import { TONE_META, entryMatchesLevel } from '../utils/hanziData';
import { speakMandarin } from '../utils/speech';

type GameKind = 'meaning' | 'tones' | 'memory';
type LevelScope = 'Todos' | Exclude<HanziLevel, 'Personalizado'>;

interface GamesViewProps {
  characters: HanziEntry[];
  onQuizResult: (char: string, isCorrect: boolean) => void;
  onOpenInWriter: (char: string) => void;
}

interface MemoryCard {
  id: string;
  pairKey: string;
  kind: 'hanzi' | 'meaning';
  label: string;
  sublabel?: string;
}

function pickRandom<T>(arr: T[], count: number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

const LEVEL_SCOPES: LevelScope[] = ['Todos', 'Radicales', 'HSK 1', 'HSK 2', 'HSK 3'];

export function GamesView({
  characters,
  onQuizResult,
  onOpenInWriter,
}: GamesViewProps) {
  const [gameKind, setGameKind] = useState<GameKind>('meaning');
  const [scope, setScope] = useState<LevelScope>('HSK 1');

  const pool = useMemo(() => {
    const list = characters.filter(
      (c) =>
        c.level !== 'Personalizado' &&
        (scope === 'Todos' || entryMatchesLevel(c, scope, true)),
    );
    return list.length >= 6 ? list : characters;
  }, [characters, scope]);

  // Quiz state (meaning & tones)
  const [questionTarget, setQuestionTarget] = useState<HanziEntry | null>(null);
  const [meaningOptions, setMeaningOptions] = useState<HanziEntry[]>([]);
  const [selectedChoice, setSelectedChoice] = useState<string | number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);

  // Memory state
  const [memoryCards, setMemoryCards] = useState<MemoryCard[]>([]);
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [matchedKeys, setMatchedKeys] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);

  const buildQuizRound = useCallback(() => {
    if (pool.length < 4) return;
    const [target, ...distractors] = pickRandom(pool, 4);
    const shuffledOptions = pickRandom([target, ...distractors], 4);
    setQuestionTarget(target);
    setMeaningOptions(shuffledOptions);
    setSelectedChoice(null);
  }, [pool]);

  const buildMemoryRound = useCallback(() => {
    const chosen = pickRandom(pool, Math.min(6, pool.length));
    const cards: MemoryCard[] = [];
    for (const item of chosen) {
      cards.push({
        id: `h-${item.char}`,
        pairKey: item.char,
        kind: 'hanzi',
        label: item.char,
      });
      cards.push({
        id: `m-${item.char}`,
        pairKey: item.char,
        kind: 'meaning',
        label: item.pinyin,
        sublabel: item.meaning,
      });
    }
    setMemoryCards(pickRandom(cards, cards.length));
    setPickedIds([]);
    setMatchedKeys([]);
    setMoves(0);
  }, [pool]);

  useEffect(() => {
    if (gameKind === 'memory') {
      buildMemoryRound();
    } else {
      buildQuizRound();
    }
  }, [gameKind, scope, buildQuizRound, buildMemoryRound]);

  const handleMeaningAnswer = (chosenChar: string) => {
    if (!questionTarget || selectedChoice !== null) return;
    setSelectedChoice(chosenChar);
    const isCorrect = chosenChar === questionTarget.char;
    onQuizResult(questionTarget.char, isCorrect);
    if (isCorrect) {
      setScore((s) => s + 10);
      setStreak((st) => st + 1);
      speakMandarin(questionTarget.char, 0.95);
    } else {
      setStreak(0);
    }
  };

  const handleToneAnswer = (tone: ToneNumber) => {
    if (!questionTarget || selectedChoice !== null) return;
    setSelectedChoice(tone);
    const isCorrect = tone === questionTarget.tone;
    onQuizResult(questionTarget.char, isCorrect);
    if (isCorrect) {
      setScore((s) => s + 10);
      setStreak((st) => st + 1);
      speakMandarin(questionTarget.char, 0.85);
    } else {
      setStreak(0);
    }
  };

  const handleMemoryCardTap = (card: MemoryCard) => {
    if (matchedKeys.includes(card.pairKey)) return;
    if (pickedIds.includes(card.id) || pickedIds.length >= 2) return;

    if (card.kind === 'hanzi') {
      speakMandarin(card.label, 0.95);
    }

    const nextPicked = [...pickedIds, card.id];
    setPickedIds(nextPicked);

    if (nextPicked.length === 2) {
      setMoves((m) => m + 1);
      const first = memoryCards.find((c) => c.id === nextPicked[0]);
      const second = memoryCards.find((c) => c.id === nextPicked[1]);
      if (first && second && first.pairKey === second.pairKey) {
        setMatchedKeys((prev) => [...prev, first.pairKey]);
        onQuizResult(first.pairKey, true);
        setScore((s) => s + 15);
        setPickedIds([]);
      } else {
        setTimeout(() => {
          setPickedIds([]);
        }, 650);
      }
    }
  };

  const memoryComplete =
    memoryCards.length > 0 && matchedKeys.length === memoryCards.length / 2;

  return (
    <div className="games-wrap">
      <div className="games-header-bar">
        <div className="mode-tabs" role="tablist" aria-label="Tipo de juego">
          <button
            type="button"
            className={`mode-tab ${gameKind === 'meaning' ? 'is-active' : ''}`}
            onClick={() => setGameKind('meaning')}
          >
            Reconocimiento
          </button>
          <button
            type="button"
            className={`mode-tab ${gameKind === 'tones' ? 'is-active' : ''}`}
            onClick={() => setGameKind('tones')}
          >
            Tonos Pinyin
          </button>
          <button
            type="button"
            className={`mode-tab ${gameKind === 'memory' ? 'is-active' : ''}`}
            onClick={() => setGameKind('memory')}
          >
            Emparejar
          </button>
        </div>

        <div className="game-scoreboard">
          <span className="score-pill">
            <Award size={15} />
            <strong>{score}</strong> pts
          </span>
          <span className="score-pill">
            <Flame size={15} />
            Racha: <strong>{streak}</strong>
          </span>
        </div>
      </div>

      <div className="filter-pills-scroll">
        {LEVEL_SCOPES.map((lv) => (
          <button
            key={lv}
            type="button"
            className={`filter-pill ${scope === lv ? 'is-active' : ''}`}
            onClick={() => setScope(lv)}
          >
            {lv}
          </button>
        ))}
      </div>

      {gameKind === 'meaning' && questionTarget && (
        <div className="quiz-card">
          <div className="quiz-prompt-label">¿Qué significa este carácter?</div>
          <div className="quiz-glyph-row">
            <span className="quiz-glyph">{questionTarget.char}</span>
            <button
              type="button"
              className="btn-audio"
              onClick={() => speakMandarin(questionTarget.char, 0.9)}
            >
              <Volume2 size={18} />
              <span>Escuchar</span>
            </button>
          </div>

          <div className="quiz-options-grid">
            {meaningOptions.map((opt) => {
              const answered = selectedChoice !== null;
              const isChosen = selectedChoice === opt.char;
              const isRight = opt.char === questionTarget.char;
              let cls = 'quiz-option-btn';
              if (answered && isRight) cls += ' is-correct';
              else if (answered && isChosen && !isRight) cls += ' is-wrong';

              return (
                <button
                  key={opt.char}
                  type="button"
                  className={cls}
                  disabled={answered}
                  onClick={() => handleMeaningAnswer(opt.char)}
                >
                  <span className="quiz-opt-meaning">{opt.meaning}</span>
                  {answered && <span className="quiz-opt-pinyin">{opt.pinyin}</span>}
                </button>
              );
            })}
          </div>

          {selectedChoice !== null && (
            <div className="quiz-next-row">
              <button
                type="button"
                className="btn-soft"
                onClick={() => onOpenInWriter(questionTarget.char)}
              >
                Practicar trazos de "{questionTarget.char}"
              </button>
              <button type="button" className="btn-primary" onClick={buildQuizRound}>
                Siguiente pregunta
              </button>
            </div>
          )}
        </div>
      )}

      {gameKind === 'tones' && questionTarget && (
        <div className="quiz-card">
          <div className="quiz-prompt-label">
            Escucha o recuerda la pronunciación: ¿qué tono tiene?
          </div>
          <div className="quiz-glyph-row">
            <span className="quiz-glyph">{questionTarget.char}</span>
            <div className="tone-quiz-clue">
              <span className="tone-clue-base">{questionTarget.pinyinAscii}</span>
              <span className="tone-clue-meaning">{questionTarget.meaning}</span>
            </div>
            <button
              type="button"
              className="btn-audio"
              onClick={() => speakMandarin(questionTarget.char, 0.75)}
            >
              <Volume2 size={18} />
              <span>Escuchar</span>
            </button>
          </div>

          <div className="tone-options-grid">
            {([1, 2, 3, 4, 5] as ToneNumber[]).map((toneNum) => {
              const meta = TONE_META[toneNum];
              const answered = selectedChoice !== null;
              const isChosen = selectedChoice === toneNum;
              const isRight = toneNum === questionTarget.tone;
              let cls = 'quiz-option-btn';
              if (answered && isRight) cls += ' is-correct';
              else if (answered && isChosen && !isRight) cls += ' is-wrong';

              return (
                <button
                  key={toneNum}
                  type="button"
                  className={cls}
                  disabled={answered}
                  onClick={() => handleToneAnswer(toneNum)}
                >
                  <span className={meta.badgeClass}>{meta.contour}</span>
                  <span className="quiz-opt-meaning">{meta.label}</span>
                </button>
              );
            })}
          </div>

          {selectedChoice !== null && (
            <div className="quiz-next-row">
              <span className="tone-reveal">
                Pronunciación correcta: <strong>{questionTarget.pinyin}</strong>
              </span>
              <button type="button" className="btn-primary" onClick={buildQuizRound}>
                Siguiente
              </button>
            </div>
          )}
        </div>
      )}

      {gameKind === 'memory' && (
        <div className="memory-section">
          <div className="memory-bar">
            <span>
              Empareja cada <strong>Hanzi</strong> con su <strong>Pinyin y significado</strong>.
              Movimientos: <strong>{moves}</strong>
            </span>
            <button type="button" className="btn-soft" onClick={buildMemoryRound}>
              <RefreshCw size={15} />
              <span>Nuevo tablero</span>
            </button>
          </div>

          {memoryComplete && (
            <div className="feedback-pill is-success">
              ¡Excelente! Completaste los 6 pares en {moves} movimientos.
            </div>
          )}

          <div className="memory-grid">
            {memoryCards.map((card) => {
              const isMatched = matchedKeys.includes(card.pairKey);
              const isPicked = pickedIds.includes(card.id);
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => handleMemoryCardTap(card)}
                  disabled={isMatched}
                  className={`memory-card ${card.kind === 'hanzi' ? 'is-hanzi' : 'is-meaning'} ${
                    isPicked ? 'is-picked' : ''
                  } ${isMatched ? 'is-matched' : ''}`}
                >
                  <span className="memory-main">{card.label}</span>
                  {card.sublabel && <span className="memory-sub">{card.sublabel}</span>}
                  {isMatched && (
                    <span className="memory-check">
                      <Check size={14} />
                    </span>
                  )}
                  {!isMatched && isPicked && pickedIds.length === 2 && (
                    <span className="memory-x">
                      <X size={14} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
