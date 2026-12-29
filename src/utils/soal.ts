import { SOAL_DIFFICULTY_LABELS, SOAL_EXAM_TYPES } from "../constants";
import {
  SchoolIdentity,
  SoalPackage,
  SoalParams,
  SoalQuestion,
  SoalQuestionType,
} from "../types";
import { escapeHtml, safeHttpsUrl, safeImageDataUrl, sanitizeDocHtml } from "./sanitize";
import { getArabicInstruction, wrapArabicHtml } from "./arabic";
import { getMediaSafeHref } from "./soalMedia";

const OPTION_LETTERS = ["A", "B", "C", "D", "E"];

export function getExamMeta(examType: SoalParams["examType"]) {
  return SOAL_EXAM_TYPES.find((e) => e.id === examType) || SOAL_EXAM_TYPES[0];
}

export function getQuestionTypeLabel(type: SoalQuestionType): string {
  switch (type) {
    case "pg":
      return "Pilihan Ganda";
    case "pg_kompleks":
      return "PG Kompleks";
    case "benar_salah":
      return "Benar / Salah";
    case "isian":
      return "Isian Singkat";
    case "uraian":
      return "Uraian";
  }
}

export function getTotalSoalCount(p: SoalParams): number {
  return p.countPg + p.countPgKompleks + p.countBenarSalah + p.countIsian + p.countUraian;
}

export function buildSoalPrompts(
  p: SoalParams,
  identity: SchoolIdentity
): { system: string; prompt: string } {
  const examMeta = getExamMeta(p.examType);
  const total = getTotalSoalCount(p);

  const system = [
    "Anda adalah pakar asesmen Sekolah Dasar (SD) Kurikulum Merdeka Indonesia.",
    "Keluarkan HANYA JSON murni yang valid (tanpa teks pembuka, tanpa penjelasan di luar JSON, tanpa blok ```json).",
    "Gunakan Bahasa Indonesia baku yang sesuai dengan usia siswa SD berdasarkan kelas dan fase.",
    'Struktur JSON WAJIB: { "questions": [ { "no": 1, "type": "pg"|"pg_kompleks"|"benar_salah"|"isian"|"uraian", "level": "C1"|"C2"|"C3"|"C4"|"C5"|"C6", "indicator": "...", "stimulus": "...", "question": "...", "options": ["...","...","...","..."], "answer": 0, "explanation": "...", "points": 1 } ] }',
    "ATURAN FIELD ANSWER (SANGAT PENTING):",
    '- Untuk "pg" (Pilihan Ganda Biasa): options wajib 4 item (tanpa awalan A./B./C./D.), answer WAJIB berupa SATU angka indeks tunggal 0..3 (contoh: 1). DILARANG keras menggunakan array atau lebih dari 1 jawaban benar pada soal "pg".',
    p.countPgKompleks > 0
      ? `- Untuk "pg_kompleks" (HANYA tepat ${p.countPgKompleks} soal ini saja): options wajib 4 item (tanpa awalan huruf), answer berupa array angka berisi 2 indeks jawaban benar misalnya [0, 2].`
      : '- JANGAN membuat soal "pg_kompleks". Semua soal pilihan ganda WAJIB bertipe "pg" dengan TEPAT 1 jawaban benar.',
    '- Untuk "benar_salah": stimulus atau pernyataan jelas, options kosong [], answer wajib string "Benar" atau "Salah".',
    '- Untuk "isian": options kosong [], answer adalah kunci singkat string.',
    '- Untuk "uraian": options kosong [], answer adalah pokok-pokok jawaban/rubrik ringkas string.',
    'Khusus tipe TKA atau soal penalaran, sertakan "stimulus" singkat (teks bacaan/cerita kontekstual 2-4 kalimat atau data sederhana) agar mirip format CBT TKA/ANBK.',
    'Untuk kelas 1-2 (Fase A), gunakan kalimat sederhana, konkret, dan ramah anak. Untuk kelas 3-4 (Fase B) dan 5-6 (Fase C), tingkatkan konteks dan penalaran sesuai fase.',
    getArabicInstruction(p.mapel, p.materi),
  ]
    .filter(Boolean)
    .join("\n");

  const breakdown = [
    p.countPg > 0 ? `${p.countPg} soal "pg" (Pilihan Ganda tunggal, bobot 1-2)` : "",
    p.countPgKompleks > 0
      ? `${p.countPgKompleks} soal "pg_kompleks" (Pilih lebih dari satu jawaban benar, bobot 2-3)`
      : "",
    p.countBenarSalah > 0
      ? `${p.countBenarSalah} soal "benar_salah" (Pernyataan Benar/Salah, bobot 1-2)`
      : "",
    p.countIsian > 0 ? `${p.countIsian} soal "isian" (Isian singkat, bobot 2-3)` : "",
    p.countUraian > 0 ? `${p.countUraian} soal "uraian" (Uraian dengan rubrik ringkas, bobot 4-5)` : "",
  ]
    .filter(Boolean)
    .join(", ");

  const prompt = [
    `Buat paket ${examMeta.label} (${examMeta.description}) sejumlah TEPAT ${total} butir soal berurutan (no 1 sampai ${total}).`,
    `Jenjang: SD Kelas ${p.kelas} (Fase ${p.fase})`,
    `Mata Pelajaran: ${p.mapel}`,
    `Materi / Topik: ${p.materi}`,
    `Tingkat Kesulitan: ${SOAL_DIFFICULTY_LABELS[p.difficulty]}`,
    `Rincian Bentuk Soal: ${breakdown}.`,
    `Sekolah: ${identity.sekolah || "-"} · Semester ${identity.semester} · TA ${identity.tahun}`,
    p.catatan ? `Catatan khusus guru: ${p.catatan}` : "",
    "Pastikan kunci jawaban akurat 100%, tidak ambigu, tidak mengandung gambar eksternal, dan indikator kisi-kisi ringkas & terukur.",
  ]
    .filter(Boolean)
    .join("\n");

  return { system, prompt };
}

function normalizeLevel(raw: unknown): SoalQuestion["level"] {
  const s = String(raw || "C2").trim().toUpperCase();
  if (s === "C1" || s === "C2" || s === "C3" || s === "C4" || s === "C5" || s === "C6") {
    return s;
  }
  return "C2";
}

function normalizeType(raw: unknown): SoalQuestionType {
  const s = String(raw || "pg").trim().toLowerCase();
  if (s === "pg_kompleks" || s === "benar_salah" || s === "isian" || s === "uraian") {
    return s;
  }
  return "pg";
}

export function stripOptionPrefix(text: string): string {
  return text.replace(/^[A-Ea-e][.)]\s*/, "").trim();
}

function parseSingleAnswerIndex(rawAnswer: unknown, optionCount: number): number {
  const clamp = (n: number) => (Number.isInteger(n) && n >= 0 && n < optionCount ? n : 0);
  if (typeof rawAnswer === "number") return clamp(rawAnswer);
  if (Array.isArray(rawAnswer) && rawAnswer.length > 0) {
    return parseSingleAnswerIndex(rawAnswer[0], optionCount);
  }
  const s = String(rawAnswer ?? "").trim().toUpperCase();
  if (/^[0-4]$/.test(s)) return clamp(Number(s));
  const letterMatch = s.match(/^([A-E])(?:[.)\s]|$)/);
  if (letterMatch) {
    return clamp(OPTION_LETTERS.indexOf(letterMatch[1]));
  }
  const firstNum = s.match(/\d/);
  if (firstNum) return clamp(Number(firstNum[0]));
  return 0;
}

export function parseSoalJsonResponse(rawText: string, params?: SoalParams): SoalQuestion[] {
  let cleaned = String(rawText || "").trim();
  // Remove markdown code fences if present
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();

  // Extract outer JSON object or array safely
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error(
      "Format hasil AI belum dapat dibaca sebagai daftar soal. Silakan klik Buat Soal ulang."
    );
  }

  const list = Array.isArray(parsed)
    ? parsed
    : Array.isArray((parsed as { questions?: unknown[] })?.questions)
      ? (parsed as { questions: unknown[] }).questions
      : [];

  if (list.length === 0) {
    throw new Error("AI tidak mengembalikan butir soal. Silakan coba lagi.");
  }

  const maxPgKompleks = params ? Math.max(0, params.countPgKompleks) : Infinity;
  let pgKompleksSeen = 0;

  const result: SoalQuestion[] = [];
  list.forEach((item, idx) => {
    if (!item || typeof item !== "object") return;
    const obj = item as Record<string, unknown>;
    let type = normalizeType(obj.type);
    const questionText = String(obj.question || "").trim();
    if (!questionText) return;

    // Coerce unexpected pg_kompleks back to single-answer pg when not requested or over cap
    if (type === "pg_kompleks") {
      if (pgKompleksSeen >= maxPgKompleks) {
        type = "pg";
      } else {
        pgKompleksSeen++;
      }
    }

    const stimulus = String(obj.stimulus || "").trim();
    const rawOpts = Array.isArray(obj.options)
      ? obj.options.map((o) => stripOptionPrefix(String(o || ""))).filter(Boolean)
      : [];

    let answer: number | number[] | string = "";
    if (type === "pg") {
      const options = rawOpts.length >= 2 ? rawOpts.slice(0, 5) : ["Pilihan A", "Pilihan B", "Pilihan C", "Pilihan D"];
      answer = parseSingleAnswerIndex(obj.answer, options.length);
      result.push({
        no: idx + 1,
        type,
        level: normalizeLevel(obj.level),
        indicator: String(obj.indicator || `Siswa mampu menjawab soal nomor ${idx + 1}.`).trim(),
        stimulus: stimulus || undefined,
        question: questionText,
        options,
        answer,
        explanation: String(obj.explanation || "-").trim(),
        points: Math.max(1, Math.min(20, Math.round(Number(obj.points) || 1))),
      });
      return;
    }

    if (type === "pg_kompleks") {
      const options = rawOpts.length >= 2 ? rawOpts.slice(0, 5) : ["Pernyataan 1", "Pernyataan 2", "Pernyataan 3", "Pernyataan 4"];
      const arr = Array.isArray(obj.answer)
        ? Array.from(
            new Set(
              obj.answer
                .map((n) => parseSingleAnswerIndex(n, options.length))
                .filter((n) => Number.isInteger(n) && n >= 0 && n < options.length)
            )
          ).sort((a, b) => a - b)
        : [parseSingleAnswerIndex(obj.answer, options.length)];
      answer = arr.length > 0 ? arr : [0];
      result.push({
        no: idx + 1,
        type,
        level: normalizeLevel(obj.level),
        indicator: String(obj.indicator || `Siswa mampu memilih beberapa jawaban yang tepat.`).trim(),
        stimulus: stimulus || undefined,
        question: questionText,
        options,
        answer,
        explanation: String(obj.explanation || "-").trim(),
        points: Math.max(1, Math.min(20, Math.round(Number(obj.points) || 2))),
      });
      return;
    }

    if (type === "benar_salah") {
      const ansStr = String(obj.answer || "").trim().toLowerCase();
      answer = ansStr.startsWith("s") || ansStr === "false" ? "Salah" : "Benar";
      result.push({
        no: idx + 1,
        type,
        level: normalizeLevel(obj.level),
        indicator: String(obj.indicator || "Siswa mampu menilai kebenaran pernyataan.").trim(),
        stimulus: stimulus || undefined,
        question: questionText,
        answer,
        explanation: String(obj.explanation || "-").trim(),
        points: Math.max(1, Math.min(20, Math.round(Number(obj.points) || 1))),
      });
      return;
    }

    // isian or uraian
    answer = String(obj.answer || "-").trim();
    result.push({
      no: idx + 1,
      type,
      level: normalizeLevel(obj.level),
      indicator: String(obj.indicator || `Siswa mampu menyelesaikan soal ${getQuestionTypeLabel(type).toLowerCase()}.`).trim(),
      stimulus: stimulus || undefined,
      question: questionText,
      answer,
      explanation: String(obj.explanation || answer || "-").trim(),
      points: Math.max(
        1,
        Math.min(20, Math.round(Number(obj.points) || (type === "uraian" ? 5 : 2)))
      ),
    });
  });

  if (result.length === 0) {
    throw new Error("Tidak ada butir soal valid yang berhasil dibaca.");
  }
  return result.map((q, i) => ({ ...q, no: i + 1 }));
}

export function formatAnswerSummary(q: SoalQuestion): string {
  if (q.type === "pg" && typeof q.answer === "number") {
    const letter = OPTION_LETTERS[q.answer] || "A";
    const text = q.options?.[q.answer] || "";
    return text ? `${letter}. ${text}` : letter;
  }
  if (q.type === "pg_kompleks" && Array.isArray(q.answer)) {
    return q.answer.map((idx) => OPTION_LETTERS[idx] || String(idx + 1)).join(", ");
  }
  return String(q.answer || "-");
}

export function buildNaskahSoalHtml(pkg: SoalPackage): string {
  const groups: Array<{ type: SoalQuestionType; title: string; instruction: string }> = [
    {
      type: "pg",
      title: "Pilihan Ganda",
      instruction: "Berilah tanda silang (X) pada huruf A, B, C, atau D di depan jawaban yang paling benar!",
    },
    {
      type: "pg_kompleks",
      title: "Pilihan Ganda Kompleks",
      instruction: "Pilihlah lebih dari satu jawaban yang benar dengan memberi tanda centang (✓)!",
    },
    {
      type: "benar_salah",
      title: "Benar atau Salah",
      instruction: "Tentukan pernyataan berikut Benar atau Salah!",
    },
    {
      type: "isian",
      title: "Isian Singkat",
      instruction: "Isilah titik-titik berikut dengan jawaban yang tepat dan singkat!",
    },
    {
      type: "uraian",
      title: "Uraian",
      instruction: "Jawablah pertanyaan berikut dengan jelas dan lengkap!",
    },
  ];

  const sectionLetters = ["A", "B", "C", "D", "E"];
  let sectionIdx = 0;
  const parts: string[] = [
    `<p><b>Petunjuk Umum:</b> Berdoalah sebelum mengerjakan. Bacalah setiap soal dengan teliti. Waktu pengerjaan: <b>${pkg.params.durationMinutes} menit</b>.</p>`,
  ];

  for (const g of groups) {
    const items = pkg.questions.filter((q) => q.type === g.type);
    if (items.length === 0) continue;
    const roman = sectionLetters[sectionIdx++] || String(sectionIdx);
    parts.push(`<h3>${roman}. ${escapeHtml(g.title)}</h3>`);
    parts.push(`<p><i>${escapeHtml(g.instruction)}</i></p>`);

    for (const q of items) {
      const stim = q.stimulus
        ? `<p><i>Bacaan:</i> ${escapeHtml(q.stimulus)}</p>`
        : "";
      const mediaHtml = (q.media || [])
        .map((m) => {
          if (m.kind === "image") {
            const safeSrc = safeImageDataUrl(m.url) || safeHttpsUrl(m.url);
            if (!safeSrc) return "";
            return `<p><img src="${escapeHtml(safeSrc)}" alt="${escapeHtml(m.label || "Gambar soal")}"></p>`;
          }
          const safeHref = getMediaSafeHref(m);
          if (!safeHref) return "";
          const prefix = m.kind === "video" ? "Video" : "Tautan";
          return `<p><b>${prefix}:</b> <a href="${escapeHtml(safeHref)}">${escapeHtml(m.label || safeHref)}</a></p>`;
        })
        .join("");
      if (q.type === "pg" && q.options) {
        const opts = q.options
          .map((opt, idx) => `<li><b>${OPTION_LETTERS[idx] || idx + 1}.</b> ${escapeHtml(opt)}</li>`)
          .join("");
        parts.push(`${stim}<p><b>${q.no}.</b> ${escapeHtml(q.question)}</p>${mediaHtml}<ul>${opts}</ul>`);
      } else if (q.type === "pg_kompleks" && q.options) {
        const opts = q.options
          .map(
            (opt, idx) =>
              `<li>☐ <b>${OPTION_LETTERS[idx] || idx + 1}.</b> ${escapeHtml(opt)}</li>`
          )
          .join("");
        parts.push(`${stim}<p><b>${q.no}.</b> ${escapeHtml(q.question)}</p>${mediaHtml}<ul>${opts}</ul>`);
      } else if (q.type === "benar_salah") {
        parts.push(
          `${stim}<p><b>${q.no}.</b> ${escapeHtml(q.question)}</p>${mediaHtml}<p>☐ Benar &nbsp;&nbsp;&nbsp; ☐ Salah</p>`
        );
      } else if (q.type === "isian") {
        parts.push(
          `${stim}<p><b>${q.no}.</b> ${escapeHtml(q.question)}</p>${mediaHtml}<p>Jawaban: __________________________________________</p>`
        );
      } else {
        parts.push(
          `${stim}<p><b>${q.no}.</b> ${escapeHtml(q.question)}</p>${mediaHtml}<p>Jawab:<br>____________________________________________________________________<br>____________________________________________________________________</p>`
        );
      }
    }
  }

  return wrapArabicHtml(sanitizeDocHtml(parts.join("\n")));
}

export function buildKisiKisiHtml(pkg: SoalPackage): string {
  const rows = pkg.questions
    .map(
      (q) => `<tr>
<td>${q.no}</td>
<td>${escapeHtml(pkg.params.materi)}</td>
<td>${escapeHtml(q.indicator)}</td>
<td>${escapeHtml(q.level)}</td>
<td>${escapeHtml(getQuestionTypeLabel(q.type))}</td>
<td>${q.no}</td>
<td>${q.points}</td>
</tr>`
    )
    .join("");

  const totalPoints = pkg.questions.reduce((acc, q) => acc + q.points, 0);

  return wrapArabicHtml(sanitizeDocHtml(`<h3>Kisi-Kisi Penulisan Soal</h3>
<p>Mata Pelajaran: <b>${escapeHtml(pkg.params.mapel)}</b> · Kelas ${pkg.params.kelas} (Fase ${pkg.params.fase}) · Bentuk Asesmen: <b>${escapeHtml(getExamMeta(pkg.params.examType).label)}</b>.</p>
<table>
<thead><tr><th>No</th><th>Materi Pokok</th><th>Indikator Soal</th><th>Level</th><th>Bentuk Soal</th><th>No. Soal</th><th>Bobot</th></tr></thead>
<tbody>${rows}</tbody>
</table>
<p><b>Jumlah Soal:</b> ${pkg.questions.length} butir · <b>Total Skor Maksimal:</b> ${totalPoints}</p>`));
}

export function buildKunciPenskoranHtml(pkg: SoalPackage): string {
  const rows = pkg.questions
    .map(
      (q) => `<tr>
<td>${q.no}</td>
<td>${escapeHtml(getQuestionTypeLabel(q.type))}</td>
<td><b>${escapeHtml(formatAnswerSummary(q))}</b></td>
<td>${escapeHtml(q.explanation)}</td>
<td>${q.points}</td>
</tr>`
    )
    .join("");

  const totalPoints = pkg.questions.reduce((acc, q) => acc + q.points, 0);

  return wrapArabicHtml(sanitizeDocHtml(`<h3>Kunci Jawaban &amp; Pembahasan</h3>
<table>
<thead><tr><th>No</th><th>Bentuk</th><th>Kunci Jawaban</th><th>Pembahasan Singkat</th><th>Skor</th></tr></thead>
<tbody>${rows}</tbody>
</table>
<h3>Pedoman Penskoran</h3>
<p><b>Rumus Nilai Akhir:</b></p>
<p><b>Nilai = (Jumlah Skor Perolehan ÷ ${totalPoints}) × 100</b></p>
<ul>
<li>Setiap soal <b>Pilihan Ganda</b> dan <b>Benar/Salah</b> dinilai penuh sesuai bobot bila jawaban tepat.</li>
<li>Soal <b>PG Kompleks</b> dinilai penuh apabila seluruh pilihan tepat dipilih tanpa memilih opsi salah.</li>
<li>Soal <b>Isian Singkat</b> dan <b>Uraian</b> dinilai berdasarkan kesesuaian pokok jawaban dengan kunci/rubrik.</li>
</ul>`));
}

export function getSoalDocTitle(pkg: SoalPackage, tab: "naskah" | "kisi" | "kunci"): string {
  const examLabel = getExamMeta(pkg.params.examType).shortLabel;
  const tabLabel =
    tab === "kisi"
      ? "Kisi-Kisi Soal"
      : tab === "kunci"
        ? "Kunci Jawaban & Penskoran"
        : `Naskah Soal ${examLabel}`;
  return `${tabLabel} - ${pkg.params.mapel} Kelas ${pkg.params.kelas}`;
}
