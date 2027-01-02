import React, { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Box,
  Check,
  Film,
  Globe,
  Image as ImageIcon,
  Loader2,
  Play,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import {
  MateriLabId,
  MateriPackage,
  MateriSceneLayout,
  MateriSlide,
  MateriSlideKind,
} from "../types";
import {
  CURATED_LABS,
  getSlideKindLabel,
  getSlideVideoEmbedUrl,
  sanitizeSlideImageUrl,
} from "../utils/materi";
import {
  PHET_SIM_CATALOG,
  findMatchingPhetSims,
  isAllowedSimEmbedUrl,
} from "../utils/phetCatalog";
import { compressImageFileToDataUrl, extractYouTubeId } from "../utils/soalMedia";
import { svgToSafeDataUrl } from "../utils/svgSanitize";

interface MateriEditorSectionProps {
  pkg: MateriPackage;
  onChange: (updated: MateriPackage) => void;
  onSaveArchive: (updated: MateriPackage) => void;
  onStartPresent: (updated: MateriPackage) => void;
  onGenerateAnimatedSvg: (slide: MateriSlide, params: MateriPackage["params"]) => Promise<string>;
  onNotify: (text: string, type?: "success" | "error" | "info") => void;
  pjokOnly?: boolean;
}

const SLIDE_KINDS: MateriSlideKind[] = [
  "cover",
  "tujuan",
  "materi",
  "contoh",
  "visual",
  "rangkuman",
  "kuis",
  "refleksi",
];

export const MateriEditorSection: React.FC<MateriEditorSectionProps> = ({
  pkg,
  onChange,
  onSaveArchive,
  onStartPresent,
  onGenerateAnimatedSvg,
  onNotify,
  pjokOnly = false,
}) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [videoUrlInput, setVideoUrlInput] = useState("");
  const [simUrlInput, setSimUrlInput] = useState("");
  const [uploadingImg, setUploadingImg] = useState(false);
  const [generatingSvg, setGeneratingSvg] = useState(false);

  const isPjokSlide = pjokOnly || /pjok|jasmani|olahraga/i.test(pkg.params.mapel || "");
  const safeIdx = Math.min(activeIdx, Math.max(0, pkg.slides.length - 1));
  const slide = pkg.slides[safeIdx];

  const updateSlide = (idx: number, patch: Partial<MateriSlide>) => {
    const nextSlides = pkg.slides.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    onChange({ ...pkg, slides: nextSlides });
  };

  const addSlide = () => {
    const newSlide: MateriSlide = {
      id: `sl_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      kind: "materi",
      title: `Slide Baru ${pkg.slides.length + 1}`,
      bullets: ["Poin penjelasan pertama", "Poin penjelasan kedua"],
      narration: "Mari kita pelajari bagian berikutnya dengan semangat ya anak-anak!",
    };
    const nextSlides = [...pkg.slides, newSlide];
    onChange({ ...pkg, slides: nextSlides });
    setActiveIdx(nextSlides.length - 1);
  };

  const deleteSlide = (idx: number) => {
    if (pkg.slides.length <= 1) {
      onNotify("Minimal harus ada 1 slide dalam materi.", "info");
      return;
    }
    const nextSlides = pkg.slides.filter((_, i) => i !== idx);
    onChange({ ...pkg, slides: nextSlides });
    setActiveIdx(Math.max(0, idx - 1));
  };

  const moveSlide = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= pkg.slides.length) return;
    const nextSlides = [...pkg.slides];
    const [moved] = nextSlides.splice(idx, 1);
    nextSlides.splice(target, 0, moved);
    onChange({ ...pkg, slides: nextSlides });
    setActiveIdx(target);
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !slide) return;
    setUploadingImg(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      updateSlide(safeIdx, { imageUrl: dataUrl });
      onNotify("Foto berhasil ditambahkan ke slide.", "success");
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : "Gagal memproses foto yang dipilih.",
        "error"
      );
    } finally {
      setUploadingImg(false);
    }
  };

  const handleApplyImageUrl = () => {
    const cleaned = sanitizeSlideImageUrl(imageUrlInput.trim());
    if (!cleaned) {
      onNotify("Masukkan tautan gambar HTTPS yang valid.", "error");
      return;
    }
    updateSlide(safeIdx, { imageUrl: cleaned });
    setImageUrlInput("");
    onNotify("Gambar dari tautan berhasil dipasang.", "success");
  };

  const handleApplyVideoUrl = () => {
    const raw = videoUrlInput.trim();
    const ytId = extractYouTubeId(raw);
    if (!ytId) {
      onNotify("Masukkan link YouTube atau YouTube Shorts yang valid.", "error");
      return;
    }
    updateSlide(safeIdx, { videoUrl: raw, youtubeId: ytId });
    setVideoUrlInput("");
    onNotify("Video YouTube peraga berhasil disematkan.", "success");
  };

  if (!slide) return null;

  const previewImg = sanitizeSlideImageUrl(slide.imageUrl);
  const videoEmbed = getSlideVideoEmbedUrl(slide);

  return (
    <div className="space-y-5 animate-rise max-w-[1220px] mx-auto">
      {/* Top Action Bar */}
      <div className="bg-panel border border-line rounded-3xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex-1 min-w-0 space-y-1">
          <label htmlFor="materi-deck-title" className="text-[11px] font-semibold text-muted block">
            Judul Presentasi · Kelas {pkg.params.kelas} ({pkg.params.mapel})
          </label>
          <input
            id="materi-deck-title"
            type="text"
            value={pkg.title}
            onChange={(e) => onChange({ ...pkg, title: e.target.value })}
            className="w-full h-10 px-3 rounded-xl bg-panel-alt border border-line font-lentera font-bold text-base text-white focus:outline-none focus:border-amber-brand"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSaveArchive(pkg)}
            className="h-10 px-4 rounded-full bg-panel-alt border border-line hover:border-emerald-400/60 text-xs font-semibold text-ink inline-flex items-center gap-1.5 transition"
          >
            <Save className="w-4 h-4 text-emerald-400" />
            <span>Simpan ke Arsip</span>
          </button>
          <button
            type="button"
            onClick={() => onStartPresent(pkg)}
            className="h-10 px-5 rounded-full bg-amber-brand text-obsidian font-bold text-xs inline-flex items-center gap-1.5 hover:brightness-105 transition shadow-[0_8px_20px_rgba(245,158,11,0.22)]"
          >
            <Play className="w-4 h-4" />
            <span>Mulai Presentasi</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Slide List Sidebar */}
        <aside className="lg:col-span-4 xl:col-span-3 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted">
              Daftar Slide ({pkg.slides.length})
            </h2>
            <button
              type="button"
              onClick={addSlide}
              className="h-7 px-2.5 rounded-full bg-amber-brand/15 border border-amber-brand/40 text-[11px] font-semibold text-amber-brand hover:bg-amber-brand hover:text-obsidian inline-flex items-center gap-1 transition"
            >
              <Plus className="w-3 h-3" />
              <span>Tambah</span>
            </button>
          </div>

          <div className="space-y-2 max-h-[68vh] overflow-y-auto pr-1">
            {pkg.slides.map((s, idx) => {
              const active = idx === safeIdx;
              const hasMedia = Boolean(s.imageUrl || s.youtubeId || (s.labId && s.labId !== "none"));
              return (
                <div
                  key={s.id}
                  className={`rounded-2xl border p-3 transition cursor-pointer ${
                    active
                      ? "bg-amber-brand/12 border-amber-brand"
                      : "bg-panel border-line hover:border-line-bright"
                  }`}
                  onClick={() => setActiveIdx(idx)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold text-muted">
                        <span className="font-mono tabular-nums text-amber-brand">
                          #{idx + 1}
                        </span>
                        <span>·</span>
                        <span>{getSlideKindLabel(s.kind)}</span>
                        {hasMedia && (
                          <span className="text-emerald-400">· Visual</span>
                        )}
                      </div>
                      <p className="text-xs font-bold text-white truncate">{s.title}</p>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          moveSlide(idx, -1);
                        }}
                        disabled={idx === 0}
                        className="p-1 rounded-lg hover:bg-panel-alt text-muted hover:text-white disabled:opacity-30"
                        title="Naikkan slide"
                        aria-label="Naikkan slide"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          moveSlide(idx, 1);
                        }}
                        disabled={idx === pkg.slides.length - 1}
                        className="p-1 rounded-lg hover:bg-panel-alt text-muted hover:text-white disabled:opacity-30"
                        title="Turunkan slide"
                        aria-label="Turunkan slide"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteSlide(idx);
                        }}
                        className="p-1 rounded-lg hover:bg-rose-500/20 text-muted hover:text-rose-300"
                        title="Hapus slide"
                        aria-label="Hapus slide"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Active Slide Form */}
        <section className="lg:col-span-8 xl:col-span-9 space-y-5">
          <div className="bg-panel border border-line rounded-3xl p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink block">Jenis Slide</label>
                <select
                  value={slide.kind}
                  onChange={(e) => {
                    const nextKind = e.target.value as MateriSlideKind;
                    const patch: Partial<MateriSlide> = { kind: nextKind };
                    if (nextKind === "kuis" && !slide.quiz) {
                      patch.quiz = {
                        question: "Tuliskan pertanyaan kuis di sini...",
                        options: ["Pilihan A", "Pilihan B", "Pilihan C", "Pilihan D"],
                        answerIndex: 0,
                        explanation: "Jelaskan mengapa jawaban ini benar.",
                      };
                    }
                    if (nextKind === "refleksi" && !slide.reflection) {
                      patch.reflection = {
                        coreTakeaway: `Hari ini kita belajar inti materi ${pkg.params.topik}.`,
                        learnablePoints: [
                          "Memahami konsep utama dengan bahasa sendiri.",
                          "Mengaitkan pelajaran dengan kehidupan sehari-hari.",
                        ],
                        questions: [
                          "Apa hal baru yang paling kamu sukai hari ini?",
                          "Bagian mana yang masih ingin kamu tanyakan?",
                        ],
                        actionChallenge: "Ceritakan 1 hal yang kamu pelajari hari ini kepada keluarga di rumah.",
                      };
                    }
                    updateSlide(safeIdx, patch);
                  }}
                  className="w-full h-10 px-3 rounded-xl bg-panel-alt border border-line text-xs text-ink focus:outline-none focus:border-amber-brand"
                >
                  {SLIDE_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {getSlideKindLabel(k)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-xs font-semibold text-ink block">Judul Slide</label>
                <input
                  type="text"
                  value={slide.title}
                  onChange={(e) => updateSlide(safeIdx, { title: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-panel-alt border border-line text-sm font-semibold text-white focus:outline-none focus:border-amber-brand"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-ink block">
                Kalimat Inti / Sorotan (Opsional)
              </label>
              <input
                type="text"
                value={slide.highlight || ""}
                onChange={(e) => updateSlide(safeIdx, { highlight: e.target.value || undefined })}
                placeholder="Contoh: Matahari adalah bintang pusat Tata Surya."
                className="w-full h-10 px-3 rounded-xl bg-panel-alt border border-line text-xs text-ink placeholder:text-muted focus:outline-none focus:border-amber-brand"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-ink block">
                Poin Materi (Satu baris = satu poin di slide)
              </label>
              <textarea
                rows={4}
                value={slide.bullets.join("\n")}
                onChange={(e) =>
                  updateSlide(safeIdx, {
                    bullets: e.target.value.split("\n").slice(0, 8),
                  })
                }
                className="w-full px-3 py-2.5 rounded-xl bg-panel-alt border border-line text-xs text-ink leading-relaxed focus:outline-none focus:border-amber-brand"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-ink block">
                Naskah Suara Guru Avatar (Dibacakan saat Presentasi)
              </label>
              <textarea
                rows={3}
                value={slide.narration}
                onChange={(e) => updateSlide(safeIdx, { narration: e.target.value })}
                placeholder="Halo anak-anak hebat! Hari ini kita belajar tentang..."
                className="w-full px-3 py-2.5 rounded-xl bg-panel-alt border border-line text-xs text-ink leading-relaxed focus:outline-none focus:border-amber-brand"
              />
            </div>

            {/* Optional Reveal Card */}
            <div className="pt-4 border-t border-line space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink">
                  Kartu Tebak-tebakan / Buka Jawaban (Opsional)
                </span>
                {slide.revealCard ? (
                  <button
                    type="button"
                    onClick={() => updateSlide(safeIdx, { revealCard: undefined })}
                    className="text-[11px] font-semibold text-rose-300 hover:underline"
                  >
                    Hapus Kartu
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      updateSlide(safeIdx, {
                        revealCard: { question: "", answer: "" },
                      })
                    }
                    className="text-[11px] font-semibold text-amber-brand hover:underline"
                  >
                    + Tambah Tebak-tebakan
                  </button>
                )}
              </div>
              {slide.revealCard && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={slide.revealCard.question}
                    onChange={(e) =>
                      updateSlide(safeIdx, {
                        revealCard: { ...slide.revealCard!, question: e.target.value },
                      })
                    }
                    placeholder="Pertanyaan tebak-tebakan..."
                    className="h-9 px-3 rounded-xl bg-panel-alt border border-line text-xs text-ink placeholder:text-muted focus:outline-none focus:border-amber-brand"
                  />
                  <input
                    type="text"
                    value={slide.revealCard.answer}
                    onChange={(e) =>
                      updateSlide(safeIdx, {
                        revealCard: { ...slide.revealCard!, answer: e.target.value },
                      })
                    }
                    placeholder="Jawaban singkat..."
                    className="h-9 px-3 rounded-xl bg-panel-alt border border-line text-xs text-ink placeholder:text-muted focus:outline-none focus:border-amber-brand"
                  />
                </div>
              )}
            </div>

            {/* Quiz Editor when kind === 'kuis' */}
            {slide.kind === "kuis" && slide.quiz && (
              <div className="pt-4 border-t border-line space-y-3">
                <h3 className="text-xs font-bold text-amber-brand uppercase tracking-wider">
                  Pengaturan Kuis Mini (Tepat 1 Jawaban Benar)
                </h3>
                <input
                  type="text"
                  value={slide.quiz.question}
                  onChange={(e) =>
                    updateSlide(safeIdx, {
                      quiz: { ...slide.quiz!, question: e.target.value },
                    })
                  }
                  placeholder="Pertanyaan kuis..."
                  className="w-full h-10 px-3 rounded-xl bg-panel-alt border border-line text-xs text-white focus:outline-none focus:border-amber-brand"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {slide.quiz.options.map((opt, optIdx) => {
                    const isAns = slide.quiz!.answerIndex === optIdx;
                    return (
                      <div
                        key={optIdx}
                        className={`flex items-center gap-2 rounded-xl border p-2 ${
                          isAns
                            ? "border-emerald-400/70 bg-emerald-500/10"
                            : "border-line bg-panel-alt"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            updateSlide(safeIdx, {
                              quiz: { ...slide.quiz!, answerIndex: optIdx },
                            })
                          }
                          className={`w-6 h-6 rounded-full border shrink-0 grid place-items-center text-[10px] font-bold transition ${
                            isAns
                              ? "bg-emerald-500 border-emerald-500 text-white"
                              : "border-line text-muted hover:border-emerald-400"
                          }`}
                          title="Tandai sebagai jawaban benar"
                        >
                          {isAns ? <Check className="w-3.5 h-3.5" /> : String.fromCharCode(65 + optIdx)}
                        </button>
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => {
                            const nextOpts = [...slide.quiz!.options];
                            nextOpts[optIdx] = e.target.value;
                            updateSlide(safeIdx, {
                              quiz: { ...slide.quiz!, options: nextOpts },
                            });
                          }}
                          className="flex-1 bg-transparent text-xs text-ink focus:outline-none min-w-0"
                        />
                      </div>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={slide.quiz.explanation}
                  onChange={(e) =>
                    updateSlide(safeIdx, {
                      quiz: { ...slide.quiz!, explanation: e.target.value },
                    })
                  }
                  placeholder="Pembahasan singkat setelah siswa menjawab..."
                  className="w-full h-9 px-3 rounded-xl bg-panel-alt border border-line text-xs text-ink placeholder:text-muted focus:outline-none focus:border-amber-brand"
                />
              </div>
            )}

            {/* Reflection Editor when kind === 'refleksi' */}
            {slide.kind === "refleksi" && slide.reflection && (
              <div className="rounded-2xl bg-rose-500/8 border border-rose-400/30 p-4 space-y-3">
                <div className="text-xs font-bold text-rose-200">
                  Isi Refleksi Pembelajaran
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-muted block">
                    Inti Materi Hari Ini
                  </label>
                  <input
                    type="text"
                    value={slide.reflection.coreTakeaway}
                    onChange={(e) =>
                      updateSlide(safeIdx, {
                        reflection: { ...slide.reflection!, coreTakeaway: e.target.value },
                      })
                    }
                    placeholder="Ringkas inti materi dalam 1–2 kalimat ramah anak..."
                    className="w-full h-10 px-3 rounded-xl bg-panel-alt border border-line text-xs text-white focus:outline-none focus:border-rose-400"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-muted block">
                      Yang Bisa Dipelajari (1 baris = 1 poin)
                    </label>
                    <textarea
                      rows={3}
                      value={slide.reflection.learnablePoints.join("\n")}
                      onChange={(e) =>
                        updateSlide(safeIdx, {
                          reflection: {
                            ...slide.reflection!,
                            learnablePoints: e.target.value
                              .split("\n")
                              .map((l) => l.trim())
                              .filter(Boolean),
                          },
                        })
                      }
                      className="w-full p-2.5 rounded-xl bg-panel-alt border border-line text-xs text-ink focus:outline-none focus:border-rose-400 resize-y"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-muted block">
                      Pertanyaan Refleksi Singkat (1 baris = 1 soal)
                    </label>
                    <textarea
                      rows={3}
                      value={slide.reflection.questions.join("\n")}
                      onChange={(e) =>
                        updateSlide(safeIdx, {
                          reflection: {
                            ...slide.reflection!,
                            questions: e.target.value
                              .split("\n")
                              .map((l) => l.trim())
                              .filter(Boolean),
                          },
                        })
                      }
                      className="w-full p-2.5 rounded-xl bg-panel-alt border border-line text-xs text-ink focus:outline-none focus:border-rose-400 resize-y"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-muted block">
                    Aksi Kecil di Rumah (opsional)
                  </label>
                  <input
                    type="text"
                    value={slide.reflection.actionChallenge || ""}
                    onChange={(e) =>
                      updateSlide(safeIdx, {
                        reflection: { ...slide.reflection!, actionChallenge: e.target.value },
                      })
                    }
                    placeholder="Contoh: Ceritakan kembali materi hari ini kepada orang tua..."
                    className="w-full h-9 px-3 rounded-xl bg-panel-alt border border-line text-xs text-ink placeholder:text-muted focus:outline-none focus:border-rose-400"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Media & Visual Panel */}
          <div className="bg-panel border border-line rounded-3xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-lentera font-bold text-sm text-white">
                Media &amp; Visual Slide #{safeIdx + 1}
              </h3>
              <p className="text-[11px] text-muted">
                Pilih foto/diagram, video YouTube peraga, atau Lab 3D yang cocok dengan materi
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Foto / Diagram */}
              <div className="bg-panel-alt border border-line rounded-2xl p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-white">
                  <ImageIcon className="w-4 h-4 text-sky-brand" />
                  <span>Foto / Diagram</span>
                </div>
                <label className="w-full h-9 rounded-xl border border-dashed border-sky-brand/50 hover:border-sky-brand bg-sky-brand/10 text-sky-brand text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingImg ? "Mengompres..." : "Upload Foto"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleUploadImage(e)}
                    className="hidden"
                  />
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="url"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="atau tempel URL https://..."
                    className="flex-1 h-8 px-2.5 rounded-lg bg-panel border border-line text-[11px] text-ink placeholder:text-muted focus:outline-none focus:border-sky-brand min-w-0"
                  />
                  <button
                    type="button"
                    onClick={handleApplyImageUrl}
                    className="h-8 px-2.5 rounded-lg bg-sky-brand text-obsidian text-[11px] font-bold shrink-0"
                  >
                    Pasang
                  </button>
                </div>
                {previewImg && (
                  <div className="space-y-1.5">
                    <img
                      src={previewImg}
                      alt={slide.imageCaption || slide.title}
                      className="w-full h-28 object-contain rounded-xl bg-white/95 border border-line"
                    />
                    <input
                      type="text"
                      value={slide.imageCaption || ""}
                      onChange={(e) => updateSlide(safeIdx, { imageCaption: e.target.value })}
                      placeholder="Keterangan gambar (opsional)"
                      className="w-full h-7 px-2 rounded-lg bg-panel border border-line text-[11px] text-ink focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateSlide(safeIdx, { imageUrl: undefined, imageCaption: undefined })
                      }
                      className="text-[11px] font-semibold text-rose-300 hover:underline"
                    >
                      Hapus foto
                    </button>
                  </div>
                )}
              </div>

              {/* Video YouTube Peraga */}
              <div className="bg-panel-alt border border-line rounded-2xl p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-white">
                  <Film className="w-4 h-4 text-rose-400" />
                  <span>Video YouTube Peraga</span>
                </div>
                <p className="text-[11px] text-muted leading-snug">
                  Sangat cocok untuk gerak lokomotor (PJOK), eksperimen IPA, tari, dan lagu edukasi.
                </p>
                <div className="flex gap-1.5">
                  <input
                    type="url"
                    value={videoUrlInput}
                    onChange={(e) => setVideoUrlInput(e.target.value)}
                    placeholder="Link YouTube / Shorts..."
                    className="flex-1 h-8 px-2.5 rounded-lg bg-panel border border-line text-[11px] text-ink placeholder:text-muted focus:outline-none focus:border-rose-400 min-w-0"
                  />
                  <button
                    type="button"
                    onClick={handleApplyVideoUrl}
                    className="h-8 px-2.5 rounded-lg bg-rose-500 text-white text-[11px] font-bold shrink-0"
                  >
                    Pasang
                  </button>
                </div>
                {videoEmbed && (
                  <div className="space-y-1.5">
                    <div className="aspect-video rounded-xl overflow-hidden border border-line bg-black">
                      <iframe
                        src={videoEmbed}
                        title={`Pratinjau video ${slide.title}`}
                        className="w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => updateSlide(safeIdx, { videoUrl: undefined, youtubeId: undefined })}
                      className="text-[11px] font-semibold text-rose-300 hover:underline"
                    >
                      Hapus video
                    </button>
                  </div>
                )}
              </div>

              {/* Lab 3D / Interaktif */}
              <div className="bg-panel-alt border border-line rounded-2xl p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-white">
                  <Box className="w-4 h-4 text-amber-brand" />
                  <span>Lab 3D / Interaktif</span>
                </div>
                <select
                  value={slide.labId || "none"}
                  onChange={(e) => {
                    const val = e.target.value as MateriLabId;
                    updateSlide(safeIdx, { labId: val === "none" ? undefined : val });
                  }}
                  className="w-full h-9 px-2.5 rounded-xl bg-panel border border-line text-xs text-ink focus:outline-none focus:border-amber-brand"
                >
                  <option value="none">Tidak memakai lab 3D</option>
                  {(() => {
                    const availableLabs = isPjokSlide
                      ? CURATED_LABS.filter((lab) => lab.mapel.toLowerCase() === "pjok")
                      : CURATED_LABS;
                    const mapelLower = pkg.params.mapel.toLowerCase();
                    const fit = availableLabs.filter(
                      (lab) =>
                        lab.kelasList.includes(pkg.params.kelas) &&
                        (isPjokSlide ||
                          mapelLower.includes(lab.mapel.toLowerCase()) ||
                          lab.mapel.toLowerCase().includes(mapelLower))
                    );
                    const rest = availableLabs.filter((lab) => !fit.includes(lab));
                    return (
                      <>
                        {fit.length > 0 && (
                          <optgroup
                            label={
                              isPjokSlide
                                ? `Lab 3D PJOK · Kelas ${pkg.params.kelas}`
                                : `Cocok Kelas ${pkg.params.kelas} · ${pkg.params.mapel}`
                            }
                          >
                            {fit.map((lab) => (
                              <option key={lab.id} value={lab.id}>
                                {lab.label} ({lab.badge} · {lab.kelasRange})
                              </option>
                            ))}
                          </optgroup>
                        )}
                        {rest.length > 0 && (
                          <optgroup
                            label={
                              isPjokSlide ? "Lab 3D / Simulasi PJOK Lainnya" : "Kelas / Mapel Lain"
                            }
                          >
                            {rest.map((lab) => (
                              <option key={lab.id} value={lab.id}>
                                {lab.label} ({lab.mapel} · {lab.kelasRange})
                              </option>
                            ))}
                          </optgroup>
                        )}
                      </>
                    );
                  })()}
                </select>
                <p className="text-[11px] text-muted leading-relaxed">
                  {isPjokSlide
                    ? "Hanya menampilkan Lab 3D & simulasi khusus PJOK agar materi tetap fokus dan tidak bercampur mapel lain."
                    : "Tersedia lab terkurasi untuk IPAS, Matematika, Pendidikan Pancasila, Bahasa Indonesia, PJOK, dan PAI."}
                </p>
              </div>
            </div>

            {/* Extra Universal Visuals: AI Animated SVG + PhET/GeoGebra Simulation */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Custom Animated SVG AI */}
              <div
                className={`bg-panel-alt border border-indigo-400/35 rounded-2xl p-4 space-y-3 ${
                  isPjokSlide ? "md:col-span-2" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-white">
                    <Sparkles className="w-4 h-4 text-indigo-300" />
                    <span>Ilustrasi Animasi AI (Semua Mapel)</span>
                  </div>
                </div>
                <p className="text-[11px] text-muted leading-snug">
                  AI menggambar ilustrasi SVG penuh warna &amp; beranimasi khusus mengikuti judul dan poin slide ini — cocok untuk topik apa pun.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={generatingSvg}
                    onClick={() => {
                      void (async () => {
                        setGeneratingSvg(true);
                        try {
                          const cleanSvg = await onGenerateAnimatedSvg(slide, pkg.params);
                          updateSlide(safeIdx, { animatedSvg: cleanSvg });
                          onNotify("Ilustrasi animasi AI berhasil dibuat untuk slide ini.", "success");
                        } catch (err) {
                          onNotify(
                            err instanceof Error ? err.message : "Gagal membuat ilustrasi animasi AI.",
                            "error"
                          );
                        } finally {
                          setGeneratingSvg(false);
                        }
                      })();
                    }}
                    className="h-9 px-4 rounded-full bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50 transition"
                  >
                    {generatingSvg ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Menggambar Animasi...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{slide.animatedSvg ? "Buat Ulang Animasi AI" : "Buat Animasi AI"}</span>
                      </>
                    )}
                  </button>
                  {slide.animatedSvg && (
                    <button
                      type="button"
                      onClick={() => updateSlide(safeIdx, { animatedSvg: undefined })}
                      className="text-[11px] font-semibold text-rose-300 hover:underline"
                    >
                      Hapus
                    </button>
                  )}
                </div>
                {slide.animatedSvg && svgToSafeDataUrl(slide.animatedSvg) && (
                  <img
                    src={svgToSafeDataUrl(slide.animatedSvg)}
                    alt={`Animasi AI ${slide.title}`}
                    className="w-full h-36 object-contain rounded-xl bg-white border border-line"
                  />
                )}
              </div>

              {/* Verified PhET / GeoGebra Simulation Embed (hidden on PJOK slides — catalog is IPAS/Matematika only) */}
              {!isPjokSlide && (
              <div className="bg-panel-alt border border-emerald-400/35 rounded-2xl p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-white">
                  <Globe className="w-4 h-4 text-emerald-300" />
                  <span>Simulasi Interaktif PhET / GeoGebra</span>
                </div>
                <select
                  value={
                    PHET_SIM_CATALOG.some((p) => p.embedUrl === slide.simUrl)
                      ? slide.simUrl
                      : ""
                  }
                  onChange={(e) => {
                    const url = e.target.value;
                    if (!url) {
                      updateSlide(safeIdx, { simUrl: undefined, simTitle: undefined });
                      return;
                    }
                    const found = PHET_SIM_CATALOG.find((p) => p.embedUrl === url);
                    updateSlide(safeIdx, { simUrl: url, simTitle: found?.title });
                  }}
                  className="w-full h-9 px-2.5 rounded-xl bg-panel border border-line text-xs text-ink focus:outline-none focus:border-emerald-400"
                >
                  <option value="">Pilih simulasi PhET (Bahasa Indonesia)...</option>
                  {(() => {
                    const mapelLower = pkg.params.mapel.toLowerCase();
                    const fit = PHET_SIM_CATALOG.filter(
                      (sim) =>
                        sim.kelasList.includes(pkg.params.kelas) &&
                        (mapelLower.includes(sim.mapel.toLowerCase()) ||
                          sim.mapel.toLowerCase().includes(mapelLower))
                    );
                    const rest = PHET_SIM_CATALOG.filter((sim) => !fit.includes(sim));
                    return (
                      <>
                        {fit.length > 0 && (
                          <optgroup label={`Cocok Kelas ${pkg.params.kelas} · ${pkg.params.mapel}`}>
                            {fit.map((sim) => (
                              <option key={sim.id} value={sim.embedUrl}>
                                {sim.title} ({sim.kelasRange})
                              </option>
                            ))}
                          </optgroup>
                        )}
                        {rest.length > 0 && (
                          <optgroup label="Kelas / Mapel Lain">
                            {rest.map((sim) => (
                              <option key={sim.id} value={sim.embedUrl}>
                                {sim.title} ({sim.mapel} · {sim.kelasRange})
                              </option>
                            ))}
                          </optgroup>
                        )}
                      </>
                    );
                  })()}
                </select>
                {findMatchingPhetSims(pkg.params.mapel, pkg.params.topik).length > 0 && (
                  <p className="text-[11px] text-emerald-300">
                    Saran cocok:{" "}
                    {findMatchingPhetSims(pkg.params.mapel, pkg.params.topik)
                      .map((s) => s.title)
                      .join(", ")}
                  </p>
                )}
                <div className="flex gap-1.5">
                  <input
                    type="url"
                    value={simUrlInput}
                    onChange={(e) => setSimUrlInput(e.target.value)}
                    placeholder="atau link https://phet.colorado.edu / geogebra.org..."
                    className="flex-1 h-8 px-2.5 rounded-lg bg-panel border border-line text-[11px] text-ink placeholder:text-muted focus:outline-none focus:border-emerald-400 min-w-0"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = simUrlInput.trim();
                      if (!trimmed) {
                        if (slide.simUrl) {
                          onNotify(
                            `Simulasi "${slide.simTitle || "PhET"}" sudah terpasang pada slide ini.`,
                            "success"
                          );
                          return;
                        }
                        onNotify(
                          "Pilih simulasi siap pakai dari daftar di atas, atau tempel link HTTPS resmi PhET / GeoGebra / Wordwall.",
                          "info"
                        );
                        return;
                      }
                      const valid = isAllowedSimEmbedUrl(trimmed);
                      if (!valid) {
                        onNotify("Gunakan link HTTPS resmi dari phet.colorado.edu, geogebra.org, atau wordwall.net.", "error");
                        return;
                      }
                      updateSlide(safeIdx, { simUrl: valid, simTitle: slide.title });
                      setSimUrlInput("");
                      onNotify("Simulasi interaktif berhasil dipasang.", "success");
                    }}
                    className="h-8 px-2.5 rounded-lg bg-emerald-500 text-obsidian text-[11px] font-bold shrink-0 cursor-pointer"
                  >
                    Pasang
                  </button>
                </div>
                {slide.simUrl ? (
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-emerald-200 truncate">
                      Terpasang: {slide.simTitle || slide.simUrl}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateSlide(safeIdx, { simUrl: undefined, simTitle: undefined })}
                      className="font-semibold text-rose-300 hover:underline shrink-0 ml-2 cursor-pointer"
                    >
                      Hapus
                    </button>
                  </div>
                ) : (
                  <p className="text-[11px] text-muted">
                    Pilih dari daftar untuk pasang otomatis, atau tempel link manual lalu klik Pasang.
                  </p>
                )}
              </div>
              )}
            </div>

            {/* Editable Animated Flow Steps */}
            <div className="pt-4 border-t border-line space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold text-white">
                    Alur Visual Animasi (Opsional — untuk topik apa pun)
                  </h4>
                  <p className="text-[11px] text-muted">
                    Tampil sebagai diagram bergerak saat presentasi jika slide tidak memakai lab/animasi di atas.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={slide.sceneLayout || "process"}
                    onChange={(e) =>
                      updateSlide(safeIdx, { sceneLayout: e.target.value as MateriSceneLayout })
                    }
                    className="h-8 px-2.5 rounded-full bg-panel-alt border border-line text-[11px] font-semibold text-ink focus:outline-none focus:border-amber-brand"
                  >
                    <option value="process">Tata Letak: Alur</option>
                    <option value="cycle">Tata Letak: Siklus</option>
                    <option value="timeline">Tata Letak: Tahapan</option>
                    <option value="compare">Tata Letak: Perbandingan</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const currentSteps = slide.flowSteps ? [...slide.flowSteps] : [];
                      if (currentSteps.length >= 6) {
                        onNotify("Maksimal 6 tahap per alur visual.", "info");
                        return;
                      }
                      currentSteps.push({
                        label: `Tahap ${currentSteps.length + 1}`,
                        role: "",
                        detail: "Tuliskan penjelasan singkat tahap ini...",
                      });
                      updateSlide(safeIdx, { flowSteps: currentSteps });
                    }}
                    className="h-8 px-3 rounded-full bg-amber-brand/15 border border-amber-brand/40 text-[11px] font-semibold text-amber-brand hover:bg-amber-brand hover:text-obsidian inline-flex items-center gap-1 transition"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Tambah Tahap</span>
                  </button>
                </div>
              </div>

              {slide.flowSteps && slide.flowSteps.length > 0 && (
                <div className="space-y-2">
                  {slide.flowSteps.map((st, sIdx) => (
                    <div
                      key={sIdx}
                      className="rounded-xl bg-panel-alt border border-line p-3 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                    >
                      <input
                        type="text"
                        value={st.label}
                        onChange={(e) => {
                          const next = [...slide.flowSteps!];
                          next[sIdx] = { ...next[sIdx], label: e.target.value };
                          updateSlide(safeIdx, { flowSteps: next });
                        }}
                        placeholder="Nama tahap"
                        className="sm:col-span-3 h-8 px-2.5 rounded-lg bg-panel border border-line text-xs text-white focus:outline-none focus:border-amber-brand"
                      />
                      <input
                        type="text"
                        value={st.role || ""}
                        onChange={(e) => {
                          const next = [...slide.flowSteps!];
                          next[sIdx] = { ...next[sIdx], role: e.target.value || undefined };
                          updateSlide(safeIdx, { flowSteps: next });
                        }}
                        placeholder="Label/Peran (opsional)"
                        className="sm:col-span-3 h-8 px-2.5 rounded-lg bg-panel border border-line text-xs text-ink focus:outline-none focus:border-amber-brand"
                      />
                      <input
                        type="text"
                        value={st.detail}
                        onChange={(e) => {
                          const next = [...slide.flowSteps!];
                          next[sIdx] = { ...next[sIdx], detail: e.target.value };
                          updateSlide(safeIdx, { flowSteps: next });
                        }}
                        placeholder="Penjelasan singkat..."
                        className="sm:col-span-5 h-8 px-2.5 rounded-lg bg-panel border border-line text-xs text-ink focus:outline-none focus:border-amber-brand"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = slide.flowSteps!.filter((_, i) => i !== sIdx);
                          updateSlide(safeIdx, { flowSteps: next.length ? next : undefined });
                        }}
                        className="sm:col-span-1 h-8 rounded-lg hover:bg-rose-500/20 text-muted hover:text-rose-300 grid place-items-center"
                        title="Hapus tahap"
                        aria-label="Hapus tahap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
