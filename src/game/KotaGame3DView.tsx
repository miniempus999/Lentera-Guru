import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, SkipForward, Volume2, VolumeX } from "lucide-react";
import { DEFAULT_BRAND_LOGO_URL, DEFAULT_LOADING_VIDEO_URL, useBrandLogo } from "../utils/brandLogo";

export interface KotaGame3DViewProps {
  onBack?: () => void;
  getAuthToken?: () => Promise<string | null>;
}

interface GameAiQuizRequest {
  type: "lg-game-ai-questions";
  requestId: string;
  subject?: string;
  grade?: string;
  topic?: string;
  difficulty?: string;
  count?: number;
}

interface GameTtsRequest {
  type: "lg-game-tts";
  requestId: string;
  text?: string;
  voice?: string;
  avatarStyle?: string;
}

interface NormalizedGameQuestion {
  q: string;
  image: string;
  options: [string, string, string, string];
  correct: number;
}

const MAX_TOTAL_QUESTIONS = 100;
const BATCH_SIZE = 20;

function buildGameFrameSrc(): string {
  const params = new URLSearchParams();
  let hash = "";

  if (typeof window !== "undefined") {
    const incoming = new URLSearchParams(window.location.search);
    for (const [k, v] of incoming.entries()) {
      if (k !== "from" && k !== "embed" && k !== "back") {
        params.set(k, v);
      }
    }
    hash = window.location.hash || "";
  }

  params.set("from", "lentera");
  params.set("embed", "1");
  return `/lentera-kelas.html?${params.toString()}${hash}`;
}

function normalizeKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function parseGeneratedQuestions(rawText: string): NormalizedGameQuestion[] {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  let parsed: unknown = null;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    const objStart = cleaned.indexOf("{");
    const objEnd = cleaned.lastIndexOf("}");
    const arrStart = cleaned.indexOf("[");
    const arrEnd = cleaned.lastIndexOf("]");

    const candidate =
      arrStart !== -1 && (objStart === -1 || arrStart < objStart) && arrEnd > arrStart
        ? cleaned.slice(arrStart, arrEnd + 1)
        : objStart !== -1 && objEnd > objStart
          ? cleaned.slice(objStart, objEnd + 1)
          : "";

    if (!candidate) {
      throw new Error("Respons AI belum berformat JSON yang valid. Silakan ulangi.");
    }
    parsed = JSON.parse(candidate);
  }

  const list = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === "object" && Array.isArray((parsed as { questions?: unknown[] }).questions)
      ? (parsed as { questions: unknown[] }).questions
      : [];

  const letterToIdx: Record<string, number> = { A: 0, B: 1, C: 2, D: 3 };
  const result: NormalizedGameQuestion[] = [];

  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const qText = String(rec.q ?? rec.question ?? rec.pertanyaan ?? "").trim();
    const rawOpts = Array.isArray(rec.options)
      ? rec.options
      : Array.isArray(rec.opsi)
        ? rec.opsi
        : [];
    const opts = rawOpts
      .map((opt) =>
        String(opt ?? "")
          .replace(/^[A-D]\s*[.)]\s*/i, "")
          .trim()
      )
      .filter(Boolean)
      .slice(0, 4);

    if (!qText || opts.length < 4) continue;

    let correct = 0;
    const rawCorrect = rec.correct ?? rec.answer ?? rec.kunci ?? rec.jawaban;
    if (typeof rawCorrect === "number" && Number.isFinite(rawCorrect)) {
      correct = Math.max(0, Math.min(3, Math.trunc(rawCorrect)));
    } else if (typeof rawCorrect === "string") {
      const upper = rawCorrect.trim().toUpperCase();
      if (upper in letterToIdx) {
        correct = letterToIdx[upper];
      } else {
        const asNum = parseInt(upper, 10);
        if (Number.isFinite(asNum) && asNum >= 0 && asNum <= 3) {
          correct = asNum;
        }
      }
    }

    result.push({
      q: qText,
      image: "",
      options: [opts[0], opts[1], opts[2], opts[3]],
      correct,
    });
  }

  return result;
}

export const KotaGame3DView: React.FC<KotaGame3DViewProps> = ({
  onBack,
  getAuthToken,
}) => {
  const { logoUrl, loadingVideoUrl } = useBrandLogo();
  const activeLogoUrl = logoUrl || DEFAULT_BRAND_LOGO_URL;
  const activeVideoUrl = loadingVideoUrl || DEFAULT_LOADING_VIDEO_URL;
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hideCalledRef = useRef(false);

  const [frameLoaded, setFrameLoaded] = useState(false);
  const [videoFinished, setVideoFinished] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [skipRequested, setSkipRequested] = useState(false);
  const [overlayVisible, setOverlayVisible] = useState(true);
  const [fadingOut, setFadingOut] = useState(false);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);

  const frameSrc = useMemo(() => buildGameFrameSrc(), []);

  const hideOverlay = useCallback(() => {
    if (hideCalledRef.current) return;
    hideCalledRef.current = true;
    setFadingOut(true);
    window.setTimeout(() => {
      setOverlayVisible(false);
    }, 450);
  }, []);

  const handleSkip = useCallback(() => {
    setSkipRequested(true);
    if (frameLoaded) {
      hideOverlay();
    }
  }, [frameLoaded, hideOverlay]);

  // Dismiss smoothly once iframe is loaded AND (intro finished, errored, or skipped)
  useEffect(() => {
    if (frameLoaded && (videoFinished || videoFailed || skipRequested)) {
      hideOverlay();
    }
  }, [frameLoaded, videoFinished, videoFailed, skipRequested, hideOverlay]);

  // Keep the game iframe logo synchronized with the active app brand logo
  useEffect(() => {
    if (!frameLoaded) return;
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(
      { type: "lg-brand-logo", logoUrl: activeLogoUrl },
      window.location.origin
    );
  }, [frameLoaded, activeLogoUrl]);

  // Playback lifecycle + safety timeout matching PjokIntroOverlay feel
  useEffect(() => {
    const video = videoRef.current;
    const safetyTimer = window.setTimeout(() => {
      setVideoFinished(true);
      setSkipRequested(true);
      hideOverlay();
    }, 15000);

    if (video) {
      const startPlayback = async () => {
        try {
          video.muted = false;
          await video.play();
          setMuted(false);
        } catch {
          try {
            video.muted = true;
            await video.play();
            setMuted(true);
          } catch {
            setVideoFailed(true);
          }
        }
      };
      void startPlayback();
    }

    return () => {
      window.clearTimeout(safetyTimer);
    };
  }, [hideOverlay]);

  // Allow quick keyboard skip (Escape / Enter / Space) like PjokIntroOverlay
  useEffect(() => {
    if (!overlayVisible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleSkip();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [overlayVisible, handleSkip]);

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !muted;
    video.muted = nextMuted;
    setMuted(nextMuted);
    if (!nextMuted && video.paused && !videoFinished) {
      void video.play().catch(() => {});
    }
  };

  useEffect(() => {
    const replyToFrame = (payload: Record<string, unknown>) => {
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      win.postMessage(payload, window.location.origin);
    };

    const handleMessage = async (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (iframeRef.current && event.source !== iframeRef.current.contentWindow) return;

      const data = event.data as
        | { type?: "lg-game-exit" }
        | Partial<GameAiQuizRequest>
        | Partial<GameTtsRequest>
        | null;
      if (!data || typeof data !== "object") return;

      if (data.type === "lg-game-exit") {
        onBack?.();
        return;
      }

      if (data.type === "lg-game-tts" && data.requestId) {
        const requestId = String(data.requestId);
        const text = String((data as GameTtsRequest).text || "").trim().slice(0, 600);
        if (!text) {
          replyToFrame({
            type: "lg-game-tts-result",
            requestId,
            ok: false,
            error: "Teks narasi kosong.",
          });
          return;
        }
        try {
          const authToken = getAuthToken ? await getAuthToken() : null;
          const headers: Record<string, string> = { "Content-Type": "application/json" };
          if (authToken) headers.Authorization = `Bearer ${authToken}`;
          const resp = await fetch("/api/tts", {
            method: "POST",
            headers,
            body: JSON.stringify({
              text,
              avatarStyle: "pak_guru",
              voice: "Charon",
              mode: "tutorial",
            }),
          });
          const json = (await resp.json().catch(() => ({}))) as {
            ok?: boolean;
            audioBase64?: string;
            mimeType?: string;
            code?: string;
            error?: string;
          };
          if (!resp.ok || !json.ok || !json.audioBase64) {
            replyToFrame({
              type: "lg-game-tts-result",
              requestId,
              ok: false,
              status: resp.status,
              code: json.code || "",
              error: json.error || "Suara Pak Guru belum tersedia sementara.",
            });
            return;
          }
          replyToFrame({
            type: "lg-game-tts-result",
            requestId,
            ok: true,
            audioBase64: json.audioBase64,
            mimeType: json.mimeType || "audio/wav",
          });
        } catch (err) {
          replyToFrame({
            type: "lg-game-tts-result",
            requestId,
            ok: false,
            error: err instanceof Error ? err.message : "Gagal memuat suara Pak Guru.",
          });
        }
        return;
      }

      if (data.type === "lg-game-ai-questions" && data.requestId) {
        const requestId = String(data.requestId);
        if (!getAuthToken) {
          replyToFrame({
            type: "lg-game-ai-questions-result",
            requestId,
            ok: false,
            error: "Fitur Generate AI hanya tersedia saat guru login melalui LENTERA-GURU.",
          });
          return;
        }

        const subject = String(data.subject || "IPAS").trim().slice(0, 100);
        const grade = String(data.grade || "Kelas 5 SD").trim().slice(0, 50);
        const topic = String(data.topic || "").trim().slice(0, 2200);
        const difficulty = String(data.difficulty || "Campuran & HOTS").trim().slice(0, 60);
        const rawCount = Number(data.count);
        const totalTarget = Number.isFinite(rawCount)
          ? Math.max(3, Math.min(MAX_TOTAL_QUESTIONS, Math.round(rawCount)))
          : 10;

        try {
          const authToken = await getAuthToken();
          if (!authToken) {
            replyToFrame({
              type: "lg-game-ai-questions-result",
              requestId,
              ok: false,
              error: "Sesi login guru belum aktif. Silakan masuk kembali ke LENTERA-GURU.",
            });
            return;
          }

          const system = [
            "Anda adalah guru ahli pembuat soal kuis lomba interaktif (termasuk Ular Tangga & balap kelas) berbahasa Indonesia untuk siswa sekolah.",
            "Kembalikan HANYA JSON murni tanpa penjelasan tambahan, tanpa markdown fence, dengan struktur persis:",
            '{"questions":[{"q":"Pertanyaan singkat dan jelas","options":["Pilihan A","Pilihan B","Pilihan C","Pilihan D"],"correct":0}]}',
            "Aturan ketat:",
            "- Setiap objek wajib memiliki 4 pilihan jawaban berbeda dan masuk akal (tanpa awalan huruf 'A.', 'B.', dll).",
            "- Field 'correct' adalah indeks angka bulat 0, 1, 2, atau 3 (0=A, 1=B, 2=C, 3=D) yang benar-benar sesuai fakta.",
            "- Sebarkan posisi kunci jawaban (0, 1, 2, 3) secara acak dan merata.",
            "- Pertanyaan harus singkat, menarik, akurat, bervariasi sub-topik, dan pas dimainkan di game lomba kelas.",
            "- Jika memuat rumus matematika/IPA sederhana, tulis jelas dalam teks biasa atau simbol Unicode (mis. ×, ÷, ½, ², √).",
          ].join("\n");

          const collected: NormalizedGameQuestion[] = [];
          const seenKeys = new Set<string>();
          const totalBatches = Math.ceil(totalTarget / BATCH_SIZE);
          let lastModel = "AI";
          let lastError = "";
          let attemptCount = 0;
          const maxAttempts = totalBatches + 2;

          while (collected.length < totalTarget && attemptCount < maxAttempts) {
            const remaining = totalTarget - collected.length;
            const batchTarget = Math.min(BATCH_SIZE, remaining);
            attemptCount += 1;
            const displayBatch = Math.min(totalBatches, Math.floor(collected.length / BATCH_SIZE) + 1);

            replyToFrame({
              type: "lg-game-ai-questions-progress",
              requestId,
              done: collected.length,
              total: totalTarget,
              batch: displayBatch,
              totalBatches,
              phase: "requesting",
            });

            const avoidList = collected
              .slice(-30)
              .map((item) => item.q.replace(/\s+/g, " ").trim().slice(0, 72));

            const promptParts = [
              `Buat tepat ${batchTarget} soal pilihan ganda BARU untuk game Soal Lomba interaktif.`,
              `Mata Pelajaran: ${subject}`,
              `Jenjang/Kelas: ${grade}`,
              `Tingkat Kesulitan: ${difficulty}`,
              totalTarget > BATCH_SIZE
                ? `Konteks: Ini bagian ke-${displayBatch} dari total ${totalTarget} soal. Gunakan variasi konsep, aplikasi sehari-hari, definisi, perbandingan, dan studi kasus singkat agar setiap soal unik.`
                : "",
              topic
                ? `Topik / Materi acuan:\n${topic}`
                : `Topik: materi inti penting ${subject} yang sesuai ${grade}.`,
              avoidList.length
                ? `Hindari mengulang atau membuat soal yang mirip dengan daftar berikut:\n- ${avoidList.join("\n- ")}`
                : "",
              "Pastikan seluruh jawaban benar secara ilmiah dan bahasa ramah siswa Indonesia.",
            ].filter(Boolean);

            const resp = await fetch("/api/generate", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${authToken}`,
              },
              body: JSON.stringify({ prompt: promptParts.join("\n"), system }),
            });

            const json = (await resp.json().catch(() => ({}))) as {
              ok?: boolean;
              text?: string;
              error?: string;
              model?: string;
            };

            if (!resp.ok || !json.ok || !json.text) {
              lastError = json.error || "Gagal membuat soal dengan AI. Coba beberapa saat lagi.";
              if (collected.length > 0) break;
              replyToFrame({
                type: "lg-game-ai-questions-result",
                requestId,
                ok: false,
                error: lastError,
              });
              return;
            }

            if (json.model) lastModel = json.model;

            let batchItems: NormalizedGameQuestion[] = [];
            try {
              batchItems = parseGeneratedQuestions(json.text);
            } catch (parseErr) {
              lastError =
                parseErr instanceof Error
                  ? parseErr.message
                  : "Format respons AI tidak valid.";
              if (collected.length === 0 && attemptCount >= 2) {
                replyToFrame({
                  type: "lg-game-ai-questions-result",
                  requestId,
                  ok: false,
                  error: lastError,
                });
                return;
              }
              continue;
            }

            for (const qItem of batchItems) {
              if (collected.length >= totalTarget) break;
              const key = normalizeKey(qItem.q);
              if (!key || seenKeys.has(key)) continue;
              seenKeys.add(key);
              collected.push(qItem);
            }

            replyToFrame({
              type: "lg-game-ai-questions-progress",
              requestId,
              done: collected.length,
              total: totalTarget,
              batch: displayBatch,
              totalBatches,
              phase: "batch_done",
            });
          }

          if (!collected.length) {
            replyToFrame({
              type: "lg-game-ai-questions-result",
              requestId,
              ok: false,
              error: lastError || "AI belum menghasilkan format soal lengkap. Silakan coba klik Generate lagi.",
            });
            return;
          }

          const partialNote =
            collected.length < totalTarget
              ? `Sebagian selesai (${collected.length} dari ${totalTarget} soal diminta). Anda bisa klik Generate lagi dengan mode "Tambahkan ke Daftar".`
              : "";

          replyToFrame({
            type: "lg-game-ai-questions-result",
            requestId,
            ok: true,
            questions: collected,
            model: lastModel,
            warning: partialNote,
          });
        } catch (err) {
          replyToFrame({
            type: "lg-game-ai-questions-result",
            requestId,
            ok: false,
            error:
              err instanceof Error
                ? err.message
                : "Terjadi kendala saat menghubungi layanan AI.",
          });
        }
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [onBack, getAuthToken]);

  return (
    <div className="fixed inset-0 z-40 h-screen w-screen overflow-hidden bg-white">
      {overlayVisible && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Memuat Game Interaktif LENTERA GURU"
          className={`absolute inset-0 z-20 overflow-hidden bg-white transition-opacity duration-500 ${
            fadingOut ? "opacity-0 pointer-events-none" : "opacity-100"
          }`}
        >
          {/* Centered crisp vertical video seamlessly blended on pure white canvas */}
          <div className="relative w-full h-full flex items-center justify-center bg-white">
            <video
              key={activeVideoUrl}
              ref={videoRef}
              src={activeVideoUrl}
              playsInline
              preload="auto"
              muted={muted}
              onTimeUpdate={(e) => {
                const v = e.currentTarget;
                if (v.duration > 0) {
                  setProgress(Math.min(100, (v.currentTime / v.duration) * 100));
                }
              }}
              onEnded={() => {
                setProgress(100);
                setVideoFinished(true);
              }}
              onError={() => setVideoFailed(true)}
              className="h-screen w-auto max-h-screen max-w-[100vw] object-contain"
            />
          </div>

          {/* Minimal top bar adapted cleanly for the bright white canvas */}
          <div className="absolute top-0 inset-x-0 z-10 px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="h-9 px-3 rounded-lg bg-slate-900/5 hover:bg-slate-900/10 border border-slate-900/12 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 backdrop-blur-sm transition whitespace-nowrap cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4 text-amber-600" />
                  <span className="hidden sm:inline">Kembali</span>
                </button>
              )}
              <div className="text-left leading-tight min-w-0">
                <div className="text-xs sm:text-sm font-extrabold tracking-wide text-slate-900 truncate">
                  Game Interaktif
                </div>
                <div className="text-[11px] font-medium text-amber-700 truncate">
                  {frameLoaded
                    ? "Permainan siap dimainkan!"
                    : videoFinished
                      ? "Hampir siap, sedang merapikan arena…"
                      : "Menyiapkan Kota Belajar 3D…"}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {!videoFailed && (
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? "Aktifkan suara intro" : "Bisukan suara intro"}
                  className="h-9 px-3 rounded-lg bg-slate-900/5 hover:bg-slate-900/10 border border-slate-900/12 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 backdrop-blur-sm transition whitespace-nowrap cursor-pointer"
                >
                  {muted ? (
                    <VolumeX className="w-4 h-4 text-slate-500" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-amber-600" />
                  )}
                  <span className="hidden sm:inline">{muted ? "Suara Mati" : "Suara Aktif"}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleSkip}
                className="h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-bold text-white inline-flex items-center gap-1.5 shadow-sm transition whitespace-nowrap cursor-pointer"
              >
                <span>{frameLoaded ? "Lewati" : "Tunggu Sebentar"}</span>
                <SkipForward className="w-3.5 h-3.5 text-amber-300" />
              </button>
            </div>
          </div>

          {/* Sleek subtle bottom progress line matching the cat video's warm yellow bar */}
          <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-10 w-[min(360px,80vw)] flex flex-col items-center gap-1.5 pointer-events-none">
            <div className="w-full h-1 rounded-full bg-slate-900/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-500 transition-[width] duration-150 ease-linear"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="text-[11px] font-medium text-slate-500 tracking-wide">
              {videoFinished && !frameLoaded
                ? "Menunggu arena 3D selesai dimuat…"
                : "LENTERA GURU · Kota Belajar 3D"}
            </div>
          </div>
        </div>
      )}

      <iframe
        ref={iframeRef}
        src={frameSrc}
        title="Lentera Guru — Kota Belajar 3D Interaktif"
        onLoad={() => setFrameLoaded(true)}
        allow="microphone; fullscreen; autoplay; clipboard-read; clipboard-write"
        allowFullScreen
        className="h-full w-full border-0 bg-slate-950"
      />
    </div>
  );
};

export default KotaGame3DView;
