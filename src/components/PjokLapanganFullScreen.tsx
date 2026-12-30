import React, { useEffect, useState } from "react";
import { ArrowLeft, Maximize2, Minimize2 } from "lucide-react";
import type { SportId } from "../pjok2/types/pjok";
import type { MateriAvatarStyle } from "../types";
import { sportAudio } from "../pjok2/lib/sportAudioEngine";
import { Pjok2Host } from "./Pjok2Host";
import { FloatingTeacherPresenter } from "./FloatingTeacherPresenter";

const KKG_LOGO_URL = "/assets/aistudio/WhatsApp_Image_2026-01-13_at_21.44.46_f2458d4e.jpeg";

const SPORT_LABELS: Record<SportId, string> = {
  bola_voli: "Bola Voli",
  sepak_bola: "Sepak Bola",
  bola_basket: "Bola Basket",
  bulu_tangkis: "Bulu Tangkis",
  atletik: "Atletik",
  senam_lantai: "Senam Lantai",
};

interface PjokLapanganFullScreenProps {
  initialSport?: SportId;
  schoolName?: string;
  getAuthToken?: () => Promise<string | null>;
  onBack: () => void;
  onNotify?: (text: string, type?: "success" | "error" | "info") => void;
}

export const PjokLapanganFullScreen: React.FC<PjokLapanganFullScreenProps> = ({
  initialSport = "bola_voli",
  schoolName,
  getAuthToken,
  onBack,
  onNotify,
}) => {
  const [activeSport, setActiveSport] = useState<SportId>(initialSport);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showPjokGuru, setShowPjokGuru] = useState(false);
  const [isGuruTalking, setIsGuruTalking] = useState(false);
  const [guruAvatarStyle, setGuruAvatarStyle] = useState<MateriAvatarStyle>("guru_pjok");

  useEffect(() => {
    setActiveSport(initialSport);
  }, [initialSport]);

  useEffect(() => {
    sportAudio.setAuthTokenProvider(getAuthToken ?? null);
    sportAudio.setAvatarStyle(guruAvatarStyle);
  }, [getAuthToken, guruAvatarStyle]);

  useEffect(() => {
    const unsub = sportAudio.subscribeSpeaking((speaking) => {
      setIsGuruTalking(speaking);
      if (speaking) {
        setShowPjokGuru(true);
      }
    });
    return () => {
      unsub();
    };
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const toggleBrowserFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      onNotify?.("Layar penuh browser tidak tersedia pada perangkat ini.", "info");
    }
  };

  const handleBack = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    }
    onBack();
  };

  return (
    <div className="fixed inset-0 z-40 h-screen w-screen flex flex-col bg-[#091224] text-white overflow-hidden">
      {/* Slim edge-to-edge top bar */}
      <header className="h-14 px-3 sm:px-5 bg-[#0c162b] border-b border-white/10 shrink-0 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handleBack}
            className="h-9 px-3.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali</span>
          </button>

          <div className="h-6 w-px bg-white/15 shrink-0 hidden sm:block" />

          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-bold text-emerald-300 whitespace-nowrap hidden sm:inline">
              Lapangan 3D
            </span>
            <span className="text-white/30 hidden sm:inline" aria-hidden="true">
              /
            </span>
            <span className="text-xs sm:text-sm font-bold text-white truncate">
              {SPORT_LABELS[activeSport] || "Bola Voli"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <div className="hidden sm:flex items-center gap-2.5 pr-0.5">
            <div className="text-right leading-tight">
              <div className="text-xs sm:text-[13px] font-extrabold tracking-wide text-white">
                KKG PJOK
              </div>
              <div className="text-[11px] font-medium text-slate-300">Kec. Sukomoro</div>
            </div>
            <div className="w-10 h-10 rounded-full bg-white p-0.5 overflow-hidden ring-2 ring-white/30 shadow-md shrink-0">
              <img
                src={KKG_LOGO_URL}
                alt="Logo KKG PJOK Kec. Sukomoro"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain rounded-full"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowPjokGuru((v) => !v)}
            title={
              showPjokGuru
                ? "Sembunyikan karakter 3D Guru PJOK"
                : "Tampilkan karakter 3D Guru PJOK"
            }
            className={`h-9 pl-1 pr-3 rounded-lg border text-xs font-bold inline-flex items-center gap-2 transition whitespace-nowrap shrink-0 ${
              showPjokGuru
                ? "bg-emerald-500/25 border-emerald-300 text-white"
                : "bg-white/[0.08] hover:bg-white/[0.14] border-white/15 hover:border-emerald-400 text-white"
            }`}
          >
            <span className="w-7 h-7 rounded-md bg-gradient-to-b from-white to-slate-200 border border-white/60 overflow-hidden shrink-0 flex items-center justify-center">
              <img
                src="/assets/aistudio/Guru_PJOK_3f9901b9.jpeg"
                alt="Guru PJOK"
                draggable={false}
                className="w-full h-full object-contain object-top scale-[1.45] translate-y-[18%] select-none"
              />
            </span>
            <span className="hidden sm:inline">
              {showPjokGuru ? "Karakter Aktif" : "Karakter 3D"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void toggleBrowserFullscreen()}
            title={isFullscreen ? "Keluar layar penuh" : "Perbesar layar penuh"}
            className="h-9 px-3 sm:px-3.5 rounded-lg bg-[#FACC15] hover:bg-[#FDE047] text-[#0F172A] text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">
              {isFullscreen ? "Normal" : "Layar Penuh"}
            </span>
          </button>
        </div>
      </header>

      {/* Full remaining viewport for the 3D court */}
      <main className="flex-1 min-h-0 w-full flex overflow-hidden">
        <Pjok2Host
          mode="lapangan"
          initialSport={initialSport}
          fullScreen
          schoolName={schoolName}
          getAuthToken={getAuthToken}
          onSportChange={setActiveSport}
          onNotify={onNotify}
        />
      </main>

      {showPjokGuru && (
        <FloatingTeacherPresenter
          avatarStyle={guruAvatarStyle}
          isTalking={isGuruTalking}
          onChangeAvatar={(next) => {
            sportAudio.stopSpeech();
            setGuruAvatarStyle(next);
            sportAudio.setAvatarStyle(next);
          }}
          onHide={() => setShowPjokGuru(false)}
          storageKey="lentera_pjok_lapangan_guru_v1"
          defaultScale={0.95}
          bottomClearance={36}
          zIndexClass="z-50"
        />
      )}
    </div>
  );
};
