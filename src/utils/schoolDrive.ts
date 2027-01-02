import { DriveAuthError, uploadDocumentToDrive } from "./googleDrive";

export interface SchoolDriveStatus {
  schoolId: string;
  schoolName: string;
  canConfigure: boolean;
  configured: boolean;
  enabled: boolean;
  rootFolderName: string;
  rootFolderUrl: string;
  hasSecret: boolean;
  updatedAt: string;
  updatedBy: string;
  maskedScriptUrl: string;
  schools?: Array<{ schoolId: string; schoolName: string }>;
}

export interface AutoDriveSaveResult {
  source: "school" | "personal";
  fileId: string;
  fileUrl: string;
  folderUrl: string;
  folderPath: string;
}

export function buildAppsScriptTemplate(secretCode: string): string {
  const safeSecret = secretCode.trim() || "GANTI_DENGAN_KODE_RAHASIA_SEKOLAH";
  return `// Lentera Guru - Penghubung Google Drive Bersama Sekolah
// 1. Buka https://script.google.com memakai akun Google Sekolah
// 2. Buat Proyek Baru, hapus isi lama, lalu tempel kode ini
// 3. Klik Deploy -> New deployment -> Web app
//    - Execute as: Me (akun Google Sekolah)
//    - Who has access: Anyone (Siapa saja)
// 4. Salin Web App URL (.../exec) lalu tempel di menu Drive & Pengaturan Lentera Guru

var SECRET_TOKEN = ${JSON.stringify(safeSecret)};

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function cleanName(name, fallback) {
  var s = String(name || "").replace(/[\\\\/:*?"<>|\\u0000-\\u001f]+/g, " ").replace(/\\s+/g, " ").trim();
  return s ? s.slice(0, 80) : (fallback || "Dokumen");
}

function getOrCreateFolder(parent, name) {
  var safe = cleanName(name, "Folder");
  var it = parent ? parent.getFoldersByName(safe) : DriveApp.getFoldersByName(safe);
  if (it.hasNext()) return it.next();
  return parent ? parent.createFolder(safe) : DriveApp.createFolder(safe);
}

function ensureFolderPath(rootName, subfolders) {
  var root = getOrCreateFolder(null, rootName || "Lentera Guru - Sekolah");
  var current = root;
  if (Array.isArray(subfolders)) {
    for (var i = 0; i < subfolders.length && i < 4; i++) {
      var seg = cleanName(subfolders[i], "");
      if (seg) current = getOrCreateFolder(current, seg);
    }
  }
  return { root: root, target: current };
}

function doPost(e) {
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (!SECRET_TOKEN || String(body.secret || "") !== SECRET_TOKEN) {
      return jsonOut({ ok: false, error: "Kode rahasia tidak cocok." });
    }

    var action = String(body.action || "");
    var rootName = cleanName(body.rootFolderName, "Lentera Guru - Sekolah");

    if (action === "ping") {
      var resPing = ensureFolderPath(rootName, []);
      return jsonOut({
        ok: true,
        folderId: resPing.root.getId(),
        folderUrl: resPing.root.getUrl(),
        folderName: resPing.root.getName()
      });
    }

    if (action === "upload") {
      var paths = ensureFolderPath(rootName, body.folders || []);
      var fileName = cleanName(body.fileName, "Dokumen.doc");
      if (!/\\.doc$/i.test(fileName)) fileName += ".doc";
      var html = String(body.htmlContent || "");
      if (!html) return jsonOut({ ok: false, error: "Isi dokumen kosong." });

      var blob = Utilities.newBlob(html, "application/msword", fileName);
      var file = paths.target.createFile(blob);
      var uploader = cleanName(body.uploadedBy, "");
      if (uploader) {
        try {
          file.setDescription("Diunggah via Lentera Guru oleh " + uploader);
        } catch (descErr) {}
      }

      return jsonOut({
        ok: true,
        fileId: file.getId(),
        fileUrl: file.getUrl(),
        folderUrl: paths.target.getUrl(),
        rootFolderUrl: paths.root.getUrl()
      });
    }

    return jsonOut({ ok: false, error: "Aksi tidak dikenali." });
  } catch (err) {
    return jsonOut({ ok: false, error: String((err && err.message) || err) });
  }
}

function doGet() {
  return jsonOut({ ok: true, service: "Lentera Guru School Drive Bridge" });
}
`;
}

export function generateRandomSchoolDriveSecret(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return (
    "LG-" +
    Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
      .slice(0, 16)
  );
}

export async function fetchSchoolDriveStatus(
  authToken: string,
  schoolId?: string
): Promise<SchoolDriveStatus> {
  const qs = schoolId ? `?schoolId=${encodeURIComponent(schoolId)}` : "";
  const res = await fetch(`/api/school/drive/status${qs}`, {
    headers: { Authorization: `Bearer ${authToken}` },
  });
  const data = (await res.json()) as { ok?: boolean; error?: string } & Partial<SchoolDriveStatus>;
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal memeriksa status Google Drive Sekolah.");
  }
  return {
    schoolId: data.schoolId || "",
    schoolName: data.schoolName || "",
    canConfigure: Boolean(data.canConfigure),
    configured: Boolean(data.configured),
    enabled: Boolean(data.enabled),
    rootFolderName: data.rootFolderName || "Lentera Guru - Sekolah",
    rootFolderUrl: data.rootFolderUrl || "",
    hasSecret: Boolean(data.hasSecret),
    updatedAt: data.updatedAt || "",
    updatedBy: data.updatedBy || "",
    maskedScriptUrl: data.maskedScriptUrl || "",
    schools: data.schools,
  };
}

export async function saveSchoolDriveConfig(
  authToken: string,
  payload: {
    schoolId?: string;
    scriptUrl: string;
    secretToken?: string;
    rootFolderName: string;
    enabled?: boolean;
  }
): Promise<{ message: string; status: Partial<SchoolDriveStatus> }> {
  const res = await fetch("/api/school/drive/config", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as {
    ok?: boolean;
    error?: string;
    message?: string;
    status?: Partial<SchoolDriveStatus>;
  };
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal menyimpan koneksi Google Drive Sekolah.");
  }
  return {
    message: data.message || "Google Drive Sekolah berhasil disimpan.",
    status: data.status || {},
  };
}

export async function testSchoolDriveConnection(
  authToken: string,
  schoolId?: string
): Promise<{ message: string; rootFolderUrl: string; rootFolderName: string }> {
  const res = await fetch("/api/school/drive/test", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({ schoolId }),
  });
  const data = (await res.json()) as {
    ok?: boolean;
    error?: string;
    message?: string;
    rootFolderUrl?: string;
    rootFolderName?: string;
  };
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Tes koneksi Google Drive Sekolah gagal.");
  }
  return {
    message: data.message || "Koneksi berhasil.",
    rootFolderUrl: data.rootFolderUrl || "",
    rootFolderName: data.rootFolderName || "",
  };
}

export async function disconnectSchoolDrive(
  authToken: string,
  schoolId?: string
): Promise<string> {
  const qs = schoolId ? `?schoolId=${encodeURIComponent(schoolId)}` : "";
  const res = await fetch(`/api/school/drive/config${qs}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${authToken}` },
  });
  const data = (await res.json()) as { ok?: boolean; error?: string; message?: string };
  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Gagal memutus koneksi Google Drive Sekolah.");
  }
  return data.message || "Koneksi Google Drive Sekolah diputus.";
}

export class DriveNotReadyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DriveNotReadyError";
  }
}

/**
 * Smart Drive save:
 * 1. Tries School-Shared Google Drive first (works for username & Google accounts, zero teacher setup!).
 * 2. Falls back to the user's personal Google Drive accessToken if School Drive isn't enabled.
 * 3. Throws DriveNotReadyError if neither is available.
 */
export async function saveDocumentWithAutoDrive(params: {
  getAuthToken: () => Promise<string | null>;
  personalAccessToken: string;
  title: string;
  htmlContent: string;
  folders: string[];
}): Promise<AutoDriveSaveResult> {
  const { getAuthToken, personalAccessToken, title, htmlContent, folders } = params;

  const authToken = await getAuthToken().catch(() => null);
  if (authToken) {
    const res = await fetch("/api/school/drive/upload", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        title,
        htmlContent,
        folders,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      code?: string;
      error?: string;
      fileId?: string;
      fileUrl?: string;
      folderUrl?: string;
      folderPath?: string;
    };
    if (res.ok && data.ok) {
      return {
        source: "school",
        fileId: data.fileId || "",
        fileUrl: data.fileUrl || "",
        folderUrl: data.folderUrl || "",
        folderPath: data.folderPath || folders.join(" / "),
      };
    }
    const shouldFallback =
      data.code === "SCHOOL_DRIVE_NOT_CONFIGURED" ||
      res.status === 400 ||
      res.status === 401;
    if (!shouldFallback) {
      throw new Error(data.error || "Gagal menyimpan ke Google Drive Sekolah.");
    }
  }

  if (personalAccessToken) {
    const saved = await uploadDocumentToDrive(personalAccessToken, title, htmlContent, folders);
    return {
      source: "personal",
      fileId: saved.fileId,
      fileUrl: saved.fileUrl,
      folderUrl: saved.folderUrl,
      folderPath: saved.folderPath,
    };
  }

  throw new DriveNotReadyError(
    "Google Drive Sekolah belum diaktifkan oleh Admin Sekolah. Anda bisa menghubungi Admin Sekolah atau menghubungkan Drive pribadi di menu Drive & Pengaturan."
  );
}

export { DriveAuthError };
