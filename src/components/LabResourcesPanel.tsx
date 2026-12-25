import React, { useEffect, useState } from "react";
import {
  ExternalLink,
  Film,
  Link2,
  NotebookPen,
  Play,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { safeHttpsUrl } from "../utils/sanitize";
import { extractYouTubeId } from "../utils/soalMedia";

type ResourceKind = "video" | "link" | "note";

interface LabResourceItem {
  id: string;
  kind: ResourceKind;
  title: string;
  url?: string;
  youtubeId?: string;
  note?: string;
  addedAt: string;
}

type LabResourcesStore = Record<string, LabResourceItem[]>;

const STORE_KEY = "lg_v1_lab_resources";

function loadStore(): LabResourcesStore {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as LabResourcesStore)
      : {};
  } catch {
    return {};
  }
}

function saveStore(store: LabResourcesStore): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

interface LabResourcesPanelProps {
  labId: string;
  labLabel: string;
}

export const LabResourcesPanel: React.FC<LabResourcesPanelProps> = ({
  labId,
  labLabel,
}) => {
  const [store, setStore] = useState<LabResourcesStore>(() => loadStore());
  const [formOpen, setFormOpen] = useState(false);
  const [kind, setKind] = useState<ResourceKind>("video");
  const [title, setTitle] = useState("");
  const [urlInput, setUrlInput] = useState("");
  const [noteInput, setNoteInput] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [previewVideoId, setPreviewVideoId] = useState<string | null>(null);

  useEffect(() => {
    setFormOpen(false);
    setErrorMsg("");
    setPreviewVideoId(null);
  }, [labId]);

  const items = store[labId] || [];

  const persistList = (nextItems: LabResourceItem[]) => {
    setStore((prev) => {
      const updated = { ...prev, [labId]: nextItems };
      saveStore(updated);
      return updated;
    });
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const cleanTitle = title.trim().slice(0, 120);
    if (!cleanTitle) {
      setErrorMsg("Judul tautan / catatan wajib diisi.");
      return;
    }

    if (kind === "note") {
      const cleanNote = noteInput.trim().slice(0, 800);
      if (!cleanNote) {
        setErrorMsg("Isi catatan guru tidak boleh kosong.");
        return;
      }
      const next: LabResourceItem = {
        id: `res_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        kind: "note",
        title: cleanTitle,
        note: cleanNote,
        addedAt: new Date().toLocaleDateString("id-ID"),
      };
      persistList([next, ...items]);
    } else {
      const rawUrl = urlInput.trim();
      const safeUrl = safeHttpsUrl(rawUrl);
      if (!safeUrl) {
        setErrorMsg("Masukkan tautan valid yang diawali https://");
        return;
      }
      const ytId = kind === "video" ? extractYouTubeId(safeUrl) : "";
      const next: LabResourceItem = {
        id: `res_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        kind,
        title: cleanTitle,
        url: safeUrl,
        ...(ytId ? { youtubeId: ytId } : {}),
        ...(noteInput.trim() ? { note: noteInput.trim().slice(0, 300) } : {}),
        addedAt: new Date().toLocaleDateString("id-ID"),
      };
      persistList([next, ...items]);
    }

    setTitle("");
    setUrlInput("");
    setNoteInput("");
    setFormOpen(false);
  };

  const handleDelete = (id: string) => {
    if (previewVideoId === id) setPreviewVideoId(null);
    persistList(items.filter((x) => x.id !== id));
  };

  const activePreview = items.find((i) => i.id === previewVideoId && i.youtubeId);

  return (
    <section className="bg-panel border border-line rounded-3xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <h2 className="font-lentera font-bold text-sm sm:text-base text-white inline-flex items-center gap-2">
            <Link2 className="w-4 h-4 text-sky-brand" />
            <span>
              Tautan Video, Referensi &amp; Catatan Guru — {labLabel} ({items.length})
            </span>
          </h2>
          <p className="text-[11px] text-muted">
            Tambahkan link YouTube, Drive, Quizizz, Wordwall, artikel, atau catatan mengajar khusus untuk lab ini. Tersimpan otomatis di perangkat Anda.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormOpen((v) => !v);
            setErrorMsg("");
          }}
          className={`h-9 px-4 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition shrink-0 ${
            formOpen
              ? "bg-panel-alt border border-line text-ink hover:border-line-bright"
              : "bg-amber-brand text-obsidian hover:brightness-105"
          }`}
        >
          {formOpen ? (
            <>
              <X className="w-3.5 h-3.5" />
              <span>Batal</span>
            </>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Video / Tautan</span>
            </>
          )}
        </button>
      </div>

      {/* Add Resource Form */}
      {formOpen && (
        <form
          onSubmit={handleAdd}
          className="rounded-2xl bg-panel-alt border border-line p-4 space-y-3"
        >
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "video", label: "Link Video (YouTube / MP4)", icon: Film },
                { id: "link", label: "Tautan Website / Kuis / Drive", icon: Link2 },
                { id: "note", label: "Catatan Guru", icon: NotebookPen },
              ] as Array<{
                id: ResourceKind;
                label: string;
                icon: React.ComponentType<{ className?: string }>;
              }>
            ).map((opt) => {
              const Icon = opt.icon;
              const active = kind === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setKind(opt.id);
                    setErrorMsg("");
                  }}
                  className={`h-8 px-3 rounded-full text-[11px] font-bold border inline-flex items-center gap-1.5 transition ${
                    active
                      ? "bg-sky-brand border-sky-brand text-obsidian"
                      : "bg-panel border-line text-ink hover:border-sky-brand/50"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                kind === "video"
                  ? "Judul video (mis. Lagu Gerak Lokomotor SD)"
                  : kind === "link"
                    ? "Judul tautan (mis. LKPD / Kuis Wordwall)"
                    : "Judul catatan (mis. Pemanasan 5 menit)"
              }
              className="h-9 px-3 rounded-xl bg-panel border border-line text-xs text-ink placeholder:text-muted focus:outline-none focus:border-amber-brand"
            />
            {kind !== "note" && (
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=... atau link https://..."
                className="h-9 px-3 rounded-xl bg-panel border border-line text-xs text-ink placeholder:text-muted focus:outline-none focus:border-amber-brand"
              />
            )}
          </div>

          <textarea
            rows={kind === "note" ? 3 : 2}
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            placeholder={
              kind === "note"
                ? "Tulis petunjuk mengajar, pertanyaan diskusi, atau tugas rumah..."
                : "Keterangan singkat (opsional)"
            }
            className="w-full px-3 py-2 rounded-xl bg-panel border border-line text-xs text-ink placeholder:text-muted focus:outline-none focus:border-amber-brand resize-none"
          />

          {errorMsg && (
            <p className="text-[11px] font-semibold text-rose-300">{errorMsg}</p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              className="h-9 px-5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-obsidian font-bold text-xs transition"
            >
              Simpan ke Lab Ini
            </button>
          </div>
        </form>
      )}

      {/* Inline YouTube Preview when Teacher Picks Play */}
      {activePreview && activePreview.youtubeId && (
        <div className="rounded-2xl overflow-hidden border border-line bg-black">
          <div className="px-4 py-2 bg-panel-alt border-b border-line flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-white truncate">
              {activePreview.title}
            </span>
            <button
              type="button"
              onClick={() => setPreviewVideoId(null)}
              className="h-7 px-2.5 rounded-full bg-panel border border-line text-[11px] text-ink hover:border-rose-400"
            >
              Tutup Pemutar
            </button>
          </div>
          <div className="aspect-video w-full">
            <iframe
              src={`https://www.youtube.com/embed/${activePreview.youtubeId}?rel=0&modestbranding=1&mute=0`}
              title={activePreview.title}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </div>
        </div>
      )}

      {/* Resource List */}
      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-panel-alt/40 p-4 text-center text-xs text-muted">
          Belum ada tautan tambahan untuk lab <strong>{labLabel}</strong>. Klik{" "}
          <strong>Tambah Video / Tautan</strong> untuk menyimpan link YouTube, materi Drive,
          kuis, atau catatan guru.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {items.map((item) => {
            const safeUrl = safeHttpsUrl(item.url);
            return (
              <article
                key={item.id}
                className="rounded-2xl bg-panel-alt border border-line p-3.5 flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span
                      className={`font-bold uppercase tracking-wide ${
                        item.kind === "video"
                          ? "text-rose-300"
                          : item.kind === "link"
                            ? "text-sky-brand"
                            : "text-amber-brand"
                      }`}
                    >
                      {item.kind === "video"
                        ? item.youtubeId
                          ? "Video YouTube"
                          : "Link Video"
                        : item.kind === "link"
                          ? "Tautan"
                          : "Catatan Guru"}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="text-muted hover:text-rose-300 p-0.5 transition"
                      title="Hapus item"
                      aria-label="Hapus item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <h3 className="font-semibold text-xs text-white leading-snug line-clamp-2">
                    {item.title}
                  </h3>
                  {item.note && (
                    <p className="text-[11px] text-muted leading-relaxed whitespace-pre-line line-clamp-3">
                      {item.note}
                    </p>
                  )}
                </div>

                {safeUrl && (
                  <div className="flex items-center gap-1.5 pt-1">
                    {item.youtubeId && (
                      <button
                        type="button"
                        onClick={() => setPreviewVideoId(item.id)}
                        className="flex-1 h-7 px-2.5 rounded-full bg-rose-500/20 border border-rose-400/40 hover:bg-rose-500 hover:text-white text-[11px] font-semibold text-rose-200 inline-flex items-center justify-center gap-1 transition"
                      >
                        <Play className="w-3 h-3" />
                        <span>Putar</span>
                      </button>
                    )}
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 h-7 px-2.5 rounded-full bg-panel border border-line hover:border-sky-brand/60 text-[11px] font-semibold text-ink inline-flex items-center justify-center gap-1 transition"
                    >
                      <span>Buka</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
