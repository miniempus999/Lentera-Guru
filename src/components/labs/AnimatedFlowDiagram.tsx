import React, { useEffect, useState } from "react";
import { ChevronRight, Pause, Play } from "lucide-react";
import { MateriFlowStep, MateriSceneLayout } from "../../types";

interface AnimatedFlowDiagramProps {
  title?: string;
  steps: MateriFlowStep[];
  initialLayout?: MateriSceneLayout;
}

const STEP_PALETTE = [
  { bg: "#eff6ff", border: "#93c5fd", badge: "#1d4ed8" },
  { bg: "#f0fdf4", border: "#86efac", badge: "#15803d" },
  { bg: "#fffbeb", border: "#fcd34d", badge: "#b45309" },
  { bg: "#f0fdfa", border: "#5eead4", badge: "#0f766e" },
  { bg: "#faf5ff", border: "#d8b4fe", badge: "#7e22ce" },
  { bg: "#fff1f2", border: "#fda4af", badge: "#be123c" },
];

const LAYOUT_LABELS: Array<{ id: MateriSceneLayout; label: string }> = [
  { id: "process", label: "Alur" },
  { id: "cycle", label: "Siklus" },
  { id: "timeline", label: "Tahapan" },
  { id: "compare", label: "Perbandingan" },
];

export const AnimatedFlowDiagram: React.FC<AnimatedFlowDiagramProps> = ({
  title = "Alur Visual Interaktif",
  steps,
  initialLayout = "process",
}) => {
  const [layout, setLayout] = useState<MateriSceneLayout>(initialLayout);
  const [activeIdx, setActiveIdx] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    setLayout(initialLayout);
    setActiveIdx(0);
  }, [initialLayout, title]);

  const safeSteps = steps.slice(0, 6);
  const currentIdx = Math.min(activeIdx, Math.max(0, safeSteps.length - 1));
  const current = safeSteps[currentIdx];

  useEffect(() => {
    if (!playing || safeSteps.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIdx((i) => (i + 1) % safeSteps.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [playing, safeSteps.length]);

  if (!current) return null;

  const activePalette = STEP_PALETTE[currentIdx % STEP_PALETTE.length];
  const progressPct =
    safeSteps.length > 1 ? Math.round(((currentIdx + 1) / safeSteps.length) * 100) : 100;

  return (
    <div className="space-y-4 text-slate-900">
      {/* Header + Layout switcher + Play/Pause */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wider text-blue-800 truncate">
          {title}
        </span>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex rounded-full bg-slate-100 p-0.5 border border-slate-200">
            {LAYOUT_LABELS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLayout(item.id)}
                className={`h-6 px-2.5 rounded-full text-[10px] font-bold transition ${
                  layout === item.id
                    ? "bg-[#0b1f3a] text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="h-7 px-3 rounded-full bg-[#0b5ed7] hover:bg-blue-700 text-white text-[11px] font-bold inline-flex items-center gap-1 transition"
          >
            {playing ? (
              <>
                <Pause className="w-3 h-3" />
                <span>Jeda</span>
              </>
            ) : (
              <>
                <Play className="w-3 h-3" />
                <span>Putar</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Mode: CYCLE (animated orbital ring) */}
      {layout === "cycle" && (
        <div className="relative w-full max-w-[440px] h-[270px] mx-auto">
          <svg
            viewBox="0 0 440 270"
            className="w-full h-full absolute inset-0 pointer-events-none"
            aria-hidden="true"
          >
            <ellipse
              cx="220"
              cy="135"
              rx="150"
              ry="92"
              fill="none"
              stroke="#0ea5e9"
              strokeWidth="3.5"
              className="animate-flow-dash"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="px-3.5 py-2 rounded-2xl bg-sky-50 border-2 border-sky-200 text-center max-w-[140px] shadow-sm">
              <div className="text-[10px] font-extrabold text-sky-700 uppercase">Siklus</div>
              <div className="text-xs font-extrabold text-slate-900 leading-tight mt-0.5">
                {current.label}
              </div>
            </div>
          </div>
          {safeSteps.map((step, idx) => {
            const angle = (idx / safeSteps.length) * Math.PI * 2 - Math.PI / 2;
            const leftPct = 50 + Math.cos(angle) * 35;
            const topPct = 50 + Math.sin(angle) * 34;
            const pal = STEP_PALETTE[idx % STEP_PALETTE.length];
            const isCurrent = idx === currentIdx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setActiveIdx(idx);
                }}
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  backgroundColor: pal.bg,
                  borderColor: isCurrent ? pal.badge : pal.border,
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 w-[108px] rounded-2xl border-2 px-2 py-2 text-center shadow-sm transition-all duration-300 ${
                  isCurrent ? "scale-110 shadow-lg animate-flow-active z-20" : "hover:scale-105 z-10"
                }`}
              >
                <span
                  style={{ backgroundColor: pal.badge }}
                  className="inline-flex w-5 h-5 rounded-full text-white text-[10px] font-extrabold items-center justify-center mb-0.5"
                >
                  {idx + 1}
                </span>
                <div className="text-[11px] font-extrabold text-slate-900 leading-tight line-clamp-2">
                  {step.label}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Mode: TIMELINE (animated progress track) */}
      {layout === "timeline" && (
        <div className="space-y-3">
          <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#0b5ed7] to-emerald-500 transition-all duration-500 rounded-full"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="space-y-2">
            {safeSteps.map((step, idx) => {
              const pal = STEP_PALETTE[idx % STEP_PALETTE.length];
              const isCurrent = idx === currentIdx;
              const isPast = idx < currentIdx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setActiveIdx(idx);
                  }}
                  style={{
                    borderColor: isCurrent ? pal.badge : isPast ? pal.border : "#e2e8f0",
                    backgroundColor: isCurrent ? pal.bg : "#f8fafc",
                  }}
                  className={`w-full rounded-2xl border-2 px-3.5 py-2.5 flex items-center gap-3 text-left transition-all ${
                    isCurrent ? "scale-[1.01] shadow-md" : "opacity-85 hover:opacity-100"
                  }`}
                >
                  <span
                    style={{ backgroundColor: isCurrent || isPast ? pal.badge : "#94a3b8" }}
                    className="w-7 h-7 rounded-full text-white text-xs font-extrabold grid place-items-center shrink-0"
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs sm:text-sm font-extrabold text-slate-900">
                        {step.label}
                      </span>
                      {step.role && (
                        <span
                          style={{ color: pal.badge }}
                          className="text-[10px] font-bold uppercase"
                        >
                          · {step.role}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Mode: COMPARE (2-column classification arena) */}
      {layout === "compare" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {safeSteps.map((step, idx) => {
            const pal = STEP_PALETTE[idx % STEP_PALETTE.length];
            const isCurrent = idx === currentIdx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setActiveIdx(idx);
                }}
                style={{
                  backgroundColor: pal.bg,
                  borderColor: isCurrent ? pal.badge : pal.border,
                }}
                className={`rounded-2xl border-2 p-3.5 text-left space-y-1 transition-all ${
                  isCurrent ? "scale-[1.02] shadow-lg animate-flow-active" : "hover:scale-[1.01]"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    style={{ backgroundColor: pal.badge }}
                    className="px-2 py-0.5 rounded-full text-[10px] font-extrabold text-white"
                  >
                    {step.role || `Kelompok ${idx + 1}`}
                  </span>
                </div>
                <div className="text-sm font-extrabold text-slate-900">{step.label}</div>
                <div className="text-xs text-slate-700 leading-snug line-clamp-2">
                  {step.detail}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Mode: PROCESS (default animated horizontal flow) */}
      {layout === "process" && (
        <div
          className={`grid grid-cols-2 ${
            safeSteps.length <= 2
              ? "sm:grid-cols-2"
              : safeSteps.length === 3
                ? "sm:grid-cols-3"
                : safeSteps.length === 4
                  ? "sm:grid-cols-4"
                  : "sm:grid-cols-5"
          } gap-2.5 sm:gap-2 relative items-stretch`}
        >
          {safeSteps.map((step, idx) => {
            const pal = STEP_PALETTE[idx % STEP_PALETTE.length];
            const isCurrent = idx === currentIdx;
            return (
              <div key={idx} className="relative flex flex-col">
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setActiveIdx(idx);
                  }}
                  style={{
                    backgroundColor: pal.bg,
                    borderColor: isCurrent ? pal.badge : pal.border,
                  }}
                  className={`flex-1 rounded-2xl border-2 p-3 flex flex-col items-center justify-center text-center gap-1.5 transition-all duration-300 ${
                    isCurrent
                      ? "scale-[1.04] shadow-lg animate-flow-active z-10"
                      : "hover:scale-[1.02]"
                  }`}
                >
                  <span
                    style={{ backgroundColor: pal.badge }}
                    className="w-7 h-7 rounded-full text-white text-xs font-extrabold grid place-items-center"
                  >
                    {idx + 1}
                  </span>
                  {step.role && (
                    <span
                      style={{ color: pal.badge }}
                      className="text-[10px] font-extrabold uppercase tracking-wide leading-tight"
                    >
                      {step.role}
                    </span>
                  )}
                  <span className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug">
                    {step.label}
                  </span>
                </button>

                {idx < safeSteps.length - 1 && (
                  <div
                    aria-hidden="true"
                    className="hidden sm:flex items-center justify-center absolute -right-2.5 top-1/2 -translate-y-1/2 z-20 pointer-events-none"
                  >
                    <span className="w-5 h-5 rounded-full bg-white border border-blue-400 shadow-sm grid place-items-center text-blue-600">
                      <ChevronRight className="w-3.5 h-3.5 animate-pulse" />
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Progress dots */}
      <div className="flex items-center justify-center gap-1.5">
        {safeSteps.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => {
              setPlaying(false);
              setActiveIdx(i);
            }}
            aria-label={`Lihat langkah ${i + 1}`}
            className={`h-2 rounded-full transition-all ${
              i === currentIdx ? "w-7 bg-[#0b5ed7]" : "w-2 bg-slate-300 hover:bg-slate-400"
            }`}
          />
        ))}
      </div>

      {/* Active detail card */}
      <div
        key={`${layout}-${currentIdx}`}
        style={{ backgroundColor: activePalette.bg, borderColor: activePalette.border }}
        className="rounded-2xl border-2 p-4 space-y-1 animate-slide-enter"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span
            style={{ backgroundColor: activePalette.badge }}
            className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold text-white"
          >
            Tahap {currentIdx + 1}
            {current.role ? ` · ${current.role}` : ""}
          </span>
          <h4 className="text-sm sm:text-base font-extrabold text-slate-900">
            {current.label}
          </h4>
        </div>
        <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
          {current.detail}
        </p>
      </div>
    </div>
  );
};
