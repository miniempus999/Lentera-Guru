import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  KeyRound,
  Lock,
  Server,
  ShieldCheck,
  X,
} from "lucide-react";
import { UserRole } from "../types";
import { copyTextSafe } from "../utils/sanitize";

interface ApiKeyTutorialModalProps {
  open: boolean;
  onClose: () => void;
  role: UserRole;
  schoolId?: string;
  schoolName?: string;
  onNotify: (text: string, type?: "success" | "error" | "info") => void;
}

const SINGLE_GEMINI_EXAMPLE = '{"sdn-01":"GANTI_DENGAN_GEMINI_API_KEY_SEKOLAH"}';
const MULTI_GEMINI_EXAMPLE =
  '{"sdn-01":"GANTI_KEY_SDN_01","sdn-02":"GANTI_KEY_SDN_02"}';
const GROQ_EXAMPLE = '{"sdn-01":"GANTI_DENGAN_GROQ_API_KEY_SEKOLAH"}';

export const ApiKeyTutorialModal: React.FC<ApiKeyTutorialModalProps> = ({
  open,
  onClose,
  role,
  schoolId = "",
  schoolName = "",
  onNotify,
}) => {
  const isSuper = role === "superadmin";
  const [activeTab, setActiveTab] = useState<"superadmin" | "admin">(
    isSuper ? "superadmin" : "admin"
  );
  const [copiedKey, setCopiedKey] = useState<string>("");

  useEffect(() => {
    if (open) {
      setActiveTab(isSuper ? "superadmin" : "admin");
    }
  }, [open, isSuper]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const cleanSchoolId = schoolId.trim().toLowerCase();
  const personalisedGeminiExample = cleanSchoolId
    ? `{"${cleanSchoolId}":"GANTI_DENGAN_GEMINI_API_KEY_SEKOLAH"}`
    : SINGLE_GEMINI_EXAMPLE;

  const handleCopy = async (id: string, text: string, label: string) => {
    const ok = await copyTextSafe(text);
    if (ok) {
      setCopiedKey(id);
      onNotify(`${label} berhasil disalin.`, "success");
      setTimeout(() => {
        setCopiedKey((prev) => (prev === id ? "" : prev));
      }, 1800);
    } else {
      onNotify("Gagal menyalin teks. Silakan salin manual.", "error");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="apikey-tutorial-title"
      className="no-print fixed inset-0 z-[180] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] flex flex-col bg-panel border border-line rounded-3xl shadow-[0_24px_72px_rgba(0,0,0,0.65)] overflow-hidden animate-rise"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-7 py-4 sm:py-5 border-b border-line bg-panel-alt/60 flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 grid place-items-center shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="apikey-tutorial-title"
                className="font-display font-bold text-base sm:text-lg text-white leading-snug"
              >
                Panduan Pasang API Key per Sekolah
              </h2>
              <p className="text-xs text-muted mt-0.5 leading-relaxed">
                Tutorial resmi untuk <strong className="text-ink">SuperAdmin</strong> dan{" "}
                <strong className="text-ink">Admin Sekolah</strong> — seluruh API key wajib
                disimpan di server, bukan di browser.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan"
            className="w-9 h-9 rounded-xl bg-panel border border-line hover:border-danger/60 text-muted hover:text-ink grid place-items-center transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Role Tabs */}
        <div className="px-5 sm:px-7 pt-4 flex items-center gap-2 border-b border-line-soft shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("superadmin")}
            className={`px-4 py-2.5 text-xs sm:text-sm font-bold rounded-t-xl border-b-2 inline-flex items-center gap-2 transition ${
              activeTab === "superadmin"
                ? "border-amber-brand text-amber-300 bg-amber-500/10"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Panduan SuperAdmin</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("admin")}
            className={`px-4 py-2.5 text-xs sm:text-sm font-bold rounded-t-xl border-b-2 inline-flex items-center gap-2 transition ${
              activeTab === "admin"
                ? "border-lime-brand text-lime-brand bg-lime-brand/10"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Panduan Admin Sekolah</span>
          </button>
        </div>

        {/* Body */}
        <div className="px-5 sm:px-7 py-5 overflow-y-auto space-y-5 text-xs sm:text-sm text-ink/90 leading-relaxed">
          {/* Safety Banner */}
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-400/35 flex items-start gap-2.5 text-amber-100">
            <Lock className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed">
              <strong className="text-amber-200">Aturan Keamanan:</strong> Aplikasi ini sengaja
              tidak menyediakan kotak tempel API key di browser agar kunci tidak bocor ke pengguna.
              Semua API key sekolah hanya dipasang oleh SuperAdmin/pengelola hosting pada{" "}
              <strong className="text-white">Secrets / Environment Variables</strong> server.
            </div>
          </div>

          {activeTab === "admin" ? (
            <div className="space-y-4">
              {cleanSchoolId && (
                <div className="p-4 rounded-2xl bg-panel-alt border border-lime-brand/35 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] uppercase tracking-wider font-bold text-lime-brand">
                      ID Sekolah Anda Saat Ini
                    </div>
                    <div className="font-mono text-sm sm:text-base font-bold text-white mt-0.5">
                      {cleanSchoolId}
                      {schoolName ? (
                        <span className="font-sans font-normal text-xs text-muted ml-2">
                          ({schoolName})
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopy("my_school_id", cleanSchoolId, "ID Sekolah")}
                    className="h-9 px-3.5 rounded-xl bg-lime-brand/15 hover:bg-lime-brand/25 border border-lime-brand/40 text-lime-brand text-xs font-bold inline-flex items-center gap-1.5 transition"
                  >
                    {copiedKey === "my_school_id" ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedKey === "my_school_id" ? "Disalin" : "Salin ID"}</span>
                  </button>
                </div>
              )}

              <StepCard
                number={1}
                title="Buat API Key Gemini (Utama)"
                accent="emerald"
              >
                <ol className="list-decimal list-inside space-y-1.5 text-muted">
                  <li>
                    Buka{" "}
                    <a
                      href="https://aistudio.google.com/apikey"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sky-brand hover:underline inline-flex items-center gap-1 font-semibold"
                    >
                      Google AI Studio API Keys
                      <ExternalLink className="w-3 h-3" />
                    </a>{" "}
                    dan login memakai akun Google resmi sekolah/operator.
                  </li>
                  <li>
                    Klik tombol <strong className="text-ink">Create API key</strong>, pilih project
                    yang diinginkan, lalu salin kuncinya (biasanya berawalan{" "}
                    <code className="font-mono text-emerald-300">AIza...</code>).
                  </li>
                  <li>
                    Simpan kunci itu hanya untuk sekolah Anda sendiri agar kuota pemakaian guru
                    tidak tercampur dengan sekolah lain.
                  </li>
                </ol>
              </StepCard>

              <StepCard
                number={2}
                title="Buat API Key Groq (Opsional / Cadangan)"
                accent="sky"
              >
                <p className="text-muted">
                  Jika sekolah ingin punya mesin AI cadangan saat Gemini sibuk/kena batas kuota:
                </p>
                <ol className="list-decimal list-inside space-y-1.5 text-muted mt-1.5">
                  <li>
                    Buka{" "}
                    <a
                      href="https://console.groq.com/keys"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sky-brand hover:underline inline-flex items-center gap-1 font-semibold"
                    >
                      Groq Console API Keys
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    .
                  </li>
                  <li>
                    Klik <strong className="text-ink">Create API Key</strong>, beri nama sekolah
                    Anda, lalu salin kuncinya (berawalan{" "}
                    <code className="font-mono text-sky-brand">gsk_...</code>).
                  </li>
                </ol>
              </StepCard>

              <StepCard
                number={3}
                title="Kirim ke SuperAdmin secara Privat (Japri)"
                accent="amber"
              >
                <p className="text-muted">
                  Kirim pesan pribadi langsung ke SuperAdmin kecamatan (
                  <strong className="text-ink">jangan kirim ke grup WhatsApp umum</strong>) berisi:
                </p>
                <div className="mt-2 p-3 rounded-xl bg-obsidian border border-line font-mono text-[11.5px] text-slate-200 whitespace-pre-wrap">
                  {`ID Sekolah: ${cleanSchoolId || "sdn-contoh"}\nNama Sekolah: ${
                    schoolName || "SD Negeri ..."
                  }\nGemini API Key: [tempel kunci pribadi di chat japri]\nGroq API Key (opsional): [tempel bila ada]`}
                </div>
              </StepCard>

              <StepCard
                number={4}
                title="Cek Status Aktivasi Sekolah"
                accent="lime"
              >
                <p className="text-muted">
                  Setelah SuperAdmin selesai memasang dan me-restart server, buka menu{" "}
                  <strong className="text-ink">Admin Sekolah (ikon perisai) → tab Sekolah</strong>.
                  Pastikan status kunci sekolah berubah menjadi <strong className="text-lime-brand">aktif</strong>{" "}
                  (selama belum dipasang, guru tetap memakai kuota default server).
                </p>
              </StepCard>
            </div>
          ) : (
            <div className="space-y-4">
              <StepCard
                number={1}
                title="Pastikan ID Sekolah Sudah Terdaftar"
                accent="amber"
              >
                <p className="text-muted">
                  Buka menu <strong className="text-ink">SuperAdmin (ikon perisai) → tab Sekolah</strong>,
                  lalu daftarkan setiap sekolah dengan <strong className="text-ink">ID Sekolah</strong>{" "}
                  huruf kecil tanpa spasi (hanya huruf kecil, angka, tanda{" "}
                  <code className="font-mono text-ink">-</code> atau{" "}
                  <code className="font-mono text-ink">_</code>). Contoh:{" "}
                  <code className="font-mono text-lime-brand">sdn-01</code>,{" "}
                  <code className="font-mono text-lime-brand">sdn-sukomoro-2</code>.
                </p>
              </StepCard>

              <StepCard
                number={2}
                title="Siapkan Variabel JSON Khusus per Sekolah"
                accent="emerald"
              >
                <p className="text-muted mb-2.5">
                  Server membaca kunci khusus setiap sekolah dari dua variabel rahasia berikut:
                </p>

                <CopyBlock
                  id="var_gemini_map"
                  label="Nama Variabel (Gemini per Sekolah)"
                  value="SCHOOL_GEMINI_KEYS_JSON"
                  copiedKey={copiedKey}
                  onCopy={handleCopy}
                />
                <div className="mt-2">
                  <CopyBlock
                    id="fmt_gemini_single"
                    label="Contoh Format JSON (1 Sekolah)"
                    value={personalisedGeminiExample}
                    copiedKey={copiedKey}
                    onCopy={handleCopy}
                  />
                </div>
                <div className="mt-2">
                  <CopyBlock
                    id="fmt_gemini_multi"
                    label="Contoh Format JSON (Banyak Sekolah)"
                    value={MULTI_GEMINI_EXAMPLE}
                    copiedKey={copiedKey}
                    onCopy={handleCopy}
                  />
                </div>

                <div className="mt-4 pt-3 border-t border-line-soft">
                  <CopyBlock
                    id="var_groq_map"
                    label="Nama Variabel (Opsional — Groq Cadangan per Sekolah)"
                    value="SCHOOL_GROQ_KEYS_JSON"
                    copiedKey={copiedKey}
                    onCopy={handleCopy}
                  />
                  <div className="mt-2">
                    <CopyBlock
                      id="fmt_groq_single"
                      label="Contoh Format JSON Groq"
                      value={GROQ_EXAMPLE}
                      copiedKey={copiedKey}
                      onCopy={handleCopy}
                    />
                  </div>
                </div>
              </StepCard>

              <StepCard
                number={3}
                title="Pasang di Secrets / Environment Variables Hosting"
                accent="sky"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
                  <div className="p-3 rounded-xl bg-obsidian border border-line space-y-1">
                    <div className="flex items-center gap-1.5 text-ink font-bold text-xs">
                      <Server className="w-3.5 h-3.5 text-sky-brand" />
                      <span>Di AI Studio (Publish)</span>
                    </div>
                    <p className="text-[11.5px] text-muted">
                      Buka <strong className="text-ink">Settings → Secrets</strong>, masukkan{" "}
                      <code className="font-mono text-sky-brand">GEMINI_API_KEY</code> (default) dan{" "}
                      <code className="font-mono text-sky-brand">SCHOOL_GEMINI_KEYS_JSON</code>{" "}
                      (per sekolah), lalu Publish ulang / restart server.
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-obsidian border border-line space-y-1">
                    <div className="flex items-center gap-1.5 text-ink font-bold text-xs">
                      <Server className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Di Cloud Run / VPS / Hosting</span>
                    </div>
                    <p className="text-[11.5px] text-muted">
                      Tambahkan variabel yang sama di menu{" "}
                      <strong className="text-ink">Environment Variables / Secret Manager</strong>{" "}
                      hosting Anda, lalu redeploy / restart agar perubahan terbaca.
                    </p>
                  </div>
                </div>
                <p className="text-[11.5px] text-muted mt-2.5">
                  Setiap kali ada sekolah baru yang mengirim API key, tambahkan pasangannya di
                  dalam objek JSON yang sama (tanpa menghapus sekolah sebelumnya), simpan, lalu
                  restart/redeploy server.
                </p>
              </StepCard>

              <StepCard
                number={4}
                title="Verifikasi & Cek Kesalahan Umum"
                accent="lime"
              >
                <ul className="space-y-1.5 text-muted">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-lime-brand shrink-0 mt-0.5" />
                    <span>
                      Buka <strong className="text-ink">SuperAdmin → tab Sekolah</strong> untuk
                      memastikan status kunci Gemini/Groq sekolah sudah terdeteksi aktif.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                    <span>
                      Gunakan <strong className="text-ink">tanda kutip ganda (&quot;)</strong> dan
                      pastikan tidak ada koma berlebih di akhir JSON (contoh salah:{" "}
                      <code className="font-mono text-danger">{"{\"sdn-01\":\"key\",}"}</code>).
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-ink">ID Sekolah</strong> di JSON harus sama persis
                      (huruf kecil) dengan ID di tab Sekolah dan yang terhubung ke akun guru/admin.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                    <span>
                      Jangan pernah menulis API key asli di kode sumber atau push ke GitHub. Jika
                      sebuah sekolah belum punya key khusus, guru di sekolah itu otomatis memakai{" "}
                      <code className="font-mono text-ink">GEMINI_API_KEY</code> default server.
                    </span>
                  </li>
                </ul>
              </StepCard>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-7 py-3.5 border-t border-line bg-panel-alt/40 flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] text-muted">
            Khusus Admin Sekolah &amp; SuperAdmin · Tidak menyimpan kunci di browser
          </span>
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-5 rounded-full bg-lime-brand text-obsidian text-xs font-bold hover:brightness-105 transition"
          >
            Mengerti
          </button>
        </div>
      </div>
    </div>
  );
};

const ACCENT_MAP = {
  amber: "bg-amber-500/15 border-amber-400/40 text-amber-300",
  emerald: "bg-emerald-500/15 border-emerald-400/40 text-emerald-300",
  sky: "bg-sky-500/15 border-sky-400/40 text-sky-brand",
  lime: "bg-lime-brand/15 border-lime-brand/40 text-lime-brand",
};

const StepCard: React.FC<{
  number: number;
  title: string;
  accent: keyof typeof ACCENT_MAP;
  children: React.ReactNode;
}> = ({ number, title, accent, children }) => (
  <div className="p-4 rounded-2xl bg-panel-alt/70 border border-line space-y-2">
    <div className="flex items-center gap-2.5">
      <span
        className={`w-6 h-6 rounded-lg border text-[11px] font-extrabold grid place-items-center shrink-0 ${ACCENT_MAP[accent]}`}
      >
        {number}
      </span>
      <h3 className="font-bold text-sm text-white">{title}</h3>
    </div>
    <div className="pl-8 text-xs leading-relaxed">{children}</div>
  </div>
);

const CopyBlock: React.FC<{
  id: string;
  label: string;
  value: string;
  copiedKey: string;
  onCopy: (id: string, text: string, label: string) => void;
}> = ({ id, label, value, copiedKey, onCopy }) => (
  <div className="space-y-1">
    <div className="text-[11px] font-semibold text-muted">{label}</div>
    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-obsidian border border-line">
      <code className="font-mono text-[11.5px] text-lime-200 flex-1 overflow-x-auto whitespace-nowrap">
        {value}
      </code>
      <button
        type="button"
        onClick={() => void onCopy(id, value, label)}
        className="h-7 px-2.5 rounded-lg bg-panel-alt hover:bg-panel border border-line text-[11px] font-semibold text-ink inline-flex items-center gap-1 shrink-0 transition"
      >
        {copiedKey === id ? (
          <>
            <Check className="w-3 h-3 text-lime-brand" />
            <span className="text-lime-brand">Disalin</span>
          </>
        ) : (
          <>
            <Copy className="w-3 h-3" />
            <span>Salin</span>
          </>
        )}
      </button>
    </div>
  </div>
);
