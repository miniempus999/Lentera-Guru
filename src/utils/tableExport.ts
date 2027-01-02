import * as XLSX from "xlsx";
import { sanitizeFileName } from "./sanitize";

export type TableExportFormat = "xls" | "pdf" | "word";

export interface TableExportOptions {
  /** Base filename without extension */
  fileName: string;
  /** Main document title shown at the top */
  title: string;
  /** Optional subtitle / metadata line (e.g. kelas, mapel, tanggal cetak) */
  subtitle?: string;
  /** Optional summary KPI chips shown cleanly above the table in PDF/Word */
  summaryItems?: Array<{ label: string; value: string }>;
  /** Worksheet name (max 31 chars) for XLS */
  sheetName?: string;
  /** Table column headers */
  headers: string[];
  /** Table rows (values converted safely to strings/numbers) */
  rows: Array<Array<string | number | null | undefined>>;
  /** Optional suggested Excel character widths per column */
  colWidths?: number[];
  /** Optional column alignment for PDF/Word ('left' | 'center' | 'right') */
  colAlign?: Array<"left" | "center" | "right">;
  /** Page orientation for PDF/Word (default auto: landscape when >= 7 columns) */
  orientation?: "portrait" | "landscape";
  /** Optional footnote below the table */
  footerNote?: string;
}

function escapeHtml(raw: unknown): string {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Neutralize Excel formula injection (=, +, -, @, tab, CR) on text cells. */
function safeExcelCell(value: unknown): string | number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const text = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text)) {
    return `'${text}`;
  }
  return text;
}

function triggerBlobDownload(blob: Blob, fullFileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fullFileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}

/**
 * Generates a neat native binary Excel (.xls / BIFF8) workbook
 * compatible with all Microsoft Excel versions (2007–365), LibreOffice, and Google Sheets.
 */
export function exportTableToXls(opts: TableExportOptions): void {
  const colCount = opts.headers.length;
  const titleRow = [opts.title, ...Array(Math.max(0, colCount - 1)).fill("")];
  const printedAt = opts.subtitle
    ? opts.subtitle
    : `Dicetak dari Lentera Guru · ${new Date().toLocaleString("id-ID")}`;
  const subRow = [printedAt, ...Array(Math.max(0, colCount - 1)).fill("")];

  const aoa: Array<Array<string | number>> = [
    titleRow,
    subRow,
    [],
    opts.headers.map((h) => safeExcelCell(h)),
    ...opts.rows.map((r) =>
      opts.headers.map((_h, idx) => safeExcelCell(r[idx] ?? ""))
    ),
  ];

  const ws = XLSX.utils.aoa_to_sheet(aoa);

  // Merge title and subtitle neatly across the full table width
  if (colCount > 1) {
    ws["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: colCount - 1 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: colCount - 1 } },
    ];
  }

  // Compute readable column widths automatically when not explicitly supplied
  ws["!cols"] = opts.headers.map((h, colIdx) => {
    if (opts.colWidths && opts.colWidths[colIdx]) {
      return { wch: opts.colWidths[colIdx] };
    }
    let maxLen = h.length;
    for (let r = 0; r < Math.min(opts.rows.length, 150); r += 1) {
      const val = String(opts.rows[r]?.[colIdx] ?? "");
      if (val.length > maxLen) maxLen = val.length;
    }
    return { wch: Math.min(48, Math.max(8, maxLen + 3)) };
  });

  // Freeze header row and enable AutoFilter for easy sorting by teachers
  const lastRowIdx = 3 + opts.rows.length;
  ws["!autofilter"] = {
    ref: XLSX.utils.encode_range({
      s: { r: 3, c: 0 },
      e: { r: Math.max(3, lastRowIdx), c: Math.max(0, colCount - 1) },
    }),
  };

  const wb = XLSX.utils.book_new();
  const sheetName = (opts.sheetName || "Data")
    .replace(/[\\/?*[\]:]/g, " ")
    .trim()
    .slice(0, 31) || "Data";
  XLSX.utils.book_append_sheet(wb, ws, sheetName);

  const safeBase = sanitizeFileName(opts.fileName) || "Lentera_Guru_Export";
  XLSX.writeFile(wb, `${safeBase}.xls`, { bookType: "biff8" });
}

function buildPrintableTableHtml(opts: TableExportOptions, forWord: boolean): string {
  const orientation = opts.orientation || (opts.headers.length >= 7 ? "landscape" : "portrait");
  const isLandscape = orientation === "landscape";
  const fontSizePt = opts.headers.length >= 11 ? 8 : opts.headers.length >= 8 ? 8.5 : 9.5;
  const pageSizeCss = isLandscape ? "A4 landscape" : "A4 portrait";
  const printedLabel = `Dicetak melalui Lentera Guru · ${new Date().toLocaleString("id-ID")}`;

  const summaryHtml =
    opts.summaryItems && opts.summaryItems.length > 0
      ? `<table class="summary-bar"><tr>${opts.summaryItems
          .map(
            (s) =>
              `<td><div class="sum-label">${escapeHtml(s.label)}</div><div class="sum-value">${escapeHtml(
                s.value
              )}</div></td>`
          )
          .join("")}</tr></table>`
      : "";

  const headerCells = opts.headers
    .map((h, i) => {
      const align = opts.colAlign?.[i] || "left";
      return `<th style="text-align:${align};">${escapeHtml(h)}</th>`;
    })
    .join("");

  const bodyRows = opts.rows
    .map((row, rowIdx) => {
      const bg = rowIdx % 2 === 1 ? ' class="zebra"' : "";
      const tds = opts.headers
        .map((_h, colIdx) => {
          const align = opts.colAlign?.[colIdx] || "left";
          const safeText = escapeHtml(row[colIdx] ?? "").replace(/\r?\n/g, "<br/>");
          return `<td style="text-align:${align};">${safeText}</td>`;
        })
        .join("");
      return `<tr${bg}>${tds}</tr>`;
    })
    .join("");

  const wordNamespace = forWord
    ? ' xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"'
    : "";

  const wordXml = forWord
    ? `<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom><w:DoNotOptimizeForBrowser/></w:WordDocument></xml><![endif]-->`
    : "";

  return `<!doctype html>
<html lang="id"${wordNamespace}>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(opts.title)}</title>
  ${wordXml}
  <style>
    @page {
      size: ${pageSizeCss};
      margin: ${isLandscape ? "10mm 10mm 12mm 10mm" : "14mm 12mm 14mm 12mm"};
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: ${forWord ? "0" : "6mm"};
      font-family: "Segoe UI", Arial, Helvetica, sans-serif;
      color: #0f172a;
      background: #ffffff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .doc-header {
      border-bottom: 2.5pt solid #0f172a;
      padding-bottom: 8pt;
      margin-bottom: 10pt;
    }
    .brand-tag {
      font-size: 7.5pt;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: #0369a1;
      margin-bottom: 2pt;
    }
    h1 {
      margin: 0;
      font-size: 14pt;
      font-weight: 800;
      color: #0f172a;
      line-height: 1.25;
    }
    .subtitle {
      margin-top: 3pt;
      font-size: 9pt;
      color: #475569;
    }
    table.summary-bar {
      width: 100%;
      border-collapse: separate;
      border-spacing: 6pt 0;
      margin: 0 -6pt 10pt -6pt;
    }
    table.summary-bar td {
      border: 1pt solid #cbd5e1;
      background: #f8fafc;
      padding: 6pt 8pt;
      border-radius: 4pt;
      vertical-align: top;
    }
    .sum-label {
      font-size: 7.5pt;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #64748b;
      font-weight: 600;
    }
    .sum-value {
      font-size: 12pt;
      font-weight: 800;
      color: #0f172a;
      margin-top: 1pt;
    }
    table.data-table {
      width: 100%;
      border-collapse: collapse;
      table-layout: auto;
      font-size: ${fontSizePt}pt;
      line-height: 1.35;
    }
    table.data-table thead {
      display: table-header-group;
    }
    table.data-table th {
      background: #0f172a;
      color: #ffffff;
      font-weight: 700;
      padding: 5pt 5pt;
      border: 0.75pt solid #0f172a;
      vertical-align: middle;
      word-wrap: break-word;
    }
    table.data-table td {
      padding: 4.5pt 5pt;
      border: 0.6pt solid #cbd5e1;
      vertical-align: top;
      word-wrap: break-word;
      overflow-wrap: anywhere;
    }
    table.data-table tr {
      page-break-inside: avoid;
      break-inside: avoid;
    }
    table.data-table tr.zebra td {
      background: #f8fafc;
    }
    .doc-footer {
      margin-top: 10pt;
      padding-top: 6pt;
      border-top: 0.75pt solid #cbd5e1;
      font-size: 7.5pt;
      color: #64748b;
      display: flex;
      justify-content: space-between;
      gap: 10pt;
    }
    @media print {
      body { padding: 0; }
    }
  </style>
</head>
<body>
  <div class="doc-header">
    <div class="brand-tag">Lentera Guru · Dokumen Resmi</div>
    <h1>${escapeHtml(opts.title)}</h1>
    ${opts.subtitle ? `<div class="subtitle">${escapeHtml(opts.subtitle)}</div>` : ""}
  </div>
  ${summaryHtml}
  <table class="data-table">
    <thead>
      <tr>${headerCells}</tr>
    </thead>
    <tbody>
      ${bodyRows}
    </tbody>
  </table>
  <div class="doc-footer">
    <span>${escapeHtml(opts.footerNote || printedLabel)}</span>
    <span>Total baris: ${opts.rows.length}</span>
  </div>
</body>
</html>`;
}

/**
 * Generates a neatly styled Microsoft Word (.doc) file with proper A4/Landscape page setup,
 * repeating table header, zebra rows, and crisp typography.
 */
export function exportTableToWord(opts: TableExportOptions): void {
  const html = buildPrintableTableHtml(opts, true);
  const safeBase = sanitizeFileName(opts.fileName) || "Lentera_Guru_Export";
  const blob = new Blob(["\ufeff", html], {
    type: "application/msword;charset=utf-8",
  });
  triggerBlobDownload(blob, `${safeBase}.doc`);
}

/**
 * Opens the browser's Print-to-PDF dialog using an isolated hidden iframe
 * (safe inside iFrame previews where window.open may be blocked).
 */
export function exportTableToPdf(opts: TableExportOptions): void {
  const html = buildPrintableTableHtml(opts, false);
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.style.opacity = "0";
  iframe.style.pointerEvents = "none";
  document.body.appendChild(iframe);

  const cleanup = () => {
    window.setTimeout(() => {
      try {
        iframe.remove();
      } catch {
        // ignore
      }
    }, 1500);
  };

  iframe.onload = () => {
    try {
      const win = iframe.contentWindow;
      if (!win) {
        cleanup();
        return;
      }
      win.focus();
      win.print();
    } catch {
      // ignore print block
    } finally {
      cleanup();
    }
  };

  // Write via srcdoc so same-origin styles & @page rules apply cleanly
  iframe.srcdoc = html;
}

export function exportTable(format: TableExportFormat, opts: TableExportOptions): void {
  if (format === "xls") exportTableToXls(opts);
  else if (format === "word") exportTableToWord(opts);
  else exportTableToPdf(opts);
}
