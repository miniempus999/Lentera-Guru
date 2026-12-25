# Security Specification — Perangkat Ajar AI (Super Admin & Teacher Allowlist)

## 1. Data Invariants
1. **Master Access Gate**: Hanya pengguna dengan `request.auth != null` dan `request.auth.token.email_verified == true` yang dapat berinteraksi dengan Firestore.
2. **Primary Super Admin Bootstrap**: Akun `miniempus00@gmail.com` selalu menjadi `superadmin` utama dan tidak dapat dihapus, dinonaktifkan, atau diturunkan perannya.
3. **Strict PII Isolation**: Guru biasa (`role: 'guru'`) hanya dapat membaca (`get`) dokumen `/allowed_users/{emailId}` miliknya sendiri untuk memverifikasi status izin masuk; mereka tidak dapat melakukan `list` atau membaca email guru lain.
4. **Immutable Audit Fields**: Pada `allowed_users`, field `email`, `createdAt`, dan `createdBy` tidak boleh diubah setelah dibuat.
5. **Server Timestamp Integrity**: Semua field `createdAt` dan `updatedAt` wajib sama persis dengan `request.time`.
6. **Global Settings Lock**: Hanya `superadmin` yang dapat menulis `/app_settings/ai`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unverified Admin Email Spoof**: User dengan `email: 'miniempus00@gmail.com'` tetapi `email_verified: false` mencoba `list /allowed_users` → `PERMISSION_DENIED`.
2. **Self-Registration Escalation**: Guru belum terdaftar mencoba `create /allowed_users/hacker@gmail.com` dengan `{ role: 'superadmin', active: true }` → `PERMISSION_DENIED`.
3. **PII Directory Scraping**: Guru terdaftar mencoba `list /allowed_users` → `PERMISSION_DENIED`.
4. **Cross-Teacher PII Read**: `guru1@gmail.com` mencoba `get /allowed_users/guru2@gmail.com` → `PERMISSION_DENIED`.
5. **Ghost / Shadow Field Injection**: Super Admin mencoba `create /allowed_users/new@gmail.com` dengan tambahan field `isOwner: true` → `PERMISSION_DENIED`.
6. **ID Poisoning**: Super Admin mencoba `create /allowed_users/` dengan ID > 120 karakter atau karakter tidak valid → `PERMISSION_DENIED`.
7. **Primary Admin Lockout (Delete)**: Delegated Super Admin mencoba `delete /allowed_users/miniempus00@gmail.com` → `PERMISSION_DENIED`.
8. **Primary Admin Lockout (Deactivate)**: Delegated Super Admin mencoba `update /allowed_users/miniempus00@gmail.com` dengan `{ active: false }` → `PERMISSION_DENIED`.
9. **Value Poisoning on Update**: Super Admin mencoba `update /allowed_users/guru@gmail.com` dengan `{ nama: 12345 }` atau string > 120 karakter → `PERMISSION_DENIED`.
10. **Immutable Field Tampering**: Super Admin mencoba mengubah `createdAt` atau `createdBy` atau `email` pada dokumen existing → `PERMISSION_DENIED`.
11. **Client Timestamp Forgery**: Super Admin mencoba `create` dengan `createdAt` berbeda dari `request.time` → `PERMISSION_DENIED`.
12. **Teacher Modifying School AI Mode**: Guru terdaftar mencoba `update /app_settings/ai` dengan `{ engineMode: 'groq_priority' }` → `PERMISSION_DENIED`.
