import type { MateriAvatarStyle } from "../types";

export type TtsVoiceId = "Puck" | "Charon" | "Fenrir" | "Kore" | "Zephyr";

export interface TtsVoicePreset {
  id: TtsVoiceId;
  name: string;
  gender: "male" | "female";
  genderLabel: "Laki-laki" | "Perempuan";
  character: string;
  recommendedFor: string;
  sampleText: string;
  fallbackPitch: number;
}

export const TTS_VOICE_PRESETS: TtsVoicePreset[] = [
  {
    id: "Puck",
    name: "Puck",
    gender: "male",
    genderLabel: "Laki-laki",
    character: "Ceria, energik, dan akrab",
    recommendedFor: "Guru PJOK",
    sampleText:
      "Halo anak-anak hebat! Yuk kita pemanasan dulu, lalu perhatikan gerakan passing bawah dengan santai dan semangat ya!",
    fallbackPitch: 0.88,
  },
  {
    id: "Charon",
    name: "Charon",
    gender: "male",
    genderLabel: "Laki-laki",
    character: "Hangat, tenang, dan berwibawa",
    recommendedFor: "Pak Guru",
    sampleText:
      "Selamat pagi semuanya. Mari kita amati contoh gerakan ini perlahan-lahan, agar posisi tubuh kalian selalu aman dan benar.",
    fallbackPitch: 0.8,
  },
  {
    id: "Fenrir",
    name: "Fenrir",
    gender: "male",
    genderLabel: "Laki-laki",
    character: "Tegas, lantang, dan sportif",
    recommendedFor: "Guru PJOK / Lapangan",
    sampleText:
      "Siap di posisi awal! Tekuk lutut sedikit, fokuskan pandangan ke depan, lalu ayunkan lengan dengan mantap. Bagus sekali!",
    fallbackPitch: 0.74,
  },
  {
    id: "Kore",
    name: "Kore",
    gender: "female",
    genderLabel: "Perempuan",
    character: "Lembut, jelas, dan ramah",
    recommendedFor: "Bu Guru",
    sampleText:
      "Halo anak-anak! Hari ini kita belajar bersama dengan senang hati. Perhatikan langkah pertamanya dengan teliti ya.",
    fallbackPitch: 1.04,
  },
  {
    id: "Zephyr",
    name: "Zephyr",
    gender: "female",
    genderLabel: "Perempuan",
    character: "Cerah, ringan, dan bersahabat",
    recommendedFor: "Bu Guru",
    sampleText:
      "Hebat sekali! Sekarang kita coba ulangi gerakan tadi satu kali lagi dengan tenang dan tetap menjaga keseimbangan.",
    fallbackPitch: 1.12,
  },
];

export const DEFAULT_VOICE_BY_AVATAR: Record<MateriAvatarStyle, TtsVoiceId> = {
  guru_pjok: "Puck",
  pak_guru: "Charon",
  bu_guru: "Kore",
};

const STORAGE_KEY = "lentera_tts_voice_prefs_v1";
const VALID_VOICE_IDS = new Set<TtsVoiceId>(TTS_VOICE_PRESETS.map((v) => v.id));

export function getTtsVoicePreset(voiceId: string | null | undefined): TtsVoicePreset | undefined {
  return TTS_VOICE_PRESETS.find((v) => v.id === voiceId);
}

export function loadTtsVoicePrefs(): Record<MateriAvatarStyle, TtsVoiceId> {
  const defaults = { ...DEFAULT_VOICE_BY_AVATAR };
  if (typeof window === "undefined") return defaults;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<Record<MateriAvatarStyle, string>>;
    (["guru_pjok", "pak_guru", "bu_guru"] as MateriAvatarStyle[]).forEach((key) => {
      const val = parsed?.[key] as TtsVoiceId | undefined;
      if (val && VALID_VOICE_IDS.has(val)) {
        defaults[key] = val;
      }
    });
  } catch {
    // Ignore storage read errors
  }
  return defaults;
}

export function getSelectedTtsVoice(avatarStyle: MateriAvatarStyle): TtsVoiceId {
  return loadTtsVoicePrefs()[avatarStyle] || DEFAULT_VOICE_BY_AVATAR[avatarStyle];
}

export function saveSelectedTtsVoice(avatarStyle: MateriAvatarStyle, voiceId: TtsVoiceId): void {
  if (typeof window === "undefined" || !VALID_VOICE_IDS.has(voiceId)) return;
  try {
    const prefs = loadTtsVoicePrefs();
    prefs[avatarStyle] = voiceId;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}
