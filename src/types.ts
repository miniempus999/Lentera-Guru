export type AppSection =
  | "dashboard"
  | "identitas"
  | "generator"
  | "hasil"
  | "draft"
  | "drive"
  | "admin"
  | "soal"
  | "soal_hasil"
  | "soal_cbt"
  | "soal_siswa"
  | "soal_ujian"
  | "soal_pantau"
  | "soal_rekap"
  | "soal_arsip"
  | "materi"
  | "materi_edit"
  | "materi_lab"
  | "materi_present"
  | "game"
  | "denah"
  | "pjok"
  | "pjok_lapangan"
  | "pjok_lab"
  | "pjok_slide"
  | "pjok_postur"
  | "pjok_timer"
  | "pjok_nilai"
  | "kepsek"
  | "kepsek_excel"
  | "kepsek_arsip"
  | "refleksi"
  | "refleksi_arsip";

export type UserRole = "superadmin" | "admin_sekolah" | "kepsek" | "guru";

export type AuthProvider = "google" | "local";

export type DocLength = "singkat" | "sedang" | "lengkap";

export type DocStatus = "wait" | "run" | "done" | "err";

export type EngineMode =
  | "auto"
  | "gemini_fast"
  | "gemini_hydrogen"
  | "gemini_lite"
  | "gemini_25"
  | "groq_priority";

export type Jenjang = "SD" | "SMP" | "SMA" | "SMK";

export interface SchoolRecord {
  schoolId: string;
  schoolName: string;
  hasCustomGeminiKey: boolean;
  hasCustomGroqKey: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface GoogleUserProfile {
  uid: string;
  email: string;
  username?: string;
  displayName: string;
  photoURL: string;
  role: UserRole;
  schoolId?: string;
  schoolName?: string;
  provider: AuthProvider;
}

export interface AllowedUserRecord {
  email: string;
  nama: string;
  role: UserRole;
  schoolId?: string;
  schoolName?: string;
  active: boolean;
  createdAt?: Date | null;
  updatedAt?: Date | null;
  createdBy: string;
}

export interface LocalUserRecord {
  username: string;
  nama: string;
  role: UserRole;
  schoolId?: string;
  schoolName?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface SchoolIdentity {
  pemda: string;
  dinas: string;
  sekolah: string;
  npsn: string;
  alamat: string;
  kepsek: string;
  nip_kepsek: string;
  guru: string;
  nip_guru: string;
  tahun: string;
  semester: "Ganjil" | "Genap";
  kota: string;
  tanggal: string;
}

export interface SchoolSharedProfile {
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

export type StaffGender = "L" | "P" | "";
export type StaffEmploymentStatus =
  | "PNS"
  | "PPPK"
  | "GTY"
  | "GTT / Honorer"
  | "Tendik"
  | "";
export type StaffEducation = "SMA/SMK" | "D3" | "S1" | "S2" | "S3" | "";
export type StaffCertification = "Sudah" | "Proses" | "Belum" | "";

export interface StaffProfileRecord {
  accountKey: string;
  provider: AuthProvider;
  email: string;
  username: string;
  role: UserRole;
  schoolId: string;
  schoolName: string;
  nama: string;
  gender: StaffGender;
  nip: string;
  nuptk: string;
  employmentStatus: StaffEmploymentStatus;
  golongan: string;
  mainRole: string;
  teachingSubject: string;
  education: StaffEducation;
  certification: StaffCertification;
  phone: string;
  extraTask: string;
  updatedAt: string;
}

export type ImageSlotKey = "logo_kiri" | "logo_kanan" | "ttd_kepsek" | "stempel" | "ttd_guru";

export type IdentityImages = Partial<Record<ImageSlotKey, string>>;

export interface StampPosition {
  sx: number;
  sy: number;
  ss: number;
  tx: number;
  ty: number;
}

export interface GeneratorParams {
  jenjang: Jenjang;
  kelas: number;
  fase: string;
  mapel: string;
  elemen: string;
  materi: string;
  subTema?: string;
  waktu: string;
  pertemuan: string;
  model: string;
  catatan: string;
  length: DocLength;
  aiModel: string;
}

export interface DocDefinition {
  id: string;
  name: string;
  shortName: string;
  nonAi?: boolean;
  guide: string;
}

export interface GeneratedDoc {
  status: DocStatus;
  html: string;
  params: GeneratorParams;
  model?: string;
  error?: string;
}

export interface JadwalRow {
  hari: string;
  jam: string;
  kelas: string;
  mapel: string;
}

export interface DraftRecord {
  id: number;
  title: string;
  date: string;
  docs: Record<string, GeneratedDoc>;
  lastParams: GeneratorParams;
  formSnapshot: {
    jenjang: Jenjang;
    kelas: number;
    mapelSelect: string;
    mapelLain: string;
    elemen: string;
    materi: string;
    subTema?: string;
    waktu: string;
    pertemuan: string;
    model: string;
    catatan: string;
    aiModel: string;
    length: DocLength;
  };
}

export interface ToastMessage {
  id: number;
  text: string;
  type: "success" | "error" | "info";
}

export interface ServerAiSettings {
  engineMode: EngineMode;
  geminiReady: boolean;
  groqReady: boolean;
}

export type SoalExamType = "harian" | "sts" | "sas" | "tka";

export type SoalQuestionType = "pg" | "pg_kompleks" | "benar_salah" | "isian" | "uraian";

export type SoalDifficulty = "mudah" | "sedang" | "sulit" | "campuran";

export interface SoalMediaItem {
  id: string;
  kind: "image" | "video" | "link";
  url: string;
  label: string;
  /** Optional YouTube 11-char video ID when kind === "video" */
  youtubeId?: string;
}

export interface SoalQuestion {
  no: number;
  type: SoalQuestionType;
  level: "C1" | "C2" | "C3" | "C4" | "C5" | "C6";
  indicator: string;
  stimulus?: string;
  question: string;
  media?: SoalMediaItem[];
  options?: string[];
  /**
   * pg: single option index (number, 0-based)
   * pg_kompleks: array of option indices (number[], 0-based)
   * benar_salah: "Benar" | "Salah"
   * isian / uraian: short or rubric answer string
   */
  answer: number | number[] | string;
  explanation: string;
  points: number;
}

export interface SoalParams {
  kelas: number;
  fase: "A" | "B" | "C";
  mapel: string;
  materi: string;
  examType: SoalExamType;
  difficulty: SoalDifficulty;
  durationMinutes: number;
  countPg: number;
  countPgKompleks: number;
  countBenarSalah: number;
  countIsian: number;
  countUraian: number;
  catatan: string;
  aiModel: string;
}

export interface SoalPackage {
  id: number;
  title: string;
  createdAt: string;
  params: SoalParams;
  questions: SoalQuestion[];
  htmlOverrides?: {
    naskah?: string;
    kisi?: string;
    kunci?: string;
  };
  model?: string;
}

export interface StudentRecord {
  username: string;
  nama: string;
  nisn: string;
  kelas: number;
  fase: "A" | "B" | "C";
  rombel: string;
  jk?: "L" | "P" | "";
  active: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface CbtSettings {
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

export interface CbtExamPacket {
  id: number;
  title: string;
  durationMinutes: number;
  packageIds: number[];
  packageLabels: string[];
  isActive: boolean;
  createdAt: string;
  createdBy: string;
  questionCount?: number;
  schoolName?: string;
  mapel?: string;
  kelas?: number;
  fase?: "A" | "B" | "C";
  examType?: SoalExamType;
  syncedAt?: string;
  questions?: SoalQuestion[];
}

export interface StudentCbtPublicRules {
  examTitle: string;
  showScoreAfterSubmit: boolean;
  showReviewAfterSubmit: boolean;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  antiCheatEnabled: boolean;
}

export type StudentCbtQuestion = Omit<SoalQuestion, "answer" | "explanation">;

export interface StudentCbtActivePayload {
  packet: {
    id: number;
    title: string;
    durationMinutes: number;
    schoolName: string;
    mapel: string;
    kelas: number;
    fase: "A" | "B" | "C";
    examType: SoalExamType;
    packageLabels: string[];
    questionCount: number;
    questions: StudentCbtQuestion[];
  };
  rules: StudentCbtPublicRules;
  session: {
    id: string;
    status: "mengerjakan" | "terkunci" | "selesai";
    tabSwitchCount: number;
    answeredCount: number;
    totalQuestions: number;
  };
}

export interface StudentCbtReviewItem {
  no: number;
  type: SoalQuestionType;
  level: SoalQuestion["level"];
  stimulus?: string;
  question: string;
  media?: SoalMediaItem[];
  options?: string[];
  userAnswer: number | number[] | string | null;
  correctSummary: string;
  correct: boolean | null;
  points: number;
  explanation: string;
}

export interface StudentCbtSubmitResult {
  message: string;
  showScore: boolean;
  showReview: boolean;
  answeredCount: number;
  totalQuestions: number;
  score?: number;
  earnedPts?: number;
  maxAutoPts?: number;
  correctCount?: number;
  autoTotal?: number;
  manualCount?: number;
  review?: StudentCbtReviewItem[];
}

export interface CbtLiveSession {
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

export interface SoalAttemptRecord {
  id: number;
  packageId: number;
  packageTitle: string;
  examType: SoalExamType;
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

export type MateriLabId =
  | "none"
  | "tata_surya"
  | "bangun_ruang"
  | "siklus_air"
  | "pecahan_visual"
  | "rantai_makanan"
  | "ekosistem_air"
  | "pancasila_interaktif"
  | "kalimat_spok"
  | "gerak_dasar"
  | "pjok_permainan"
  | "pjok_kebugaran"
  | "pjok_pencak_silat"
  | "pjok_voli_3d"
  | "pjok_sepak_bola_3d"
  | "pjok_basket_3d"
  | "pjok_badminton_3d"
  | "pjok_atletik_3d"
  | "pjok_senam_3d"
  | "urutan_wudu";

export type MateriSceneLayout = "process" | "cycle" | "timeline" | "compare";

export type MateriAvatarStyle = "bu_guru" | "pak_guru" | "guru_pjok";

export type MateriSlideKind =
  | "cover"
  | "tujuan"
  | "materi"
  | "contoh"
  | "visual"
  | "rangkuman"
  | "kuis"
  | "refleksi";

export interface MateriRevealCard {
  question: string;
  answer: string;
}

export interface MateriQuizItem {
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export interface MateriReflectionItem {
  coreTakeaway: string;
  learnablePoints: string[];
  questions: string[];
  actionChallenge?: string;
}

export interface MateriFlowStep {
  label: string;
  role?: string;
  detail: string;
}

export interface MateriSlide {
  id: string;
  kind: MateriSlideKind;
  title: string;
  bullets: string[];
  narration: string;
  highlight?: string;
  imageUrl?: string;
  imageCaption?: string;
  videoUrl?: string;
  youtubeId?: string;
  labId?: MateriLabId;
  sceneLayout?: MateriSceneLayout;
  flowSteps?: MateriFlowStep[];
  animatedSvg?: string;
  simUrl?: string;
  simTitle?: string;
  revealCard?: MateriRevealCard;
  quiz?: MateriQuizItem;
  reflection?: MateriReflectionItem;
}

export interface MateriParams {
  kelas: number;
  fase: "A" | "B" | "C";
  mapel: string;
  topik: string;
  slideCount: number;
  detailMode?: "sederhana" | "lengkap";
  avatarStyle: MateriAvatarStyle;
  catatan: string;
  aiModel: string;
}

export interface MateriPackage {
  id: number;
  title: string;
  createdAt: string;
  params: MateriParams;
  recommendedLabId: MateriLabId;
  slides: MateriSlide[];
  model?: string;
}
