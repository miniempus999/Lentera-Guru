import { useState } from 'react';
import { ChevronLeft, ChevronRight, Menu, X } from 'lucide-react';
import type { SportId } from '../types/pjok';

interface LabSportItem {
  id: SportId;
  label: string;
  short: string;
  dotColor: string;
}

const ALL_LAB_SPORTS: LabSportItem[] = [
  { id: 'bola_voli', label: 'Bola Voli', short: 'V', dotColor: '#38BDF8' },
  { id: 'sepak_bola', label: 'Sepak Bola', short: 'SB', dotColor: '#34D399' },
  { id: 'bola_basket', label: 'Bola Basket', short: 'B', dotColor: '#FB923C' },
  { id: 'bulu_tangkis', label: 'Bulu Tangkis', short: 'BT', dotColor: '#2DD4BF' },
  { id: 'atletik', label: 'Atletik', short: 'A', dotColor: '#FACC15' },
  { id: 'senam_lantai', label: 'Senam Lantai', short: 'S', dotColor: '#A78BFA' },
];

interface LabSidebarProps {
  activeSport: SportId;
  onChangeSport: (sport: SportId) => void;
}

export function LabSidebar({ activeSport, onChangeSport }: LabSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeSportMeta =
    ALL_LAB_SPORTS.find((sp) => sp.id === activeSport) ?? ALL_LAB_SPORTS[0];

  const handleSelectSport = (sport: SportId) => {
    onChangeSport(sport);
    setMobileOpen(false);
  };

  const sidebarContent = (isCompact: boolean) => (
    <div className="flex flex-col h-full min-h-0">
      {/* Header / Collapse toggle */}
      <div className="shrink-0 flex items-center justify-between gap-2 px-3 h-11 border-b border-white/10">
        {!isCompact && (
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300 truncate">
            Lapangan 3D
          </span>
        )}
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          title={isCompact ? 'Perluas menu kiri' : 'Perkecil menu kiri'}
          aria-label={isCompact ? 'Perluas menu kiri' : 'Perkecil menu kiri'}
          className="hidden md:inline-flex items-center justify-center w-7 h-7 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0 mx-auto"
        >
          {isCompact ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Tutup menu"
          className="md:hidden inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Vertical Sport List */}
      <div className="flex-1 min-h-0 overflow-y-auto px-2 py-3 space-y-1">
        {!isCompact && (
          <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Cabang Olahraga
          </p>
        )}
        {ALL_LAB_SPORTS.map((sp) => {
          const active = activeSport === sp.id;
          return (
            <button
              key={sp.id}
              type="button"
              onClick={() => handleSelectSport(sp.id)}
              title={sp.label}
              className={`relative w-full flex items-center ${isCompact ? 'justify-center px-0' : 'gap-2.5 px-2.5'} min-h-[40px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#FACC15] text-[#0F172A] shadow-sm'
                  : 'text-blue-100 hover:bg-white/10 hover:text-white'
              }`}
            >
              {isCompact ? (
                <span className="text-[11px] font-extrabold">{sp.short}</span>
              ) : (
                <>
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/15"
                    style={{
                      backgroundColor: active ? '#0F172A' : sp.dotColor,
                    }}
                  />
                  <span className="truncate">{sp.label}</span>
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Compact Header Trigger */}
      <div className="md:hidden shrink-0 flex items-center justify-between gap-2 px-3 h-11 bg-[#13264D] border-b border-white/15 text-white">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="inline-flex items-center gap-2 h-8 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-extrabold cursor-pointer shrink-0"
        >
          <Menu className="w-4 h-4 text-[#FACC15]" />
          <span>Cabang</span>
        </button>
        <div className="min-w-0 flex items-center gap-2 text-xs font-bold truncate">
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: activeSportMeta.dotColor }}
          />
          <span className="truncate">{activeSportMeta.label}</span>
        </div>
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="absolute inset-0 bg-slate-950/65"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-[236px] max-w-[80vw] h-full bg-[#13264D] border-r border-white/15 text-white shadow-2xl">
            {sidebarContent(false)}
          </aside>
        </div>
      )}

      {/* Desktop Docked Left Vertical Sidebar */}
      <aside
        aria-label="Pilih cabang olahraga Lapangan 3D"
        className={`hidden md:flex shrink-0 flex-col bg-[#13264D] border-r border-white/15 text-white transition-[width] duration-200 ${
          collapsed ? 'w-[54px]' : 'w-[208px]'
        }`}
      >
        {sidebarContent(collapsed)}
      </aside>
    </>
  );
}
