import React, { useEffect, useRef, useState } from "react";
import { Check, Loader2, Play, Square, Volume2, X, AlertCircle } from "lucide-react";
import type { MateriAvatarStyle } from "../types";
import {
  loadTtsVoicePrefs,
  saveSelectedTtsVoice,
  TTS_VOICE_PRESETS,
  type TtsVoiceId,
  type TtsVoicePreset,
} from "../utils/ttsVoices";

interface TtsVoicePreviewModalProps {
  open: boolean;
  activeAvatarStyle: MateriAvatarStyle;
  getAuthToken?: () => Promise<string | null>;
  onClose: () => void;
  onSelectVoice?: (avatarStyle: MateriAvatarStyle, voiceId: TtsVoiceId) => void;
  onNotify?: (text: string, type?: "success" | "error" | "info") => void;
}

const AVATAR_LABELS: Array<{ id: MateriAvatarStyle; label: string }> = [
  { id: "guru_pjok", label: "Guru PJOK" },
  { id: "pak_guru", label: "Pak Guru" },
  { id: "bu_guru", label: "Bu Guru" },
];

export const TtsVoicePreviewModal: React.FC<TtsVoicePreviewModalProps> = ({
  open,
  activeAvatarStyle,
  getAuthToken,
  onClose,
  onSelectVoice,
  onNotify,
}) => {
  const [prefs, setPrefs] = useState<Record<MateriAvatarStyle, TtsVoiceId>>(() =>
    loadTtsVoicePrefs()
  );
  const [playingId, setPlayingId] = useState<TtsVoiceId | null>(null);
  const [loadingId, setLoadingId] = useState<TtsVoiceId | null>(null);
  const [lastEngine, setLastEngine] = useState<"ai" | "browser" | null>(null);
  const [fallbackReason, setFallbackReason] = useState<string>("");

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const cacheRef = useRef<Map<TtsVoiceId, string>>(new Map());
  const sessionRef = useRef(0);

  const stopPreview = () => {
    sessionRef.current += 1;
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } catch {
        // noop
      }
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // noop
      }
    }
    setPlayingId(null);
    setLoadingId(null);
  };

  useEffect(() => {
    if (open) {
      setPrefs(loadTtsVoicePrefs());
      setLastEngine(null);
      setFallbackReason("");
    } else {
      stopPreview();
    }
  }, [open]);

  useEffect(() => {
    return () => {
      stopPreview();
      cacheRef.current.forEach((url) => URL.revokeObjectURL(url));
      cacheRef.current.clear();
    };
  }, []);

  if (!open) return null;

  const playBlob = (url: string, voiceId: TtsVoiceId, sessionId: number) => {
    const audio = new Audio(url);
    audioRef.current = audio;
    audio.onplay = () => {
      if (sessionRef.current !== sessionId) return;
      setLoadingId(null);
      setPlayingId(voiceId);
      setLastEngine("ai");
      setFallbackReason("");
    };
    audio.onended = () => {
      if (sessionRef.current !== sessionId) return;
      audioRef.current = null;
      setPlayingId(null);
    };
    audio.onerror = () => {
      if (sessionRef.current !== sessionId) return;
      audioRef.current = null;
      setPlayingId(null);
      setLoadingId(null);
    };
    void audio.play().catch(() => {
      if (sessionRef.current === sessionId) {
        setPlayingId(null);
        setLoadingId(null);
      }
    });
  };

  const playBrowserSample = (preset: TtsVoicePreset, sessionId: number, reason: string) => {
    setLoadingId(null);
    setLastEngine("browser");
    setFallbackReason(reason);
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setPlayingId(null);
      return;
    }
    try {
      const u = new SpeechSynthesisUtterance(preset.sampleText);
      u.lang = "id-ID";
      u.rate = 0.95;
      u.pitch = preset.fallbackPitch;
      const voices = window.speechSynthesis.getVoices();
      const idVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("id"));
      const match =
        idVoices.find((v) =>
          preset.gender === "male"
            ? /ardi|male|pria/i.test(v.name)
            : /gadis|damayanti|female/i.test(v.name)
        ) || idVoices[0];
      if (match) u.voice = match;
      u.onstart = () => {
        if (sessionRef.current === sessionId) setPlayingId(preset.id);
      };
      u.onend = () => {
        if (sessionRef.current === sessionId) setPlayingId(null);
      };
      u.onerror = () => {
        if (sessionRef.current === sessionId) setPlayingId(null);
      };
      window.speechSynthesis.speak(u);
    } catch {
      setPlayingId(null);
    }
  };

  const handlePreview = async (preset: TtsVoicePreset) => {
    if (playingId === preset.id || loadingId === preset.id) {
      stopPreview();
      return;
    }
    stopPreview();
    const sessionId = sessionRef.current;

    const cached = cacheRef.current.get(preset.id);
    if (cached) {
      playBlob(cached, preset.id, sessionId);
      return;
    }

    setLoadingId(preset.id);
    try {
      const token = getAuthToken ? await getAuthToken() : null;
      if (!token) {
        playBrowserSample(
          preset,
          sessionId,
          "Silakan masuk dengan akun guru agar contoh suara AI dapat diputar."
        );
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          text: preset.sampleText,
          avatarStyle: preset.gender === "female" ? "bu_guru" : activeAvatarStyle === "bu_guru" ? "guru_pjok" : activeAvatarStyle,
          voice: preset.id,
        }),
        signal: controller.signal,
      });
      abortRef.current = null;
      if (sessionRef.current !== sessionId) return;

      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        audioBase64?: string;
        mimeType?: string;
        code?: string;
        error?: string;
      } | null;

      if (!res.ok || !data?.ok || !data.audioBase64) {
        const msg =
          data?.code === "NO_GEMINI_KEY"
            ? "Suara AI Gemini belum aktif pada akun/server ini (sementara memakai suara bawaan browser yang cenderung perempuan dan kaku)."
            : data?.error || "Layanan suara AI sedang sibuk, sementara memakai suara bawaan browser.";
        playBrowserSample(preset, sessionId, msg);
        return;
      }

      const binary = atob(data.audioBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blobUrl = URL.createObjectURL(
        new Blob([bytes], { type: data.mimeType || "audio/wav" })
      );
      cacheRef.current.set(preset.id, blobUrl);
      playBlob(blobUrl, preset.id, sessionId);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      if (sessionRef.current !== sessionId) return;
      playBrowserSample(
        preset,
        sessionId,
        "Tidak dapat terhubung ke layanan suara AI. Sementara memakai suara bawaan browser."
      );
    }
  };

  const handleAssign = (avatarStyle: MateriAvatarStyle, voiceId: TtsVoiceId) => {
    saveSelectedTtsVoice(avatarStyle, voiceId);
    setPrefs((prev) => ({ ...prev, [avatarStyle]: voiceId }));
    onSelectVoice?.(avatarStyle, voiceId);
    const avatarLabel = AVATAR_LABELS.find((a) => a.id === avatarStyle)?.label || avatarStyle;
    onNotify?.(`Suara ${voiceId} dipasang untuk ${avatarLabel}.`, "success");
  };

  const maleVoices = TTS_VOICE_PRESETS.filter((v) => v.gender === "male");
  const femaleVoices = TTS_VOICE_PRESETS.filter((v) => v.gender === "female");

  const renderVoiceCard = (preset: TtsVoicePreset) => {
    const isPlaying = playingId === preset.id;
    const isLoading = loadingId === preset.id;

    return (
      <div
        key={preset.id}
        className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5 space-y-3"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-lentera font-bold text-sm text-white">
                {preset.name}
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  preset.gender === "male"
                    ? "bg-sky-400/20 text-sky-200"
                    : "bg-pink-400/20 text-pink-200"
                }`}
              >
                {preset.genderLabel}
              </span>
              <span className="text-[11px] text-slate-400">
                · {preset.recommendedFor}
              </span>
            </div>
            <p className="text-xs text-slate-300">{preset.character}</p>
          </div>

          <button
            type="button"
            onClick={() => void handlePreview(preset)}
            className={`h-9 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition whitespace-nowrap ${
              isPlaying || isLoading
                ? "bg-rose-500 hover:bg-rose-600 text-white"
                : "bg-emerald-400 hover:bg-emerald-300 text-[#051020]"
            }`}
          >
            {isLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : isPlaying ? (
              <Square className="w-3 h-3" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            <span>{isLoading ? "Memuat..." : isPlaying ? "Stop" : "Dengar"}</span>
          </button>
        </div>

        <p className="text-[11px] text-slate-400 italic leading-relaxed">
          &ldquo;{preset.sampleText}&rdquo;
        </p>

        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-white/5">
          <span className="text-[10px] text-slate-400 mr-1">Pasang ke:</span>
          {AVATAR_LABELS.map((av) => {
            const active = prefs[av.id] === preset.id;
            return (
              <button
                key={av.id}
                type="button"
                onClick={() => handleAssign(av.id, preset.id)}
                className={`h-7 px-2.5 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 transition whitespace-nowrap ${
                  active
                    ? "bg-amber-400 text-[#051020]"
                    : "bg-white/[0.06] text-slate-200 hover:bg-white/[0.14]"
                }`}
              >
                {active && <Check className="w-3 h-3" />}
                <span>{av.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-sm p-4 flex items-center justify-center"
      onClick={() => {
        stopPreview();
        onClose();
      }}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] bg-[#0b1326] border border-white/15 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-400/15 border border-emerald-400/40 grid place-items-center text-emerald-300 shrink-0">
              <Volume2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-lentera font-bold text-base text-white truncate">
                Contoh &amp; Pilih Suara Guru AI
              </h3>
              <p className="text-xs text-slate-400 truncate">
                Dengarkan contoh suara laki-laki &amp; perempuan, lalu pasang ke karakter pilihanmu.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopPreview();
              onClose();
            }}
            className="w-8 h-8 rounded-lg bg-white/[0.08] hover:bg-white/[0.16] text-white grid place-items-center shrink-0 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {lastEngine === "browser" && fallbackReason && (
            <div className="rounded-xl bg-amber-500/10 border border-amber-400/40 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-100 leading-relaxed">
              <AlertCircle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
              <span>{fallbackReason}</span>
            </div>
          )}

          {lastEngine === "ai" && (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/40 px-3.5 py-2 text-xs text-emerald-200 font-medium">
              Memutar suara AI alami (bukan suara bawaan browser).
            </div>
          )}

          <section className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-sky-300">
              Suara Laki-laki (3 pilihan)
            </h4>
            <div className="grid grid-cols-1 gap-3">
              {maleVoices.map(renderVoiceCard)}
            </div>
          </section>

          <section className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-pink-300">
              Suara Perempuan (2 pilihan)
            </h4>
            <div className="grid grid-cols-1 gap-3">
              {femaleVoices.map(renderVoiceCard)}
            </div>
          </section>
        </div>

        <footer className="px-5 py-3 border-t border-white/10 flex items-center justify-between gap-3 shrink-0 bg-black/20">
          <div className="text-[11px] text-slate-400 truncate">
            Aktif: PJOK <strong className="text-white">{prefs.guru_pjok}</strong> · Pak{" "}
            <strong className="text-white">{prefs.pak_guru}</strong> · Bu{" "}
            <strong className="text-white">{prefs.bu_guru}</strong>
          </div>
          <button
            type="button"
            onClick={() => {
              stopPreview();
              onClose();
            }}
            className="h-9 px-4 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition shrink-0"
          >
            Selesai
          </button>
        </footer>
      </div>
    </div>
  );
};
