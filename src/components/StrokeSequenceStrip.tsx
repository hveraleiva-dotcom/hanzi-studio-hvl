import type { CharacterJson } from 'hanzi-writer';

interface StrokeSequenceStripProps {
  data: CharacterJson | null;
  activeStep: number;
  onSelectStep: (stepIndex: number) => void;
}

export function StrokeSequenceStrip({
  data,
  activeStep,
  onSelectStep,
}: StrokeSequenceStripProps) {
  if (!data || !data.strokes.length) return null;

  return (
    <div className="stroke-strip-wrap">
      <div className="stroke-strip-header">
        <span className="stroke-strip-title">
          Orden paso a paso ({data.strokes.length}{' '}
          {data.strokes.length === 1 ? 'trazo' : 'trazos'})
        </span>
        <span className="stroke-strip-hint">Toca un paso para verlo</span>
      </div>
      <div className="stroke-strip" role="list">
        {data.strokes.map((_, stepIdx) => {
          const isSelected = activeStep === stepIdx;
          const startPoint = data.medians[stepIdx]?.[0];

          return (
            <button
              key={stepIdx}
              type="button"
              onClick={() => onSelectStep(stepIdx)}
              className={`stroke-step-card ${isSelected ? 'is-active' : ''}`}
              title={`Trazo ${stepIdx + 1}`}
            >
              <span className="stroke-step-num">{stepIdx + 1}</span>
              <svg viewBox="0 0 1024 1024" className="stroke-step-svg" aria-hidden="true">
                <line
                  x1="512"
                  y1="40"
                  x2="512"
                  y2="984"
                  stroke="rgba(185,28,28,0.12)"
                  strokeWidth="16"
                  strokeDasharray="28 28"
                />
                <line
                  x1="40"
                  y1="512"
                  x2="984"
                  y2="512"
                  stroke="rgba(185,28,28,0.12)"
                  strokeWidth="16"
                  strokeDasharray="28 28"
                />
                <g transform="scale(1, -1) translate(0, -900)">
                  {data.strokes.map((pathD, idx) => {
                    let fill = 'rgba(28, 25, 23, 0.1)';
                    if (idx < stepIdx) fill = '#1c1917';
                    if (idx === stepIdx) fill = '#b91c1c';
                    return <path key={idx} d={pathD} fill={fill} />;
                  })}
                  {startPoint && (
                    <circle
                      cx={startPoint[0]}
                      cy={startPoint[1]}
                      r="34"
                      fill="#f59e0b"
                      stroke="#ffffff"
                      strokeWidth="14"
                    />
                  )}
                </g>
              </svg>
            </button>
          );
        })}
      </div>
    </div>
  );
}
