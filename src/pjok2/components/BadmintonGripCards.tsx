import { BADMINTON_GRIPS, type BadmintonGripMeta } from '../lib/badmintonData';

function GripDiagramSvg({ id }: { id: 'forehand' | 'backhand' }) {
  const isForehand = id === 'forehand';
  return (
    <svg
      viewBox="0 0 180 100"
      className="h-24 w-full rounded-lg border border-slate-800 bg-slate-950"
      role="img"
      aria-label={isForehand ? 'Diagram penampang Forehand Grip' : 'Diagram penampang Backhand Grip'}
    >
      {/* Subtle grid */}
      <line x1="90" y1="8" x2="90" y2="92" stroke="#1e293b" strokeWidth="1" strokeDasharray="3 3" />
      <line x1="20" y1="50" x2="160" y2="50" stroke="#1e293b" strokeWidth="1" strokeDasharray="3 3" />

      {/* Left: octagonal handle cross-section */}
      <g transform="translate(52, 50)">
        <polygon
          points="-12,-28 12,-28 24,-14 24,14 12,28 -12,28 -24,14 -24,-14"
          fill="#0f172a"
          stroke="#64748b"
          strokeWidth="2.5"
        />
        {/* Inner wood core */}
        <polygon
          points="-8,-20 8,-20 16,-10 16,10 8,20 -8,20 -16,10 -16,-10"
          fill="#1e293b"
          stroke="#334155"
          strokeWidth="1"
        />
        {/* Highlighted bevel for grip orientation */}
        {isForehand ? (
          <>
            {/* Top-left/top bevel V-shape highlight */}
            <line x1="-12" y1="-28" x2="12" y2="-28" stroke="#38bdf8" strokeWidth="4.5" strokeLinecap="round" />
            {/* V marker */}
            <polyline points="-9,-39 0,-29 9,-39" fill="none" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            {/* Thumb dot on side-left bevel */}
            <circle cx="-25" cy="-6" r="5" fill="#fbbf24" />
            {/* Index dot on side-right bevel */}
            <circle cx="25" cy="-6" r="5" fill="#38bdf8" />
            <text x="0" y="42" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontWeight="700">
              HURUF “V”
            </text>
          </>
        ) : (
          <>
            {/* Back wide flat bevel highlighted for thumb pad */}
            <line x1="-24" y1="-14" x2="-24" y2="14" stroke="#facc15" strokeWidth="5.5" strokeLinecap="round" />
            <rect x="-36" y="-11" width="11" height="22" rx="4" fill="#facc15" />
            <text x="-30.5" y="3" textAnchor="middle" fill="#0f172a" fontSize="7" fontWeight="800">
              IJ
            </text>
            {/* Fingers curling on opposite bevel */}
            <circle cx="24" cy="-9" r="4" fill="#94a3b8" />
            <circle cx="24" cy="0" r="4" fill="#94a3b8" />
            <circle cx="24" cy="9" r="4" fill="#94a3b8" />
            <text x="0" y="42" textAnchor="middle" fill="#facc15" fontSize="8.5" fontWeight="700">
              IBU JARI DATAR
            </text>
          </>
        )}
      </g>

      {/* Right: Racket side angle silhouette */}
      <g transform="translate(132, 50)">
        {/* Handle */}
        <rect x="-5" y="12" width="10" height="28" rx="3" fill="#334155" stroke="#94a3b8" strokeWidth="1.2" />
        {/* Shaft */}
        <line x1="0" y1="12" x2="0" y2="-10" stroke="#e2e8f0" strokeWidth="2.4" />
        {isForehand ? (
          <>
            {/* Vertical narrow profile = forehand */}
            <rect x="-2.2" y="-42" width="4.4" height="32" rx="2.2" fill="#0ea5e9" stroke="#bae6fd" strokeWidth="1.2" />
            {/* Hand wrap */}
            <rect x="-7" y="18" width="14" height="14" rx="4" fill="#38bdf8" fillOpacity="0.28" stroke="#38bdf8" strokeWidth="1.4" />
            <text x="0" y="46" textAnchor="middle" fill="#bae6fd" fontSize="7.5" fontWeight="700">
              Muka Miring
            </text>
          </>
        ) : (
          <>
            {/* Wide face facing viewer = backhand push */}
            <ellipse cx="0" cy="-26" rx="13" ry="16" fill="#0f172a" stroke="#facc15" strokeWidth="2.2" />
            <line x1="-10" y1="-26" x2="10" y2="-26" stroke="#facc15" strokeOpacity="0.45" strokeWidth="1" />
            <line x1="0" y1="-40" x2="0" y2="-12" stroke="#facc15" strokeOpacity="0.45" strokeWidth="1" />
            {/* Thumb pressing up */}
            <rect x="-3.5" y="15" width="7" height="17" rx="3.5" fill="#facc15" />
            <text x="0" y="46" textAnchor="middle" fill="#fef08a" fontSize="7.5" fontWeight="700">
              Dorong Ibu Jari
            </text>
          </>
        )}
      </g>
    </svg>
  );
}

function GripCard({ grip }: { grip: BadmintonGripMeta }) {
  return (
    <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-900/85 p-2.5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-xs font-extrabold text-slate-100">{grip.name}</div>
          <div className="text-[10px] font-semibold" style={{ color: grip.accent }}>
            {grip.nickname}
          </div>
        </div>
        <span
          className="h-2.5 w-2.5 rounded-full shrink-0"
          style={{ backgroundColor: grip.accent }}
        />
      </div>

      <GripDiagramSvg id={grip.id} />

      <ul className="space-y-1 text-[11px] leading-snug text-slate-300">
        {grip.howTo.map((step, i) => (
          <li key={i} className="flex gap-1.5">
            <span className="font-bold shrink-0" style={{ color: grip.accent }}>
              {i + 1}.
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ul>

      <div className="rounded-md bg-slate-950/80 px-2 py-1.5 text-[10px] leading-snug">
        <span className="font-bold text-emerald-400">Dipakai untuk: </span>
        <span className="text-slate-300">{grip.usedFor}</span>
      </div>
      <div className="rounded-md bg-rose-950/40 px-2 py-1.5 text-[10px] leading-snug border border-rose-500/20">
        <span className="font-bold text-rose-300">Hindari: </span>
        <span className="text-slate-300">{grip.mistake}</span>
      </div>
    </div>
  );
}

export function BadmintonGripCards() {
  return (
    <div className="space-y-2.5 text-xs">
      {BADMINTON_GRIPS.map((grip) => (
        <GripCard key={grip.id} grip={grip} />
      ))}
    </div>
  );
}
