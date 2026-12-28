import { useCallback, useEffect, useRef, useState } from 'react';
import { Eraser, PenTool, RotateCcw, Eye, EyeOff, Hand } from 'lucide-react';
import type { GridStyle } from '../types';
import { GridOverlay } from './GridOverlay';

interface StrokePoint {
  x: number;
  y: number;
  pressure: number;
}

interface DrawnStroke {
  points: StrokePoint[];
  color: string;
  baseWidth: number;
}

interface FreehandCanvasProps {
  char: string;
  gridStyle: GridStyle;
  onStrokeDrawn?: () => void;
}

const INK_COLORS = [
  { id: 'sumi', label: 'Tinta negra', value: '#1c1917' },
  { id: 'vermilion', label: 'Bermellón', value: '#b91c1c' },
  { id: 'indigo', label: 'Azul índigo', value: '#1d4ed8' },
];

export function FreehandCanvas({
  char,
  gridStyle,
  onStrokeDrawn,
}: FreehandCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<DrawnStroke[]>([]);
  const activeStrokeRef = useRef<DrawnStroke | null>(null);
  const activePointerIdRef = useRef<number | null>(null);

  const [strokeCount, setStrokeCount] = useState(0);
  const [inkColor, setInkColor] = useState('#1c1917');
  const [baseWidth, setBaseWidth] = useState(14);
  const [showGhost, setShowGhost] = useState(true);
  const [palmRejection, setPalmRejection] = useState(false);

  const redrawAll = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.width / dpr;
    const height = canvas.height / dpr;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const allStrokes = activeStrokeRef.current
      ? [...strokesRef.current, activeStrokeRef.current]
      : strokesRef.current;

    for (const stroke of allStrokes) {
      const pts = stroke.points;
      if (pts.length === 0) continue;

      if (pts.length === 1) {
        const p = pts[0];
        const radius = Math.max(2, (stroke.baseWidth * (0.55 + p.pressure * 0.7)) / 2);
        ctx.fillStyle = stroke.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }

      ctx.strokeStyle = stroke.color;
      for (let i = 1; i < pts.length; i++) {
        const prev = pts[i - 1];
        const curr = pts[i];
        const avgPressure = (prev.pressure + curr.pressure) / 2;
        const dynamicWidth = Math.max(3, stroke.baseWidth * (0.55 + avgPressure * 0.75));
        ctx.lineWidth = dynamicWidth;
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(curr.x, curr.y);
        ctx.stroke();
      }
    }

    ctx.restore();
  }, []);

  const syncCanvasSize = useCallback(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const rect = container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const targetW = Math.max(1, Math.round(rect.width * dpr));
    const targetH = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
      redrawAll();
    }
  }, [redrawAll]);

  useEffect(() => {
    syncCanvasSize();
    const observer = new ResizeObserver(() => syncCanvasSize());
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [syncCanvasSize]);

  // Clear canvas cleanly when switching to another character
  useEffect(() => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    activePointerIdRef.current = null;
    setStrokeCount(0);
    redrawAll();
  }, [char, redrawAll]);

  const toLocalPoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rawPressure = e.pointerType === 'pen' ? e.pressure || 0.5 : 0.65;
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      pressure: Math.min(1, Math.max(0.15, rawPressure)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (palmRejection && e.pointerType === 'touch') return;
    if (activePointerIdRef.current !== null) return;

    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointerIdRef.current = e.pointerId;

    const pt = toLocalPoint(e);
    activeStrokeRef.current = {
      points: [pt],
      color: inkColor,
      baseWidth,
    };
    redrawAll();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointerIdRef.current !== e.pointerId || !activeStrokeRef.current) return;
    e.preventDefault();

    const nativeEvent = e.nativeEvent as PointerEvent;
    const coalesced =
      typeof nativeEvent.getCoalescedEvents === 'function'
        ? nativeEvent.getCoalescedEvents()
        : null;

    if (coalesced && coalesced.length > 0) {
      const rect = e.currentTarget.getBoundingClientRect();
      for (const ce of coalesced) {
        const rawP = ce.pointerType === 'pen' ? ce.pressure || 0.5 : 0.65;
        activeStrokeRef.current.points.push({
          x: ce.clientX - rect.left,
          y: ce.clientY - rect.top,
          pressure: Math.min(1, Math.max(0.15, rawP)),
        });
      }
    } else {
      activeStrokeRef.current.points.push(toLocalPoint(e));
    }

    redrawAll();
  };

  const finishStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    if (activeStrokeRef.current && activeStrokeRef.current.points.length > 0) {
      strokesRef.current = [...strokesRef.current, activeStrokeRef.current];
      setStrokeCount(strokesRef.current.length);
      onStrokeDrawn?.();
    }
    activeStrokeRef.current = null;
    activePointerIdRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    redrawAll();
  };

  const handleUndo = () => {
    if (strokesRef.current.length === 0) return;
    strokesRef.current = strokesRef.current.slice(0, -1);
    setStrokeCount(strokesRef.current.length);
    redrawAll();
  };

  const handleClear = () => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setStrokeCount(0);
    redrawAll();
  };

  return (
    <div className="freehand-wrap">
      <div className="canvas-stage" ref={containerRef}>
        <GridOverlay styleType={gridStyle} />
        {showGhost && (
          <div className="ghost-character" aria-hidden="true">
            {char}
          </div>
        )}
        <canvas
          ref={canvasRef}
          className="freehand-canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
        />
        {strokeCount === 0 && (
          <div className="canvas-empty-hint">
            Dibuja aquí con tu dedo o lápiz (S-Pen)
          </div>
        )}
      </div>

      <div className="freehand-toolbar">
        <div className="toolbar-group">
          <button
            type="button"
            className="btn-soft"
            onClick={handleUndo}
            disabled={strokeCount === 0}
          >
            <RotateCcw size={16} />
            <span>Deshacer</span>
          </button>
          <button
            type="button"
            className="btn-soft"
            onClick={handleClear}
            disabled={strokeCount === 0}
          >
            <Eraser size={16} />
            <span>Limpiar</span>
          </button>
          <button
            type="button"
            className={`btn-soft ${showGhost ? 'is-selected' : ''}`}
            onClick={() => setShowGhost((v) => !v)}
          >
            {showGhost ? <Eye size={16} /> : <EyeOff size={16} />}
            <span>Guía</span>
          </button>
          <button
            type="button"
            className={`btn-soft ${palmRejection ? 'is-selected' : ''}`}
            onClick={() => setPalmRejection((v) => !v)}
            title="Ignora toques con el dedo para apoyar la mano en la tablet y escribir solo con el lápiz"
          >
            {palmRejection ? <PenTool size={16} /> : <Hand size={16} />}
            <span>{palmRejection ? 'Solo Lápiz' : 'Dedo + Lápiz'}</span>
          </button>
        </div>

        <div className="toolbar-group">
          <div className="ink-dots" role="group" aria-label="Color de tinta">
            {INK_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`ink-dot ${inkColor === c.value ? 'is-active' : ''}`}
                style={{ backgroundColor: c.value }}
                onClick={() => setInkColor(c.value)}
                title={c.label}
                aria-label={c.label}
              />
            ))}
          </div>
          <label className="brush-slider">
            <span>Grosor</span>
            <input
              type="range"
              min={6}
              max={24}
              value={baseWidth}
              onChange={(e) => setBaseWidth(Number(e.target.value))}
            />
          </label>
        </div>
      </div>
    </div>
  );
}
