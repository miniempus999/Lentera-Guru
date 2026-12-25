import React from "react";
import { Building2, CloudUpload, HardDrive, Save, UserCheck, X, Image as ImageIcon } from "lucide-react";
import { IMAGE_SLOTS } from "../constants";
import { IdentityImages, ImageSlotKey, SchoolIdentity } from "../types";
import { compressImageFile } from "../utils/export";
import { safeImageDataUrl } from "../utils/sanitize";

interface IdentitySectionProps {
  identity: SchoolIdentity;
  images: IdentityImages;
  onChangeIdentity: (patch: Partial<SchoolIdentity>) => void;
  onSaveIdentity: () => void;
  onUpdateImage: (key: ImageSlotKey, dataUrl: string | undefined) => void;
  onNotify: (text: string, type?: "success" | "error" | "info") => void;
}

const inputCls =
  "w-full h-11 px-3.5 rounded-xl bg-panel-alt border border-line text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:border-lime-brand focus:ring-2 focus:ring-lime-brand/20 transition";
const labelCls = "text-xs font-semibold text-muted";

export const IdentitySection: React.FC<IdentitySectionProps> = ({
  identity,
  images,
  onChangeIdentity,
  onSaveIdentity,
  onUpdateImage,
  onNotify,
}) => {
  const handleFileChange = async (key: ImageSlotKey, file?: File | null) => {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      onNotify("Format gambar harus PNG, JPG, atau WebP.", "error");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      onNotify("Ukuran gambar maksimal 3 MB.", "error");
      return;
    }
    try {
      const compressed = await compressImageFile(file, 260);
      onUpdateImage(key, compressed);
      onNotify("Gambar berhasil ditambahkan.", "success");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal memproses gambar.", "error");
    }
  };

  return (
    <div className="space-y-6 animate-rise">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] uppercase text-amber-brand">
            Langkah 1
          </p>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-white mt-1.5">
            Identitas <span className="text-lime-brand">Sekolah</span> &amp; KOP
          </h1>
        </div>
        <button
          type="button"
          onClick={onSaveIdentity}
          className="h-11 px-5 rounded-full bg-lime-brand text-obsidian font-bold text-sm inline-flex items-center gap-2 shadow-[0_5px_0_#6d9a12] hover:brightness-105 active:translate-y-0.5 active:shadow-[0_3px_0_#6d9a12] transition whitespace-nowrap shrink-0"
        >
          <Save className="w-4 h-4" />
          Simpan Identitas
        </button>
      </div>

      {/* KOP Surat */}
      <section className="bg-panel border border-line rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-2.5 mb-1">
          <Building2 className="w-5 h-5 text-lime-brand shrink-0" />
          <h2 className="font-display font-bold text-base sm:text-lg text-white">KOP Surat</h2>
        </div>
        <p className="text-sm text-muted mb-5">
          Tampil di bagian atas setiap dokumen. Nama sekolah juga otomatis mengisi jabatan Kepala
          Sekolah di kolom tanda tangan.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="i_pemda" className={labelCls}>
              Baris 1 (Pemerintah Daerah)
            </label>
            <input
              id="i_pemda"
              value={identity.pemda}
              onChange={(e) => onChangeIdentity({ pemda: e.target.value })}
              placeholder="PEMERINTAH KABUPATEN ..."
              className={inputCls}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="i_dinas" className={labelCls}>
              Baris 2 (Dinas)
            </label>
            <input
              id="i_dinas"
              value={identity.dinas}
              onChange={(e) => onChangeIdentity({ dinas: e.target.value })}
              placeholder="DINAS PENDIDIKAN DAN KEBUDAYAAN"
              className={inputCls}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="i_sekolah" className={labelCls}>
              Nama Sekolah
            </label>
            <input
              id="i_sekolah"
              value={identity.sekolah}
              onChange={(e) => onChangeIdentity({ sekolah: e.target.value })}
              placeholder="SD NEGERI SUKOMORO 1"
              className={inputCls}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="i_npsn" className={labelCls}>
              NPSN
            </label>
            <input
              id="i_npsn"
              value={identity.npsn}
              onChange={(e) => onChangeIdentity({ npsn: e.target.value })}
              placeholder="12345678"
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>
          <div className="flex flex-col gap-1.5 md:col-span-2">
            <label htmlFor="i_alamat" className={labelCls}>
              Alamat, Telepon, Email
            </label>
            <input
              id="i_alamat"
              value={identity.alamat}
              onChange={(e) => onChangeIdentity({ alamat: e.target.value })}
              placeholder="Jl. Pendidikan No. 1, Telp. (0xx) ..., Email ..."
              className={inputCls}
            />
          </div>
        </div>
      </section>

      {/* Kepala Sekolah, Guru, Waktu, Drive */}
      <section className="bg-panel border border-line rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-2.5 mb-1">
          <UserCheck className="w-5 h-5 text-lime-brand shrink-0" />
          <h2 className="font-display font-bold text-base sm:text-lg text-white">
            Kepala Sekolah, Guru, Waktu &amp; Google Drive
          </h2>
        </div>
        <p className="text-sm text-muted mb-5">
          Kepala sekolah tampil di kolom kiri dan guru mata pelajaran di kolom kanan.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="i_kepsek" className={labelCls}>
              Kepala Sekolah
            </label>
            <input
              id="i_kepsek"
              value={identity.kepsek}
              onChange={(e) => onChangeIdentity({ kepsek: e.target.value })}
              placeholder="Nama & gelar"
              className={inputCls}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="i_nip_kepsek" className={labelCls}>
              NIP Kepala Sekolah
            </label>
            <input
              id="i_nip_kepsek"
              value={identity.nip_kepsek}
              onChange={(e) => onChangeIdentity({ nip_kepsek: e.target.value })}
              placeholder="19700101 199501 1 001"
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="i_guru" className={labelCls}>
              Guru Mata Pelajaran
            </label>
            <input
              id="i_guru"
              value={identity.guru}
              onChange={(e) => onChangeIdentity({ guru: e.target.value })}
              placeholder="Nama & gelar"
              className={inputCls}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="i_nip_guru" className={labelCls}>
              NIP Guru
            </label>
            <input
              id="i_nip_guru"
              value={identity.nip_guru}
              onChange={(e) => onChangeIdentity({ nip_guru: e.target.value })}
              placeholder="19900101 201501 2 001"
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="i_tahun" className={labelCls}>
              Tahun Ajaran
            </label>
            <input
              id="i_tahun"
              value={identity.tahun}
              onChange={(e) => onChangeIdentity({ tahun: e.target.value })}
              placeholder="2026/2027"
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="i_semester" className={labelCls}>
              Semester
            </label>
            <select
              id="i_semester"
              value={identity.semester}
              onChange={(e) =>
                onChangeIdentity({ semester: e.target.value as "Ganjil" | "Genap" })
              }
              className={inputCls}
            >
              <option value="Ganjil">Ganjil</option>
              <option value="Genap">Genap</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="i_kota" className={labelCls}>
              Kota (Tanda Tangan)
            </label>
            <input
              id="i_kota"
              value={identity.kota}
              onChange={(e) => onChangeIdentity({ kota: e.target.value })}
              placeholder="Magetan"
              className={inputCls}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="i_tanggal" className={labelCls}>
              Tanggal
            </label>
            <input
              id="i_tanggal"
              value={identity.tanggal}
              onChange={(e) => onChangeIdentity({ tanggal: e.target.value })}
              placeholder="14 Juli 2026"
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-4 px-3.5 py-2.5 rounded-xl bg-sky-brand/10 border border-sky-brand/30 flex items-center gap-2.5 text-xs text-ink">
            <HardDrive className="w-4 h-4 text-sky-brand shrink-0" />
            <span>
              Dokumen yang Anda simpan akan masuk otomatis ke folder{" "}
              <strong className="text-white">Perangkat Ajar AI</strong> di Google Drive akun Google
              yang sedang terhubung, dalam format Google Docs siap edit.
            </span>
          </div>
        </div>
      </section>

      {/* Uploads */}
      <section className="bg-panel border border-line rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-2.5 mb-1">
          <ImageIcon className="w-5 h-5 text-lime-brand shrink-0" />
          <h2 className="font-display font-bold text-base sm:text-lg text-white">
            Logo, Tanda Tangan &amp; Stempel
          </h2>
        </div>
        <p className="text-sm text-muted mb-5">
          Gunakan PNG transparan agar hasil cetak tajam. Posisi stempel dan TTD kepala sekolah bisa
          digeser langsung di halaman Hasil Dokumen.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {IMAGE_SLOTS.map(({ key, label }) => {
            const src = safeImageDataUrl(images[key]);
            return (
              <div
                key={key}
                className="relative min-h-[132px] rounded-xl border border-dashed border-line hover:border-lime-brand bg-panel-alt/60 hover:bg-lime-brand/5 transition flex flex-col items-center justify-center p-3 text-center"
              >
                <label className="w-full h-full flex flex-col items-center justify-center gap-2 cursor-pointer">
                  {src ? (
                    <img
                      src={src}
                      alt={label}
                      className="max-h-16 max-w-full object-contain bg-white rounded-md p-1"
                    />
                  ) : (
                    <CloudUpload className="w-6 h-6 text-amber-brand" />
                  )}
                  <span className="text-xs font-semibold text-muted leading-snug">{label}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      void handleFileChange(key, file);
                      e.currentTarget.value = "";
                    }}
                  />
                </label>

                {src && (
                  <button
                    type="button"
                    aria-label={`Hapus ${label}`}
                    onClick={() => onUpdateImage(key, undefined)}
                    className="absolute top-2 right-2 w-6 h-6 rounded-full bg-danger text-white grid place-items-center hover:brightness-110 transition"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
