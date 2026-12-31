import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Eraser, Pencil, Trash2, Undo2 } from 'lucide-react';
import { BRUSH_SIZES, DRAW_COLORS, compressStrokePoints } from '../game/roomState';
import type { DrawStroke, StrokePoint } from '../game/types';

export interface DrawingCanvasHandle {
  loadAllStrokes: (strokes: DrawStroke[]) => void;
  appendRemoteStrokeStart: (stroke: DrawStroke) => void;
  appendRemoteStrokePoints: (strokeId: string, points: StrokePoint[]) => void;
  undoRemote: () => void;
  clearRemote: () => void;
}

interface DrawingCanvasProps {
  canDraw: boolean;
  initialStrokes: DrawStroke[];
  onStrokeStart: (stroke: DrawStroke) => void;
  onStrokePoints: (strokeId: string, points: StrokePoint[]) => void;
  onStrokeEnd: (strokeId: string) => void;
  onUndo: () => void;
  onClear: () => void;
}

const PAPER_BG = '#FFFDF7';

function renderStroke(ctx: CanvasRenderingContext2D, stroke: DrawStroke, width: number, height: number): void {
  if (stroke.points.length === 0) return;
  const scale = width / 800;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke.tool === 'eraser' ? PAPER_BG : stroke.color;
  ctx.fillStyle = ctx.strokeStyle;
  ctx.lineWidth = Math.max(2, stroke.size * scale);

  if (stroke.points.length === 1) {
    const p = stroke.points[0];
    ctx.beginPath();
    ctx.arc(p.x * width, p.y * height, Math.max(1, (stroke.size * scale) / 2), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(stroke.points[0].x * width, stroke.points[0].y * height);
  for (let i = 1; i < stroke.points.length - 1; i++) {
    const curr = stroke.points[i];
    const next = stroke.points[i + 1];
    const midX = ((curr.x + next.x) / 2) * width;
    const midY = ((curr.y + next.y) / 2) * height;
    ctx.quadraticCurveTo(curr.x * width, curr.y * height, midX, midY);
  }
  const last = stroke.points[stroke.points.length - 1];
  ctx.lineTo(last.x * width, last.y * height);
  ctx.stroke();
  ctx.restore();
}

export const DrawingCanvas = React.forwardRef<DrawingCanvasHandle, DrawingCanvasProps>(function DrawingCanvas(
  { canDraw, initialStrokes, onStrokeStart, onStrokePoints, onStrokeEnd, onUndo, onClear },
  ref,
) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<DrawStroke[]>([...initialStrokes]);
  const activeStrokeRef = useRef<DrawStroke | null>(null);
  const batchBufferRef = useRef<StrokePoint[]>([]);
  const batchTimerRef = useRef<number | null>(null);

  const [tool, setTool] = useState<'pencil' | 'eraser'>('pencil');
  const [color, setColor] = useState<string>(DRAW_COLORS[0]);
  const [brushSize, setBrushSize] = useState<number>(BRUSH_SIZES[1].size);
  const [strokeCount, setStrokeCount] = useState<number>(initialStrokes.length);

  const redrawAll = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.width / dpr;
    const height = canvas.height / dpr;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    for (const stroke of strokesRef.current) {
      renderStroke(ctx, stroke, width, height);
    }
    ctx.restore();
  };

  useImperativeHandle(ref, () => ({
    loadAllStrokes(strokes: DrawStroke[]) {
      strokesRef.current = strokes.map((s) => ({ ...s, points: [...s.points] }));
      setStrokeCount(strokesRef.current.length);
      redrawAll();
    },
    appendRemoteStrokeStart(stroke: DrawStroke) {
      if (strokesRef.current.some((s) => s.id === stroke.id)) return;
      strokesRef.current.push({ ...stroke, points: [...stroke.points] });
      setStrokeCount(strokesRef.current.length);
      redrawAll();
    },
    appendRemoteStrokePoints(strokeId: string, points: StrokePoint[]) {
      const target = strokesRef.current.find((s) => s.id === strokeId);
      if (!target) return;
      target.points.push(...points);
      redrawAll();
    },
    undoRemote() {
      strokesRef.current.pop();
      setStrokeCount(strokesRef.current.length);
      redrawAll();
    },
    clearRemote() {
      strokesRef.current = [];
      setStrokeCount(0);
      redrawAll();
    },
  }));

  useEffect(() => {
    strokesRef.current = initialStrokes.map((s) => ({ ...s, points: [...s.points] }));
    setStrokeCount(strokesRef.current.length);
    redrawAll();
  }, [initialStrokes]);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !canvas) return;

    const resize = () => {
      const rect = wrapper.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      redrawAll();
    };

    const ro = new ResizeObserver(resize);
    ro.observe(wrapper);
    resize();

    return () => {
      ro.disconnect();
      if (batchTimerRef.current !== null) {
        window.clearTimeout(batchTimerRef.current);
      }
    };
  }, []);

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    return { x, y };
  };

  const flushBatch = () => {
    const active = activeStrokeRef.current;
    if (!active || batchBufferRef.current.length === 0) return;
    const compressed = compressStrokePoints(batchBufferRef.current);
    batchBufferRef.current = [];
    onStrokePoints(active.id, compressed);
  };

  const scheduleFlush = () => {
    if (batchTimerRef.current !== null) return;
    batchTimerRef.current = window.setTimeout(() => {
      batchTimerRef.current = null;
      flushBatch();
    }, 45);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canDraw) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const point = getNormalizedPoint(e);
    if (!point) return;

    const strokeId = `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const stroke: DrawStroke = {
      id: strokeId,
      tool,
      color,
      size: tool === 'eraser' ? Math.max(18, brushSize * 2) : brushSize,
      points: [compressStrokePoints([point])[0]],
    };
    activeStrokeRef.current = stroke;
    strokesRef.current.push(stroke);
    setStrokeCount(strokesRef.current.length);
    batchBufferRef.current = [];
    onStrokeStart(stroke);
    redrawAll();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canDraw || !activeStrokeRef.current) return;
    const point = getNormalizedPoint(e);
    if (!point) return;
    activeStrokeRef.current.points.push(point);
    batchBufferRef.current.push(point);
    scheduleFlush();
    redrawAll();
  };

  const handlePointerUp = () => {
    if (!activeStrokeRef.current) return;
    if (batchTimerRef.current !== null) {
      window.clearTimeout(batchTimerRef.current);
      batchTimerRef.current = null;
    }
    flushBatch();
    onStrokeEnd(activeStrokeRef.current.id);
    activeStrokeRef.current = null;
  };

  const handleUndo = () => {
    if (!canDraw || strokesRef.current.length === 0) return;
    strokesRef.current.pop();
    setStrokeCount(strokesRef.current.length);
    redrawAll();
    onUndo();
  };

  const handleClear = () => {
    if (!canDraw || strokesRef.current.length === 0) return;
    strokesRef.current = [];
    setStrokeCount(0);
    redrawAll();
    onClear();
  };

  return (
    <div className="flex flex-col gap-3 w-full">
      {/* Canvas Board */}
      <div
        ref={wrapperRef}
        className="relative w-full aspect-[4/3] max-h-[58vh] arena-paper rounded-2xl overflow-hidden shadow-xl ring-1 ring-white/20"
      >
        <canvas
          ref={canvasRef}
          data-testid="drawing-canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`w-full h-full block touch-none ${canDraw ? 'cursor-crosshair' : 'cursor-default'}`}
        />
        {!canDraw && (
          <div className="absolute top-3 left-3 px-3 py-1 rounded-lg bg-slate-900/75 text-white text-xs font-medium pointer-events-none">
            Parthu chat-la guess pannu
          </div>
        )}
      </div>

      {/* Compact Drawing Toolbar (Drawer Only) */}
      {canDraw && (
        <div className="flex flex-col gap-2.5 p-3 rounded-2xl bg-[#151029] border border-violet-400/20">
          {/* Palette row */}
          <div className="flex items-center justify-between gap-2 p-1">
            <div className="grid grid-cols-10 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2 w-full sm:w-auto" role="group" aria-label="Color palette">
              {DRAW_COLORS.map((swatch) => {
                const active = tool === 'pencil' && color === swatch;
                return (
                  <button
                    key={swatch}
                    type="button"
                    aria-label={`Color ${swatch}`}
                    onClick={() => {
                      setTool('pencil');
                      setColor(swatch);
                    }}
                    style={{ backgroundColor: swatch }}
                    className={`w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 rounded-full mx-auto shrink-0 transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                      active ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#151029]' : 'ring-1 ring-white/25 hover:scale-105'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Tools & Brush Sizes row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTool('pencil')}
                aria-label="Pencil tool"
                className={`min-h-[44px] px-3.5 rounded-xl text-sm font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  tool === 'pencil' ? 'bg-violet-600 text-white' : 'bg-[#211A3D] text-slate-200 hover:bg-[#2C234F]'
                }`}
              >
                <Pencil className="w-4 h-4" />
                <span>Pencil</span>
              </button>
              <button
                type="button"
                onClick={() => setTool('eraser')}
                aria-label="Eraser tool"
                className={`min-h-[44px] px-3.5 rounded-xl text-sm font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  tool === 'eraser' ? 'bg-pink-600 text-white' : 'bg-[#211A3D] text-slate-200 hover:bg-[#2C234F]'
                }`}
              >
                <Eraser className="w-4 h-4" />
                <span>Eraser</span>
              </button>
            </div>

            <div className="flex items-center gap-1 bg-[#211A3D] p-1 rounded-xl" role="group" aria-label="Brush size">
              {BRUSH_SIZES.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  aria-label={`${b.label} brush`}
                  onClick={() => setBrushSize(b.size)}
                  className={`min-w-[40px] min-h-[38px] rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                    brushSize === b.size ? 'bg-violet-600 text-white' : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <span
                    style={{ width: Math.max(5, b.size * 0.72), height: Math.max(5, b.size * 0.72) }}
                    className="rounded-full bg-current block"
                  />
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleUndo}
                disabled={strokeCount === 0}
                aria-label="Undo last stroke"
                className="min-h-[44px] px-3 rounded-xl bg-[#211A3D] text-slate-200 hover:bg-[#2C234F] disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 text-sm font-semibold transition-colors cursor-pointer"
              >
                <Undo2 className="w-4 h-4" />
                <span className="hidden sm:inline">Undo</span>
              </button>
              <button
                type="button"
                onClick={handleClear}
                disabled={strokeCount === 0}
                aria-label="Clear canvas"
                className="min-h-[44px] px-3 rounded-xl bg-[#2A1735] text-pink-300 hover:bg-[#3A1E47] disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 text-sm font-semibold transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span className="hidden sm:inline">Clear</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
