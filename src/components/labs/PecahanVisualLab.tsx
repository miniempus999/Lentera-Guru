import React, { useState } from "react";

function FractionPizza({
  num,
  den,
  color,
}: {
  num: number;
  den: number;
  color: string;
}) {
  const cx = 80;
  const cy = 80;
  const r = 68;
  const slices = Array.from({ length: den }, (_, i) => {
    const startAngle = (i / den) * Math.PI * 2 - Math.PI / 2;
    const endAngle = ((i + 1) / den) * Math.PI * 2 - Math.PI / 2;
    const x1 = cx + r * Math.cos(startAngle);
    const y1 = cy + r * Math.sin(startAngle);
    const x2 = cx + r * Math.cos(endAngle);
    const y2 = cy + r * Math.sin(endAngle);
    const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;
    const d =
      den === 1
        ? `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`
        : `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
    return { i, d, filled: i < num };
  });

  return (
    <svg viewBox="0 0 160 160" className="w-36 h-36 sm:w-44 sm:h-44 mx-auto">
      <circle cx={cx} cy={cy} r={r + 4} fill="#fef3c7" stroke="#d97706" strokeWidth="2.5" />
      {slices.map((s) => (
        <path
          key={s.i}
          d={s.d}
          fill={s.filled ? color : "#f8fafc"}
          stroke="#ffffff"
          strokeWidth="2.5"
        />
      ))}
    </svg>
  );
}

export const PecahanVisualLab: React.FC = () => {
  const [aNum, setANum] = useState(1);
  const [aDen, setADen] = useState(2);
  const [bNum, setBNum] = useState(2);
  const [bDen, setBDen] = useState(4);

  const aVal = aNum / aDen;
  const bVal = bNum / bDen;
  const cmpSymbol =
    Math.abs(aVal - bVal) < 0.0001 ? "=" : aVal > bVal ? ">" : "<";
  const cmpText =
    cmpSymbol === "="
      ? "Sama besar (pecahan senilai!)"
      : cmpSymbol === ">"
        ? "Pecahan A lebih besar dari B"
        : "Pecahan A lebih kecil dari B";

  return (
    <div className="rounded-3xl bg-gradient-to-br from-[#eff6ff] via-white to-[#ecfdf5] border border-sky-200 p-5 sm:p-6 space-y-5 text-slate-900">
      <div>
        <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0b5ed7]">
          Simulasi Interaktif Matematika
        </div>
        <h3 className="font-lentera font-extrabold text-lg text-slate-900">
          Lab Pecahan Visual — Bandingkan Pizza &amp; Batang
        </h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-4 items-center">
        {/* Fraction A */}
        <div className="bg-white border-2 border-sky-200 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#0b5ed7]">Pecahan A</span>
            <span className="font-mono text-xs text-slate-500">
              {aVal.toFixed(2)} · {Math.round(aVal * 100)}%
            </span>
          </div>
          <FractionPizza num={aNum} den={aDen} color="#0ea5e9" />
          <div className="h-4 rounded-full bg-slate-100 border border-slate-200 overflow-hidden flex">
            {Array.from({ length: aDen }, (_, i) => (
              <div
                key={i}
                className="flex-1 border-r last:border-r-0 border-white"
                style={{ backgroundColor: i < aNum ? "#0ea5e9" : "transparent" }}
              />
            ))}
          </div>
          <div className="space-y-1.5 text-xs">
            <label className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-600">Pembilang (atas)</span>
              <input
                type="range"
                min={0}
                max={aDen}
                value={aNum}
                onChange={(e) => setANum(Number(e.target.value))}
                className="w-28 accent-[#0ea5e9]"
              />
              <strong className="font-mono w-4 text-right">{aNum}</strong>
            </label>
            <label className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-600">Penyebut (bawah)</span>
              <input
                type="range"
                min={1}
                max={12}
                value={aDen}
                onChange={(e) => {
                  const d = Number(e.target.value);
                  setADen(d);
                  if (aNum > d) setANum(d);
                }}
                className="w-28 accent-[#0ea5e9]"
              />
              <strong className="font-mono w-4 text-right">{aDen}</strong>
            </label>
          </div>
        </div>

        {/* Comparison Badge */}
        <div className="text-center space-y-1 px-2">
          <div className="font-lentera font-extrabold text-3xl text-slate-900">
            {aNum}/{aDen} <span className="text-[#0b5ed7]">{cmpSymbol}</span> {bNum}/{bDen}
          </div>
          <div className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full inline-block">
            {cmpText}
          </div>
        </div>

        {/* Fraction B */}
        <div className="bg-white border-2 border-emerald-200 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-emerald-700">Pecahan B</span>
            <span className="font-mono text-xs text-slate-500">
              {bVal.toFixed(2)} · {Math.round(bVal * 100)}%
            </span>
          </div>
          <FractionPizza num={bNum} den={bDen} color="#10b981" />
          <div className="h-4 rounded-full bg-slate-100 border border-slate-200 overflow-hidden flex">
            {Array.from({ length: bDen }, (_, i) => (
              <div
                key={i}
                className="flex-1 border-r last:border-r-0 border-white"
                style={{ backgroundColor: i < bNum ? "#10b981" : "transparent" }}
              />
            ))}
          </div>
          <div className="space-y-1.5 text-xs">
            <label className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-600">Pembilang (atas)</span>
              <input
                type="range"
                min={0}
                max={bDen}
                value={bNum}
                onChange={(e) => setBNum(Number(e.target.value))}
                className="w-28 accent-[#10b981]"
              />
              <strong className="font-mono w-4 text-right">{bNum}</strong>
            </label>
            <label className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-600">Penyebut (bawah)</span>
              <input
                type="range"
                min={1}
                max={12}
                value={bDen}
                onChange={(e) => {
                  const d = Number(e.target.value);
                  setBDen(d);
                  if (bNum > d) setBNum(d);
                }}
                className="w-28 accent-[#10b981]"
              />
              <strong className="font-mono w-4 text-right">{bDen}</strong>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
