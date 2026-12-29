import React, { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  FolderUp,
  Link2,
  Loader2,
  Upload,
  X,
  AlertCircle,
} from "lucide-react";
import { getAllMapelNames, subscribeCustomMapels } from "../utils/customMapel";
import { CustomModelRecord, formatBytes, suggestModelMeta } from "../utils/customModels";

interface CustomGlbUploadPanelProps {
  getAuthToken: () => Promise<string | null>;
  onUploaded: (model: CustomModelRecord) => void;
  onClose: () => void;
}

interface UploadStatusItem {
  name: string;
  size: number;
  status: "uploading" | "done" | "error";
  detail: string;
}

export const CustomGlbUploadPanel: React.FC<CustomGlbUploadPanelProps> = ({
  getAuthToken,
  onUploaded,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [tab, setTab] = useState<"upload" | "link">("upload");
  const [dragging, setDragging] = useState(false);
  const [items, setItems] = useState<UploadStatusItem[]>([]);
  const [modelMapels, setModelMapels] = useState<string[]>(() => getAllMapelNames());

  useEffect(() => {
    return subscribeCustomMapels(() => {
      setModelMapels(getAllMapelNames());
    });
  }, []);

  // Link form state
  const [linkUrl, setLinkUrl] = useState("");
  const [linkTitle, setLinkTitle] = useState("");
  const [linkMapel, setLinkMapel] = useState<string>("IPAS");
  const [linkKelas, setLinkKelas] = useState<number[]>([5, 6]);
  const [linkDesc, setLinkDesc] = useState("");
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkErr, setLinkErr] = useState("");

  const uploadFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((f) => f.size > 0);
    if (files.length === 0) return;

    const authToken = await getAuthToken();
    if (!authToken) {
      setItems((prev) => [
        {
          name: "Akses diperlukan",
          size: 0,
          status: "error",
          detail: "Silakan login ulang terlebih dahulu untuk mengunggah model 3D.",
        },
        ...prev,
      ]);
      return;
    }

    for (const file of files) {
      const lower = file.name.toLowerCase();
      if (!lower.endsWith(".glb")) {
        setItems((prev) => [
          {
            name: file.name,
            size: file.size,
            status: "error",
            detail: "Hanya file format .glb yang didukung.",
          },
          ...prev,
        ]);
        continue;
      }

      setItems((prev) => [
        {
          name: file.name,
          size: file.size,
          status: "uploading",
          detail: "Mengunggah dan memilah otomatis ke Kelas & Mapel...",
        },
        ...prev,
      ]);

      try {
        const res = await fetch("/api/models/upload", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${authToken}`,
            "Content-Type": "application/octet-stream",
            "X-Model-Filename": encodeURIComponent(file.name),
          },
          body: file,
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
          model?: CustomModelRecord;
        };
        if (!res.ok || !data.ok || !data.model) {
          throw new Error(data.error || "Gagal mengunggah file model 3D.");
        }
        onUploaded(data.model);
        setItems((prev) =>
          prev.map((it) =>
            it.name === file.name && it.status === "uploading"
              ? {
                  ...it,
                  status: "done",
                  detail: `Tersimpan permanen di ${data.model!.mapel} · Kelas ${data.model!.kelasList.join(", ")} (${data.model!.title})`,
                }
              : it
          )
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Gagal mengunggah file.";
        setItems((prev) =>
          prev.map((it) =>
            it.name === file.name && it.status === "uploading"
              ? { ...it, status: "error", detail: msg }
              : it
          )
        );
      }
    }
  };

  const toggleLinkKelas = (k: number) => {
    setLinkKelas((prev) =>
      prev.includes(k)
        ? prev.length > 1
          ? prev.filter((x) => x !== k)
          : prev
        : [...prev, k].sort((a, b) => a - b)
    );
  };

  const handleUrlBlur = () => {
    if (!linkUrl.trim() || linkTitle.trim()) return;
    try {
      const name = new URL(linkUrl.trim()).pathname.split("/").pop() || "";
      if (name) {
        const meta = suggestModelMeta(name);
        setLinkTitle(meta.title);
        setLinkMapel(meta.mapel);
        setLinkKelas(meta.kelasList);
        if (!linkDesc.trim()) setLinkDesc(meta.description);
      }
    } catch {
      // ignore invalid URL while typing
    }
  };

  const handleAddLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setLinkErr("");
    if (!linkUrl.trim().startsWith("https://")) {
      setLinkErr("Masukkan tautan langsung file .glb yang diawali https://");
      return;
    }
    const authToken = await getAuthToken();
    if (!authToken) {
      setLinkErr("Sesi login tidak ditemukan. Silakan masuk ulang.");
      return;
    }
    setLinkBusy(true);
    try {
      const res = await fetch("/api/models/link", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${authToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url: linkUrl.trim(),
          title: linkTitle.trim(),
          mapel: linkMapel,
          kelasList: linkKelas,
          description: linkDesc.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        model?: CustomModelRecord;
      };
      if (!res.ok || !data.ok || !data.model) {
        throw new Error(data.error || "Gagal menyimpan link model 3D.");
      }
      onUploaded(data.model);
      setLinkUrl("");
      setLinkTitle("");
      setLinkDesc("");
    } catch (err) {
      setLinkErr(err instanceof Error ? err.message : "Gagal menyimpan link.");
    } finally {
      setLinkBusy(false);
    }
  };

  return (
    <section className="bg-panel border border-sky-brand/45 rounded-3xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-lentera font-bold text-base text-white inline-flex items-center gap-2">
            <FolderUp className="w-4 h-4 text-sky-brand" />
            <span>Tambah Model 3D Permanen (.glb)</span>
          </h2>
          <p className="text-xs text-muted max-w-2xl leading-relaxed">
            Unggah banyak file <strong>.glb</strong> sekaligus tanpa perlu rename — sistem otomatis memilah ke Kelas &amp; Mapel (misal <em>Lungs_anatomy_and_functions.glb</em> → IPAS Kelas 5–6). File tersimpan permanen di folder <code className="text-sky-200">public/models/</code> dan siap disinkronkan ke GitHub.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="h-8 w-8 rounded-full bg-panel-alt border border-line hover:border-rose-400/60 text-muted hover:text-white grid place-items-center transition shrink-0"
          aria-label="Tutup panel upload"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Mode Switch */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("upload")}
          className={`h-8 px-3.5 rounded-full text-xs font-bold border inline-flex items-center gap-1.5 transition ${
            tab === "upload"
              ? "bg-amber-brand text-obsidian border-amber-brand"
              : "bg-panel-alt border-line text-ink hover:border-amber-brand/50"
          }`}
        >
          <Upload className="w-3.5 h-3.5" />
          <span>Upload File .glb (Banyak Sekaligus)</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("link")}
          className={`h-8 px-3.5 rounded-full text-xs font-bold border inline-flex items-center gap-1.5 transition ${
            tab === "link"
              ? "bg-sky-brand text-obsidian border-sky-brand"
              : "bg-panel-alt border-line text-ink hover:border-sky-brand/50"
          }`}
        >
          <Link2 className="w-3.5 h-3.5" />
          <span>Tambah Link HTTPS (.glb)</span>
        </button>
      </div>

      {tab === "upload" ? (
        <div className="space-y-3">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              if (e.dataTransfer.files?.length) {
                void uploadFiles(e.dataTransfer.files);
              }
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center cursor-pointer transition space-y-2 ${
              dragging
                ? "border-amber-brand bg-amber-brand/10"
                : "border-line hover:border-sky-brand/70 bg-panel-alt/60"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".glb,model/gltf-binary"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length) {
                  void uploadFiles(e.target.files);
                  e.target.value = "";
                }
              }}
            />
            <Upload className="w-8 h-8 text-sky-brand mx-auto" />
            <p className="text-sm font-bold text-white">
              Klik atau seret file .glb ke sini
            </p>
            <p className="text-xs text-muted">
              Bisa pilih banyak file sekaligus · Maks. 35 MB per file · Langsung terpilah otomatis
            </p>
          </div>

          {items.length > 0 && (
            <ul className="space-y-2 max-h-52 overflow-y-auto pr-1">
              {items.map((it, idx) => (
                <li
                  key={`${it.name}-${idx}`}
                  className="rounded-xl bg-panel-alt border border-line px-3.5 py-2.5 flex items-start gap-2.5 text-xs"
                >
                  {it.status === "uploading" ? (
                    <Loader2 className="w-4 h-4 text-sky-brand animate-spin shrink-0 mt-0.5" />
                  ) : it.status === "done" ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-white truncate">{it.name}</span>
                      {it.size > 0 && (
                        <span className="text-[11px] font-mono tabular-nums text-muted shrink-0">
                          {formatBytes(it.size)}
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-[11px] leading-snug ${
                        it.status === "error"
                          ? "text-rose-300"
                          : it.status === "done"
                            ? "text-emerald-300"
                            : "text-muted"
                      }`}
                    >
                      {it.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <form onSubmit={handleAddLink} className="rounded-2xl bg-panel-alt border border-line p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              onBlur={handleUrlBlur}
              placeholder="https://raw.githubusercontent.com/.../model.glb"
              className="h-9 px-3 rounded-xl bg-panel border border-line text-xs text-ink placeholder:text-muted focus:outline-none focus:border-amber-brand"
            />
            <input
              type="text"
              value={linkTitle}
              onChange={(e) => setLinkTitle(e.target.value)}
              placeholder="Judul model (mis. Paru-Paru Manusia)"
              className="h-9 px-3 rounded-xl bg-panel border border-line text-xs text-ink placeholder:text-muted focus:outline-none focus:border-amber-brand"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
            <select
              aria-label="Mata pelajaran model"
              value={linkMapel}
              onChange={(e) => setLinkMapel(e.target.value)}
              className="h-9 px-3 rounded-xl bg-panel border border-line text-xs text-ink focus:outline-none focus:border-amber-brand"
            >
              {modelMapels.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-muted mr-1">Kelas:</span>
              {[1, 2, 3, 4, 5, 6].map((k) => {
                const active = linkKelas.includes(k);
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => toggleLinkKelas(k)}
                    className={`h-7 w-7 rounded-lg font-bold border transition ${
                      active
                        ? "bg-amber-brand text-obsidian border-amber-brand"
                        : "bg-panel border-line text-ink hover:border-amber-brand/50"
                    }`}
                  >
                    {k}
                  </button>
                );
              })}
            </div>
          </div>

          <textarea
            rows={2}
            value={linkDesc}
            onChange={(e) => setLinkDesc(e.target.value)}
            placeholder="Penjelasan singkat ramah siswa SD (opsional, terisi otomatis jika nama file dikenali)"
            className="w-full px-3 py-2 rounded-xl bg-panel border border-line text-xs text-ink placeholder:text-muted focus:outline-none focus:border-amber-brand resize-none"
          />

          {linkErr && <p className="text-[11px] font-semibold text-rose-300">{linkErr}</p>}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={linkBusy}
              className="h-9 px-5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-obsidian font-bold text-xs inline-flex items-center gap-1.5 disabled:opacity-50 transition"
            >
              {linkBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Simpan Link Model</span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
};
