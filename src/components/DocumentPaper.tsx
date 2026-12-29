import React, { useEffect, useRef } from "react";
import { Loader2 } from "lucide-react";
import { DOC_DEFINITIONS } from "../constants";
import { GeneratedDoc, IdentityImages, SchoolIdentity, StampPosition } from "../types";
import { buildInfoRows } from "../utils/export";
import { safeImageDataUrl, sanitizeDocHtml } from "../utils/sanitize";
import { wrapArabicHtml } from "../utils/arabic";

interface DocumentPaperProps {
  docId: string;
  docRecord: GeneratedDoc;
  identity: SchoolIdentity;
  images: IdentityImages;
  stampPos: StampPosition;
  isLandscape?: boolean;
  editable?: boolean;
  onEditHtml?: (docId: string, sanitizedHtml: string) => void;
}

export const DocumentPaper: React.FC<DocumentPaperProps> = ({
  docId,
  docRecord,
  identity,
  images,
  stampPos,
  isLandscape,
  editable = true,
  onEditHtml,
}) => {
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const lastHtmlRef = useRef<string>("");
  const def = DOC_DEFINITIONS.find((d) => d.id === docId);

  const safeHtml = docRecord.html ? wrapArabicHtml(sanitizeDocHtml(docRecord.html)) : "";

  useEffect(() => {
    if (!bodyRef.current) return;
    if (safeHtml !== lastHtmlRef.current) {
      bodyRef.current.innerHTML = safeHtml;
      lastHtmlRef.current = safeHtml;
    }
  }, [safeHtml, docId]);

  if (!def) return null;

  const p = docRecord.params;
  const infoRows = buildInfoRows(p, identity);
  const kopSub = [identity.npsn && `NPSN: ${identity.npsn}`, identity.alamat]
    .filter(Boolean)
    .join(" · ");
  const kotaTanggal = [identity.kota, identity.tanggal].filter(Boolean).join(", ") || "Kota, tanggal";

  const handleBlurOrInput = () => {
    if (!bodyRef.current || !onEditHtml) return;
    const raw = bodyRef.current.innerHTML;
    const clean = sanitizeDocHtml(raw);
    lastHtmlRef.current = clean;
    onEditHtml(docId, clean);
  };

  const isWide = isLandscape !== undefined ? isLandscape : docId === "promes";

  const safeLogoKiri = safeImageDataUrl(images.logo_kiri);
  const safeLogoKanan = safeImageDataUrl(images.logo_kanan);
  const safeStempel = safeImageDataUrl(images.stempel);
  const safeTtdKepsek = safeImageDataUrl(images.ttd_kepsek);
  const safeTtdGuru = safeImageDataUrl(images.ttd_guru);

  return (
    <div
      className={`paper-sheet mx-auto ${
        isWide ? "wide-sheet p-6 sm:p-9" : "p-6 sm:px-[52px] sm:py-[44px]"
      }`}
    >
      {/* KOP Surat */}
      <div className="paper-kop">
        <div>
          {safeLogoKiri && <img src={safeLogoKiri} alt="Logo Pemda" />}
        </div>
        <div>
          <p className="l1">{identity.pemda || "PEMERINTAH KABUPATEN/KOTA"}</p>
          <p className="l1">{identity.dinas || "DINAS PENDIDIKAN"}</p>
          <p className="l2">{identity.sekolah || "NAMA SEKOLAH"}</p>
          {kopSub && <p className="l3">{kopSub}</p>}
        </div>
        <div>
          {safeLogoKanan && <img src={safeLogoKanan} alt="Logo Sekolah" />}
        </div>
      </div>

      {/* Document Title */}
      <div className="paper-doc-title">
        <h2>{def.name}</h2>
        <p>
          {p.mapel} · Kelas {p.kelas} (Fase {p.fase})
        </p>
      </div>

      {/* Info Table */}
      <table className="info-table">
        <tbody>
          {infoRows.map(([label, val]) => (
            <tr key={label}>
              <td>{label}</td>
              <td>: {val}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Body */}
      {docRecord.html ? (
        <div
          ref={bodyRef}
          className="doc-body mt-3"
          contentEditable={editable}
          suppressContentEditableWarning
          spellCheck={false}
          onInput={handleBlurOrInput}
          onBlur={() => {
            if (!bodyRef.current || !onEditHtml) return;
            const clean = wrapArabicHtml(sanitizeDocHtml(bodyRef.current.innerHTML));
            if (bodyRef.current.innerHTML !== clean) {
              bodyRef.current.innerHTML = clean;
            }
            lastHtmlRef.current = clean;
            onEditHtml(docId, clean);
          }}
        />
      ) : (
        <div className="py-24 text-center text-[#64748b] italic text-base">
          {docRecord.status === "run" ? (
            <span className="inline-flex items-center gap-2 not-italic font-sans text-sm text-[#334155]">
              <Loader2 className="w-4 h-4 animate-spin text-[#ea580c]" />
              AI sedang menyusun dokumen ini, mohon tunggu sebentar...
            </span>
          ) : docRecord.status === "err" ? (
            <span className="not-italic font-sans text-sm text-[#dc2626] max-w-md inline-block">
              {docRecord.error || "Gagal membuat dokumen."}
            </span>
          ) : (
            "Menunggu giliran..."
          )}
        </div>
      )}

      {/* Signature Block */}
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
                style={{
                  transform: `translate(${stampPos.tx}px, ${stampPos.ty}px)`,
                }}
              />
            )}
          </div>
          <b>{identity.kepsek || "Nama Kepala Sekolah"}</b>
          <p>NIP. {identity.nip_kepsek || "-"}</p>
        </div>

        <div>
          <p>{kotaTanggal}</p>
          <p>Guru Mata Pelajaran</p>
          <div className="sign-area">
            {safeTtdGuru && (
              <img src={safeTtdGuru} alt="TTD Guru" className="ttd-img" />
            )}
          </div>
          <b>{identity.guru || "Nama Guru"}</b>
          <p>NIP. {identity.nip_guru || "-"}</p>
        </div>
      </div>
    </div>
  );
};
