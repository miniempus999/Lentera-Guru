import React, { useState } from "react";
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  FolderArchive,
  HardDrive,
  Link as LinkIcon,
  Loader2,
  Printer,
  RotateCw,
  Stamp,
  Wand2,
} from "lucide-react";
import { DEFAULT_STAMP_POS, DOC_DEFINITIONS } from "../constants";
import { GeneratedDoc, IdentityImages, SchoolIdentity, StampPosition } from "../types";
import { safeHttpsUrl } from "../utils/sanitize";
import { DocumentPaper } from "./DocumentPaper";

interface ResultsSectionProps {
  docs: Record<string, GeneratedDoc>;
  currentDocId: string;
  identity: SchoolIdentity;
  images: IdentityImages;
  stampPos: StampPosition;
  landscapeMap: Record<string, boolean>;
  isRunning: boolean;
  driveSaving: "none" | "single" | "all";
  driveLinks: { fileUrl: string; folderUrl: string } | null;
  editSavedIndicator: boolean;
  onSelectDoc: (id: string) => void;
  onToggleOrientation: (docId: string) => void;
  onEditHtml: (docId: string, cleanHtml: string) => void;
  onRegenCurrent: () => void;
  onSaveDraft: () => void;
  onSaveDrive: (all: boolean) => void;
  onExportWord: (all: boolean) => void;
  onExportZip: () => void;
  onPrintDocs: (all: boolean) => void;
  onCopyCurrentText: () => void;
  onCopyDriveLink: () => void;
  onChangeStampPos: (next: StampPosition) => void;
  onGoToGenerator: () => void;
}

export const ResultsSection: React.FC<ResultsSectionProps> = ({
  docs,
  currentDocId,
  identity,
  images,
  stampPos,
  landscapeMap,
  isRunning,
  driveSaving,
  driveLinks,
  editSavedIndicator,
  onSelectDoc,
  onToggleOrientation,
  onEditHtml,
  onRegenCurrent,
  onSaveDraft,
  onSaveDrive,
  onExportWord,
  onExportZip,
  onPrintDocs,
  onCopyCurrentText,
  onCopyDriveLink,
  onChangeStampPos,
  onGoToGenerator,
}) => {
  const [showStampTuner, setShowStampTuner] = useState(false);

  const orderedDocs = DOC_DEFINITIONS.filter((def) => Boolean(docs[def.id]));
  const activeDoc = docs[currentDocId] || (orderedDocs[0] ? docs[orderedDocs[0].id] : undefined);
  const activeId = activeDoc ? (docs[currentDocId] ? currentDocId : orderedDocs[0].id) : "";
  const activeIsLandscape =
    activeId && activeId in landscapeMap ? landscapeMap[activeId] : activeId === "promes";

  const safeFileUrl = safeHttpsUrl(driveLinks?.fileUrl);
  const safeFolderUrl = safeHttpsUrl(driveLinks?.folderUrl);

  const renderStatusIcon = (status: GeneratedDoc["status"]) => {
    switch (status) {
      case "run":
        return <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-brand shrink-0" />;
      case "done":
        return <CheckCircle2 className="w-3.5 h-3.5 text-lime-brand shrink-0" />;
      case "err":
        return <AlertTriangle className="w-3.5 h-3.5 text-danger shrink-0" />;
      default:
        return <Clock className="w-3.5 h-3.5 text-muted shrink-0" />;
    }
  };

  return (
    <div className="space-y-6 animate-rise">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 no-print">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] uppercase text-amber-brand">
            Langkah 3
          </p>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-white mt-1.5">
            Hasil <span className="text-lime-brand">Dokumen</span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={driveSaving !== "none" || !orderedDocs.length}
            onClick={() => onSaveDrive(true)}
            className="h-10 px-4 rounded-full bg-sky-brand text-[#061826] font-bold text-xs inline-flex items-center gap-2 hover:brightness-105 disabled:opacity-45 disabled:cursor-not-allowed transition whitespace-nowrap"
          >
            {driveSaving === "all" ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Menyimpan...
              </>
            ) : (
              <>
                <HardDrive className="w-3.5 h-3.5" />
                Simpan ke Drive (Semua)
              </>
            )}
          </button>

          <button
            type="button"
            disabled={!orderedDocs.length}
            onClick={onSaveDraft}
            className="h-10 px-4 rounded-full bg-panel-alt border border-line hover:border-lime-brand text-ink font-semibold text-xs inline-flex items-center gap-2 disabled:opacity-45 transition whitespace-nowrap"
          >
            <Bookmark className="w-3.5 h-3.5" />
            Simpan Draft
          </button>

          <button
            type="button"
            disabled={!orderedDocs.length}
            onClick={() => onExportWord(true)}
            className="h-10 px-4 rounded-full bg-amber-brand text-[#160a02] font-bold text-xs inline-flex items-center gap-2 hover:brightness-105 disabled:opacity-45 transition whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            Word (Semua)
          </button>

          <button
            type="button"
            disabled={!orderedDocs.length}
            onClick={onExportZip}
            title="Unduh paket ZIP berisi file terpisah di dalam folder rapi (Modul Ajar / Kelas)"
            className="h-10 px-4 rounded-full bg-panel-alt border border-amber-brand/50 hover:bg-amber-brand/15 text-amber-brand font-bold text-xs inline-flex items-center gap-2 disabled:opacity-45 transition whitespace-nowrap"
          >
            <FolderArchive className="w-3.5 h-3.5" />
            ZIP Folder
          </button>

          <button
            type="button"
            disabled={!orderedDocs.length}
            onClick={() => onPrintDocs(true)}
            className="h-10 px-4 rounded-full bg-lime-brand text-obsidian font-bold text-xs inline-flex items-center gap-2 shadow-[0_4px_0_#6d9a12] hover:brightness-105 active:translate-y-0.5 active:shadow-[0_2px_0_#6d9a12] disabled:opacity-45 transition whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            PDF (Semua)
          </button>
        </div>
      </div>

      {/* Empty state */}
      {!orderedDocs.length ? (
        <div className="bg-panel border border-line rounded-2xl p-12 text-center">
          <FileText className="w-10 h-10 text-muted mx-auto mb-3" />
          <h2 className="font-display font-bold text-lg text-white mb-1.5">
            Belum ada dokumen
          </h2>
          <p className="text-sm text-muted max-w-md mx-auto mb-6">
            Pilih mata pelajaran, materi, dan perangkat pembelajaran yang ingin dibuat pada menu
            Generator.
          </p>
          <button
            type="button"
            onClick={onGoToGenerator}
            className="h-11 px-5 rounded-full bg-lime-brand text-obsidian font-bold text-sm inline-flex items-center gap-2 shadow-[0_5px_0_#6d9a12] hover:brightness-105 transition"
          >
            <Wand2 className="w-4 h-4" />
            Buka Generator
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-[248px_1fr] gap-5 items-start">
          {/* Document Tab List */}
          <nav
            aria-label="Daftar dokumen hasil"
            className="no-print xl:sticky xl:top-6 flex xl:flex-col gap-1.5 overflow-x-auto xl:overflow-y-auto xl:max-h-[calc(100vh-48px)] pb-1 xl:pb-0"
          >
            {orderedDocs.map((def) => {
              const record = docs[def.id];
              const isSelected = activeId === def.id;
              return (
                <button
                  key={def.id}
                  type="button"
                  onClick={() => onSelectDoc(def.id)}
                  className={`px-3.5 py-2.5 rounded-xl border text-left text-xs font-semibold flex items-center gap-2.5 transition whitespace-nowrap xl:whitespace-normal shrink-0 xl:shrink ${
                    isSelected
                      ? "bg-lime-brand/12 border-lime-brand text-white"
                      : "bg-panel border-line text-muted hover:text-ink hover:border-line/80"
                  }`}
                >
                  <span className="flex-1 leading-snug">{def.name}</span>
                  {renderStatusIcon(record.status)}
                </button>
              );
            })}
          </nav>

          {/* Main Workspace */}
          <div className="min-w-0 space-y-3.5">
            {/* Toolbar */}
            <div className="no-print flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isRunning || !activeDoc}
                onClick={onRegenCurrent}
                className="h-9 px-3.5 rounded-full bg-panel border border-line hover:border-lime-brand text-xs font-semibold text-ink inline-flex items-center gap-1.5 disabled:opacity-45 transition whitespace-nowrap"
              >
                <RotateCw className="w-3.5 h-3.5" />
                Generate Ulang
              </button>

              <button
                type="button"
                disabled={driveSaving !== "none" || !activeDoc?.html}
                onClick={() => onSaveDrive(false)}
                className="h-9 px-3.5 rounded-full bg-panel border border-line hover:border-sky-brand text-xs font-semibold text-ink inline-flex items-center gap-1.5 disabled:opacity-45 transition whitespace-nowrap"
              >
                {driveSaving === "single" ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-brand" />
                    Menyimpan...
                  </>
                ) : (
                  <>
                    <HardDrive className="w-3.5 h-3.5" />
                    Drive (Ini)
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={!activeDoc?.html}
                onClick={() => onExportWord(false)}
                className="h-9 px-3.5 rounded-full bg-panel border border-line hover:border-amber-brand text-xs font-semibold text-ink inline-flex items-center gap-1.5 disabled:opacity-45 transition whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5" />
                Word (Ini)
              </button>

              <button
                type="button"
                disabled={!activeDoc?.html}
                onClick={() => onPrintDocs(false)}
                className="h-9 px-3.5 rounded-full bg-panel border border-line hover:border-lime-brand text-xs font-semibold text-ink inline-flex items-center gap-1.5 disabled:opacity-45 transition whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                PDF (Ini)
              </button>

              <button
                type="button"
                disabled={!activeDoc?.html}
                onClick={onCopyCurrentText}
                className="h-9 px-3.5 rounded-full bg-panel border border-line hover:border-lime-brand text-xs font-semibold text-ink inline-flex items-center gap-1.5 disabled:opacity-45 transition whitespace-nowrap"
              >
                <Copy className="w-3.5 h-3.5" />
                Salin Teks
              </button>

              <button
                type="button"
                disabled={!activeId}
                onClick={() => onToggleOrientation(activeId)}
                className={`h-9 px-3.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap ${
                  activeIsLandscape
                    ? "bg-sky-brand/15 border-sky-brand text-sky-brand"
                    : "bg-panel border-line hover:border-sky-brand text-ink"
                }`}
              >
                <span>{activeIsLandscape ? "A4 Landscape" : "A4 Portrait"}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowStampTuner((prev) => !prev)}
                className={`h-9 px-3.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap ${
                  showStampTuner
                    ? "bg-lime-brand text-obsidian border-lime-brand"
                    : "bg-panel border-line hover:border-lime-brand text-ink"
                }`}
              >
                <Stamp className="w-3.5 h-3.5" />
                Geser Stempel / TTD
              </button>

              <div className="ml-auto flex items-center gap-2 text-xs text-muted">
                {activeDoc?.model && <span>{activeDoc.model}</span>}
                {activeDoc?.model && <span aria-hidden="true">·</span>}
                <span className={editSavedIndicator ? "text-lime-brand font-medium" : ""}>
                  {editSavedIndicator ? "Perubahan tersimpan" : "Klik isi dokumen untuk edit"}
                </span>
              </div>
            </div>

            {/* Drive Link Banner */}
            {(safeFileUrl || safeFolderUrl) && (
              <div className="no-print bg-sky-brand/10 border border-sky-brand/40 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-2 text-ink">
                  <HardDrive className="w-4 h-4 text-lime-brand shrink-0" />
                  <span className="font-semibold">Tersimpan di Google Drive:</span>
                  {safeFileUrl && (
                    <a
                      href={safeFileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-lime-brand font-bold underline underline-offset-2"
                    >
                      Buka File Dokumen
                    </a>
                  )}
                  {safeFileUrl && safeFolderUrl && <span className="text-muted">·</span>}
                  {safeFolderUrl && (
                    <a
                      href={safeFolderUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sky-brand font-bold underline underline-offset-2"
                    >
                      Buka Folder Drive
                    </a>
                  )}
                </div>

                {safeFileUrl && (
                  <button
                    type="button"
                    onClick={onCopyDriveLink}
                    className="h-8 px-3 rounded-full bg-lime-brand text-obsidian font-bold text-xs inline-flex items-center gap-1.5 hover:brightness-105 transition"
                  >
                    <LinkIcon className="w-3.5 h-3.5" />
                    Salin Link
                  </button>
                )}
              </div>
            )}

            {/* Stamp & TTD Quick Tuner */}
            {showStampTuner && (
              <div className="no-print bg-panel border border-lime-brand/60 rounded-2xl p-4 space-y-3.5 animate-rise">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-lime-brand">
                    Atur Posisi Stempel &amp; TTD Kepala Sekolah (Otomatis sinkron ke PDF &amp; Word)
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onChangeStampPos({ ...DEFAULT_STAMP_POS })}
                      className="h-8 px-3 rounded-lg bg-panel-alt border border-line hover:border-ink text-xs font-semibold text-ink transition"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowStampTuner(false)}
                      className="h-8 px-3.5 rounded-lg bg-lime-brand text-obsidian text-xs font-bold transition"
                    >
                      Selesai
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                  <label className="flex flex-col gap-1.5 text-xs text-muted">
                    <span className="flex justify-between">
                      <span>Stempel X</span>
                      <span className="font-mono tabular-nums text-ink">{stampPos.sx}px</span>
                    </span>
                    <input
                      type="range"
                      min={-60}
                      max={150}
                      value={stampPos.sx}
                      onChange={(e) =>
                        onChangeStampPos({ ...stampPos, sx: Number(e.target.value) })
                      }
                      className="accent-lime-brand cursor-pointer"
                    />
                  </label>

                  <label className="flex flex-col gap-1.5 text-xs text-muted">
                    <span className="flex justify-between">
                      <span>Stempel Y</span>
                      <span className="font-mono tabular-nums text-ink">{stampPos.sy}px</span>
                    </span>
                    <input
                      type="range"
                      min={-40}
                      max={40}
                      value={stampPos.sy}
                      onChange={(e) =>
                        onChangeStampPos({ ...stampPos, sy: Number(e.target.value) })
                      }
                      className="accent-lime-brand cursor-pointer"
                    />
                  </label>

                  <label className="flex flex-col gap-1.5 text-xs text-muted">
                    <span className="flex justify-between">
                      <span>Ukuran Stempel</span>
                      <span className="font-mono tabular-nums text-ink">{stampPos.ss}px</span>
                    </span>
                    <input
                      type="range"
                      min={50}
                      max={130}
                      value={stampPos.ss}
                      onChange={(e) =>
                        onChangeStampPos({ ...stampPos, ss: Number(e.target.value) })
                      }
                      className="accent-lime-brand cursor-pointer"
                    />
                  </label>

                  <label className="flex flex-col gap-1.5 text-xs text-muted">
                    <span className="flex justify-between">
                      <span>TTD Kepsek X</span>
                      <span className="font-mono tabular-nums text-ink">{stampPos.tx}px</span>
                    </span>
                    <input
                      type="range"
                      min={-80}
                      max={80}
                      value={stampPos.tx}
                      onChange={(e) =>
                        onChangeStampPos({ ...stampPos, tx: Number(e.target.value) })
                      }
                      className="accent-lime-brand cursor-pointer"
                    />
                  </label>

                  <label className="flex flex-col gap-1.5 text-xs text-muted">
                    <span className="flex justify-between">
                      <span>TTD Kepsek Y</span>
                      <span className="font-mono tabular-nums text-ink">{stampPos.ty}px</span>
                    </span>
                    <input
                      type="range"
                      min={-30}
                      max={30}
                      value={stampPos.ty}
                      onChange={(e) =>
                        onChangeStampPos({ ...stampPos, ty: Number(e.target.value) })
                      }
                      className="accent-lime-brand cursor-pointer"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* Printable Preview Canvas */}
            <div className="no-print bg-[#1a2230] border border-line rounded-2xl p-3 sm:p-7 overflow-auto">
              {activeDoc && (
                <DocumentPaper
                  docId={activeId}
                  docRecord={activeDoc}
                  identity={identity}
                  images={images}
                  stampPos={stampPos}
                  isLandscape={activeIsLandscape}
                  editable
                  onEditHtml={onEditHtml}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
