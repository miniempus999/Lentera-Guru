import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Eye,
  EyeOff,
  Gauge,
  HelpCircle,
  Lightbulb,
  Maximize2,
  Minimize2,
  Music,
  Pause,
  PenTool,
  Play,
  Printer,
  Scale,
  Type,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { sportAudio, type SportSlug } from '../lib/sportAudioEngine';
import { SPORT_TEACHING_PACKS } from '../lib/sportComparisonData';
import { SPORT_QUICK_PACKS } from '../lib/sportQuickData';
import { TacticalDrawOverlay } from './TacticalDrawOverlay';
import { ComparePostureModal } from './ComparePostureModal';
import { LkpdPrintModal } from './LkpdPrintModal';
import { QuickQuizModal } from './QuickQuizModal';
import { PracticeRubricModal } from './PracticeRubricModal';

export type SubtitleSize = 'normal' | 'large' | 'projector';

export interface TechniqueGuideInfo {
  title: string;
  description: string;
  cue?: string;
  extra?: string;
  extraLabel?: string;
}

export interface PhaseControlProps {
  isPlaying: boolean;
  onTogglePlay: () => void;
  onStepPrev: () => void;
  onStepNext: () => void;
  speed: number;
  onCycleSpeed: () => void;
}

interface TechniqueSubtitleBarProps {
  badge: string;
  caption: string;
  accent?: 'sky' | 'amber' | 'teal' | 'emerald' | 'orange' | 'rose';
  isAlert?: boolean;
  guide?: TechniqueGuideInfo | null;
  sport?: SportSlug;
  onDemoViolation?: (violationId: string) => void;
  phaseControl?: PhaseControlProps;
}

const STORAGE_SIZE_KEY = 'volitrack_subtitle_size';
const STORAGE_VOICE_KEY = 'volitrack_voice_enabled';
const CHANGE_EVENT = 'volitrack-subtitle-size-change';
const VOICE_EVENT = 'volitrack-voice-change';

const SIZE_ORDER: SubtitleSize[] = ['normal', 'large', 'projector'];

const SIZE_LABELS: Record<SubtitleSize, string> = {
  normal: 'Normal',
  large: 'Besar',
  projector: 'Proyektor',
};

const ACCENT_MAP: Record<
  NonNullable<TechniqueSubtitleBarProps['accent']>,
  { border: string; badgeBg: string; cueBorder: string; cueText: string; guideBtn: string }
> = {
  sky: {
    border: 'border-sky-400/50',
    badgeBg: 'bg-sky-400 text-slate-950',
    cueBorder: 'border-sky-400/40 bg-sky-950/60',
    cueText: 'text-sky-300',
    guideBtn: 'border-sky-400/50 text-sky-200 hover:bg-sky-500/20',
  },
  amber: {
    border: 'border-amber-400/55',
    badgeBg: 'bg-amber-400 text-slate-950',
    cueBorder: 'border-amber-400/40 bg-amber-950/55',
    cueText: 'text-amber-300',
    guideBtn: 'border-amber-400/50 text-amber-200 hover:bg-amber-500/20',
  },
  teal: {
    border: 'border-teal-400/50',
    badgeBg: 'bg-teal-400 text-slate-950',
    cueBorder: 'border-teal-400/40 bg-teal-950/55',
    cueText: 'text-teal-300',
    guideBtn: 'border-teal-400/50 text-teal-200 hover:bg-teal-500/20',
  },
  emerald: {
    border: 'border-emerald-400/50',
    badgeBg: 'bg-emerald-400 text-slate-950',
    cueBorder: 'border-emerald-400/40 bg-emerald-950/55',
    cueText: 'text-emerald-300',
    guideBtn: 'border-emerald-400/50 text-emerald-200 hover:bg-emerald-500/20',
  },
  orange: {
    border: 'border-orange-400/50',
    badgeBg: 'bg-orange-400 text-slate-950',
    cueBorder: 'border-orange-400/40 bg-orange-950/55',
    cueText: 'text-orange-300',
    guideBtn: 'border-orange-400/50 text-orange-200 hover:bg-orange-500/20',
  },
  rose: {
    border: 'border-rose-400/65',
    badgeBg: 'bg-rose-500 text-white',
    cueBorder: 'border-rose-400/45 bg-rose-950/60',
    cueText: 'text-rose-300',
    guideBtn: 'border-rose-400/60 text-rose-200 hover:bg-rose-500/25',
  },
};

function readStoredSize(): SubtitleSize {
  if (typeof window === 'undefined') return 'large';
  try {
    const val = window.localStorage.getItem(STORAGE_SIZE_KEY) as SubtitleSize | null;
    if (val === 'normal' || val === 'large' || val === 'projector') return val;
  } catch {
    // ignore storage errors
  }
  return 'large';
}

function readStoredVoice(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(STORAGE_VOICE_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * High-contrast TV-broadcast subtitle bar & unified classroom teaching toolkit for all 3D sports:
 * - Global font size (Normal / Besar / Proyektor)
 * - Indonesian TTS narration & synthesized sport SFX (whistle, hit, racket, bounce)
 * - Soft instrumental background music + 1–8 gymnastics rhythm metronome
 * - Phase stepper & slow-motion controls
 * - Tactical board drawing overlay (Pen / Arrow / Circle)
 * - Side-by-side Benar vs Salah posture comparison modal
 * - Printable LKPD worksheet generator & HTML downloader
 * Zero backdrop-blur over WebGL.
 */
export function TechniqueSubtitleBar({
  badge,
  caption,
  accent = 'sky',
  isAlert = false,
  guide,
  sport,
  onDemoViolation,
  phaseControl,
}: TechniqueSubtitleBarProps) {
  const [size, setSize] = useState<SubtitleSize>(() => readStoredSize());
  const [voiceOn, setVoiceOn] = useState<boolean>(() => readStoredVoice());
  const [musicOn, setMusicOn] = useState<boolean>(() => sportAudio.isMusicActive());
  const [rhythmOn, setRhythmOn] = useState<boolean>(false);
  const [rhythmBeat, setRhythmBeat] = useState<number>(0);

  const [hidden, setHidden] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [drawOpen, setDrawOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [lkpdOpen, setLkpdOpen] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);
  const [rubricOpen, setRubricOpen] = useState(false);
  const [presentMode, setPresentMode] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.body.dataset.presentation === '1',
  );

  const [isSpeaking, setIsSpeaking] = useState(false);

  const prevBadgeRef = useRef(badge);
  const prevCaptionRef = useRef(caption);
  const prevAlertRef = useRef(isAlert);
  const currentSpeedRef = useRef(phaseControl?.speed ?? 1);
  currentSpeedRef.current = phaseControl?.speed ?? 1;

  const setPresentation = (next: boolean) => {
    setPresentMode(next);
    if (typeof document !== 'undefined') {
      if (next) {
        document.body.dataset.presentation = '1';
        void document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        delete document.body.dataset.presentation;
        if (document.fullscreenElement) {
          void document.exitFullscreen?.().catch(() => {});
        }
      }
      window.setTimeout(() => window.dispatchEvent(new Event('resize')), 60);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && presentMode && !drawOpen && !compareOpen && !lkpdOpen && !quizOpen && !rubricOpen) {
        setPresentation(false);
      }
    };
    const onFsChange = () => {
      if (!document.fullscreenElement && document.body.dataset.presentation === '1') {
        delete document.body.dataset.presentation;
        setPresentMode(false);
        window.setTimeout(() => window.dispatchEvent(new Event('resize')), 60);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, [presentMode, drawOpen, compareOpen, lkpdOpen, quizOpen, rubricOpen]);

  useEffect(() => {
    const onSizeSync = (e: Event) => {
      const next = (e as CustomEvent<SubtitleSize>).detail;
      if (next === 'normal' || next === 'large' || next === 'projector') setSize(next);
    };
    const onVoiceSync = (e: Event) => {
      setVoiceOn(Boolean((e as CustomEvent<boolean>).detail));
    };
    window.addEventListener(CHANGE_EVENT, onSizeSync);
    window.addEventListener(VOICE_EVENT, onVoiceSync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, onSizeSync);
      window.removeEventListener(VOICE_EVENT, onVoiceSync);
    };
  }, []);

  // Keep engine voice flag synced immediately for phase-end locks
  useEffect(() => {
    sportAudio.setVoiceEnabled(voiceOn);
  }, [voiceOn]);

  // Track live speaking state & stop audio cleanly on unmount
  useEffect(() => {
    sportAudio.setVoiceEnabled(voiceOn);
    const unsub = sportAudio.subscribeSpeaking(setIsSpeaking);
    return () => {
      unsub();
      sportAudio.stopRhythm();
      sportAudio.stopSpeech();
    };
  }, []);

  // Announce phase/caption updates with sync-hold so movement never leaves narration behind
  useEffect(() => {
    const badgeChanged = prevBadgeRef.current !== badge;
    const captionChanged = prevCaptionRef.current !== caption;
    const alertTriggered = !prevAlertRef.current && isAlert;
    prevBadgeRef.current = badge;
    prevCaptionRef.current = caption;
    prevAlertRef.current = isAlert;

    if (!voiceOn) return;
    const spd = currentSpeedRef.current;
    const speechRate = spd <= 0.25 ? 0.92 : spd <= 0.5 ? 0.98 : spd >= 1.5 ? 1.15 : 1.06;
    const shouldHold = !rhythmOn && Boolean(phaseControl ? phaseControl.isPlaying : false);

    if (alertTriggered && sport) {
      sportAudio.playSfx('whistle');
      sportAudio.speak(`Perhatian! ${badge}. ${caption}`, {
        force: true,
        rate: speechRate,
        syncHold: shouldHold,
      });
      return;
    }
    if ((badgeChanged || captionChanged) && !rhythmOn && caption.trim()) {
      if (badgeChanged && sport) sportAudio.playSportTransitionSfx(sport, isAlert);
      sportAudio.speak(caption, {
        force: badgeChanged,
        rate: speechRate,
        syncHold: shouldHold,
      });
    }
  }, [badge, caption, isAlert, voiceOn, sport, rhythmOn, phaseControl?.isPlaying]);

  const cycleSize = () => {
    const next = SIZE_ORDER[(SIZE_ORDER.indexOf(size) + 1) % SIZE_ORDER.length];
    setSize(next);
    try {
      window.localStorage.setItem(STORAGE_SIZE_KEY, next);
    } catch {
      // ignore
    }
    window.dispatchEvent(new CustomEvent<SubtitleSize>(CHANGE_EVENT, { detail: next }));
  };

  const toggleVoice = () => {
    const next = !voiceOn;
    setVoiceOn(next);
    try {
      window.localStorage.setItem(STORAGE_VOICE_KEY, next ? '1' : '0');
    } catch {
      // ignore
    }
    window.dispatchEvent(new CustomEvent<boolean>(VOICE_EVENT, { detail: next }));
    sportAudio.setRhythmVoice(next);
    if (next) {
      const spd = currentSpeedRef.current;
      const speechRate = spd <= 0.25 ? 0.92 : spd <= 0.5 ? 0.98 : spd >= 1.5 ? 1.15 : 1.06;
      if (sport) sportAudio.playSportTransitionSfx(sport, isAlert);
      sportAudio.speak(`${badge}. ${caption}`, {
        force: true,
        rate: speechRate,
        syncHold: Boolean(phaseControl?.isPlaying && !rhythmOn),
      });
    } else {
      sportAudio.stopSpeech();
    }
  };

  const toggleMusic = () => {
    if (musicOn) {
      sportAudio.stopMusic();
      setMusicOn(false);
    } else {
      sportAudio.startMusic();
      setMusicOn(true);
    }
  };

  const toggleRhythm = () => {
    if (rhythmOn) {
      sportAudio.stopRhythm();
      setRhythmOn(false);
      setRhythmBeat(0);
    } else {
      setRhythmOn(true);
      sportAudio.startRhythm(92, voiceOn, (b) => setRhythmBeat(b));
    }
  };

  const readGuideAloud = () => {
    if (!guide) return;
    const parts = [guide.title, guide.description];
    if (guide.cue) parts.push(`Poin kunci: ${guide.cue}`);
    if (guide.extra) parts.push(`${guide.extraLabel ?? 'Catatan'}: ${guide.extra}`);
    sportAudio.speak(parts.join('. '), { force: true });
  };

  const styles = isAlert ? ACCENT_MAP.rose : ACCENT_MAP[accent];
  const pack = sport ? SPORT_TEACHING_PACKS[sport] : null;
  const quickPack = sport ? SPORT_QUICK_PACKS[sport] : null;

  const captionClass =
    size === 'projector'
      ? 'text-[15px] sm:text-[18px] leading-snug font-semibold'
      : size === 'large'
        ? 'text-[13px] sm:text-[15px] leading-snug font-medium'
        : 'text-[12px] sm:text-[13px] leading-snug font-medium';

  const guideTitleClass =
    size === 'projector'
      ? 'text-base sm:text-lg'
      : size === 'large'
        ? 'text-sm sm:text-base'
        : 'text-xs sm:text-sm';

  const guideBodyClass =
    size === 'projector'
      ? 'text-sm sm:text-base leading-relaxed'
      : size === 'large'
        ? 'text-[13px] sm:text-sm leading-relaxed'
        : 'text-xs leading-relaxed';

  const speedLabel = phaseControl
    ? phaseControl.speed === 0.25
      ? '0.25×'
      : phaseControl.speed === 0.5
        ? '0.5×'
        : phaseControl.speed === 1.5
          ? '1.5×'
          : '1×'
    : '1×';

  return (
    <>
      <TacticalDrawOverlay open={drawOpen} onClose={() => setDrawOpen(false)} />
      {pack && (
        <>
          <ComparePostureModal
            open={compareOpen}
            onClose={() => setCompareOpen(false)}
            pack={pack}
            onDemoViolation={onDemoViolation}
          />
          <LkpdPrintModal open={lkpdOpen} onClose={() => setLkpdOpen(false)} pack={pack} />
        </>
      )}
      {quickPack && (
        <>
          <QuickQuizModal open={quizOpen} onClose={() => setQuizOpen(false)} pack={quickPack} />
          <PracticeRubricModal
            open={rubricOpen}
            onClose={() => setRubricOpen(false)}
            pack={quickPack}
          />
        </>
      )}

      {hidden ? (
        <div className="pointer-events-auto flex justify-center">
          <button
            type="button"
            onClick={() => setHidden(false)}
            className="flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-950/92 px-3 py-1 text-[11px] font-bold text-slate-200 hover:bg-slate-800 cursor-pointer shadow-lg"
            title="Tampilkan teks penjelasan teknik"
          >
            <Eye className="h-3.5 w-3.5 text-sky-400" />
            Tampilkan Penjelasan
          </button>
        </div>
      ) : (
        <div className="pointer-events-auto flex w-full max-w-[min(920px,96vw)] flex-col items-center gap-1.5">
          {/* Collapsible Panduan Card */}
          {showGuide && guide && (
            <div
              className={`w-full rounded-2xl border ${styles.border} bg-slate-950/95 p-3.5 text-slate-100 shadow-2xl space-y-2`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider shrink-0 ${styles.badgeBg}`}
                  >
                    Panduan
                  </span>
                  <h3 className={`font-extrabold text-white truncate ${guideTitleClass}`}>
                    {guide.title}
                  </h3>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={readGuideAloud}
                    className="flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-950/50 px-2 py-1 text-[11px] font-bold text-sky-200 hover:bg-sky-900/60 cursor-pointer"
                    title="Bacakan panduan ini dalam bahasa Indonesia"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Bacakan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowGuide(false)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                    aria-label="Tutup panduan"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <p className={`text-slate-200 ${guideBodyClass}`}>{guide.description}</p>
              {guide.cue && (
                <div className={`flex items-start gap-2 rounded-xl border px-3 py-2 ${styles.cueBorder}`}>
                  <Lightbulb className={`h-4 w-4 mt-0.5 shrink-0 ${styles.cueText}`} />
                  <div className={guideBodyClass}>
                    <span className={`font-extrabold ${styles.cueText}`}>Poin Kunci: </span>
                    <span className="text-slate-100">{guide.cue}</span>
                  </div>
                </div>
              )}
              {guide.extra && (
                <div className="rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-2">
                  <div className={guideBodyClass}>
                    <span className="font-extrabold text-amber-300">
                      {guide.extraLabel ?? 'Catatan'}:{' '}
                    </span>
                    <span className="text-slate-200">{guide.extra}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Classroom Teaching Tools Strip: Audio, Music, Rhythm 1-8, Phase Stepper, Draw, Compare, LKPD */}
          {pack && (
            <div className="flex max-w-full items-center justify-center gap-1 overflow-x-auto rounded-full border border-slate-700/85 bg-slate-950/92 px-2 py-1 shadow-xl">
              {phaseControl && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      sportAudio.releaseHold();
                      phaseControl.onStepPrev();
                    }}
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer shrink-0"
                    title="Mundur fase gerakan"
                    aria-label="Mundur fase"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sportAudio.releaseHold();
                      phaseControl.onTogglePlay();
                    }}
                    className={`flex h-6 items-center gap-1 rounded-full px-2 text-[10px] font-extrabold cursor-pointer shrink-0 ${
                      phaseControl.isPlaying
                        ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                        : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                    }`}
                    title={phaseControl.isPlaying ? 'Jeda gerakan di titik ini' : 'Lanjutkan gerakan'}
                  >
                    {phaseControl.isPlaying ? (
                      <Pause className="h-3 w-3 fill-current" />
                    ) : (
                      <Play className="h-3 w-3 fill-current" />
                    )}
                    <span className="hidden sm:inline">{phaseControl.isPlaying ? 'Jeda' : 'Putar'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sportAudio.releaseHold();
                      phaseControl.onStepNext();
                    }}
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer shrink-0"
                    title="Maju fase gerakan"
                    aria-label="Maju fase"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={phaseControl.onCycleSpeed}
                    className="flex h-6 items-center gap-1 rounded-full bg-slate-800 px-2 text-[10px] font-extrabold text-amber-300 hover:bg-slate-700 cursor-pointer shrink-0"
                    title="Ubah kecepatan / Slow-Motion (0.25x / 0.5x / 1x)"
                  >
                    <Gauge className="h-3 w-3" />
                    <span>{speedLabel}</span>
                  </button>
                  <div className="mx-0.5 h-4 w-px bg-slate-700 shrink-0" />
                </>
              )}

              <button
                type="button"
                onClick={toggleVoice}
                className={`flex h-6 items-center gap-1 rounded-full px-2 text-[10px] font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                  voiceOn
                    ? 'bg-sky-400 text-slate-950'
                    : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                }`}
                title="Aktifkan/matikan narasi suara bahasa Indonesia (otomatis sinkron menunggu kalimat selesai)"
              >
                {voiceOn ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
                <span>{voiceOn && isSpeaking ? 'Bicara…' : 'Suara'}</span>
              </button>

              <button
                type="button"
                onClick={toggleMusic}
                className={`flex h-6 items-center gap-1 rounded-full px-2 text-[10px] font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                  musicOn
                    ? 'bg-emerald-400 text-slate-950'
                    : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                }`}
                title="Aktifkan/matikan musik latar ringan"
              >
                <Music className="h-3 w-3" />
                <span className="hidden sm:inline">Musik</span>
              </button>

              {sport === 'senam_lantai' && (
                <button
                  type="button"
                  onClick={toggleRhythm}
                  className={`flex h-6 items-center gap-1 rounded-full px-2 text-[10px] font-extrabold cursor-pointer whitespace-nowrap shrink-0 ${
                    rhythmOn
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800 text-amber-200 hover:bg-slate-700'
                  }`}
                  title="Mulai/hentikan hitungan ritme senam 1–8"
                >
                  <Activity className="h-3 w-3" />
                  <span>{rhythmOn ? `Hit. ${rhythmBeat || 1}/8` : 'Ritme 1–8'}</span>
                </button>
              )}

              <div className="mx-0.5 h-4 w-px bg-slate-700 shrink-0" />

              <button
                type="button"
                onClick={() => setDrawOpen((v) => !v)}
                className={`flex h-6 items-center gap-1 rounded-full px-2 text-[10px] font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                  drawOpen
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                }`}
                title="Coret langsung di atas layar 3D (panah, lingkaran, pena)"
              >
                <PenTool className="h-3 w-3" />
                <span className="hidden sm:inline">Pena</span>
              </button>

              <button
                type="button"
                onClick={() => setCompareOpen(true)}
                className="flex h-6 items-center gap-1 rounded-full bg-slate-800 px-2 text-[10px] font-bold text-slate-200 hover:bg-slate-700 cursor-pointer whitespace-nowrap shrink-0"
                title="Bandingkan gerakan benar vs kesalahan umum"
              >
                <Scale className="h-3 w-3 text-emerald-300" />
                <span className="hidden sm:inline">Benar/Salah</span>
              </button>

              <button
                type="button"
                onClick={() => setLkpdOpen(true)}
                className="flex h-6 items-center gap-1 rounded-full bg-slate-800 px-2 text-[10px] font-bold text-slate-200 hover:bg-slate-700 cursor-pointer whitespace-nowrap shrink-0"
                title="Cetak atau unduh ringkasan materi & LKPD"
              >
                <Printer className="h-3 w-3 text-sky-300" />
                <span>LKPD</span>
              </button>

              {quickPack && (
                <>
                  <button
                    type="button"
                    onClick={() => setQuizOpen(true)}
                    className="flex h-6 items-center gap-1 rounded-full bg-slate-800 px-2 text-[10px] font-bold text-slate-200 hover:bg-slate-700 cursor-pointer whitespace-nowrap shrink-0"
                    title="Kuis cepat 4 soal sesuai cabang olahraga ini"
                  >
                    <HelpCircle className="h-3 w-3 text-amber-300" />
                    <span>Kuis</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRubricOpen(true)}
                    className="flex h-6 items-center gap-1 rounded-full bg-slate-800 px-2 text-[10px] font-bold text-slate-200 hover:bg-slate-700 cursor-pointer whitespace-nowrap shrink-0"
                    title="Kartu rubrik penilaian praktik guru"
                  >
                    <ClipboardCheck className="h-3 w-3 text-emerald-300" />
                    <span className="hidden sm:inline">Rubrik</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => setPresentation(!presentMode)}
                className={`flex h-6 items-center gap-1 rounded-full px-2 text-[10px] font-extrabold cursor-pointer whitespace-nowrap shrink-0 ${
                  presentMode
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                }`}
                title="Mode presentasi layar penuh bersih (sembunyikan header & panel pinggir)"
              >
                {presentMode ? (
                  <Minimize2 className="h-3 w-3" />
                ) : (
                  <Maximize2 className="h-3 w-3 text-sky-300" />
                )}
                <span className="hidden sm:inline">{presentMode ? 'Keluar' : 'Presentasi'}</span>
              </button>
            </div>
          )}

          {/* Main High-Contrast Subtitle Bar */}
          <div
            className={`flex w-full items-center justify-between gap-2.5 rounded-2xl border ${styles.border} bg-slate-950/94 px-3 py-2 sm:px-4 sm:py-2.5 shadow-2xl`}
          >
            <div className="flex min-w-0 flex-1 items-start sm:items-center gap-2 sm:gap-3 flex-col sm:flex-row">
              <span
                className={`inline-flex items-center rounded-lg px-2.5 py-0.5 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider whitespace-nowrap shrink-0 ${styles.badgeBg}`}
              >
                {badge}
              </span>
              <p className={`text-slate-50 ${captionClass}`}>{caption}</p>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {guide && (
                <button
                  type="button"
                  onClick={() => setShowGuide((v) => !v)}
                  className={`flex items-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                    showGuide ? styles.badgeBg : styles.guideBtn
                  }`}
                  title="Buka panduan lengkap teknik ini"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Panduan</span>
                </button>
              )}
              <button
                type="button"
                onClick={cycleSize}
                className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-2 py-1.5 text-[11px] font-bold text-slate-200 hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                title="Ubah ukuran teks: Normal / Besar / Proyektor"
              >
                <Type className="h-3.5 w-3.5 text-amber-300" />
                <span className="hidden sm:inline">{SIZE_LABELS[size]}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowGuide(false);
                  setHidden(true);
                }}
                className="flex h-7 w-7 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
                title="Sembunyikan penjelasan"
                aria-label="Sembunyikan penjelasan"
              >
                <EyeOff className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
