export const ADMIN_DRIVE_WA_GUIDE = `📘 *PANDUAN 1 KALI: HUBUNGKAN GOOGLE DRIVE SEKOLAH (LENTERA GURU)*
_Cukup dilakukan 1 kali oleh Admin Sekolah (±3 menit). Setelah aktif, semua guru — baik login username maupun Google — otomatis menyimpan file ke Google Drive sekolah tanpa login Google lagi!_

*Langkah 1 — Buka Google Apps Script*
• Login ke *https://script.google.com* menggunakan *akun Google Drive Sekolah*.
• Klik *Proyek Baru (New project)*.

*Langkah 2 — Buat Kode & Salin dari Lentera Guru*
• Login ke *Lentera Guru* → buka menu *Drive & Pengaturan*.
• Pada kotak *Google Drive Bersama Sekolah*, klik *Buat Kode Acak*.
• Klik *Salin Kode Apps Script* (simpan/ingat juga Kode Acak tadi).

*Langkah 3 — Tempel & Deploy di Google*
• Kembali ke tab Google Apps Script, hapus semua tulisan yang ada, lalu *Tempel (Paste)* kode dari Lentera Guru.
• Klik *Deploy* (kanan atas) → *Deployment baru (New deployment)*.
• Klik ikon gerigi di samping *Pilih jenis* → pilih *Aplikasi web (Web app)*.
• Atur:
  - *Jalankan sebagai (Execute as):* Saya (Me)
  - *Yang memiliki akses (Who has access):* Siapa saja (Anyone)
• Klik *Deploy* → *Izinkan akses (Authorize access)* → pilih akun Google Sekolah → klik *Izinkan (Allow)*.
  _(Jika muncul peringatan "Google hasn't verified this app", klik *Lanjutan/Advanced* → *Buka proyek (tidak aman)* → *Izinkan*.)_

*Langkah 4 — Tempel URL ke Lentera Guru*
• Salin *URL aplikasi web* yang berakhiran */exec*.
• Kembali ke *Lentera Guru → Drive & Pengaturan*.
• Isi:
  - *Nama Folder Utama* (contoh: Lentera Guru - SDN Sukomoro 02)
  - *Kode Rahasia* (sama dengan Kode Acak di Langkah 2)
  - *Web App URL* (paste URL berakhiran /exec)
• Klik *Simpan & Hubungkan*.

✅ *SELESAI!*
Semua dokumen guru otomatis tersusun rapi di Drive Sekolah:
• Modul Ajar / Kelas ...
• Bank Soal / Kelas ...
• Kepala Sekolah / Perencanaan ...
• Jurnal Refleksi / Kelas ...

_Catatan keamanan: file sekolah 100% tersimpan di Google Drive sekolah sendiri (bukan di server pusat)._`;
