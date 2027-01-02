export interface DriveSavedFile {
  id: string;
  name: string;
  webViewLink: string;
  createdTime?: string;
}

const APP_FOLDER_NAME = "Perangkat Ajar AI";

function escapeDriveQueryValue(val: string): string {
  return val.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

export class DriveAuthError extends Error {
  constructor(message = "Sesi Google Drive telah berakhir. Silakan masuk ulang dengan Google.") {
    super(message);
    this.name = "DriveAuthError";
  }
}

async function handleDriveResponse(res: Response): Promise<Response> {
  if (res.status === 401) {
    throw new DriveAuthError();
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    let detail = `Google Drive merespons HTTP ${res.status}.`;
    try {
      const parsed = JSON.parse(errText) as { error?: { message?: string } };
      if (parsed.error?.message) detail = parsed.error.message;
    } catch {
      // Keep default detail
    }
    throw new Error(detail);
  }
  return res;
}

function sanitizePersonalFolderName(raw: string): string {
  return String(raw || "")
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
}

async function ensureSubfolder(
  accessToken: string,
  name: string,
  parentId?: string
): Promise<{ id: string; url: string }> {
  const safeName = sanitizePersonalFolderName(name) || "Folder";
  const parentClause = parentId ? ` and '${escapeDriveQueryValue(parentId)}' in parents` : "";
  const q = `name = '${escapeDriveQueryValue(safeName)}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false${parentClause}`;
  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
      q
    )}&fields=files(id,name,webViewLink)&pageSize=5`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  await handleDriveResponse(searchRes);
  const searchData = (await searchRes.json()) as {
    files?: Array<{ id: string; name: string; webViewLink?: string }>;
  };

  if (searchData.files && searchData.files.length > 0) {
    const folder = searchData.files[0];
    return {
      id: folder.id,
      url: folder.webViewLink || `https://drive.google.com/drive/folders/${folder.id}`,
    };
  }

  const createBody: Record<string, unknown> = {
    name: safeName,
    mimeType: "application/vnd.google-apps.folder",
  };
  if (parentId) createBody.parents = [parentId];

  const createRes = await fetch(
    "https://www.googleapis.com/drive/v3/files?fields=id,name,webViewLink",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(createBody),
    }
  );
  await handleDriveResponse(createRes);
  const created = (await createRes.json()) as { id: string; webViewLink?: string };
  return {
    id: created.id,
    url: created.webViewLink || `https://drive.google.com/drive/folders/${created.id}`,
  };
}

export async function ensureAppFolder(
  accessToken: string
): Promise<{ id: string; url: string }> {
  return ensureSubfolder(accessToken, APP_FOLDER_NAME);
}

export async function uploadDocumentToDrive(
  accessToken: string,
  title: string,
  htmlContent: string,
  folders: string[] = []
): Promise<{
  fileId: string;
  fileUrl: string;
  folderUrl: string;
  folderId: string;
  folderPath: string;
}> {
  let targetFolder = await ensureAppFolder(accessToken);
  const cleanFolders = folders
    .map((f) => sanitizePersonalFolderName(f))
    .filter(Boolean)
    .slice(0, 4);
  for (const seg of cleanFolders) {
    targetFolder = await ensureSubfolder(accessToken, seg, targetFolder.id);
  }
  const folderPath = [APP_FOLDER_NAME, ...cleanFolders].join(" / ");

  const boundary = `pa_boundary_${Date.now().toString(36)}`;
  const metadata = {
    name: title,
    parents: [targetFolder.id],
    mimeType: "application/vnd.google-apps.document",
  };

  const multipartBody = [
    `--${boundary}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    JSON.stringify(metadata),
    `--${boundary}`,
    "Content-Type: text/html; charset=UTF-8",
    "",
    htmlContent,
    `--${boundary}--`,
  ].join("\r\n");

  const uploadRes = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": `multipart/related; boundary=${boundary}`,
      },
      body: multipartBody,
    }
  );
  await handleDriveResponse(uploadRes);
  const uploaded = (await uploadRes.json()) as { id: string; webViewLink?: string };

  return {
    fileId: uploaded.id,
    fileUrl: uploaded.webViewLink || `https://docs.google.com/document/d/${uploaded.id}/edit`,
    folderUrl: targetFolder.url,
    folderId: targetFolder.id,
    folderPath,
  };
}

export async function listAppDriveFiles(
  accessToken: string
): Promise<{ files: DriveSavedFile[]; folderUrl: string }> {
  const folder = await ensureAppFolder(accessToken);
  const q = `'${escapeDriveQueryValue(folder.id)}' in parents and trashed = false`;
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
      q
    )}&orderBy=createdTime desc&pageSize=25&fields=files(id,name,webViewLink,createdTime)`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  await handleDriveResponse(res);
  const data = (await res.json()) as {
    files?: Array<{ id: string; name: string; webViewLink?: string; createdTime?: string }>;
  };

  return {
    folderUrl: folder.url,
    files: (data.files || []).map((f) => ({
      id: f.id,
      name: f.name,
      webViewLink: f.webViewLink || `https://docs.google.com/document/d/${f.id}/edit`,
      createdTime: f.createdTime,
    })),
  };
}

export async function deleteDriveFile(accessToken: string, fileId: string): Promise<void> {
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  await handleDriveResponse(res);
}
