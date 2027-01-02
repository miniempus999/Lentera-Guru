import { DOC_DEFINITIONS, LENGTH_LABELS } from "../constants";
import {
  GeneratedDoc,
  GeneratorParams,
  IdentityImages,
  JadwalRow,
  SchoolIdentity,
  StampPosition,
} from "../types";
import { escapeHtml, sanitizeDocHtml, sanitizeFileName, safeImageDataUrl } from "./sanitize";
import { getArabicInstruction, wrapArabicHtml } from "./arabic";

export function buildSystemPrompt(p: GeneratorParams, identity: SchoolIdentity): string {
  const arabicGuide = getArabicInstruction(p.mapel, p.materi || p.elemen);
  return [
    "Anda adalah guru ahli dan pengembang Kurikulum Merdeka terbaru di Indonesia (mengacu Permendikdasmen No. 13 Tahun 2025 tentang Pembelajaran Mendalam / Deep Learning). Tulis dokumen perangkat pembelajaran dalam Bahasa Indonesia baku (EYD V) yang akurat dan siap cetak.",
    "ACUAN MUTAKHIR: Gunakan istilah resmi '8 Dimensi Profil Lulusan' (Keimanan dan Ketakwaan kepada Tuhan YME, Kewargaan, Penalaran Kritis, Kreativitas, Kolaborasi, Kemandirian, Kesehatan, Komunikasi) — jangan lagi mencampur istilah lama 'Profil Pelajar Pancasila' atau 'P5'. Pada pembelajaran inti, tekankan prinsip Berkesadaran (Mindful), Bermakna (Meaningful), dan Menggembirakan (Joyful) dengan pengalaman belajar Memahami, Mengaplikasi, dan Merefleksi.",
    "FORMAT: keluarkan HANYA potongan HTML (tanpa <html>, <head>, <body>, tanpa ```, tanpa CSS, tanpa atribut style). Tag yang boleh: h3, h4, p, b, i, u, ol, ul, li, table, thead, tbody, tr, th, td, br. Gunakan tabel untuk data terstruktur.",
    "JANGAN menulis KOP sekolah, judul utama dokumen, kolom tanda tangan, atau kalimat pembuka/penutup kepada pengguna — itu sudah disediakan aplikasi.",
    `Konteks: ${p.jenjang} kelas ${p.kelas} (Fase ${p.fase}), mata pelajaran ${p.mapel}, elemen/bab: ${p.elemen || "-"}, topik/materi: ${p.materi || "-"}${p.subTema?.trim() ? `, sub tema: ${p.subTema.trim()}` : ""}, alokasi waktu ${p.waktu} per pertemuan, ${p.pertemuan} pertemuan, model/pendekatan ${p.model}, tahun ajaran ${identity.tahun || "-"}, semester ${identity.semester || "-"}, sekolah ${identity.sekolah || "-"}.`,
    arabicGuide,
    p.catatan ? `Catatan guru: ${p.catatan}` : "",
    `Panjang isi: ${LENGTH_LABELS[p.length]}.`,
  ]
    .filter(Boolean)
    .join("\n");
}

export function buildJadwalHtml(
  rows: JadwalRow[],
  p: GeneratorParams,
  identity: SchoolIdentity
): string {
  const trs = rows
    .map(
      (r, idx) =>
        `<tr><td>${idx + 1}</td><td><b>${escapeHtml(r.hari)}</b></td><td>${escapeHtml(
          r.jam
        )}</td><td>${escapeHtml(r.kelas)}</td><td>${escapeHtml(r.mapel || p.mapel)}</td></tr>`
    )
    .join("");

  return `<h3>A. Distribusi Jadwal Mengajar Mingguan</h3>
<p>Berikut adalah jadwal pelaksanaan pembelajaran untuk tahun ajaran ${escapeHtml(
    identity.tahun || "-"
  )} Semester ${escapeHtml(identity.semester || "-")}.</p>
<table>
<thead><tr><th>No</th><th>Hari</th><th>Pukul / Jam Ke</th><th>Kelas</th><th>Mata Pelajaran / Keterangan</th></tr></thead>
<tbody>${trs}</tbody>
</table>
<h3>B. Catatan Pelaksanaan</h3>
<ul>
<li>Jadwal dapat menyesuaikan kegiatan insidental sekolah, upacara bendera, maupun asesmen sumatif.</li>
<li>Setiap pertemuan mengacu pada Alokasi Waktu <b>${escapeHtml(
    p.waktu
  )}</b> dengan pendekatan <b>${escapeHtml(p.model)}</b>.</li>
</ul>`;
}

export function buildInfoRows(p: GeneratorParams, identity: SchoolIdentity): Array<[string, string]> {
  const raw: Array<[string, string]> = [
    ["Satuan Pendidikan", identity.sekolah],
    ["Mata Pelajaran", p.mapel],
    ["Kelas / Fase", `${p.kelas} / ${p.fase}`],
    ["Semester", identity.semester],
    ["Tahun Ajaran", identity.tahun],
    ["Elemen / Bab", p.elemen],
    ["Topik / Materi", p.materi],
    ["Sub Tema", p.subTema || ""],
    ["Alokasi Waktu", `${p.waktu} × ${p.pertemuan} pertemuan`],
    ["Penyusun", identity.guru],
  ];
  return raw.filter(([, val]) => Boolean(val && val.trim()));
}

function buildInfoTableWordHtml(p: GeneratorParams, identity: SchoolIdentity): string {
  const rows = buildInfoRows(p, identity);
  return `<table class="info-table">${rows
    .map(([label, val]) => `<tr><td>${escapeHtml(label)}</td><td>: ${escapeHtml(val)}</td></tr>`)
    .join("")}</table>`;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function mergeStampAndSign(
  images: IdentityImages,
  pos: StampPosition
): Promise<string> {
  if (!images.stempel && !images.ttd_kepsek) return "";

  const canvasW = 360;
  const canvasH = 130;
  const canvas = document.createElement("canvas");
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  if (images.stempel) {
    const stampImg = await loadImage(images.stempel);
    if (stampImg && stampImg.height > 0) {
      const h = Math.max(40, Math.min(126, pos.ss));
      const w = (stampImg.width / stampImg.height) * h;
      const drawX = Math.max(-w * 0.25, Math.min(canvasW - w * 0.75, 42 + pos.sx));
      const drawY = Math.max(-h * 0.2, Math.min(canvasH - h * 0.8, 22 + pos.sy));
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.drawImage(stampImg, drawX, drawY, w, h);
      ctx.restore();
    }
  }

  if (images.ttd_kepsek) {
    const ttdImg = await loadImage(images.ttd_kepsek);
    if (ttdImg && ttdImg.height > 0) {
      const h = 76;
      const w = (ttdImg.width / ttdImg.height) * h;
      const drawX = (canvasW - w) / 2 + pos.tx;
      const drawY = Math.max(0, Math.min(canvasH - h * 0.75, 26 + pos.ty));
      ctx.drawImage(ttdImg, drawX, drawY, w, h);
    }
  }

  return canvas.toDataURL("image/png");
}

export type PaperSize = "a4" | "f4";
export type PaperOrientation = "portrait" | "landscape";

export interface WordPageOptions {
  paperSize?: PaperSize;
  orientation?: PaperOrientation;
  signatureMode?: "kepsek_only" | "kepsek_guru";
  leaderLabel?: string;
}

const WORD_CSS = `
  @page SectionPortrait { size: 21.0cm 29.7cm; margin: 1.5cm 1.5cm 1.5cm 1.5cm; mso-page-orientation: portrait; }
  @page SectionLandscape { size: 29.7cm 21.0cm; margin: 1.0cm 1.0cm 1.0cm 1.0cm; mso-page-orientation: landscape; }
  @page SectionF4Portrait { size: 21.5cm 33.0cm; margin: 1.5cm 1.5cm 1.5cm 1.5cm; mso-page-orientation: portrait; }
  @page SectionF4Landscape { size: 33.0cm 21.5cm; margin: 1.0cm 1.0cm 1.0cm 1.0cm; mso-page-orientation: landscape; }
  div.SectionPortrait { page: SectionPortrait; }
  div.SectionLandscape { page: SectionLandscape; }
  div.SectionF4Portrait { page: SectionF4Portrait; }
  div.SectionF4Landscape { page: SectionF4Landscape; }
  body { font-family: 'Times New Roman', serif; font-size: 12pt; color: #111; }
  table { border-collapse: collapse; width: 100%; margin: 8px 0 12px; }
  th, td { border: 1px solid #000; padding: 4px 6px; vertical-align: top; word-wrap: break-word; }
  th { background: #eee; font-weight: bold; }
  thead { display: table-header-group; }
  tr { page-break-inside: avoid; }
  .SectionLandscape table, .SectionF4Landscape table { font-size: 8.5pt; width: 100%; }
  .SectionLandscape th, .SectionLandscape td, .SectionF4Landscape th, .SectionF4Landscape td { padding: 3px 5px; }
  .info-table td { border: none !important; padding: 1px 4px; }
  .info-table td:first-child { width: 170px; }
  .l1 { font-size: 13pt; font-weight: bold; margin: 0; text-transform: uppercase; }
  .l2 { font-size: 16pt; font-weight: bold; margin: 2px 0; text-transform: uppercase; }
  .l3 { font-size: 9pt; margin: 0; }
  .doc-title { text-align: center; margin: 8px 0 14px; }
  h2 { font-size: 14pt; margin: 0; text-transform: uppercase; }
  h3 { font-size: 12pt; margin: 14px 0 6px; text-transform: uppercase; }
  h4 { font-size: 11.5pt; margin: 10px 0 4px; }
  .arabic-text { font-family: 'Amiri', 'Noto Naskh Arabic', 'Traditional Arabic', 'Times New Roman', serif; font-size: 15.5pt; line-height: 2.05; direction: rtl; unicode-bidi: embed; }
`;

function buildSingleWordSection(
  docId: string,
  docRecord: GeneratedDoc,
  identity: SchoolIdentity,
  images: IdentityImages,
  mergedKepsekImg: string,
  isLandscape: boolean
): string {
  const def = DOC_DEFINITIONS.find((d) => d.id === docId);
  if (!def) return "";
  const p = docRecord.params;
  const sectionClass = isLandscape ? "SectionLandscape" : "SectionPortrait";
  const jabatanKepsek = identity.sekolah.trim()
    ? `Kepala Sekolah<br>${escapeHtml(identity.sekolah.trim())}`
    : "Kepala Sekolah";
  const kopSub = [identity.npsn && `NPSN: ${identity.npsn}`, identity.alamat]
    .filter(Boolean)
    .join(" · ");

  const safeLogoKiri = safeImageDataUrl(images.logo_kiri);
  const safeLogoKanan = safeImageDataUrl(images.logo_kanan);
  const safeMergedKepsek = safeImageDataUrl(mergedKepsekImg);
  const safeTtdGuru = safeImageDataUrl(images.ttd_guru);

  const kop = `<table style="border:none;border-bottom:4px double #000;width:100%">
<tr>
  <td style="border:none;width:${isLandscape ? "66px" : "80px"};text-align:center">${
    safeLogoKiri
      ? `<img src="${escapeHtml(safeLogoKiri)}" width="${isLandscape ? "54" : "65"}">`
      : ""
  }</td>
  <td style="border:none;text-align:center">
    <p class="l1">${escapeHtml(identity.pemda || "PEMERINTAH KABUPATEN/KOTA")}</p>
    <p class="l1">${escapeHtml(identity.dinas || "DINAS PENDIDIKAN")}</p>
    <p class="l2">${escapeHtml(identity.sekolah || "NAMA SEKOLAH")}</p>
    <p class="l3">${escapeHtml(kopSub)}</p>
  </td>
  <td style="border:none;width:${isLandscape ? "66px" : "80px"};text-align:center">${
    safeLogoKanan
      ? `<img src="${escapeHtml(safeLogoKanan)}" width="${isLandscape ? "54" : "65"}">`
      : ""
  }</td>
</tr>
</table>`;

  const kotaTanggal = [identity.kota, identity.tanggal].filter(Boolean).join(", ") || "Kota, tanggal";

  const sign = `<br><table style="border:none;width:100%">
<tr>
  <td style="border:none;text-align:center;width:50%">
    Mengetahui,<br>${jabatanKepsek}<br>
    ${safeMergedKepsek ? `<img src="${escapeHtml(safeMergedKepsek)}" height="82">` : "<br><br><br>"}<br>
    <b><u>${escapeHtml(identity.kepsek || "Nama Kepala Sekolah")}</u></b><br>
    NIP. ${escapeHtml(identity.nip_kepsek || "-")}
  </td>
  <td style="border:none;text-align:center;width:50%">
    ${escapeHtml(kotaTanggal)}<br>Guru Mata Pelajaran<br>
    ${safeTtdGuru ? `<img src="${escapeHtml(safeTtdGuru)}" height="78">` : "<br><br><br>"}<br>
    <b><u>${escapeHtml(identity.guru || "Nama Guru")}</u></b><br>
    NIP. ${escapeHtml(identity.nip_guru || "-")}
  </td>
</tr>
</table>`;

  const safeBody = wrapArabicHtml(sanitizeDocHtml(docRecord.html));

  return `<div class="${sectionClass}">
${kop}
<div class="doc-title">
  <h2>${escapeHtml(def.name.toUpperCase())}</h2>
  <p>${escapeHtml(p.mapel)} · Kelas ${escapeHtml(p.kelas)} (Fase ${escapeHtml(p.fase)})</p>
</div>
${buildInfoTableWordHtml(p, identity)}
${safeBody}
${sign}
</div>`;
}

export async function buildExportDocumentHtml(
  docIds: string[],
  docs: Record<string, GeneratedDoc>,
  identity: SchoolIdentity,
  images: IdentityImages,
  stampPos: StampPosition,
  landscapeMap?: Record<string, boolean>
): Promise<string> {
  const mergedKepsekImg = await mergeStampAndSign(images, stampPos);
  const sectionBreak = `<br clear="all" style="page-break-before:always;mso-break-type:section-break">`;
  const bodyContent = docIds
    .map((id) => {
      const isLandscape =
        landscapeMap && id in landscapeMap ? landscapeMap[id] : id === "promes";
      return buildSingleWordSection(id, docs[id], identity, images, mergedKepsekImg, isLandscape);
    })
    .filter(Boolean)
    .join(sectionBreak);

  return `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><style>${WORD_CSS}</style></head><body>${bodyContent}</body></html>`;
}

export async function buildCustomWordDocumentHtml(
  title: string,
  subtitle: string,
  infoRows: Array<[string, string]>,
  bodyHtml: string,
  identity: SchoolIdentity,
  images: IdentityImages,
  stampPos: StampPosition,
  options?: WordPageOptions
): Promise<string> {
  const paperSize: PaperSize = options?.paperSize === "f4" ? "f4" : "a4";
  const orientation: PaperOrientation =
    options?.orientation === "landscape" ? "landscape" : "portrait";
  const isLandscape = orientation === "landscape";
  const sectionClass =
    paperSize === "f4"
      ? isLandscape
        ? "SectionF4Landscape"
        : "SectionF4Portrait"
      : isLandscape
        ? "SectionLandscape"
        : "SectionPortrait";
  const leaderLabel = options?.leaderLabel || "Kepala Sekolah";
  const signatureMode = options?.signatureMode || "kepsek_guru";

  const mergedKepsekImg = await mergeStampAndSign(images, stampPos);
  const jabatanKepsek = identity.sekolah.trim()
    ? `${escapeHtml(leaderLabel)}<br>${escapeHtml(identity.sekolah.trim())}`
    : escapeHtml(leaderLabel);
  const kopSub = [identity.npsn && `NPSN: ${identity.npsn}`, identity.alamat]
    .filter(Boolean)
    .join(" · ");

  const safeLogoKiri = safeImageDataUrl(images.logo_kiri);
  const safeLogoKanan = safeImageDataUrl(images.logo_kanan);
  const safeMergedKepsek = safeImageDataUrl(mergedKepsekImg);
  const safeTtdGuru = safeImageDataUrl(images.ttd_guru);

  const logoTdWidth = isLandscape ? "66px" : "80px";
  const logoWidth = isLandscape ? "54" : "65";

  const kop = `<table style="border:none;border-bottom:4px double #000;width:100%">
<tr>
  <td style="border:none;width:${logoTdWidth};text-align:center">${
    safeLogoKiri ? `<img src="${escapeHtml(safeLogoKiri)}" width="${logoWidth}">` : ""
  }</td>
  <td style="border:none;text-align:center">
    <p class="l1">${escapeHtml(identity.pemda || "PEMERINTAH KABUPATEN/KOTA")}</p>
    <p class="l1">${escapeHtml(identity.dinas || "DINAS PENDIDIKAN")}</p>
    <p class="l2">${escapeHtml(identity.sekolah || "NAMA SEKOLAH")}</p>
    <p class="l3">${escapeHtml(kopSub)}</p>
  </td>
  <td style="border:none;width:${logoTdWidth};text-align:center">${
    safeLogoKanan ? `<img src="${escapeHtml(safeLogoKanan)}" width="${logoWidth}">` : ""
  }</td>
</tr>
</table>`;

  const cleanRows = infoRows.filter(([, val]) => Boolean(val && val.trim()));
  const infoTable = cleanRows.length
    ? `<table class="info-table">${cleanRows
        .map(([label, val]) => `<tr><td>${escapeHtml(label)}</td><td>: ${escapeHtml(val)}</td></tr>`)
        .join("")}</table>`
    : "";

  const kotaTanggal = [identity.kota, identity.tanggal].filter(Boolean).join(", ") || "Kota, tanggal";
  const sign =
    signatureMode === "kepsek_only"
      ? `<br><table style="border:none;width:100%">
<tr>
  <td style="border:none;width:54%"></td>
  <td style="border:none;text-align:center;width:46%">
    ${escapeHtml(kotaTanggal)}<br>${jabatanKepsek}<br>
    ${safeMergedKepsek ? `<img src="${escapeHtml(safeMergedKepsek)}" height="82">` : "<br><br><br>"}<br>
    <b><u>${escapeHtml(identity.kepsek || identity.guru || "Nama Kepala Sekolah")}</u></b><br>
    NIP. ${escapeHtml(identity.nip_kepsek || identity.nip_guru || "-")}
  </td>
</tr>
</table>`
      : `<br><table style="border:none;width:100%">
<tr>
  <td style="border:none;text-align:center;width:50%">
    Mengetahui,<br>${jabatanKepsek}<br>
    ${safeMergedKepsek ? `<img src="${escapeHtml(safeMergedKepsek)}" height="82">` : "<br><br><br>"}<br>
    <b><u>${escapeHtml(identity.kepsek || "Nama Kepala Sekolah")}</u></b><br>
    NIP. ${escapeHtml(identity.nip_kepsek || "-")}
  </td>
  <td style="border:none;text-align:center;width:50%">
    ${escapeHtml(kotaTanggal)}<br>Guru Mata Pelajaran<br>
    ${safeTtdGuru ? `<img src="${escapeHtml(safeTtdGuru)}" height="78">` : "<br><br><br>"}<br>
    <b><u>${escapeHtml(identity.guru || "Nama Guru")}</u></b><br>
    NIP. ${escapeHtml(identity.nip_guru || "-")}
  </td>
</tr>
</table>`;

  const safeBody = wrapArabicHtml(sanitizeDocHtml(bodyHtml));

  const section = `<div class="${sectionClass}">
${kop}
<div class="doc-title">
  <h2>${escapeHtml(title.toUpperCase())}</h2>
  ${subtitle ? `<p>${escapeHtml(subtitle)}</p>` : ""}
</div>
${infoTable}
${safeBody}
${sign}
</div>`;

  return `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><style>${WORD_CSS}</style></head><body>${section}</body></html>`;
}

export function downloadWordFile(html: string, baseTitle: string): void {
  const fileName = `${sanitizeFileName(baseTitle)}.doc`;
  const blob = new Blob(["\ufeff", html], { type: "application/msword" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function compressImageFile(file: File, maxDimension = 280): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("Gagal memproses gambar."));
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/png");
      URL.revokeObjectURL(objectUrl);
      resolve(dataUrl);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("File gambar tidak dapat dibaca."));
    };
    img.src = objectUrl;
  });
}
