import "dotenv/config";
import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import os from "os";
import { execFileSync } from "child_process";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import {
  type CustomModelRecord,
  suggestModelMeta,
} from "./src/utils/customModels.ts";
import { CURATED_MODEL_CATALOG } from "./src/utils/customModelCatalog.ts";
import {
  type ModelPartInfo,
  matchIndonesianPart,
} from "./src/utils/glbGlossary.ts";
import {
  fetchCollectionFromFirestore,
  initServerFirestore,
  syncLocalStoreToFirestore,
  upsertPresenceDocToFirestore,
} from "./serverFirestore.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type EngineMode =
  | "auto"
  | "gemini_fast"
  | "gemini_hydrogen"
  | "gemini_lite"
  | "gemini_25"
  | "groq_priority";

type UserRole = "superadmin" | "admin_sekolah" | "kepsek" | "guru";

interface SchoolStored {
  schoolId: string;
  schoolName: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

interface LocalUserStored {
  username: string;
  nama: string;
  role: UserRole;
  schoolId?: string;
  schoolName?: string;
  active: boolean;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

interface LocalSession {
  token: string;
  username: string;
  expiresAt: number;
}

interface VerifiedUser {
  uid: string;
  email: string;
  username?: string;
  name: string;
  role: UserRole;
  schoolId?: string;
  schoolName?: string;
  provider: "google" | "local";
  idToken?: string;
}

const PORT = Number(process.env.PORT) || 3000;
const MAX_PROMPT_LENGTH = 8000;
const MAX_SYSTEM_LENGTH = 6000;
const SUPER_ADMIN_EMAILS = new Set(["miniempus00@gmail.com", "miniempus@gmail.com"]);
const SUPER_ADMIN_SCHOOL_ID = "sdn-sukomoro-1";
const SUPER_ADMIN_SCHOOL_NAME = "SDN SUKOMORO 1";

const USERNAME_PATTERN = /^[a-z0-9._-]{3,40}$/;
const SCHOOL_ID_PATTERN = /^[a-z0-9][a-z0-9_-]{0,49}$/;
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_FAILS = 10;

interface StudentStored {
  username: string;
  nama: string;
  nisn: string;
  kelas: number;
  rombel: string;
  jk?: "L" | "P" | "";
  active: boolean;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

const DATA_DIR = path.resolve(__dirname, ".data");
const SCHOOLS_FILE = path.join(DATA_DIR, "schools.json");
const SCHOOL_PROFILES_FILE = path.join(DATA_DIR, "school_profiles.json");
const SCHOOL_DRIVE_FILE = path.join(DATA_DIR, "school_drive_settings.json");
const STAFF_PROFILES_FILE = path.join(DATA_DIR, "staff_profiles.json");
const LOCAL_USERS_FILE = path.join(DATA_DIR, "local_users.json");
const STUDENTS_FILE = path.join(DATA_DIR, "students.json");
const SOAL_RESULTS_FILE = path.join(DATA_DIR, "soal_results.json");
const CBT_SETTINGS_FILE = path.join(DATA_DIR, "cbt_settings.json");
const CBT_PACKETS_FILE = path.join(DATA_DIR, "cbt_packets.json");
const CBT_LIVE_FILE = path.join(DATA_DIR, "cbt_live.json");
const CUSTOM_MODELS_FILE = path.join(DATA_DIR, "custom_models.json");
const PJOK_VIDEO_NARRATIONS_FILE = path.join(DATA_DIR, "pjok_video_narrations.json");
const USER_PRESENCE_FILE = path.join(DATA_DIR, "user_presence.json");
const PRESENCE_ONLINE_TTL_MS = 90_000;
const PRESENCE_PERSIST_THROTTLE_MS = 20_000;
const PRESENCE_MAX_ENTRIES = 500;
const BRAND_SETTINGS_FILE = path.join(DATA_DIR, "brand_settings.json");
const BRAND_LOADING_SETTINGS_FILE = path.join(DATA_DIR, "brand_loading_settings.json");
const BRAND_SPLASH_SETTINGS_FILE = path.join(DATA_DIR, "brand_splash_settings.json");
const DEFAULT_BRAND_LOGO_URL = "/assets/aistudio/logo-lentera-persegi-ukir_82680b5e.png";
const DEFAULT_LOADING_VIDEO_URL = "/assets/aistudio/loading-kucing_dabe81b8.mp4";
const DEFAULT_SPLASH_VIDEO_URL = "/assets/lentera-splash-default.mp4";
const MAX_BRAND_LOGO_BYTES = 2 * 1024 * 1024;
const MAX_LOADING_VIDEO_BYTES = 5 * 1024 * 1024;
const BRAND_LOGO_EXTENSIONS = ["png", "jpg", "webp"] as const;
type BrandLogoExt = (typeof BRAND_LOGO_EXTENSIONS)[number];
const BRAND_LOGO_MIME_BY_EXT: Record<BrandLogoExt, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
};
const MODELS_DIR = path.resolve(__dirname, "public", "models");
const VIDEOS_DIR = path.resolve(__dirname, "public", "video");
const AUDIO_DIR = path.resolve(__dirname, "public", "audio");
const MAX_GLB_BYTES = 35 * 1024 * 1024;
const ALLOWED_MODEL_MAPELS = new Set([
  "IPAS",
  "Matematika",
  "Pendidikan Pancasila",
  "Bahasa Indonesia",
  "PJOK",
  "PAI",
  "Bahasa Inggris",
  "Seni Budaya",
]);

function normalizeModelMapel(raw: unknown, fallback: string): string {
  const cleaned = String(raw || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
  if (!cleaned || cleaned.length < 2) return fallback;
  if (ALLOWED_MODEL_MAPELS.has(cleaned)) return cleaned;
  // Allow safe teacher-created subject names (letters, digits, spaces, basic punctuation)
  if (!/^[\p{L}\p{N}\s&\-/.()']+$/u.test(cleaned)) return fallback;
  return cleaned;
}

interface CbtSettingsStored {
  ownerKey: string;
  examTitle: string;
  supervisorPin: string;
  token: string;
  tokenExpiresAt: number;
  autoRotateMinutes: number;
  showScoreAfterSubmit: boolean;
  showReviewAfterSubmit: boolean;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  antiCheatEnabled: boolean;
  updatedAt: string;
}

interface StoredSoalMediaItem {
  id: string;
  kind: "image" | "video" | "link";
  url: string;
  label: string;
  youtubeId?: string;
}

interface StoredSoalQuestion {
  no: number;
  type: "pg" | "pg_kompleks" | "benar_salah" | "isian" | "uraian";
  level: "C1" | "C2" | "C3" | "C4" | "C5" | "C6";
  indicator: string;
  stimulus?: string;
  question: string;
  media?: StoredSoalMediaItem[];
  options?: string[];
  answer: number | number[] | string;
  explanation: string;
  points: number;
}

interface CbtExamPacketStored {
  id: number;
  title: string;
  durationMinutes: number;
  packageIds: number[];
  packageLabels: string[];
  isActive: boolean;
  createdAt: string;
  createdBy: string;
  schoolName?: string;
  mapel?: string;
  kelas?: number;
  fase?: "A" | "B" | "C";
  examType?: "harian" | "sts" | "sas" | "tka";
  questions?: StoredSoalQuestion[];
  questionCount?: number;
  syncedAt?: string;
}

interface CbtLiveSessionStored {
  id: string;
  studentUsername: string;
  studentName: string;
  studentNisn: string;
  kelas: number;
  rombel: string;
  packetTitle: string;
  answeredCount: number;
  totalQuestions: number;
  tabSwitchCount: number;
  status: "mengerjakan" | "terkunci" | "selesai";
  lastSeenAt: string;
  createdBy: string;
}

interface SoalAttemptStored {
  id: number;
  packageId: number;
  packageTitle: string;
  examType: "harian" | "sts" | "sas" | "tka";
  mapel: string;
  kelas: number;
  rombel: string;
  studentUsername: string;
  studentName: string;
  studentNisn: string;
  score: number;
  earnedPts: number;
  maxAutoPts: number;
  correctCount: number;
  autoTotal: number;
  answeredCount: number;
  totalQuestions: number;
  manualCount: number;
  submittedAt: string;
  createdBy: string;
}

const firebaseConfigPath = path.resolve(__dirname, "firebase-applet-config.json");
const firebaseConfig = fs.existsSync(firebaseConfigPath)
  ? (JSON.parse(fs.readFileSync(firebaseConfigPath, "utf-8")) as {
      projectId?: string;
      apiKey?: string;
      firestoreDatabaseId?: string;
    })
  : {};

const FIREBASE_PROJECT_ID = firebaseConfig.projectId || "";
const FIREBASE_API_KEY = firebaseConfig.apiKey || "";
const FIRESTORE_DATABASE_ID = firebaseConfig.firestoreDatabaseId || "";

const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || "").trim();
const GROQ_API_KEY = (process.env.GROQ_API_KEY || "").trim();

type SchoolKeyEnvStatus = "empty" | "ok" | "invalid_json";

function parseSchoolKeyMapDetailed(rawEnv: string | undefined): {
  map: Map<string, string>;
  status: SchoolKeyEnvStatus;
} {
  const map = new Map<string, string>();
  let trimmed = (rawEnv || "").trim();
  if (!trimmed) return { map, status: "empty" };

  // Tolerate accidental outer single/double quotes pasted in Secrets UI
  if (
    (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
    (trimmed.startsWith('"') && trimmed.endsWith('"'))
  ) {
    trimmed = trimmed.slice(1, -1).trim();
  }
  // Normalize smart/curly quotes and accidental trailing comma before closing brace
  const normalized = trimmed
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/,\s*}/g, "}");

  try {
    const parsed = JSON.parse(normalized) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { map, status: "invalid_json" };
    }
    for (const [k, v] of Object.entries(parsed)) {
      const cleanId = k.trim().toLowerCase();
      const cleanKey = typeof v === "string" ? v.trim() : "";
      if (SCHOOL_ID_PATTERN.test(cleanId) && cleanKey.length > 0) {
        map.set(cleanId, cleanKey);
      }
    }
    return { map, status: "ok" };
  } catch {
    console.warn("Invalid JSON in school AI key environment map.");
    return { map, status: "invalid_json" };
  }
}

const SCHOOL_GEMINI_KEYS_RESULT = parseSchoolKeyMapDetailed(process.env.SCHOOL_GEMINI_KEYS_JSON);
const SCHOOL_GROQ_KEYS_RESULT = parseSchoolKeyMapDetailed(process.env.SCHOOL_GROQ_KEYS_JSON);
const SCHOOL_GEMINI_KEYS = SCHOOL_GEMINI_KEYS_RESULT.map;
const SCHOOL_GROQ_KEYS = SCHOOL_GROQ_KEYS_RESULT.map;
const SCHOOL_GEMINI_KEYS_STATUS = SCHOOL_GEMINI_KEYS_RESULT.status;
const SCHOOL_GROQ_KEYS_STATUS = SCHOOL_GROQ_KEYS_RESULT.status;

const ai = GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: GEMINI_API_KEY,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    })
  : null;

const schoolAiClients = new Map<string, GoogleGenAI>();
for (const [schoolId, key] of SCHOOL_GEMINI_KEYS.entries()) {
  schoolAiClients.set(
    schoolId,
    new GoogleGenAI({
      apiKey: key,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    })
  );
}

const audioAiDefault = GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: GEMINI_API_KEY,
      apiVersion: "v1beta",
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    })
  : null;

const schoolAudioAiClients = new Map<string, GoogleGenAI>();
for (const [schoolId, key] of SCHOOL_GEMINI_KEYS.entries()) {
  schoolAudioAiClients.set(
    schoolId,
    new GoogleGenAI({
      apiKey: key,
      apiVersion: "v1beta",
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    })
  );
}

function getGeminiClientForSchool(schoolId?: string): {
  client: GoogleGenAI | null;
  source: "school" | "default" | "none";
} {
  const cleanId = (schoolId || "").trim().toLowerCase();
  if (cleanId && schoolAiClients.has(cleanId)) {
    return { client: schoolAiClients.get(cleanId)!, source: "school" };
  }
  if (ai) {
    return { client: ai, source: "default" };
  }
  return { client: null, source: "none" };
}

function getAudioGeminiClientForSchool(schoolId?: string): {
  client: GoogleGenAI | null;
  source: "school" | "default" | "none";
} {
  const cleanId = (schoolId || "").trim().toLowerCase();
  if (cleanId && schoolAudioAiClients.has(cleanId)) {
    return { client: schoolAudioAiClients.get(cleanId)!, source: "school" };
  }
  if (audioAiDefault) {
    return { client: audioAiDefault, source: "default" };
  }
  return { client: null, source: "none" };
}

function getGroqKeyForSchool(schoolId?: string): string {
  const cleanId = (schoolId || "").trim().toLowerCase();
  if (cleanId && SCHOOL_GROQ_KEYS.has(cleanId)) {
    return SCHOOL_GROQ_KEYS.get(cleanId)!;
  }
  return GROQ_API_KEY;
}

let engineMode: EngineMode = "auto";
const localSessions = new Map<string, LocalSession>();
const studentSessions = new Map<string, LocalSession>();
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

const DUMMY_PASSWORD_SALT = crypto.randomBytes(16).toString("hex");
const DUMMY_PASSWORD_HASH = crypto
  .scryptSync("dummy-constant-time-guard", DUMMY_PASSWORD_SALT, 64, {
    N: 16384,
    r: 8,
    p: 1,
  })
  .toString("hex");
const MAX_USERNAME_LOGIN_FAILS = 25;
const MAX_ACTIVE_SESSIONS = 1000;

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
}

function loadLocalUsers(): LocalUserStored[] {
  try {
    if (!fs.existsSync(LOCAL_USERS_FILE)) return [];
    const raw = fs.readFileSync(LOCAL_USERS_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LocalUserStored[]) : [];
  } catch {
    return [];
  }
}

function saveLocalUsers(users: LocalUserStored[]): void {
  ensureDataDir();
  const tmpFile = `${LOCAL_USERS_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(users, null, 2), { encoding: "utf-8", mode: 0o600 });
  fs.renameSync(tmpFile, LOCAL_USERS_FILE);
  syncLocalStoreToFirestore(LOCAL_USERS_FILE, users);
}

function hashPassword(password: string, existingSalt?: string): { salt: string; hash: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 }).toString("hex");
  return { salt, hash };
}

function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  try {
    const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
    const expected = Buffer.from(storedHash, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function normalizeSchoolId(raw: unknown): string {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

function loadSchools(): SchoolStored[] {
  try {
    if (!fs.existsSync(SCHOOLS_FILE)) return [];
    const raw = fs.readFileSync(SCHOOLS_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SchoolStored[]) : [];
  } catch {
    return [];
  }
}

function saveSchools(schools: SchoolStored[]): void {
  ensureDataDir();
  const tmpFile = `${SCHOOLS_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(schools, null, 2), { encoding: "utf-8", mode: 0o600 });
  fs.renameSync(tmpFile, SCHOOLS_FILE);
  syncLocalStoreToFirestore(SCHOOLS_FILE, schools);
}

interface SchoolSharedProfileStored {
  schoolId: string;
  pemda: string;
  dinas: string;
  sekolah: string;
  npsn: string;
  alamat: string;
  kepsek: string;
  nip_kepsek: string;
  tahun: string;
  semester: "Ganjil" | "Genap";
  kota: string;
  tanggal: string;
  updatedAt: string;
  updatedBy: string;
}

interface StaffProfileStored {
  accountKey: string;
  provider: "google" | "local";
  email: string;
  username: string;
  role: UserRole;
  schoolId: string;
  schoolName: string;
  nama: string;
  gender: "L" | "P" | "";
  nip: string;
  nuptk: string;
  employmentStatus: "PNS" | "PPPK" | "GTY" | "GTT / Honorer" | "Tendik" | "";
  golongan: string;
  mainRole: string;
  teachingSubject: string;
  education: "SMA/SMK" | "D3" | "S1" | "S2" | "S3" | "";
  certification: "Sudah" | "Proses" | "Belum" | "";
  phone: string;
  extraTask: string;
  updatedAt: string;
}

const ALLOWED_STAFF_GENDER = new Set(["L", "P", ""]);
const ALLOWED_STAFF_STATUS = new Set(["PNS", "PPPK", "GTY", "GTT / Honorer", "Tendik", ""]);
const ALLOWED_PNS_GOLONGAN = new Set([
  "I/a", "I/b", "I/c", "I/d",
  "II/a", "II/b", "II/c", "II/d",
  "III/a", "III/b", "III/c", "III/d",
  "IV/a", "IV/b", "IV/c", "IV/d", "IV/e",
]);
const ALLOWED_PPPK_GOLONGAN = new Set([
  "Golongan I", "Golongan II", "Golongan III", "Golongan IV", "Golongan V",
  "Golongan VI", "Golongan VII", "Golongan VIII", "Golongan IX", "Golongan X",
  "Golongan XI", "Golongan XII", "Golongan XIII", "Golongan XIV", "Golongan XV",
  "Golongan XVI", "Golongan XVII",
]);
const ALLOWED_STAFF_EDU = new Set(["SMA/SMK", "D3", "S1", "S2", "S3", ""]);
const ALLOWED_STAFF_CERT = new Set(["Sudah", "Proses", "Belum", ""]);

function makeAccountKey(authUser: VerifiedUser): string {
  if (authUser.provider === "google") {
    return `google:${(authUser.email || authUser.uid).trim().toLowerCase()}`;
  }
  return `local:${(authUser.username || authUser.uid).trim().toLowerCase()}`;
}

function loadSchoolProfiles(): SchoolSharedProfileStored[] {
  try {
    if (!fs.existsSync(SCHOOL_PROFILES_FILE)) return [];
    const raw = fs.readFileSync(SCHOOL_PROFILES_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SchoolSharedProfileStored[]) : [];
  } catch {
    return [];
  }
}

function saveSchoolProfiles(items: SchoolSharedProfileStored[]): void {
  ensureDataDir();
  const tmpFile = `${SCHOOL_PROFILES_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(items, null, 2), { encoding: "utf-8", mode: 0o600 });
  fs.renameSync(tmpFile, SCHOOL_PROFILES_FILE);
  syncLocalStoreToFirestore(SCHOOL_PROFILES_FILE, items);
}

interface SchoolDriveConfigStored {
  schoolId: string;
  scriptUrl: string;
  secretToken: string;
  rootFolderName: string;
  rootFolderUrl: string;
  enabled: boolean;
  updatedAt: string;
  updatedBy: string;
}

const MAX_SCHOOL_DRIVE_HTML_BYTES = 5 * 1024 * 1024;
const ALLOWED_APPS_SCRIPT_HOSTS = new Set([
  "script.google.com",
  "script.googleusercontent.com",
]);

function loadSchoolDriveConfigs(): SchoolDriveConfigStored[] {
  try {
    if (!fs.existsSync(SCHOOL_DRIVE_FILE)) return [];
    const raw = fs.readFileSync(SCHOOL_DRIVE_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SchoolDriveConfigStored[]) : [];
  } catch {
    return [];
  }
}

function saveSchoolDriveConfigs(items: SchoolDriveConfigStored[]): void {
  ensureDataDir();
  const tmpFile = `${SCHOOL_DRIVE_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(items, null, 2), { encoding: "utf-8", mode: 0o600 });
  fs.renameSync(tmpFile, SCHOOL_DRIVE_FILE);
  syncLocalStoreToFirestore(SCHOOL_DRIVE_FILE, items);
}

function validateAppsScriptExecUrl(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl.trim());
    if (u.protocol !== "https:") return null;
    if (u.hostname.toLowerCase() !== "script.google.com") return null;
    if (!/^\/macros\/s\/[A-Za-z0-9_-]+\/exec\/?$/.test(u.pathname)) return null;
    u.hash = "";
    return u.toString();
  } catch {
    return null;
  }
}

function sanitizeDriveFolderName(raw: string, fallback = "Dokumen"): string {
  const cleaned = String(raw || "")
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
  return cleaned || fallback;
}

function sanitizeDriveFolderSegments(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((s) => sanitizeDriveFolderName(String(s || ""), ""))
    .filter(Boolean)
    .slice(0, 4);
}

function maskAppsScriptUrl(url: string): string {
  const m = url.match(/^(https:\/\/script\.google\.com\/macros\/s\/)([A-Za-z0-9_-]{4})([A-Za-z0-9_-]*)([A-Za-z0-9_-]{4})(\/exec\/?)$/);
  if (!m) return "";
  return `${m[1]}${m[2]}...${m[4]}${m[5]}`;
}

async function callSchoolAppsScript(
  scriptUrl: string,
  payload: Record<string, unknown>,
  timeoutMs = 25_000
): Promise<Record<string, unknown>> {
  const safeStartUrl = validateAppsScriptExecUrl(scriptUrl);
  if (!safeStartUrl) {
    throw new Error("URL Google Apps Script tidak valid (wajib https://script.google.com/macros/s/.../exec).");
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let currentUrl = safeStartUrl;
    let res = await fetch(currentUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      redirect: "manual",
      signal: controller.signal,
    });

    // Follow Google Apps Script redirect chain safely (strict host allowlist)
    let hops = 0;
    while ([301, 302, 303, 307, 308].includes(res.status) && hops < 4) {
      const location = res.headers.get("location");
      if (!location) break;
      const nextUrl = new URL(location, currentUrl);
      if (
        nextUrl.protocol !== "https:" ||
        !ALLOWED_APPS_SCRIPT_HOSTS.has(nextUrl.hostname.toLowerCase())
      ) {
        throw new Error("Pengalihan URL Google Apps Script tidak diizinkan.");
      }
      currentUrl = nextUrl.toString();
      res = await fetch(currentUrl, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
      });
      hops++;
    }

    const rawText = await res.text();
    let parsed: Record<string, unknown> | null = null;
    try {
      parsed = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      parsed = null;
    }

    if (!res.ok) {
      throw new Error(
        (parsed && typeof parsed.error === "string" && parsed.error) ||
          `Google Drive Sekolah merespons HTTP ${res.status}. Pastikan akses Web App disetel ke "Anyone / Siapa saja".`
      );
    }

    if (!parsed) {
      throw new Error(
        'Respons Google Apps Script bukan JSON. Pastikan kode terbaru sudah di-Deploy ulang sebagai Web App dengan akses "Anyone / Siapa saja".'
      );
    }

    if (parsed.ok === false) {
      throw new Error(
        typeof parsed.error === "string"
          ? parsed.error
          : "Google Apps Script menolak permintaan."
      );
    }

    return parsed;
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("Waktu koneksi ke Google Drive Sekolah habis. Coba ulangi beberapa saat lagi.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

function loadStaffProfiles(): StaffProfileStored[] {
  try {
    if (!fs.existsSync(STAFF_PROFILES_FILE)) return [];
    const raw = fs.readFileSync(STAFF_PROFILES_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StaffProfileStored[]) : [];
  } catch {
    return [];
  }
}

function saveStaffProfiles(items: StaffProfileStored[]): void {
  ensureDataDir();
  const tmpFile = `${STAFF_PROFILES_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(items, null, 2), { encoding: "utf-8", mode: 0o600 });
  fs.renameSync(tmpFile, STAFF_PROFILES_FILE);
  syncLocalStoreToFirestore(STAFF_PROFILES_FILE, items);
}

function staffRoleRank(role: UserRole): number {
  if (role === "kepsek") return 0;
  if (role === "admin_sekolah") return 1;
  if (role === "superadmin") return 2;
  return 3;
}

function sanitizeSchool(s: SchoolStored) {
  return {
    schoolId: s.schoolId,
    schoolName: s.schoolName,
    hasCustomGeminiKey: SCHOOL_GEMINI_KEYS.has(s.schoolId),
    hasCustomGroqKey: SCHOOL_GROQ_KEYS.has(s.schoolId),
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
    createdBy: s.createdBy,
  };
}

function sanitizeLocalUser(u: LocalUserStored) {
  return {
    username: u.username,
    nama: u.nama,
    role: u.role,
    schoolId: u.schoolId || "",
    schoolName: u.schoolName || "",
    active: u.active,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
    createdBy: u.createdBy,
  };
}

function sdFaseOfServer(kelas: number): "A" | "B" | "C" {
  if (kelas <= 2) return "A";
  if (kelas <= 4) return "B";
  return "C";
}

function loadStudents(): StudentStored[] {
  try {
    if (!fs.existsSync(STUDENTS_FILE)) return [];
    const raw = fs.readFileSync(STUDENTS_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StudentStored[]) : [];
  } catch {
    return [];
  }
}

function saveStudents(students: StudentStored[]): void {
  ensureDataDir();
  const tmpFile = `${STUDENTS_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(students, null, 2), { encoding: "utf-8", mode: 0o600 });
  fs.renameSync(tmpFile, STUDENTS_FILE);
  syncLocalStoreToFirestore(STUDENTS_FILE, students);
}

function sanitizeStudent(s: StudentStored) {
  return {
    username: s.username,
    nama: s.nama,
    nisn: s.nisn,
    kelas: s.kelas,
    fase: sdFaseOfServer(s.kelas),
    rombel: s.rombel,
    jk: s.jk || "",
    active: s.active,
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
    createdBy: s.createdBy,
  };
}

const TOKEN_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateSecureToken(length = 6): string {
  let out = "";
  for (let i = 0; i < length; i++) {
    out += TOKEN_ALPHABET[crypto.randomInt(0, TOKEN_ALPHABET.length)];
  }
  return out;
}

function generateSecurePin(): string {
  return String(crypto.randomInt(100000, 1000000));
}

function loadJsonArray<T>(filePath: string): T[] {
  try {
    if (!fs.existsSync(filePath)) return [];
    const raw = fs.readFileSync(filePath, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function saveJsonArray<T>(filePath: string, items: T[]): void {
  ensureDataDir();
  const tmpFile = `${filePath}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(items, null, 2), { encoding: "utf-8", mode: 0o600 });
  fs.renameSync(tmpFile, filePath);
  syncLocalStoreToFirestore(filePath, items);
}

function ensureOwnerCbtSettings(ownerKey: string): CbtSettingsStored {
  const all = loadJsonArray<CbtSettingsStored>(CBT_SETTINGS_FILE);
  const idx = all.findIndex((s) => s.ownerKey === ownerKey);
  const now = Date.now();
  if (idx === -1) {
    const created: CbtSettingsStored = {
      ownerKey,
      examTitle: "Asesmen & Simulasi TKA SD",
      supervisorPin: generateSecurePin(),
      token: generateSecureToken(6),
      tokenExpiresAt: now + 15 * 60 * 1000,
      autoRotateMinutes: 15,
      showScoreAfterSubmit: true,
      showReviewAfterSubmit: true,
      shuffleQuestions: false,
      shuffleOptions: false,
      antiCheatEnabled: true,
      updatedAt: new Date().toISOString(),
    };
    all.push(created);
    saveJsonArray(CBT_SETTINGS_FILE, all);
    return created;
  }

  const current = all[idx];
  if (!current.token || current.tokenExpiresAt <= now) {
    const rotateMs = Math.max(5, Math.min(180, current.autoRotateMinutes || 15)) * 60 * 1000;
    const rotated: CbtSettingsStored = {
      ...current,
      token: generateSecureToken(6),
      tokenExpiresAt: now + rotateMs,
      updatedAt: new Date().toISOString(),
    };
    all[idx] = rotated;
    saveJsonArray(CBT_SETTINGS_FILE, all);
    return rotated;
  }
  return current;
}

function sanitizeCbtSettings(s: CbtSettingsStored) {
  return {
    examTitle: s.examTitle,
    supervisorPin: s.supervisorPin,
    token: s.token,
    tokenExpiresAt: s.tokenExpiresAt,
    autoRotateMinutes: s.autoRotateMinutes,
    showScoreAfterSubmit: s.showScoreAfterSubmit,
    showReviewAfterSubmit: s.showReviewAfterSubmit,
    shuffleQuestions: s.shuffleQuestions,
    shuffleOptions: s.shuffleOptions,
    antiCheatEnabled: s.antiCheatEnabled,
    updatedAt: s.updatedAt,
  };
}

function getTeacherOwnerKey(authUser: VerifiedUser): string {
  return (authUser.email || authUser.username || authUser.uid).trim().toLowerCase();
}

const SAFE_OPTION_LETTERS = ["A", "B", "C", "D", "E"];
const ALLOWED_Q_TYPES = new Set(["pg", "pg_kompleks", "benar_salah", "isian", "uraian"]);
const ALLOWED_Q_LEVELS = new Set(["C1", "C2", "C3", "C4", "C5", "C6"]);
const ALLOWED_EXAM_TYPES = new Set(["harian", "sts", "sas", "tka"]);
const SAFE_DATA_IMAGE_RE = /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
const SAFE_HTTP_URL_RE = /^https?:\/\//i;
const YT_ID_RE = /^[A-Za-z0-9_-]{11}$/;

function timingSafeTextEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf-8");
  const bufB = Buffer.from(b, "utf-8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyOwnerExamToken(ownerKey: string, inputToken: string): boolean {
  const normalized = inputToken.trim().toUpperCase();
  if (!normalized || normalized.length < 4 || normalized.length > 16) return false;
  const settings = ensureOwnerCbtSettings(ownerKey);
  if (!settings.token || settings.tokenExpiresAt <= Date.now()) return false;
  return timingSafeTextEqual(normalized, settings.token.trim().toUpperCase());
}

function verifyOwnerSupervisorPin(ownerKey: string, inputPin: string): boolean {
  const normalized = inputPin.replace(/\D/g, "").slice(0, 8);
  if (normalized.length < 4) return false;
  const settings = ensureOwnerCbtSettings(ownerKey);
  const stored = (settings.supervisorPin || "").replace(/\D/g, "").slice(0, 8);
  if (stored.length < 4) return false;
  return timingSafeTextEqual(normalized, stored);
}

function sanitizeMediaForStorage(raw: unknown): StoredSoalMediaItem[] {
  if (!Array.isArray(raw)) return [];
  const out: StoredSoalMediaItem[] = [];
  for (const item of raw.slice(0, 8)) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const kind =
      obj.kind === "image" || obj.kind === "video" || obj.kind === "link" ? obj.kind : null;
    if (!kind) continue;
    const url = String(obj.url || "").trim();
    const isSafeUrl =
      kind === "image"
        ? SAFE_HTTP_URL_RE.test(url) || (SAFE_DATA_IMAGE_RE.test(url) && url.length <= 1_800_000)
        : SAFE_HTTP_URL_RE.test(url) && url.length <= 1000;
    if (!isSafeUrl) continue;
    const safeItem: StoredSoalMediaItem = {
      id: String(obj.id || `m_${out.length + 1}`).slice(0, 64),
      kind,
      url,
      label: String(obj.label || kind).trim().slice(0, 120),
    };
    if (kind === "video" && typeof obj.youtubeId === "string" && YT_ID_RE.test(obj.youtubeId)) {
      safeItem.youtubeId = obj.youtubeId;
    }
    out.push(safeItem);
  }
  return out;
}

function sanitizeQuestionsForStorage(raw: unknown): StoredSoalQuestion[] {
  if (!Array.isArray(raw)) return [];
  const out: StoredSoalQuestion[] = [];
  for (let i = 0; i < Math.min(raw.length, 150); i++) {
    const q = raw[i];
    if (!q || typeof q !== "object") continue;
    const obj = q as Record<string, unknown>;
    const type = ALLOWED_Q_TYPES.has(String(obj.type))
      ? (String(obj.type) as StoredSoalQuestion["type"])
      : "pg";
    const level = ALLOWED_Q_LEVELS.has(String(obj.level))
      ? (String(obj.level) as StoredSoalQuestion["level"])
      : "C2";
    const questionText = String(obj.question || "").trim().slice(0, 4000);
    if (!questionText) continue;

    const options =
      type === "pg" || type === "pg_kompleks"
        ? (Array.isArray(obj.options) ? obj.options : [])
            .slice(0, 6)
            .map((o) => String(o ?? "").trim().slice(0, 800))
        : undefined;

    let answer: number | number[] | string = "";
    if (type === "pg") {
      const idx = Number.isInteger(obj.answer) ? Number(obj.answer) : 0;
      answer = options && options.length > 0 ? Math.max(0, Math.min(options.length - 1, idx)) : 0;
    } else if (type === "pg_kompleks") {
      const arr = Array.isArray(obj.answer)
        ? obj.answer
            .map((n) => Number(n))
            .filter((n) => Number.isInteger(n) && n >= 0 && (!options || n < options.length))
        : [0];
      answer = Array.from(new Set(arr)).sort((a, b) => a - b);
    } else if (type === "benar_salah") {
      answer = String(obj.answer || "").trim().toLowerCase() === "salah" ? "Salah" : "Benar";
    } else {
      answer = String(obj.answer ?? "").trim().slice(0, 2000);
    }

    const media = sanitizeMediaForStorage(obj.media);
    const ptsNum = Number(obj.points);
    const points = Number.isFinite(ptsNum) ? Math.max(1, Math.min(100, Math.round(ptsNum))) : 1;

    out.push({
      no: out.length + 1,
      type,
      level,
      indicator: String(obj.indicator || "").trim().slice(0, 600),
      ...(typeof obj.stimulus === "string" && obj.stimulus.trim()
        ? { stimulus: obj.stimulus.trim().slice(0, 6000) }
        : {}),
      question: questionText,
      ...(media.length > 0 ? { media } : {}),
      ...(options ? { options } : {}),
      answer,
      explanation: String(obj.explanation || "").trim().slice(0, 2000),
      points,
    });
  }
  return out;
}

function stripQuestionForStudent(q: StoredSoalQuestion) {
  return {
    no: q.no,
    type: q.type,
    level: q.level,
    indicator: q.indicator,
    ...(q.stimulus ? { stimulus: q.stimulus } : {}),
    question: q.question,
    ...(q.media && q.media.length > 0 ? { media: q.media } : {}),
    ...(q.options ? { options: q.options } : {}),
    points: q.points,
  };
}

function sanitizePacketForTeacher(p: CbtExamPacketStored) {
  const { questions, ...meta } = p;
  return {
    ...meta,
    questionCount: Array.isArray(questions) ? questions.length : Number(p.questionCount || 0),
  };
}

function isStudentAnswerProvided(
  q: StoredSoalQuestion,
  val: number | number[] | string | undefined
): boolean {
  if (val === undefined || val === null) return false;
  if (q.type === "pg") return typeof val === "number";
  if (q.type === "pg_kompleks") return Array.isArray(val) && val.length > 0;
  return String(val).trim().length > 0;
}

function checkStudentAnswerServer(
  q: StoredSoalQuestion,
  val: number | number[] | string | undefined
): boolean | null {
  if (q.type === "uraian") return null;
  if (!isStudentAnswerProvided(q, val)) return false;
  if (q.type === "pg" && typeof q.answer === "number") return val === q.answer;
  if (q.type === "pg_kompleks" && Array.isArray(q.answer) && Array.isArray(val)) {
    const a = [...q.answer].sort((x, y) => x - y);
    const b = [...new Set(val)].sort((x, y) => x - y);
    return a.length === b.length && a.every((n, i) => n === b[i]);
  }
  if (q.type === "benar_salah" || q.type === "isian") {
    return String(val).trim().toLowerCase() === String(q.answer).trim().toLowerCase();
  }
  return false;
}

function formatServerAnswerSummary(q: StoredSoalQuestion): string {
  if (q.type === "pg" && typeof q.answer === "number") {
    return `${SAFE_OPTION_LETTERS[q.answer] || ""}. ${q.options?.[q.answer] || ""}`.trim();
  }
  if (q.type === "pg_kompleks" && Array.isArray(q.answer)) {
    return q.answer.map((i) => SAFE_OPTION_LETTERS[i] || String(i + 1)).join(", ");
  }
  return String(q.answer || "");
}

function normalizeIncomingAnswers(
  raw: unknown
): Record<number, number | number[] | string> {
  const clean: Record<number, number | number[] | string> = {};
  if (!raw || typeof raw !== "object") return clean;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const no = Number.parseInt(k, 10);
    if (!Number.isFinite(no) || no < 1 || no > 500) continue;
    if (typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 10) {
      clean[no] = v;
    } else if (Array.isArray(v)) {
      clean[no] = Array.from(
        new Set(v.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n >= 0 && n < 10))
      ).sort((a, b) => a - b);
    } else if (typeof v === "string") {
      clean[no] = v.slice(0, 4000);
    }
  }
  return clean;
}

function requireStudentSession(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    res.status(401).json({ ok: false, error: "Sesi siswa tidak ditemukan. Silakan login ulang." });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!token.startsWith("pa_stu_")) {
    res.status(401).json({ ok: false, error: "Token siswa tidak valid." });
    return;
  }
  pruneStudentSessions();
  const sess = studentSessions.get(token);
  if (!sess || sess.expiresAt <= Date.now()) {
    studentSessions.delete(token);
    res.status(401).json({ ok: false, error: "Sesi ujian telah berakhir. Silakan login kembali." });
    return;
  }
  const student = loadStudents().find((s) => s.username === sess.username);
  if (!student || !student.active) {
    studentSessions.delete(token);
    res.status(403).json({
      ok: false,
      error: "Akun siswa tidak aktif atau telah dihapus. Hubungi wali kelas.",
    });
    return;
  }
  (req as express.Request & { studentRecord?: StudentStored }).studentRecord = student;
  next();
}

function pruneStudentSessions(): void {
  const now = Date.now();
  for (const [tok, sess] of studentSessions.entries()) {
    if (sess.expiresAt <= now) studentSessions.delete(tok);
  }
  while (studentSessions.size >= MAX_ACTIVE_SESSIONS) {
    const oldestKey = studentSessions.keys().next().value;
    if (!oldestKey) break;
    studentSessions.delete(oldestKey);
  }
}

function loadSoalResults(): SoalAttemptStored[] {
  return loadJsonArray<SoalAttemptStored>(SOAL_RESULTS_FILE);
}

function saveSoalResults(items: SoalAttemptStored[]): void {
  saveJsonArray(SOAL_RESULTS_FILE, items);
}

function getClientIp(req: express.Request): string {
  return req.ip || req.socket.remoteAddress || "unknown";
}

function checkRateLimit(key: string, maxFails = MAX_LOGIN_FAILS): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt <= now) return true;
  return entry.count < maxFails;
}

function recordLoginFail(key: string): void {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    entry.count += 1;
  }
  if (loginAttempts.size > 500) {
    for (const [k, v] of loginAttempts.entries()) {
      if (v.resetAt <= now) loginAttempts.delete(k);
    }
  }
}

function clearLoginFails(key: string): void {
  loginAttempts.delete(key);
}

function pruneExpiredSessions(): void {
  const now = Date.now();
  for (const [tok, sess] of localSessions.entries()) {
    if (sess.expiresAt <= now) localSessions.delete(tok);
  }
  while (localSessions.size >= MAX_ACTIVE_SESSIONS) {
    const oldestKey = localSessions.keys().next().value;
    if (!oldestKey) break;
    localSessions.delete(oldestKey);
  }
}

interface AuthCheckResult {
  ok: boolean;
  status?: number;
  error?: string;
  user?: VerifiedUser;
}

const STAFF_SYNTHETIC_SUFFIX = "@guru.lentera.local";
const STAFF_USERNAME_PATTERN = /^[a-z0-9][a-z0-9._\-]{2,39}$/;

function decodeVerifiedTokenSignInProvider(idToken: string): string {
  try {
    const parts = idToken.split(".");
    if (parts.length !== 3) return "";
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf-8")) as {
      firebase?: { sign_in_provider?: unknown };
    };
    return typeof payload?.firebase?.sign_in_provider === "string"
      ? payload.firebase.sign_in_provider
      : "";
  } catch {
    return "";
  }
}

async function verifyFirebaseIdToken(idToken: string): Promise<{
  uid: string;
  email: string;
  emailVerified: boolean;
  name: string;
  signInProvider: string;
} | null> {
  if (!FIREBASE_API_KEY || !idToken) return null;
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
        FIREBASE_API_KEY
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      users?: Array<{
        localId?: string;
        email?: string;
        emailVerified?: boolean;
        displayName?: string;
      }>;
    };
    const u = data.users?.[0];
    if (!u?.localId || !u.email) return null;
    return {
      uid: u.localId,
      email: u.email.trim().toLowerCase(),
      emailVerified: Boolean(u.emailVerified),
      name: u.displayName || u.email,
      signInProvider: decodeVerifiedTokenSignInProvider(idToken),
    };
  } catch {
    return null;
  }
}

async function verifyAuthorizedUser(req: express.Request): Promise<AuthCheckResult> {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return {
      ok: false,
      status: 401,
      error: "Sesi login tidak valid atau telah berakhir. Silakan masuk kembali.",
    };
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    return {
      ok: false,
      status: 401,
      error: "Sesi login tidak valid atau telah berakhir. Silakan masuk kembali.",
    };
  }

  // 1. Check local username/password session token first
  if (token.startsWith("pa_loc_")) {
    const session = localSessions.get(token);
    const now = Date.now();
    if (!session || session.expiresAt <= now) {
      if (session) localSessions.delete(token);
      return {
        ok: false,
        status: 401,
        error: "Sesi login telah berakhir. Silakan masuk kembali.",
      };
    }

    const users = loadLocalUsers();
    const record = users.find((u) => u.username === session.username);
    if (!record) {
      localSessions.delete(token);
      return {
        ok: false,
        status: 403,
        error: "Akun Anda telah dihapus oleh SuperAdmin.",
      };
    }
    if (!record.active) {
      localSessions.delete(token);
      return {
        ok: false,
        status: 403,
        error: "Akses akun Anda sedang dinonaktifkan oleh SuperAdmin.",
      };
    }

    return {
      ok: true,
      user: {
        uid: `local:${record.username}`,
        email: "",
        username: record.username,
        name: record.nama,
        role: record.role,
        schoolId: record.schoolId || "",
        schoolName: record.schoolName || "",
        provider: "local",
      },
    };
  }

  // 2. Otherwise verify Firebase Auth ID Token (Google Sign-In or permanent username/password account)
  const decoded = await verifyFirebaseIdToken(token);
  if (!decoded) {
    return {
      ok: false,
      status: 401,
      error: "Sesi akun tidak valid atau telah berakhir. Silakan masuk kembali.",
    };
  }

  // 2a. Permanent username/password account mapped to @guru.lentera.local (zero IAM check via caller's ID token)
  if (
    decoded.signInProvider === "password" &&
    decoded.email.endsWith(STAFF_SYNTHETIC_SUFFIX)
  ) {
    const username = decoded.email.slice(0, -STAFF_SYNTHETIC_SUFFIX.length);
    if (!STAFF_USERNAME_PATTERN.test(username)) {
      return {
        ok: false,
        status: 403,
        error: "Format akun username tidak valid.",
      };
    }
    if (!FIREBASE_PROJECT_ID || !FIRESTORE_DATABASE_ID) {
      return {
        ok: false,
        status: 503,
        error: "Database akun belum siap di server.",
      };
    }
    try {
      const staffUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        FIREBASE_PROJECT_ID
      )}/databases/${encodeURIComponent(
        FIRESTORE_DATABASE_ID
      )}/documents/staff_accounts/${encodeURIComponent(username)}`;

      const fsRes = await fetch(staffUrl, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (fsRes.status === 404) {
        return {
          ok: false,
          status: 403,
          error: "Akun username ini telah dihapus oleh Admin Sekolah atau SuperAdmin.",
        };
      }
      if (!fsRes.ok) {
        return {
          ok: false,
          status: 403,
          error: "Akses ditolak. Pastikan akun username masih terdaftar dan aktif.",
        };
      }

      const docData = (await fsRes.json()) as {
        fields?: {
          authUid?: { stringValue?: string };
          active?: { booleanValue?: boolean };
          role?: { stringValue?: string };
          nama?: { stringValue?: string };
          schoolId?: { stringValue?: string };
          schoolName?: { stringValue?: string };
        };
      };

      const storedUid = (docData.fields?.authUid?.stringValue || "").trim();
      if (storedUid && storedUid !== decoded.uid) {
        return {
          ok: false,
          status: 403,
          error: "Identitas akun tidak cocok.",
        };
      }
      if (!docData.fields?.active?.booleanValue) {
        return {
          ok: false,
          status: 403,
          error: "Akses akun Anda sedang dinonaktifkan oleh Admin Sekolah atau SuperAdmin.",
        };
      }

      const rawRole = docData.fields?.role?.stringValue;
      const role: UserRole =
        rawRole === "superadmin"
          ? "superadmin"
          : rawRole === "admin_sekolah"
            ? "admin_sekolah"
            : rawRole === "kepsek"
              ? "kepsek"
              : "guru";

      return {
        ok: true,
        user: {
          uid: decoded.uid,
          email: "",
          username,
          name: docData.fields?.nama?.stringValue || username,
          role,
          schoolId: (docData.fields?.schoolId?.stringValue || "").trim(),
          schoolName: (docData.fields?.schoolName?.stringValue || "").trim(),
          provider: "local",
          idToken: token,
        },
      };
    } catch {
      return {
        ok: false,
        status: 503,
        error: "Gagal memverifikasi status akun username Anda. Coba lagi sebentar.",
      };
    }
  }

  // 2b. Google Sign-In strictly requires verified email
  if (!decoded.emailVerified) {
    return {
      ok: false,
      status: 403,
      error: "Email Google Anda belum terverifikasi. Gunakan akun Google terverifikasi.",
    };
  }

  // Primary bootstrap SuperAdmins are always authorized (home school: SDN SUKOMORO 1)
  if (SUPER_ADMIN_EMAILS.has(decoded.email)) {
    return {
      ok: true,
      user: {
        uid: decoded.uid,
        email: decoded.email,
        name: decoded.name,
        role: "superadmin",
        schoolId: SUPER_ADMIN_SCHOOL_ID,
        schoolName: SUPER_ADMIN_SCHOOL_NAME,
        provider: "google",
        idToken: token,
      },
    };
  }

  if (!FIREBASE_PROJECT_ID || !FIRESTORE_DATABASE_ID) {
    return {
      ok: false,
      status: 503,
      error: "Database daftar guru belum siap di server.",
    };
  }

  // Check Firestore /allowed_users/{email} using the user's own Firebase ID token (zero IAM)
  try {
    const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      FIREBASE_PROJECT_ID
    )}/databases/${encodeURIComponent(
      FIRESTORE_DATABASE_ID
    )}/documents/allowed_users/${encodeURIComponent(decoded.email)}`;

    const fsRes = await fetch(docUrl, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (fsRes.status === 404) {
      return {
        ok: false,
        status: 403,
        error: "Email Google Anda belum terdaftar. Hubungi SuperAdmin sekolah untuk mendapatkan akses.",
      };
    }
    if (!fsRes.ok) {
      return {
        ok: false,
        status: 403,
        error: "Akses ditolak. Pastikan email Anda sudah didaftarkan oleh SuperAdmin.",
      };
    }

    const docData = (await fsRes.json()) as {
      fields?: {
        active?: { booleanValue?: boolean };
        role?: { stringValue?: string };
        nama?: { stringValue?: string };
        schoolId?: { stringValue?: string };
        schoolName?: { stringValue?: string };
      };
    };

    const isActive = Boolean(docData.fields?.active?.booleanValue);
    if (!isActive) {
      return {
        ok: false,
        status: 403,
        error: "Akses akun Anda sedang dinonaktifkan. Hubungi SuperAdmin atau Admin Sekolah.",
      };
    }

    const rawRole = docData.fields?.role?.stringValue;
    const role: UserRole =
      rawRole === "superadmin"
        ? "superadmin"
        : rawRole === "admin_sekolah"
          ? "admin_sekolah"
          : rawRole === "kepsek"
            ? "kepsek"
            : "guru";

    return {
      ok: true,
      user: {
        uid: decoded.uid,
        email: decoded.email,
        name: docData.fields?.nama?.stringValue || decoded.name,
        role,
        schoolId: (docData.fields?.schoolId?.stringValue || "").trim(),
        schoolName: (docData.fields?.schoolName?.stringValue || "").trim(),
        provider: "google",
        idToken: token,
      },
    };
  } catch {
    return {
      ok: false,
      status: 503,
      error: "Gagal memverifikasi status pendaftaran email Anda. Coba lagi sebentar.",
    };
  }
}

async function requireAuthorizedUser(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): Promise<void> {
  const result = await verifyAuthorizedUser(req);
  if (!result.ok || !result.user) {
    res.status(result.status || 401).json({
      ok: false,
      error: result.error || "Akses ditolak.",
    });
    return;
  }
  (req as express.Request & { authUser?: VerifiedUser }).authUser = result.user;
  next();
}

async function requireSuperAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): Promise<void> {
  const result = await verifyAuthorizedUser(req);
  if (!result.ok || !result.user) {
    res.status(result.status || 401).json({
      ok: false,
      error: result.error || "Akses ditolak.",
    });
    return;
  }
  if (result.user.role !== "superadmin") {
    res.status(403).json({
      ok: false,
      error: "Menu ini hanya dapat diakses oleh SuperAdmin.",
    });
    return;
  }
  (req as express.Request & { authUser?: VerifiedUser }).authUser = result.user;
  next();
}

async function requireAdminOrSuperAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): Promise<void> {
  const result = await verifyAuthorizedUser(req);
  if (!result.ok || !result.user) {
    res.status(result.status || 401).json({
      ok: false,
      error: result.error || "Akses ditolak.",
    });
    return;
  }
  if (result.user.role !== "superadmin" && result.user.role !== "admin_sekolah") {
    res.status(403).json({
      ok: false,
      error: "Menu ini hanya dapat diakses oleh SuperAdmin atau Admin Sekolah.",
    });
    return;
  }
  if (
    result.user.role === "admin_sekolah" &&
    (!result.user.schoolId || !SCHOOL_ID_PATTERN.test(result.user.schoolId))
  ) {
    res.status(403).json({
      ok: false,
      error: "Akun Admin Sekolah belum terhubung ke ID sekolah yang valid. Hubungi SuperAdmin.",
    });
    return;
  }
  (req as express.Request & { authUser?: VerifiedUser }).authUser = result.user;
  next();
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

type EngineCandidate =
  | { provider: "gemini"; model: string; label: string }
  | { provider: "groq"; model: string; label: string };

const ALL_CANDIDATES: EngineCandidate[] = [
  { provider: "gemini", model: "gemini-helium", label: "Gemini Helium" },
  { provider: "gemini", model: "gemini-4-hydrogen", label: "Gemini 4 Hydrogen" },
  { provider: "gemini", model: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite" },
  { provider: "gemini", model: "gemini-3-flash-preview", label: "Gemini 3 Flash Preview" },
  { provider: "gemini", model: "gemini-2.5-flash", label: "Gemini 2.5 Flash" },
  { provider: "gemini", model: "gemini-2.5-flash-lite", label: "Gemini 2.5 Flash-Lite" },
  { provider: "gemini", model: "gemini-3.1-pro-preview", label: "Gemini 3.1 Pro Preview" },
  { provider: "gemini", model: "gemini-2.5-pro", label: "Gemini 2.5 Pro" },
  { provider: "groq", model: "llama-3.3-70b-versatile", label: "Groq Llama 3.3 70B" },
  { provider: "groq", model: "llama-3.1-8b-instant", label: "Groq Llama 3.1 8B" },
];

function findCandidate(provider: "gemini" | "groq", model: string): EngineCandidate | undefined {
  return ALL_CANDIDATES.find((c) => c.provider === provider && c.model === model);
}

const ALLOWED_ENGINE_MODES = new Set<string>([
  "auto",
  "gemini_fast",
  "gemini_hydrogen",
  "gemini_lite",
  "gemini_25",
  "groq_priority",
]);

function buildEngineCandidates(
  requestedModel: string,
  overrideMode?: EngineMode
): EngineCandidate[] {
  const effectiveMode =
    overrideMode && ALLOWED_ENGINE_MODES.has(overrideMode) ? overrideMode : engineMode;
  const ordered: EngineCandidate[] = [];
  const pushUnique = (item?: EngineCandidate) => {
    if (!item) return;
    if (!ordered.some((c) => c.provider === item.provider && c.model === item.model)) {
      ordered.push(item);
    }
  };

  if (requestedModel.includes(":")) {
    const [rawProvider, rawModel] = requestedModel.split(":");
    if (rawProvider === "gemini" || rawProvider === "groq") {
      pushUnique(findCandidate(rawProvider, rawModel));
    }
  }

  const priorityOrder: string[] = (() => {
    switch (effectiveMode) {
      case "gemini_hydrogen":
        return [
          "gemini:gemini-4-hydrogen",
          "gemini:gemini-helium",
          "gemini:gemini-3.5-flash-lite",
          "gemini:gemini-3-flash-preview",
          "gemini:gemini-2.5-flash",
          "gemini:gemini-2.5-flash-lite",
          "groq:llama-3.3-70b-versatile",
          "groq:llama-3.1-8b-instant",
        ];
      case "gemini_lite":
        return [
          "gemini:gemini-3.5-flash-lite",
          "gemini:gemini-2.5-flash-lite",
          "gemini:gemini-helium",
          "gemini:gemini-2.5-flash",
          "gemini:gemini-4-hydrogen",
          "gemini:gemini-3-flash-preview",
          "groq:llama-3.1-8b-instant",
          "groq:llama-3.3-70b-versatile",
        ];
      case "gemini_25":
        return [
          "gemini:gemini-2.5-flash",
          "gemini:gemini-2.5-flash-lite",
          "gemini:gemini-helium",
          "gemini:gemini-3.5-flash-lite",
          "gemini:gemini-4-hydrogen",
          "gemini:gemini-3-flash-preview",
          "groq:llama-3.3-70b-versatile",
          "groq:llama-3.1-8b-instant",
        ];
      case "groq_priority":
        return [
          "groq:llama-3.3-70b-versatile",
          "groq:llama-3.1-8b-instant",
          "gemini:gemini-helium",
          "gemini:gemini-3.5-flash-lite",
          "gemini:gemini-4-hydrogen",
          "gemini:gemini-2.5-flash",
          "gemini:gemini-2.5-flash-lite",
          "gemini:gemini-3-flash-preview",
        ];
      default:
        return [
          "gemini:gemini-helium",
          "gemini:gemini-3.5-flash-lite",
          "gemini:gemini-4-hydrogen",
          "gemini:gemini-3-flash-preview",
          "gemini:gemini-2.5-flash",
          "gemini:gemini-2.5-flash-lite",
          "groq:llama-3.3-70b-versatile",
          "groq:llama-3.1-8b-instant",
        ];
    }
  })();

  for (const key of priorityOrder) {
    const [prov, mod] = key.split(":");
    pushUnique(findCandidate(prov as "gemini" | "groq", mod));
  }

  return ordered.filter((c) => {
    if (c.provider === "gemini") return Boolean(ai);
    return Boolean(GROQ_API_KEY);
  });
}

async function fetchStoredEngineMode(idToken?: string): Promise<EngineMode | undefined> {
  if (!idToken || !FIREBASE_PROJECT_ID || !FIRESTORE_DATABASE_ID) return undefined;
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      FIREBASE_PROJECT_ID
    )}/databases/${encodeURIComponent(FIRESTORE_DATABASE_ID)}/documents/app_settings/ai`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (!res.ok) return undefined;
    const data = (await res.json()) as {
      fields?: { engineMode?: { stringValue?: string } };
    };
    const mode = data.fields?.engineMode?.stringValue;
    if (mode && ALLOWED_ENGINE_MODES.has(mode)) {
      engineMode = mode as EngineMode;
      return engineMode;
    }
    return undefined;
  } catch {
    return undefined;
  }
}

async function callGemini(
  model: string,
  prompt: string,
  systemInstruction: string,
  schoolId?: string
): Promise<string> {
  const { client } = getGeminiClientForSchool(schoolId);
  if (!client) {
    throw new Error("Layanan AI Gemini belum aktif di server.");
  }
  const interaction = await client.interactions.create({
    model,
    input: prompt,
    system_instruction: systemInstruction,
    store: false,
  });
  const text = interaction.output_text?.trim() || "";
  if (!text) {
    throw new Error("Model AI mengembalikan respons kosong.");
  }
  return text;
}

async function callGroq(
  model: string,
  prompt: string,
  systemInstruction: string,
  schoolId?: string
): Promise<string> {
  const groqKey = getGroqKeyForSchool(schoolId);
  if (!groqKey) {
    throw new Error("Mesin Groq cadangan belum aktif di server.");
  }
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${groqKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: systemInstruction },
        { role: "user", content: prompt },
      ],
      temperature: 0.4,
    }),
  });
  if (!response.ok) {
    const errBody = await response.text().catch(() => "");
    throw new Error(`Groq HTTP ${response.status}: ${errBody.slice(0, 180)}`);
  }
  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content?.trim() || "";
  if (!text) {
    throw new Error("Mesin Groq mengembalikan respons kosong.");
  }
  return text;
}

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});
app.use("/api", (_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});
app.use(express.json({ limit: "8mb" }));

// Serve permanently stored GLB models cleanly (both uploaded & GitHub-added inside public/models/)
function ensureModelsDir(): void {
  if (!fs.existsSync(MODELS_DIR)) {
    fs.mkdirSync(MODELS_DIR, { recursive: true });
  }
}
ensureModelsDir();
app.use(
  "/models",
  express.static(MODELS_DIR, {
    index: false,
    dotfiles: "deny",
    maxAge: "7d",
    setHeaders: (res, filePath) => {
      if (filePath.toLowerCase().endsWith(".glb")) {
        res.setHeader("Content-Type", "model/gltf-binary");
      }
      res.setHeader("X-Content-Type-Options", "nosniff");
    },
  })
);
if (fs.existsSync(VIDEOS_DIR)) {
  app.use(
    "/video",
    express.static(VIDEOS_DIR, {
      index: false,
      dotfiles: "deny",
      maxAge: "7d",
      setHeaders: (res, filePath) => {
        if (filePath.toLowerCase().endsWith(".mp4")) {
          res.setHeader("Content-Type", "video/mp4");
        }
        res.setHeader("X-Content-Type-Options", "nosniff");
      },
    })
  );
}
if (fs.existsSync(AUDIO_DIR)) {
  app.use(
    "/audio",
    express.static(AUDIO_DIR, {
      index: false,
      dotfiles: "deny",
      maxAge: "1h",
      setHeaders: (res, filePath) => {
        if (filePath.toLowerCase().endsWith(".mp3")) {
          res.setHeader("Content-Type", "audio/mpeg");
        }
        res.setHeader("X-Content-Type-Options", "nosniff");
      },
    })
  );
}

function sanitizeGlbFileName(rawName: string): string {
  const base = path.basename(String(rawName || "model.glb")).replace(/[^a-zA-Z0-9._-]/g, "_");
  const withoutExt = base.replace(/\.glb$/i, "").replace(/_+/g, "_").replace(/^\.+/, "").slice(0, 72) || "model";
  return `${withoutExt}.glb`;
}

function isSafeHttpsUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === "https:";
  } catch {
    return false;
  }
}

function normalizeKelasList(raw: unknown, fallback: number[]): number[] {
  if (!Array.isArray(raw)) return fallback;
  const nums = Array.from(
    new Set(
      raw
        .map((n) => Number.parseInt(String(n), 10))
        .filter((n) => Number.isInteger(n) && n >= 1 && n <= 6)
    )
  ).sort((a, b) => a - b);
  return nums.length > 0 ? nums : fallback;
}

function sanitizeModelParts(raw: unknown): ModelPartInfo[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: ModelPartInfo[] = [];
  const seen = new Set<string>();
  for (const item of raw.slice(0, 24)) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const key = String(obj.key || "").trim().slice(0, 60);
    const label = String(obj.label || "").trim().slice(0, 80);
    const summary = String(obj.summary || "").trim().slice(0, 520);
    const role = typeof obj.role === "string" ? obj.role.trim().slice(0, 60) : "";
    const funFact = typeof obj.funFact === "string" ? obj.funFact.trim().slice(0, 320) : "";
    let anchor: [number, number, number] | undefined;
    if (Array.isArray(obj.anchor) && obj.anchor.length === 3) {
      const nums = obj.anchor.map((v) => Number(v));
      if (nums.every((n) => Number.isFinite(n) && Math.abs(n) <= 20)) {
        anchor = [
          Math.round(nums[0] * 10000) / 10000,
          Math.round(nums[1] * 10000) / 10000,
          Math.round(nums[2] * 10000) / 10000,
        ];
      }
    }
    if (!key || !label || (!summary && !anchor)) continue;
    const lowerKey = key.toLowerCase();
    if (seen.has(lowerKey)) continue;
    seen.add(lowerKey);
    out.push({
      key,
      label,
      ...(role ? { role } : {}),
      summary: summary || "Penjelasan bagian ini belum diisi. Klik Edit untuk melengkapi.",
      ...(funFact ? { funFact } : {}),
      ...(anchor ? { anchor } : {}),
    });
  }
  return out.length > 0 ? out : undefined;
}

function extractGlbIndonesianParts(filePath: string): ModelPartInfo[] {
  try {
    const fd = fs.openSync(filePath, "r");
    const header = Buffer.alloc(20);
    const readHead = fs.readSync(fd, header, 0, 20, 0);
    if (readHead < 20 || header.readUInt32LE(0) !== 0x46546c67) {
      fs.closeSync(fd);
      return [];
    }
    const jsonLen = header.readUInt32LE(12);
    if (jsonLen <= 0 || jsonLen > 5 * 1024 * 1024) {
      fs.closeSync(fd);
      return [];
    }
    const jsonBuf = Buffer.alloc(jsonLen);
    fs.readSync(fd, jsonBuf, 0, jsonLen, 20);
    fs.closeSync(fd);

    const parsed = JSON.parse(jsonBuf.toString("utf8")) as {
      nodes?: Array<{ name?: string }>;
      materials?: Array<{ name?: string }>;
    };
    const found: ModelPartInfo[] = [];
    const seenKeys = new Set<string>();
    const rawNames = [
      ...(parsed.nodes || []).map((n) => n.name || ""),
      ...(parsed.materials || []).map((m) => m.name || ""),
    ];
    for (const nm of rawNames) {
      const matched = matchIndonesianPart(nm);
      if (matched && !seenKeys.has(matched.key)) {
        seenKeys.add(matched.key);
        found.push(matched);
      }
      if (found.length >= 20) break;
    }
    return found;
  } catch {
    return [];
  }
}

function loadSyncedCustomModels(): CustomModelRecord[] {
  ensureModelsDir();
  const stored = loadJsonArray<CustomModelRecord>(CUSTOM_MODELS_FILE);
  const diskFiles = new Set<string>();
  const fileSizes = new Map<string, number>();

  try {
    for (const entry of fs.readdirSync(MODELS_DIR, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.toLowerCase().endsWith(".glb")) continue;
      const safeName = path.basename(entry.name);
      diskFiles.add(safeName);
      try {
        fileSizes.set(safeName, fs.statSync(path.join(MODELS_DIR, safeName)).size);
      } catch {
        // ignore stat errors
      }
    }
  } catch {
    // ignore readdir errors
  }

  const TOPIC_ORDER = new Map<string, number>([
    ["Tubuh Manusia", 1],
    ["Hewan & Tumbuhan", 2],
    ["Bumi & Antariksa", 3],
    ["Energi, Listrik & Magnet", 4],
  ]);

  // Large/remote 3D models hosted in the user's public GitHub repo via CORS raw URL
  const GITHUB_LARGE_MODELS: Array<{ fileName: string; sizeBytes: number }> = [
    { fileName: "Gerhana_Matahari_Total.glb", sizeBytes: 503036 },
    { fileName: "Sisterm pernafasan manusia.glb", sizeBytes: 6716748 },
    { fileName: "anatomi_ikan_serta_fungsinya.glb", sizeBytes: 16354696 },
    { fileName: "anatomi_mata_eye_anatomy.glb", sizeBytes: 2299080 },
    { fileName: "anatomi_telinga_ear_anatomy.glb", sizeBytes: 3442076 },
    { fileName: "anatomy_of_a_flower.glb", sizeBytes: 1727468 },
    { fileName: "angklung.glb", sizeBytes: 3585408 },
    { fileName: "anklung_java.glb", sizeBytes: 87004 },
    { fileName: "bangun_ruang_balok.glb", sizeBytes: 439340 },
    { fileName: "beating-heart (1).glb", sizeBytes: 5505596 },
    { fileName: "bounce pass basket lapangan.glb", sizeBytes: 1454116 },
    { fileName: "brain_project.glb", sizeBytes: 3178164 },
    { fileName: "chest pass basket lapangan.glb", sizeBytes: 1452516 },
    { fileName: "dribel basket lapangan.glb", sizeBytes: 1236552 },
    { fileName: "electric_circuit.glb", sizeBytes: 3014408 },
    { fileName: "erupsi_gunung_berapi.glb", sizeBytes: 5021760 },
    { fileName: "fase_bulan.glb", sizeBytes: 1166844 },
    { fileName: "gamelan_jawa.glb", sizeBytes: 14875512 },
    { fileName: "gerhana_bulan.glb", sizeBytes: 6277744 },
    { fileName: "gerhana_bulan_total_by_agung_surya.glb", sizeBytes: 2136996 },
    { fileName: "gigi_manusia_zick.glb", sizeBytes: 2374220 },
    { fileName: "heading bola sepak lapangan.glb", sizeBytes: 1376328 },
    { fileName: "heading bola sepak penjelasan.glb", sizeBytes: 3088928 },
    { fileName: "holy_kaaba_-_mecca_-_low_poly.glb", sizeBytes: 2917816 },
    { fileName: "layers_of_the_earth.glb", sizeBytes: 4422084 },
    { fileName: "life_cycle_of_a_butterfly.glb", sizeBytes: 4238340 },
    { fileName: "life_cycle_of_a_frog.glb", sizeBytes: 5401004 },
    { fileName: "limas_alas_segiempat.glb", sizeBytes: 550440 },
    { fileName: "lob badminton penjelasan.glb", sizeBytes: 3039204 },
    { fileName: "low-poly_3d_abacussempoa.glb", sizeBytes: 152588 },
    { fileName: "magnets_attracting_field.glb", sizeBytes: 1040288 },
    { fileName: "matematika.glb", sizeBytes: 70224 },
    { fileName: "menghentikan bola sepak lapangan.glb", sizeBytes: 1377456 },
    { fileName: "menghentikan bola sepak penjelasan.glb", sizeBytes: 3089396 },
    { fileName: "mengoper bola sepak lapangan.glb", sizeBytes: 1379028 },
    { fileName: "mengoper bola sepak penjelasan.glb", sizeBytes: 3067548 },
    { fileName: "monumen_nasional__monas.glb", sizeBytes: 354680 },
    { fileName: "mosque.glb", sizeBytes: 6873940 },
    { fileName: "muslim_prayer_islam_salah.glb", sizeBytes: 9292348 },
    { fileName: "organ_tubuh-sistem_pencernaan.glb", sizeBytes: 1926036 },
    { fileName: "overhead pass basket lapangan.glb", sizeBytes: 1455376 },
    { fileName: "overhead pass basket penjelasan.glb", sizeBytes: 3536688 },
    { fileName: "paru-paru.glb", sizeBytes: 2629800 },
    { fileName: "passing atas voli lapangan.glb", sizeBytes: 1753572 },
    { fileName: "passing atas voli penjelasan.glb", sizeBytes: 4694156 },
    { fileName: "passing bawah voli lapangan.glb", sizeBytes: 1256048 },
    { fileName: "passing bawah voli penjelasan.glb", sizeBytes: 2565112 },
    { fileName: "pizza.glb", sizeBytes: 14268584 },
    { fileName: "retro_soroban_-_japanese_abacus.glb", sizeBytes: 352960 },
    { fileName: "rumah_gadang_sumatra_barat_indonesia.glb", sizeBytes: 845360 },
    { fileName: "sasando.glb", sizeBytes: 3403320 },
    { fileName: "scales.glb", sizeBytes: 1289112 },
    { fileName: "servis atas voli lapangan.glb", sizeBytes: 1502632 },
    { fileName: "servis atas voli penjelasan.glb", sizeBytes: 3883976 },
    { fileName: "servis bawah voli lapangan.glb", sizeBytes: 1502632 },
    { fileName: "servis bawah voli penjelasan.glb", sizeBytes: 3903692 },
    { fileName: "servis panjang badminton penjelasan.glb", sizeBytes: 2937420 },
    { fileName: "servis pendek badminton penjelasan.glb", sizeBytes: 2814876 },
    { fileName: "shooting basket lapangan.glb", sizeBytes: 1639212 },
    { fileName: "shooting basket penjelasan.glb", sizeBytes: 3696444 },
    { fileName: "shooting bola sepak lapangan.glb", sizeBytes: 1415420 },
    { fileName: "shooting bola sepak penjelasan.glb", sizeBytes: 3045436 },
    { fileName: "skeleton.glb", sizeBytes: 8121632 },
    { fileName: "smash badminton penjelasan.glb", sizeBytes: 3026816 },
    { fileName: "struktur_lapisan_bumi.glb", sizeBytes: 3161528 },
    { fileName: "tata_surya.glb", sizeBytes: 6788632 },
    { fileName: "turbin_angin.glb", sizeBytes: 181320 },
    { fileName: "water_cycle.glb", sizeBytes: 13555376 },
    { fileName: "watermill.glb", sizeBytes: 13461424 },
    { fileName: "wind_turbine.glb", sizeBytes: 5377028 },
    { fileName: "ww1_vintage_compass.glb", sizeBytes: 4639296 },
    { fileName: "bounce pass basket penjelasan.glb", sizeBytes: 3539088 },
    { fileName: "chest pass basket penjelasan.glb", sizeBytes: 3535804 },
    { fileName: "dribel basket penjelasan.glb", sizeBytes: 1958152 },
  ];
  const activeGhFileSet = new Set(GITHUB_LARGE_MODELS.map((g) => g.fileName));

  // Keep active link records + local records whose file still exists
  const validStored: CustomModelRecord[] = [];
  const knownFileNames = new Set<string>();
  let changed = false;
  for (const item of stored) {
    if (item.source === "link") {
      if (item.id.startsWith("mdl_gh_") && !activeGhFileSet.has(item.fileName)) {
        changed = true;
        continue;
      }
      if (isSafeHttpsUrl(item.url)) validStored.push(item);
      else changed = true;
      continue;
    }
    const safeName = path.basename(item.fileName || "");
    if (diskFiles.has(safeName)) {
      knownFileNames.add(safeName);
      const curated = CURATED_MODEL_CATALOG[safeName];
      let nextTitle = item.title;
      let nextMapel = item.mapel;
      let nextKelasList = item.kelasList;
      let nextDescription = item.description;
      let nextFunFact = item.funFact;
      let nextTopic = item.topic;
      if (curated && item.id.startsWith("mdl_dir_") && !item.userEdited) {
        if (nextTitle === "Sisterm Pernafasan Manusia" || !nextTopic || (item.mapel !== curated.mapel && curated.topic === nextTopic)) {
          nextTitle = curated.title;
          nextMapel = curated.mapel;
          nextKelasList = curated.kelasList;
          nextDescription = curated.description;
          nextFunFact = curated.funFact;
          changed = true;
        }
      }
      if (!nextTopic && curated?.topic && !item.userEdited) {
        nextTopic = curated.topic;
        nextMapel = curated.mapel;
        nextKelasList = curated.kelasList;
        changed = true;
      }
      let nextParts = item.parts;
      const needsBrainRefresh =
        safeName === "brain_project.glb" &&
        !item.userEdited &&
        Boolean(nextParts?.some((p) => p.key === "brain_part_01"));
      if (
        curated?.parts &&
        curated.parts.length > 0 &&
        item.id.startsWith("mdl_dir_") &&
        !item.userEdited &&
        (!nextParts || nextParts.length === 0 || !item.topic || needsBrainRefresh)
      ) {
        nextParts = curated.parts;
        nextDescription = curated.description;
        nextMapel = curated.mapel;
        nextKelasList = curated.kelasList;
        changed = true;
      } else if (!item.userEdited && (!nextParts || nextParts.length === 0)) {
        const autoParts = extractGlbIndonesianParts(path.join(MODELS_DIR, safeName));
        if (autoParts.length > 0) {
          nextParts = autoParts;
          changed = true;
        }
      }
      validStored.push({
        ...item,
        title: nextTitle,
        mapel: nextMapel,
        kelasList: nextKelasList,
        description: nextDescription,
        ...(nextFunFact ? { funFact: nextFunFact } : {}),
        fileName: safeName,
        url: `/models/${encodeURIComponent(safeName)}`,
        sizeBytes: fileSizes.get(safeName) ?? item.sizeBytes,
        ...(nextTopic ? { topic: nextTopic } : {}),
        ...(nextParts && nextParts.length > 0 ? { parts: nextParts } : {}),
      });
    } else {
      changed = true;
    }
  }

  // Auto-discover any .glb files dropped directly into public/models/ (e.g. via GitHub)
  for (const fileName of Array.from(diskFiles).sort((a, b) => a.localeCompare(b))) {
    if (knownFileNames.has(fileName)) continue;
    const suggested = suggestModelMeta(fileName);
    const autoParts =
      suggested.parts && suggested.parts.length > 0
        ? suggested.parts
        : extractGlbIndonesianParts(path.join(MODELS_DIR, fileName));
    const created: CustomModelRecord = {
      id: `mdl_dir_${crypto.createHash("sha1").update(fileName).digest("hex").slice(0, 12)}`,
      title: suggested.title,
      fileName,
      url: `/models/${encodeURIComponent(fileName)}`,
      source: "folder",
      mapel: suggested.mapel,
      ...(suggested.topic ? { topic: suggested.topic } : {}),
      kelasList: suggested.kelasList,
      description: suggested.description,
      funFact: suggested.funFact,
      ...(autoParts.length > 0 ? { parts: autoParts } : {}),
      sizeBytes: fileSizes.get(fileName),
      createdAt: new Date().toLocaleDateString("id-ID"),
    };
    validStored.push(created);
    changed = true;
  }

  const existingFiles = new Set(validStored.map((m) => path.basename(m.fileName || "")));
  for (const gh of GITHUB_LARGE_MODELS) {
    if (existingFiles.has(gh.fileName)) continue;
    const suggested = suggestModelMeta(gh.fileName);
    validStored.push({
      id: `mdl_gh_${crypto.createHash("sha1").update(gh.fileName).digest("hex").slice(0, 12)}`,
      title: suggested.title,
      fileName: gh.fileName,
      url: `https://raw.githubusercontent.com/miniempus999/Lentera-Guru/main/public/models/${encodeURIComponent(gh.fileName)}`,
      source: "link",
      mapel: suggested.mapel,
      ...(suggested.topic ? { topic: suggested.topic } : {}),
      kelasList: suggested.kelasList,
      description: suggested.description,
      funFact: suggested.funFact,
      ...(suggested.parts && suggested.parts.length > 0 ? { parts: suggested.parts } : {}),
      sizeBytes: gh.sizeBytes,
      createdAt: new Date().toLocaleDateString("id-ID"),
    });
    changed = true;
  }

  // Tidy legacy duplicate suffixes on the 3 surviving textured models
  const LEGACY_TITLE_CLEANUP: Record<string, string> = {
    "Sistem Pernapasan Manusia (Bertekstur)": "Sistem Pernapasan Manusia",
    "Sistem Peredaran Darah (Bertekstur)": "Sistem Peredaran Darah Manusia",
    "Gerhana Bulan (Model Detail)": "Gerhana Bulan",
  };
  for (const m of validStored) {
    const clean = LEGACY_TITLE_CLEANUP[m.title];
    if (clean) {
      m.title = clean;
      changed = true;
    }
  }

  validStored.sort((a, b) => {
    const ta = TOPIC_ORDER.get(a.topic || "") ?? 99;
    const tb = TOPIC_ORDER.get(b.topic || "") ?? 99;
    if (ta !== tb) return ta - tb;
    return a.title.localeCompare(b.title, "id");
  });

  if (changed) {
    saveJsonArray(CUSTOM_MODELS_FILE, validStored);
  }
  return validStored;
}

// Public server configuration (no secrets, no PII)
app.get("/api/config", (_req, res) => {
  res.json({
    ok: true,
    engineMode,
    aiConfigured: {
      gemini: Boolean(ai),
      groq: Boolean(GROQ_API_KEY),
      tts: Boolean(audioAiDefault) || schoolAudioAiClients.size > 0,
    },
  });
});

// Live GitHub catalog discovery cache (10 min TTL) so newly uploaded .glb/.mp4 files appear for all schools automatically
const GITHUB_REPO_OWNER = "miniempus999";
const GITHUB_REPO_NAME = "Lentera-Guru";
const GITHUB_REPO_BRANCH = "main";
const GITHUB_SYNC_TTL_MS = 10 * 60 * 1000;

interface GithubMediaEntry {
  fileName: string;
  sizeBytes: number;
  dir: string;
}

const GITHUB_CURATED_VIDEOS: GithubMediaEntry[] = [
  { fileName: "bounce pass basket 3D.mp4", sizeBytes: 716289, dir: "public/video" },
  { fileName: "chest pass basket 3D.mp4", sizeBytes: 688379, dir: "public/video" },
  { fileName: "dribel basket 3D.mp4", sizeBytes: 875310, dir: "public/video" },
  { fileName: "heading bola sepak 3D.mp4", sizeBytes: 1479929, dir: "public/video" },
  { fileName: "menghentikan bola sepak 3D.mp4", sizeBytes: 1387143, dir: "public/video" },
  { fileName: "mengoper bola sepak 3D.mp4", sizeBytes: 1562689, dir: "public/video" },
  { fileName: "overhead pass basket 3D.mp4", sizeBytes: 709107, dir: "public/video" },
  { fileName: "passing atas voli 3D.mp4", sizeBytes: 1125936, dir: "public/video" },
  { fileName: "passing bawah voli 3D.mp4", sizeBytes: 1476668, dir: "public/video" },
  { fileName: "servis atas voli 3D.mp4", sizeBytes: 1150194, dir: "public/video" },
  { fileName: "servis bawah voli 3D.mp4", sizeBytes: 1187656, dir: "public/video" },
  { fileName: "shooting basket 3D.mp4", sizeBytes: 686841, dir: "public/video" },
  { fileName: "shooting bola sepak 3D.mp4", sizeBytes: 1792282, dir: "public/video" },
];

let githubModelsCache: { fetchedAt: number; entries: GithubMediaEntry[] } = {
  fetchedAt: 0,
  entries: [],
};
let githubVideosCache: { fetchedAt: number; entries: GithubMediaEntry[] } = {
  fetchedAt: 0,
  entries: [...GITHUB_CURATED_VIDEOS],
};

function isDuplicateCopyFileName(fileName: string): boolean {
  return /\s*\(\d+\)\.(glb|mp4)$/i.test(fileName);
}

function buildGithubRawUrl(dir: string, fileName: string): string {
  return `https://raw.githubusercontent.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/${GITHUB_REPO_BRANCH}/${dir}/${encodeURIComponent(fileName)}`;
}

function formatVideoTitle(fileName: string): string {
  return fileName
    .replace(/\.mp4$/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .replace(/\b3d\b/gi, "3D");
}

function detectPjokCaborServer(text: string): "bola_basket" | "bulu_tangkis" | "bola_voli" | "sepak_bola" | null {
  const lower = text.toLowerCase();
  if (
    /\bbasket\b|basketball|drib(?:el|ble)|lay.?up|chest.?pass|bounce.?pass|overhead.?pass|shooting.?basket|slam.?dunk/.test(
      lower
    )
  ) {
    return "bola_basket";
  }
  if (/badminton|bulu.?tangkis|\blob\b|raket|servis.?(panjang|pendek)/.test(lower)) {
    return "bulu_tangkis";
  }
  if (/\bvoli\b|volley|volleyball|spike|passing.?(bawah|atas)|servis.?(atas|bawah)|blocking.?voli/.test(lower)) {
    return "bola_voli";
  }
  if (
    /sepak.?bola|bola.?sepak|soccer|football|futsal|kiper|goalkeep|penalti|sundul|heading|tendang.?bola|menghentikan.?bola|mengoper.?bola/.test(
      lower
    )
  ) {
    return "sepak_bola";
  }
  return null;
}

async function fetchGithubDirListing(dir: string, ext: ".glb" | ".mp4"): Promise<GithubMediaEntry[] | null> {
  try {
    const res = await fetch(
      `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/contents/${dir}?ref=${GITHUB_REPO_BRANCH}`,
      {
        headers: {
          "User-Agent": "Lentera-Guru-Media-Sync",
          Accept: "application/vnd.github+json",
        },
        signal: AbortSignal.timeout(6000),
      }
    );
    if (!res.ok) return null;
    const raw = (await res.json()) as unknown;
    if (!Array.isArray(raw)) return null;
    const out: GithubMediaEntry[] = [];
    for (const item of raw) {
      if (!item || typeof item !== "object") continue;
      const rec = item as { type?: unknown; name?: unknown; size?: unknown };
      if (rec.type !== "file" || typeof rec.name !== "string") continue;
      const name = path.basename(rec.name.trim());
      if (!name || !name.toLowerCase().endsWith(ext)) continue;
      if (name === "water_cycle (1).glb") continue;
      if (ext === ".mp4" && isDuplicateCopyFileName(name)) continue;
      out.push({
        fileName: name,
        sizeBytes: typeof rec.size === "number" && rec.size >= 0 ? rec.size : 0,
        dir,
      });
    }
    return out;
  } catch {
    return null;
  }
}

async function getDiscoveredGithubModels(): Promise<GithubMediaEntry[]> {
  if (Date.now() - githubModelsCache.fetchedAt < GITHUB_SYNC_TTL_MS) {
    return githubModelsCache.entries;
  }
  const listing = await fetchGithubDirListing("public/models", ".glb");
  githubModelsCache = {
    fetchedAt: Date.now(),
    entries: listing ?? githubModelsCache.entries,
  };
  return githubModelsCache.entries;
}

async function getDiscoveredGithubVideos(): Promise<GithubMediaEntry[]> {
  if (Date.now() - githubVideosCache.fetchedAt < GITHUB_SYNC_TTL_MS && githubVideosCache.entries.length > 0) {
    return githubVideosCache.entries;
  }
  const [videoDir, videosDir] = await Promise.all([
    fetchGithubDirListing("public/video", ".mp4"),
    fetchGithubDirListing("public/videos", ".mp4"),
  ]);
  const merged = new Map<string, GithubMediaEntry>();
  for (const base of GITHUB_CURATED_VIDEOS) {
    merged.set(base.fileName.toLowerCase(), base);
  }
  for (const live of [...(videoDir || []), ...(videosDir || [])]) {
    merged.set(live.fileName.toLowerCase(), live);
  }
  const list = Array.from(merged.values()).sort((a, b) => a.fileName.localeCompare(b.fileName, "id"));
  githubVideosCache = {
    fetchedAt: Date.now(),
    entries: list,
  };
  return list;
}

// List permanently stored & auto-discovered 3D GLB models (synced with GitHub public/models/)
app.get("/api/models", async (_req, res) => {
  const models = loadSyncedCustomModels();
  const existingFiles = new Set(models.map((m) => path.basename(m.fileName || "").toLowerCase()));
  const remoteEntries = await getDiscoveredGithubModels();
  const merged: CustomModelRecord[] = [...models];

  for (const entry of remoteEntries) {
    const lower = entry.fileName.toLowerCase();
    if (existingFiles.has(lower) || isDuplicateCopyFileName(entry.fileName)) continue;
    const suggested = suggestModelMeta(entry.fileName);
    merged.push({
      id: `mdl_gh_${crypto.createHash("sha1").update(entry.fileName).digest("hex").slice(0, 12)}`,
      title: suggested.title,
      fileName: entry.fileName,
      url: buildGithubRawUrl(entry.dir, entry.fileName),
      source: "link",
      mapel: suggested.mapel,
      ...(suggested.topic ? { topic: suggested.topic } : {}),
      kelasList: suggested.kelasList,
      description: suggested.description,
      funFact: suggested.funFact,
      ...(suggested.parts && suggested.parts.length > 0 ? { parts: suggested.parts } : {}),
      sizeBytes: entry.sizeBytes,
      createdAt: new Date().toLocaleDateString("id-ID"),
    });
    existingFiles.add(lower);
  }

  res.json({ ok: true, models: merged });
});

// List PJOK 3D MP4 videos (prefers local public/video/ files, falls back to GitHub repo entries)
app.get("/api/pjok/videos", async (_req, res) => {
  const seen = new Set<string>();
  const videos: Array<{
    id: string;
    cabor: "bola_basket" | "bulu_tangkis" | "bola_voli" | "sepak_bola";
    fileName: string;
    title: string;
    url: string;
    sizeBytes: number;
    description: string;
  }> = [];

  if (fs.existsSync(VIDEOS_DIR)) {
    try {
      const localFiles = fs.readdirSync(VIDEOS_DIR);
      for (const rawName of localFiles) {
        const name = path.basename(rawName);
        if (!name.toLowerCase().endsWith(".mp4") || isDuplicateCopyFileName(name)) continue;
        const cabor = detectPjokCaborServer(name);
        if (!cabor) continue;
        const stat = fs.statSync(path.join(VIDEOS_DIR, name));
        if (!stat.isFile()) continue;
        const lower = name.toLowerCase();
        seen.add(lower);
        videos.push({
          id: `vid_loc_${crypto.createHash("sha1").update(name).digest("hex").slice(0, 12)}`,
          cabor,
          fileName: name,
          title: formatVideoTitle(name),
          url: `/video/${encodeURIComponent(name)}`,
          sizeBytes: stat.size,
          description: `Video 3D teknik ${formatVideoTitle(name)} untuk pembelajaran PJOK semua sekolah.`,
        });
      }
    } catch {
      // Ignore local directory read errors and continue with remote entries
    }
  }

  const entries = await getDiscoveredGithubVideos();
  for (const entry of entries) {
    const lower = entry.fileName.toLowerCase();
    if (seen.has(lower)) continue;
    const cabor = detectPjokCaborServer(entry.fileName);
    if (!cabor) continue;
    seen.add(lower);
    videos.push({
      id: `vid_gh_${crypto.createHash("sha1").update(entry.fileName).digest("hex").slice(0, 12)}`,
      cabor,
      fileName: entry.fileName,
      title: formatVideoTitle(entry.fileName),
      url: buildGithubRawUrl(entry.dir, entry.fileName),
      sizeBytes: entry.sizeBytes,
      description: `Video 3D teknik ${formatVideoTitle(entry.fileName)} untuk pembelajaran PJOK semua sekolah.`,
    });
  }

  videos.sort((a, b) => a.title.localeCompare(b.title));
  res.json({ ok: true, videos });
});

// Upload a binary GLB file directly into public/models/ (persistent across refreshes & ready for GitHub sync)
app.post(
  "/api/models/upload",
  requireAuthorizedUser,
  express.raw({
    type: ["application/octet-stream", "model/gltf-binary"],
    limit: `${Math.ceil(MAX_GLB_BYTES / (1024 * 1024))}mb`,
  }),
  (req, res) => {
    const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
    const rawBuffer = req.body;
    if (!Buffer.isBuffer(rawBuffer) || rawBuffer.length < 12) {
      res.status(400).json({ ok: false, error: "File model 3D kosong atau tidak valid." });
      return;
    }
    if (rawBuffer.length > MAX_GLB_BYTES) {
      res.status(413).json({
        ok: false,
        error: "Ukuran file GLB terlalu besar (maksimal 35 MB).",
      });
      return;
    }
    // Verify GLB binary magic header: ASCII "glTF" (0x46546C67 LE)
    const magic = rawBuffer.readUInt32LE(0);
    if (magic !== 0x46546c67) {
      res.status(400).json({
        ok: false,
        error: "Format file tidak valid. Pastikan file adalah format biner .glb yang benar.",
      });
      return;
    }

    const headerName = String(req.headers["x-model-filename"] || "model.glb");
    let decodedName = headerName;
    try {
      decodedName = decodeURIComponent(headerName);
    } catch {
      decodedName = headerName;
    }
    const baseCleanName = sanitizeGlbFileName(decodedName);
    ensureModelsDir();

    // Ensure unique filename without overwriting existing models
    let finalName = baseCleanName;
    let counter = 1;
    while (fs.existsSync(path.join(MODELS_DIR, finalName))) {
      const stem = baseCleanName.replace(/\.glb$/i, "");
      finalName = `${stem}_${counter}.glb`;
      counter += 1;
    }

    const targetPath = path.join(MODELS_DIR, finalName);
    if (path.dirname(targetPath) !== MODELS_DIR) {
      res.status(400).json({ ok: false, error: "Nama file tidak diizinkan." });
      return;
    }
    fs.writeFileSync(targetPath, rawBuffer);

    const suggested = suggestModelMeta(decodedName);
    const autoParts = extractGlbIndonesianParts(targetPath);
    const record: CustomModelRecord = {
      id: `mdl_${Date.now()}_${crypto.randomInt(100, 999)}`,
      title: suggested.title,
      fileName: finalName,
      url: `/models/${encodeURIComponent(finalName)}`,
      source: "upload",
      mapel: suggested.mapel,
      kelasList: suggested.kelasList,
      description: suggested.description,
      funFact: suggested.funFact,
      ...(autoParts.length > 0 ? { parts: autoParts } : {}),
      sizeBytes: rawBuffer.length,
      createdAt: new Date().toLocaleDateString("id-ID"),
      createdBy: getTeacherOwnerKey(authUser),
    };

    const existing = loadSyncedCustomModels();
    const updated = [record, ...existing];
    saveJsonArray(CUSTOM_MODELS_FILE, updated);

    res.json({
      ok: true,
      message: `Model "${record.title}" berhasil disimpan permanen.`,
      model: record,
    });
  }
);

// Register an external HTTPS .glb URL permanently in the catalog
app.post("/api/models/link", requireAuthorizedUser, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const rawUrl = String(req.body?.url || "").trim();
  if (!isSafeHttpsUrl(rawUrl) || rawUrl.length > 1000) {
    res.status(400).json({ ok: false, error: "Masukkan tautan HTTPS (.glb) yang valid." });
    return;
  }

  let guessedName = "model.glb";
  try {
    const pathname = new URL(rawUrl).pathname;
    guessedName = path.basename(pathname) || "model.glb";
  } catch {
    guessedName = "model.glb";
  }
  const suggested = suggestModelMeta(String(req.body?.title || guessedName));
  const mapel = normalizeModelMapel(req.body?.mapel, suggested.mapel);
  const title = String(req.body?.title || suggested.title).trim().slice(0, 120) || suggested.title;
  const description =
    String(req.body?.description || suggested.description).trim().slice(0, 900) ||
    suggested.description;
  const funFact = String(req.body?.funFact || suggested.funFact || "").trim().slice(0, 400);

  const record: CustomModelRecord = {
    id: `mdl_lnk_${Date.now()}_${crypto.randomInt(100, 999)}`,
    title,
    fileName: sanitizeGlbFileName(guessedName),
    url: rawUrl,
    source: "link",
    mapel,
    kelasList: normalizeKelasList(req.body?.kelasList, suggested.kelasList),
    description,
    ...(funFact ? { funFact } : {}),
    createdAt: new Date().toLocaleDateString("id-ID"),
    createdBy: getTeacherOwnerKey(authUser),
  };

  const existing = loadSyncedCustomModels();
  saveJsonArray(CUSTOM_MODELS_FILE, [record, ...existing]);
  res.json({ ok: true, message: `Link model "${record.title}" berhasil disimpan.`, model: record });
});

// Edit model metadata (title, mapel, topic, kelas, description, funFact, parts)
app.patch("/api/models/:id", requireAuthorizedUser, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const ownerKey = getTeacherOwnerKey(authUser);
  const modelId = String(req.params.id || "").trim();
  const all = loadSyncedCustomModels();
  const idx = all.findIndex((m) => m.id === modelId);
  if (idx === -1) {
    res.status(404).json({ ok: false, error: "Model 3D tidak ditemukan." });
    return;
  }
  const current = all[idx];
  if (
    current.createdBy &&
    authUser.role !== "superadmin" &&
    current.createdBy.trim().toLowerCase() !== ownerKey
  ) {
    res.status(403).json({
      ok: false,
      error: "Hanya pengunggah atau SuperAdmin yang dapat mengubah model ini.",
    });
    return;
  }
  const mapel = normalizeModelMapel(req.body?.mapel, current.mapel);
  const hasPartsUpdate = req.body?.parts !== undefined;
  const nextParts = hasPartsUpdate ? sanitizeModelParts(req.body.parts) : current.parts;
  const rawTopic =
    req.body?.topic !== undefined
      ? String(req.body.topic ?? "").trim().slice(0, 80)
      : current.topic;
  const updated: CustomModelRecord = {
    ...current,
    title: String(req.body?.title || current.title).trim().slice(0, 120) || current.title,
    mapel,
    kelasList: normalizeKelasList(req.body?.kelasList, current.kelasList),
    description:
      String(req.body?.description ?? current.description).trim().slice(0, 900) ||
      current.description,
    funFact: String(req.body?.funFact ?? current.funFact ?? "").trim().slice(0, 400),
    userEdited: true,
  };
  if (rawTopic) {
    updated.topic = rawTopic;
  } else {
    delete updated.topic;
  }
  if (nextParts && nextParts.length > 0) {
    updated.parts = nextParts;
  } else if (hasPartsUpdate) {
    delete updated.parts;
  }
  all[idx] = updated;
  saveJsonArray(CUSTOM_MODELS_FILE, all);
  res.json({ ok: true, message: "Info & penomoran model 3D diperbarui.", model: updated });
});

// Delete a custom 3D model
app.delete("/api/models/:id", requireAuthorizedUser, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const ownerKey = getTeacherOwnerKey(authUser);
  const modelId = String(req.params.id || "").trim();
  const all = loadSyncedCustomModels();
  const target = all.find((m) => m.id === modelId);
  if (!target) {
    res.status(404).json({ ok: false, error: "Model 3D tidak ditemukan." });
    return;
  }
  if (
    target.createdBy &&
    authUser.role !== "superadmin" &&
    target.createdBy.trim().toLowerCase() !== ownerKey
  ) {
    res.status(403).json({
      ok: false,
      error: "Hanya pengunggah atau SuperAdmin yang dapat menghapus model ini.",
    });
    return;
  }

  if (target.source === "upload" || target.source === "folder") {
    const safeName = path.basename(target.fileName);
    const targetPath = path.join(MODELS_DIR, safeName);
    if (path.dirname(targetPath) === MODELS_DIR && fs.existsSync(targetPath)) {
      try {
        fs.unlinkSync(targetPath);
      } catch {
        // ignore unlink errors
      }
    }
  }

  saveJsonArray(
    CUSTOM_MODELS_FILE,
    all.filter((m) => m.id !== modelId)
  );
  res.json({ ok: true, message: `Model "${target.title}" dihapus.` });
});

const LOCAL_SESSION_COOKIE = "pa_local_session";

function readCookie(req: express.Request, name: string): string {
  const raw = req.headers.cookie;
  if (!raw) return "";
  for (const part of raw.split(";")) {
    const eqIdx = part.indexOf("=");
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    if (key !== name) continue;
    const val = part.slice(eqIdx + 1).trim();
    try {
      return decodeURIComponent(val);
    } catch {
      return "";
    }
  }
  return "";
}

function getExpectedHost(req: express.Request): string {
  const fwd = req.headers["x-forwarded-host"];
  const rawHost = Array.isArray(fwd) ? fwd[0] : fwd || req.headers.host || "";
  return String(rawHost).split(",")[0].trim().toLowerCase();
}

function isOriginMatchingHost(req: express.Request): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;
  const expectedHost = getExpectedHost(req);
  if (!expectedHost) return false;
  try {
    return new URL(origin).host.toLowerCase() === expectedHost;
  } catch {
    return false;
  }
}

function isSameOriginOrCustomHeader(req: express.Request): boolean {
  if (!isOriginMatchingHost(req)) return false;
  return Boolean(req.headers.origin || req.headers["x-requested-with"]);
}

function setLocalSessionCookie(res: express.Response, token: string): void {
  const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
  res.append(
    "Set-Cookie",
    `${LOCAL_SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=${maxAgeSec}`
  );
}

function clearLocalSessionCookie(res: express.Response): void {
  res.append(
    "Set-Cookie",
    `${LOCAL_SESSION_COOKIE}=; HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=0`
  );
}

// Username & Password login (for accounts created by SuperAdmin)
app.post("/api/auth/login", (req, res) => {
  const username = String(req.body?.username || "").trim().toLowerCase();
  const password = String(req.body?.password || "");

  if (!USERNAME_PATTERN.test(username) || !password || password.length > 128) {
    res.status(400).json({ ok: false, error: "Username atau password tidak valid." });
    return;
  }

  const ipRateKey = `ip:${getClientIp(req)}:${username}`;
  const userRateKey = `user:${username}`;
  if (
    !checkRateLimit(ipRateKey, MAX_LOGIN_FAILS) ||
    !checkRateLimit(userRateKey, MAX_USERNAME_LOGIN_FAILS)
  ) {
    res.status(429).json({
      ok: false,
      error: "Terlalu banyak percobaan gagal. Tunggu beberapa menit lalu coba kembali.",
    });
    return;
  }

  const users = loadLocalUsers();
  const user = users.find((u) => u.username === username);
  const passwordOk = user
    ? verifyPassword(password, user.passwordSalt, user.passwordHash)
    : verifyPassword(password, DUMMY_PASSWORD_SALT, DUMMY_PASSWORD_HASH) && false;

  if (!user || !passwordOk) {
    recordLoginFail(ipRateKey);
    recordLoginFail(userRateKey);
    res.status(401).json({ ok: false, error: "Username atau password salah." });
    return;
  }

  if (!user.active) {
    res.status(403).json({
      ok: false,
      error: "Akses akun Anda sedang dinonaktifkan oleh SuperAdmin.",
    });
    return;
  }

  clearLoginFails(ipRateKey);
  clearLoginFails(userRateKey);
  pruneExpiredSessions();
  const token = `pa_loc_${crypto.randomBytes(32).toString("hex")}`;
  localSessions.set(token, {
    token,
    username: user.username,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });
  setLocalSessionCookie(res, token);

  res.json({
    ok: true,
    token,
    user: {
      uid: `local:${user.username}`,
      username: user.username,
      email: "",
      displayName: user.nama,
      photoURL: "",
      role: user.role,
      schoolId: user.schoolId || "",
      schoolName: user.schoolName || "",
      provider: "local",
    },
  });
});

// Restore an active local username/password session on page refresh via HttpOnly cookie or Bearer header
app.get("/api/auth/me", (req, res) => {
  if (!isOriginMatchingHost(req)) {
    res.status(403).json({ ok: false, error: "Origin permintaan tidak diizinkan." });
    return;
  }
  const authHeader = req.headers.authorization || "";
  const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const cookieToken = readCookie(req, LOCAL_SESSION_COOKIE);
  const token = bearerToken.startsWith("pa_loc_") ? bearerToken : cookieToken;

  if (!token || !token.startsWith("pa_loc_")) {
    clearLocalSessionCookie(res);
    res.status(401).json({ ok: false, error: "Sesi login tidak ditemukan." });
    return;
  }

  const session = localSessions.get(token);
  if (!session || session.expiresAt <= Date.now()) {
    if (session) localSessions.delete(token);
    clearLocalSessionCookie(res);
    res.status(401).json({ ok: false, error: "Sesi login telah berakhir." });
    return;
  }

  const users = loadLocalUsers();
  const record = users.find((u) => u.username === session.username);
  if (!record || !record.active) {
    localSessions.delete(token);
    clearLocalSessionCookie(res);
    res.status(403).json({
      ok: false,
      error: !record
        ? "Akun Anda telah dihapus oleh SuperAdmin."
        : "Akses akun Anda sedang dinonaktifkan oleh SuperAdmin.",
    });
    return;
  }

  res.json({
    ok: true,
    token,
    user: {
      uid: `local:${record.username}`,
      username: record.username,
      email: "",
      displayName: record.nama,
      photoURL: "",
      role: record.role,
      schoolId: record.schoolId || "",
      schoolName: record.schoolName || "",
      provider: "local",
    },
  });
});

app.post("/api/auth/logout", (req, res) => {
  const authHeader = req.headers.authorization || "";
  const hasBearer = authHeader.startsWith("Bearer ");
  if (!hasBearer && !isSameOriginOrCustomHeader(req)) {
    res.status(403).json({ ok: false, error: "Origin permintaan tidak diizinkan." });
    return;
  }
  if (hasBearer) {
    const token = authHeader.slice(7).trim();
    if (token.startsWith("pa_loc_")) {
      localSessions.delete(token);
    }
  }
  const cookieToken = readCookie(req, LOCAL_SESSION_COOKIE);
  if (cookieToken && cookieToken.startsWith("pa_loc_")) {
    localSessions.delete(cookieToken);
  }
  clearLocalSessionCookie(res);
  res.json({ ok: true });
});

// Admin / SuperAdmin: List schools (SuperAdmin sees all; Admin Sekolah sees only own school key status)
app.get("/api/admin/schools", requireAdminOrSuperAdmin, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const all = loadSchools().sort((a, b) => a.schoolName.localeCompare(b.schoolName));
  if (authUser.role === "admin_sekolah") {
    const ownId = (authUser.schoolId || "").trim().toLowerCase();
    const own = all.find((s) => s.schoolId === ownId);
    const list = own
      ? [sanitizeSchool(own)]
      : ownId
        ? [
            {
              schoolId: ownId,
              schoolName: authUser.schoolName || ownId,
              hasCustomGeminiKey: SCHOOL_GEMINI_KEYS.has(ownId),
              hasCustomGroqKey: SCHOOL_GROQ_KEYS.has(ownId),
              createdAt: "",
              updatedAt: "",
              createdBy: "",
            },
          ]
        : [];
    res.json({ ok: true, schools: list });
    return;
  }
  res.json({ ok: true, schools: all.map(sanitizeSchool) });
});

// Admin / SuperAdmin: Boolean-only status of server-side school AI keys (never returns key values)
app.get("/api/admin/schools/key-status", requireAdminOrSuperAdmin, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  if (authUser.role === "admin_sekolah") {
    const ownId = (authUser.schoolId || "").trim().toLowerCase();
    res.json({
      ok: true,
      geminiEnvStatus: SCHOOL_GEMINI_KEYS_STATUS,
      groqEnvStatus: SCHOOL_GROQ_KEYS_STATUS,
      geminiSchoolIds: ownId && SCHOOL_GEMINI_KEYS.has(ownId) ? [ownId] : [],
      groqSchoolIds: ownId && SCHOOL_GROQ_KEYS.has(ownId) ? [ownId] : [],
    });
    return;
  }
  res.json({
    ok: true,
    geminiEnvStatus: SCHOOL_GEMINI_KEYS_STATUS,
    groqEnvStatus: SCHOOL_GROQ_KEYS_STATUS,
    geminiSchoolIds: Array.from(SCHOOL_GEMINI_KEYS.keys()),
    groqSchoolIds: Array.from(SCHOOL_GROQ_KEYS.keys()),
  });
});

// SuperAdmin: Create or update school record (AI keys stay strictly in server Secrets / env)
app.post("/api/admin/schools", requireSuperAdmin, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const schoolId = normalizeSchoolId(req.body?.schoolId);
  const schoolName = String(req.body?.schoolName || "").trim().slice(0, 120);

  if (!schoolId || !SCHOOL_ID_PATTERN.test(schoolId)) {
    res.status(400).json({
      ok: false,
      error: "ID Sekolah wajib diisi (huruf kecil, angka, strip (-), atau garis bawah (_)).",
    });
    return;
  }
  if (!schoolName) {
    res.status(400).json({ ok: false, error: "Nama resmi sekolah wajib diisi." });
    return;
  }

  const schools = loadSchools();
  const idx = schools.findIndex((s) => s.schoolId === schoolId);
  const nowIso = new Date().toISOString();

  if (idx === -1) {
    const created: SchoolStored = {
      schoolId,
      schoolName,
      createdAt: nowIso,
      updatedAt: nowIso,
      createdBy: authUser.email || authUser.username || authUser.uid,
    };
    schools.push(created);
    saveSchools(schools);
    res.json({
      ok: true,
      message: `Sekolah "${schoolName}" berhasil ditambahkan.`,
      school: sanitizeSchool(created),
    });
    return;
  }

  const updated: SchoolStored = {
    ...schools[idx],
    schoolName,
    updatedAt: nowIso,
  };
  schools[idx] = updated;
  saveSchools(schools);
  res.json({
    ok: true,
    message: `Data sekolah "${schoolName}" berhasil diperbarui.`,
    school: sanitizeSchool(updated),
  });
});

// SuperAdmin: Delete school record
app.delete("/api/admin/schools/:schoolId", requireSuperAdmin, (req, res) => {
  const schoolId = normalizeSchoolId(req.params.schoolId);
  if (!schoolId || !SCHOOL_ID_PATTERN.test(schoolId)) {
    res.status(400).json({ ok: false, error: "ID Sekolah tidak valid." });
    return;
  }
  const schools = loadSchools();
  const next = schools.filter((s) => s.schoolId !== schoolId);
  if (next.length === schools.length) {
    res.status(404).json({ ok: false, error: "Sekolah tidak ditemukan." });
    return;
  }
  saveSchools(next);
  res.json({ ok: true, message: `Sekolah "${schoolId}" berhasil dihapus.` });
});

interface BrandLogoSettings {
  ext: BrandLogoExt;
  mime: string;
  updatedAt: string;
  updatedAtMs: number;
  updatedBy: string;
}

function resolveBrandLogoFile(ext: BrandLogoExt): string {
  const filePath = path.resolve(DATA_DIR, `brand_logo.${ext}`);
  if (!filePath.startsWith(DATA_DIR + path.sep)) {
    throw new Error("Path logo tidak valid.");
  }
  return filePath;
}

function detectBrandImageType(buf: Buffer): { ext: BrandLogoExt; mime: string } | null {
  if (buf.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { ext: "png", mime: "image/png" };
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { ext: "webp", mime: "image/webp" };
  }
  return null;
}

function loadBrandLogoSettings(): BrandLogoSettings | null {
  try {
    if (!fs.existsSync(BRAND_SETTINGS_FILE)) return null;
    const raw = JSON.parse(fs.readFileSync(BRAND_SETTINGS_FILE, "utf-8"));
    const rawExt = typeof raw?.ext === "string" ? raw.ext : "";
    const ext = BRAND_LOGO_EXTENSIONS.find((candidate) => candidate === rawExt);
    if (!ext) return null;
    const filePath = resolveBrandLogoFile(ext);
    if (!fs.existsSync(filePath)) return null;
    return {
      ext,
      mime: BRAND_LOGO_MIME_BY_EXT[ext],
      updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : "",
      updatedAtMs:
        typeof raw.updatedAtMs === "number" && Number.isFinite(raw.updatedAtMs)
          ? Math.floor(raw.updatedAtMs)
          : Date.now(),
      updatedBy: typeof raw.updatedBy === "string" ? raw.updatedBy : "",
    };
  } catch {
    return null;
  }
}

function removeBrandLogoFiles(keepExt?: BrandLogoExt): void {
  for (const ext of BRAND_LOGO_EXTENSIONS) {
    if (ext === keepExt) continue;
    const filePath = resolveBrandLogoFile(ext);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
}

// Public: Fetch active application logo metadata
app.get("/api/brand/logo", (_req, res) => {
  const settings = loadBrandLogoSettings();
  if (!settings) {
    res.json({
      ok: true,
      hasCustomLogo: false,
      logoUrl: DEFAULT_BRAND_LOGO_URL,
      updatedAt: "",
      updatedBy: "",
    });
    return;
  }
  res.json({
    ok: true,
    hasCustomLogo: true,
    logoUrl: `/api/brand/logo/image?v=${settings.updatedAtMs}`,
    updatedAt: settings.updatedAt,
    updatedBy: settings.updatedBy,
  });
});

// Public: Serve active custom logo image bytes (falls back to bundled logo)
app.get("/api/brand/logo/image", (_req, res) => {
  const settings = loadBrandLogoSettings();
  if (!settings) {
    res.redirect(302, DEFAULT_BRAND_LOGO_URL);
    return;
  }
  const filePath = resolveBrandLogoFile(settings.ext);
  res.setHeader("Content-Type", settings.mime);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.sendFile(filePath);
});

// SuperAdmin: Upload or replace the global application logo (PNG/JPG/WebP, max 2 MB)
app.post("/api/admin/brand/logo", requireSuperAdmin, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const rawDataUrl = typeof req.body?.dataUrl === "string" ? req.body.dataUrl.trim() : "";
  const match = rawDataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) {
    res.status(400).json({
      ok: false,
      error: "Format file tidak valid. Gunakan gambar PNG, JPG, atau WebP.",
    });
    return;
  }

  let buffer: Buffer;
  try {
    buffer = Buffer.from(match[2].replace(/\s+/g, ""), "base64");
  } catch {
    res.status(400).json({ ok: false, error: "Data gambar tidak dapat dibaca." });
    return;
  }

  if (buffer.length === 0 || buffer.length > MAX_BRAND_LOGO_BYTES) {
    res.status(400).json({
      ok: false,
      error: "Ukuran file logo maksimal 2 MB.",
    });
    return;
  }

  const detected = detectBrandImageType(buffer);
  if (!detected) {
    res.status(400).json({
      ok: false,
      error: "Isi file bukan gambar PNG, JPG, atau WebP yang valid.",
    });
    return;
  }

  try {
    ensureDataDir();
    const targetPath = resolveBrandLogoFile(detected.ext);
    const tmpImgPath = `${targetPath}.tmp`;
    fs.writeFileSync(tmpImgPath, buffer, { mode: 0o600 });
    fs.renameSync(tmpImgPath, targetPath);
    removeBrandLogoFiles(detected.ext);

    const nowMs = Date.now();
    const settings: BrandLogoSettings = {
      ext: detected.ext,
      mime: detected.mime,
      updatedAt: new Date(nowMs).toISOString(),
      updatedAtMs: nowMs,
      updatedBy: authUser.email || authUser.username || authUser.uid,
    };
    const tmpMetaPath = `${BRAND_SETTINGS_FILE}.tmp`;
    fs.writeFileSync(tmpMetaPath, JSON.stringify(settings, null, 2), {
      encoding: "utf-8",
      mode: 0o600,
    });
    fs.renameSync(tmpMetaPath, BRAND_SETTINGS_FILE);

    res.json({
      ok: true,
      hasCustomLogo: true,
      logoUrl: `/api/brand/logo/image?v=${settings.updatedAtMs}`,
      updatedAt: settings.updatedAt,
      updatedBy: settings.updatedBy,
      message: "Logo aplikasi berhasil diperbarui.",
    });
  } catch {
    res.status(500).json({
      ok: false,
      error: "Gagal menyimpan file logo di server.",
    });
  }
});

// SuperAdmin: Reset the application logo back to the built-in default crest
app.delete("/api/admin/brand/logo", requireSuperAdmin, (_req, res) => {
  try {
    removeBrandLogoFiles();
    if (fs.existsSync(BRAND_SETTINGS_FILE)) {
      fs.unlinkSync(BRAND_SETTINGS_FILE);
    }
    res.json({
      ok: true,
      hasCustomLogo: false,
      logoUrl: DEFAULT_BRAND_LOGO_URL,
      updatedAt: "",
      updatedBy: "",
      message: "Logo dikembalikan ke logo bawaan.",
    });
  } catch {
    res.status(500).json({
      ok: false,
      error: "Gagal mengembalikan logo bawaan.",
    });
  }
});

interface BrandLoadingVideoSettings {
  updatedAt: string;
  updatedAtMs: number;
  updatedBy: string;
}

function resolveBrandLoadingVideoFile(): string {
  const filePath = path.resolve(DATA_DIR, "brand_loading.mp4");
  if (!filePath.startsWith(DATA_DIR + path.sep)) {
    throw new Error("Path video tidak valid.");
  }
  return filePath;
}

function isValidMp4Buffer(buf: Buffer): boolean {
  // Standard ISO Base Media File Format header: box size (4 bytes) + "ftyp" (bytes 4..8)
  if (buf.length < 16) return false;
  return buf.subarray(4, 8).toString("ascii") === "ftyp";
}

function loadBrandLoadingVideoSettings(): BrandLoadingVideoSettings | null {
  try {
    if (!fs.existsSync(BRAND_LOADING_SETTINGS_FILE)) return null;
    const filePath = resolveBrandLoadingVideoFile();
    if (!fs.existsSync(filePath)) return null;
    const raw = JSON.parse(fs.readFileSync(BRAND_LOADING_SETTINGS_FILE, "utf-8"));
    return {
      updatedAt: typeof raw?.updatedAt === "string" ? raw.updatedAt : "",
      updatedAtMs:
        typeof raw?.updatedAtMs === "number" && Number.isFinite(raw.updatedAtMs)
          ? Math.floor(raw.updatedAtMs)
          : Date.now(),
      updatedBy: typeof raw?.updatedBy === "string" ? raw.updatedBy : "",
    };
  } catch {
    return null;
  }
}

// Public: Fetch active Game Interaktif loading video metadata
app.get("/api/brand/loading-video", (_req, res) => {
  const settings = loadBrandLoadingVideoSettings();
  if (!settings) {
    res.json({
      ok: true,
      hasCustomVideo: false,
      videoUrl: DEFAULT_LOADING_VIDEO_URL,
      updatedAt: "",
      updatedBy: "",
    });
    return;
  }
  res.json({
    ok: true,
    hasCustomVideo: true,
    videoUrl: `/api/brand/loading-video/file?v=${settings.updatedAtMs}`,
    updatedAt: settings.updatedAt,
    updatedBy: settings.updatedBy,
  });
});

// Public: Stream active custom MP4 loading video (supports Range requests via sendFile)
app.get("/api/brand/loading-video/file", (_req, res) => {
  const settings = loadBrandLoadingVideoSettings();
  if (!settings) {
    res.redirect(302, DEFAULT_LOADING_VIDEO_URL);
    return;
  }
  const filePath = resolveBrandLoadingVideoFile();
  res.setHeader("Content-Type", "video/mp4");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.sendFile(filePath);
});

// SuperAdmin: Upload or replace the Game Interaktif MP4 loading video (max 5 MB)
app.post("/api/admin/brand/loading-video", requireSuperAdmin, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const rawDataUrl = typeof req.body?.dataUrl === "string" ? req.body.dataUrl.trim() : "";
  const match = rawDataUrl.match(/^data:video\/mp4;base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) {
    res.status(400).json({
      ok: false,
      error: "Format file tidak valid. Gunakan video MP4.",
    });
    return;
  }

  let buffer: Buffer;
  try {
    buffer = Buffer.from(match[1].replace(/\s+/g, ""), "base64");
  } catch {
    res.status(400).json({ ok: false, error: "Data video tidak dapat dibaca." });
    return;
  }

  if (buffer.length === 0 || buffer.length > MAX_LOADING_VIDEO_BYTES) {
    res.status(400).json({
      ok: false,
      error: "Ukuran video MP4 maksimal 5 MB.",
    });
    return;
  }

  if (!isValidMp4Buffer(buffer)) {
    res.status(400).json({
      ok: false,
      error: "Isi file bukan video MP4 yang valid.",
    });
    return;
  }

  try {
    ensureDataDir();
    const targetPath = resolveBrandLoadingVideoFile();
    const tmpPath = `${targetPath}.tmp`;
    fs.writeFileSync(tmpPath, buffer, { mode: 0o600 });
    fs.renameSync(tmpPath, targetPath);

    const nowMs = Date.now();
    const settings: BrandLoadingVideoSettings = {
      updatedAt: new Date(nowMs).toISOString(),
      updatedAtMs: nowMs,
      updatedBy: authUser.email || authUser.username || authUser.uid,
    };
    const tmpMetaPath = `${BRAND_LOADING_SETTINGS_FILE}.tmp`;
    fs.writeFileSync(tmpMetaPath, JSON.stringify(settings, null, 2), {
      encoding: "utf-8",
      mode: 0o600,
    });
    fs.renameSync(tmpMetaPath, BRAND_LOADING_SETTINGS_FILE);

    res.json({
      ok: true,
      hasCustomVideo: true,
      videoUrl: `/api/brand/loading-video/file?v=${settings.updatedAtMs}`,
      updatedAt: settings.updatedAt,
      updatedBy: settings.updatedBy,
      message: "Video loading MP4 berhasil diperbarui.",
    });
  } catch {
    res.status(500).json({
      ok: false,
      error: "Gagal menyimpan file video loading di server.",
    });
  }
});

// SuperAdmin: Reset Game Interaktif loading video back to default cat animation
app.delete("/api/admin/brand/loading-video", requireSuperAdmin, (_req, res) => {
  try {
    const filePath = resolveBrandLoadingVideoFile();
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    if (fs.existsSync(BRAND_LOADING_SETTINGS_FILE)) fs.unlinkSync(BRAND_LOADING_SETTINGS_FILE);
    res.json({
      ok: true,
      hasCustomVideo: false,
      videoUrl: DEFAULT_LOADING_VIDEO_URL,
      updatedAt: "",
      updatedBy: "",
      message: "Video loading dikembalikan ke bawaan.",
    });
  } catch {
    res.status(500).json({
      ok: false,
      error: "Gagal mengembalikan video loading bawaan.",
    });
  }
});

function resolveBrandSplashVideoFile(): string {
  const filePath = path.resolve(DATA_DIR, "brand_splash.mp4");
  if (!filePath.startsWith(DATA_DIR + path.sep)) {
    throw new Error("Path video pembuka tidak valid.");
  }
  return filePath;
}

function loadBrandSplashVideoSettings(): BrandLoadingVideoSettings | null {
  try {
    if (!fs.existsSync(BRAND_SPLASH_SETTINGS_FILE)) return null;
    const filePath = resolveBrandSplashVideoFile();
    if (!fs.existsSync(filePath)) return null;
    const raw = JSON.parse(fs.readFileSync(BRAND_SPLASH_SETTINGS_FILE, "utf-8"));
    return {
      updatedAt: typeof raw?.updatedAt === "string" ? raw.updatedAt : "",
      updatedAtMs:
        typeof raw?.updatedAtMs === "number" && Number.isFinite(raw.updatedAtMs)
          ? Math.floor(raw.updatedAtMs)
          : Date.now(),
      updatedBy: typeof raw?.updatedBy === "string" ? raw.updatedBy : "",
    };
  } catch {
    return null;
  }
}

function compressSplashVideoMp4(inputPath: string, outputPath: string): boolean {
  try {
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-loglevel",
        "error",
        "-i",
        inputPath,
        "-an",
        "-vf",
        "scale='min(720,iw)':-2",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "30",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        outputPath,
      ],
      { stdio: "ignore", timeout: 45_000 }
    );
    return fs.existsSync(outputPath) && fs.statSync(outputPath).size > 1000;
  } catch {
    return false;
  }
}

// Public: Fetch first-time-only app opening splash video metadata
app.get("/api/brand/splash-video", (_req, res) => {
  const settings = loadBrandSplashVideoSettings();
  if (!settings) {
    res.json({
      ok: true,
      hasCustomVideo: false,
      videoUrl: DEFAULT_SPLASH_VIDEO_URL,
      updatedAt: "",
      updatedBy: "",
    });
    return;
  }
  res.json({
    ok: true,
    hasCustomVideo: true,
    videoUrl: `/api/brand/splash-video/file?v=${settings.updatedAtMs}`,
    updatedAt: settings.updatedAt,
    updatedBy: settings.updatedBy,
  });
});

// Public: Stream first-time-only app opening splash MP4
app.get("/api/brand/splash-video/file", (_req, res) => {
  const settings = loadBrandSplashVideoSettings();
  if (!settings) {
    res.redirect(302, DEFAULT_SPLASH_VIDEO_URL);
    return;
  }
  const filePath = resolveBrandSplashVideoFile();
  res.setHeader("Content-Type", "video/mp4");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "public, max-age=86400");
  res.sendFile(filePath);
});

// SuperAdmin: Upload or replace the optional first-time opening splash MP4 (max 5 MB, auto-compressed)
app.post("/api/admin/brand/splash-video", requireSuperAdmin, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const rawDataUrl = typeof req.body?.dataUrl === "string" ? req.body.dataUrl.trim() : "";
  const match = rawDataUrl.match(/^data:video\/mp4;base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) {
    res.status(400).json({
      ok: false,
      error: "Format file tidak valid. Gunakan video MP4.",
    });
    return;
  }

  let buffer: Buffer;
  try {
    buffer = Buffer.from(match[1].replace(/\s+/g, ""), "base64");
  } catch {
    res.status(400).json({ ok: false, error: "Data video tidak dapat dibaca." });
    return;
  }

  if (buffer.length === 0 || buffer.length > MAX_LOADING_VIDEO_BYTES) {
    res.status(400).json({
      ok: false,
      error: "Ukuran video MP4 maksimal 5 MB.",
    });
    return;
  }

  if (!isValidMp4Buffer(buffer)) {
    res.status(400).json({
      ok: false,
      error: "Isi file bukan video MP4 yang valid.",
    });
    return;
  }

  let tmpInPath = "";
  let tmpOutPath = "";
  try {
    ensureDataDir();
    const targetPath = resolveBrandSplashVideoFile();
    tmpInPath = `${targetPath}.in.tmp`;
    tmpOutPath = `${targetPath}.out.tmp`;
    fs.writeFileSync(tmpInPath, buffer, { mode: 0o600 });

    const compressed = compressSplashVideoMp4(tmpInPath, tmpOutPath);
    const chosenSize = compressed ? fs.statSync(tmpOutPath).size : buffer.length;
    if (compressed && chosenSize < buffer.length) {
      fs.renameSync(tmpOutPath, targetPath);
    } else {
      fs.renameSync(tmpInPath, targetPath);
      tmpInPath = "";
    }

    const finalSizeKb = Math.max(1, Math.round(fs.statSync(targetPath).size / 1024));
    const origSizeKb = Math.max(1, Math.round(buffer.length / 1024));

    const nowMs = Date.now();
    const settings: BrandLoadingVideoSettings = {
      updatedAt: new Date(nowMs).toISOString(),
      updatedAtMs: nowMs,
      updatedBy: authUser.email || authUser.username || authUser.uid,
    };
    const tmpMetaPath = `${BRAND_SPLASH_SETTINGS_FILE}.tmp`;
    fs.writeFileSync(tmpMetaPath, JSON.stringify(settings, null, 2), {
      encoding: "utf-8",
      mode: 0o600,
    });
    fs.renameSync(tmpMetaPath, BRAND_SPLASH_SETTINGS_FILE);

    res.json({
      ok: true,
      hasCustomVideo: true,
      videoUrl: `/api/brand/splash-video/file?v=${settings.updatedAtMs}`,
      updatedAt: settings.updatedAt,
      updatedBy: settings.updatedBy,
      message:
        finalSizeKb < origSizeKb
          ? `Video pembuka berhasil disimpan & dikompres (${origSizeKb} KB → ${finalSizeKb} KB).`
          : `Video pembuka berhasil disimpan (${finalSizeKb} KB).`,
    });
  } catch {
    res.status(500).json({
      ok: false,
      error: "Gagal menyimpan file video pembuka di server.",
    });
  } finally {
    try {
      if (tmpInPath && fs.existsSync(tmpInPath)) fs.unlinkSync(tmpInPath);
    } catch {
      // ignore cleanup error
    }
    try {
      if (tmpOutPath && fs.existsSync(tmpOutPath)) fs.unlinkSync(tmpOutPath);
    } catch {
      // ignore cleanup error
    }
  }
});

// SuperAdmin: Remove custom first-time opening splash MP4 (reverts to default Lentera Guru splash video)
app.delete("/api/admin/brand/splash-video", requireSuperAdmin, (_req, res) => {
  try {
    const filePath = resolveBrandSplashVideoFile();
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    if (fs.existsSync(BRAND_SPLASH_SETTINGS_FILE)) fs.unlinkSync(BRAND_SPLASH_SETTINGS_FILE);
    res.json({
      ok: true,
      hasCustomVideo: false,
      videoUrl: DEFAULT_SPLASH_VIDEO_URL,
      updatedAt: "",
      updatedBy: "",
      message: "Video pembuka awal dikembalikan ke bawaan Lentera Guru.",
    });
  } catch {
    res.status(500).json({
      ok: false,
      error: "Gagal mengembalikan video pembuka awal bawaan.",
    });
  }
});

// SuperAdmin / Admin Sekolah: List local username/password accounts
app.get("/api/admin/local-users", requireAdminOrSuperAdmin, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  let users = loadLocalUsers().sort((a, b) => a.username.localeCompare(b.username));
  if (authUser.role === "admin_sekolah") {
    const ownId = (authUser.schoolId || "").trim().toLowerCase();
    users = users.filter((u) => (u.schoolId || "").trim().toLowerCase() === ownId);
  }
  res.json({ ok: true, users: users.map(sanitizeLocalUser) });
});

// SuperAdmin / Admin Sekolah: Create or update local username/password account
app.post("/api/admin/local-users", requireAdminOrSuperAdmin, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const isSuper = authUser.role === "superadmin";
  const username = String(req.body?.username || "").trim().toLowerCase();
  const nama = String(req.body?.nama || "").trim().slice(0, 120);
  const password = String(req.body?.password || "");
  const requestedRole = String(req.body?.role || "guru");
  const role: UserRole = isSuper
    ? requestedRole === "superadmin"
      ? "superadmin"
      : requestedRole === "admin_sekolah"
        ? "admin_sekolah"
        : requestedRole === "kepsek"
          ? "kepsek"
          : "guru"
    : requestedRole === "kepsek"
      ? "kepsek"
      : "guru";
  const schoolId = isSuper
    ? normalizeSchoolId(req.body?.schoolId)
    : (authUser.schoolId || "").trim().toLowerCase();
  const schools = loadSchools();
  const matchedSchool = schoolId ? schools.find((s) => s.schoolId === schoolId) : undefined;
  const schoolName = isSuper
    ? (String(req.body?.schoolName || matchedSchool?.schoolName || "").trim().slice(0, 120))
    : (authUser.schoolName || matchedSchool?.schoolName || schoolId).trim().slice(0, 120);
  const active = req.body?.active !== false;

  if (!USERNAME_PATTERN.test(username)) {
    res.status(400).json({
      ok: false,
      error: "Username minimal 3 karakter (hanya huruf kecil, angka, titik, strip, atau garis bawah).",
    });
    return;
  }
  if (!nama) {
    res.status(400).json({ ok: false, error: "Nama lengkap dan gelar wajib diisi." });
    return;
  }
  if (role === "admin_sekolah" && !schoolId) {
    res.status(400).json({ ok: false, error: "Akun Admin Sekolah wajib terhubung ke sebuah sekolah." });
    return;
  }

  const users = loadLocalUsers();
  const existingIdx = users.findIndex((u) => u.username === username);
  const nowIso = new Date().toISOString();

  if (existingIdx === -1) {
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ ok: false, error: "Password akun baru minimal 6 karakter." });
      return;
    }
    const { salt, hash } = hashPassword(password);
    const created: LocalUserStored = {
      username,
      nama,
      role,
      schoolId,
      schoolName: schoolId ? schoolName : "",
      active,
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: nowIso,
      updatedAt: nowIso,
      createdBy: authUser.email || authUser.username || authUser.uid,
    };
    users.push(created);
    saveLocalUsers(users);
    res.json({
      ok: true,
      message: `Akun "${username}" berhasil dibuat.`,
      user: sanitizeLocalUser(created),
    });
    return;
  }

  const current = users[existingIdx];
  if (!isSuper) {
    const ownId = (authUser.schoolId || "").trim().toLowerCase();
    const manageable = current.role === "guru" || current.role === "kepsek";
    if (!manageable || (current.schoolId || "").trim().toLowerCase() !== ownId) {
      res.status(403).json({
        ok: false,
        error: "Admin Sekolah hanya dapat mengelola akun Guru atau Kepala Sekolah di sekolahnya sendiri.",
      });
      return;
    }
  }

  // Prevent self-lockout for a local superadmin
  if (authUser.provider === "local" && authUser.username === username && (!active || role !== "superadmin")) {
    res.status(400).json({
      ok: false,
      error: "Anda tidak dapat menonaktifkan atau menurunkan peran akun yang sedang digunakan.",
    });
    return;
  }

  let nextSalt = current.passwordSalt;
  let nextHash = current.passwordHash;
  if (password.length > 0) {
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ ok: false, error: "Password baru minimal 6 karakter." });
      return;
    }
    const hashed = hashPassword(password);
    nextSalt = hashed.salt;
    nextHash = hashed.hash;
  }

  const updated: LocalUserStored = {
    ...current,
    nama,
    role,
    schoolId,
    schoolName: schoolId ? schoolName : "",
    active,
    passwordSalt: nextSalt,
    passwordHash: nextHash,
    updatedAt: nowIso,
  };
  users[existingIdx] = updated;
  saveLocalUsers(users);

  if (!active) {
    for (const [tok, sess] of localSessions.entries()) {
      if (sess.username === username) localSessions.delete(tok);
    }
  }

  res.json({
    ok: true,
    message: `Akun "${username}" berhasil diperbarui.`,
    user: sanitizeLocalUser(updated),
  });
});

// SuperAdmin / Admin Sekolah: Delete local username/password account
app.delete("/api/admin/local-users/:username", requireAdminOrSuperAdmin, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const isSuper = authUser.role === "superadmin";
  const username = String(req.params.username || "").trim().toLowerCase();
  if (!USERNAME_PATTERN.test(username)) {
    res.status(400).json({ ok: false, error: "Username tidak valid." });
    return;
  }
  if (authUser.provider === "local" && authUser.username === username) {
    res.status(400).json({ ok: false, error: "Tidak dapat menghapus akun yang sedang digunakan." });
    return;
  }

  const users = loadLocalUsers();
  const target = users.find((u) => u.username === username);
  if (!target) {
    res.status(404).json({ ok: false, error: "Akun tidak ditemukan." });
    return;
  }
  if (!isSuper) {
    const ownId = (authUser.schoolId || "").trim().toLowerCase();
    const manageable = target.role === "guru" || target.role === "kepsek";
    if (!manageable || (target.schoolId || "").trim().toLowerCase() !== ownId) {
      res.status(403).json({
        ok: false,
        error: "Admin Sekolah hanya dapat menghapus akun Guru atau Kepala Sekolah di sekolahnya sendiri.",
      });
      return;
    }
  }

  const next = users.filter((u) => u.username !== username);
  saveLocalUsers(next);

  for (const [tok, sess] of localSessions.entries()) {
    if (sess.username === username) localSessions.delete(tok);
  }

  res.json({ ok: true, message: `Akun "${username}" berhasil dihapus.` });
});

// --- 2-Layer School Identity & Per-Account GTK Sync ---
app.get("/api/school/identity", requireAuthorizedUser, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const isSuper = authUser.role === "superadmin";
  const requestedSchoolId = isSuper ? normalizeSchoolId(req.query.schoolId) : "";
  const effectiveSchoolId = (requestedSchoolId || authUser.schoolId || "").trim().toLowerCase();
  const allProfiles = loadSchoolProfiles();
  const matched = effectiveSchoolId
    ? allProfiles.find((p) => p.schoolId === effectiveSchoolId) || null
    : null;
  const schools = isSuper
    ? loadSchools()
        .map((s) => ({ schoolId: s.schoolId, schoolName: s.schoolName }))
        .sort((a, b) => a.schoolName.localeCompare(b.schoolName))
    : undefined;

  res.json({
    ok: true,
    schoolId: effectiveSchoolId,
    canEditSchoolIdentity: isSuper || authUser.role === "admin_sekolah",
    profile: matched,
    ...(schools ? { schools } : {}),
  });
});

app.post("/api/school/identity", requireAdminOrSuperAdmin, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const isSuper = authUser.role === "superadmin";
  const schoolId = isSuper
    ? normalizeSchoolId(req.body?.schoolId)
    : (authUser.schoolId || "").trim().toLowerCase();

  if (!schoolId || !SCHOOL_ID_PATTERN.test(schoolId)) {
    res.status(400).json({
      ok: false,
      error: isSuper
        ? "Pilih sekolah tujuan terlebih dahulu sebelum menyimpan identitas sekolah bersama."
        : "Akun Admin Sekolah belum terhubung ke ID sekolah yang valid.",
    });
    return;
  }

  const sekolah = String(req.body?.sekolah || "").trim().slice(0, 140);
  if (!sekolah) {
    res.status(400).json({ ok: false, error: "Nama sekolah wajib diisi." });
    return;
  }

  const semesterRaw = String(req.body?.semester || "Ganjil");
  const semester: "Ganjil" | "Genap" = semesterRaw === "Genap" ? "Genap" : "Ganjil";

  const record: SchoolSharedProfileStored = {
    schoolId,
    pemda: String(req.body?.pemda || "").trim().slice(0, 140),
    dinas: String(req.body?.dinas || "").trim().slice(0, 140),
    sekolah,
    npsn: String(req.body?.npsn || "").trim().slice(0, 32),
    alamat: String(req.body?.alamat || "").trim().slice(0, 240),
    kepsek: String(req.body?.kepsek || "").trim().slice(0, 120),
    nip_kepsek: String(req.body?.nip_kepsek || "").trim().slice(0, 40),
    tahun: String(req.body?.tahun || "").trim().slice(0, 24),
    semester,
    kota: String(req.body?.kota || "").trim().slice(0, 80),
    tanggal: String(req.body?.tanggal || "").trim().slice(0, 60),
    updatedAt: new Date().toISOString(),
    updatedBy: authUser.email || authUser.username || authUser.uid,
  };

  const items = loadSchoolProfiles();
  const idx = items.findIndex((p) => p.schoolId === schoolId);
  if (idx === -1) items.push(record);
  else items[idx] = record;
  saveSchoolProfiles(items);

  res.json({
    ok: true,
    message: `Identitas bersama "${record.sekolah}" berhasil disimpan untuk seluruh akun sekolah ini.`,
    profile: record,
  });
});

// --- School-Shared Google Drive (Admin-Configured Apps Script Bridge) ---
app.get("/api/school/drive/status", requireAuthorizedUser, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const isSuper = authUser.role === "superadmin";
  const isAdmin = isSuper || authUser.role === "admin_sekolah";
  const requestedSchoolId = isSuper ? normalizeSchoolId(req.query.schoolId) : "";
  const effectiveSchoolId = (requestedSchoolId || authUser.schoolId || "").trim().toLowerCase();

  const schoolRecord = effectiveSchoolId
    ? loadSchools().find((s) => s.schoolId === effectiveSchoolId) || null
    : null;
  const profileRecord = effectiveSchoolId
    ? loadSchoolProfiles().find((p) => p.schoolId === effectiveSchoolId) || null
    : null;
  const config = effectiveSchoolId
    ? loadSchoolDriveConfigs().find((c) => c.schoolId === effectiveSchoolId) || null
    : null;

  const schools = isSuper
    ? loadSchools()
        .map((s) => ({ schoolId: s.schoolId, schoolName: s.schoolName }))
        .sort((a, b) => a.schoolName.localeCompare(b.schoolName))
    : undefined;

  const defaultRootFolderName = sanitizeDriveFolderName(
    `Lentera Guru - ${profileRecord?.sekolah || schoolRecord?.schoolName || effectiveSchoolId || "Sekolah"}`,
    "Lentera Guru - Sekolah"
  );

  res.json({
    ok: true,
    schoolId: effectiveSchoolId,
    schoolName: profileRecord?.sekolah || schoolRecord?.schoolName || "",
    canConfigure: isAdmin,
    configured: Boolean(config && config.scriptUrl && config.enabled),
    enabled: Boolean(config?.enabled),
    rootFolderName: config?.rootFolderName || defaultRootFolderName,
    rootFolderUrl: config?.rootFolderUrl || "",
    hasSecret: Boolean(config?.secretToken),
    updatedAt: config?.updatedAt || "",
    updatedBy: isAdmin ? config?.updatedBy || "" : "",
    maskedScriptUrl: isAdmin && config?.scriptUrl ? maskAppsScriptUrl(config.scriptUrl) : "",
    ...(schools ? { schools } : {}),
  });
});

app.post("/api/school/drive/config", requireAdminOrSuperAdmin, async (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const isSuper = authUser.role === "superadmin";
  const schoolId = isSuper
    ? normalizeSchoolId(req.body?.schoolId)
    : (authUser.schoolId || "").trim().toLowerCase();

  if (!schoolId || !SCHOOL_ID_PATTERN.test(schoolId)) {
    res.status(400).json({
      ok: false,
      error: isSuper
        ? "Pilih sekolah tujuan terlebih dahulu."
        : "Akun Admin Sekolah belum terhubung ke ID sekolah yang valid.",
    });
    return;
  }

  const items = loadSchoolDriveConfigs();
  const existing = items.find((c) => c.schoolId === schoolId) || null;

  const rawScriptUrl = String(req.body?.scriptUrl || "").trim();
  const effectiveScriptUrl = rawScriptUrl || existing?.scriptUrl || "";
  const validatedUrl = validateAppsScriptExecUrl(effectiveScriptUrl);
  if (!validatedUrl) {
    res.status(400).json({
      ok: false,
      error: "URL Web App Google Apps Script tidak valid. Pastikan diawali https://script.google.com/macros/s/ dan diakhiri /exec.",
    });
    return;
  }

  const rawSecret = String(req.body?.secretToken || "").trim();
  const effectiveSecret = rawSecret || existing?.secretToken || "";
  if (effectiveSecret.length < 8 || effectiveSecret.length > 128) {
    res.status(400).json({
      ok: false,
      error: "Kode rahasia penghubung wajib diisi minimal 8 karakter (samakan dengan di Google Apps Script).",
    });
    return;
  }

  const profileRecord = loadSchoolProfiles().find((p) => p.schoolId === schoolId) || null;
  const schoolRecord = loadSchools().find((s) => s.schoolId === schoolId) || null;
  const rootFolderName = sanitizeDriveFolderName(
    String(
      req.body?.rootFolderName ||
        existing?.rootFolderName ||
        `Lentera Guru - ${profileRecord?.sekolah || schoolRecord?.schoolName || schoolId}`
    ),
    "Lentera Guru - Sekolah"
  );
  const enabled = req.body?.enabled !== false;

  let rootFolderUrl = existing?.rootFolderUrl || "";
  try {
    const pingRes = await callSchoolAppsScript(validatedUrl, {
      action: "ping",
      secret: effectiveSecret,
      rootFolderName,
    });
    if (typeof pingRes.folderUrl === "string" && /^https:\/\/drive\.google\.com\//i.test(pingRes.folderUrl)) {
      rootFolderUrl = pingRes.folderUrl;
    }
  } catch (err) {
    res.status(400).json({
      ok: false,
      error: `Koneksi ke Google Drive Sekolah belum berhasil: ${
        err instanceof Error ? err.message : "Periksa kembali URL Web App dan kode rahasia."
      }`,
    });
    return;
  }

  const record: SchoolDriveConfigStored = {
    schoolId,
    scriptUrl: validatedUrl,
    secretToken: effectiveSecret,
    rootFolderName,
    rootFolderUrl,
    enabled,
    updatedAt: new Date().toISOString(),
    updatedBy: authUser.email || authUser.username || authUser.uid,
  };

  const idx = items.findIndex((c) => c.schoolId === schoolId);
  if (idx === -1) items.push(record);
  else items[idx] = record;
  saveSchoolDriveConfigs(items);

  res.json({
    ok: true,
    message: `Google Drive Sekolah berhasil terhubung! Folder utama "${record.rootFolderName}" siap dipakai otomatis oleh seluruh guru.`,
    status: {
      schoolId: record.schoolId,
      configured: record.enabled,
      enabled: record.enabled,
      rootFolderName: record.rootFolderName,
      rootFolderUrl: record.rootFolderUrl,
      hasSecret: true,
      updatedAt: record.updatedAt,
      updatedBy: record.updatedBy,
      maskedScriptUrl: maskAppsScriptUrl(record.scriptUrl),
    },
  });
});

app.post("/api/school/drive/test", requireAdminOrSuperAdmin, async (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const isSuper = authUser.role === "superadmin";
  const schoolId = isSuper
    ? normalizeSchoolId(req.body?.schoolId)
    : (authUser.schoolId || "").trim().toLowerCase();

  if (!schoolId || !SCHOOL_ID_PATTERN.test(schoolId)) {
    res.status(400).json({ ok: false, error: "ID sekolah tidak valid." });
    return;
  }

  const items = loadSchoolDriveConfigs();
  const existing = items.find((c) => c.schoolId === schoolId) || null;
  if (!existing) {
    res.status(404).json({ ok: false, error: "Google Drive Sekolah belum diatur." });
    return;
  }

  try {
    const pingRes = await callSchoolAppsScript(existing.scriptUrl, {
      action: "ping",
      secret: existing.secretToken,
      rootFolderName: existing.rootFolderName,
    });
    if (typeof pingRes.folderUrl === "string" && /^https:\/\/drive\.google\.com\//i.test(pingRes.folderUrl)) {
      existing.rootFolderUrl = pingRes.folderUrl;
      existing.updatedAt = new Date().toISOString();
      saveSchoolDriveConfigs(items);
    }
    res.json({
      ok: true,
      message: `Koneksi Google Drive Sekolah aktif (${existing.rootFolderName}).`,
      rootFolderUrl: existing.rootFolderUrl,
      rootFolderName: existing.rootFolderName,
    });
  } catch (err) {
    res.status(400).json({
      ok: false,
      error: err instanceof Error ? err.message : "Tes koneksi Google Drive Sekolah gagal.",
    });
  }
});

app.delete("/api/school/drive/config", requireAdminOrSuperAdmin, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const isSuper = authUser.role === "superadmin";
  const schoolId = isSuper
    ? normalizeSchoolId(req.query.schoolId || req.body?.schoolId)
    : (authUser.schoolId || "").trim().toLowerCase();

  if (!schoolId || !SCHOOL_ID_PATTERN.test(schoolId)) {
    res.status(400).json({ ok: false, error: "ID sekolah tidak valid." });
    return;
  }

  const items = loadSchoolDriveConfigs();
  const filtered = items.filter((c) => c.schoolId !== schoolId);
  if (filtered.length === items.length) {
    res.status(404).json({ ok: false, error: "Koneksi Google Drive Sekolah tidak ditemukan." });
    return;
  }
  saveSchoolDriveConfigs(filtered);
  res.json({ ok: true, message: "Koneksi Google Drive Sekolah berhasil diputus." });
});

app.post("/api/school/drive/upload", requireAuthorizedUser, async (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const schoolId = (authUser.schoolId || "").trim().toLowerCase();
  if (!schoolId) {
    res.status(400).json({
      ok: false,
      error: "Akun Anda belum terhubung ke sekolah mana pun.",
    });
    return;
  }

  const config = loadSchoolDriveConfigs().find((c) => c.schoolId === schoolId && c.enabled);
  if (!config) {
    res.status(404).json({
      ok: false,
      code: "SCHOOL_DRIVE_NOT_CONFIGURED",
      error: "Google Drive Sekolah belum diaktifkan oleh Admin Sekolah.",
    });
    return;
  }

  const title = sanitizeDriveFolderName(String(req.body?.title || "Dokumen"), "Dokumen");
  const htmlContent = String(req.body?.htmlContent || "");
  if (!htmlContent.trim()) {
    res.status(400).json({ ok: false, error: "Isi dokumen kosong." });
    return;
  }
  if (Buffer.byteLength(htmlContent, "utf8") > MAX_SCHOOL_DRIVE_HTML_BYTES) {
    res.status(413).json({
      ok: false,
      error: "Ukuran dokumen terlalu besar untuk diunggah otomatis (maksimal 5 MB).",
    });
    return;
  }

  const folders = sanitizeDriveFolderSegments(req.body?.folders);
  const uploader = authUser.username || authUser.email || "Guru";

  try {
    const result = await callSchoolAppsScript(
      config.scriptUrl,
      {
        action: "upload",
        secret: config.secretToken,
        rootFolderName: config.rootFolderName,
        folders,
        fileName: title.toLowerCase().endsWith(".doc") ? title : `${title}.doc`,
        htmlContent,
        uploadedBy: uploader,
      },
      35_000
    );

    const fileUrl =
      typeof result.fileUrl === "string" && /^https:\/\/drive\.google\.com\//i.test(result.fileUrl)
        ? result.fileUrl
        : typeof result.fileUrl === "string" && /^https:\/\/docs\.google\.com\//i.test(result.fileUrl)
          ? result.fileUrl
          : "";
    const folderUrl =
      typeof result.folderUrl === "string" && /^https:\/\/drive\.google\.com\//i.test(result.folderUrl)
        ? result.folderUrl
        : config.rootFolderUrl;
    const folderPath = [config.rootFolderName, ...folders].join(" / ");

    res.json({
      ok: true,
      fileId: typeof result.fileId === "string" ? result.fileId : "",
      fileUrl,
      folderUrl,
      folderPath,
      rootFolderName: config.rootFolderName,
    });
  } catch (err) {
    res.status(502).json({
      ok: false,
      error: `Gagal mengunggah ke Google Drive Sekolah: ${
        err instanceof Error ? err.message : "Terjadi kendala koneksi."
      }`,
    });
  }
});

app.get("/api/me/staff-profile", requireAuthorizedUser, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const accountKey = makeAccountKey(authUser);
  const all = loadStaffProfiles();
  const mine = all.find((p) => p.accountKey === accountKey) || null;
  res.json({ ok: true, profile: mine });
});

app.post("/api/me/staff-profile", requireAuthorizedUser, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const accountKey = makeAccountKey(authUser);
  const nama = String(req.body?.nama || authUser.name || "").trim().slice(0, 120);
  if (!nama) {
    res.status(400).json({ ok: false, error: "Nama lengkap dan gelar wajib diisi." });
    return;
  }

  const rawGender = String(req.body?.gender || "").trim();
  const gender = (ALLOWED_STAFF_GENDER.has(rawGender) ? rawGender : "") as "L" | "P" | "";

  const rawStatus = String(req.body?.employmentStatus || "").trim();
  const employmentStatus = (
    ALLOWED_STAFF_STATUS.has(rawStatus) ? rawStatus : ""
  ) as StaffProfileStored["employmentStatus"];

  const rawGolongan = String(req.body?.golongan || "").trim().slice(0, 40);
  const golongan =
    employmentStatus === "PNS"
      ? ALLOWED_PNS_GOLONGAN.has(rawGolongan)
        ? rawGolongan
        : ""
      : employmentStatus === "PPPK"
        ? ALLOWED_PPPK_GOLONGAN.has(rawGolongan)
          ? rawGolongan
          : ""
        : rawGolongan;

  const rawEdu = String(req.body?.education || "").trim();
  const education = (
    ALLOWED_STAFF_EDU.has(rawEdu) ? rawEdu : ""
  ) as StaffProfileStored["education"];

  const rawCert = String(req.body?.certification || "").trim();
  const certification = (
    ALLOWED_STAFF_CERT.has(rawCert) ? rawCert : ""
  ) as StaffProfileStored["certification"];

  const record: StaffProfileStored = {
    accountKey,
    provider: authUser.provider,
    email: authUser.email || "",
    username: authUser.username || "",
    role: authUser.role,
    schoolId: (authUser.schoolId || "").trim().toLowerCase(),
    schoolName: (authUser.schoolName || "").trim().slice(0, 120),
    nama,
    gender,
    nip: String(req.body?.nip || "").trim().slice(0, 40),
    nuptk: String(req.body?.nuptk || "").trim().slice(0, 40),
    employmentStatus,
    golongan,
    mainRole: String(req.body?.mainRole || "").trim().slice(0, 80),
    teachingSubject: String(req.body?.teachingSubject || "").trim().slice(0, 100),
    education,
    certification,
    phone: String(req.body?.phone || "").trim().slice(0, 32),
    extraTask: String(req.body?.extraTask || "").trim().slice(0, 120),
    updatedAt: new Date().toISOString(),
  };

  const all = loadStaffProfiles();
  const idx = all.findIndex((p) => p.accountKey === accountKey);
  if (idx === -1) all.push(record);
  else all[idx] = record;
  saveStaffProfiles(all);

  res.json({
    ok: true,
    message: record.schoolId
      ? "Biodata GTK Anda tersimpan dan tersinkron ke sekolah."
      : "Biodata GTK Anda tersimpan. Hubungi Admin Sekolah untuk menautkan akun ke sekolah.",
    profile: record,
  });
});

app.get("/api/school/staff-directory", requireAuthorizedUser, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  if (authUser.role === "guru") {
    res.status(403).json({
      ok: false,
      error: "Daftar biodata seluruh GTK sekolah hanya dapat diakses oleh Kepala Sekolah, Admin Sekolah, atau SuperAdmin.",
    });
    return;
  }

  const isSuper = authUser.role === "superadmin";
  const requestedSchoolId = isSuper ? normalizeSchoolId(req.query.schoolId) : "";
  const ownSchoolId = (authUser.schoolId || "").trim().toLowerCase();
  const filterSchoolId = isSuper ? requestedSchoolId : ownSchoolId;

  let list = loadStaffProfiles();
  if (!isSuper) {
    list = ownSchoolId ? list.filter((p) => p.schoolId === ownSchoolId) : [];
  } else if (filterSchoolId) {
    list = list.filter((p) => p.schoolId === filterSchoolId);
  }

  list.sort(
    (a, b) =>
      a.schoolId.localeCompare(b.schoolId) ||
      staffRoleRank(a.role) - staffRoleRank(b.role) ||
      a.nama.localeCompare(b.nama)
  );

  res.json({
    ok: true,
    schoolId: filterSchoolId,
    profiles: list,
  });
});

app.delete("/api/school/staff-directory/:accountKey", requireAdminOrSuperAdmin, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const isSuper = authUser.role === "superadmin";
  const targetKey = String(req.params.accountKey || "").trim().toLowerCase();
  if (!targetKey || (!targetKey.startsWith("google:") && !targetKey.startsWith("local:"))) {
    res.status(400).json({ ok: false, error: "Kunci akun GTK tidak valid." });
    return;
  }

  const all = loadStaffProfiles();
  const target = all.find((p) => p.accountKey === targetKey);
  if (!target) {
    res.status(404).json({ ok: false, error: "Data GTK tidak ditemukan." });
    return;
  }
  if (!isSuper) {
    const ownId = (authUser.schoolId || "").trim().toLowerCase();
    if (!ownId || target.schoolId !== ownId) {
      res.status(403).json({
        ok: false,
        error: "Admin Sekolah hanya dapat menghapus data GTK di sekolahnya sendiri.",
      });
      return;
    }
  }

  saveStaffProfiles(all.filter((p) => p.accountKey !== targetKey));
  res.json({ ok: true, message: `Data GTK "${target.nama}" berhasil dihapus dari daftar sinkron.` });
});

// --- Student Accounts (Managed by Wali Kelas / SuperAdmin inside Bank Soal) ---
app.get("/api/students", requireAuthorizedUser, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const ownerKey = getTeacherOwnerKey(authUser);
  const all = loadStudents();
  const visible =
    authUser.role === "superadmin"
      ? all
      : all.filter((s) => s.createdBy.trim().toLowerCase() === ownerKey);
  visible.sort(
    (a, b) =>
      a.kelas - b.kelas ||
      a.rombel.localeCompare(b.rombel) ||
      a.nama.localeCompare(b.nama)
  );
  res.json({ ok: true, students: visible.map(sanitizeStudent) });
});

app.post("/api/students", requireAuthorizedUser, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const ownerKey = getTeacherOwnerKey(authUser);
  const username = String(req.body?.username || "").trim().toLowerCase();
  const nama = String(req.body?.nama || "").trim().slice(0, 120);
  const rawNisn = String(req.body?.nisn || "").trim();
  const nisn = rawNisn.replace(/\D/g, "").slice(0, 20);
  const kelas = Number.parseInt(String(req.body?.kelas || ""), 10);
  const rombel = String(req.body?.rombel || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9 -]/g, "")
    .slice(0, 10);
  const rawJk = String(req.body?.jk || "").trim().toUpperCase();
  const jk: "L" | "P" | "" = rawJk === "L" || rawJk === "P" ? rawJk : "";
  const password = String(req.body?.password || "");
  const active = req.body?.active !== false;

  if (!USERNAME_PATTERN.test(username)) {
    res.status(400).json({
      ok: false,
      error:
        "Username siswa minimal 3 karakter (hanya huruf kecil, angka, titik, strip, atau garis bawah).",
    });
    return;
  }
  if (nama.length < 2) {
    res.status(400).json({ ok: false, error: "Nama lengkap siswa wajib diisi (min. 2 karakter)." });
    return;
  }
  if (rawNisn && nisn.length < 4) {
    res.status(400).json({ ok: false, error: "NISN harus berupa angka yang valid (min. 4 digit)." });
    return;
  }
  if (!Number.isInteger(kelas) || kelas < 1 || kelas > 6) {
    res.status(400).json({ ok: false, error: "Pilih kelas siswa antara 1 sampai 6 SD." });
    return;
  }

  const students = loadStudents();
  const existingIdx = students.findIndex((s) => s.username === username);
  const nowIso = new Date().toISOString();

  if (existingIdx === -1) {
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ ok: false, error: "Password akun siswa baru minimal 6 karakter." });
      return;
    }
    const { salt, hash } = hashPassword(password);
    const created: StudentStored = {
      username,
      nama,
      nisn,
      kelas,
      rombel,
      jk,
      active,
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: nowIso,
      updatedAt: nowIso,
      createdBy: ownerKey,
    };
    students.push(created);
    saveStudents(students);
    res.json({
      ok: true,
      message: `Akun siswa "${nama}" (@${username}) berhasil dibuat.`,
      student: sanitizeStudent(created),
    });
    return;
  }

  const current = students[existingIdx];
  if (
    authUser.role !== "superadmin" &&
    current.createdBy.trim().toLowerCase() !== ownerKey
  ) {
    res.status(403).json({
      ok: false,
      error: "Username siswa ini sudah digunakan oleh kelas/guru lain. Pilih username berbeda.",
    });
    return;
  }

  let nextSalt = current.passwordSalt;
  let nextHash = current.passwordHash;
  let passwordChanged = false;
  if (password.length > 0) {
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ ok: false, error: "Password baru siswa minimal 6 karakter." });
      return;
    }
    const hashed = hashPassword(password);
    nextSalt = hashed.salt;
    nextHash = hashed.hash;
    passwordChanged = true;
  }

  const updated: StudentStored = {
    ...current,
    nama,
    nisn,
    kelas,
    rombel,
    jk,
    active,
    passwordSalt: nextSalt,
    passwordHash: nextHash,
    updatedAt: nowIso,
  };
  students[existingIdx] = updated;
  saveStudents(students);

  if (!active || passwordChanged) {
    for (const [tok, sess] of studentSessions.entries()) {
      if (sess.username === username) studentSessions.delete(tok);
    }
  }

  res.json({
    ok: true,
    message: `Data akun siswa "${nama}" berhasil diperbarui.`,
    student: sanitizeStudent(updated),
  });
});

app.post("/api/students/bulk", requireAuthorizedUser, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const ownerKey = getTeacherOwnerKey(authUser);
  const incoming = Array.isArray(req.body?.students) ? req.body.students : [];
  if (incoming.length === 0) {
    res.status(400).json({ ok: false, error: "Tidak ada baris siswa untuk diimport." });
    return;
  }
  if (incoming.length > 100) {
    res.status(400).json({ ok: false, error: "Maksimal 100 akun siswa per sekali import." });
    return;
  }

  const students = loadStudents();
  const nowIso = new Date().toISOString();
  let created = 0;
  let updated = 0;
  let skipped = 0;

  for (const row of incoming) {
    if (!row || typeof row !== "object") {
      skipped++;
      continue;
    }
    const obj = row as Record<string, unknown>;
    const username = String(obj.username || "").trim().toLowerCase();
    const nama = String(obj.nama || "").trim().slice(0, 120);
    const nisn = String(obj.nisn || "").replace(/\D/g, "").slice(0, 20);
    const kelas = Number.parseInt(String(obj.kelas || "4"), 10);
    const rombel = String(obj.rombel || "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9 -]/g, "")
      .slice(0, 10);
    const rawJk = String(obj.jk || "").trim().toUpperCase();
    const jk: "L" | "P" | "" = rawJk.startsWith("L") ? "L" : rawJk.startsWith("P") ? "P" : "";
    const password = String(obj.password || "");

    if (!USERNAME_PATTERN.test(username) || nama.length < 2 || !Number.isInteger(kelas) || kelas < 1 || kelas > 6) {
      skipped++;
      continue;
    }

    const idx = students.findIndex((s) => s.username === username);
    if (idx === -1) {
      if (password.length < 6 || password.length > 128) {
        skipped++;
        continue;
      }
      const { salt, hash } = hashPassword(password);
      students.push({
        username,
        nama,
        nisn,
        kelas,
        rombel,
        jk,
        active: true,
        passwordSalt: salt,
        passwordHash: hash,
        createdAt: nowIso,
        updatedAt: nowIso,
        createdBy: ownerKey,
      });
      created++;
    } else {
      const current = students[idx];
      if (authUser.role !== "superadmin" && current.createdBy.trim().toLowerCase() !== ownerKey) {
        skipped++;
        continue;
      }
      let nextSalt = current.passwordSalt;
      let nextHash = current.passwordHash;
      if (password.length >= 6 && password.length <= 128) {
        const hashed = hashPassword(password);
        nextSalt = hashed.salt;
        nextHash = hashed.hash;
      }
      students[idx] = {
        ...current,
        nama,
        nisn: nisn || current.nisn,
        kelas,
        rombel: rombel || current.rombel,
        jk: jk || current.jk || "",
        passwordSalt: nextSalt,
        passwordHash: nextHash,
        updatedAt: nowIso,
      };
      updated++;
    }
  }

  saveStudents(students);
  res.json({
    ok: true,
    created,
    updated,
    skipped,
    message: `Import selesai: ${created} ditambahkan, ${updated} diperbarui${
      skipped > 0 ? `, ${skipped} dilewati` : ""
    }.`,
  });
});

app.delete("/api/students/:username", requireAuthorizedUser, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const ownerKey = getTeacherOwnerKey(authUser);
  const username = String(req.params.username || "").trim().toLowerCase();
  if (!USERNAME_PATTERN.test(username)) {
    res.status(400).json({ ok: false, error: "Username siswa tidak valid." });
    return;
  }

  const students = loadStudents();
  const target = students.find((s) => s.username === username);
  if (!target) {
    res.status(404).json({ ok: false, error: "Akun siswa tidak ditemukan." });
    return;
  }
  if (
    authUser.role !== "superadmin" &&
    target.createdBy.trim().toLowerCase() !== ownerKey
  ) {
    res.status(403).json({
      ok: false,
      error: "Anda tidak memiliki izin menghapus akun siswa kelas lain.",
    });
    return;
  }

  const next = students.filter((s) => s.username !== username);
  saveStudents(next);

  for (const [tok, sess] of studentSessions.entries()) {
    if (sess.username === username) studentSessions.delete(tok);
  }

  res.json({ ok: true, message: `Akun siswa "${target.nama}" berhasil dihapus.` });
});

// Isolated Student CBT login/logout (tokens prefixed pa_stu_, never accepted on teacher/admin routes)
app.post("/api/student-auth/login", (req, res) => {
  const username = String(req.body?.username || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  const examToken = String(req.body?.examToken || "").trim().toUpperCase();

  if (!USERNAME_PATTERN.test(username) || !password || password.length > 128) {
    res.status(400).json({ ok: false, error: "Masukkan username dan password siswa yang valid." });
    return;
  }

  const ipRateKey = `stu_ip:${getClientIp(req)}`;
  const userRateKey = `stu_user:${username}`;
  if (
    !checkRateLimit(ipRateKey, MAX_LOGIN_FAILS) ||
    !checkRateLimit(userRateKey, MAX_USERNAME_LOGIN_FAILS)
  ) {
    res.status(429).json({
      ok: false,
      error: "Terlalu banyak percobaan gagal. Tunggu beberapa menit lalu coba kembali.",
    });
    return;
  }

  const students = loadStudents();
  const student = students.find((s) => s.username === username);
  const passwordOk = student
    ? verifyPassword(password, student.passwordSalt, student.passwordHash)
    : verifyPassword(password, DUMMY_PASSWORD_SALT, DUMMY_PASSWORD_HASH) && false;

  if (!student || !passwordOk) {
    recordLoginFail(ipRateKey);
    recordLoginFail(userRateKey);
    res.status(401).json({ ok: false, error: "Username atau password siswa salah." });
    return;
  }

  if (!student.active) {
    res.status(403).json({
      ok: false,
      error: "Akun siswa sedang dinonaktifkan. Hubungi wali kelas Anda.",
    });
    return;
  }

  const ownerKey = student.createdBy.trim().toLowerCase();
  if (!examToken || !verifyOwnerExamToken(ownerKey, examToken)) {
    recordLoginFail(ipRateKey);
    recordLoginFail(userRateKey);
    res.status(401).json({
      ok: false,
      error: "Token Ujian tidak sesuai atau sudah kedaluwarsa. Minta token aktif ke guru/pengawas.",
    });
    return;
  }

  clearLoginFails(ipRateKey);
  clearLoginFails(userRateKey);
  pruneStudentSessions();
  const token = `pa_stu_${crypto.randomBytes(32).toString("hex")}`;
  studentSessions.set(token, {
    token,
    username: student.username,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });

  res.json({
    ok: true,
    token,
    student: sanitizeStudent(student),
  });
});

app.post("/api/student-auth/logout", (req, res) => {
  const authHeader = req.headers.authorization || "";
  if (authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token.startsWith("pa_stu_")) {
      studentSessions.delete(token);
    }
  }
  res.json({ ok: true });
});

// --- Student CBT Exam APIs (strictly scoped to student.createdBy, zero answer keys/PIN leaked) ---
app.get("/api/student-cbt/active", requireStudentSession, (req, res) => {
  const student = (req as express.Request & { studentRecord?: StudentStored }).studentRecord!;
  const ownerKey = student.createdBy.trim().toLowerCase();
  const allPackets = loadJsonArray<CbtExamPacketStored>(CBT_PACKETS_FILE);
  const activePacket = allPackets.find(
    (p) => p.createdBy.trim().toLowerCase() === ownerKey && p.isActive
  );

  if (!activePacket) {
    res.status(404).json({
      ok: false,
      error: "Belum ada paket ujian yang diaktifkan oleh guru Anda saat ini.",
    });
    return;
  }
  if (!Array.isArray(activePacket.questions) || activePacket.questions.length === 0) {
    res.status(404).json({
      ok: false,
      error:
        "Paket ujian aktif belum memiliki naskah soal yang tersinkron ke server. Minta guru menekan tombol Sinkron Ulang Soal di menu Paket Ujian & CBT.",
    });
    return;
  }

  const settings = ensureOwnerCbtSettings(ownerKey);
  const sessionId = `${ownerKey}::${student.username}::${activePacket.id}`;
  const liveAll = loadJsonArray<CbtLiveSessionStored>(CBT_LIVE_FILE);
  let live = liveAll.find((s) => s.id === sessionId);
  if (!live) {
    live = {
      id: sessionId,
      studentUsername: student.username,
      studentName: student.nama,
      studentNisn: student.nisn,
      kelas: student.kelas,
      rombel: student.rombel,
      packetTitle: activePacket.title,
      answeredCount: 0,
      totalQuestions: activePacket.questions.length,
      tabSwitchCount: 0,
      status: "mengerjakan",
      lastSeenAt: new Date().toLocaleTimeString("id-ID"),
      createdBy: ownerKey,
    };
    liveAll.unshift(live);
    saveJsonArray(CBT_LIVE_FILE, liveAll.slice(0, 300));
  }

  res.json({
    ok: true,
    packet: {
      id: activePacket.id,
      title: activePacket.title,
      durationMinutes: activePacket.durationMinutes,
      schoolName: activePacket.schoolName || "LENTERA GURU",
      mapel: activePacket.mapel || activePacket.packageLabels[0] || activePacket.title,
      kelas: activePacket.kelas || student.kelas,
      fase: activePacket.fase || sdFaseOfServer(student.kelas),
      examType: activePacket.examType || "tka",
      packageLabels: activePacket.packageLabels,
      questionCount: activePacket.questions.length,
      questions: activePacket.questions.map(stripQuestionForStudent),
    },
    rules: {
      examTitle: settings.examTitle,
      showScoreAfterSubmit: settings.showScoreAfterSubmit,
      showReviewAfterSubmit: settings.showReviewAfterSubmit,
      shuffleQuestions: settings.shuffleQuestions,
      shuffleOptions: settings.shuffleOptions,
      antiCheatEnabled: settings.antiCheatEnabled,
    },
    session: {
      id: live.id,
      status: live.status,
      tabSwitchCount: live.tabSwitchCount,
      answeredCount: live.answeredCount,
      totalQuestions: live.totalQuestions,
    },
  });
});

app.post("/api/student-cbt/heartbeat", requireStudentSession, (req, res) => {
  const student = (req as express.Request & { studentRecord?: StudentStored }).studentRecord!;
  const ownerKey = student.createdBy.trim().toLowerCase();
  const packetId = Number(req.body?.packetId);
  if (!Number.isFinite(packetId)) {
    res.status(400).json({ ok: false, error: "ID paket tidak valid." });
    return;
  }

  const answeredCount = Math.max(0, Math.min(500, Math.floor(Number(req.body?.answeredCount) || 0)));
  const clientTabCount = Math.max(
    0,
    Math.min(999, Math.floor(Number(req.body?.tabSwitchCount) || 0))
  );
  const lockEvent = Boolean(req.body?.lockEvent);

  const sessionId = `${ownerKey}::${student.username}::${packetId}`;
  const liveAll = loadJsonArray<CbtLiveSessionStored>(CBT_LIVE_FILE);
  const idx = liveAll.findIndex((s) => s.id === sessionId);
  if (idx === -1) {
    res.json({
      ok: true,
      status: lockEvent ? "terkunci" : "mengerjakan",
      remoteUnlocked: false,
      tabSwitchCount: clientTabCount,
    });
    return;
  }

  const current = liveAll[idx];
  if (current.status === "selesai") {
    res.json({
      ok: true,
      status: "selesai",
      remoteUnlocked: false,
      tabSwitchCount: current.tabSwitchCount,
    });
    return;
  }

  const nextTabCount = Math.max(current.tabSwitchCount, clientTabCount);
  const nextStatus: CbtLiveSessionStored["status"] = lockEvent ? "terkunci" : current.status;
  const updated: CbtLiveSessionStored = {
    ...current,
    answeredCount,
    tabSwitchCount: nextTabCount,
    status: nextStatus,
    lastSeenAt: new Date().toLocaleTimeString("id-ID"),
  };
  liveAll[idx] = updated;
  saveJsonArray(CBT_LIVE_FILE, liveAll);

  res.json({
    ok: true,
    status: updated.status,
    remoteUnlocked: !lockEvent && updated.status === "mengerjakan",
    tabSwitchCount: updated.tabSwitchCount,
  });
});

app.post("/api/student-cbt/unlock", requireStudentSession, (req, res) => {
  const student = (req as express.Request & { studentRecord?: StudentStored }).studentRecord!;
  const ownerKey = student.createdBy.trim().toLowerCase();
  const packetId = Number(req.body?.packetId);
  const pin = String(req.body?.pin || "");

  const pinRateKey = `stu_pin:${student.username}`;
  if (!checkRateLimit(pinRateKey, 10)) {
    res.status(429).json({
      ok: false,
      error: "Terlalu banyak percobaan PIN salah. Minta guru membuka kunci dari Pantau Ujian.",
    });
    return;
  }

  if (!verifyOwnerSupervisorPin(ownerKey, pin)) {
    recordLoginFail(pinRateKey);
    res.status(401).json({ ok: false, error: "Kode PIN pengawas tidak sesuai." });
    return;
  }

  clearLoginFails(pinRateKey);
  if (Number.isFinite(packetId)) {
    const sessionId = `${ownerKey}::${student.username}::${packetId}`;
    const liveAll = loadJsonArray<CbtLiveSessionStored>(CBT_LIVE_FILE);
    const idx = liveAll.findIndex((s) => s.id === sessionId);
    if (idx !== -1 && liveAll[idx].status !== "selesai") {
      liveAll[idx] = {
        ...liveAll[idx],
        status: "mengerjakan",
        lastSeenAt: new Date().toLocaleTimeString("id-ID"),
      };
      saveJsonArray(CBT_LIVE_FILE, liveAll);
    }
  }

  res.json({ ok: true, status: "mengerjakan" });
});

app.post("/api/student-cbt/submit", requireStudentSession, (req, res) => {
  const student = (req as express.Request & { studentRecord?: StudentStored }).studentRecord!;
  const ownerKey = student.createdBy.trim().toLowerCase();
  const packetId = Number(req.body?.packetId);
  const answers = normalizeIncomingAnswers(req.body?.answers);

  const allPackets = loadJsonArray<CbtExamPacketStored>(CBT_PACKETS_FILE);
  const packet = allPackets.find(
    (p) => p.id === packetId && p.createdBy.trim().toLowerCase() === ownerKey
  );
  if (!packet || !Array.isArray(packet.questions) || packet.questions.length === 0) {
    res.status(404).json({ ok: false, error: "Paket ujian tidak ditemukan atau belum siap." });
    return;
  }

  let correctCount = 0;
  let manualCount = 0;
  let earnedPts = 0;
  let maxAutoPts = 0;
  let autoTotal = 0;
  let answeredCount = 0;

  const reviewItems = packet.questions.map((q) => {
    const userVal = answers[q.no];
    if (isStudentAnswerProvided(q, userVal)) answeredCount++;
    const check = checkStudentAnswerServer(q, userVal);
    if (check === null) {
      manualCount++;
    } else {
      autoTotal++;
      maxAutoPts += q.points;
      if (check) {
        correctCount++;
        earnedPts += q.points;
      }
    }
    return {
      no: q.no,
      type: q.type,
      level: q.level,
      ...(q.stimulus ? { stimulus: q.stimulus } : {}),
      question: q.question,
      ...(q.media && q.media.length > 0 ? { media: q.media } : {}),
      ...(q.options ? { options: q.options } : {}),
      userAnswer: userVal ?? null,
      correctSummary: formatServerAnswerSummary(q),
      correct: check,
      points: q.points,
      explanation: q.explanation,
    };
  });

  const score = maxAutoPts > 0 ? Math.round((earnedPts / maxAutoPts) * 100) : 0;
  const totalQuestions = packet.questions.length;

  // Save result automatically into teacher's Rekap Nilai
  const results = loadSoalResults();
  const attempt: SoalAttemptStored = {
    id: Date.now() + Math.floor(Math.random() * 1000),
    packageId: packet.id,
    packageTitle: packet.title,
    examType: packet.examType || "tka",
    mapel: packet.mapel || packet.packageLabels[0] || packet.title,
    kelas: packet.kelas || student.kelas,
    rombel: student.rombel,
    studentUsername: student.username,
    studentName: student.nama,
    studentNisn: student.nisn,
    score,
    earnedPts,
    maxAutoPts,
    correctCount,
    autoTotal,
    answeredCount,
    totalQuestions,
    manualCount,
    submittedAt: new Date().toLocaleString("id-ID"),
    createdBy: ownerKey,
  };
  results.unshift(attempt);
  saveSoalResults(results.slice(0, 500));

  // Mark live session as selesai
  const sessionId = `${ownerKey}::${student.username}::${packet.id}`;
  const liveAll = loadJsonArray<CbtLiveSessionStored>(CBT_LIVE_FILE);
  const idx = liveAll.findIndex((s) => s.id === sessionId);
  if (idx !== -1) {
    liveAll[idx] = {
      ...liveAll[idx],
      answeredCount,
      totalQuestions,
      status: "selesai",
      lastSeenAt: new Date().toLocaleTimeString("id-ID"),
    };
    saveJsonArray(CBT_LIVE_FILE, liveAll);
  }

  const settings = ensureOwnerCbtSettings(ownerKey);
  res.json({
    ok: true,
    message: "Jawaban ujian berhasil dikirim dan tercatat di Rekap Nilai guru.",
    showScore: settings.showScoreAfterSubmit,
    showReview: settings.showReviewAfterSubmit,
    answeredCount,
    totalQuestions,
    ...(settings.showScoreAfterSubmit
      ? { score, earnedPts, maxAutoPts, correctCount, autoTotal, manualCount }
      : {}),
    ...(settings.showReviewAfterSubmit ? { review: reviewItems } : {}),
  });
});

// --- Rekap Nilai CBT (Teacher/SuperAdmin Scoped) ---
app.get("/api/soal-results", requireAuthorizedUser, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const ownerKey = getTeacherOwnerKey(authUser);
  const all = loadSoalResults();
  const visible =
    authUser.role === "superadmin"
      ? all
      : all.filter((r) => r.createdBy.trim().toLowerCase() === ownerKey);
  visible.sort((a, b) => b.id - a.id);
  res.json({ ok: true, results: visible });
});

app.post("/api/soal-results", requireAuthorizedUser, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const ownerKey = getTeacherOwnerKey(authUser);
  const body = req.body || {};

  const studentName = String(body.studentName || "").trim().slice(0, 120);
  if (studentName.length < 2) {
    res.status(400).json({ ok: false, error: "Nama siswa wajib diisi untuk menyimpan nilai." });
    return;
  }

  const rawType = String(body.examType || "sts").toLowerCase();
  const examType: SoalAttemptStored["examType"] =
    rawType === "harian" || rawType === "sts" || rawType === "sas" || rawType === "tka"
      ? rawType
      : "sts";

  const clampInt = (val: unknown, min: number, max: number, fallback = 0) => {
    const n = Number.parseInt(String(val ?? ""), 10);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  };

  const record: SoalAttemptStored = {
    id: Date.now() + Math.floor(Math.random() * 1000),
    packageId: Number.isFinite(Number(body.packageId)) ? Math.round(Number(body.packageId)) : 0,
    packageTitle: String(body.packageTitle || "Paket Soal").trim().slice(0, 180),
    examType,
    mapel: String(body.mapel || "-").trim().slice(0, 100),
    kelas: clampInt(body.kelas, 1, 6, 4),
    rombel: String(body.rombel || "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9 -]/g, "")
      .slice(0, 10),
    studentUsername: String(body.studentUsername || "")
      .trim()
      .toLowerCase()
      .slice(0, 40),
    studentName,
    studentNisn: String(body.studentNisn || "").replace(/\D/g, "").slice(0, 20),
    score: clampInt(body.score, 0, 100, 0),
    earnedPts: clampInt(body.earnedPts, 0, 2000, 0),
    maxAutoPts: clampInt(body.maxAutoPts, 0, 2000, 0),
    correctCount: clampInt(body.correctCount, 0, 200, 0),
    autoTotal: clampInt(body.autoTotal, 0, 200, 0),
    answeredCount: clampInt(body.answeredCount, 0, 200, 0),
    totalQuestions: clampInt(body.totalQuestions, 0, 200, 0),
    manualCount: clampInt(body.manualCount, 0, 200, 0),
    submittedAt: new Date().toLocaleString("id-ID"),
    createdBy: ownerKey,
  };

  const items = loadSoalResults();
  const next = [record, ...items].slice(0, 1000);
  saveSoalResults(next);

  res.json({
    ok: true,
    message: `Nilai "${record.studentName}" (${record.score}) berhasil disimpan ke Rekap Nilai.`,
    result: record,
  });
});

app.delete("/api/soal-results/:id", requireAuthorizedUser, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const ownerKey = getTeacherOwnerKey(authUser);
  const targetId = Number(req.params.id);
  if (!Number.isFinite(targetId)) {
    res.status(400).json({ ok: false, error: "ID catatan nilai tidak valid." });
    return;
  }

  const items = loadSoalResults();
  const target = items.find((r) => r.id === targetId);
  if (!target) {
    res.status(404).json({ ok: false, error: "Catatan nilai tidak ditemukan." });
    return;
  }
  if (
    authUser.role !== "superadmin" &&
    target.createdBy.trim().toLowerCase() !== ownerKey
  ) {
    res.status(403).json({
      ok: false,
      error: "Anda tidak memiliki izin menghapus nilai kelas lain.",
    });
    return;
  }

  saveSoalResults(items.filter((r) => r.id !== targetId));
  res.json({ ok: true, message: `Catatan nilai "${target.studentName}" dihapus.` });
});

// --- CBT Settings, Token, PIN Pengawas, Exam Packets & Live Monitor ---
app.get("/api/cbt/settings", requireAuthorizedUser, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const ownerKey = getTeacherOwnerKey(authUser);
  const settings = ensureOwnerCbtSettings(ownerKey);
  res.json({ ok: true, settings: sanitizeCbtSettings(settings) });
});

app.put("/api/cbt/settings", requireAuthorizedUser, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const ownerKey = getTeacherOwnerKey(authUser);
  const current = ensureOwnerCbtSettings(ownerKey);
  const body = req.body || {};

  const examTitle =
    typeof body.examTitle === "string"
      ? body.examTitle.trim().slice(0, 140) || current.examTitle
      : current.examTitle;
  const rawPin =
    typeof body.supervisorPin === "string" ? body.supervisorPin.replace(/\D/g, "").slice(0, 8) : "";
  const supervisorPin = rawPin.length >= 4 ? rawPin : current.supervisorPin;
  const parsedRotate = Number.parseInt(String(body.autoRotateMinutes ?? current.autoRotateMinutes), 10);
  const autoRotateMinutes = Number.isFinite(parsedRotate)
    ? Math.max(5, Math.min(180, parsedRotate))
    : current.autoRotateMinutes;

  const updated: CbtSettingsStored = {
    ...current,
    examTitle,
    supervisorPin,
    autoRotateMinutes,
    showScoreAfterSubmit:
      typeof body.showScoreAfterSubmit === "boolean"
        ? body.showScoreAfterSubmit
        : current.showScoreAfterSubmit,
    showReviewAfterSubmit:
      typeof body.showReviewAfterSubmit === "boolean"
        ? body.showReviewAfterSubmit
        : current.showReviewAfterSubmit,
    shuffleQuestions:
      typeof body.shuffleQuestions === "boolean"
        ? body.shuffleQuestions
        : current.shuffleQuestions,
    shuffleOptions:
      typeof body.shuffleOptions === "boolean" ? body.shuffleOptions : current.shuffleOptions,
    antiCheatEnabled:
      typeof body.antiCheatEnabled === "boolean"
        ? body.antiCheatEnabled
        : current.antiCheatEnabled,
    updatedAt: new Date().toISOString(),
  };

  const all = loadJsonArray<CbtSettingsStored>(CBT_SETTINGS_FILE);
  const idx = all.findIndex((s) => s.ownerKey === ownerKey);
  if (idx === -1) all.push(updated);
  else all[idx] = updated;
  saveJsonArray(CBT_SETTINGS_FILE, all);

  res.json({
    ok: true,
    message: "Pengaturan ujian & proteksi CBT berhasil disimpan.",
    settings: sanitizeCbtSettings(updated),
  });
});

app.post("/api/cbt/settings/rotate-token", requireAuthorizedUser, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const ownerKey = getTeacherOwnerKey(authUser);
  const current = ensureOwnerCbtSettings(ownerKey);
  const rotateMs = Math.max(5, Math.min(180, current.autoRotateMinutes || 15)) * 60 * 1000;
  const updated: CbtSettingsStored = {
    ...current,
    token: generateSecureToken(6),
    tokenExpiresAt: Date.now() + rotateMs,
    updatedAt: new Date().toISOString(),
  };
  const all = loadJsonArray<CbtSettingsStored>(CBT_SETTINGS_FILE);
  const idx = all.findIndex((s) => s.ownerKey === ownerKey);
  if (idx === -1) all.push(updated);
  else all[idx] = updated;
  saveJsonArray(CBT_SETTINGS_FILE, all);
  res.json({ ok: true, settings: sanitizeCbtSettings(updated) });
});

app.get("/api/cbt/packets", requireAuthorizedUser, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const ownerKey = getTeacherOwnerKey(authUser);
  const all = loadJsonArray<CbtExamPacketStored>(CBT_PACKETS_FILE);
  const visible =
    authUser.role === "superadmin"
      ? all
      : all.filter((p) => p.createdBy.trim().toLowerCase() === ownerKey);
  visible.sort((a, b) => Number(b.isActive) - Number(a.isActive) || b.id - a.id);
  res.json({ ok: true, packets: visible.map(sanitizePacketForTeacher) });
});

app.post("/api/cbt/packets", requireAuthorizedUser, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const ownerKey = getTeacherOwnerKey(authUser);
  const title = String(req.body?.title || "").trim().slice(0, 160);
  const parsedDur = Number.parseInt(String(req.body?.durationMinutes || "60"), 10);
  const durationMinutes = Number.isFinite(parsedDur) ? Math.max(10, Math.min(240, parsedDur)) : 60;
  const packageIds = Array.isArray(req.body?.packageIds)
    ? req.body.packageIds.map((id: unknown) => Number(id)).filter((n: number) => Number.isFinite(n))
    : [];
  const packageLabels = Array.isArray(req.body?.packageLabels)
    ? req.body.packageLabels
        .map((l: unknown) => String(l || "").trim().slice(0, 80))
        .filter(Boolean)
        .slice(0, 20)
    : [];
  const questions = sanitizeQuestionsForStorage(req.body?.questions);
  const schoolName = String(req.body?.schoolName || "").trim().slice(0, 140);
  const mapel = String(req.body?.mapel || "").trim().slice(0, 100);
  const parsedKelas = Number.parseInt(String(req.body?.kelas || "0"), 10);
  const kelas = parsedKelas >= 1 && parsedKelas <= 6 ? parsedKelas : undefined;
  const faseRaw = String(req.body?.fase || "").toUpperCase();
  const fase = faseRaw === "A" || faseRaw === "B" || faseRaw === "C" ? faseRaw : kelas ? sdFaseOfServer(kelas) : undefined;
  const examTypeRaw = String(req.body?.examType || "");
  const examType = ALLOWED_EXAM_TYPES.has(examTypeRaw)
    ? (examTypeRaw as CbtExamPacketStored["examType"])
    : undefined;

  if (title.length < 2) {
    res.status(400).json({ ok: false, error: "Nama paket ujian wajib diisi." });
    return;
  }
  if (packageIds.length === 0 && packageLabels.length === 0) {
    res.status(400).json({ ok: false, error: "Pilih minimal 1 soal/kategori untuk paket ujian." });
    return;
  }

  const all = loadJsonArray<CbtExamPacketStored>(CBT_PACKETS_FILE);
  const ownerHasActive = all.some(
    (p) => p.createdBy.trim().toLowerCase() === ownerKey && p.isActive
  );
  const nowStr = new Date().toLocaleString("id-ID");
  const packet: CbtExamPacketStored = {
    id: Date.now() + Math.floor(Math.random() * 1000),
    title,
    durationMinutes,
    packageIds,
    packageLabels,
    isActive: !ownerHasActive,
    createdAt: nowStr,
    createdBy: ownerKey,
    ...(schoolName ? { schoolName } : {}),
    ...(mapel ? { mapel } : {}),
    ...(kelas ? { kelas } : {}),
    ...(fase ? { fase } : {}),
    ...(examType ? { examType } : {}),
    ...(questions.length > 0
      ? { questions, questionCount: questions.length, syncedAt: nowStr }
      : { questionCount: 0 }),
  };
  all.unshift(packet);
  saveJsonArray(CBT_PACKETS_FILE, all.slice(0, 100));

  res.json({
    ok: true,
    message:
      questions.length > 0
        ? `Paket ujian "${title}" dibuat (${questions.length} soal tersinkron ke server).`
        : `Paket ujian "${title}" berhasil dibuat.`,
    packet: sanitizePacketForTeacher(packet),
  });
});

app.put("/api/cbt/packets/:id/snapshot", requireAuthorizedUser, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const ownerKey = getTeacherOwnerKey(authUser);
  const targetId = Number(req.params.id);
  const all = loadJsonArray<CbtExamPacketStored>(CBT_PACKETS_FILE);
  const idx = all.findIndex((p) => p.id === targetId);
  if (idx === -1) {
    res.status(404).json({ ok: false, error: "Paket ujian tidak ditemukan." });
    return;
  }
  if (
    authUser.role !== "superadmin" &&
    all[idx].createdBy.trim().toLowerCase() !== ownerKey
  ) {
    res.status(403).json({ ok: false, error: "Anda tidak memiliki izin mengubah paket kelas lain." });
    return;
  }
  const questions = sanitizeQuestionsForStorage(req.body?.questions);
  if (questions.length === 0) {
    res.status(400).json({ ok: false, error: "Tidak ada butir soal valid untuk disinkronkan." });
    return;
  }
  const schoolName = String(req.body?.schoolName || all[idx].schoolName || "").trim().slice(0, 140);
  const mapel = String(req.body?.mapel || all[idx].mapel || "").trim().slice(0, 100);
  const parsedKelas = Number.parseInt(String(req.body?.kelas ?? all[idx].kelas ?? "0"), 10);
  const kelas = parsedKelas >= 1 && parsedKelas <= 6 ? parsedKelas : all[idx].kelas;
  const faseRaw = String(req.body?.fase || all[idx].fase || "").toUpperCase();
  const fase =
    faseRaw === "A" || faseRaw === "B" || faseRaw === "C"
      ? faseRaw
      : kelas
        ? sdFaseOfServer(kelas)
        : all[idx].fase;
  const examTypeRaw = String(req.body?.examType || all[idx].examType || "");
  const examType = ALLOWED_EXAM_TYPES.has(examTypeRaw)
    ? (examTypeRaw as CbtExamPacketStored["examType"])
    : all[idx].examType;
  const nowStr = new Date().toLocaleString("id-ID");

  all[idx] = {
    ...all[idx],
    questions,
    questionCount: questions.length,
    syncedAt: nowStr,
    ...(schoolName ? { schoolName } : {}),
    ...(mapel ? { mapel } : {}),
    ...(kelas ? { kelas } : {}),
    ...(fase ? { fase } : {}),
    ...(examType ? { examType } : {}),
  };
  saveJsonArray(CBT_PACKETS_FILE, all);
  res.json({
    ok: true,
    message: `${questions.length} soal pada paket "${all[idx].title}" berhasil disinkronkan ke server.`,
    packet: sanitizePacketForTeacher(all[idx]),
  });
});

app.post("/api/cbt/packets/:id/activate", requireAuthorizedUser, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const ownerKey = getTeacherOwnerKey(authUser);
  const targetId = Number(req.params.id);
  const all = loadJsonArray<CbtExamPacketStored>(CBT_PACKETS_FILE);
  const target = all.find((p) => p.id === targetId);
  if (!target) {
    res.status(404).json({ ok: false, error: "Paket ujian tidak ditemukan." });
    return;
  }
  if (
    authUser.role !== "superadmin" &&
    target.createdBy.trim().toLowerCase() !== ownerKey
  ) {
    res.status(403).json({ ok: false, error: "Anda tidak memiliki izin mengubah paket kelas lain." });
    return;
  }

  const targetOwner = target.createdBy.trim().toLowerCase();
  const next = all.map((p) =>
    p.createdBy.trim().toLowerCase() === targetOwner
      ? { ...p, isActive: p.id === targetId }
      : p
  );
  saveJsonArray(CBT_PACKETS_FILE, next);
  const visible =
    authUser.role === "superadmin"
      ? next
      : next.filter((p) => p.createdBy.trim().toLowerCase() === ownerKey);
  visible.sort((a, b) => Number(b.isActive) - Number(a.isActive) || b.id - a.id);

  res.json({
    ok: true,
    message: `Paket "${target.title}" kini aktif.`,
    packets: visible.map(sanitizePacketForTeacher),
  });
});

app.delete("/api/cbt/packets/:id", requireAuthorizedUser, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const ownerKey = getTeacherOwnerKey(authUser);
  const targetId = Number(req.params.id);
  const all = loadJsonArray<CbtExamPacketStored>(CBT_PACKETS_FILE);
  const target = all.find((p) => p.id === targetId);
  if (!target) {
    res.status(404).json({ ok: false, error: "Paket ujian tidak ditemukan." });
    return;
  }
  if (
    authUser.role !== "superadmin" &&
    target.createdBy.trim().toLowerCase() !== ownerKey
  ) {
    res.status(403).json({ ok: false, error: "Anda tidak memiliki izin menghapus paket kelas lain." });
    return;
  }
  saveJsonArray(
    CBT_PACKETS_FILE,
    all.filter((p) => p.id !== targetId)
  );
  res.json({ ok: true, message: `Paket "${target.title}" dihapus.` });
});

app.get("/api/cbt/live", requireAuthorizedUser, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const ownerKey = getTeacherOwnerKey(authUser);
  const all = loadJsonArray<CbtLiveSessionStored>(CBT_LIVE_FILE);
  const visible =
    authUser.role === "superadmin"
      ? all
      : all.filter((s) => s.createdBy.trim().toLowerCase() === ownerKey);
  res.json({ ok: true, sessions: visible });
});

app.post("/api/cbt/live/reset/:id", requireAuthorizedUser, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const ownerKey = getTeacherOwnerKey(authUser);
  const targetId = String(req.params.id || "");
  const all = loadJsonArray<CbtLiveSessionStored>(CBT_LIVE_FILE);
  const idx = all.findIndex((s) => s.id === targetId);
  if (idx === -1) {
    res.status(404).json({ ok: false, error: "Data peserta tidak ditemukan." });
    return;
  }
  if (
    authUser.role !== "superadmin" &&
    all[idx].createdBy.trim().toLowerCase() !== ownerKey
  ) {
    res.status(403).json({ ok: false, error: "Tidak memiliki izin mengubah sesi kelas lain." });
    return;
  }
  all[idx] = { ...all[idx], status: "mengerjakan", lastSeenAt: new Date().toLocaleTimeString("id-ID") };
  saveJsonArray(CBT_LIVE_FILE, all);
  res.json({ ok: true, message: `Kunci layar "${all[idx].studentName}" dibuka kembali.` });
});

app.delete("/api/cbt/live/:id", requireAuthorizedUser, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser!;
  const ownerKey = getTeacherOwnerKey(authUser);
  const targetId = String(req.params.id || "");
  const all = loadJsonArray<CbtLiveSessionStored>(CBT_LIVE_FILE);
  const target = all.find((s) => s.id === targetId);
  if (!target) {
    res.status(404).json({ ok: false, error: "Data pantauan tidak ditemukan." });
    return;
  }
  if (
    authUser.role !== "superadmin" &&
    target.createdBy.trim().toLowerCase() !== ownerKey
  ) {
    res.status(403).json({ ok: false, error: "Tidak memiliki izin menghapus sesi kelas lain." });
    return;
  }
  saveJsonArray(
    CBT_LIVE_FILE,
    all.filter((s) => s.id !== targetId)
  );
  res.json({ ok: true, message: "Data pantauan peserta dihapus." });
});

// Update global default AI relay priority mode (SuperAdmin only)
app.put("/api/settings/engine", requireSuperAdmin, (req, res) => {
  const nextMode = String(req.body?.engineMode || "auto");
  if (!ALLOWED_ENGINE_MODES.has(nextMode)) {
    res.status(400).json({ ok: false, error: "Pilihan mode mesin AI tidak valid." });
    return;
  }
  engineMode = nextMode as EngineMode;
  res.json({
    ok: true,
    message: "Prioritas mesin AI berhasil disimpan.",
    engineMode,
    aiConfigured: {
      gemini: Boolean(ai),
      groq: Boolean(GROQ_API_KEY),
    },
  });
});

// AI document generation with 10-layer anti-limit relay (Google OR Local allowlist enforced)
app.post("/api/generate", requireAuthorizedUser, async (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser;
  const prompt = String(req.body?.prompt || "").trim();
  const system = String(req.body?.system || "").trim();
  const requestedModel = String(req.body?.model || "").trim();

  if (!prompt || prompt.length > MAX_PROMPT_LENGTH) {
    res.status(400).json({ ok: false, error: "Prompt tidak valid atau terlalu panjang." });
    return;
  }
  if (!system || system.length > MAX_SYSTEM_LENGTH) {
    res.status(400).json({ ok: false, error: "Instruksi sistem tidak valid." });
    return;
  }

  const storedMode = authUser?.idToken ? await fetchStoredEngineMode(authUser.idToken) : undefined;
  const candidates = buildEngineCandidates(requestedModel, storedMode);
  if (!candidates.length) {
    res.status(503).json({
      ok: false,
      error: "Layanan AI belum aktif di server. Pastikan GEMINI_API_KEY telah diatur pada menu Settings > Secrets.",
    });
    return;
  }

  const errors: string[] = [];
  const schoolId = authUser?.schoolId;
  const geminiSource = getGeminiClientForSchool(schoolId).source;
  for (let i = 0; i < candidates.length; i++) {
    const candidate = candidates[i];
    try {
      const text =
        candidate.provider === "gemini"
          ? await callGemini(candidate.model, prompt, system, schoolId)
          : await callGroq(candidate.model, prompt, system, schoolId);

      res.json({
        ok: true,
        text,
        model: candidate.label,
        provider: candidate.provider,
        keySource: candidate.provider === "gemini" ? geminiSource : getGroqKeyForSchool(schoolId) !== GROQ_API_KEY ? "school" : "default",
      });
      return;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal menghubungi layanan AI.";
      errors.push(`${candidate.label}: ${msg}`);

      if (msg.includes("API_KEY_INVALID") || msg.includes("PERMISSION_DENIED") || msg.includes("403")) {
        res.status(502).json({
          ok: false,
          error: "Kunci API Gemini perlu diperiksa pada menu Settings > Secrets.",
        });
        return;
      }

      if (i < candidates.length - 1) {
        await delay(500 * (i + 1));
      }
    }
  }

  console.error("All AI relay engines failed:", errors[0] || "unknown error");
  res.status(502).json({
    ok: false,
    error: "Semua mesin AI sedang sibuk atau belum merespons. Silakan coba beberapa saat lagi.",
  });
});

// PJOK-2 Quiz Bank AI Generator (reuses LENTERA-GURU auth & school-scoped Gemini client)
const PJOK_MODEL_CATALOG = [
  { id: "gemini-helium", label: "Gemini Helium — Cepat & Akurat", description: "Utama untuk soal PJOK Kurikulum Merdeka", group: "utama" },
  { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite — Hemat Kuota", description: "Kuota besar untuk pemakaian ramai di kelas", group: "cadangan" },
  { id: "gemini-4-hydrogen", label: "Gemini 4 Hydrogen — Penalaran Dalam", description: "Cocok untuk soal analisis & HOTS", group: "cadangan" },
] as const;

const PJOK_VALID_TECHNIQUES = new Set<string>([
  "passing_bawah", "passing_atas", "servis_bawah", "servis_atas", "blocking", "smash", "dig",
  "sb_passing_dalam", "sb_kontrol_bola", "sb_menendang_punggung", "sb_sundulan", "sb_lemparan_dalam", "sb_kiper", "sb_dribbling",
  "bk_chest_pass", "bk_bounce_pass", "bk_overhead_pass", "bk_dribble", "bk_shooting", "bk_layup",
  "at_lari_f1", "at_start_jongkok", "at_lari_sprint", "at_estafet", "at_lari_gawang", "at_lompat_jauh", "at_tolak_peluru",
  "bt_servis_pendek", "bt_servis_panjang", "bt_lob", "bt_smash", "bt_dropshot", "bt_footwork",
  "sn_guling_depan", "sn_guling_belakang", "sn_sikap_lilin", "sn_kayang", "sn_keseimbangan", "sn_meroda",
]);

const PJOK_TECHNIQUE_LABELS: Record<string, string> = {
  passing_bawah: "Passing Bawah (Bola Voli)",
  passing_atas: "Passing Atas (Bola Voli)",
  servis_bawah: "Servis Bawah (Bola Voli)",
  servis_atas: "Servis Atas (Bola Voli)",
  blocking: "Blocking / Tutup Net (Bola Voli)",
  smash: "Smash / Spike (Bola Voli)",
  dig: "Dig / Bertahan Rendah (Bola Voli)",
  sb_passing_dalam: "Passing Kaki Dalam (Sepak Bola)",
  sb_kontrol_bola: "Kontrol Bola (Sepak Bola)",
  sb_menendang_punggung: "Shooting Punggung Kaki (Sepak Bola)",
  sb_sundulan: "Menyundul / Heading (Sepak Bola)",
  sb_lemparan_dalam: "Lemparan Ke Dalam / Throw-In (Sepak Bola)",
  sb_kiper: "Reaksi Kiper / Penjaga Gawang (Sepak Bola)",
  sb_dribbling: "Dribbling & Kontrol Cepat (Sepak Bola)",
  bk_chest_pass: "Chest Pass / Operan Dada (Bola Basket)",
  bk_bounce_pass: "Bounce Pass / Operan Pantul (Bola Basket)",
  bk_overhead_pass: "Overhead Pass / Operan Atas Kepala (Bola Basket)",
  bk_dribble: "Dribble / Memantulkan Bola (Bola Basket)",
  bk_shooting: "Shooting / Jump Shot (Bola Basket)",
  bk_layup: "Lay-Up (Bola Basket)",
  at_lari_f1: "Lari Formula 1 / Kids’ Athletics (Atletik)",
  at_start_jongkok: "Start Jongkok (Atletik)",
  at_lari_sprint: "Lari Sprint 100 m (Atletik)",
  at_estafet: "Lari Estafet 4×100 m (Atletik)",
  at_lari_gawang: "Lari Gawang (Atletik)",
  at_lompat_jauh: "Lompat Jauh (Atletik)",
  at_tolak_peluru: "Tolak Peluru (Atletik)",
  bt_servis_pendek: "Servis Pendek Backhand (Bulu Tangkis)",
  bt_servis_panjang: "Servis Panjang Forehand (Bulu Tangkis)",
  bt_lob: "Pukulan Lob / Clear (Bulu Tangkis)",
  bt_smash: "Smash / Jump Smash (Bulu Tangkis)",
  bt_dropshot: "Dropshot Halus (Bulu Tangkis)",
  bt_footwork: "Footwork & Split-Step (Bulu Tangkis)",
  sn_guling_depan: "Guling Depan (Senam Lantai)",
  sn_guling_belakang: "Guling Belakang (Senam Lantai)",
  sn_sikap_lilin: "Sikap Lilin (Senam Lantai)",
  sn_kayang: "Sikap Kayang (Senam Lantai)",
  sn_keseimbangan: "Sikap Pesawat Terbang (Senam Lantai)",
  sn_meroda: "Meroda / Cartwheel (Senam Lantai)",
};

app.get("/api/quiz/models", (_req, res) => {
  res.json({
    defaultMode: "auto",
    relayOrder: PJOK_MODEL_CATALOG.map((m) => m.id),
    models: PJOK_MODEL_CATALOG,
  });
});

app.post("/api/quiz/generate", requireAuthorizedUser, async (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser;
  const { client: quizAi } = getGeminiClientForSchool(authUser?.schoolId);
  if (!quizAi) {
    res.status(503).json({
      error: "GEMINI_API_KEY belum aktif di server. Periksa pengaturan di Settings > Secrets.",
    });
    return;
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const rawTech = String(body.techniqueId ?? "all");
  const techniqueId = rawTech === "all" ? "all" : PJOK_VALID_TECHNIQUES.has(rawTech) ? rawTech : "passing_bawah";
  const rawCount = Number(body.count ?? 5);
  const count = Number.isFinite(rawCount) ? Math.max(1, Math.min(20, Math.round(rawCount))) : 5;
  const rawDiff = String(body.difficulty ?? "sedang");
  const difficulty = rawDiff === "mudah" || rawDiff === "sulit" ? rawDiff : "sedang";
  const rawModelMode = String(body.modelMode ?? "auto");
  const topicFocus = String(body.topicFocus ?? "").replace(/\s+/g, " ").trim().slice(0, 180);
  const gradeLevel = String(body.gradeLevel ?? "").replace(/\s+/g, " ").trim().slice(0, 60) || "Kelas 5 (Fase C)";

  const sportLabel =
    techniqueId === "all"
      ? "bola voli, sepak bola, bola basket, atletik, bulu tangkis, dan senam lantai"
      : techniqueId.startsWith("bt_")
        ? "bulu tangkis"
        : techniqueId.startsWith("sn_")
          ? "senam lantai"
          : techniqueId.startsWith("at_")
            ? "atletik"
            : techniqueId.startsWith("bk_")
              ? "bola basket"
              : techniqueId.startsWith("sb_")
                ? "sepak bola"
                : "bola voli";

  const targetDesc =
    techniqueId === "all"
      ? "campuran seimbang antara teknik Bola Voli, Sepak Bola, Bola Basket, Atletik, Bulu Tangkis, dan Senam Lantai sesuai daftar techniqueId"
      : `khusus teknik ${PJOK_TECHNIQUE_LABELS[techniqueId] || techniqueId} (techniqueId: "${techniqueId}")`;

  const difficultyDesc =
    difficulty === "mudah"
      ? "Mudah (konsep dasar untuk pemahaman awal siswa)"
      : difficulty === "sulit"
        ? "Sulit / HOTS (analisis kesalahan gerakan, sebab-akibat, dan koreksi teknik)"
        : "Sedang (aplikasi teknik dan posisi tubuh yang benar)";

  const promptText = [
    `Buat tepat ${count} soal pilihan ganda PJOK ${sportLabel} dalam Bahasa Indonesia sesuai Kurikulum Merdeka.`,
    `Jenjang sasaran: ${gradeLevel}.`,
    `Materi teknik: ${targetDesc}.`,
    `Tingkat kesulitan: ${difficultyDesc}.`,
    topicFocus ? `Fokus tambahan dari guru: ${topicFocus}.` : "",
    "Pastikan setiap soal memiliki tepat 4 pilihan jawaban (options) yang singkat, jelas, tidak ambigu, dan hanya 1 jawaban benar (correctIndex 0-3). Sertakan explanation singkat 1 kalimat.",
  ]
    .filter(Boolean)
    .join("\n");

  const defaultOrder = PJOK_MODEL_CATALOG.map((m) => m.id) as string[];
  const queue =
    rawModelMode !== "auto" && defaultOrder.includes(rawModelMode)
      ? [rawModelMode, ...defaultOrder.filter((id) => id !== rawModelMode)]
      : defaultOrder;
  const labelMap = new Map<string, string>(PJOK_MODEL_CATALOG.map((m) => [m.id, m.label]));

  const responseSchema = {
    type: "array",
    items: {
      type: "object",
      properties: {
        techniqueId: { type: "string", enum: Array.from(PJOK_VALID_TECHNIQUES) },
        prompt: { type: "string" },
        options: { type: "array", items: { type: "string" } },
        correctIndex: { type: "integer" },
        explanation: { type: "string" },
      },
      required: ["techniqueId", "prompt", "options", "correctIndex", "explanation"],
    },
  };

  const attempts: Array<{ model: string; label: string; ok: boolean; reason?: string }> = [];
  let lastReason = "Semua model AI gagal merespons.";

  for (let i = 0; i < queue.length; i++) {
    const model = queue[i];
    const label = labelMap.get(model) || model;
    try {
      const interaction = await quizAi.interactions.create({
        model,
        input: promptText,
        system_instruction:
          "Anda adalah guru PJOK Indonesia ahli bola voli, sepak bola, bola basket, atletik, bulu tangkis, dan senam lantai. Keluarkan HANYA array JSON sesuai skema tanpa teks pembuka atau penutup.",
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: responseSchema,
        },
      });
      const cleaned = (interaction.output_text || "")
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();
      const parsed = JSON.parse(cleaned) as unknown;
      const arr = Array.isArray(parsed) ? parsed : [];
      const questions = arr
        .slice(0, count)
        .map((raw) => {
          const obj = (raw ?? {}) as Record<string, unknown>;
          const rawT = String(obj.techniqueId ?? "");
          const tech =
            techniqueId !== "all"
              ? techniqueId
              : PJOK_VALID_TECHNIQUES.has(rawT)
                ? rawT
                : "passing_bawah";
          const prompt = String(obj.prompt ?? "").replace(/\s+/g, " ").trim().slice(0, 420);
          const options = (Array.isArray(obj.options) ? obj.options : [])
            .slice(0, 4)
            .map((o) => String(o ?? "").replace(/\s+/g, " ").trim().slice(0, 180));
          const idxNum = Number(obj.correctIndex);
          const correctIndex = Number.isInteger(idxNum) && idxNum >= 0 && idxNum <= 3 ? idxNum : -1;
          const explanation = String(obj.explanation ?? "").replace(/\s+/g, " ").trim().slice(0, 320);
          if (!prompt || options.length !== 4 || options.some((o) => !o) || correctIndex === -1) {
            return null;
          }
          return {
            techniqueId: tech,
            prompt,
            options: [options[0], options[1], options[2], options[3]],
            correctIndex,
            explanation,
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null);

      if (questions.length === 0) throw new Error("Format soal JSON tidak valid");

      attempts.push({ model, label, ok: true });
      res.json({
        questions,
        usedModel: model,
        usedLabel: label,
        relayedFrom: attempts.filter((a) => !a.ok).map((a) => a.label),
        attempts,
      });
      return;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal menghubungi model";
      lastReason = msg.includes("429") ? "Limit kuota (429)" : "Gagal merespons";
      attempts.push({ model, label, ok: false, reason: lastReason });
      if (msg.includes("API_KEY_INVALID") || msg.includes("403")) break;
      if (i < queue.length - 1) await delay(200);
    }
  }

  res.status(502).json({
    error: `Estafet AI PJOK belum berhasil (${lastReason}). Silakan coba beberapa saat lagi.`,
    attempts,
  });
});

// Automatically analyze a silent PJOK MP4 video (keyframes + metadata) and generate
// synced Indonesian elementary PE coaching narration via Gemini Interactions API.
const ALLOWED_VIDEO_NARRATION_CABORS = new Set([
  "bola_voli",
  "sepak_bola",
  "bola_basket",
  "bulu_tangkis",
  "atletik",
  "senam_lantai",
  "pjok",
]);
const ALLOWED_FRAME_MIMES = new Set(["image/jpeg", "image/webp", "image/png"]);
const BASE64_PATTERN = /^[A-Za-z0-9+/=]+$/;

interface SharedVideoNarrationRecord {
  videoKey: string;
  cabor: string;
  title: string;
  fileName: string;
  source: "ai" | "manual";
  segments: Array<{
    id: string;
    label: string;
    text: string;
    startPct: number;
    endPct: number;
  }>;
  quiz: Array<{
    id: string;
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
  updatedAt: string;
  updatedBy: string;
}

function makePjokVideoKey(cabor: string, fileName: string, title: string): string {
  const normalized = `${cabor.toLowerCase().trim()}:${(fileName || title).toLowerCase().trim()}`;
  const hash = crypto.createHash("sha256").update(normalized).digest("hex").slice(0, 32);
  return `v_${hash}`;
}

function toFirestoreValue(val: unknown): Record<string, unknown> {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === "boolean") return { booleanValue: val };
  if (typeof val === "number") {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (typeof val === "string") return { stringValue: val };
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map((item) => toFirestoreValue(item)) } };
  }
  if (typeof val === "object") {
    const fields: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      fields[k] = toFirestoreValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function fromFirestoreValue(raw: unknown): unknown {
  if (!raw || typeof raw !== "object") return undefined;
  const obj = raw as Record<string, unknown>;
  if ("stringValue" in obj) return obj.stringValue;
  if ("integerValue" in obj) return Number(obj.integerValue);
  if ("doubleValue" in obj) return Number(obj.doubleValue);
  if ("booleanValue" in obj) return Boolean(obj.booleanValue);
  if ("timestampValue" in obj) return obj.timestampValue;
  if ("nullValue" in obj) return null;
  if ("arrayValue" in obj) {
    const arr = (obj.arrayValue as { values?: unknown[] })?.values;
    return Array.isArray(arr) ? arr.map((v) => fromFirestoreValue(v)) : [];
  }
  if ("mapValue" in obj) {
    const fields = (obj.mapValue as { fields?: Record<string, unknown> })?.fields || {};
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = fromFirestoreValue(v);
    }
    return out;
  }
  return undefined;
}

function sanitizeStoredSharedNarration(raw: unknown): SharedVideoNarrationRecord | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const videoKey = String(obj.videoKey || "").trim();
  if (!/^[a-zA-Z0-9_\-]{1,128}$/.test(videoKey)) return null;
  const segments = Array.isArray(obj.segments)
    ? obj.segments
        .slice(0, 5)
        .map((s, i) => {
          const item = (s || {}) as Record<string, unknown>;
          return {
            id: String(item.id || `ai_${i}`).slice(0, 40),
            label: String(item.label || `Tahap ${i + 1}`).slice(0, 40),
            text: String(item.text || "").slice(0, 600),
            startPct: Number.isFinite(Number(item.startPct)) ? Number(item.startPct) : 0,
            endPct: Number.isFinite(Number(item.endPct)) ? Number(item.endPct) : 100,
          };
        })
        .filter((s) => s.text.length >= 12)
    : [];
  if (segments.length < 2) return null;

  const quiz = Array.isArray(obj.quiz)
    ? obj.quiz
        .slice(0, 3)
        .map((q, i) => {
          const item = (q || {}) as Record<string, unknown>;
          const options = Array.isArray(item.options)
            ? item.options.slice(0, 3).map((o) => String(o || "").slice(0, 120)).filter(Boolean)
            : [];
          const ci = Math.round(Number(item.correctIndex));
          return {
            id: String(item.id || `ai_q_${i}`).slice(0, 40),
            question: String(item.question || "").slice(0, 260),
            options,
            correctIndex: Number.isFinite(ci) && ci >= 0 && ci < options.length ? ci : 0,
            explanation: String(item.explanation || "").slice(0, 260),
          };
        })
        .filter((q) => q.question.length >= 8 && q.options.length === 3)
    : [];

  return {
    videoKey,
    cabor: String(obj.cabor || "pjok").slice(0, 40),
    title: String(obj.title || "").slice(0, 180),
    fileName: String(obj.fileName || "").slice(0, 180),
    source: obj.source === "manual" ? "manual" : "ai",
    segments,
    quiz,
    updatedAt: String(obj.updatedAt || new Date().toISOString()),
    updatedBy: String(obj.updatedBy || "").slice(0, 128),
  };
}

function loadSharedNarrationsLocal(): SharedVideoNarrationRecord[] {
  return loadJsonArray<SharedVideoNarrationRecord>(PJOK_VIDEO_NARRATIONS_FILE);
}

function saveSharedNarrationLocal(record: SharedVideoNarrationRecord): void {
  const list = loadSharedNarrationsLocal();
  const idx = list.findIndex((item) => item.videoKey === record.videoKey);
  if (idx >= 0) {
    list[idx] = record;
  } else {
    list.push(record);
  }
  saveJsonArray(PJOK_VIDEO_NARRATIONS_FILE, list.slice(-200));
}

async function readSharedNarration(
  videoKey: string,
  authUser?: VerifiedUser
): Promise<SharedVideoNarrationRecord | null> {
  // Prefer Firestore if configured and caller has a Firebase ID token (zero IAM)
  if (FIREBASE_PROJECT_ID && FIRESTORE_DATABASE_ID && authUser?.idToken) {
    try {
      const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        FIREBASE_PROJECT_ID
      )}/databases/${encodeURIComponent(
        FIRESTORE_DATABASE_ID
      )}/documents/pjok_video_narrations/${encodeURIComponent(videoKey)}`;
      const fsRes = await fetch(docUrl, {
        headers: { Authorization: `Bearer ${authUser.idToken}` },
      });
      if (fsRes.ok) {
        const docData = (await fsRes.json()) as { fields?: Record<string, unknown> };
        const plain: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(docData.fields || {})) {
          plain[k] = fromFirestoreValue(v);
        }
        const parsed = sanitizeStoredSharedNarration(plain);
        if (parsed) {
          saveSharedNarrationLocal(parsed);
          return parsed;
        }
      }
    } catch {
      // Gracefully fall back to shared server store
    }
  }

  const localHit = loadSharedNarrationsLocal().find((item) => item.videoKey === videoKey);
  return localHit ? sanitizeStoredSharedNarration(localHit) : null;
}

async function writeSharedNarration(
  record: SharedVideoNarrationRecord,
  authUser?: VerifiedUser
): Promise<{ savedToCloud: boolean }> {
  saveSharedNarrationLocal(record);

  if (!FIREBASE_PROJECT_ID || !FIRESTORE_DATABASE_ID || !authUser?.idToken) {
    return { savedToCloud: false };
  }

  try {
    const docPath = `projects/${encodeURIComponent(
      FIREBASE_PROJECT_ID
    )}/databases/${encodeURIComponent(
      FIRESTORE_DATABASE_ID
    )}/documents/pjok_video_narrations/${encodeURIComponent(record.videoKey)}`;
    const docUrl = `https://firestore.googleapis.com/v1/${docPath}`;

    const checkRes = await fetch(docUrl, {
      headers: { Authorization: `Bearer ${authUser.idToken}` },
    });
    const exists = checkRes.ok;

    const baseFields: Record<string, unknown> = {
      title: toFirestoreValue(record.title),
      fileName: toFirestoreValue(record.fileName),
      source: toFirestoreValue(record.source),
      segments: toFirestoreValue(record.segments),
      quiz: toFirestoreValue(record.quiz),
      updatedBy: toFirestoreValue(authUser.uid),
    };
    const fieldTransforms: Array<Record<string, string>> = [
      { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" },
    ];
    let updateMask: { fieldPaths: string[] } | undefined;

    if (!exists) {
      baseFields.videoKey = toFirestoreValue(record.videoKey);
      baseFields.cabor = toFirestoreValue(record.cabor);
      baseFields.createdBy = toFirestoreValue(authUser.uid);
      fieldTransforms.push({ fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" });
    } else {
      updateMask = {
        fieldPaths: ["title", "fileName", "source", "segments", "quiz", "updatedBy"],
      };
    }

    const commitUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      FIREBASE_PROJECT_ID
    )}/databases/${encodeURIComponent(FIRESTORE_DATABASE_ID)}/documents:commit`;
    const commitRes = await fetch(commitUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authUser.idToken}`,
      },
      body: JSON.stringify({
        writes: [
          {
            update: {
              name: docPath,
              fields: baseFields,
            },
            ...(updateMask ? { updateMask } : {}),
            updateTransforms: fieldTransforms,
          },
        ],
      }),
    });

    return { savedToCloud: commitRes.ok };
  } catch {
    return { savedToCloud: false };
  }
}

app.get("/api/pjok/video-narration", requireAuthorizedUser, async (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser;
  const title = String(req.query?.title || "").replace(/\s+/g, " ").trim().slice(0, 120);
  const fileName = String(req.query?.fileName || "").replace(/\s+/g, " ").trim().slice(0, 180);
  const rawCabor = String(req.query?.cabor || "pjok").trim().toLowerCase();
  const cabor = ALLOWED_VIDEO_NARRATION_CABORS.has(rawCabor) ? rawCabor : "pjok";

  if (!title && !fileName) {
    res.json({ ok: true, found: false });
    return;
  }

  const videoKey = makePjokVideoKey(cabor, fileName, title);
  const record = await readSharedNarration(videoKey, authUser);
  if (!record) {
    res.json({ ok: true, found: false, videoKey });
    return;
  }

  res.json({
    ok: true,
    found: true,
    videoKey,
    narration: record,
  });
});

app.post("/api/pjok/video-narrate", requireAuthorizedUser, async (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser;
  const title = String(req.body?.title || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
  const fileName = String(req.body?.fileName || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);
  const rawCabor = String(req.body?.cabor || "pjok").trim().toLowerCase();
  const cabor = ALLOWED_VIDEO_NARRATION_CABORS.has(rawCabor) ? rawCabor : "pjok";
  const rawDuration = Number(req.body?.durationSec);
  const durationSec =
    Number.isFinite(rawDuration) && rawDuration > 0
      ? Math.min(3600, Math.round(rawDuration * 10) / 10)
      : 0;

  if (!title && !fileName) {
    res.status(400).json({ ok: false, error: "Judul atau nama file video wajib diisi." });
    return;
  }

  const rawFrames = Array.isArray(req.body?.frames) ? req.body.frames.slice(0, 4) : [];
  const validFrames: Array<{ pct: number; mimeType: string; data: string }> = [];
  for (const frame of rawFrames) {
    if (!frame || typeof frame !== "object") continue;
    const mimeType = String((frame as { mimeType?: unknown }).mimeType || "")
      .trim()
      .toLowerCase();
    const data = String((frame as { data?: unknown }).data || "").trim();
    const pctRaw = Number((frame as { pct?: unknown }).pct);
    const pct = Number.isFinite(pctRaw) ? Math.max(0, Math.min(100, Math.round(pctRaw))) : 50;
    if (
      ALLOWED_FRAME_MIMES.has(mimeType) &&
      data.length > 64 &&
      data.length <= 350000 &&
      BASE64_PATTERN.test(data)
    ) {
      validFrames.push({ pct, mimeType, data });
    }
  }

  const { client } = getGeminiClientForSchool(authUser?.schoolId);
  if (!client) {
    res.status(503).json({
      ok: false,
      error: "Layanan AI belum aktif di server untuk membaca video ini.",
    });
    return;
  }

  const caborName = cabor.replace(/_/g, " ");
  const promptText = [
    `Video PJOK SD: "${title || fileName}" (file: "${fileName || title}", cabang: ${caborName}${durationSec > 0 ? `, durasi sekitar ${Math.round(durationSec)} detik` : ""}).`,
    validFrames.length > 0
      ? `Berikut ${validFrames.length} cuplikan visual dari awal sampai akhir video (${validFrames.map((f) => `${f.pct}%`).join(", ")}). Amati posisi tubuh, tangan, kaki, bola/alat, dan alur gerakannya secara akurat.`
      : "Tidak ada cuplikan gambar yang bisa diambil, jadi susun narasi teknik yang akurat berdasarkan judul dan cabang olahraganya.",
    "Buat tepat 4 segmen narasi suara guru PJOK SD dalam Bahasa Indonesia yang ramah, semangat, singkat, jelas, dan mudah diikuti siswa (masing-masing 2-3 kalimat pendek, tanpa markdown/emoji/simbol aneh).",
    "Bagi waktu startPct dan endPct secara berurutan dari 0 sampai 100 (misalnya 0-22, 22-50, 50-78, 78-100).",
    "Buat juga tepat 2 pertanyaan kuis pemahaman singkat khusus siswa SD (Bahasa Indonesia sederhana) dengan 3 pilihan jawaban singkat (options) dan 1 kalimat penjelasan ramah (explanation) serta correctIndex (0, 1, atau 2).",
  ].join("\n");

  const inputBlocks: Array<
    | { type: "text"; text: string }
    | { type: "image"; mime_type: string; data: string }
  > = validFrames.map((f) => ({
    type: "image" as const,
    mime_type: f.mimeType,
    data: f.data,
  }));
  inputBlocks.push({ type: "text", text: promptText });

  const schema = {
    type: "object",
    properties: {
      segments: {
        type: "array",
        items: {
          type: "object",
          properties: {
            label: { type: "string", description: "Label singkat tahap (contoh: Pembuka, Sikap Awal, Gerak Inti, Sikap Akhir)." },
            text: { type: "string", description: "Narasi lisan Bahasa Indonesia yang siap dibacakan guru." },
            startPct: { type: "number", description: "Persen mulai segmen (0-95)." },
            endPct: { type: "number", description: "Persen selesai segmen (5-100)." },
          },
          required: ["label", "text", "startPct", "endPct"],
        },
      },
      quiz: {
        type: "array",
        items: {
          type: "object",
          properties: {
            question: { type: "string", description: "Pertanyaan singkat dan jelas untuk siswa SD." },
            options: {
              type: "array",
              items: { type: "string" },
              description: "Tepat 3 pilihan jawaban singkat.",
            },
            correctIndex: { type: "number", description: "Indeks jawaban benar: 0, 1, atau 2." },
            explanation: { type: "string", description: "1 kalimat penjelasan singkat dan ramah untuk siswa SD." },
          },
          required: ["question", "options", "correctIndex", "explanation"],
        },
      },
    },
    required: ["segments", "quiz"],
  };

  const modelsToTry = ["gemini-helium", "gemini-3.5-flash-lite"];
  let lastErrMsg = "Model AI tidak merespons.";

  for (const model of modelsToTry) {
    try {
      const interaction = await client.interactions.create({
        model,
        input: inputBlocks,
        system_instruction:
          "Kamu adalah Guru PJOK Sekolah Dasar Indonesia yang ceria, jelas, dan mengutamakan keselamatan gerak siswa. Berikan hanya JSON valid sesuai skema.",
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema,
        },
        generation_config: { thinking_level: "low" },
        store: false,
      });

      const rawJson = (interaction.output_text || "").trim();
      const parsed = JSON.parse(rawJson) as {
        segments?: Array<{
          label?: unknown;
          text?: unknown;
          startPct?: unknown;
          endPct?: unknown;
        }>;
        quiz?: Array<{
          question?: unknown;
          options?: unknown;
          correctIndex?: unknown;
          explanation?: unknown;
        }>;
      };
      const rawSegs = Array.isArray(parsed?.segments) ? parsed.segments : [];
      const cleaned = rawSegs
        .slice(0, 5)
        .map((seg, i, arr) => {
          const label = String(seg.label || `Tahap ${i + 1}`)
            .replace(/[*#_`~]+/g, "")
            .trim()
            .slice(0, 40);
          const text = String(seg.text || "")
            .replace(/[*#_`~]+/g, "")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 600);
          const fallbackStart = Math.round((i / arr.length) * 100);
          const fallbackEnd = Math.round(((i + 1) / arr.length) * 100);
          const startPct = Number.isFinite(Number(seg.startPct))
            ? Math.max(0, Math.min(95, Math.round(Number(seg.startPct))))
            : fallbackStart;
          const endPct = Number.isFinite(Number(seg.endPct))
            ? Math.max(startPct + 5, Math.min(100, Math.round(Number(seg.endPct))))
            : Math.max(startPct + 5, fallbackEnd);
          return {
            id: `ai_${i}`,
            label,
            text,
            startPct,
            endPct,
          };
        })
        .filter((s) => s.text.length >= 12);

      const rawQuiz = Array.isArray(parsed?.quiz) ? parsed.quiz : [];
      const cleanedQuiz = rawQuiz
        .slice(0, 3)
        .map((q, i) => {
          const question = String(q.question || "")
            .replace(/[*#_`~]+/g, "")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 260);
          const options = Array.isArray(q.options)
            ? q.options
                .slice(0, 3)
                .map((opt) =>
                  String(opt || "")
                    .replace(/[*#_`~]+/g, "")
                    .replace(/\s+/g, " ")
                    .trim()
                    .slice(0, 120)
                )
                .filter(Boolean)
            : [];
          const rawIdx = Math.round(Number(q.correctIndex));
          const correctIndex =
            Number.isFinite(rawIdx) && rawIdx >= 0 && rawIdx < options.length ? rawIdx : 0;
          const explanation = String(q.explanation || "")
            .replace(/[*#_`~]+/g, "")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 260);
          return {
            id: `ai_q_${i}`,
            question,
            options,
            correctIndex,
            explanation: explanation || "Bagus! Tetap semangat belajar dan jaga keselamatan saat berlatih.",
          };
        })
        .filter((q) => q.question.length >= 8 && q.options.length === 3);

      if (cleaned.length >= 2) {
        cleaned[0].startPct = 0;
        cleaned[cleaned.length - 1].endPct = 100;
        for (let i = 1; i < cleaned.length; i += 1) {
          if (cleaned[i].startPct < cleaned[i - 1].endPct) {
            cleaned[i].startPct = cleaned[i - 1].endPct;
          }
          if (cleaned[i].endPct <= cleaned[i].startPct) {
            cleaned[i].endPct = Math.min(100, cleaned[i].startPct + 10);
          }
        }
        cleaned[cleaned.length - 1].endPct = 100;

        const videoKey = makePjokVideoKey(cabor, fileName, title);
        const sharedRecord: SharedVideoNarrationRecord = {
          videoKey,
          cabor,
          title: title || fileName,
          fileName: fileName || "",
          source: "ai",
          segments: cleaned,
          quiz: cleanedQuiz,
          updatedAt: new Date().toISOString(),
          updatedBy: authUser?.uid || "",
        };
        const { savedToCloud } = await writeSharedNarration(sharedRecord, authUser);

        res.json({
          ok: true,
          model,
          videoKey,
          savedShared: true,
          savedToCloud,
          usedVisualFrames: validFrames.length > 0,
          segments: cleaned,
          quiz: cleanedQuiz,
        });
        return;
      }
      lastErrMsg = "Hasil narasi AI kosong.";
    } catch (err) {
      lastErrMsg = err instanceof Error ? err.message : "Gagal memanggil Gemini.";
      console.error(`Video narration (${model}) failed:`, lastErrMsg.slice(0, 200));
    }
  }

  res.status(502).json({
    ok: false,
    error: "AI belum berhasil membaca video saat ini. Narasi bawaan tetap siap digunakan.",
  });
});

// Natural Indonesian teacher speech synthesis via Gemini TTS (v1beta)
const MAX_TTS_TEXT_LENGTH = 2500;
const ALLOWED_TTS_VOICES = new Set(["Puck", "Charon", "Fenrir", "Kore", "Zephyr"]);
const MAX_TUTORIAL_TTS_CACHE_ITEMS = 32;
interface TutorialTtsCacheEntry {
  audioBase64: string;
  mimeType: string;
  voice: string;
  keySource: string;
}
const tutorialTtsCache = new Map<string, TutorialTtsCacheEntry>();
const tutorialTtsInFlight = new Map<string, Promise<TutorialTtsCacheEntry>>();

function isRetryableTtsError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || "");
  return /429|RESOURCE_EXHAUSTED|quota|rate.?limit|503|UNAVAILABLE|502|ECONNRESET|timeout/i.test(
    msg
  );
}

function isRateLimitTtsError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || "");
  return /429|RESOURCE_EXHAUSTED|quota|rate.?limit/i.test(msg);
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

app.post("/api/tts", requireAuthorizedUser, async (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser;
  const rawText = String(req.body?.text || "")
    .replace(/[*#_`~]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const rawAvatar = req.body?.avatarStyle;
  const avatarStyle =
    rawAvatar === "pak_guru" || rawAvatar === "guru_pjok" ? rawAvatar : "bu_guru";
  const requestedVoice = String(req.body?.voice || "").trim();
  const isTutorialMode = req.body?.mode === "tutorial";

  if (!rawText || rawText.length > MAX_TTS_TEXT_LENGTH) {
    res.status(400).json({
      ok: false,
      error: "Teks narasi tidak valid atau melebihi batas panjang suara.",
    });
    return;
  }

  const defaultVoice =
    avatarStyle === "bu_guru"
      ? "Kore"
      : avatarStyle === "guru_pjok"
        ? "Puck"
        : "Charon";
  // Tutorial narration locks cleanly to Bu Guru ("Kore") for app tutorial or Pak Guru ("Charon") for game tutorial
  const isPakGuruTutorial =
    isTutorialMode && (avatarStyle === "pak_guru" || requestedVoice === "Charon");
  const voice = isTutorialMode
    ? isPakGuruTutorial
      ? "Charon"
      : "Kore"
    : ALLOWED_TTS_VOICES.has(requestedVoice)
      ? requestedVoice
      : defaultVoice;
  const isFemaleVoice = voice === "Kore" || voice === "Zephyr";

  const tutorialCacheKey = isTutorialMode
    ? crypto.createHash("sha256").update(`v1|${voice}|${rawText}`).digest("hex")
    : "";

  if (isTutorialMode && tutorialCacheKey) {
    const cached = tutorialTtsCache.get(tutorialCacheKey);
    if (cached) {
      res.json({
        ok: true,
        audioBase64: cached.audioBase64,
        mimeType: cached.mimeType,
        voice: cached.voice,
        keySource: cached.keySource,
        cached: true,
      });
      return;
    }
  }

  const { client: audioClient, source } = getAudioGeminiClientForSchool(authUser?.schoolId);
  if (!audioClient) {
    res.status(503).json({
      ok: false,
      code: "NO_GEMINI_KEY",
      error: "Layanan suara AI Gemini belum aktif pada akun/server ini.",
    });
    return;
  }

  const style = isFemaleVoice
    ? isTutorialMode
      ? "Warm, gentle, consistent Indonesian female teacher (Bu Guru) voice speaking calmly and cheerfully to fellow teachers, clear smooth intonation, natural unhurried pacing"
      : "Natural, warm, expressive, conversational Indonesian female elementary school teacher speaking cheerfully to kids, smooth human intonation, not robotic or stiff"
    : isPakGuruTutorial
      ? "Warm, calm, friendly, consistent Indonesian male teacher (Pak Guru) voice guiding fellow teachers and students clearly through a classroom game tutorial, natural smooth intonation, unhurried cheerful pacing"
      : voice === "Fenrir"
        ? "Confident, sporty, energetic, clear Indonesian male PE coach giving lively encouragement to elementary school students on the court, natural human warmth"
        : voice === "Puck"
          ? "Lively, cheerful, friendly, expressive Indonesian male PE teacher talking naturally and warmly to young students with engaging smiling intonation"
          : "Warm, calm, reassuring, natural Indonesian male elementary school teacher explaining clearly with relaxed human pacing and friendly intonation";

  const invokeTts = async (includeLanguage: boolean) => {
    return audioClient.interactions.create({
      model: "gemini-3.8-flash-lite-tts",
      input: [
        {
          type: "text",
          text: rawText,
          annotations: [
            {
              type: "speech_metadata",
              style,
            },
          ],
        },
      ],
      response_format: { type: "audio" },
      generation_config: {
        speech_config: [
          includeLanguage ? { language: "id-ID", voice } : { voice },
        ],
      },
      store: false,
    });
  };

  const generateEntry = async (): Promise<TutorialTtsCacheEntry> => {
    const retryDelays = [2200, 4200];
    let lastErr: unknown;
    for (let attempt = 0; attempt <= retryDelays.length; attempt += 1) {
      try {
        let interaction;
        try {
          interaction = await invokeTts(true);
        } catch (firstErr) {
          const firstMsg = firstErr instanceof Error ? firstErr.message : "";
          if (/language|locale|unsupported|invalid/i.test(firstMsg)) {
            interaction = await invokeTts(false);
          } else {
            throw firstErr;
          }
        }
        const outputAudio = interaction.output_audio;
        if (!outputAudio?.data) {
          throw new Error("Server suara AI tidak mengembalikan audio.");
        }
        return {
          audioBase64: outputAudio.data,
          mimeType: outputAudio.mime_type || "audio/wav",
          voice,
          keySource: source,
        };
      } catch (err) {
        lastErr = err;
        if (attempt < retryDelays.length && isRetryableTtsError(err)) {
          await waitMs(retryDelays[attempt]);
          continue;
        }
        throw err;
      }
    }
    throw lastErr || new Error("Gagal membuat suara AI.");
  };

  try {
    let entry: TutorialTtsCacheEntry;
    if (isTutorialMode && tutorialCacheKey) {
      let pending = tutorialTtsInFlight.get(tutorialCacheKey);
      if (!pending) {
        pending = generateEntry().finally(() => {
          tutorialTtsInFlight.delete(tutorialCacheKey);
        });
        tutorialTtsInFlight.set(tutorialCacheKey, pending);
      }
      entry = await pending;
      if (tutorialTtsCache.size >= MAX_TUTORIAL_TTS_CACHE_ITEMS) {
        const oldestKey = tutorialTtsCache.keys().next().value;
        if (oldestKey) tutorialTtsCache.delete(oldestKey);
      }
      tutorialTtsCache.set(tutorialCacheKey, entry);
    } else {
      entry = await generateEntry();
    }

    res.json({
      ok: true,
      audioBase64: entry.audioBase64,
      mimeType: entry.mimeType,
      voice: entry.voice,
      keySource: entry.keySource,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Gagal membuat suara AI.";
    console.error("TTS synthesis failed:", msg.slice(0, 240));
    if (isRateLimitTtsError(err)) {
      res.status(429).json({
        ok: false,
        code: "RATE_LIMIT",
        retryAfterMs: 4500,
        error: isPakGuruTutorial
          ? "Kuota suara AI Pak Guru sedang padat sebentar. Mencoba ulang..."
          : "Kuota suara AI Bu Guru sedang padat sebentar. Mencoba ulang...",
      });
      return;
    }
    res.status(502).json({
      ok: false,
      error: "Layanan suara AI sedang sibuk. Coba ulangi sebentar lagi.",
    });
  }
});

// ---------------------------------------------------------------------------
// Shared Permanent MP3 Audio Narration (SuperAdmin generates once -> all 22 schools play with 0 delay & 0 TTS quota)
// ---------------------------------------------------------------------------
interface SharedMediaAudioStored {
  audioKey: string;
  kind: "video" | "glb";
  title: string;
  voice: string;
  text: string;
  mimeType: "audio/mpeg";
  durationSec: number;
  audioBase64: string;
  updatedAt?: string;
}

const SHARED_AUDIO_KEY_PATTERN = /^[a-zA-Z0-9_\-]{1,128}$/;
const MAX_SHARED_AUDIO_B64 = 800000;
const sharedMediaAudioMemCache = new Map<string, SharedMediaAudioStored>();
const MAX_SHARED_AUDIO_MEM_ENTRIES = 60;

function cacheSharedMediaAudioMem(record: SharedMediaAudioStored): void {
  if (sharedMediaAudioMemCache.has(record.audioKey)) {
    sharedMediaAudioMemCache.delete(record.audioKey);
  }
  if (sharedMediaAudioMemCache.size >= MAX_SHARED_AUDIO_MEM_ENTRIES) {
    const oldestKey = sharedMediaAudioMemCache.keys().next().value;
    if (oldestKey) sharedMediaAudioMemCache.delete(oldestKey);
  }
  sharedMediaAudioMemCache.set(record.audioKey, record);
}

function compressWavToMp3(wavBuffer: Buffer): { mp3Buffer: Buffer; durationSec: number } {
  const tmpId = crypto.randomBytes(8).toString("hex");
  const wavPath = path.join(os.tmpdir(), `lentera_tts_${tmpId}.wav`);
  const mp3Path = path.join(os.tmpdir(), `lentera_tts_${tmpId}.mp3`);
  try {
    fs.writeFileSync(wavPath, wavBuffer);
    execFileSync(
      "ffmpeg",
      ["-y", "-loglevel", "error", "-i", wavPath, "-ac", "1", "-ar", "24000", "-b:a", "48k", mp3Path],
      { timeout: 25000 }
    );
    let mp3Buffer = fs.readFileSync(mp3Path);
    if (mp3Buffer.toString("base64").length > 760000) {
      execFileSync(
        "ffmpeg",
        ["-y", "-loglevel", "error", "-i", wavPath, "-ac", "1", "-ar", "24000", "-b:a", "32k", mp3Path],
        { timeout: 25000 }
      );
      mp3Buffer = fs.readFileSync(mp3Path);
    }
    let durationSec = 0;
    try {
      const probe = execFileSync(
        "ffprobe",
        ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp3Path],
        { timeout: 8000 }
      )
        .toString()
        .trim();
      const parsed = Number.parseFloat(probe);
      if (Number.isFinite(parsed) && parsed > 0) {
        durationSec = Math.min(300, Math.round(parsed * 100) / 100);
      }
    } catch {
      durationSec = 0;
    }
    return { mp3Buffer, durationSec };
  } finally {
    try {
      if (fs.existsSync(wavPath)) fs.unlinkSync(wavPath);
    } catch {
      // ignore
    }
    try {
      if (fs.existsSync(mp3Path)) fs.unlinkSync(mp3Path);
    } catch {
      // ignore
    }
  }
}

async function readSharedMediaAudio(
  audioKey: string,
  authUser?: VerifiedUser
): Promise<SharedMediaAudioStored | null> {
  const mem = sharedMediaAudioMemCache.get(audioKey);
  if (mem) return mem;

  if (!FIREBASE_PROJECT_ID || !FIRESTORE_DATABASE_ID || !authUser?.idToken) {
    return null;
  }

  try {
    const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      FIREBASE_PROJECT_ID
    )}/databases/${encodeURIComponent(
      FIRESTORE_DATABASE_ID
    )}/documents/shared_media_audio/${encodeURIComponent(audioKey)}`;
    const res = await fetch(docUrl, {
      headers: { Authorization: `Bearer ${authUser.idToken}` },
    });
    if (!res.ok) return null;
    const docData = (await res.json()) as {
      fields?: Record<string, unknown>;
      updateTime?: string;
    };
    const f = docData.fields;
    if (!f) return null;
    const rawKind = fromFirestoreValue(f.kind);
    const kind = rawKind === "glb" ? "glb" : rawKind === "video" ? "video" : null;
    const audioBase64 = String(fromFirestoreValue(f.audioBase64) || "");
    const title = String(fromFirestoreValue(f.title) || "");
    const voice = String(fromFirestoreValue(f.voice) || "Puck");
    const text = String(fromFirestoreValue(f.text) || "");
    const durationRaw = Number(fromFirestoreValue(f.durationSec));
    const durationSec = Number.isFinite(durationRaw) && durationRaw >= 0 ? durationRaw : 0;
    if (!kind || !audioBase64 || audioBase64.length < 100 || !title || !text) {
      return null;
    }
    const record: SharedMediaAudioStored = {
      audioKey,
      kind,
      title,
      voice,
      text,
      mimeType: "audio/mpeg",
      durationSec,
      audioBase64,
      updatedAt: docData.updateTime || new Date().toISOString(),
    };
    cacheSharedMediaAudioMem(record);
    return record;
  } catch {
    return null;
  }
}

async function writeSharedMediaAudio(
  record: SharedMediaAudioStored,
  authUser?: VerifiedUser
): Promise<{ savedToCloud: boolean }> {
  cacheSharedMediaAudioMem(record);

  if (!FIREBASE_PROJECT_ID || !FIRESTORE_DATABASE_ID || !authUser?.idToken) {
    return { savedToCloud: false };
  }

  try {
    const docPath = `projects/${encodeURIComponent(
      FIREBASE_PROJECT_ID
    )}/databases/${encodeURIComponent(
      FIRESTORE_DATABASE_ID
    )}/documents/shared_media_audio/${encodeURIComponent(record.audioKey)}`;
    const docUrl = `https://firestore.googleapis.com/v1/${docPath}`;

    const checkRes = await fetch(docUrl, {
      headers: { Authorization: `Bearer ${authUser.idToken}` },
    });
    const exists = checkRes.ok;

    const baseFields: Record<string, unknown> = {
      title: toFirestoreValue(record.title),
      voice: toFirestoreValue(record.voice),
      text: toFirestoreValue(record.text),
      mimeType: toFirestoreValue("audio/mpeg"),
      durationSec: toFirestoreValue(record.durationSec),
      audioBase64: toFirestoreValue(record.audioBase64),
      updatedBy: toFirestoreValue(authUser.uid),
    };
    const fieldTransforms: Array<Record<string, string>> = [
      { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" },
    ];
    let updateMask: { fieldPaths: string[] } | undefined;

    if (!exists) {
      baseFields.audioKey = toFirestoreValue(record.audioKey);
      baseFields.kind = toFirestoreValue(record.kind);
      baseFields.createdBy = toFirestoreValue(authUser.uid);
      fieldTransforms.push({ fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" });
    } else {
      updateMask = {
        fieldPaths: ["title", "voice", "text", "mimeType", "durationSec", "audioBase64", "updatedBy"],
      };
    }

    const commitUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      FIREBASE_PROJECT_ID
    )}/databases/${encodeURIComponent(FIRESTORE_DATABASE_ID)}/documents:commit`;
    const commitRes = await fetch(commitUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authUser.idToken}`,
      },
      body: JSON.stringify({
        writes: [
          {
            update: {
              name: docPath,
              fields: baseFields,
            },
            ...(updateMask ? { updateMask } : {}),
            updateTransforms: fieldTransforms,
          },
        ],
      }),
    });
    if (!commitRes.ok) {
      const errBody = await commitRes.text().catch(() => "");
      console.warn("shared_media_audio commit failed:", commitRes.status, errBody.slice(0, 200));
    }
    return { savedToCloud: commitRes.ok };
  } catch (err) {
    console.warn("shared_media_audio write error:", err instanceof Error ? err.message : String(err));
    return { savedToCloud: false };
  }
}

app.get("/api/media-audio", requireAuthorizedUser, async (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser;
  const audioKey = String(req.query?.key || "").trim();
  if (!SHARED_AUDIO_KEY_PATTERN.test(audioKey)) {
    res.json({ ok: true, found: false });
    return;
  }
  const record = await readSharedMediaAudio(audioKey, authUser);
  if (!record) {
    res.json({ ok: true, found: false });
    return;
  }
  res.json({
    ok: true,
    found: true,
    audio: record,
  });
});

app.post("/api/admin/media-audio/generate", requireSuperAdmin, async (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser;
  const audioKey = String(req.body?.audioKey || "").trim();
  const rawKind = String(req.body?.kind || "").trim().toLowerCase();
  const kind: "video" | "glb" | null = rawKind === "video" || rawKind === "glb" ? rawKind : null;
  const title = String(req.body?.title || "").replace(/\s+/g, " ").trim().slice(0, 180);
  const text = String(req.body?.text || "")
    .replace(/[*#_`~]+/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_TTS_TEXT_LENGTH);
  const requestedVoice = String(req.body?.voice || "Puck").trim();
  const voice = ALLOWED_TTS_VOICES.has(requestedVoice) ? requestedVoice : "Puck";

  if (!SHARED_AUDIO_KEY_PATTERN.test(audioKey) || !kind || !title || !text) {
    res.status(400).json({
      ok: false,
      error: "Data media atau naskah narasi belum lengkap untuk disimpan sebagai MP3.",
    });
    return;
  }

  const { client: audioClient } = getAudioGeminiClientForSchool(authUser?.schoolId);
  if (!audioClient) {
    res.status(503).json({
      ok: false,
      error: "Layanan suara AI Gemini belum aktif pada server ini.",
    });
    return;
  }

  const isFemaleVoice = voice === "Kore" || voice === "Zephyr";
  const style = isFemaleVoice
    ? "Guru SD perempuan berbahasa Indonesia yang ramah, artikulasi sangat jelas, hangat, dan tempo sedang mengikuti peragaan materi."
    : voice === "Fenrir"
      ? "Pelatih/Guru PJOK SD laki-laki yang tegas, sportif, jelas, dan semangat mengikuti peragaan materi."
      : voice === "Puck"
        ? "Guru PJOK SD laki-laki berbahasa Indonesia yang ramah, ceria, artikulasi sangat jelas, tempo sedang sedikit cepat mengikuti peragaan materi."
        : "Guru SD laki-laki berbahasa Indonesia yang hangat, tenang, jelas, dan ramah mengikuti peragaan materi.";

  const ttsModels = ["gemini-3.8-flash-lite-tts", "gemini-3.8-flash-tts"];
  let wavBase64 = "";
  let lastErr: unknown = null;
  for (const model of ttsModels) {
    try {
      const interaction = await audioClient.interactions.create({
        model,
        input: [
          {
            type: "text",
            text,
            annotations: [{ type: "speech_metadata", style }],
          },
        ],
        response_format: { type: "audio" },
        generation_config: {
          speech_config: [{ language: "id-ID", voice }],
        },
        store: false,
      });
      if (interaction.output_audio?.data) {
        wavBase64 = interaction.output_audio.data;
        break;
      }
    } catch (err) {
      lastErr = err;
    }
  }

  if (!wavBase64) {
    if (isRateLimitTtsError(lastErr)) {
      res.status(429).json({
        ok: false,
        error: "Kuota harian suara AI Gemini sedang penuh. Coba lagi setelah kuota reset.",
      });
      return;
    }
    res.status(502).json({
      ok: false,
      error: "Gagal membuat audio AI saat ini. Coba ulangi sebentar lagi.",
    });
    return;
  }

  let mp3Result: { mp3Buffer: Buffer; durationSec: number };
  try {
    mp3Result = compressWavToMp3(Buffer.from(wavBase64, "base64"));
  } catch (err) {
    console.error("MP3 compression failed:", err instanceof Error ? err.message : String(err));
    res.status(500).json({
      ok: false,
      error: "Server gagal mengompres audio menjadi MP3.",
    });
    return;
  }

  const audioBase64 = mp3Result.mp3Buffer.toString("base64");
  if (audioBase64.length < 100 || audioBase64.length > MAX_SHARED_AUDIO_B64) {
    res.status(413).json({
      ok: false,
      error: "Durasi narasi terlalu panjang untuk disimpan dalam satu dokumen Firestore (maks ~100 detik).",
    });
    return;
  }

  const record: SharedMediaAudioStored = {
    audioKey,
    kind,
    title,
    voice,
    text,
    mimeType: "audio/mpeg",
    durationSec: mp3Result.durationSec,
    audioBase64,
    updatedAt: new Date().toISOString(),
  };

  const { savedToCloud } = await writeSharedMediaAudio(record, authUser);
  res.json({
    ok: true,
    savedToCloud,
    audio: record,
  });
});

app.delete("/api/admin/media-audio", requireSuperAdmin, async (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser;
  const audioKey = String(req.query?.key || "").trim();
  if (!SHARED_AUDIO_KEY_PATTERN.test(audioKey)) {
    res.status(400).json({ ok: false, error: "Kunci audio tidak valid." });
    return;
  }
  sharedMediaAudioMemCache.delete(audioKey);
  if (FIREBASE_PROJECT_ID && FIRESTORE_DATABASE_ID && authUser?.idToken) {
    try {
      const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        FIREBASE_PROJECT_ID
      )}/databases/${encodeURIComponent(
        FIRESTORE_DATABASE_ID
      )}/documents/shared_media_audio/${encodeURIComponent(audioKey)}`;
      await fetch(docUrl, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${authUser.idToken}` },
      });
    } catch {
      // ignore
    }
  }
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// SuperAdmin Live User Presence (Online / Offline monitoring)
// ---------------------------------------------------------------------------
interface UserPresenceStored {
  accountKey: string;
  name: string;
  role: UserRole;
  schoolId: string;
  schoolName: string;
  provider: "google" | "local";
  email: string;
  username: string;
  status: "online" | "offline";
  lastSeenMs: number;
  lastSeenAt: string;
  lastEventAt: string;
}

let userPresenceLoaded = false;
let lastPresenceSaveMs = 0;
const userPresenceMap = new Map<string, UserPresenceStored>();

function ensureUserPresenceLoaded(): void {
  if (userPresenceLoaded) return;
  userPresenceLoaded = true;
  try {
    if (!fs.existsSync(USER_PRESENCE_FILE)) return;
    const raw = fs.readFileSync(USER_PRESENCE_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return;
    for (const item of parsed) {
      if (!item || typeof item !== "object") continue;
      const rec = item as Partial<UserPresenceStored>;
      const key = typeof rec.accountKey === "string" ? rec.accountKey.trim() : "";
      if (!key) continue;
      const role: UserRole =
        rec.role === "superadmin" ||
        rec.role === "admin_sekolah" ||
        rec.role === "kepsek"
          ? rec.role
          : "guru";
      const provider: "google" | "local" = rec.provider === "google" ? "google" : "local";
      const lastSeenMs =
        typeof rec.lastSeenMs === "number" && Number.isFinite(rec.lastSeenMs)
          ? rec.lastSeenMs
          : 0;
      const lastSeenAt = typeof rec.lastSeenAt === "string" ? rec.lastSeenAt : "";
      userPresenceMap.set(key, {
        accountKey: key,
        name: typeof rec.name === "string" && rec.name.trim() ? rec.name.trim() : "Pengguna",
        role,
        schoolId: typeof rec.schoolId === "string" ? rec.schoolId.trim() : "",
        schoolName: typeof rec.schoolName === "string" ? rec.schoolName.trim() : "",
        provider,
        email: typeof rec.email === "string" ? rec.email.trim() : "",
        username: typeof rec.username === "string" ? rec.username.trim() : "",
        status: rec.status === "online" ? "online" : "offline",
        lastSeenMs,
        lastSeenAt,
        lastEventAt: typeof rec.lastEventAt === "string" ? rec.lastEventAt : lastSeenAt,
      });
    }
  } catch {
    // Start with empty presence map if file is corrupted or unreadable
  }
}

function saveUserPresence(force = false): void {
  const now = Date.now();
  if (!force && now - lastPresenceSaveMs < PRESENCE_PERSIST_THROTTLE_MS) return;
  try {
    ensureDataDir();
    // Keep map bounded if it ever grows too large
    if (userPresenceMap.size > PRESENCE_MAX_ENTRIES) {
      const sorted = Array.from(userPresenceMap.values()).sort((a, b) => b.lastSeenMs - a.lastSeenMs);
      userPresenceMap.clear();
      for (const item of sorted.slice(0, PRESENCE_MAX_ENTRIES)) {
        userPresenceMap.set(item.accountKey, item);
      }
    }
    const items = Array.from(userPresenceMap.values());
    const tmpFile = `${USER_PRESENCE_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(items, null, 2), { encoding: "utf-8", mode: 0o600 });
    fs.renameSync(tmpFile, USER_PRESENCE_FILE);
    lastPresenceSaveMs = now;
  } catch (err) {
    console.error("Failed to save user presence:", err instanceof Error ? err.message : err);
  }
}

const lastPresenceCloudSyncByKey = new Map<string, number>();

function recordUserPresenceOnline(authUser: VerifiedUser): UserPresenceStored {
  ensureUserPresenceLoaded();
  const key = makeAccountKey(authUser);
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const existing = userPresenceMap.get(key);
  const wasOffline = !existing || existing.status !== "online" || now - existing.lastSeenMs > PRESENCE_ONLINE_TTL_MS;

  const updated: UserPresenceStored = {
    accountKey: key,
    name: (authUser.name || authUser.username || authUser.email || "Pengguna").trim().slice(0, 120),
    role: authUser.role,
    schoolId: (authUser.schoolId || "").trim().slice(0, 80),
    schoolName: (authUser.schoolName || "").trim().slice(0, 140),
    provider: authUser.provider,
    email: (authUser.email || "").trim().slice(0, 160),
    username: (authUser.username || "").trim().slice(0, 60),
    status: "online",
    lastSeenMs: now,
    lastSeenAt: nowIso,
    lastEventAt: wasOffline ? nowIso : existing?.lastEventAt || nowIso,
  };
  userPresenceMap.set(key, updated);
  saveUserPresence(wasOffline);
  const lastCloudSync = lastPresenceCloudSyncByKey.get(key) || 0;
  if (wasOffline || now - lastCloudSync >= 25_000) {
    lastPresenceCloudSyncByKey.set(key, now);
    upsertPresenceDocToFirestore(updated as unknown as Record<string, unknown>);
  }
  return updated;
}

function recordUserPresenceOffline(authUser: VerifiedUser): void {
  ensureUserPresenceLoaded();
  const key = makeAccountKey(authUser);
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const existing = userPresenceMap.get(key);
  const updated: UserPresenceStored = {
    accountKey: key,
    name: (authUser.name || existing?.name || authUser.username || authUser.email || "Pengguna").trim().slice(0, 120),
    role: authUser.role,
    schoolId: (authUser.schoolId || existing?.schoolId || "").trim().slice(0, 80),
    schoolName: (authUser.schoolName || existing?.schoolName || "").trim().slice(0, 140),
    provider: authUser.provider,
    email: (authUser.email || existing?.email || "").trim().slice(0, 160),
    username: (authUser.username || existing?.username || "").trim().slice(0, 60),
    status: "offline",
    lastSeenMs: now,
    lastSeenAt: nowIso,
    lastEventAt: nowIso,
  };
  userPresenceMap.set(key, updated);
  saveUserPresence(true);
  upsertPresenceDocToFirestore(updated as unknown as Record<string, unknown>);
}

app.post("/api/presence/heartbeat", requireAuthorizedUser, (req, res) => {
  const authUser = (req as express.Request & { authUser?: VerifiedUser }).authUser;
  if (!authUser) {
    res.status(401).json({ ok: false, error: "Sesi tidak valid." });
    return;
  }
  const rec = recordUserPresenceOnline(authUser);
  res.json({
    ok: true,
    serverTime: rec.lastSeenMs,
    onlineTtlMs: PRESENCE_ONLINE_TTL_MS,
  });
});

app.post("/api/presence/offline", async (req, res) => {
  try {
    let targetReq = req;
    const authHeader = req.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) {
      const bodyToken =
        typeof req.body?.token === "string" ? req.body.token.trim() : "";
      if (!bodyToken || bodyToken.length > 4096) {
        res.status(401).json({ ok: false, error: "Sesi login tidak valid." });
        return;
      }
      targetReq = {
        headers: {
          ...req.headers,
          authorization: `Bearer ${bodyToken}`,
        },
      } as express.Request;
    }

    const result = await verifyAuthorizedUser(targetReq);
    if (!result.ok || !result.user) {
      res.status(result.status || 401).json({
        ok: false,
        error: result.error || "Akses ditolak.",
      });
      return;
    }

    recordUserPresenceOffline(result.user);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ ok: false, error: "Gagal mencatat status offline." });
  }
});

let lastPresenceRemotePullMs = 0;

async function mergePresenceFromFirestore(): Promise<void> {
  const now = Date.now();
  if (now - lastPresenceRemotePullMs < 10_000) return;
  lastPresenceRemotePullMs = now;
  const docs = await fetchCollectionFromFirestore("user_presence");
  if (!docs || docs.length === 0) return;
  for (const rec of docs) {
    const key = typeof rec.accountKey === "string" ? rec.accountKey.trim() : "";
    if (!key) continue;
    const remoteMs =
      typeof rec.lastSeenMs === "number" && Number.isFinite(rec.lastSeenMs) ? rec.lastSeenMs : 0;
    const existing = userPresenceMap.get(key);
    if (existing && existing.lastSeenMs >= remoteMs) continue;
    const role: UserRole =
      rec.role === "superadmin" ||
      rec.role === "admin_sekolah" ||
      rec.role === "kepsek"
        ? rec.role
        : "guru";
    const provider: "google" | "local" = rec.provider === "google" ? "google" : "local";
    const lastSeenAt = typeof rec.lastSeenAt === "string" ? rec.lastSeenAt : "";
    userPresenceMap.set(key, {
      accountKey: key,
      name: typeof rec.name === "string" && rec.name.trim() ? rec.name.trim() : "Pengguna",
      role,
      schoolId: typeof rec.schoolId === "string" ? rec.schoolId.trim() : "",
      schoolName: typeof rec.schoolName === "string" ? rec.schoolName.trim() : "",
      provider,
      email: typeof rec.email === "string" ? rec.email.trim() : "",
      username: typeof rec.username === "string" ? rec.username.trim() : "",
      status: rec.status === "online" ? "online" : "offline",
      lastSeenMs: remoteMs,
      lastSeenAt,
      lastEventAt: typeof rec.lastEventAt === "string" ? rec.lastEventAt : lastSeenAt,
    });
  }
}

app.get("/api/admin/presence", requireSuperAdmin, async (_req, res) => {
  ensureUserPresenceLoaded();
  await mergePresenceFromFirestore();
  const now = Date.now();
  const users = Array.from(userPresenceMap.values()).map((rec) => {
    const isOnline =
      rec.status === "online" &&
      rec.lastSeenMs > 0 &&
      now - rec.lastSeenMs <= PRESENCE_ONLINE_TTL_MS;
    return {
      ...rec,
      isOnline,
      idleMs: rec.lastSeenMs > 0 ? Math.max(0, now - rec.lastSeenMs) : null,
    };
  });

  users.sort((a, b) => {
    if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
    return b.lastSeenMs - a.lastSeenMs;
  });

  const onlineCount = users.reduce((acc, u) => acc + (u.isOnline ? 1 : 0), 0);
  const totalCount = users.length;

  res.json({
    ok: true,
    serverTime: now,
    onlineTtlMs: PRESENCE_ONLINE_TTL_MS,
    summary: {
      onlineCount,
      offlineCount: totalCount - onlineCount,
      totalCount,
    },
    users,
  });
});

function ensureSuperAdminHomeSchool(): void {
  try {
    const schools = loadSchools();
    const exists = schools.some(
      (s) => s.schoolId.trim().toLowerCase() === SUPER_ADMIN_SCHOOL_ID
    );
    if (!exists) {
      const now = new Date().toISOString();
      schools.unshift({
        schoolId: SUPER_ADMIN_SCHOOL_ID,
        schoolName: SUPER_ADMIN_SCHOOL_NAME,
        createdAt: now,
        updatedAt: now,
        createdBy: "miniempus@gmail.com",
      });
      saveSchools(schools);
    }
  } catch (err) {
    console.warn("Could not ensure SuperAdmin home school:", err);
  }
}

async function startServer() {
  await initServerFirestore(DATA_DIR);
  ensureSuperAdminHomeSchool();
  const isProd = process.env.NODE_ENV === "production";

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`LENTERA-GURU server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
