import { MateriAvatarStyle } from "../types";

export interface TeacherAvatarMeta {
  id: MateriAvatarStyle;
  label: string;
  shortLabel: string;
  badge?: string;
  desc: string;
  thumbnailUrl: string;
  videoUrl: string;
  isMale: boolean;
  greeting: string;
  /** Normalized horizontal/vertical crop box inside the 16:9 green-screen video */
  crop: {
    xPct: number;
    yPct: number;
    widthPct: number;
    heightPct: number;
  };
  /** Frame timestamp (seconds) showing clean front-facing posture for idle poster */
  posterTimeSec: number;
}

export const TEACHER_AVATAR_LIST: TeacherAvatarMeta[] = [
  {
    id: "bu_guru",
    label: "Bu Guru",
    shortLabel: "Bu",
    badge: "PGRI",
    desc: "Ramah & komunikatif",
    thumbnailUrl: "/assets/aistudio/guru_perempuanpgri__0bc463c4.jpeg",
    videoUrl: "/assets/aistudio/video_guru_perempuan_362e9a33.mp4",
    isMale: false,
    greeting: "Halo anak-anak, siap belajar bersama Bu Guru!",
    crop: { xPct: 0.14, yPct: 0.0, widthPct: 0.68, heightPct: 1.0 },
    posterTimeSec: 2.8,
  },
  {
    id: "pak_guru",
    label: "Pak Guru",
    shortLabel: "Pak",
    badge: "Keki",
    desc: "Ceria & jelas",
    thumbnailUrl: "/assets/aistudio/GURU_KEKI_f8e33ba1.jpeg",
    videoUrl: "/assets/aistudio/video_guru_keki_1ee5ef88.mp4",
    isMale: true,
    greeting: "Halo anak-anak, ayo belajar seru bersama Pak Guru!",
    crop: { xPct: 0.14, yPct: 0.0, widthPct: 0.68, heightPct: 1.0 },
    posterTimeSec: 2.8,
  },
  {
    id: "guru_pjok",
    label: "Guru PJOK",
    shortLabel: "PJOK",
    badge: "Khusus PJOK",
    desc: "Energik & sportif",
    thumbnailUrl: "/assets/aistudio/Guru_PJOK_3f9901b9.jpeg",
    videoUrl: "/assets/aistudio/video_Meshy_AI_PJOK_logo_KKG_3e8f3d64.mp4",
    isMale: true,
    greeting: "Salam olahraga! Yuk siap bergerak & belajar!",
    crop: { xPct: 0.14, yPct: 0.0, widthPct: 0.68, heightPct: 1.0 },
    posterTimeSec: 2.8,
  },
];

export const TEACHER_AVATAR_MAP: Record<MateriAvatarStyle, TeacherAvatarMeta> = {
  bu_guru: TEACHER_AVATAR_LIST[0],
  pak_guru: TEACHER_AVATAR_LIST[1],
  guru_pjok: TEACHER_AVATAR_LIST[2],
};

export function normalizeAvatarStyle(value?: string | null): MateriAvatarStyle {
  if (value === "pak_guru") return "pak_guru";
  if (value === "guru_pjok") return "guru_pjok";
  return "bu_guru";
}

export function getTeacherAvatarMeta(value?: string | null): TeacherAvatarMeta {
  return TEACHER_AVATAR_MAP[normalizeAvatarStyle(value)];
}

export function isPjokMapelText(mapel?: string | null): boolean {
  const m = String(mapel || "").toLowerCase();
  return (
    m.includes("pjok") ||
    m.includes("jasmani") ||
    m.includes("olahraga") ||
    m.includes("penjas")
  );
}
