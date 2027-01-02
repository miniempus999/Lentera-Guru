import React, { useEffect, useRef, useState } from "react";
import {
  BookmarkPlus,
  Download,
  ExternalLink,
  FolderArchive,
  HardDrive,
  Loader2,
  MonitorPlay,
  Printer,
  Wand2,
} from "lucide-react";
import { IdentityImages, SchoolIdentity, SoalPackage, SoalQuestion, StampPosition } from "../types";
import { safeHttpsUrl, safeImageDataUrl, sanitizeDocHtml } from "../utils/sanitize";
import {
  buildKisiKisiHtml,
  buildKunciPenskoranHtml,
  buildNaskahSoalHtml,
  getExamMeta,
  getSoalDocTitle,
} from "../utils/soal";
import { exportSoalToFormat, exportSoalToJson } from "../utils/soalTransfer";
import { SoalQuestionEditor } from "./SoalQuestionEditor";

export type SoalDocTab = "naskah" | "kisi" | "kunci";
type ResultsViewTab = SoalDocTab | "kelola";

interface SoalResultsSectionProps {
  pkg: SoalPackage | null;
  identity: SchoolIdentity;
  images: IdentityImages;
  stampPos: StampPosition;
  driveSaving: boolean;
  driveLinks: { fileUrl: string; folderUrl: string } | null;
  onEditOverride: (tab: SoalDocTab, cleanHtml: string) => void;
  onUpdateQuestions: (nextQuestions: SoalQuestion[]) => void;
  onSaveArchive: () => void;
  onLaunchCbt: () => void;
  onExportWord: (tab: SoalDocTab) => void;
  onExportZip?: () => void;
  onPrint: (tab: SoalDocTab) => void;
  onSaveDrive: (tab: SoalDocTab) => void;
  onGoToGenerator: () => void;
}

export const SoalResultsSection: React.FC<SoalResultsSectionProps> = ({
  pkg,
  identity,
  images,
  stampPos,
  driveSaving,
  driveLinks,
  onEditOverride,
  onUpdateQuestions,
  onSaveArchive,
  onLaunchCbt,
  onExportWord,
  onExportZip,
  onPrint,
  onSaveDrive,
  onGoToGenerator,
}) => {
  const [tab, setTab] = useState<ResultsViewTab>("naskah");
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const lastHtmlRef = useRef<string>("");

  const activeDocTab: SoalDocTab = tab === "kelola" ? "naskah" : tab;

  const computedHtml = pkg && tab !== "kelola"
    ? tab === "kisi"
      ? pkg.htmlOverrides?.kisi || buildKisiKisiHtml(pkg)
      : tab === "kunci"
        ? pkg.htmlOverrides?.kunci || buildKunciPenskoranHtml(pkg)
        : pkg.htmlOverrides?.naskah || buildNaskahSoalHtml(pkg)
    : "";

  const safeHtml = sanitizeDocHtml(computedHtml);

  useEffect(() => {
    if (tab === "kelola" || !bodyRef.current) return;
    if (safeHtml !== lastHtmlRef.current) {
      bodyRef.current.innerHTML = safeHtml;
      lastHtmlRef.current = safeHtml;
    }
  }, [safeHtml, tab, pkg?.id]);

  if (!pkg) {
    return (
      <div className="max-w-[760px] bg-panel border border-line rounded-3xl p-8 sm:p-12 text-center space-y-4 animate-rise">
        <MonitorPlay className="w-10 h-10 text-sky-brand mx-auto" />
        <h2 className="font-lentera font-bold text-xl text-white">Belum Ada Paket Soal</h2>
        <p className="text-sm text-muted max-w-md mx-auto">
          Buat paket soal baru terlebih dahulu untuk melihat naskah soal, kisi-kisi, kunci jawaban,
          atau membuka simulasi CBT ala TKA.
        </p>
        <button
          type="button"
          onClick={onGoToGenerator}
          className="h-11 px-5 rounded-full bg-sky-brand text-[#061826] font-bold text-sm inline-flex items-center gap-2 hover:brightness-105 transition"
        >
          <Wand2 className="w-4 h-4" />
          <span>Buat Paket Soal</span>
        </button>
      </div>
    );
  }

  const examMeta = getExamMeta(pkg.params.examType);
  const kopSub = [identity.npsn && `NPSN: ${identity.npsn}`, identity.alamat]
    .filter(Boolean)
    .join(" · ");
  const kotaTanggal = [identity.kota, identity.tanggal].filter(Boolean).join(", ") || "Kota, tanggal";
  const safeLogoKiri = safeImageDataUrl(images.logo_kiri);
  const safeLogoKanan = safeImageDataUrl(images.logo_kanan);
  const safeStempel = safeImageDataUrl(images.stempel);
  const safeTtdKepsek = safeImageDataUrl(images.ttd_kepsek);
  const safeTtdGuru = safeImageDataUrl(images.ttd_guru);
  const safeFileUrl = safeHttpsUrl(driveLinks?.fileUrl);
  const safeFolderUrl = safeHttpsUrl(driveLinks?.folderUrl);

  return (
    <div className="space-y-5 animate-rise">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="text-sky-brand font-semibold">{examMeta.shortLabel}</span>
            <span aria-hidden="true">·</span>
            <span>Kelas {pkg.params.kelas} (Fase {pkg.params.fase})</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{pkg.questions.length} butir</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{pkg.params.durationMinutes} menit</span>
          </div>
          <h1 className="font-lentera font-extrabold text-xl sm:text-2xl text-white truncate">
            {pkg.params.mapel} — {pkg.params.materi}
          </h1>
        </div>

        <button
          type="button"
          onClick={onLaunchCbt}
          className="h-11 px-5 rounded-full bg-amber-brand text-obsidian font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-[0_4px_0_#b45309] hover:brightness-105 transition whitespace-nowrap shrink-0 self-start lg:self-auto"
        >
          <MonitorPlay className="w-4 h-4 shrink-0" />
          <span>Mulai Simulasi CBT</span>
        </button>
      </div>

      {/* Tabs + Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-panel border border-line rounded-2xl p-3">
        <div className="inline-flex flex-wrap p-1 rounded-xl bg-panel-alt border border-line gap-1">
          {(
            [
              { id: "naskah", label: "Naskah Soal" },
              { id: "kisi", label: "Kisi-kisi" },
              { id: "kunci", label: "Kunci & Skor" },
              { id: "kelola", label: `Edit & Hapus (${pkg.questions.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`h-9 px-3.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                tab === item.id ? "bg-sky-brand text-[#061826]" : "text-muted hover:text-ink"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSaveArchive}
            className="h-9 px-3.5 rounded-full bg-panel-alt border border-line hover:border-lime-brand text-xs font-semibold text-ink inline-flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>Simpan Arsip</span>
          </button>
          <button
            type="button"
            onClick={() => onPrint(activeDocTab)}
            className="h-9 px-3.5 rounded-full bg-panel-alt border border-line hover:border-lime-brand text-xs font-semibold text-ink inline-flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak PDF</span>
          </button>
          <button
            type="button"
            onClick={() => onExportWord(activeDocTab)}
            className="h-9 px-3.5 rounded-full bg-panel-alt border border-line hover:border-lime-brand text-xs font-semibold text-ink inline-flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh Word</span>
          </button>
          {onExportZip && (
            <button
              type="button"
              onClick={onExportZip}
              title="Unduh paket ZIP berisi folder Bank Soal / Kelas (Naskah, Kisi-kisi, Kunci)"
              className="h-9 px-3.5 rounded-full bg-panel-alt border border-amber-brand/45 hover:bg-amber-brand/15 text-xs font-semibold text-amber-brand inline-flex items-center gap-1.5 transition whitespace-nowrap"
            >
              <FolderArchive className="w-3.5 h-3.5" />
              <span>ZIP Folder</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => exportSoalToFormat(pkg, "xls")}
            title="Ekspor soal + kunci ke format Excel (.xls)"
            className="h-9 px-3.5 rounded-full bg-panel-alt border border-line hover:border-emerald-400 text-xs font-semibold text-emerald-300 inline-flex items-center gap-1.5 transition whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh XLS</span>
          </button>
          <button
            type="button"
            onClick={() => exportSoalToJson(pkg)}
            title="Ekspor paket lengkap (.json) untuk dibagikan atau diimport ulang"
            className="h-9 px-3.5 rounded-full bg-panel-alt border border-line hover:border-amber-brand text-xs font-semibold text-ink inline-flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-amber-brand" />
            <span>JSON</span>
          </button>
          <button
            type="button"
            disabled={driveSaving}
            onClick={() => onSaveDrive(activeDocTab)}
            className="h-9 px-3.5 rounded-full bg-lime-brand text-obsidian font-bold text-xs inline-flex items-center gap-1.5 hover:brightness-105 disabled:opacity-50 transition whitespace-nowrap"
          >
            {driveSaving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <HardDrive className="w-3.5 h-3.5" />
            )}
            <span>Simpan Drive</span>
          </button>
        </div>
      </div>

      {(safeFileUrl || safeFolderUrl) && (
        <div className="px-4 py-3 rounded-xl bg-sky-brand/10 border border-sky-brand/35 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-ink font-medium">
            Dokumen soal berhasil disimpan ke Google Drive pribadi Anda.
          </span>
          <div className="flex items-center gap-3">
            {safeFileUrl && (
              <a
                href={safeFileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-brand font-bold inline-flex items-center gap-1 hover:underline"
              >
                <span>Buka Dokumen</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
            {safeFolderUrl && (
              <a
                href={safeFolderUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-ink font-semibold inline-flex items-center gap-1 hover:underline"
              >
                <span>Buka Folder Drive</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Question Editor or Editable A4 Paper Preview */}
      {tab === "kelola" ? (
        <SoalQuestionEditor
          questions={pkg.questions}
          onUpdateQuestions={onUpdateQuestions}
        />
      ) : (
      <div className="overflow-x-auto pb-4">
        <div className="paper-sheet mx-auto p-6 sm:px-[52px] sm:py-[44px]">
          <div className="paper-kop">
            <div>{safeLogoKiri && <img src={safeLogoKiri} alt="Logo Pemda" />}</div>
            <div>
              <p className="l1">{identity.pemda || "PEMERINTAH KABUPATEN/KOTA"}</p>
              <p className="l1">{identity.dinas || "DINAS PENDIDIKAN"}</p>
              <p className="l2">{identity.sekolah || "NAMA SEKOLAH"}</p>
              {kopSub && <p className="l3">{kopSub}</p>}
            </div>
            <div>{safeLogoKanan && <img src={safeLogoKanan} alt="Logo Sekolah" />}</div>
          </div>

          <div className="paper-doc-title">
            <h2>{getSoalDocTitle(pkg, activeDocTab)}</h2>
            <p>
              {examMeta.label} · Kelas {pkg.params.kelas} (Fase {pkg.params.fase}) · Waktu{" "}
              {pkg.params.durationMinutes} menit
            </p>
          </div>

          <table className="info-table">
            <tbody>
              <tr>
                <td>Satuan Pendidikan</td>
                <td>: {identity.sekolah || "-"}</td>
              </tr>
              <tr>
                <td>Mata Pelajaran</td>
                <td>: {pkg.params.mapel}</td>
              </tr>
              <tr>
                <td>Materi / Topik</td>
                <td>: {pkg.params.materi}</td>
              </tr>
              <tr>
                <td>Semester / TA</td>
                <td>
                  : {identity.semester} / {identity.tahun}
                </td>
              </tr>
              {activeDocTab === "naskah" && (
                <tr>
                  <td>Nama / No. Absen</td>
                  <td>: ............................................................</td>
                </tr>
              )}
            </tbody>
          </table>

          <div
            ref={bodyRef}
            className="doc-body mt-3"
            contentEditable
            suppressContentEditableWarning
            spellCheck={false}
            onInput={() => {
              if (!bodyRef.current) return;
              const clean = sanitizeDocHtml(bodyRef.current.innerHTML);
              lastHtmlRef.current = clean;
              onEditOverride(activeDocTab, clean);
            }}
            onBlur={() => {
              if (!bodyRef.current) return;
              const clean = sanitizeDocHtml(bodyRef.current.innerHTML);
              if (bodyRef.current.innerHTML !== clean) {
                bodyRef.current.innerHTML = clean;
              }
              lastHtmlRef.current = clean;
              onEditOverride(activeDocTab, clean);
            }}
          />

          <div className="paper-sign">
            <div>
              <p>Mengetahui,</p>
              <p>
                Kepala Sekolah
                {identity.sekolah.trim() ? (
                  <>
                    <br />
                    {identity.sekolah.trim()}
                  </>
                ) : null}
              </p>
              <div className="sign-area">
                {safeStempel && (
                  <img
                    src={safeStempel}
                    alt="Stempel Sekolah"
                    className="stamp-img"
                    style={{
                      left: `calc(8% + ${stampPos.sx}px)`,
                      top: `${stampPos.sy}px`,
                      height: `${stampPos.ss}px`,
                    }}
                  />
                )}
                {safeTtdKepsek && (
                  <img
                    src={safeTtdKepsek}
                    alt="TTD Kepala Sekolah"
                    className="ttd-img"
                    style={{ transform: `translate(${stampPos.tx}px, ${stampPos.ty}px)` }}
                  />
                )}
              </div>
              <b>{identity.kepsek || "Nama Kepala Sekolah"}</b>
              <p>NIP. {identity.nip_kepsek || "-"}</p>
            </div>

            <div>
              <p>{kotaTanggal}</p>
              <p>Guru Penyusun</p>
              <div className="sign-area">
                {safeTtdGuru && <img src={safeTtdGuru} alt="TTD Guru" className="ttd-img" />}
              </div>
              <b>{identity.guru || "Nama Guru"}</b>
              <p>NIP. {identity.nip_guru || "-"}</p>
            </div>
          </div>
        </div>
      </div>
      )}
    </div>
  );
};
