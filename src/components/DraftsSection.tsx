import React, { useMemo, useState } from "react";
import { Archive, FileText, FolderOpen, Search, Trash2, Wand2 } from "lucide-react";
import { DraftRecord } from "../types";

interface DraftsSectionProps {
  drafts: DraftRecord[];
  onOpenDraft: (draft: DraftRecord) => void;
  onDeleteDraft: (id: number) => void;
  onGoToGenerator: () => void;
}

export const DraftsSection: React.FC<DraftsSectionProps> = ({
  drafts,
  onOpenDraft,
  onDeleteDraft,
  onGoToGenerator,
}) => {
  const [query, setQuery] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return drafts;
    return drafts.filter((d) => d.title.toLowerCase().includes(q) || d.date.toLowerCase().includes(q));
  }, [drafts, query]);

  return (
    <div className="space-y-6 animate-rise">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] uppercase text-amber-brand">Arsip</p>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-white mt-1.5">
            Draft <span className="text-lime-brand">Tersimpan</span>
          </h1>
        </div>
        <span className="text-xs font-mono tabular-nums text-muted">
          {drafts.length} draft tersimpan
        </span>
      </div>

      <section className="bg-panel border border-line rounded-2xl p-5 sm:p-6 space-y-4">
        {drafts.length > 0 && (
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari mapel, kelas, atau materi..."
              className="w-full h-10 pl-10 pr-3.5 rounded-xl bg-panel-alt border border-line text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-lime-brand transition"
            />
          </div>
        )}

        {drafts.length === 0 ? (
          <div className="py-12 text-center">
            <Archive className="w-9 h-9 text-muted mx-auto mb-3" />
            <p className="text-sm font-semibold text-white mb-1">Belum ada draft tersimpan</p>
            <p className="text-xs text-muted max-w-sm mx-auto mb-5">
              Setelah membuat perangkat pembelajaran, tekan Simpan Draft agar bisa dibuka ulang
              kapan saja.
            </p>
            <button
              type="button"
              onClick={onGoToGenerator}
              className="h-10 px-4 rounded-full bg-lime-brand text-obsidian font-bold text-xs inline-flex items-center gap-2 hover:brightness-105 transition"
            >
              <Wand2 className="w-3.5 h-3.5" />
              Buat Perangkat Baru
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">
            Tidak ada draft yang cocok dengan pencarian &ldquo;{query}&rdquo;.
          </p>
        ) : (
          <div className="divide-y divide-line">
            {filtered.map((draft) => {
              const docCount = Object.keys(draft.docs || {}).length;
              const confirming = confirmDeleteId === draft.id;
              return (
                <div
                  key={draft.id}
                  className="py-3.5 flex flex-wrap items-center gap-3 sm:gap-4"
                >
                  <div className="w-10 h-10 rounded-xl bg-panel-alt border border-line grid place-items-center text-lime-brand shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-white truncate">{draft.title}</div>
                    <div className="text-xs text-muted font-mono tabular-nums mt-0.5">
                      {draft.date} · {docCount} dokumen
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenDraft(draft)}
                      className="h-9 px-3.5 rounded-lg bg-panel-alt border border-line hover:border-lime-brand text-xs font-semibold text-ink inline-flex items-center gap-1.5 transition"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      Buka
                    </button>

                    {confirming ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteDraft(draft.id);
                            setConfirmDeleteId(null);
                          }}
                          className="h-9 px-3 rounded-lg bg-danger text-white text-xs font-bold hover:brightness-110 transition"
                        >
                          Hapus
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="h-9 px-2.5 rounded-lg bg-panel-alt border border-line text-xs text-muted hover:text-ink transition"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Hapus draft ${draft.title}`}
                        onClick={() => setConfirmDeleteId(draft.id)}
                        className="h-9 w-9 rounded-lg bg-panel-alt border border-line hover:border-danger hover:text-danger text-muted grid place-items-center transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
