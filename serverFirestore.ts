import fs from "fs";
import path from "path";
import { getApp, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import firebaseConfig from "./firebase-applet-config.json" with { type: "json" };

interface StoreConfig {
  fileName: string;
  collectionName: string;
  getId: (item: Record<string, unknown>) => string | null;
}

function safeDocId(raw: unknown): string | null {
  if (raw === undefined || raw === null) return null;
  const str = String(raw).trim();
  if (!str) return null;
  if (/^[a-zA-Z0-9._\-]{1,120}$/.test(str)) return str;
  // Deterministic safe key for values containing ":" or "@" (e.g., local:admin / google:user@gmail.com)
  return `b64_${Buffer.from(str, "utf-8").toString("base64url").slice(0, 120)}`;
}

const STORE_CONFIGS: StoreConfig[] = [
  { fileName: "schools.json", collectionName: "schools", getId: (d) => safeDocId(d.schoolId) },
  { fileName: "local_users.json", collectionName: "local_users", getId: (d) => safeDocId(d.username) },
  { fileName: "school_profiles.json", collectionName: "school_profiles", getId: (d) => safeDocId(d.schoolId) },
  { fileName: "staff_profiles.json", collectionName: "staff_profiles", getId: (d) => safeDocId(d.accountKey) },
  { fileName: "students.json", collectionName: "students", getId: (d) => safeDocId(d.username) },
  { fileName: "soal_results.json", collectionName: "soal_results", getId: (d) => safeDocId(d.id) },
  { fileName: "cbt_settings.json", collectionName: "cbt_settings", getId: (d) => safeDocId(d.ownerKey) },
  { fileName: "cbt_packets.json", collectionName: "cbt_packets", getId: (d) => safeDocId(d.id) },
  { fileName: "cbt_live.json", collectionName: "cbt_live", getId: (d) => safeDocId(d.id) },
  { fileName: "user_presence.json", collectionName: "user_presence", getId: (d) => safeDocId(d.accountKey) },
];

const STORE_BY_FILE = new Map(STORE_CONFIGS.map((c) => [c.fileName, c]));
const lastSnapshotByFile = new Map<string, Map<string, string>>();
const pendingQueueByFile = new Map<string, Promise<void>>();

let firestoreDb: Firestore | null = null;
let firestoreEnabled = false;
let permissionWarningLogged = false;

function getAdminDb(): Firestore | null {
  if (firestoreDb) return firestoreDb;
  const projectId = (firebaseConfig.projectId || "").trim();
  const databaseId = (firebaseConfig.firestoreDatabaseId || "").trim();
  if (!projectId || projectId === "remixed-project-id") {
    return null;
  }
  try {
    const app = getApps().length > 0 ? getApp() : initializeApp({ projectId });
    firestoreDb =
      databaseId && databaseId !== "(default)"
        ? getFirestore(app, databaseId)
        : getFirestore(app);
    return firestoreDb;
  } catch (err) {
    console.warn(
      "Firestore Admin SDK initialization skipped:",
      err instanceof Error ? err.message : String(err)
    );
    return null;
  }
}

function isPermissionDeniedError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const rec = err as { code?: unknown; message?: unknown };
  const msg = String(rec.message || "");
  return (
    rec.code === 7 ||
    rec.code === "permission-denied" ||
    msg.includes("PERMISSION_DENIED") ||
    msg.includes("Missing or insufficient permissions")
  );
}

function logPermissionWarningOnce(context: string): void {
  if (permissionWarningLogged) return;
  permissionWarningLogged = true;
  console.warn(
    `[Firestore Sync] Akses ditolak (${context}). Pastikan service account preview/Cloud Run sudah diberi role roles/datastore.user pada proyek ${firebaseConfig.projectId}. Sementara data tetap memakai cache lokal .data/.`
  );
}

function readLocalArray(filePath: string): Record<string, unknown>[] {
  try {
    if (!fs.existsSync(filePath)) return [];
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf-8"));
    return Array.isArray(parsed) ? (parsed as Record<string, unknown>[]) : [];
  } catch {
    return [];
  }
}

function writeLocalArrayAtomic(filePath: string, items: Record<string, unknown>[]): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  }
  const tmpFile = `${filePath}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(items, null, 2), { encoding: "utf-8", mode: 0o600 });
  fs.renameSync(tmpFile, filePath);
}

function serializeForDiff(item: Record<string, unknown>): string {
  const sortedKeys = Object.keys(item).sort();
  const normalized: Record<string, unknown> = {};
  for (const key of sortedKeys) {
    if (item[key] !== undefined) normalized[key] = item[key];
  }
  return JSON.stringify(normalized);
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((v) => stripUndefinedDeep(v)) as unknown as T;
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) out[k] = stripUndefinedDeep(v);
    }
    return out as T;
  }
  return value;
}

async function commitBatchedOps(
  db: Firestore,
  collectionName: string,
  upserts: Array<{ id: string; data: Record<string, unknown> }>,
  deletes: string[]
): Promise<void> {
  const col = db.collection(collectionName);
  const ops: Array<{ type: "set" | "delete"; id: string; data?: Record<string, unknown> }> = [
    ...upserts.map((u) => ({ type: "set" as const, id: u.id, data: stripUndefinedDeep(u.data) })),
    ...deletes.map((id) => ({ type: "delete" as const, id })),
  ];
  const CHUNK_SIZE = 400;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const batch = db.batch();
    for (const op of ops.slice(i, i + CHUNK_SIZE)) {
      const ref = col.doc(op.id);
      if (op.type === "set" && op.data) {
        batch.set(ref, op.data);
      } else {
        batch.delete(ref);
      }
    }
    await batch.commit();
  }
}

export async function initServerFirestore(dataDir: string): Promise<{
  connected: boolean;
  hydratedCollections: number;
}> {
  const db = getAdminDb();
  if (!db) {
    return { connected: false, hydratedCollections: 0 };
  }

  let hydrated = 0;
  try {
    for (const cfg of STORE_CONFIGS) {
      const filePath = path.join(dataDir, cfg.fileName);
      const snap = await db.collection(cfg.collectionName).get();
      const snapshotMap = new Map<string, string>();

      if (!snap.empty) {
        const docs: Record<string, unknown>[] = [];
        snap.forEach((docSnap) => {
          const data = docSnap.data() as Record<string, unknown>;
          docs.push(data);
          const id = cfg.getId(data) || docSnap.id;
          snapshotMap.set(id, serializeForDiff(data));
        });
        writeLocalArrayAtomic(filePath, docs);
        lastSnapshotByFile.set(cfg.fileName, snapshotMap);
        hydrated += 1;
      } else {
        // Seed existing local records once when Firestore collection is empty
        const localItems = readLocalArray(filePath);
        if (localItems.length > 0) {
          const upserts: Array<{ id: string; data: Record<string, unknown> }> = [];
          for (const item of localItems) {
            const id = cfg.getId(item);
            if (!id) continue;
            upserts.push({ id, data: item });
            snapshotMap.set(id, serializeForDiff(item));
          }
          if (upserts.length > 0) {
            await commitBatchedOps(db, cfg.collectionName, upserts, []);
          }
        }
        lastSnapshotByFile.set(cfg.fileName, snapshotMap);
        hydrated += 1;
      }
    }

    firestoreEnabled = true;
    console.log(
      `[Firestore Sync] Terhubung ke database ${firebaseConfig.firestoreDatabaseId} (${hydrated} koleksi aktif).`
    );
    return { connected: true, hydratedCollections: hydrated };
  } catch (err) {
    firestoreEnabled = false;
    if (isPermissionDeniedError(err)) {
      logPermissionWarningOnce("init");
    } else {
      console.warn(
        "[Firestore Sync] Gagal sinkronisasi awal:",
        err instanceof Error ? err.message : String(err)
      );
    }
    return { connected: false, hydratedCollections: 0 };
  }
}

export function syncLocalStoreToFirestore(filePath: string, items: unknown[]): void {
  if (!firestoreEnabled) return;
  const db = getAdminDb();
  if (!db) return;

  const fileName = path.basename(filePath);
  const cfg = STORE_BY_FILE.get(fileName);
  if (!cfg) return;

  const records = items.filter((item): item is Record<string, unknown> =>
    Boolean(item && typeof item === "object" && !Array.isArray(item))
  );

  // Serialize writes per collection so rapid updates never race out of order
  const prevChain = pendingQueueByFile.get(fileName) || Promise.resolve();
  const nextChain = prevChain
    .then(async () => {
      const prevMap = lastSnapshotByFile.get(fileName) || new Map<string, string>();
      const nextMap = new Map<string, string>();
      const upserts: Array<{ id: string; data: Record<string, unknown> }> = [];
      const deletes: string[] = [];

      for (const rec of records) {
        const id = cfg.getId(rec);
        if (!id) continue;
        const serialized = serializeForDiff(rec);
        nextMap.set(id, serialized);
        if (prevMap.get(id) !== serialized) {
          upserts.push({ id, data: rec });
        }
      }

      for (const oldId of prevMap.keys()) {
        if (!nextMap.has(oldId)) {
          deletes.push(oldId);
        }
      }

      if (upserts.length === 0 && deletes.length === 0) return;
      await commitBatchedOps(db, cfg.collectionName, upserts, deletes);
      lastSnapshotByFile.set(fileName, nextMap);
    })
    .catch((err) => {
      if (isPermissionDeniedError(err)) {
        firestoreEnabled = false;
        logPermissionWarningOnce(`write:${cfg.collectionName}`);
      } else {
        console.warn(
          `[Firestore Sync] Gagal menyimpan koleksi ${cfg.collectionName}:`,
          err instanceof Error ? err.message : String(err)
        );
      }
    });

  pendingQueueByFile.set(fileName, nextChain);
}

export function upsertPresenceDocToFirestore(record: Record<string, unknown>): void {
  if (!firestoreEnabled) return;
  const db = getAdminDb();
  if (!db) return;
  const id = safeDocId(record.accountKey);
  if (!id) return;
  db.collection("user_presence")
    .doc(id)
    .set(stripUndefinedDeep(record), { merge: true })
    .catch((err) => {
      if (isPermissionDeniedError(err)) {
        firestoreEnabled = false;
        logPermissionWarningOnce("write:user_presence");
      } else {
        console.warn(
          "[Firestore Sync] Gagal menyimpan status online:",
          err instanceof Error ? err.message : String(err)
        );
      }
    });
}

export async function fetchCollectionFromFirestore(
  collectionName: string
): Promise<Record<string, unknown>[] | null> {
  if (!firestoreEnabled) return null;
  const db = getAdminDb();
  if (!db) return null;
  try {
    const snap = await db.collection(collectionName).get();
    const docs: Record<string, unknown>[] = [];
    snap.forEach((docSnap) => {
      docs.push(docSnap.data() as Record<string, unknown>);
    });
    return docs;
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      firestoreEnabled = false;
      logPermissionWarningOnce(`read:${collectionName}`);
    }
    return null;
  }
}

export function isServerFirestoreConnected(): boolean {
  return firestoreEnabled;
}
