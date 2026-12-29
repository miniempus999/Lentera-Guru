import React, { useEffect, useRef, useState } from "react";
import { ArabicText } from "./ArabicText";
import { createPortal } from "react-dom";
import {
  ChevronDown,
  ChevronUp,
  Eye,
  Image as ImageIcon,
  Link2,
  Loader2,
  Play,
  Plus,
  Sigma,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { SoalMediaItem, SoalQuestion, SoalQuestionType } from "../types";
import { formatAnswerSummary, getQuestionTypeLabel } from "../utils/soal";
import {
  compressImageFileToDataUrl,
  extractYouTubeId,
  MATH_SYMBOLS,
  safeExternalLink,
  safeMediaImageSrc,
} from "../utils/soalMedia";
import { SoalMediaStrip } from "./SoalMediaStrip";

interface SoalQuestionEditorProps {
  questions: SoalQuestion[];
  onUpdateQuestions: (nextQuestions: SoalQuestion[]) => void;
}

const OPTION_LETTERS = ["A", "B", "C", "D", "E"];
const COGNITIVE_LEVELS: Array<SoalQuestion["level"]> = ["C1", "C2", "C3", "C4", "C5", "C6"];
const QUESTION_TYPES: SoalQuestionType[] = ["pg", "pg_kompleks", "benar_salah", "isian", "uraian"];

const inputCls =
  "w-full h-10 px-3 rounded-xl bg-panel border border-line text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-sky-brand transition";
const textareaCls =
  "w-full p-3 rounded-xl bg-panel border border-line text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-sky-brand transition resize-y";

type ActiveField = { kind: "question" } | { kind: "stimulus" } | { kind: "option"; optIdx: number };
type ModalKind = null | "image" | "link" | "video" | "symbol" | "preview";

function createBlankQuestion(nextNo: number): SoalQuestion {
  return {
    no: nextNo,
    type: "pg",
    level: "C2",
    indicator: "Sesuai tujuan pembelajaran",
    stimulus: "",
    question: "",
    media: [],
    options: ["Pilihan A", "Pilihan B", "Pilihan C", "Pilihan D"],
    answer: 0,
    explanation: "",
    points: 2,
  };
}

export const SoalQuestionEditor: React.FC<SoalQuestionEditorProps> = ({
  questions,
  onUpdateQuestions,
}) => {
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [activeField, setActiveField] = useState<ActiveField>({ kind: "question" });
  const [expandedDetail, setExpandedDetail] = useState<Set<number>>(() => new Set());
  const [confirmDeleteIdx, setConfirmDeleteIdx] = useState<number | null>(null);
  const [modal, setModal] = useState<ModalKind>(null);
  const [modalError, setModalError] = useState("");
  const [uploadingImg, setUploadingImg] = useState(false);

  // Modal form inputs
  const [imgUrl, setImgUrl] = useState("");
  const [imgLabel, setImgLabel] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [linkLabel, setLinkLabel] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [videoLabel, setVideoLabel] = useState("");
  const imgFileInputRef = useRef<HTMLInputElement | null>(null);

  const safeActiveIdx = Math.min(activeIdx, Math.max(0, questions.length - 1));

  useEffect(() => {
    if (!modal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setModal(null);
        setModalError("");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modal]);

  const patchQuestion = (idx: number, patch: Partial<SoalQuestion>) => {
    const next = questions.map((q, i) => (i === idx ? { ...q, ...patch } : q));
    onUpdateQuestions(next);
  };

  const handleTypeChange = (idx: number, nextType: SoalQuestionType) => {
    const q = questions[idx];
    if (!q) return;
    if (nextType === "pg") {
      const singleAns = Array.isArray(q.answer)
        ? q.answer[0] ?? 0
        : typeof q.answer === "number"
          ? q.answer
          : 0;
      patchQuestion(idx, {
        type: nextType,
        options: q.options && q.options.length >= 2 ? q.options : ["", "", "", ""],
        answer: singleAns,
      });
    } else if (nextType === "pg_kompleks") {
      const arrAns = Array.isArray(q.answer)
        ? q.answer
        : typeof q.answer === "number"
          ? [q.answer]
          : [0];
      patchQuestion(idx, {
        type: nextType,
        options: q.options && q.options.length >= 2 ? q.options : ["", "", "", ""],
        answer: arrAns.length > 0 ? arrAns : [0],
      });
    } else if (nextType === "benar_salah") {
      patchQuestion(idx, {
        type: nextType,
        options: undefined,
        answer: String(q.answer) === "Salah" ? "Salah" : "Benar",
      });
    } else {
      patchQuestion(idx, {
        type: nextType,
        options: undefined,
        answer: typeof q.answer === "string" ? q.answer : "",
      });
    }
  };

  const handleOptionTextChange = (qIdx: number, optIdx: number, val: string) => {
    const q = questions[qIdx];
    if (!q || !q.options) return;
    const nextOpts = [...q.options];
    nextOpts[optIdx] = val;
    patchQuestion(qIdx, { options: nextOpts });
  };

  const handleToggleComplexKey = (qIdx: number, optIdx: number) => {
    const q = questions[qIdx];
    if (!q) return;
    const current = Array.isArray(q.answer) ? q.answer : [];
    const exists = current.includes(optIdx);
    const next = exists
      ? current.filter((i) => i !== optIdx)
      : [...current, optIdx].sort((a, b) => a - b);
    patchQuestion(qIdx, { answer: next.length > 0 ? next : [optIdx] });
  };

  const handleAddOption = (qIdx: number) => {
    const q = questions[qIdx];
    if (!q || !q.options || q.options.length >= 5) return;
    patchQuestion(qIdx, { options: [...q.options, ""] });
  };

  const handleRemoveOption = (qIdx: number, optIdx: number) => {
    const q = questions[qIdx];
    if (!q || !q.options || q.options.length <= 2) return;
    const nextOpts = q.options.filter((_, i) => i !== optIdx);
    let nextAnswer = q.answer;
    if (q.type === "pg" && typeof q.answer === "number") {
      nextAnswer = q.answer === optIdx ? 0 : q.answer > optIdx ? q.answer - 1 : q.answer;
    } else if (q.type === "pg_kompleks" && Array.isArray(q.answer)) {
      nextAnswer = q.answer
        .filter((i) => i !== optIdx)
        .map((i) => (i > optIdx ? i - 1 : i));
      if (nextAnswer.length === 0) nextAnswer = [0];
    }
    patchQuestion(qIdx, { options: nextOpts, answer: nextAnswer });
  };

  const handleAddQuestion = () => {
    const next = [...questions, createBlankQuestion(questions.length + 1)];
    onUpdateQuestions(next);
    setActiveIdx(next.length - 1);
    setActiveField({ kind: "question" });
  };

  const handleDeleteQuestion = (idx: number) => {
    const next = questions
      .filter((_, i) => i !== idx)
      .map((item, i) => ({ ...item, no: i + 1 }));
    onUpdateQuestions(next);
    setConfirmDeleteIdx(null);
    if (activeIdx >= next.length) setActiveIdx(Math.max(0, next.length - 1));
  };

  const appendMedia = (item: SoalMediaItem) => {
    const q = questions[safeActiveIdx];
    if (!q) return;
    const nextMedia = [...(q.media || []), item];
    patchQuestion(safeActiveIdx, { media: nextMedia });
  };

  const removeMedia = (qIdx: number, mediaId: string) => {
    const q = questions[qIdx];
    if (!q || !q.media) return;
    patchQuestion(qIdx, { media: q.media.filter((m) => m.id !== mediaId) });
  };

  const closeModal = () => {
    setModal(null);
    setModalError("");
    setImgUrl("");
    setImgLabel("");
    setLinkUrl("");
    setLinkLabel("");
    setVideoUrl("");
    setVideoLabel("");
  };

  const handleUploadImageFile = async (file: File) => {
    setUploadingImg(true);
    setModalError("");
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      appendMedia({
        id: `img-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        kind: "image",
        url: dataUrl,
        label: imgLabel.trim() || "Foto Upload",
      });
      closeModal();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Gagal mengunggah foto.");
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSubmitImageUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const validSrc = safeMediaImageSrc(imgUrl);
    if (!validSrc) {
      setModalError("Masukkan link gambar valid berawalan https:// atau unggah file foto.");
      return;
    }
    appendMedia({
      id: `img-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      kind: "image",
      url: validSrc,
      label: imgLabel.trim() || "Foto Soal",
    });
    closeModal();
  };

  const handleSubmitLink = (e: React.FormEvent) => {
    e.preventDefault();
    const valid = safeExternalLink(linkUrl);
    if (!valid) {
      setModalError("Masukkan tautan valid berawalan https:// atau http://.");
      return;
    }
    appendMedia({
      id: `lnk-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      kind: "link",
      url: valid,
      label: linkLabel.trim() || "Tautan Referensi",
    });
    closeModal();
  };

  const handleSubmitVideo = (e: React.FormEvent) => {
    e.preventDefault();
    const validUrl = safeExternalLink(videoUrl);
    if (!validUrl) {
      setModalError("Masukkan tautan video YouTube atau URL video valid (https://...).");
      return;
    }
    const ytId = extractYouTubeId(validUrl);
    appendMedia({
      id: `vid-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      kind: "video",
      url: validUrl,
      label:
        videoLabel.trim() ||
        (ytId ? `Video YouTube #${safeActiveIdx + 1}` : `Video #${safeActiveIdx + 1}`),
      youtubeId: ytId || undefined,
    });
    closeModal();
  };

  const handleInsertSymbol = (sym: string) => {
    const q = questions[safeActiveIdx];
    if (!q) return;
    if (activeField.kind === "option" && q.options && q.options[activeField.optIdx] !== undefined) {
      const nextOpts = [...q.options];
      nextOpts[activeField.optIdx] = `${nextOpts[activeField.optIdx]}${sym}`;
      patchQuestion(safeActiveIdx, { options: nextOpts });
    } else if (activeField.kind === "stimulus") {
      patchQuestion(safeActiveIdx, { stimulus: `${q.stimulus || ""}${sym}` });
    } else {
      patchQuestion(safeActiveIdx, { question: `${q.question}${sym}` });
    }
    setModal(null);
  };

  const toggleDetail = (idx: number) => {
    setExpandedDetail((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const toolbarBtnCls =
    "h-8 px-3 rounded-lg bg-panel-alt border border-sky-brand/40 hover:border-sky-brand hover:bg-sky-brand/15 text-xs font-bold text-ink inline-flex items-center gap-1.5 transition whitespace-nowrap disabled:opacity-40";

  return (
    <div className="space-y-4">
      {/* Screenshot-style Sticky Media Insert Toolbar */}
      <div className="sticky top-2 z-20 bg-[#0d1924]/95 backdrop-blur border border-sky-brand/40 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3 shadow-lg">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-muted mr-1">
            Sisipkan ke{" "}
            <strong className="text-amber-brand">
              Soal #{questions.length > 0 ? safeActiveIdx + 1 : "-"}
            </strong>
            :
          </span>
          <button
            type="button"
            disabled={questions.length === 0}
            onClick={() => {
              setModalError("");
              setModal("image");
            }}
            className={toolbarBtnCls}
          >
            <ImageIcon className="w-3.5 h-3.5 text-sky-brand" />
            <span>Gambar</span>
          </button>
          <button
            type="button"
            disabled={questions.length === 0}
            onClick={() => {
              setModalError("");
              setModal("link");
            }}
            className={toolbarBtnCls}
          >
            <Link2 className="w-3.5 h-3.5 text-sky-brand" />
            <span>Tautan</span>
          </button>
          <button
            type="button"
            disabled={questions.length === 0}
            onClick={() => {
              setModalError("");
              setModal("video");
            }}
            className={toolbarBtnCls}
          >
            <Play className="w-3.5 h-3.5 text-sky-brand" />
            <span>Video</span>
          </button>
          <button
            type="button"
            disabled={questions.length === 0}
            onClick={() => setModal("symbol")}
            className={toolbarBtnCls}
          >
            <Sigma className="w-3.5 h-3.5 text-sky-brand" />
            <span>Simbol</span>
          </button>
          <button
            type="button"
            disabled={questions.length === 0}
            onClick={() => setModal("preview")}
            className={toolbarBtnCls}
          >
            <Eye className="w-3.5 h-3.5 text-lime-brand" />
            <span>Pratinjau Penuh</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleAddQuestion}
          className="h-8 px-3.5 rounded-full bg-sky-brand text-obsidian font-extrabold text-xs inline-flex items-center gap-1 hover:brightness-105 transition whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Tambah Soal</span>
        </button>
      </div>

      {/* Question Cards List */}
      {questions.length === 0 ? (
        <div className="bg-panel border border-dashed border-line rounded-2xl p-10 text-center text-sm text-muted">
          Belum ada butir soal. Klik <strong>Tambah Soal</strong> di atas untuk membuat soal baru.
        </div>
      ) : (
        <div className="space-y-4">
          {questions.map((q, idx) => {
            const isSelected = idx === safeActiveIdx;
            const detailOpen = expandedDetail.has(idx);

            return (
              <section
                key={`soal-card-${idx}`}
                onClick={() => setActiveIdx(idx)}
                className={`bg-panel border rounded-2xl p-4 sm:p-5 space-y-3.5 transition ${
                  isSelected
                    ? "border-sky-brand/70 shadow-[0_0_0_1px_rgba(92,194,242,0.2)]"
                    : "border-line hover:border-line/90"
                }`}
              >
                {/* Card Header */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-lentera font-extrabold text-sm text-amber-brand">
                      Soal #{q.no}
                    </span>
                    <select
                      value={q.type}
                      onChange={(e) => handleTypeChange(idx, e.target.value as SoalQuestionType)}
                      aria-label={`Bentuk soal nomor ${q.no}`}
                      className="h-7 px-2.5 rounded-lg bg-panel-alt border border-line text-[11px] font-semibold text-ink focus:outline-none focus:border-sky-brand"
                    >
                      {QUESTION_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {getQuestionTypeLabel(t)}
                        </option>
                      ))}
                    </select>
                    {q.type === "pg" && (
                      <span className="text-[11px] text-lime-brand font-semibold">
                        1 Jawaban Benar
                      </span>
                    )}
                    {q.type === "pg_kompleks" && (
                      <span className="text-[11px] text-sky-brand font-semibold">
                        Multi Jawaban
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleDetail(idx);
                      }}
                      className="text-[11px] font-semibold text-muted hover:text-ink inline-flex items-center gap-1"
                    >
                      {detailOpen ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                      <span>Detail &amp; Kunci</span>
                    </button>
                  </div>

                  <div>
                    {confirmDeleteIdx === idx ? (
                      <div className="inline-flex items-center gap-1.5 bg-danger/10 border border-danger/40 rounded-lg px-2 py-0.5">
                        <span className="text-[11px] text-[#ffb4b4]">Hapus?</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteQuestion(idx);
                          }}
                          className="h-6 px-2 rounded bg-danger text-white text-[11px] font-bold"
                        >
                          Ya
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDeleteIdx(null);
                          }}
                          className="h-6 px-2 rounded bg-panel-alt border border-line text-[11px] text-muted"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmDeleteIdx(idx);
                        }}
                        className="text-xs font-semibold text-danger/90 hover:text-danger inline-flex items-center gap-1 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus Soal</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline Question Text */}
                <textarea
                  rows={2}
                  value={q.question}
                  onFocus={() => {
                    setActiveIdx(idx);
                    setActiveField({ kind: "question" });
                  }}
                  onChange={(e) => patchQuestion(idx, { question: e.target.value })}
                  placeholder={`Tuliskan pertanyaan Soal #${q.no} di sini...`}
                  className="w-full p-3 rounded-xl bg-panel-alt border border-sky-brand/35 focus:border-sky-brand text-sm font-medium text-white placeholder:text-muted/60 focus:outline-none resize-y transition"
                />

                {/* Attached Rich Media Strip (Photo / YouTube Video / Link) */}
                {q.media && q.media.length > 0 && (
                  <SoalMediaStrip
                    media={q.media}
                    variant="dark"
                    onRemove={(mediaId) => removeMedia(idx, mediaId)}
                  />
                )}

                {/* Options: 2-Column Radio/Checkbox Grid (matching screenshot) */}
                {(q.type === "pg" || q.type === "pg_kompleks") && q.options && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {q.options.map((opt, optIdx) => {
                        const isKey =
                          q.type === "pg"
                            ? q.answer === optIdx
                            : Array.isArray(q.answer) && q.answer.includes(optIdx);
                        return (
                          <div
                            key={optIdx}
                            className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border transition ${
                              isKey
                                ? "bg-sky-brand/10 border-sky-brand/70"
                                : "bg-panel-alt border-line focus-within:border-sky-brand/50"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (q.type === "pg") {
                                  patchQuestion(idx, { answer: optIdx });
                                } else {
                                  handleToggleComplexKey(idx, optIdx);
                                }
                              }}
                              aria-label={
                                isKey
                                  ? `Kunci benar pilihan ${OPTION_LETTERS[optIdx]}`
                                  : `Jadikan pilihan ${OPTION_LETTERS[optIdx]} sebagai kunci`
                              }
                              title={isKey ? "Kunci jawaban benar" : "Klik untuk jadikan kunci benar"}
                              className={`shrink-0 grid place-items-center border-2 transition ${
                                q.type === "pg" ? "w-5 h-5 rounded-full" : "w-5 h-5 rounded"
                              } ${
                                isKey
                                  ? "border-sky-brand bg-sky-brand text-obsidian"
                                  : "border-muted/60 bg-panel hover:border-sky-brand"
                              }`}
                            >
                              {isKey && (
                                <span
                                  className={
                                    q.type === "pg"
                                      ? "w-2 h-2 rounded-full bg-white"
                                      : "text-[11px] font-black leading-none text-obsidian"
                                  }
                                >
                                  {q.type === "pg" ? "" : "✓"}
                                </span>
                              )}
                            </button>
                            <span
                              className={`font-mono text-xs font-bold shrink-0 ${
                                isKey ? "text-sky-brand" : "text-muted"
                              }`}
                            >
                              {OPTION_LETTERS[optIdx] || optIdx + 1}.
                            </span>
                            <input
                              type="text"
                              value={opt}
                              onFocus={() => {
                                setActiveIdx(idx);
                                setActiveField({ kind: "option", optIdx });
                              }}
                              onChange={(e) => handleOptionTextChange(idx, optIdx, e.target.value)}
                              placeholder={`Pilihan ${OPTION_LETTERS[optIdx] || optIdx + 1}`}
                              className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-ink placeholder:text-muted/50 focus:outline-none"
                            />
                            {q.options && q.options.length > 2 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRemoveOption(idx, optIdx);
                                }}
                                aria-label="Hapus opsi"
                                className="text-muted/60 hover:text-danger transition shrink-0"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-muted px-0.5">
                      <span>
                        Kunci aktif:{" "}
                        <strong className="text-lime-brand">{formatAnswerSummary(q)}</strong>
                      </span>
                      {q.options.length < 5 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAddOption(idx);
                          }}
                          className="text-sky-brand font-semibold hover:underline"
                        >
                          + Tambah Opsi
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {q.type === "benar_salah" && (
                  <div className="flex items-center gap-2.5">
                    {(["Benar", "Salah"] as const).map((label) => {
                      const active = String(q.answer) === label;
                      return (
                        <button
                          key={label}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            patchQuestion(idx, { answer: label });
                          }}
                          className={`h-9 px-5 rounded-xl border text-xs font-bold transition ${
                            active
                              ? label === "Benar"
                                ? "bg-lime-brand/15 border-lime-brand text-lime-brand"
                                : "bg-danger/15 border-danger text-danger"
                              : "bg-panel-alt border-line text-muted hover:text-ink"
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                    <span className="text-xs text-muted ml-1">
                      Kunci: <strong className="text-lime-brand">{String(q.answer)}</strong>
                    </span>
                  </div>
                )}

                {(q.type === "isian" || q.type === "uraian") && (
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-muted">
                      {q.type === "isian" ? "Kunci Jawaban Singkat" : "Pokok / Rubrik Jawaban"}
                    </label>
                    <textarea
                      rows={q.type === "uraian" ? 2 : 1}
                      value={String(q.answer || "")}
                      onChange={(e) => patchQuestion(idx, { answer: e.target.value })}
                      placeholder="Tuliskan kunci / pokok jawaban..."
                      className={textareaCls}
                    />
                  </div>
                )}

                {/* Collapsible Extra Details (Stimulus, Indikator, Level, Bobot, Pembahasan) */}
                {detailOpen && (
                  <div className="pt-3 border-t border-line grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-semibold text-muted mb-1">
                        Bacaan / Stimulus (opsional)
                      </label>
                      <textarea
                        rows={2}
                        value={q.stimulus || ""}
                        onFocus={() => {
                          setActiveIdx(idx);
                          setActiveField({ kind: "stimulus" });
                        }}
                        onChange={(e) => patchQuestion(idx, { stimulus: e.target.value })}
                        placeholder="Teks bacaan pengantar soal..."
                        className={textareaCls}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-muted mb-1">
                        Level Kognitif
                      </label>
                      <select
                        value={q.level}
                        onChange={(e) =>
                          patchQuestion(idx, { level: e.target.value as SoalQuestion["level"] })
                        }
                        className={inputCls}
                      >
                        {COGNITIVE_LEVELS.map((lv) => (
                          <option key={lv} value={lv}>
                            {lv}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-muted mb-1">
                        Bobot / Poin
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={q.points}
                        onChange={(e) =>
                          patchQuestion(idx, {
                            points: Math.max(1, Math.min(100, Number(e.target.value) || 1)),
                          })
                        }
                        className={`${inputCls} font-mono tabular-nums`}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-muted mb-1">
                        Indikator Kisi-kisi
                      </label>
                      <input
                        type="text"
                        value={q.indicator}
                        onChange={(e) => patchQuestion(idx, { indicator: e.target.value })}
                        className={inputCls}
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-semibold text-muted mb-1">
                        Pembahasan
                      </label>
                      <textarea
                        rows={2}
                        value={q.explanation}
                        onChange={(e) => patchQuestion(idx, { explanation: e.target.value })}
                        placeholder="Penjelasan jawaban benar..."
                        className={textareaCls}
                      />
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {modal && createPortal(
        <>
      {/* --- INSERT IMAGE MODAL --- */}
      {modal === "image" && (
        <div
          className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={closeModal}
        >
          <div
            className="bg-panel border border-line rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-lentera font-bold text-base text-white">
                Sisipkan Gambar — Soal #{safeActiveIdx + 1}
              </h3>
              <button type="button" onClick={closeModal} className="text-muted hover:text-ink">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted mb-1">
                Label / Keterangan Foto (opsional)
              </label>
              <input
                type="text"
                value={imgLabel}
                onChange={(e) => setImgLabel(e.target.value)}
                placeholder="Contoh: Arah Mata Angin / Foto Upload"
                className={inputCls}
              />
            </div>

            <div className="space-y-2">
              <input
                ref={imgFileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  void handleUploadImageFile(file).finally(() => {
                    if (imgFileInputRef.current) imgFileInputRef.current.value = "";
                  });
                }}
              />
              <button
                type="button"
                disabled={uploadingImg}
                onClick={() => imgFileInputRef.current?.click()}
                className="w-full h-11 rounded-xl bg-sky-brand/15 border border-sky-brand/50 hover:bg-sky-brand/25 text-sky-brand text-xs font-bold inline-flex items-center justify-center gap-2 transition disabled:opacity-50"
              >
                {uploadingImg ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span>Upload Foto dari HP / Laptop (PNG, JPG, WebP)</span>
              </button>
            </div>

            <div className="relative flex items-center py-1">
              <div className="flex-1 border-t border-line" />
              <span className="px-3 text-[11px] text-muted">atau tempel link gambar</span>
              <div className="flex-1 border-t border-line" />
            </div>

            <form onSubmit={handleSubmitImageUrl} className="space-y-3">
              <input
                type="url"
                value={imgUrl}
                onChange={(e) => {
                  setImgUrl(e.target.value);
                  setModalError("");
                }}
                placeholder="https://contoh.com/gambar.png"
                className={inputCls}
              />
              {modalError && <p className="text-xs font-semibold text-danger">{modalError}</p>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="h-9 px-4 rounded-lg bg-panel-alt border border-line text-xs text-muted"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg bg-lime-brand text-obsidian text-xs font-bold"
                >
                  Sisipkan Link Foto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- INSERT LINK MODAL --- */}
      {modal === "link" && (
        <div
          className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={closeModal}
        >
          <form
            onSubmit={handleSubmitLink}
            onClick={(e) => e.stopPropagation()}
            className="bg-panel border border-line rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-lentera font-bold text-base text-white">
                Sisipkan Tautan — Soal #{safeActiveIdx + 1}
              </h3>
              <button type="button" onClick={closeModal} className="text-muted hover:text-ink">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted mb-1">
                URL Tautan (https://...) *
              </label>
              <input
                type="url"
                value={linkUrl}
                onChange={(e) => {
                  setLinkUrl(e.target.value);
                  setModalError("");
                }}
                placeholder="https://contoh.sch.id/bacaan"
                className={inputCls}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted mb-1">
                Judul Tautan (opsional)
              </label>
              <input
                type="text"
                value={linkLabel}
                onChange={(e) => setLinkLabel(e.target.value)}
                placeholder="Contoh: Bacaan Pendukung"
                className={inputCls}
              />
            </div>
            {modalError && <p className="text-xs font-semibold text-danger">{modalError}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={closeModal}
                className="h-9 px-4 rounded-lg bg-panel-alt border border-line text-xs text-muted"
              >
                Batal
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-lime-brand text-obsidian text-xs font-bold"
              >
                Sisipkan Tautan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* --- INSERT VIDEO MODAL --- */}
      {modal === "video" && (
        <div
          className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={closeModal}
        >
          <form
            onSubmit={handleSubmitVideo}
            onClick={(e) => e.stopPropagation()}
            className="bg-panel border border-line rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-lentera font-bold text-base text-white">
                Sisipkan Video — Soal #{safeActiveIdx + 1}
              </h3>
              <button type="button" onClick={closeModal} className="text-muted hover:text-ink">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-muted">
              Mendukung tautan <strong>YouTube / YouTube Shorts</strong> maupun link langsung file{" "}
              <strong>MP4/WebM</strong>. Video akan langsung bisa diputar di halaman soal &amp;
              Simulasi CBT.
            </p>
            <div>
              <label className="block text-xs font-semibold text-muted mb-1">
                Link Video YouTube / URL Video *
              </label>
              <input
                type="url"
                value={videoUrl}
                onChange={(e) => {
                  setVideoUrl(e.target.value);
                  setModalError("");
                }}
                placeholder="https://youtube.com/shorts/... atau https://youtu.be/..."
                className={inputCls}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted mb-1">
                Judul / Label Video (opsional)
              </label>
              <input
                type="text"
                value={videoLabel}
                onChange={(e) => setVideoLabel(e.target.value)}
                placeholder="Contoh: Video Gerak Lokomotor"
                className={inputCls}
              />
            </div>
            {modalError && <p className="text-xs font-semibold text-danger">{modalError}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={closeModal}
                className="h-9 px-4 rounded-lg bg-panel-alt border border-line text-xs text-muted"
              >
                Batal
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-lime-brand text-obsidian text-xs font-bold"
              >
                Sisipkan Video
              </button>
            </div>
          </form>
        </div>
      )}

      {/* --- INSERT SYMBOL MODAL --- */}
      {modal === "symbol" && (
        <div
          className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={closeModal}
        >
          <div
            className="bg-panel border border-line rounded-2xl max-w-sm w-full p-5 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-lentera font-bold text-base text-white">
                Sisipkan Simbol — Soal #{safeActiveIdx + 1}
              </h3>
              <button type="button" onClick={closeModal} className="text-muted hover:text-ink">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-6 gap-2">
              {MATH_SYMBOLS.map((sym) => (
                <button
                  key={sym}
                  type="button"
                  onClick={() => handleInsertSymbol(sym)}
                  className="h-10 rounded-xl bg-panel-alt border border-line hover:border-sky-brand hover:text-sky-brand text-sm font-bold text-white transition"
                >
                  {sym}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* --- FULL PREVIEW MODAL --- */}
      {modal === "preview" && (
        <div
          className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={closeModal}
        >
          <div
            className="bg-[#eff3f8] text-slate-900 rounded-2xl max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-[#0b4f9f] text-white flex items-center justify-between">
              <h3 className="font-lentera font-bold text-base">
                Pratinjau Penuh Tampilan Siswa ({questions.length} Soal)
              </h3>
              <button
                type="button"
                onClick={closeModal}
                className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 grid place-items-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              {questions.map((q) => (
                <div
                  key={`prev-${q.no}`}
                  className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-sm"
                >
                  <div className="text-xs font-bold text-[#0b4f9f]">
                    Soal #{q.no} · {getQuestionTypeLabel(q.type)} · {q.points} poin
                  </div>
                  {q.stimulus && (
                    <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
                      <ArabicText text={q.stimulus} />
                    </p>
                  )}
                  <p className="text-sm font-semibold text-slate-900 whitespace-pre-line">
                    <ArabicText text={q.question} />
                  </p>
                  <SoalMediaStrip media={q.media} variant="light" />
                  {q.options && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, optIdx) => {
                        const isKey =
                          q.type === "pg"
                            ? q.answer === optIdx
                            : Array.isArray(q.answer) && q.answer.includes(optIdx);
                        return (
                          <div
                            key={optIdx}
                            className={`px-3 py-2 rounded-lg border text-xs flex items-center gap-2 ${
                              isKey
                                ? "bg-emerald-50 border-emerald-400 text-emerald-900 font-semibold"
                                : "bg-slate-50 border-slate-200 text-slate-700"
                            }`}
                          >
                            <span className="font-mono font-bold">
                              {OPTION_LETTERS[optIdx] || optIdx + 1}.
                            </span>
                            <span>
                              <ArabicText text={opt} />
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
        </>,
        document.body
      )}
    </div>
  );
};
