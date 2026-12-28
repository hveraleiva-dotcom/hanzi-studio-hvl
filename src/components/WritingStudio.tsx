import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import HanziWriter, { type CharacterJson } from 'hanzi-writer';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Heart,
  Lightbulb,
  PenTool,
  Play,
  Repeat,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type { GridStyle, HanziEntry } from '../types';
import {
  TONE_META,
  extractCjkSequence,
  hanziCharDataLoader,
  loadCharacterStrokeData,
} from '../utils/hanziData';
import { speakMandarin } from '../utils/speech';
import { FreehandCanvas } from './FreehandCanvas';
import { GridOverlay } from './GridOverlay';
import { StrokeSequenceStrip } from './StrokeSequenceStrip';

type PracticeMode = 'animate' | 'guided' | 'freehand';
type SpeedOption = 0.6 | 1 | 1.7;

interface WritingStudioProps {
  char: string;
  entry: HanziEntry | null;
  wordSequence: string[];
  isMastered: boolean;
  isFavorite: boolean;
  practicedCount: number;
  onSelectChar: (char: string) => void;
  onSelectWord: (word: string) => void;
  onToggleMastered: (char: string) => void;
  onToggleFavorite: (char: string) => void;
  onPracticeComplete: (char: string, strokesCount: number) => void;
  onSpeechWarning?: () => void;
}

export function WritingStudio({
  char,
  entry,
  wordSequence,
  isMastered,
  isFavorite,
  practicedCount,
  onSelectChar,
  onSelectWord,
  onToggleMastered,
  onToggleFavorite,
  onPracticeComplete,
  onSpeechWarning,
}: WritingStudioProps) {
  const writerHostRef = useRef<HTMLDivElement | null>(null);
  const writerRef = useRef<HanziWriter | null>(null);

  const [mode, setMode] = useState<PracticeMode>('guided');
  const [gridStyle, setGridStyle] = useState<GridStyle>('mizige');
  const [speed, setSpeed] = useState<SpeedOption>(1);
  const [showOutline, setShowOutline] = useState(true);
  const [isLooping, setIsLooping] = useState(false);

  const [strokeData, setStrokeData] = useState<CharacterJson | null>(null);
  const [activeStep, setActiveStep] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [quizStrokeIndex, setQuizStrokeIndex] = useState(0);
  const [quizMistakes, setQuizMistakes] = useState(0);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const [canvasSize, setCanvasSize] = useState(290);

  // Adapt HanziWriter size cleanly to phone / tablet screen
  useEffect(() => {
    const updateSize = () => {
      const vw = window.innerWidth;
      if (vw < 400) setCanvasSize(256);
      else if (vw < 768) setCanvasSize(296);
      else setCanvasSize(330);
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Load SVG stroke data for the step-by-step strip
  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    setStrokeData(null);
    setActiveStep(0);
    setQuizStrokeIndex(0);
    setQuizMistakes(0);
    setQuizCompleted(false);
    setFeedbackMsg(null);

    loadCharacterStrokeData(char)
      .then((data) => {
        if (!cancelled) setStrokeData(data);
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError(
            `No se pudieron cargar los trazos automáticos para "${char}". Puedes usar el modo Caligrafía Libre.`,
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [char]);

  const startGuidedQuiz = useCallback(
    (writer: HanziWriter, totalStrokes: number) => {
      setQuizStrokeIndex(0);
      setQuizMistakes(0);
      setQuizCompleted(false);
      setActiveStep(0);
      setFeedbackMsg('Dibuja el trazo 1 siguiendo el orden.');

      writer.quiz({
        leniency: 1.2,
        showHintAfterMisses: 2,
        highlightOnComplete: true,
        acceptBackwardsStrokes: false,
        onCorrectStroke: (data) => {
          const nextIdx = data.strokeNum + 1;
          setQuizStrokeIndex(nextIdx);
          setActiveStep(Math.min(nextIdx, Math.max(0, totalStrokes - 1)));
          setFeedbackMsg(
            data.strokesRemaining > 0
              ? `¡Bien! Siguiente: trazo ${nextIdx + 1} de ${totalStrokes}.`
              : null,
          );
        },
        onMistake: (data) => {
          setQuizMistakes(data.totalMistakes);
          setFeedbackMsg(
            data.isBackwards
              ? 'Dirección invertida: intenta trazar en el sentido correcto.'
              : 'Revisa el orden o la dirección del trazo (aparecerá una pista al 2.º intento).',
          );
        },
        onComplete: (summary) => {
          setQuizCompleted(true);
          setQuizMistakes(summary.totalMistakes);
          setFeedbackMsg(
            summary.totalMistakes === 0
              ? '¡Perfecto! Todos los trazos en el orden exacto.'
              : `¡Completado! (${summary.totalMistakes} ${summary.totalMistakes === 1 ? 'corrección' : 'correcciones'}).`,
          );
          onPracticeComplete(char, totalStrokes);
          speakMandarin(char, 0.9);
        },
      });
    },
    [char, onPracticeComplete],
  );

  // Initialize / update HanziWriter instance when in animate or guided mode
  useEffect(() => {
    const host = writerHostRef.current;
    if (!host || mode === 'freehand') {
      writerRef.current = null;
      return;
    }

    host.innerHTML = '';
    setIsLooping(false);

    const writer = HanziWriter.create(host, char, {
      width: canvasSize,
      height: canvasSize,
      padding: 18,
      showOutline,
      showCharacter: mode === 'animate',
      strokeAnimationSpeed: speed,
      delayBetweenStrokes: speed < 1 ? 750 : 420,
      strokeColor: '#1c1917',
      radicalColor: '#991b1b',
      outlineColor: '#d6d3d1',
      drawingColor: '#1c1917',
      highlightColor: '#dc2626',
      highlightCompleteColor: '#059669',
      drawingWidth: 26,
      strokeFadeDuration: 260,
      charDataLoader: hanziCharDataLoader,
      onLoadCharDataSuccess: (data) => {
        if (mode === 'guided') {
          startGuidedQuiz(writer, data.strokes.length);
        } else {
          setFeedbackMsg(null);
          writer.animateCharacter();
        }
      },
      onLoadCharDataError: () => {
        setLoadError(
          `No hay datos de orden de trazos para "${char}". Usa "Caligrafía Libre".`,
        );
      },
    });

    writerRef.current = writer;

    return () => {
      try {
        writer.cancelQuiz();
        writer.pauseAnimation();
      } catch {
        // Ignore cleanup errors
      }
      writerRef.current = null;
      host.innerHTML = '';
    };
  }, [char, mode, canvasSize, showOutline, speed, startGuidedQuiz]);

  const handleAnimateAll = () => {
    const writer = writerRef.current;
    if (!writer) return;
    setIsLooping(false);
    setActiveStep(0);
    writer.animateCharacter();
  };

  const handleToggleLoop = () => {
    const writer = writerRef.current;
    if (!writer) return;
    if (isLooping) {
      writer.pauseAnimation();
      setIsLooping(false);
    } else {
      setIsLooping(true);
      writer.loopCharacterAnimation();
    }
  };

  const handleStep = (stepIndex: number) => {
    if (!strokeData) return;
    const clamped = Math.max(0, Math.min(strokeData.strokes.length - 1, stepIndex));
    setActiveStep(clamped);

    const writer = writerRef.current;
    if (!writer) return;
    setIsLooping(false);
    if (mode === 'animate') {
      writer.animateStroke(clamped);
    } else if (mode === 'guided') {
      writer.highlightStroke(clamped);
    }
  };

  const handleHintStroke = () => {
    const writer = writerRef.current;
    if (!writer || !strokeData) return;
    const target = Math.min(quizStrokeIndex, strokeData.strokes.length - 1);
    writer.highlightStroke(target);
  };

  const handleResetQuiz = () => {
    const writer = writerRef.current;
    if (!writer || !strokeData) return;
    startGuidedQuiz(writer, strokeData.strokes.length);
  };

  const handleSpeak = (rate: number) => {
    const res = speakMandarin(char, rate);
    if (!res.supported || !res.hasMandarinVoice) {
      onSpeechWarning?.();
    }
  };

  const toneMeta = entry ? TONE_META[entry.tone] : null;
  const totalStrokes = strokeData?.strokes.length ?? entry?.strokes ?? 0;

  const sequenceChars = useMemo(() => {
    if (wordSequence.length > 1) return wordSequence;
    return [char];
  }, [wordSequence, char]);

  return (
    <div className="writing-studio">
      {/* Multi-character word switcher (e.g. 你好 -> 你 | 好) */}
      {sequenceChars.length > 1 && (
        <div className="word-sequence-bar">
          <span className="word-sequence-label">Palabra completa:</span>
          <div className="word-sequence-pills">
            {sequenceChars.map((c, idx) => (
              <button
                key={`${c}-${idx}`}
                type="button"
                onClick={() => onSelectChar(c)}
                className={`seq-char-pill ${c === char ? 'is-active' : ''}`}
              >
                {c}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn-soft btn-xs"
            onClick={() => speakMandarin(sequenceChars.join(''), 0.9)}
          >
            <Volume2 size={14} />
            <span>Palabra</span>
          </button>
        </div>
      )}

      <div className="studio-grid">
        {/* Left/Top: Interactive Drawing & Animation Stage */}
        <section className="studio-canvas-card">
          <div className="mode-tabs" role="tablist" aria-label="Modo de práctica">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'guided'}
              className={`mode-tab ${mode === 'guided' ? 'is-active' : ''}`}
              onClick={() => setMode('guided')}
            >
              <PenTool size={16} />
              <span>Practicar Orden</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'animate'}
              className={`mode-tab ${mode === 'animate' ? 'is-active' : ''}`}
              onClick={() => setMode('animate')}
            >
              <Play size={16} />
              <span>Ver Orden</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'freehand'}
              className={`mode-tab ${mode === 'freehand' ? 'is-active' : ''}`}
              onClick={() => setMode('freehand')}
            >
              <Sparkles size={16} />
              <span>Caligrafía Libre</span>
            </button>
          </div>

          <div className="stage-controls-top">
            <div className="grid-switcher" role="group" aria-label="Cuadrícula">
              <button
                type="button"
                className={`chip-btn ${gridStyle === 'mizige' ? 'is-active' : ''}`}
                onClick={() => setGridStyle('mizige')}
              >
                米字格
              </button>
              <button
                type="button"
                className={`chip-btn ${gridStyle === 'tianzige' ? 'is-active' : ''}`}
                onClick={() => setGridStyle('tianzige')}
              >
                田字格
              </button>
              <button
                type="button"
                className={`chip-btn ${gridStyle === 'none' ? 'is-active' : ''}`}
                onClick={() => setGridStyle('none')}
              >
                Lisa
              </button>
            </div>

            {mode !== 'freehand' && (
              <div className="stage-mini-actions">
                <button
                  type="button"
                  className={`chip-btn ${showOutline ? 'is-active' : ''}`}
                  onClick={() => setShowOutline((v) => !v)}
                  title="Mostrar u ocultar silueta guía"
                >
                  {showOutline ? <Eye size={14} /> : <EyeOff size={14} />}
                  <span>Silueta</span>
                </button>
              </div>
            )}
          </div>

          {mode === 'freehand' ? (
            <FreehandCanvas
              char={char}
              gridStyle={gridStyle}
              onStrokeDrawn={() => {
                // Count gentle freehand engagement if desired
              }}
            />
          ) : (
            <>
              <div className="writer-stage-wrap">
                <div
                  className="canvas-stage writer-stage"
                  style={{ width: canvasSize, height: canvasSize }}
                >
                  <GridOverlay styleType={gridStyle} />
                  <div
                    ref={writerHostRef}
                    className="hanzi-writer-host"
                    style={{ width: canvasSize, height: canvasSize }}
                  />
                </div>
              </div>

              {loadError && <div className="alert-banner">{loadError}</div>}

              {feedbackMsg && (
                <div
                  className={`feedback-pill ${quizCompleted ? 'is-success' : ''}`}
                >
                  {feedbackMsg}
                </div>
              )}

              {mode === 'animate' ? (
                <div className="studio-actions-row">
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={handleAnimateAll}
                  >
                    <Play size={16} />
                    <span>Animar todo</span>
                  </button>
                  <button
                    type="button"
                    className={`btn-soft ${isLooping ? 'is-selected' : ''}`}
                    onClick={handleToggleLoop}
                  >
                    <Repeat size={16} />
                    <span>{isLooping ? 'Detener bucle' : 'Bucle'}</span>
                  </button>
                  <div className="step-nav">
                    <button
                      type="button"
                      className="btn-icon"
                      onClick={() => handleStep(activeStep - 1)}
                      disabled={activeStep <= 0}
                      aria-label="Trazo anterior"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <span className="step-counter">
                      {totalStrokes > 0 ? `${activeStep + 1} / ${totalStrokes}` : '—'}
                    </span>
                    <button
                      type="button"
                      className="btn-icon"
                      onClick={() => handleStep(activeStep + 1)}
                      disabled={totalStrokes === 0 || activeStep >= totalStrokes - 1}
                      aria-label="Siguiente trazo"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                  <div className="speed-group" role="group" aria-label="Velocidad">
                    {([
                      [0.6, 'Lento'],
                      [1, 'Normal'],
                      [1.7, 'Rápido'],
                    ] as const).map(([val, label]) => (
                      <button
                        key={label}
                        type="button"
                        className={`chip-btn ${speed === val ? 'is-active' : ''}`}
                        onClick={() => setSpeed(val)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="studio-actions-row">
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={handleResetQuiz}
                  >
                    <RotateCcw size={16} />
                    <span>{quizCompleted ? 'Practicar de nuevo' : 'Reiniciar'}</span>
                  </button>
                  <button
                    type="button"
                    className="btn-soft"
                    onClick={handleHintStroke}
                    disabled={quizCompleted || !strokeData}
                  >
                    <Lightbulb size={16} />
                    <span>Ver trazo actual</span>
                  </button>
                  <div className="quiz-progress-badge">
                    Trazos: <strong>{Math.min(quizStrokeIndex, totalStrokes)}</strong> /{' '}
                    {totalStrokes}
                    {quizMistakes > 0 && (
                      <span className="mistakes-tag"> · {quizMistakes} err.</span>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          <StrokeSequenceStrip
            data={strokeData}
            activeStep={activeStep}
            onSelectStep={handleStep}
          />
        </section>

        {/* Right/Bottom: Phonetics, Meaning, Mnemonics & Examples */}
        <aside className="studio-info-card">
          <div className="char-hero-row">
            <div className="char-hero-glyph">{char}</div>
            <div className="char-hero-meta">
              <div className="char-hero-top">
                <span className={`pinyin-hero ${toneMeta?.textClass ?? ''}`}>
                  {entry ? entry.pinyin : 'Carácter personalizado'}
                </span>
                {entry && <span className="level-pill">{entry.level}</span>}
              </div>

              {toneMeta && (
                <span className={toneMeta.badgeClass}>
                  {toneMeta.label} · {toneMeta.contour}
                </span>
              )}

              <p className="char-meaning-hero">
                {entry
                  ? entry.meaning
                  : 'Carácter añadido manualmente para practicar trazos y pronunciación.'}
              </p>
            </div>
          </div>

          <div className="audio-and-status-row">
            <button
              type="button"
              className="btn-audio"
              onClick={() => handleSpeak(0.95)}
            >
              <Volume2 size={18} />
              <span>Escuchar</span>
            </button>
            <button
              type="button"
              className="btn-soft"
              onClick={() => handleSpeak(0.55)}
            >
              <span>Lento 0.5x</span>
            </button>
            <button
              type="button"
              className={`btn-soft ${isMastered ? 'is-mastered' : ''}`}
              onClick={() => onToggleMastered(char)}
            >
              <CheckCircle2 size={16} />
              <span>{isMastered ? 'Dominado' : 'Marcar dominado'}</span>
            </button>
            <button
              type="button"
              className={`btn-icon ${isFavorite ? 'is-fav' : ''}`}
              onClick={() => onToggleFavorite(char)}
              aria-label="Favorito"
              title="Guardar en favoritos"
            >
              <Heart size={18} fill={isFavorite ? 'currentColor' : 'none'} />
            </button>
          </div>

          <div className="specs-grid">
            <div className="spec-box">
              <span className="spec-label">Trazos</span>
              <strong className="spec-value">{totalStrokes || '—'}</strong>
            </div>
            <div className="spec-box">
              <span className="spec-label">Radical</span>
              <strong className="spec-value">{entry?.radical ?? '—'}</strong>
            </div>
            <div className="spec-box">
              <span className="spec-label">Prácticas</span>
              <strong className="spec-value">{practicedCount}</strong>
            </div>
          </div>

          {entry?.tip && (
            <div className="tip-box">
              <div className="tip-title">
                <Lightbulb size={16} />
                <span>Cómo recordarlo y trazarlo</span>
              </div>
              <p>{entry.tip}</p>
            </div>
          )}

          {entry && entry.examples.length > 0 && (
            <div className="examples-box">
              <div className="examples-title">Palabras y uso real</div>
              <div className="examples-list">
                {entry.examples.map((ex) => {
                  const charsInEx = extractCjkSequence(ex.hanzi);
                  return (
                    <div key={ex.hanzi} className="example-row">
                      <button
                        type="button"
                        className="example-main-btn"
                        onClick={() => onSelectWord(ex.hanzi)}
                        title="Practicar los caracteres de esta palabra"
                      >
                        <span className="example-hanzi">{ex.hanzi}</span>
                        <span className="example-pinyin">{ex.pinyin}</span>
                        <span className="example-meaning">{ex.meaning}</span>
                      </button>
                      <button
                        type="button"
                        className="btn-icon"
                        onClick={() => speakMandarin(ex.hanzi, 0.85)}
                        aria-label={`Escuchar ${ex.hanzi}`}
                      >
                        <Volume2 size={16} />
                      </button>
                      {charsInEx.length > 1 && (
                        <span className="example-badge">{charsInEx.length} trazables</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
