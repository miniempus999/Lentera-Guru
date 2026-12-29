import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Circle, Hand, MoveUpRight, Pencil, Trash2, Undo2, X } from 'lucide-react';

type DrawTool = 'move' | 'arrow' | 'circle' | 'pen';

interface Point {
  x: number;
  y: number;
}

interface DrawStroke {
  tool: DrawTool;
  color: string;
  width: number;
  points: Point[];
}

const COLORS = [
  { hex: '#FACC15', label: 'Kuning' },
  { hex: '#EF4444', label: 'Merah' },
  { hex: '#38BDF8', label: 'Biru' },
  { hex: '#22C55E', label: 'Hijau' },
];

interface TacticalDrawOverlayProps {
  open: boolean;
  onClose: () => void;
}

/**
 * DPI-aware full-viewport tactical drawing canvas directly over the 3D scene.
 * Works with mouse, stylus, and classroom PID smartboard touch screens.
 */
export function TacticalDrawOverlay({ open, onClose }: TacticalDrawOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tool, setTool] = useState<DrawTool>('arrow');
  const [color, setColor] = useState('#FACC15');
  const [strokes, setStrokes] = useState<DrawStroke[]>([]);
  const activeStrokeRef = useRef<DrawStroke | null>(null);

  const renderAll = useCallback(
    (list: DrawStroke[], live: DrawStroke | null = null) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = window.devicePixelRatio || 1;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.scale(dpr, dpr);

      const drawOne = (s: DrawStroke) => {
        if (s.points.length === 0) return;
        ctx.strokeStyle = s.color;
        ctx.fillStyle = s.color;
        ctx.lineWidth = s.width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 4;

        if (s.tool === 'pen') {
          ctx.beginPath();
          ctx.moveTo(s.points[0].x, s.points[0].y);
          for (let i = 1; i < s.points.length; i++) {
            ctx.lineTo(s.points[i].x, s.points[i].y);
          }
          ctx.stroke();
        } else if (s.tool === 'circle' && s.points.length >= 2) {
          const a = s.points[0];
          const b = s.points[s.points.length - 1];
          const rx = Math.abs(b.x - a.x) / 2;
          const ry = Math.abs(b.y - a.y) / 2;
          const cx = (a.x + b.x) / 2;
          const cy = (a.y + b.y) / 2;
          ctx.beginPath();
          ctx.ellipse(cx, cy, Math.max(2, rx), Math.max(2, ry), 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (s.tool === 'arrow' && s.points.length >= 2) {
          const a = s.points[0];
          const b = s.points[s.points.length - 1];
          const angle = Math.atan2(b.y - a.y, b.x - a.x);
          const headLen = 18;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(b.x, b.y);
          ctx.lineTo(b.x - headLen * Math.cos(angle - Math.PI / 6), b.y - headLen * Math.sin(angle - Math.PI / 6));
          ctx.lineTo(b.x - headLen * Math.cos(angle + Math.PI / 6), b.y - headLen * Math.sin(angle + Math.PI / 6));
          ctx.closePath();
          ctx.fill();
        }
      };

      for (const s of list) drawOne(s);
      if (live) drawOne(live);
      ctx.restore();
    },
    [],
  );

  useEffect(() => {
    if (!open) return;
    const resize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      renderAll(strokes, activeStrokeRef.current);
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [open, strokes, renderAll]);

  useEffect(() => {
    if (open) renderAll(strokes);
  }, [open, strokes, renderAll]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const getPt = (e: React.PointerEvent<HTMLCanvasElement>): Point => ({
    x: e.clientX,
    y: e.clientY,
  });

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (tool === 'move') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = getPt(e);
    activeStrokeRef.current = { tool, color, width: 4, points: [p] };
    renderAll(strokes, activeStrokeRef.current);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cur = activeStrokeRef.current;
    if (!cur) return;
    const p = getPt(e);
    if (cur.tool === 'pen') {
      cur.points.push(p);
    } else {
      cur.points = [cur.points[0], p];
    }
    renderAll(strokes, cur);
  };

  const finishStroke = () => {
    const cur = activeStrokeRef.current;
    if (!cur) return;
    activeStrokeRef.current = null;
    if (cur.points.length >= 2) {
      setStrokes((prev) => [...prev, cur]);
    } else {
      renderAll(strokes);
    }
  };

  const portalTarget = (document.fullscreenElement as HTMLElement | null) || document.body;

  const isMoveMode = tool === 'move';

  return createPortal(
    <div className="fixed inset-0 z-[9998] pointer-events-none">
      <canvas
        ref={canvasRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishStroke}
        onPointerCancel={finishStroke}
        className={`h-full w-full touch-none ${
          isMoveMode ? 'pointer-events-none' : 'pointer-events-auto cursor-crosshair'
        }`}
      />

      {/* Floating Compact Tactical Toolbar (zero backdrop-blur) */}
      <div className="pointer-events-auto fixed top-16 left-1/2 -translate-x-1/2 z-[9999] flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-amber-400/60 bg-slate-950/95 px-2.5 py-2 shadow-2xl">
        <span className="hidden sm:inline text-[10px] font-extrabold uppercase tracking-wider text-amber-300 px-1">
          Papan Taktik
        </span>

        <button
          type="button"
          onClick={() => setTool('move')}
          className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold cursor-pointer ${
            isMoveMode ? 'bg-sky-400 text-slate-950' : 'bg-slate-800 text-sky-200 hover:bg-slate-700'
          }`}
          title="Geser/putar kamera 3D sambil tetap menampilkan coretan"
        >
          <Hand className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Geser Kamera</span>
        </button>

        <div className="mx-0.5 h-5 w-px bg-slate-700" />

        <button
          type="button"
          onClick={() => setTool('arrow')}
          className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold cursor-pointer ${
            tool === 'arrow' ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
          title="Gambar panah arah"
        >
          <MoveUpRight className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Panah</span>
        </button>

        <button
          type="button"
          onClick={() => setTool('circle')}
          className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold cursor-pointer ${
            tool === 'circle' ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
          title="Gambar lingkaran sorot"
        >
          <Circle className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Lingkaran</span>
        </button>

        <button
          type="button"
          onClick={() => setTool('pen')}
          className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold cursor-pointer ${
            tool === 'pen' ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
          title="Coretan bebas"
        >
          <Pencil className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Pena</span>
        </button>

        <div className="mx-0.5 h-5 w-px bg-slate-700" />

        {COLORS.map((c) => (
          <button
            key={c.hex}
            type="button"
            onClick={() => setColor(c.hex)}
            title={c.label}
            aria-label={`Warna ${c.label}`}
            className={`h-6 w-6 rounded-full cursor-pointer border-2 transition-transform ${
              color === c.hex ? 'border-white scale-110' : 'border-slate-700'
            }`}
            style={{ backgroundColor: c.hex }}
          />
        ))}

        <div className="mx-0.5 h-5 w-px bg-slate-700" />

        <button
          type="button"
          onClick={() => setStrokes((prev) => prev.slice(0, -1))}
          disabled={strokes.length === 0}
          className="flex items-center justify-center rounded-xl bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
          title="Batalkan coretan terakhir"
          aria-label="Undo"
        >
          <Undo2 className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => setStrokes([])}
          disabled={strokes.length === 0}
          className="flex items-center justify-center rounded-xl bg-slate-800 p-1.5 text-rose-300 hover:bg-rose-950 disabled:opacity-40 cursor-pointer"
          title="Hapus semua coretan"
          aria-label="Hapus semua"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-1 rounded-xl bg-rose-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-rose-500 cursor-pointer"
          title="Tutup papan coretan"
        >
          <X className="h-3.5 w-3.5" />
          <span>Selesai</span>
        </button>
      </div>
    </div>,
    portalTarget,
  );
}
