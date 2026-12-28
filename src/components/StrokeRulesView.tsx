import { useEffect, useRef, useState } from 'react';
import HanziWriter from 'hanzi-writer';
import { PenTool, Play } from 'lucide-react';
import { BASIC_STROKES, STROKE_ORDER_RULES } from '../data/strokeRules';
import { hanziCharDataLoader } from '../utils/hanziData';
import { GridOverlay } from './GridOverlay';

interface StrokeRulesViewProps {
  onOpenInWriter: (char: string) => void;
}

export function StrokeRulesView({ onOpenInWriter }: StrokeRulesViewProps) {
  const previewHostRef = useRef<HTMLDivElement | null>(null);
  const writerRef = useRef<HanziWriter | null>(null);
  const [previewChar, setPreviewChar] = useState('你');

  useEffect(() => {
    const host = previewHostRef.current;
    if (!host) return;
    host.innerHTML = '';

    const writer = HanziWriter.create(host, previewChar, {
      width: 170,
      height: 170,
      padding: 12,
      showOutline: true,
      showCharacter: false,
      strokeAnimationSpeed: 1,
      delayBetweenStrokes: 450,
      strokeColor: '#1c1917',
      radicalColor: '#991b1b',
      outlineColor: '#d6d3d1',
      charDataLoader: hanziCharDataLoader,
      onLoadCharDataSuccess: () => {
        writer.animateCharacter();
      },
    });
    writerRef.current = writer;

    return () => {
      try {
        writer.pauseAnimation();
      } catch {
        // Ignore cleanup errors
      }
      host.innerHTML = '';
    };
  }, [previewChar]);

  return (
    <div className="rules-wrap">
      <div className="rules-hero">
        <div className="rules-hero-text">
          <h2>Reglas del Orden de Trazos (笔顺 Bǐshùn)</h2>
          <p>
            Escribir los caracteres chinos en el orden correcto hace que tus trazos salgan
            proporcionados, facilita recordarlos de memoria y permite que las apps de
            reconocimiento te entiendan sin errores. Toca cualquier carácter de ejemplo para
            ver su animación o practicarlo.
          </p>
        </div>

        <div className="rules-preview-box">
          <div className="rules-preview-stage">
            <GridOverlay styleType="mizige" />
            <div ref={previewHostRef} style={{ width: 170, height: 170 }} />
          </div>
          <div className="rules-preview-actions">
            <button
              type="button"
              className="btn-soft btn-xs"
              onClick={() => writerRef.current?.animateCharacter()}
            >
              <Play size={14} />
              <span>Repetir "{previewChar}"</span>
            </button>
            <button
              type="button"
              className="btn-primary btn-xs"
              onClick={() => onOpenInWriter(previewChar)}
            >
              <PenTool size={14} />
              <span>Practicar</span>
            </button>
          </div>
        </div>
      </div>

      <section className="rules-section">
        <h3>1. Los 8 Trazos Fundamentales</h3>
        <div className="basic-strokes-grid">
          {BASIC_STROKES.map((st) => (
            <div key={st.id} className="basic-stroke-card">
              <svg viewBox="0 0 100 100" className="basic-stroke-svg" aria-hidden="true">
                <line
                  x1="50"
                  y1="8"
                  x2="50"
                  y2="92"
                  stroke="rgba(185,28,28,0.16)"
                  strokeDasharray="4 4"
                />
                <line
                  x1="8"
                  y1="50"
                  x2="92"
                  y2="50"
                  stroke="rgba(185,28,28,0.16)"
                  strokeDasharray="4 4"
                />
                <path
                  d={st.svgPath}
                  fill="none"
                  stroke="#1c1917"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <div className="basic-stroke-info">
                <div className="basic-stroke-title">
                  <span className="basic-stroke-hanzi">{st.chinese}</span>
                  <strong>{st.nameEs}</strong>
                </div>
                <p>{st.direction}</p>
                <button
                  type="button"
                  className="chip-btn"
                  onClick={() => setPreviewChar(st.exampleChar)}
                >
                  Ver en "{st.exampleChar}"
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rules-section">
        <h3>2. Las 8 Reglas de Oro</h3>
        <div className="rules-cards-grid">
          {STROKE_ORDER_RULES.map((rule) => (
            <article key={rule.id} className="rule-card">
              <div className="rule-card-head">
                <span className="rule-number">{rule.order}</span>
                <div>
                  <h4>{rule.title}</h4>
                  <span className="rule-chinese">{rule.chineseName}</span>
                </div>
              </div>
              <p className="rule-summary">{rule.summary}</p>
              <p className="rule-explanation">{rule.explanation}</p>
              <div className="rule-examples">
                <span>Ejemplos:</span>
                {rule.exampleChars.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    className={`seq-char-pill ${previewChar === ch ? 'is-active' : ''}`}
                    onClick={() => setPreviewChar(ch)}
                  >
                    {ch}
                  </button>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
