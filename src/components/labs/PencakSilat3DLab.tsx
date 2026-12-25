import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  XCircle,
} from "lucide-react";

type SilatMoveId =
  | "salam"
  | "kuda_tengah"
  | "kuda_depan"
  | "pukulan_lurus"
  | "tangkisan_atas"
  | "tendangan_depan";

type SilatMode = "modul" | "lab" | "kuis";

interface SilatMoveMeta {
  id: SilatMoveId;
  order: number;
  label: string;
  titleDisplay: string;
  titleColor: string;
  titleShadow: string;
  accent: string;
  role: string;
  summary: string;
  phases: Array<{ short: string; caption: string; explain: string }>;
  safety: string;
  narration: string;
}

const SILAT_MOVES: SilatMoveMeta[] = [
  {
    id: "salam",
    order: 1,
    label: "Sikap Salam",
    titleDisplay: "SIKAP SALAM",
    titleColor: "#fde047",
    titleShadow: "#713f12",
    accent: "#ca8a04",
    role: "Adab & Hormat",
    summary:
      "Tanda hormat kepada guru, lawan, dan penonton serta pengingat bahwa pencak silat melatih budi pekerti luhur.",
    phases: [
      {
        short: "SIAP Tegak",
        caption: "Berdiri tegak, kedua tumit rapat, pandangan tenang.",
        explain: "Tarik napas pelan untuk menenangkan fokus sebelum berlatih.",
      },
      {
        short: "CATUR Tangan",
        caption: "Satukan kedua telapak tangan di depan dada.",
        explain: "Posisi ini melambangkan niat damai, disiplin, dan rendah hati.",
      },
      {
        short: "TUNDUK Hormat",
        caption: "Bungkukkan badan ringan dengan sopan.",
        explain: "Hormati pelatih, teman berlatih, dan aturan gelanggang.",
      },
      {
        short: "KEMBALI Tegak",
        caption: "Tegakkan tubuh kembali dengan sikap percaya diri.",
        explain: "Kini siap melanjutkan pemanasan dan jurus dasar.",
      },
    ],
    safety: "Selalu mulai dan akhiri latihan pencak silat dengan sikap hormat.",
    narration:
      "Teknik pertama pencak silat adalah sikap salam. Berdiri tegak dengan tenang, satukan kedua telapak tangan di depan dada, lalu membungkuk ringan sebagai tanda hormat. Ingat ya, pencak silat bukan untuk berkelahi, melainkan untuk kesehatan, disiplin, dan membela diri.",
  },
  {
    id: "kuda_tengah",
    order: 2,
    label: "Kuda Tengah",
    titleDisplay: "KUDA-KUDA TENGAH",
    titleColor: "#34d399",
    titleShadow: "#064e3b",
    accent: "#059669",
    role: "Keseimbangan Dasar",
    summary:
      "Membuka kedua kaki lebar dan menekuk lutut seimbang agar badan kokoh serta tidak mudah goyah.",
    phases: [
      {
        short: "BUKA Kaki",
        caption: "Buka kedua kaki lebih lebar dari bahu.",
        explain: "Telapak kaki menapak penuh dan sejajar ke depan.",
      },
      {
        short: "TEKUK Lutut",
        caption: "Tekuk kedua lutut simetris dan turunkan pinggul.",
        explain: "Berat badan dibagi rata 50% di kaki kiri dan 50% di kaki kanan.",
      },
      {
        short: "KEPAL Pinggang",
        caption: "Kepalkan kedua tangan di samping pinggang.",
        explain: "Jaga punggung tetap tegak lurus, jangan membungkuk ke depan.",
      },
      {
        short: "TAHAN Kokoh",
        caption: "Tahan posisi seimbang dengan napas teratur.",
        explain: "Kuda-kuda kuat menjadi dasar seluruh serangan dan tangkisan.",
      },
    ],
    safety: "Jangan membuka kaki terlalu lebar bila lutut mulai terasa nyeri.",
    narration:
      "Kuda-kuda tengah adalah pondasi pencak silat. Buka kedua kaki lebih lebar dari bahu, tekuk kedua lutut secara seimbang, dan jaga punggung tetap tegak. Kedua tangan dikepalkan di samping pinggang.",
  },
  {
    id: "kuda_depan",
    order: 3,
    label: "Kuda Depan",
    titleDisplay: "KUDA-KUDA DEPAN",
    titleColor: "#38bdf8",
    titleShadow: "#0c4a6e",
    accent: "#0284c7",
    role: "Tumpuan Depan",
    summary:
      "Salah satu kaki melangkah ke depan dengan lutut ditekuk; berat badan bertumpu lebih besar pada kaki depan.",
    phases: [
      {
        short: "LANGKAH Maju",
        caption: "Langkahkan kaki depan satu setengah lebar bahu.",
        explain: "Kaki belakang lurus dan telapaknya sedikit menyerong agar kokoh.",
      },
      {
        short: "TEKUK Depan",
        caption: "Tekuk lutut depan menopang berat badan.",
        explain: "Sekitar 70% berat badan berada di kaki depan.",
      },
      {
        short: "SIAP Tangan",
        caption: "Satu tangan di depan dada, satu di pinggang.",
        explain: "Melindungi bagian dada sekaligus siap bergerak cepat.",
      },
      {
        short: "FOKUS Pandang",
        caption: "Tatap lurus ke depan dengan tenang dan waspada.",
        explain: "Bagus untuk mempersiapkan pukulan maupun tangkisan.",
      },
    ],
    safety: "Pastikan lutut depan tidak melewati ujung jari kaki.",
    narration:
      "Pada kuda-kuda depan, langkahkan satu kaki ke depan dan tekuk lututnya untuk menopang berat badan. Kaki belakang tetap lurus kokoh sehingga tubuh tidak mudah terdorong.",
  },
  {
    id: "pukulan_lurus",
    order: 4,
    label: "Pukulan Lurus",
    titleDisplay: "PUKULAN LURUS",
    titleColor: "#fb923c",
    titleShadow: "#7c2d12",
    accent: "#ea580c",
    role: "Teknik Serangan Tangan",
    summary:
      "Meluruskan kepalan tangan ke depan setinggi dada atau bahu sambil memutar pinggang secara terkendali.",
    phases: [
      {
        short: "SIAP Kepal",
        caption: "Pasang kuda-kuda kokoh, tangan siap di pinggang.",
        explain: "Ibu jari berada di luar jari lain (jangan di dalam kepalan).",
      },
      {
        short: "DORONG Lurus",
        caption: "Luruskan kepalan kanan cepat ke arah depan.",
        explain: "Putar ringan pinggang dan bahu mengikuti gerak tangan.",
      },
      {
        short: "LINDUNGI Dada",
        caption: "Tangan kiri ditarik rapat di samping pinggang.",
        explain: "Menjaga keseimbangan bahu dan pertahanan sisi tubuh.",
      },
      {
        short: "TARIK Kembali",
        caption: "Tarik kembali kepalan ke posisi siap semula.",
        explain: "Lakukan bergantian kanan dan kiri secara terkontrol.",
      },
    ],
    safety: "Berlatihlah di udara atau ke samsak — jangan pernah memukul teman.",
    narration:
      "Pukulan lurus dilakukan dengan kuda-kuda kokoh. Ingat posisi kepalan yang aman, ibu jari selalu di luar. Dorong kepalan lurus ke depan setinggi dada sambil tangan lainnya ditarik ke pinggang, lalu kembali ke sikap siap.",
  },
  {
    id: "tangkisan_atas",
    order: 5,
    label: "Tangkisan Atas",
    titleDisplay: "TANGKISAN ATAS",
    titleColor: "#a78bfa",
    titleShadow: "#3b0764",
    accent: "#7c3aed",
    role: "Teknik Pertahanan",
    summary:
      "Mengangkat lengan ke atas kepala secara miring untuk melindungi diri dari arah serangan dari atas.",
    phases: [
      {
        short: "WASPADA",
        caption: "Kuda-kuda kuat, mata fokus ke arah depan.",
        explain: "Reaksi tangkisan dimulai dari kesiapan sikap tubuh.",
      },
      {
        short: "ANGKAT Lengan",
        caption: "Angkat lengan bawah miring di atas dahi.",
        explain: "Posisi lengan sedikit melengkung agar kokoh dan aman.",
      },
      {
        short: "LINDUNG Kepala",
        caption: "Pastikan jarak aman sekitar satu jengkal dari kepala.",
        explain: "Tangan satunya menjaga bagian dada dan perut.",
      },
      {
        short: "STABIL",
        caption: "Kembali cepat ke posisi pasang setelah menangkis.",
        explain: "Tangkisan adalah inti utama bela diri untuk melindungi diri.",
      },
    ],
    safety: "Gunakan sisi luar lengan bawah secara terkontrol agar tidak terkilir.",
    narration:
      "Tangkisan atas berguna untuk melindungi kepala. Angkat lengan bawah secara miring di atas dahi dengan jarak aman, sementara tangan lain menjaga dada. Dalam pencak silat, pertahanan diri lebih utama daripada menyerang.",
  },
  {
    id: "tendangan_depan",
    order: 6,
    label: "Tendangan Lurus",
    titleDisplay: "TENDANGAN LURUS",
    titleColor: "#f472b6",
    titleShadow: "#831843",
    accent: "#db2777",
    role: "Teknik Kaki",
    summary:
      "Mengangkat lutut lalu meluruskan tungkai ke depan secara terkendali dengan keseimbangan satu kaki tumpuan.",
    phases: [
      {
        short: "KAKI Tumpu",
        caption: "Kokohkan satu kaki tumpuan di matras.",
        explain: "Kedua tangan tetap melindungi dada saat bersiap.",
      },
      {
        short: "ANGKAT Lutut",
        caption: "Angkat lutut kaki tendang setinggi pinggang.",
        explain: "Mengumpulkan keseimbangan sebelum meluruskan tungkai.",
      },
      {
        short: "LURUSKAN",
        caption: "Luruskan tungkai ke depan secara terkontrol!",
        explain: "Badan tetap tegak dan jangan condong jatuh ke belakang.",
      },
      {
        short: "TARIK & Tapak",
        caption: "Lipat lutut kembali lalu turunkan kaki pelan.",
        explain: "Mengembalikan kuda-kuda dengan stabil dan aman.",
      },
    ],
    safety: "Latih tendangan perlahan ke ruang kosong; utamakan keseimbangan.",
    narration:
      "Tendangan lurus melatih keseimbangan dan kekuatan kaki. Kokohkan kaki tumpuan, angkat lutut kaki tendang, luruskan tungkai ke depan secara terkendali, lalu lipat kembali dan turunkan dengan stabil.",
  },
];

const SILAT_QUIZ = [
  {
    q: "Mengapa kita selalu mengawali latihan pencak silat dengan Sikap Salam?",
    options: [
      "Untuk menghormati guru, teman, dan menumbuhkan budi pekerti luhur",
      "Supaya lawan merasa takut",
      "Agar cepat selesai latihan",
      "Untuk lomba berteriak keras",
    ],
    answer: 0,
    explain:
      "Hebat! Pencak silat adalah warisan budaya Indonesia yang mengutamakan rasa hormat, disiplin, dan pengendalian diri.",
  },
  {
    q: "Bagaimana pembagian berat badan saat melakukan Kuda-Kuda Tengah?",
    options: [
      "Semua berat badan di kaki kanan",
      "Seimbang 50% di kaki kiri dan 50% di kaki kanan",
      "Diangkat kedua kakinya",
      "Bertumpu di lutut saja",
    ],
    answer: 1,
    explain:
      "Benar! Kuda-kuda tengah membagi beban tubuh sama rata sehingga posisi berdiri kokoh.",
  },
  {
    q: "Di mana posisi ibu jari yang aman saat mengepalkan tangan untuk Pukulan Lurus?",
    options: [
      "Di dalam genggaman jari",
      "Di luar jari-jari yang mengepal",
      "Menempel lurus ke atas",
      "Di sela jari kelingking",
    ],
    answer: 1,
    explain:
      "Tepat! Ibu jari harus berada di luar kepalan agar tidak cedera saat berlatih.",
  },
  {
    q: "Apa tujuan utama mempelajari teknik Tangkisan dalam pencak silat?",
    options: [
      "Melindungi diri secara aman",
      "Menyakiti teman di sekolah",
      "Membuat kegaduhan di kelas",
      "Mencari masalah di jalan",
    ],
    answer: 0,
    explain:
      "Pintar! Pencak silat mengajarkan pertahanan diri, kesehatan, dan sikap sportif — bukan untuk berkelahi.",
  },
];

function createGelanggangTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  // Classic Indonesian Pencak Silat green mat + yellow outer ring
  ctx.fillStyle = "#166534";
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = "#15803d";
  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 512; x += 64) {
      if ((x / 64 + y / 64) % 2 === 0) ctx.fillRect(x, y, 64, 64);
    }
  }
  // White square boundary
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 10;
  ctx.strokeRect(28, 28, 456, 456);
  // Yellow outer competition circle
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(256, 256, 178, 0, Math.PI * 2);
  ctx.stroke();
  // Inner circle
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(256, 256, 62, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

interface SilatRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  headGroup: THREE.Group;
  leftArm: { shoulder: THREE.Group; elbow: THREE.Group };
  rightArm: { shoulder: THREE.Group; elbow: THREE.Group };
  leftLeg: { hip: THREE.Group; knee: THREE.Group };
  rightLeg: { hip: THREE.Group; knee: THREE.Group };
}

function buildSilatStudent(): SilatRig {
  const skinMat = new THREE.MeshStandardMaterial({
    color: "#f6c9a4",
    roughness: 0.62,
  });
  const pangsiMat = new THREE.MeshStandardMaterial({
    color: "#1e293b",
    roughness: 0.85,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: "#facc15",
    roughness: 0.55,
    metalness: 0.2,
  });
  const beltMat = new THREE.MeshStandardMaterial({
    color: "#f8fafc",
    roughness: 0.72,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: "#221b18",
    roughness: 0.52,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: "#0f172a",
    roughness: 0.1,
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: "#f8fafc",
    roughness: 0.45,
  });
  const blushMat = new THREE.MeshStandardMaterial({
    color: "#f87171",
    roughness: 0.9,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });

  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = 0.74;
  root.add(hips);

  const pelvis = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.19, 0.18, 8, 16),
    pangsiMat
  );
  pelvis.rotation.z = Math.PI / 2;
  pelvis.scale.set(0.84, 1, 0.9);
  pelvis.position.y = 0.05;
  pelvis.castShadow = true;
  hips.add(pelvis);

  // White silat belt (sabuk) + hanging knot ends
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.245, 0.245, 0.085, 22),
    beltMat
  );
  belt.scale.set(1.06, 1, 0.86);
  belt.position.y = 0.17;
  hips.add(belt);
  [-0.06, 0.06].forEach((bx, idx) => {
    const end = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.28, 0.025), beltMat);
    end.position.set(bx, 0.03, 0.22);
    end.rotation.z = idx === 0 ? 0.16 : -0.16;
    hips.add(end);
  });

  const torso = new THREE.Group();
  torso.position.y = 0.18;
  hips.add(torso);

  const tunic = new THREE.Mesh(
    new THREE.CylinderGeometry(0.245, 0.23, 0.48, 22),
    pangsiMat
  );
  tunic.position.y = 0.24;
  tunic.scale.set(1.06, 1, 0.84);
  tunic.castShadow = true;
  torso.add(tunic);

  // Traditional golden collar trim (V-neck feel)
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.125, 0.022, 10, 20),
    goldTrimMat
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.485, 0.02);
  torso.add(collar);

  // IPSI badge accent on chest
  const badge = new THREE.Mesh(
    new THREE.CircleGeometry(0.055, 18),
    goldTrimMat
  );
  badge.position.set(-0.12, 0.34, 0.21);
  torso.add(badge);

  const headGroup = new THREE.Group();
  headGroup.position.y = 0.53;
  torso.add(headGroup);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.082, 0.095, 0.14, 14),
    skinMat
  );
  neck.position.y = 0.03;
  headGroup.add(neck);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.35, 30, 24), skinMat);
  skull.position.y = 0.36;
  skull.scale.set(1.05, 0.99, 0.98);
  skull.castShadow = true;
  headGroup.add(skull);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.37, 26, 20, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.position.set(0, 0.39, -0.03);
  hairCap.rotation.x = -0.22;
  headGroup.add(hairCap);

  // Red-gold traditional headband (iket silat)
  const iket = new THREE.Mesh(
    new THREE.TorusGeometry(0.34, 0.036, 10, 28),
    new THREE.MeshStandardMaterial({ color: "#b91c1c", roughness: 0.7 })
  );
  iket.rotation.x = Math.PI / 2 - 0.15;
  iket.position.set(0, 0.52, -0.01);
  headGroup.add(iket);

  [-0.13, 0.13].forEach((ex) => {
    const sclera = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 16, 12),
      whiteMat
    );
    sclera.position.set(ex, 0.35, 0.295);
    sclera.scale.set(0.95, 1.08, 0.45);
    headGroup.add(sclera);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), eyeMat);
    pupil.position.set(ex, 0.352, 0.326);
    headGroup.add(pupil);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), whiteMat);
    glint.position.set(ex + 0.016, 0.372, 0.348);
    headGroup.add(glint);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), blushMat);
    cheek.position.set(ex * 1.48, 0.27, 0.275);
    cheek.scale.set(1.2, 0.65, 0.35);
    headGroup.add(cheek);
  });

  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.068, 0.016, 8, 16, Math.PI),
    new THREE.MeshStandardMaterial({ color: "#9f1239", roughness: 0.45 })
  );
  smile.position.set(0, 0.24, 0.322);
  smile.rotation.z = Math.PI;
  headGroup.add(smile);

  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.285, 0.43, 0);
    torso.add(shoulder);

    shoulder.add(
      new THREE.Mesh(new THREE.SphereGeometry(0.092, 14, 12), pangsiMat)
    );
    const upper = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.072, 0.22, 6, 12),
      pangsiMat
    );
    upper.position.y = -0.14;
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.295;
    shoulder.add(elbow);

    const fore = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.064, 0.16, 6, 12),
      pangsiMat
    );
    fore.position.y = -0.1;
    elbow.add(fore);

    const cuff = new THREE.Mesh(
      new THREE.TorusGeometry(0.066, 0.012, 8, 14),
      goldTrimMat
    );
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.18;
    elbow.add(cuff);

    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 12), skinMat);
    fist.position.y = -0.225;
    elbow.add(fist);

    return { shoulder, elbow };
  };

  const makeLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.13, -0.02, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.098, 0.25, 8, 14),
      pangsiMat
    );
    thigh.position.y = -0.16;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.34;
    hip.add(knee);

    const shin = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.086, 0.22, 6, 12),
      pangsiMat
    );
    shin.position.y = -0.14;
    shin.castShadow = true;
    knee.add(shin);

    const foot = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.06, 0.13, 8, 12),
      skinMat
    );
    foot.rotation.x = Math.PI / 2;
    foot.position.set(0, -0.33, 0.06);
    foot.castShadow = true;
    knee.add(foot);

    return { hip, knee };
  };

  return {
    root,
    hips,
    torso,
    headGroup,
    leftArm: makeArm(-1),
    rightArm: makeArm(1),
    leftLeg: makeLeg(-1),
    rightLeg: makeLeg(1),
  };
}

export const PencakSilat3DLab: React.FC = () => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [mode, setMode] = useState<SilatMode>("modul");
  const [moveId, setMoveId] = useState<SilatMoveId>("salam");
  const [playing, setPlaying] = useState(true);
  const [slowMo, setSlowMo] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [lockedPhase, setLockedPhase] = useState<number | null>(null);
  const [showGuides, setShowGuides] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [dockVisible, setDockVisible] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [quizIdx, setQuizIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  const stateRef = useRef({ moveId, playing, slowMo, lockedPhase });
  const resetCamRef = useRef(0);
  const speechTimerRef = useRef<number | null>(null);
  const speechTokenRef = useRef(0);

  useEffect(() => {
    stateRef.current = { moveId, playing, slowMo, lockedPhase };
  }, [moveId, playing, slowMo, lockedPhase]);

  const stopSpeech = () => {
    speechTokenRef.current += 1;
    if (speechTimerRef.current !== null) {
      window.clearTimeout(speechTimerRef.current);
      speechTimerRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  };

  useEffect(() => {
    setPhaseIdx(0);
    setLockedPhase(null);
    stopSpeech();
  }, [moveId]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      document.removeEventListener("fullscreenchange", onFs);
      stopSpeech();
    };
  }, []);

  const activeMove = SILAT_MOVES.find((m) => m.id === moveId) || SILAT_MOVES[0];
  const displayedPhaseIdx = lockedPhase !== null ? lockedPhase : phaseIdx;
  const currentPhase = activeMove.phases[displayedPhaseIdx] || activeMove.phases[0];

  const speakCalm = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speaking) {
      stopSpeech();
      return;
    }
    stopSpeech();
    const token = speechTokenRef.current;
    const parts = text
      .replace(/\s+/g, " ")
      .trim()
      .split(/(?<=[.!?])\s+/)
      .filter(Boolean);
    if (parts.length === 0) return;

    const next = () => {
      if (speechTokenRef.current !== token) return;
      const s = parts.shift();
      if (!s) {
        setSpeaking(false);
        return;
      }
      const utt = new SpeechSynthesisUtterance(s);
      utt.lang = "id-ID";
      utt.rate = 0.86;
      utt.pitch = 1.02;
      utt.onend = () => {
        if (speechTokenRef.current !== token) return;
        if (parts.length === 0) {
          setSpeaking(false);
          return;
        }
        speechTimerRef.current = window.setTimeout(next, 450);
      };
      utt.onerror = () => {
        if (speechTokenRef.current === token) setSpeaking(false);
      };
      window.speechSynthesis.speak(utt);
    };
    setSpeaking(true);
    next();
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && stageRef.current?.requestFullscreen) {
        await stageRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore iframe restriction
    }
  };

  useEffect(() => {
    if (mode === "kuis") return;
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement("canvas").getContext("webgl2");
      if (!gl) return true;
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#dbeafe");
    scene.fog = new THREE.Fog("#e2f1ff", 18, 44);

    const w0 = Math.max(300, container.clientWidth);
    const h0 = Math.max(300, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(38, w0 / h0, 0.1, 100);
    camera.position.set(2.9, 1.9, 4.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance",
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(w0, h0);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.target.set(0, 1.0, 0);
    controls.minDistance = 2.6;
    controls.maxDistance = 11;
    controls.maxPolarAngle = Math.PI * 0.49;

    scene.add(new THREE.HemisphereLight(0xf0f9ff, 0x3b7a4f, 0.98));
    const sun = new THREE.DirectionalLight(0xfff5dc, 2.3);
    sun.position.set(5, 9, 5);
    sun.castShadow = !isSoftwareGl;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -5;
    sun.shadow.camera.right = 5;
    sun.shadow.camera.top = 5;
    sun.shadow.camera.bottom = -5;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    scene.add(sun);
    const rim = new THREE.DirectionalLight(0xbae6fd, 0.85);
    rim.position.set(-4, 4, -4);
    scene.add(rim);

    // Outer courtyard floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 36),
      new THREE.MeshStandardMaterial({ color: "#e5dec9", roughness: 0.92 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Green-yellow Indonesian Gelanggang mat
    const matTex = createGelanggangTexture(maxAniso);
    const mat = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 0.05, 6.8),
      new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.76 })
    );
    mat.position.y = 0.025;
    mat.receiveShadow = true;
    scene.add(mat);

    // Warm Javanese-style school pendopo pillars behind mat
    const woodMat = new THREE.MeshStandardMaterial({ color: "#78350f", roughness: 0.8 });
    const creamMat = new THREE.MeshStandardMaterial({ color: "#f5ebd6", roughness: 0.88 });
    const backHall = new THREE.Mesh(new THREE.BoxGeometry(13, 3.6, 0.8), creamMat);
    backHall.position.set(0, 1.8, -6.4);
    scene.add(backHall);
    [-4.8, -2.4, 0, 2.4, 4.8].forEach((px) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 3.6, 12), woodMat);
      col.position.set(px, 1.8, -5.0);
      scene.add(col);
    });
    const eaves = new THREE.Mesh(new THREE.BoxGeometry(14, 0.4, 3.2), woodMat);
    eaves.position.set(0, 3.7, -5.2);
    scene.add(eaves);

    const rig = buildSilatStudent();
    rig.root.position.y = 0.05;
    scene.add(rig.root);

    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.48, 28),
      new THREE.MeshBasicMaterial({
        color: "#0b2e19",
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.054;
    scene.add(shadow);

    const resetPose = () => {
      rig.root.position.set(0, 0.05, 0);
      rig.hips.position.set(0, 0.74, 0);
      rig.torso.rotation.set(0, 0, 0);
      rig.headGroup.rotation.set(0, 0, 0);
      rig.leftArm.shoulder.rotation.set(0, 0, 0.18);
      rig.rightArm.shoulder.rotation.set(0, 0, -0.18);
      rig.leftArm.elbow.rotation.set(-0.2, 0, 0);
      rig.rightArm.elbow.rotation.set(-0.2, 0, 0);
      rig.leftLeg.hip.rotation.set(0, 0, 0);
      rig.rightLeg.hip.rotation.set(0, 0, 0);
      rig.leftLeg.knee.rotation.set(0, 0, 0);
      rig.rightLeg.knee.rotation.set(0, 0, 0);
    };

    const applyMove = (id: SilatMoveId, t: number, forced: number | null): number => {
      resetPose();
      const u =
        forced !== null
          ? [0.12, 0.37, 0.62, 0.87][forced] ?? 0.12
          : (t * 0.38) % 1;
      const ph = Math.floor(u * 4);
      const pulse = Math.sin(u * Math.PI);

      if (id === "salam") {
        rig.leftArm.shoulder.rotation.set(-0.65 * pulse, 0, -0.35 * pulse);
        rig.rightArm.shoulder.rotation.set(-0.65 * pulse, 0, 0.35 * pulse);
        rig.leftArm.elbow.rotation.set(-1.35 * pulse, 0.6 * pulse, 0);
        rig.rightArm.elbow.rotation.set(-1.35 * pulse, -0.6 * pulse, 0);
        rig.torso.rotation.x = u > 0.4 && u < 0.8 ? Math.sin(((u - 0.4) / 0.4) * Math.PI) * 0.32 : 0;
        rig.headGroup.rotation.x = rig.torso.rotation.x * 0.5;
      } else if (id === "kuda_tengah") {
        const deep = Math.min(1, u < 0.75 ? u / 0.3 : (1 - u) / 0.25);
        rig.hips.position.y = 0.74 - 0.18 * deep;
        rig.leftLeg.hip.rotation.set(-0.32 * deep, 0, -0.45 * deep);
        rig.rightLeg.hip.rotation.set(-0.32 * deep, 0, 0.45 * deep);
        rig.leftLeg.knee.rotation.x = 0.62 * deep;
        rig.rightLeg.knee.rotation.x = 0.62 * deep;
        rig.leftArm.shoulder.rotation.set(0.2 * deep, 0, 0.45 * deep);
        rig.rightArm.shoulder.rotation.set(0.2 * deep, 0, -0.45 * deep);
        rig.leftArm.elbow.rotation.x = -1.35 * deep;
        rig.rightArm.elbow.rotation.x = -1.35 * deep;
      } else if (id === "kuda_depan") {
        const k = Math.sin(u * Math.PI);
        rig.hips.position.y = 0.74 - 0.14 * k;
        rig.leftLeg.hip.rotation.x = -0.65 * k;
        rig.leftLeg.knee.rotation.x = 0.75 * k;
        rig.rightLeg.hip.rotation.x = 0.52 * k;
        rig.rightLeg.knee.rotation.x = 0.08 * k;
        rig.leftArm.shoulder.rotation.set(-0.8 * k, 0, -0.2);
        rig.leftArm.elbow.rotation.x = -0.95;
        rig.rightArm.shoulder.rotation.set(0.25 * k, 0, -0.35);
        rig.rightArm.elbow.rotation.x = -1.25;
      } else if (id === "pukulan_lurus") {
        const punch = u < 0.25 ? 0 : u < 0.62 ? Math.sin(((u - 0.25) / 0.37) * Math.PI * 0.5) : Math.max(0, 1 - (u - 0.62) / 0.38);
        rig.hips.position.y = 0.6;
        rig.leftLeg.hip.rotation.set(-0.28, 0, -0.4);
        rig.rightLeg.hip.rotation.set(-0.28, 0, 0.4);
        rig.leftLeg.knee.rotation.x = 0.55;
        rig.rightLeg.knee.rotation.x = 0.55;
        rig.torso.rotation.y = -0.38 * punch;
        rig.rightArm.shoulder.rotation.set(-1.55 * punch + 0.25 * (1 - punch), 0, -0.15);
        rig.rightArm.elbow.rotation.x = -1.3 * (1 - punch);
        rig.leftArm.shoulder.rotation.set(0.28, 0, 0.42);
        rig.leftArm.elbow.rotation.x = -1.35;
      } else if (id === "tangkisan_atas") {
        const blk = Math.sin(u * Math.PI);
        rig.hips.position.y = 0.62;
        rig.leftLeg.hip.rotation.set(-0.25, 0, -0.36);
        rig.rightLeg.hip.rotation.set(-0.25, 0, 0.36);
        rig.leftLeg.knee.rotation.x = 0.5;
        rig.rightLeg.knee.rotation.x = 0.5;
        rig.rightArm.shoulder.rotation.set(-2.25 * blk, 0, -0.45 * blk);
        rig.rightArm.elbow.rotation.set(-0.75 * blk, 0, 0.8 * blk);
        rig.leftArm.shoulder.rotation.set(-0.65, 0, 0.25);
        rig.leftArm.elbow.rotation.x = -1.2;
      } else if (id === "tendangan_depan") {
        const kick = u < 0.22 ? 0 : u < 0.55 ? (u - 0.22) / 0.33 : u < 0.78 ? 1 : (1 - u) / 0.22;
        const k = Math.max(0, Math.min(1, kick));
        rig.torso.rotation.x = -0.16 * k;
        rig.rightLeg.hip.rotation.x = -1.48 * k;
        rig.rightLeg.knee.rotation.x = k < 0.5 ? (1 - k * 2) * 1.15 : 0.08;
        rig.leftArm.shoulder.rotation.set(-0.75, 0, 0.35 * k);
        rig.rightArm.shoulder.rotation.set(-0.75, 0, -0.35 * k);
        rig.leftArm.elbow.rotation.x = -1.1;
        rig.rightArm.elbow.rotation.x = -1.1;
      }

      return ph;
    };

    if (!isSoftwareGl) renderer.compile(scene, camera);

    let time = 0;
    let lastTs = performance.now();
    let lastPh = -1;
    let reportAccum = 0;
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
        else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      if (resetCamRef.current > 0) {
        camera.position.set(2.9, 1.9, 4.4);
        controls.target.set(0, 1.0, 0);
        resetCamRef.current = 0;
      }
      const st = stateRef.current;
      if (st.playing && st.lockedPhase === null) {
        time += dt * (st.slowMo ? 0.45 : 1);
      }
      const ph = applyMove(st.moveId, time, st.lockedPhase);
      reportAccum += dt;
      if (st.lockedPhase === null && ph !== lastPh && reportAccum >= 0.08) {
        lastPh = ph;
        reportAccum = 0;
        setPhaseIdx(ph);
      }
      controls.update();
      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(() => tick(performance.now()));
      else frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(300, container.clientWidth);
      const h = Math.max(300, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.dispose();
      matTex.dispose();
      envTex.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((x) => x.dispose());
          else m.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, [mode]);

  const qItem = SILAT_QUIZ[quizIdx];

  return (
    <div
      ref={stageRef}
      className={`relative w-full overflow-hidden rounded-3xl bg-[#dbeafe] shadow-xl border-2 border-amber-200 select-none ${
        isFullscreen ? "h-screen rounded-none border-0" : "h-[560px] sm:h-[620px]"
      }`}
    >
      {mode === "kuis" ? (
        <div className="absolute inset-0 bg-gradient-to-br from-[#fefce8] via-[#ffffff] to-[#ecfdf5] flex items-center justify-center p-4 pb-32 overflow-y-auto">
          <div className="w-full max-w-xl rounded-3xl bg-white border-2 border-amber-200 shadow-lg p-5 sm:p-6 space-y-4 text-slate-900">
            {quizDone ? (
              <div className="text-center space-y-3 py-4">
                <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                  Kuis Pencak Silat Selesai!
                </div>
                <div className="font-lentera font-extrabold text-4xl text-[#0b1f3a]">
                  Skor {score} / {SILAT_QUIZ.length}
                </div>
                <p className="text-sm text-slate-600">
                  {score >= 3
                    ? "Mantap! Kamu memahami teknik dasar dan nilai luhur Pencak Silat."
                    : "Bagus! Ulangi jurus di panggung 3D lalu coba kuisnya lagi ya."}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuizIdx(0);
                    setPicked(null);
                    setScore(0);
                    setQuizDone(false);
                  }}
                  className="h-10 px-6 rounded-full bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold text-xs transition"
                >
                  Ulangi Kuis
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>
                    Soal {quizIdx + 1} dari {SILAT_QUIZ.length}
                  </span>
                  <span className="text-emerald-700">Skor: {score}</span>
                </div>
                <h3 className="font-lentera font-extrabold text-lg text-[#0b1f3a]">
                  {qItem.q}
                </h3>
                <div className="grid grid-cols-1 gap-2">
                  {qItem.options.map((opt, idx) => {
                    const isPicked = picked === idx;
                    const isRight = idx === qItem.answer;
                    let cls =
                      "bg-slate-50 border-slate-200 hover:border-amber-400 text-slate-900";
                    if (picked !== null) {
                      if (isRight) cls = "bg-emerald-100 border-emerald-500 font-bold text-emerald-950";
                      else if (isPicked) cls = "bg-rose-100 border-rose-500 text-rose-950";
                      else cls = "bg-slate-50 border-slate-200 text-slate-400";
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={picked !== null}
                        onClick={() => {
                          setPicked(idx);
                          if (idx === qItem.answer) setScore((s) => s + 1);
                        }}
                        className={`rounded-2xl border-2 px-4 py-3 text-left text-xs sm:text-sm flex items-center gap-3 transition ${cls}`}
                      >
                        <span className="w-6 h-6 rounded-full bg-white border border-slate-300 text-[11px] font-extrabold grid place-items-center shrink-0">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="flex-1">{opt}</span>
                        {picked !== null && isRight && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />}
                        {picked !== null && isPicked && !isRight && <XCircle className="w-5 h-5 text-rose-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
                {picked !== null && (
                  <div className="space-y-2.5">
                    <p className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-slate-800">
                      {qItem.explain}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        if (quizIdx + 1 >= SILAT_QUIZ.length) setQuizDone(true);
                        else {
                          setQuizIdx((i) => i + 1);
                          setPicked(null);
                        }
                      }}
                      className="h-9 px-5 rounded-full bg-[#0b1f3a] text-white text-xs font-bold"
                    >
                      {quizIdx + 1 >= SILAT_QUIZ.length ? "Lihat Skor Akhir" : "Soal Berikutnya"}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      ) : (
        <div ref={mountRef} className="absolute inset-0 w-full h-full" />
      )}

      {/* Top Overlay */}
      <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2 pointer-events-none">
        <div className="px-3.5 py-1.5 rounded-full bg-white/95 border border-slate-200 shadow-sm text-[#0b1f3a] text-xs font-extrabold whitespace-nowrap">
          Pencak Silat 3D · Kls 4–6
        </div>
        {mode !== "kuis" && (
          <div className="text-center flex flex-col items-center">
            <span className="text-[11px] sm:text-xs font-extrabold text-[#0b1f3a] bg-white/80 px-2.5 py-0.5 rounded-full">
              Teknik {activeMove.order} dari {SILAT_MOVES.length} · {activeMove.role}
            </span>
            <h2
              style={{
                color: activeMove.titleColor,
                textShadow: `0 3px 0 ${activeMove.titleShadow}, 2px 2px 0 ${activeMove.titleShadow}, -2px -2px 0 ${activeMove.titleShadow}, 2px -2px 0 ${activeMove.titleShadow}, -2px 2px 0 ${activeMove.titleShadow}`,
              }}
              className="font-lentera font-black text-2xl sm:text-4xl tracking-wide leading-none mt-1"
            >
              {activeMove.titleDisplay}
            </h2>
            {showGuides && (
              <div className="mt-2 px-3 py-1 rounded-full bg-[#0b1f3a]/90 text-white text-[11px] sm:text-xs font-bold shadow max-w-md">
                {currentPhase.caption}
              </div>
            )}
          </div>
        )}
        <div className="hidden sm:block px-3 py-1 rounded-full bg-white/85 text-[#0b1f3a] text-[10px] font-bold shadow-sm whitespace-nowrap">
          Geser untuk putar 360°
        </div>
      </div>

      {/* Bottom Pill Dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(96%,860px)] flex flex-col items-center gap-2 z-20">
        {dockVisible && mode !== "kuis" && (
          <>
            {drawerOpen && (
              <div className="w-full rounded-3xl bg-white/98 border border-slate-200 shadow-xl p-4 text-slate-900 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="text-xs sm:text-sm font-semibold text-slate-800 max-w-xl leading-relaxed">
                    {activeMove.summary}
                  </p>
                  <div className="flex items-start gap-1.5 text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-2.5 py-1.5 max-w-xs">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{activeMove.safety}</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {activeMove.phases.map((ph, idx) => {
                    const active = idx === displayedPhaseIdx;
                    return (
                      <button
                        key={`${activeMove.id}-${idx}`}
                        type="button"
                        onClick={() =>
                          setLockedPhase(lockedPhase === idx ? null : idx)
                        }
                        style={{
                          backgroundColor: active ? activeMove.accent : undefined,
                          borderColor: active ? activeMove.accent : undefined,
                        }}
                        className={`rounded-xl border p-2 text-left transition ${
                          active
                            ? "text-white shadow-sm"
                            : "bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100"
                        }`}
                      >
                        <div className="text-[11px] font-extrabold">
                          {idx + 1}. {ph.short}
                        </div>
                        <div
                          className={`text-[10px] leading-tight mt-0.5 ${
                            active ? "text-white/90" : "text-slate-600"
                          }`}
                        >
                          {ph.explain}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="w-full rounded-full bg-white/98 border border-slate-200 shadow-lg px-2 py-1.5 flex items-center justify-between gap-2 overflow-x-auto">
              <div className="flex items-center gap-1 shrink-0">
                {SILAT_MOVES.map((m) => {
                  const active = m.id === activeMove.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMoveId(m.id)}
                      style={{ backgroundColor: active ? m.accent : undefined }}
                      className={`h-8 px-3 rounded-full text-xs font-extrabold whitespace-nowrap transition ${
                        active ? "text-white shadow-sm" : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {m.order}. {m.label}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen((v) => !v)}
                className="h-8 px-3 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1 shrink-0"
              >
                {drawerOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                <span>{drawerOpen ? "Tutup" : "Buka"}</span>
              </button>
            </div>
          </>
        )}

        <button
          type="button"
          onClick={() => {
            setDockVisible((v) => !v);
            setDrawerOpen(false);
          }}
          className="h-6 px-3.5 rounded-full bg-white/96 border border-slate-200 shadow text-[11px] font-bold text-slate-700 inline-flex items-center gap-1"
        >
          {dockVisible ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          <span>{dockVisible ? "Sembunyikan" : "Tampilkan Kontrol"}</span>
        </button>

        {dockVisible && (
          <div className="w-full rounded-full bg-white/98 border border-slate-200 shadow-lg px-2 py-1.5 flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center bg-slate-100 rounded-full p-0.5">
              {(
                [
                  { id: "modul", label: "Modul" },
                  { id: "lab", label: "Lab Jurus" },
                  { id: "kuis", label: "Kuis" },
                ] as Array<{ id: SilatMode; label: string }>
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setMode(m.id);
                    if (m.id === "lab") setDrawerOpen(true);
                    else if (m.id === "kuis") setDrawerOpen(false);
                  }}
                  className={`h-8 px-3.5 rounded-full text-xs font-extrabold transition ${
                    mode === m.id ? "bg-white text-[#0b1f3a] shadow-sm" : "text-slate-600"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {mode !== "kuis" && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setLockedPhase(null);
                      setPlaying((p) => !p);
                    }}
                    className="h-8 px-3 rounded-full bg-[#0b1f3a] text-white text-[11px] font-bold inline-flex items-center gap-1"
                  >
                    {playing && lockedPhase === null ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{playing && lockedPhase === null ? "Jeda" : "Putar"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSlowMo((s) => !s)}
                    className={`h-8 px-2.5 rounded-full text-[11px] font-mono font-bold border ${
                      slowMo ? "bg-amber-400 border-amber-500 text-slate-900" : "bg-slate-100 border-slate-200 text-slate-700"
                    }`}
                  >
                    {slowMo ? "0.5×" : "1×"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetCamRef.current += 1;
                    }}
                    className="h-8 px-2.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">360°</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowGuides((v) => !v)}
                    className={`h-8 px-3 rounded-full border text-[11px] font-bold inline-flex items-center gap-1 ${
                      showGuides ? "bg-sky-50 border-sky-300 text-sky-800" : "bg-slate-100 border-slate-200 text-slate-600"
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Panduan</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => speakCalm(activeMove.narration)}
                className={`h-8 px-3 rounded-full border text-[11px] font-bold inline-flex items-center gap-1 ${
                  speaking ? "bg-amber-400 border-amber-500 text-slate-900" : "bg-sky-50 border-sky-300 text-sky-800"
                }`}
              >
                {speaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span>{speaking ? "Hentikan" : "Narasi"}</span>
              </button>
              <button
                type="button"
                onClick={toggleFullscreen}
                className="h-8 px-2.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1"
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">Penuh</span>
              </button>
              {lockedPhase !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setLockedPhase(null);
                    setPlaying(true);
                  }}
                  className="h-8 w-8 rounded-full bg-emerald-600 text-white grid place-items-center"
                  title="Lanjut putar otomatis"
                  aria-label="Lanjut putar otomatis"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
