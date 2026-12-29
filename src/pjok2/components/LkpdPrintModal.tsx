import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Download, Printer, X } from 'lucide-react';
import type { SportTeachingPack } from '../lib/sportComparisonData';

interface LkpdPrintModalProps {
  open: boolean;
  onClose: () => void;
  pack: SportTeachingPack;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildLkpdHtml(pack: SportTeachingPack): string {
  const rows = pack.comparisons
    .map(
      (c, i) => `
      <tr>
        <td style="font-weight:700;vertical-align:top;padding:8px;border:1px solid #cbd5e1;">${i + 1}. ${escapeHtml(c.technique)}</td>
        <td style="vertical-align:top;padding:8px;border:1px solid #cbd5e1;">
          <strong style="color:#047857;">✓ ${escapeHtml(c.correctTitle)}</strong>
          <ul style="margin:4px 0 0 16px;padding:0;">
            ${c.correctPoints.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}
          </ul>
        </td>
        <td style="vertical-align:top;padding:8px;border:1px solid #cbd5e1;">
          <strong style="color:#b91c1c;">✗ ${escapeHtml(c.wrongTitle)}</strong>
          <ul style="margin:4px 0 0 16px;padding:0;">
            ${c.wrongPoints.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}
          </ul>
        </td>
        <td style="vertical-align:top;padding:8px;border:1px solid #cbd5e1;">${escapeHtml(c.fixTip)}</td>
      </tr>`,
    )
    .join('');

  const refl = pack.reflections
    .map(
      (r, i) => `
      <div style="margin-bottom:14px;">
        <div style="font-weight:700;margin-bottom:6px;">${i + 1}. ${escapeHtml(r.question)}</div>
        <div style="border-bottom:1px dashed #94a3b8;height:20px;"></div>
        <div style="border-bottom:1px dashed #94a3b8;height:20px;"></div>
      </div>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8" />
<title>LKPD PJOK — ${escapeHtml(pack.title)}</title>
<style>
  body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 24px; line-height: 1.45; }
  .header { border-bottom: 3px solid #0f172a; padding-bottom: 10px; margin-bottom: 16px; display:flex; justify-content:space-between; align-items:flex-end; }
  .title { font-size: 20px; font-weight: 800; margin: 0; }
  .sub { font-size: 12px; color: #475569; margin-top: 2px; }
  .meta { display:grid; grid-template-columns: 1fr 1fr; gap: 8px 24px; font-size: 12px; margin-bottom: 16px; background:#f8fafc; border:1px solid #cbd5e1; padding:10px 14px; border-radius:6px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 18px; }
  th { background: #0f172a; color: #ffffff; padding: 8px; border: 1px solid #0f172a; text-align:left; }
  h3 { font-size: 14px; margin: 14px 0 8px; color: #0f172a; }
  .sig { display:flex; justify-content:space-between; margin-top: 28px; font-size: 12px; text-align:center; }
  .sig > div { width: 200px; }
  .sig-space { height: 52px; }
  @media print { body { margin: 12mm; } }
</style>
</head>
<body>
  <div class="header">
    <div>
      <div style="font-size:11px;font-weight:700;letter-spacing:1px;color:#0369a1;">KKG PJOK KEC. SUKOMORO · LEMBAR KERJA PESERTA DIDIK (LKPD)</div>
      <h1 class="title">Materi: ${escapeHtml(pack.title)}</h1>
      <div class="sub">${escapeHtml(pack.subtitle)}</div>
    </div>
    <div style="font-size:11px;font-weight:700;color:#475569;">Kurikulum Merdeka</div>
  </div>
  <div class="meta">
    <div><strong>Nama Siswa:</strong> ___________________________</div>
    <div><strong>Kelas / No. Absen:</strong> ___________________</div>
    <div><strong>Sekolah:</strong> ______________________________</div>
    <div><strong>Tanggal:</strong> _______________________________</div>
  </div>
  <h3>A. Ringkasan Teknik: Benar vs Kesalahan Umum</h3>
  <table>
    <thead>
      <tr>
        <th style="width:18%;">Teknik</th>
        <th style="width:28%;">Postur / Gerakan Benar</th>
        <th style="width:28%;">Kesalahan Umum</th>
        <th style="width:26%;">Tips Perbaikan</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
  <h3>B. Pertanyaan Refleksi Siswa</h3>
  ${refl}
  <div class="sig">
    <div>
      <div>Mengetahui, Guru PJOK</div>
      <div class="sig-space"></div>
      <div>( _____________________ )</div>
    </div>
    <div>
      <div>Paraf Orang Tua / Wali</div>
      <div class="sig-space"></div>
      <div>( _____________________ )</div>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Iframe-safe LKPD generator & printer rendered via portal above all stacking contexts.
 * Supports Escape key, backdrop click, and clear Tutup buttons in header & footer.
 */
export function LkpdPrintModal({ open, onClose, pack }: LkpdPrintModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const handleDownload = () => {
    const html = buildLkpdHtml(pack);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `LKPD_${pack.sport}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    const html = buildLkpdHtml(pack);
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      document.body.removeChild(iframe);
      return;
    }
    doc.open();
    doc.write(html);
    doc.close();
    iframe.onload = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        // Fallback: keep file download available
      }
      window.setTimeout(() => {
        if (iframe.parentNode) document.body.removeChild(iframe);
      }, 1500);
    };
  };

  const portalTarget = (document.fullscreenElement as HTMLElement | null) || document.body;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/85 p-3 sm:p-5 pointer-events-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`LKPD ${pack.title}`}
    >
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3">
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-extrabold text-white truncate">
              Cetak LKPD &amp; Ringkasan Materi — {pack.title}
            </h2>
            <p className="text-[11px] text-slate-400">
              Siap cetak A4 atau dibagikan ke siswa (KKG PJOK Kec. Sukomoro)
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleDownload}
              className="flex items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-100 hover:bg-slate-700 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-sky-400" />
              <span className="hidden sm:inline">Unduh HTML</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Cetak / PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1 rounded-xl bg-rose-600 px-2.5 py-1.5 text-xs font-extrabold text-white hover:bg-rose-500 cursor-pointer"
              aria-label="Tutup LKPD"
            >
              <X className="h-4 w-4" />
              <span>Tutup</span>
            </button>
          </div>
        </div>

        {/* Clean White A4 Preview */}
        <div className="min-h-0 flex-1 overflow-y-auto bg-slate-800 p-4 sm:p-6">
          <div className="mx-auto max-w-[780px] rounded-xl bg-white p-5 sm:p-7 text-slate-900 shadow-xl space-y-4">
            <div className="border-b-2 border-slate-900 pb-3 flex flex-wrap justify-between items-end gap-2">
              <div>
                <div className="text-[10px] font-extrabold tracking-widest text-sky-700 uppercase">
                  KKG PJOK Kec. Sukomoro · Lembar Kerja Peserta Didik (LKPD)
                </div>
                <h3 className="text-xl font-black text-slate-900">Materi: {pack.title}</h3>
                <p className="text-xs text-slate-600">{pack.subtitle}</p>
              </div>
              <span className="rounded bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600">
                Kurikulum Merdeka
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
              <div><strong>Nama Siswa:</strong> ________________________</div>
              <div><strong>Kelas / Absen:</strong> ___________________</div>
              <div><strong>Sekolah:</strong> ___________________________</div>
              <div><strong>Tanggal:</strong> __________________________</div>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-extrabold text-slate-900">
                A. Ringkasan Teknik: Benar vs Kesalahan Umum
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-900 text-white text-left">
                      <th className="border border-slate-900 p-2">Teknik</th>
                      <th className="border border-slate-900 p-2">Benar (✓)</th>
                      <th className="border border-slate-900 p-2">Salah (✗)</th>
                      <th className="border border-slate-900 p-2">Tips Perbaikan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pack.comparisons.map((c, i) => (
                      <tr key={c.id} className="align-top">
                        <td className="border border-slate-300 p-2 font-bold">
                          {i + 1}. {c.technique}
                        </td>
                        <td className="border border-slate-300 p-2">
                          <div className="font-bold text-emerald-700 mb-1">✓ {c.correctTitle}</div>
                          <ul className="list-disc pl-4 space-y-0.5">
                            {c.correctPoints.map((p, k) => (
                              <li key={k}>{p}</li>
                            ))}
                          </ul>
                        </td>
                        <td className="border border-slate-300 p-2">
                          <div className="font-bold text-rose-700 mb-1">✗ {c.wrongTitle}</div>
                          <ul className="list-disc pl-4 space-y-0.5">
                            {c.wrongPoints.map((p, k) => (
                              <li key={k}>{p}</li>
                            ))}
                          </ul>
                        </td>
                        <td className="border border-slate-300 p-2">{c.fixTip}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-sm font-extrabold text-slate-900">
                B. Pertanyaan Refleksi Siswa
              </h4>
              {pack.reflections.map((r, i) => (
                <div key={i} className="space-y-1.5 text-xs">
                  <div className="font-bold">
                    {i + 1}. {r.question}
                  </div>
                  <div className="border-b border-dashed border-slate-400 h-4" />
                  <div className="border-b border-dashed border-slate-400 h-4" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sticky Footer Close Bar */}
        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-800 bg-slate-950 px-4 py-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-800 px-4 py-1.5 text-xs font-bold text-slate-100 hover:bg-slate-700 cursor-pointer"
          >
            Tutup (Esc)
          </button>
        </div>
      </div>
    </div>,
    portalTarget,
  );
}
