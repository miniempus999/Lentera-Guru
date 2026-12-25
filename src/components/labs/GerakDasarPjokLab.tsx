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

type DemoId =
  | "berjalan"
  | "berlari"
  | "melompat"
  | "meloncat"
  | "non_lokomotor"
  | "manipulatif";

type StageMode = "modul" | "video" | "lab" | "kuis";

interface PhaseMeta {
  short: string;
  caption: string;
  explain: string;
}

interface DemoMeta {
  id: DemoId;
  order: number;
  category: "Gerak Lokomotor" | "Non-Lokomotor" | "Manipulatif";
  label: string;
  titleDisplay: string;
  titleColor: string;
  titleShadow: string;
  tagline: string;
  keyPoints: string[];
  phases: PhaseMeta[];
  safetyTip: string;
  accent: string;
  showArc: boolean;
  startZ: number;
  endZ: number;
  narration: string;
}

const DEMOS: DemoMeta[] = [
  {
    id: "berjalan",
    order: 1,
    category: "Gerak Lokomotor",
    label: "Berjalan",
    titleDisplay: "BERJALAN",
    titleColor: "#34d399",
    titleShadow: "#064e3b",
    tagline:
      "Berpindah tempat dengan langkah teratur; selalu ada satu kaki yang menempel di permukaan tanah.",
    keyPoints: [
      "Posisi punggung tegak dan pandangan lurus ke depan.",
      "Tumit kaki menyentuh lapangan terlebih dahulu.",
      "Lengan mengayun santai berlawanan arah dengan kaki.",
    ],
    phases: [
      {
        short: "LANGKAH Kanan",
        caption: "Tumit kaki kanan menyentuh tanah terlebih dahulu.",
        explain: "Ayunkan tangan kiri ke depan untuk menjaga keseimbangan tubuh.",
      },
      {
        short: "TUMPU Kanan",
        caption: "Berat badan berpindah penuh ke kaki kanan.",
        explain: "Kaki kanan menapak kuat saat kaki kiri bersiap diangkat.",
      },
      {
        short: "LANGKAH Kiri",
        caption: "Kaki kiri melangkah teratur ke depan.",
        explain: "Tangan kanan ikut mengayun lembut seirama langkah.",
      },
      {
        short: "TUMPU Kiri",
        caption: "Selalu ada satu kaki yang menempel di lapangan.",
        explain: "Inilah bedanya berjalan dengan berlari: tidak ada saat melayang.",
      },
    ],
    safetyTip: "Tegakkan punggung dan gunakan sepatu olahraga yang pas.",
    accent: "#059669",
    showArc: false,
    startZ: 0,
    endZ: 0,
    narration:
      "Materi pertama adalah berjalan. Berjalan adalah gerak berpindah tempat dengan langkah yang teratur. Saat berjalan, punggung harus tegak dan pandangan lurus ke depan. Ingat ya anak-anak, ketika berjalan selalu ada satu kaki yang menempel di tanah.",
  },
  {
    id: "berlari",
    order: 2,
    category: "Gerak Lokomotor",
    label: "Berlari",
    titleDisplay: "BERLARI",
    titleColor: "#38bdf8",
    titleShadow: "#0c4a6e",
    tagline:
      "Berpindah tempat lebih cepat dari berjalan; terdapat momen singkat kedua kaki melayang di udara.",
    keyPoints: [
      "Badan sedikit condong ke depan agar langkah lebih cepat.",
      "Siku ditekuk sekitar 90° dan lengan mengayun aktif.",
      "Ada fase singkat ketika kedua kaki tidak menyentuh tanah.",
    ],
    phases: [
      {
        short: "AYUN Kaki",
        caption: "Angkat lutut depan dan ayun lengan berlawanan.",
        explain: "Ayunan lengan aktif membantu dorongan lari lebih stabil.",
      },
      {
        short: "TOLAK Kuat",
        caption: "Dorong tanah kuat dengan kaki belakang.",
        explain: "Gunakan ujung kaki untuk dorongan cepat ke depan.",
      },
      {
        short: "MELAYANG",
        caption: "Sesaat kedua kaki melayang di udara!",
        explain: "Fase melayang adalah ciri utama gerak berlari.",
      },
      {
        short: "TUMPU Depan",
        caption: "Mendarat ringan pada bagian depan-tengah kaki.",
        explain: "Hindari menghentak tumit keras agar lutut tetap aman.",
      },
    ],
    safetyTip: "Pastikan lintasan rata, tidak licin, dan lakukan pemanasan dulu.",
    accent: "#0284c7",
    showArc: false,
    startZ: 0,
    endZ: 0,
    narration:
      "Materi kedua adalah berlari. Berlari lebih cepat dibandingkan berjalan. Ciri khas berlari adalah adanya momen singkat ketika kedua kaki sama-sama melayang di udara. Jangan lupa tekuk siku dan ayunkan lengan seirama langkah kaki.",
  },
  {
    id: "melompat",
    order: 3,
    category: "Gerak Lokomotor",
    label: "Melompat",
    titleDisplay: "MELOMPAT",
    titleColor: "#fbbf24",
    titleShadow: "#78350f",
    tagline:
      "Berpindah tempat dengan tolakan SATU kaki kuat, lalu mendarat mengeper dengan kedua lutut.",
    keyPoints: [
      "Tolakan menggunakan SATU kaki tumpuan (cincin biru di lapangan).",
      "Tubuh berpindah dari titik A ke titik B mengikuti lintasan lengkung.",
      "Mendarat sambil menekuk kedua lutut agar benturan terasa empuk.",
    ],
    phases: [
      {
        short: "SIAP (1 Kaki)",
        caption: "SIAP: Angkat 1 kaki ke belakang, tekuk lutut tumpuan.",
        explain: "Kaki tumpuan bersiap mendorong kuat dari titik A.",
      },
      {
        short: "TOLAK 1 Kaki",
        caption: "TOLAK 1 KAKI: Dorong kuat ke depan dan ke atas!",
        explain: "Ayunkan kedua tangan ke depan untuk menambah tenaga lompatan.",
      },
      {
        short: "TERANGKAT",
        caption: "TERANGKAT: Tubuh melayang berpindah tempat!",
        explain: "Tubuh bergerak melengkung dari titik A menuju titik B.",
      },
      {
        short: "MENDARAT",
        caption: "MENDARAT: Tekuk kedua lutut agar empuk & seimbang!",
        explain: "Mendarat di titik B sambil merentangkan tangan menjaga keseimbangan.",
      },
    ],
    safetyTip: "Selalu tekuk kedua lutut saat mendarat untuk meredam benturan.",
    accent: "#d97706",
    showArc: true,
    startZ: -0.95,
    endZ: 0.95,
    narration:
      "Materi ketiga adalah melompat. Perhatikan baik-baik urutannya. Pertama sikap siap dengan satu kaki diangkat. Kedua lakukan tolakan kuat menggunakan satu kaki. Ketiga tubuh terangkat melayang berpindah dari titik A ke titik B. Keempat mendarat dengan kedua lutut mengeper.",
  },
  {
    id: "meloncat",
    order: 4,
    category: "Gerak Lokomotor",
    label: "Meloncat",
    titleDisplay: "MELONCAT",
    titleColor: "#2dd4bf",
    titleShadow: "#134e4a",
    tagline:
      "Berpindah tempat dengan tolakan DUA kaki sekaligus (mirip katak atau kelinci).",
    keyPoints: [
      "Tolakan menggunakan DUA kaki bersamaan (dua cincin hijau).",
      "Kedua lutut ditekuk bersama seperti pegas sebelum meloncat.",
      "Mendarat serentak dengan kedua kaki di titik B.",
    ],
    phases: [
      {
        short: "SIAP (2 Kaki)",
        caption: "SIAP: Kedua kaki sejajar, tekuk kedua lutut!",
        explain: "Tarik kedua tangan ke belakang bersiap memberi dorongan.",
      },
      {
        short: "TOLAK 2 Kaki",
        caption: "TOLAK 2 KAKI: Dorong kedua kaki secara bersamaan!",
        explain: "Inilah pembeda utama Meloncat dari Melompat.",
      },
      {
        short: "MELAYANG",
        caption: "MELAYANG: Kedua kaki terangkat rapat bersama!",
        explain: "Tubuh berpindah dari titik A menuju titik B di udara.",
      },
      {
        short: "MENDARAT",
        caption: "MENDARAT: Turun bersama dengan 2 kaki mengeper!",
        explain: "Pastikan ujung kaki menyentuh tanah lebih dulu diikuti tumit.",
      },
    ],
    safetyTip: "Jangan mengunci lutut saat mendarat; jaga kaki tetap sejajar.",
    accent: "#0d9488",
    showArc: true,
    startZ: -0.85,
    endZ: 0.85,
    narration:
      "Materi keempat adalah meloncat. Apa bedanya dengan melompat? Meloncat menggunakan tolakan dua kaki sekaligus, seperti gerakan katak atau kelinci. Saat mendarat, kedua kaki juga turun bersama dengan lutut menekuk lembut.",
  },
  {
    id: "non_lokomotor",
    order: 5,
    category: "Non-Lokomotor",
    label: "Mengayun",
    titleDisplay: "MENGAYUN",
    titleColor: "#a3e635",
    titleShadow: "#365314",
    tagline:
      "Gerak tanpa berpindah posisi kaki — cocok untuk pemanasan sendi bahu dan pinggang.",
    keyPoints: [
      "Kedua kaki tetap diam di tempat (tidak berpindah).",
      "Gerakan halus membantu melenturkan otot sebelum olahraga.",
      "Atur napas perlahan saat mengangkat dan menurunkan lengan.",
    ],
    phases: [
      {
        short: "POSISI Siap",
        caption: "Kaki dibuka selebar bahu, lengan rileks di samping badan.",
        explain: "Gerak non-lokomotor tidak berpindah tempat.",
      },
      {
        short: "AYUN Atas",
        caption: "Ayun kedua lengan lurus ke depan lalu ke atas kepala.",
        explain: "Tarik napas perlahan sambil memanjangkan bahu.",
      },
      {
        short: "TAHAN Atas",
        caption: "Tahan sejenak di atas dengan punggung tegak seimbang.",
        explain: "Kedua kaki tetap menapak mantap di lapangan.",
      },
      {
        short: "AYUN Bawah",
        caption: "Turunkan lengan lewat depan sambil tekuk lutut lembut.",
        explain: "Buang napas perlahan agar gerak terasa luwes.",
      },
    ],
    safetyTip: "Lakukan ayunan perlahan dan terkendali agar sendi tidak cedera.",
    accent: "#65a30d",
    showArc: false,
    startZ: 0,
    endZ: 0,
    narration:
      "Gerak non-lokomotor dilakukan tanpa berpindah tempat. Contohnya adalah mengayunkan kedua lengan ke atas dan ke bawah untuk pemanasan sebelum berolahraga.",
  },
  {
    id: "manipulatif",
    order: 6,
    category: "Manipulatif",
    label: "Lempar Bola",
    titleDisplay: "LEMPAR BOLA",
    titleColor: "#fb923c",
    titleShadow: "#7c2d12",
    tagline:
      "Gerak menggunakan benda (bola) dengan koordinasi mata, bahu, dan ayunan tangan.",
    keyPoints: [
      "Gunakan alat seperti bola saat melakukan gerakan.",
      "Tarik tangan ke belakang untuk mengumpulkan tenaga.",
      "Arahkan pandangan lurus ke target lemparan.",
    ],
    phases: [
      {
        short: "PEGANG Bola",
        caption: "Pegang bola erat dan fokus ke arah sasaran.",
        explain: "Posisi kaki dibuka seimbang agar badan kokoh.",
      },
      {
        short: "TARIK Belakang",
        caption: "Tarik lengan lempar ke belakang, putar bahu ringan.",
        explain: "Siapkan tenaga untuk lemparan yang terarah.",
      },
      {
        short: "LEMPAR",
        caption: "Lepaskan bola ke depan mengikuti lintasan lengkung!",
        explain: "Ayunkan tangan ke depan atas secara mantap.",
      },
      {
        short: "GERAK Lanjut",
        caption: "Ikuti ayunan lengan setelah bola lepas.",
        explain: "Membantu akurasi sekaligus menjaga keamanan sendi bahu.",
      },
    ],
    safetyTip: "Pastikan teman sudah siap menangkap dan jaga jarak aman.",
    accent: "#ea580c",
    showArc: false,
    startZ: 0,
    endZ: 0,
    narration:
      "Gerak manipulatif adalah gerakan yang menggunakan alat, misalnya melempar bola. Pegang bola dengan mantap, tarik tangan ke belakang, lalu lempar ke arah sasaran sambil mengikuti ayunan tangan.",
  },
];

interface QuizItem {
  q: string;
  options: string[];
  answer: number;
  explain: string;
}

const PJOK_QUIZ: QuizItem[] = [
  {
    q: "Apa perbedaan utama antara MELOMPAT dan MELONCAT?",
    options: [
      "Melompat pakai 1 kaki, Meloncat pakai 2 kaki sekaligus",
      "Melompat di tempat, Meloncat sambil berlari",
      "Melompat tanpa tangan, Meloncat tanpa kaki",
      "Tidak ada perbedaan sama sekali",
    ],
    answer: 0,
    explain:
      "Tepat! Melompat menolak dengan 1 kaki tumpuan, sedangkan Meloncat menolak dengan 2 kaki secara bersamaan seperti katak.",
  },
  {
    q: "Manakah ciri khas yang membedakan BERLARI dari BERJALAN?",
    options: [
      "Selalu ada satu kaki menempel di tanah",
      "Ada momen singkat kedua kaki melayang di udara",
      "Tidak boleh mengayunkan tangan",
      "Dilakukan sambil duduk di kursi",
    ],
    answer: 1,
    explain:
      "Hebat! Saat berlari ada saat singkat kedua kaki melayang di udara, sedangkan saat berjalan selalu ada satu kaki menapak.",
  },
  {
    q: "Saat mendarat setelah melompat, apa yang harus dilakukan agar lutut aman?",
    options: [
      "Mengunci kedua lutut lurus kaku",
      "Menekuk kedua lutut dengan lembut (mengeper)",
      "Mendarat menggunakan tumit saja",
      "Menutup mata sambil menjatuhkan diri",
    ],
    answer: 1,
    explain:
      "Benar! Menekuk lutut saat mendarat membantu meredam benturan dan menjaga keseimbangan tubuh.",
  },
  {
    q: "Mengayunkan lengan di tempat termasuk contoh gerak apa?",
    options: [
      "Gerak Lokomotor",
      "Gerak Non-Lokomotor",
      "Gerak Manipulatif",
      "Gerak Berlari Cepat",
    ],
    answer: 1,
    explain:
      "Pintar! Non-lokomotor adalah gerakan yang dilakukan di tempat tanpa berpindah posisi kaki.",
  },
];

// Reusable math helpers outside render loop
const _vecA = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _handWorld = new THREE.Vector3();
const _relWorld = new THREE.Vector3();
const smoothstep = (x: number) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};

function createFieldTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#4f9d4c" : "#58aa53";
    ctx.fillRect(0, i * 64, 512, 64);
  }
  for (let i = 0; i < 3200; i++) {
    ctx.fillStyle =
      i % 2 === 0 ? "rgba(255,255,255,0.06)" : "rgba(18,52,20,0.08)";
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  ctx.strokeStyle = "rgba(255,255,255,0.92)";
  ctx.lineWidth = 7;
  ctx.strokeRect(20, 20, 472, 472);
  ctx.beginPath();
  ctx.moveTo(20, 256);
  ctx.lineTo(492, 256);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(256, 256, 62, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createPadTexture(
  label: string,
  ringColor: string,
  maxAniso: number
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 256, 256);

  ctx.fillStyle = "rgba(255,255,255,0.94)";
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(128, 128, 98, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#0b1f3a";
  ctx.font = "900 46px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 128, 130);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createShirtTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#7dd3fc";
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = "#1d3557";
  ctx.fillRect(0, 0, 32, 256);
  ctx.fillRect(240, 0, 32, 256);
  ctx.fillRect(480, 0, 32, 256);
  ctx.fillRect(0, 232, 512, 24);

  // Chest school emblem
  const cx = 168;
  const cy = 96;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1d3557";
  ctx.beginPath();
  ctx.arc(cx, cy, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#7dd3fc";
  ctx.beginPath();
  ctx.moveTo(cx, cy - 12);
  ctx.lineTo(cx + 10, cy - 3);
  ctx.lineTo(cx + 6, cy + 11);
  ctx.lineTo(cx - 6, cy + 11);
  ctx.lineTo(cx - 10, cy - 3);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

interface CharacterRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  headGroup: THREE.Group;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  eyeGroups: THREE.Group[];
  leftArm: { shoulder: THREE.Group; elbow: THREE.Group; handSocket: THREE.Object3D };
  rightArm: { shoulder: THREE.Group; elbow: THREE.Group; handSocket: THREE.Object3D };
  leftLeg: { hip: THREE.Group; knee: THREE.Group };
  rightLeg: { hip: THREE.Group; knee: THREE.Group };
}

function buildStudentCharacter(shirtTex: THREE.CanvasTexture): CharacterRig {
  // Subtle warm subsurface bounce keeps rounded cartoon skin bright and cheerful from every angle
  const skinMat = new THREE.MeshStandardMaterial({
    color: "#f9cfb0",
    roughness: 0.56,
    emissive: "#6b371b",
    emissiveIntensity: 0.14,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    map: shirtTex,
    roughness: 0.78,
  });
  const navyMat = new THREE.MeshStandardMaterial({
    color: "#1e3a63",
    roughness: 0.74,
  });
  const accentBlueMat = new THREE.MeshStandardMaterial({
    color: "#7dd3fc",
    roughness: 0.68,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: "#3d2f28",
    roughness: 0.62,
    emissive: "#1c130e",
    emissiveIntensity: 0.08,
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: "#f8fafc",
    roughness: 0.45,
  });
  const irisMat = new THREE.MeshStandardMaterial({
    color: "#3e2214",
    roughness: 0.14,
  });
  const pupilMat = new THREE.MeshStandardMaterial({
    color: "#0f172a",
    roughness: 0.08,
  });
  const blushMat = new THREE.MeshStandardMaterial({
    color: "#f87171",
    roughness: 0.9,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });
  const mouthMat = new THREE.MeshStandardMaterial({
    color: "#be123c",
    roughness: 0.45,
  });

  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = 0.74;
  root.add(hips);

  const pelvis = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.18, 0.18, 8, 16),
    navyMat
  );
  pelvis.rotation.z = Math.PI / 2;
  pelvis.scale.set(0.82, 1, 0.88);
  pelvis.position.y = 0.05;
  pelvis.castShadow = true;
  hips.add(pelvis);

  const waist = new THREE.Mesh(
    new THREE.CylinderGeometry(0.225, 0.23, 0.075, 20),
    navyMat
  );
  waist.scale.set(1.06, 1, 0.84);
  waist.position.y = 0.155;
  hips.add(waist);

  const torso = new THREE.Group();
  torso.position.y = 0.17;
  hips.add(torso);

  const chest = new THREE.Mesh(
    new THREE.CylinderGeometry(0.235, 0.215, 0.48, 22),
    shirtMat
  );
  chest.position.y = 0.24;
  chest.rotation.y = Math.PI;
  chest.scale.set(1.06, 1, 0.82);
  chest.castShadow = true;
  torso.add(chest);

  const yoke = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
    navyMat
  );
  yoke.position.y = 0.36;
  yoke.scale.set(1.06, 0.62, 0.84);
  yoke.castShadow = true;
  torso.add(yoke);

  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.125, 0.028, 10, 20),
    navyMat
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.495, 0.02);
  torso.add(collar);

  const headGroup = new THREE.Group();
  headGroup.position.y = 0.53;
  torso.add(headGroup);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.082, 0.095, 0.14, 14),
    skinMat
  );
  neck.position.y = 0.03;
  headGroup.add(neck);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.355, 32, 26), skinMat);
  skull.position.y = 0.36;
  skull.scale.set(1.06, 0.99, 0.98);
  skull.castShadow = true;
  skull.receiveShadow = false;
  headGroup.add(skull);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), skinMat);
  nose.position.set(0, 0.315, 0.354);
  nose.scale.set(1.15, 0.85, 0.95);
  headGroup.add(nose);

  [-0.36, 0.36].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 12), skinMat);
    ear.position.set(ex, 0.34, -0.02);
    ear.scale.set(0.65, 1.0, 0.8);
    headGroup.add(ear);
  });

  // Clean closed cartoon hairstyle strictly behind the hairline (never clips forehead/eyes or casts dark face shadows)
  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.365, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.48),
    hairMat
  );
  hairCrown.position.set(0, 0.415, -0.078);
  hairCrown.rotation.x = -0.52;
  hairCrown.scale.set(1.07, 1.03, 1.04);
  hairCrown.castShadow = false;
  headGroup.add(hairCrown);

  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 18), hairMat);
  hairBack.position.set(0, 0.38, -0.145);
  hairBack.scale.set(1.04, 1.0, 0.86);
  hairBack.castShadow = false;
  headGroup.add(hairBack);

  [-0.32, 0.32].forEach((sx) => {
    const sideHair = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), hairMat);
    sideHair.position.set(sx, 0.42, -0.06);
    sideHair.scale.set(0.82, 1.25, 1.1);
    headGroup.add(sideHair);
  });

  [
    { x: -0.2, y: 0.59, z: 0.2, sx: 0.125, sy: 0.088, sz: 0.095, rz: 0.38 },
    { x: -0.06, y: 0.625, z: 0.225, sx: 0.14, sy: 0.085, sz: 0.095, rz: 0.16 },
    { x: 0.1, y: 0.605, z: 0.22, sx: 0.13, sy: 0.085, sz: 0.095, rz: -0.24 },
    { x: 0.23, y: 0.565, z: 0.19, sx: 0.105, sy: 0.09, sz: 0.095, rz: -0.45 },
    { x: 0, y: 0.725, z: -0.02, sx: 0.18, sy: 0.085, sz: 0.2, rz: 0.06 },
  ].forEach((b) => {
    const tuft = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 12), hairMat);
    tuft.position.set(b.x, b.y, b.z);
    tuft.scale.set(b.sx, b.sy, b.sz);
    tuft.rotation.z = b.rz;
    headGroup.add(tuft);
  });

  const eyeGroups: THREE.Group[] = [];
  [-0.135, 0.135].forEach((ex) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(ex, 0.36, 0.305);
    headGroup.add(eyeGroup);
    eyeGroups.push(eyeGroup);

    const sclera = new THREE.Mesh(
      new THREE.SphereGeometry(0.082, 18, 14),
      whiteMat
    );
    sclera.scale.set(0.95, 1.12, 0.48);
    eyeGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 12), irisMat);
    iris.position.set(0, 0, 0.032);
    iris.scale.set(0.95, 1.08, 0.42);
    eyeGroup.add(iris);

    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 14, 10),
      pupilMat
    );
    pupil.position.set(0, 0.002, 0.048);
    pupil.scale.set(0.95, 1.04, 0.38);
    eyeGroup.add(pupil);

    const hl1 = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), whiteMat);
    hl1.position.set(0.018, 0.025, 0.062);
    eyeGroup.add(hl1);

    const hl2 = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 8), whiteMat);
    hl2.position.set(-0.016, -0.018, 0.06);
    eyeGroup.add(hl2);

    const cheek = new THREE.Mesh(
      new THREE.SphereGeometry(0.052, 12, 10),
      blushMat
    );
    cheek.position.set(ex * 1.48, 0.275, 0.292);
    cheek.scale.set(1.2, 0.65, 0.35);
    headGroup.add(cheek);
  });

  const makeBrow = (side: -1 | 1) => {
    const brow = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.015, 8, 16, Math.PI * 0.7),
      hairMat
    );
    brow.position.set(side * 0.135, 0.468, 0.328);
    brow.rotation.z = Math.PI * 0.15;
    headGroup.add(brow);
    return brow;
  };
  const leftBrow = makeBrow(-1);
  const rightBrow = makeBrow(1);

  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.078, 0.02, 10, 20, Math.PI),
    mouthMat
  );
  smile.position.set(0, 0.245, 0.338);
  smile.rotation.z = Math.PI;
  headGroup.add(smile);

  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.275, 0.43, 0);
    torso.add(shoulder);

    shoulder.add(
      new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), navyMat)
    );
    const sleeve = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.072, 0.12, 6, 14),
      navyMat
    );
    sleeve.position.y = -0.09;
    sleeve.castShadow = true;
    shoulder.add(sleeve);

    const trim = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.012, 8, 16),
      accentBlueMat
    );
    trim.rotation.x = Math.PI / 2;
    trim.position.y = -0.155;
    shoulder.add(trim);

    const upper = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.056, 0.15, 6, 12),
      skinMat
    );
    upper.position.y = -0.21;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.295;
    shoulder.add(elbow);

    const fore = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.05, 0.16, 6, 12),
      skinMat
    );
    fore.position.y = -0.1;
    fore.castShadow = true;
    elbow.add(fore);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 12), skinMat);
    hand.position.y = -0.215;
    elbow.add(hand);

    // Exact palm attachment point for props such as the throwing ball
    const handSocket = new THREE.Object3D();
    handSocket.position.set(0, -0.215, 0.085);
    elbow.add(handSocket);

    return { shoulder, elbow, handSocket };
  };

  const makeLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.125, -0.02, 0);
    hips.add(hip);

    const shortLeg = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.098, 0.14, 8, 14),
      navyMat
    );
    shortLeg.position.y = -0.1;
    shortLeg.castShadow = true;
    hip.add(shortLeg);

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.19, 0.045),
      accentBlueMat
    );
    stripe.position.set(side * 0.096, -0.1, 0);
    hip.add(stripe);

    const thigh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.072, 0.14, 6, 12),
      skinMat
    );
    thigh.position.y = -0.25;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.34;
    hip.add(knee);

    const shin = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.064, 0.15, 6, 12),
      skinMat
    );
    shin.position.y = -0.1;
    shin.castShadow = true;
    knee.add(shin);

    const sock = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.061, 0.14, 14),
      whiteMat
    );
    sock.position.y = -0.24;
    knee.add(sock);

    const shoe = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.068, 0.13, 8, 14),
      navyMat
    );
    shoe.rotation.x = Math.PI / 2;
    shoe.position.set(0, -0.325, 0.055);
    shoe.scale.set(1.05, 1.0, 0.85);
    shoe.castShadow = true;
    knee.add(shoe);

    const toeCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.064, 14, 10),
      whiteMat
    );
    toeCap.position.set(0, -0.33, 0.13);
    toeCap.scale.set(1.05, 0.72, 0.9);
    knee.add(toeCap);

    const sole = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.036, 0.25),
      whiteMat
    );
    sole.position.set(0, -0.372, 0.058);
    knee.add(sole);

    return { hip, knee };
  };

  return {
    root,
    hips,
    torso,
    headGroup,
    leftBrow,
    rightBrow,
    eyeGroups,
    leftArm: makeArm(-1),
    rightArm: makeArm(1),
    leftLeg: makeLeg(-1),
    rightLeg: makeLeg(1),
  };
}

export const GerakDasarPjokLab: React.FC = () => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [mode, setMode] = useState<StageMode>("modul");
  const [demoId, setDemoId] = useState<DemoId>("berjalan");
  const [playing, setPlaying] = useState(true);
  const [slowMo, setSlowMo] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [lockedPhase, setLockedPhase] = useState<number | null>(null);
  const [showGuides, setShowGuides] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [dockVisible, setDockVisible] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Quiz state
  const [quizIdx, setQuizIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  const stateRef = useRef({ demoId, playing, slowMo, lockedPhase, showGuides });
  const resetCamRef = useRef(0);
  const speechTimerRef = useRef<number | null>(null);
  const speechTokenRef = useRef(0);

  useEffect(() => {
    stateRef.current = { demoId, playing, slowMo, lockedPhase, showGuides };
  }, [demoId, playing, slowMo, lockedPhase, showGuides]);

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
  }, [demoId]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      stopSpeech();
    };
  }, []);

  const activeDemo = DEMOS.find((d) => d.id === demoId) || DEMOS[0];
  const displayedPhaseIdx = lockedPhase !== null ? lockedPhase : phaseIdx;
  const currentPhase =
    activeDemo.phases[displayedPhaseIdx] || activeDemo.phases[0];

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
      const sentence = parts.shift();
      if (!sentence) {
        setSpeaking(false);
        return;
      }
      const utt = new SpeechSynthesisUtterance(sentence);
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
      // Ignore if iframe restricts fullscreen
    }
  };

  // Mount Three.js 3D schoolyard once for Modul / Lab Gerak modes
  useEffect(() => {
    if (mode !== "modul" && mode !== "lab") return;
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
    scene.background = new THREE.Color("#7dc2f7");
    scene.fog = new THREE.Fog("#bfe3ff", 18, 46);

    const width = Math.max(300, container.clientWidth);
    const height = Math.max(300, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(3.55, 1.65, 3.65);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance",
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(width, height);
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
    controls.target.set(0, 1.08, 0);
    controls.minDistance = 2.6;
    controls.maxDistance = 12;
    controls.maxPolarAngle = Math.PI * 0.49;

    // Bright sunny morning light rig with balanced front-left fill so face is never half dark
    scene.add(new THREE.HemisphereLight(0xf0f9ff, 0x86c978, 1.25));
    const sun = new THREE.DirectionalLight(0xfff6e0, 1.72);
    sun.position.set(6, 10, 6);
    sun.castShadow = !isSoftwareGl;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -6;
    sun.shadow.camera.right = 6;
    sun.shadow.camera.top = 6;
    sun.shadow.camera.bottom = -6;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    scene.add(sun);

    const frontFill = new THREE.DirectionalLight(0xfff4e6, 1.15);
    frontFill.position.set(-5, 3.0, 6.5);
    scene.add(frontFill);

    const rim = new THREE.DirectionalLight(0xbae6fd, 0.65);
    rim.position.set(-5, 4, -5);
    scene.add(rim);

    // Cheerful floating sky clouds drifting gently behind the schoolyard
    const cloudMat = new THREE.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.9,
    });
    const clouds: Array<{ group: THREE.Group; baseX: number; speed: number }> = [];
    [
      { x: -7, y: 6.8, z: -12, sc: 1.15, sp: 0.14 },
      { x: 1.5, y: 7.4, z: -13.5, sc: 1.35, sp: 0.1 },
      { x: 8.5, y: 6.4, z: -11.5, sc: 1.0, sp: 0.16 },
      { x: -13, y: 5.8, z: -10.5, sc: 0.95, sp: 0.12 },
    ].forEach((c) => {
      const cg = new THREE.Group();
      cg.position.set(c.x, c.y, c.z);
      cg.scale.setScalar(c.sc);
      const p1 = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 12), cloudMat);
      p1.scale.set(1.35, 0.68, 0.7);
      const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 12), cloudMat);
      p2.position.set(-0.95, -0.1, 0);
      p2.scale.set(1.2, 0.65, 0.65);
      const p3 = new THREE.Mesh(new THREE.SphereGeometry(0.78, 14, 12), cloudMat);
      p3.position.set(0.98, -0.12, 0);
      p3.scale.set(1.18, 0.62, 0.65);
      cg.add(p1, p2, p3);
      scene.add(cg);
      clouds.push({ group: cg, baseX: c.x, speed: c.sp });
    });

    // Extended green synthetic turf field
    const fieldTex = createFieldTexture(maxAniso);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshStandardMaterial({ map: fieldTex, roughness: 0.94 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // School courtyard building with veranda pillars (matching clean reference look!)
    const wallMat = new THREE.MeshStandardMaterial({
      color: "#cfc0a8",
      roughness: 0.92,
    });
    const pillarMat = new THREE.MeshStandardMaterial({
      color: "#e8d3ab",
      roughness: 0.88,
    });
    const corniceMat = new THREE.MeshStandardMaterial({
      color: "#efe2c6",
      roughness: 0.85,
    });
    const frameMat = new THREE.MeshStandardMaterial({
      color: "#8b4a2b",
      roughness: 0.78,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: "#82b7dc",
      roughness: 0.22,
      metalness: 0.25,
    });

    const school = new THREE.Group();
    school.position.set(1.2, 0, -6.5);
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(14, 3.8, 2.2), wallMat);
    backWall.position.y = 1.9;
    school.add(backWall);
    const porchFloor = new THREE.Mesh(
      new THREE.BoxGeometry(14.6, 0.25, 3.4),
      new THREE.MeshStandardMaterial({ color: "#ebe9e4", roughness: 0.9 })
    );
    porchFloor.position.set(0, 0.125, 0.75);
    school.add(porchFloor);
    const roofBand = new THREE.Mesh(
      new THREE.BoxGeometry(15.2, 0.65, 3.8),
      corniceMat
    );
    roofBand.position.set(0, 4.05, 0.75);
    school.add(roofBand);

    [-5.2, -2.6, 0, 2.6, 5.2].forEach((px) => {
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 3.65, 0.42),
        pillarMat
      );
      pillar.position.set(px, 2.05, 2.15);
      school.add(pillar);
    });

    [-3.9, -1.3, 1.3, 3.9].forEach((wx) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.3, 0.1), frameMat);
      frame.position.set(wx, 2.15, 1.12);
      school.add(frame);
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(1.22, 1.08, 0.12),
        glassMat
      );
      glass.position.set(wx, 2.15, 1.13);
      school.add(glass);
    });
    scene.add(school);

    // Low warm perimeter wall extending left
    const fenceWall = new THREE.Mesh(
      new THREE.BoxGeometry(16, 2.3, 0.6),
      new THREE.MeshStandardMaterial({ color: "#d4b78c", roughness: 0.94 })
    );
    fenceWall.position.set(-10.5, 1.15, -5.8);
    scene.add(fenceWall);

    // Soft rounded trees
    const trunkMat = new THREE.MeshStandardMaterial({
      color: "#916240",
      roughness: 0.95,
    });
    const leafA = new THREE.MeshStandardMaterial({
      color: "#6db862",
      roughness: 0.88,
    });
    const leafB = new THREE.MeshStandardMaterial({
      color: "#80c774",
      roughness: 0.86,
    });
    [
      [-5.6, -4.5, 1.05],
      [9.4, -4.8, 0.95],
    ].forEach(([tx, tz, sc]) => {
      const tree = new THREE.Group();
      tree.position.set(tx, 0, tz);
      tree.scale.setScalar(sc);
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.3, 2.0, 12),
        trunkMat
      );
      trunk.position.y = 1.0;
      tree.add(trunk);
      const c1 = new THREE.Mesh(new THREE.SphereGeometry(1.2, 20, 16), leafA);
      c1.position.set(0, 2.75, 0);
      tree.add(c1);
      const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.95, 18, 14), leafB);
      c2.position.set(0.65, 2.35, 0.25);
      tree.add(c2);
      const c3 = new THREE.Mesh(new THREE.SphereGeometry(0.85, 18, 14), leafB);
      c3.position.set(-0.62, 2.4, -0.2);
      tree.add(c3);
      scene.add(tree);
    });

    // Teaching guides inside the 3D scene
    const padATex = createPadTexture("A", "#0284c7", maxAniso);
    const padBTex = createPadTexture("B", "#059669", maxAniso);
    const padGeo = new THREE.CircleGeometry(0.42, 32);
    const makePad = (tex: THREE.CanvasTexture) => {
      const m = new THREE.Mesh(
        padGeo,
        new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.02;
      return m;
    };
    const padA = makePad(padATex);
    const padB = makePad(padBTex);
    scene.add(padA, padB);

    const dispGroup = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.02, 1.5),
      new THREE.MeshBasicMaterial({
        color: "#facc15",
        transparent: true,
        opacity: 0.9,
      })
    );
    shaft.position.y = 0.025;
    dispGroup.add(shaft);
    const head = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, 0.34, 4),
      new THREE.MeshBasicMaterial({ color: "#facc15" })
    );
    head.rotation.x = Math.PI / 2;
    head.position.set(0, 0.03, 0.72);
    dispGroup.add(head);
    scene.add(dispGroup);

    const arcGroup = new THREE.Group();
    const arcBeads: THREE.Mesh[] = [];
    const beadGeo = new THREE.SphereGeometry(0.048, 12, 10);
    const beadLitMat = new THREE.MeshStandardMaterial({
      color: "#facc15",
      emissive: "#f59e0b",
      emissiveIntensity: 0.65,
      roughness: 0.25,
    });
    const beadDimMat = new THREE.MeshStandardMaterial({
      color: "#38bdf8",
      emissive: "#0284c7",
      emissiveIntensity: 0.2,
      roughness: 0.35,
      transparent: true,
      opacity: 0.52,
    });
    const ARC_COUNT = 18;
    for (let i = 0; i < ARC_COUNT; i++) {
      const bead = new THREE.Mesh(beadGeo, beadDimMat);
      arcBeads.push(bead);
      arcGroup.add(bead);
    }
    scene.add(arcGroup);

    const ringGeo = new THREE.RingGeometry(0.14, 0.22, 28);
    const ringMatOne = new THREE.MeshBasicMaterial({
      color: "#0284c7",
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const ringMatTwo = new THREE.MeshBasicMaterial({
      color: "#059669",
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const leftRing = new THREE.Mesh(ringGeo, ringMatTwo);
    leftRing.rotation.x = -Math.PI / 2;
    leftRing.position.y = 0.032;
    const rightRing = new THREE.Mesh(ringGeo, ringMatOne);
    rightRing.rotation.x = -Math.PI / 2;
    rightRing.position.y = 0.032;
    scene.add(leftRing, rightRing);

    const shirtTex = createShirtTexture(maxAniso);
    const hero = buildStudentCharacter(shirtTex);
    scene.add(hero.root);

    const shadowMat = new THREE.MeshBasicMaterial({
      color: "#113314",
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.46, 28), shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.014;
    scene.add(shadow);

    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.145, 22, 18),
      new THREE.MeshStandardMaterial({ color: "#f97316", roughness: 0.42 })
    );
    ball.castShadow = true;
    ball.visible = false;
    scene.add(ball);

    // Simple orange stripe ring on the ball so spinning/flight reads clearly
    const ballSeam = new THREE.Mesh(
      new THREE.TorusGeometry(0.146, 0.012, 8, 24),
      new THREE.MeshStandardMaterial({ color: "#7c2d12", roughness: 0.55 })
    );
    ball.add(ballSeam);

    // Throw target pad at z = 3.2 for Lempar Bola
    const targetPadTex = createPadTexture("TARGET", "#ea580c", maxAniso);
    const targetPad = new THREE.Mesh(
      new THREE.CircleGeometry(0.48, 32),
      new THREE.MeshBasicMaterial({
        map: targetPadTex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    targetPad.rotation.x = -Math.PI / 2;
    targetPad.position.set(0, 0.022, 3.2);
    targetPad.visible = false;
    scene.add(targetPad);

    const updateArc = (
      startZ: number,
      endZ: number,
      peakH: number,
      prog: number,
      show: boolean
    ) => {
      arcGroup.visible = show;
      if (!show) return;
      for (let i = 0; i < ARC_COUNT; i++) {
        const f = i / (ARC_COUNT - 1);
        const z = THREE.MathUtils.lerp(startZ, endZ, f);
        const y = 0.32 + Math.sin(f * Math.PI) * peakH;
        const b = arcBeads[i];
        b.position.set(0, y, z);
        const lit = f <= prog;
        b.material = lit ? beadLitMat : beadDimMat;
        b.scale.setScalar(lit ? 1.25 : 0.85);
      }
    };

    const resetPose = () => {
      hero.root.position.set(0, 0, 0);
      hero.root.rotation.set(0, 0, 0);
      hero.root.scale.set(1, 1, 1);
      hero.hips.position.set(0, 0.74, 0);
      hero.hips.rotation.set(0, 0, 0);
      hero.torso.position.y = 0.17;
      hero.torso.rotation.set(0, 0, 0);
      hero.headGroup.rotation.set(0, 0, 0);
      hero.leftBrow.position.y = 0.468;
      hero.rightBrow.position.y = 0.468;
      // Right-handed rule around +Z: left arm (x < 0) goes outward with NEGATIVE z; right arm (x > 0) with POSITIVE z
      hero.leftArm.shoulder.rotation.set(0, 0, -0.14);
      hero.rightArm.shoulder.rotation.set(0, 0, 0.14);
      hero.leftArm.elbow.rotation.set(-0.12, 0, 0);
      hero.rightArm.elbow.rotation.set(-0.12, 0, 0);
      hero.leftLeg.hip.rotation.set(0, 0, 0);
      hero.rightLeg.hip.rotation.set(0, 0, 0);
      hero.leftLeg.knee.rotation.set(0, 0, 0);
      hero.rightLeg.knee.rotation.set(0, 0, 0);
    };

    const setSquash = (sy: number) => {
      const xz = 1 / Math.sqrt(Math.max(0.7, sy));
      hero.root.scale.set(xz, sy, xz);
    };

    const updateBallArc = (
      sx: number,
      sy: number,
      sz: number,
      ex: number,
      ey: number,
      ez: number,
      peakH: number,
      prog: number,
      show: boolean
    ) => {
      arcGroup.visible = show;
      if (!show) return;
      for (let i = 0; i < ARC_COUNT; i++) {
        const f = i / (ARC_COUNT - 1);
        const x = THREE.MathUtils.lerp(sx, ex, f);
        const z = THREE.MathUtils.lerp(sz, ez, f);
        const y = THREE.MathUtils.lerp(sy, ey, f) + Math.sin(f * Math.PI) * peakH;
        const b = arcBeads[i];
        b.position.set(x, y, z);
        const lit = f <= prog;
        b.material = lit ? beadLitMat : beadDimMat;
        b.scale.setScalar(lit ? 1.15 : 0.72);
      }
    };

    const poseThrowBody = (u: number) => {
      resetPose();
      // Balanced opposite-leg stance: rightArm throws (+X), leftLeg (-X) steps forward
      const RELEASE_U = 0.6;
      if (u < 0.25) {
        const breath = Math.sin((u / 0.25) * Math.PI);
        hero.hips.position.y = 0.72 - 0.01 * breath;
        hero.torso.rotation.set(0.02, 0.08, 0);
        hero.headGroup.rotation.set(-0.04, -0.06, 0);
        hero.leftLeg.hip.rotation.set(-0.18, 0, -0.09);
        hero.leftLeg.knee.rotation.set(0.24, 0, 0);
        hero.rightLeg.hip.rotation.set(0.14, 0, 0.09);
        hero.rightLeg.knee.rotation.set(0.12, 0, 0);
        // Both hands hold ball comfortably in front of chest
        hero.rightArm.shoulder.rotation.set(-0.98, 0, 0.16);
        hero.rightArm.elbow.rotation.set(-1.12, 0, 0);
        hero.leftArm.shoulder.rotation.set(-0.92, 0, -0.18);
        hero.leftArm.elbow.rotation.set(-1.05, 0, 0);
      } else if (u < 0.5) {
        const k = smoothstep((u - 0.25) / 0.25);
        // Turn right shoulder (+X) backward (-Z) => POSITIVE torso.rotation.y
        const ty = THREE.MathUtils.lerp(0.08, 0.58, k);
        hero.hips.position.y = THREE.MathUtils.lerp(0.72, 0.68, k);
        hero.torso.rotation.set(THREE.MathUtils.lerp(0.02, -0.05, k), ty, 0);
        hero.headGroup.rotation.set(-0.04, -ty * 0.85, 0);
        // Front leg plants forward, back leg loads weight
        hero.leftLeg.hip.rotation.set(THREE.MathUtils.lerp(-0.18, -0.4, k), 0, -0.09);
        hero.leftLeg.knee.rotation.set(THREE.MathUtils.lerp(0.24, 0.42, k), 0, 0);
        hero.rightLeg.hip.rotation.set(THREE.MathUtils.lerp(0.14, 0.28, k), 0, 0.09);
        hero.rightLeg.knee.rotation.set(THREE.MathUtils.lerp(0.12, 0.28, k), 0, 0);
        // Throwing arm raises outward & forearm bends UP behind the ear (cocked throw pose)
        hero.rightArm.shoulder.rotation.set(
          THREE.MathUtils.lerp(-0.98, -0.26, k),
          0,
          THREE.MathUtils.lerp(0.16, 1.42, k)
        );
        hero.rightArm.elbow.rotation.set(
          THREE.MathUtils.lerp(-1.12, -0.22, k),
          0,
          THREE.MathUtils.lerp(0, 1.38, k)
        );
        // Opposite guide arm aims straight at target (+Z)
        hero.leftArm.shoulder.rotation.set(
          THREE.MathUtils.lerp(-0.92, -1.45, k),
          0,
          THREE.MathUtils.lerp(-0.18, -0.08, k)
        );
        hero.leftArm.elbow.rotation.set(THREE.MathUtils.lerp(-1.05, -0.22, k), 0, 0);
      } else if (u < RELEASE_U) {
        const a = smoothstep((u - 0.5) / (RELEASE_U - 0.5));
        const ty = THREE.MathUtils.lerp(0.58, -0.18, a);
        hero.hips.position.y = THREE.MathUtils.lerp(0.68, 0.72, a);
        hero.torso.rotation.set(THREE.MathUtils.lerp(-0.05, 0.16, a), ty, 0);
        hero.headGroup.rotation.set(-0.06, -ty * 0.85, 0);
        hero.leftLeg.hip.rotation.set(-0.36, 0, -0.09);
        hero.leftLeg.knee.rotation.set(0.32, 0, 0);
        hero.rightLeg.hip.rotation.set(0.28, 0, 0.09);
        hero.rightLeg.knee.rotation.set(0.18, 0, 0);
        // Explosive overhand whip forward & high above shoulder
        hero.rightArm.shoulder.rotation.set(
          THREE.MathUtils.lerp(-0.26, -2.02, a),
          0,
          THREE.MathUtils.lerp(1.42, 0.24, a)
        );
        hero.rightArm.elbow.rotation.set(
          THREE.MathUtils.lerp(-0.22, -0.24, a),
          0,
          THREE.MathUtils.lerp(1.38, 0, a)
        );
        hero.leftArm.shoulder.rotation.set(
          THREE.MathUtils.lerp(-1.45, 0.22, a),
          0,
          THREE.MathUtils.lerp(-0.08, -0.26, a)
        );
        hero.leftArm.elbow.rotation.set(THREE.MathUtils.lerp(-0.22, -0.82, a), 0, 0);
      } else if (u < 0.75) {
        const b = smoothstep((u - RELEASE_U) / (0.75 - RELEASE_U));
        const ty = THREE.MathUtils.lerp(-0.18, -0.34, b);
        hero.hips.position.y = THREE.MathUtils.lerp(0.72, 0.7, b);
        hero.torso.rotation.set(THREE.MathUtils.lerp(0.16, 0.22, b), ty, 0);
        hero.headGroup.rotation.set(-0.05, -ty * 0.82, 0);
        hero.leftLeg.hip.rotation.set(-0.34, 0, -0.09);
        hero.leftLeg.knee.rotation.set(0.34, 0, 0);
        hero.rightLeg.hip.rotation.set(0.22, 0, 0.09);
        hero.rightLeg.knee.rotation.set(0.22, 0, 0);
        // Clean forward-down follow-through in front of chest (never clips torso)
        hero.rightArm.shoulder.rotation.set(
          THREE.MathUtils.lerp(-2.02, -0.95, b),
          0,
          THREE.MathUtils.lerp(0.28, -0.18, b)
        );
        hero.rightArm.elbow.rotation.set(THREE.MathUtils.lerp(-0.28, -0.52, b), 0, 0);
        hero.leftArm.shoulder.rotation.set(0.28, 0, -0.28);
        hero.leftArm.elbow.rotation.set(-0.88, 0, 0);
      } else {
        const k = (u - 0.75) / 0.25;
        const relax = k > 0.35 ? smoothstep((k - 0.35) / 0.65) : 0;
        const ty = THREE.MathUtils.lerp(-0.34, 0.08, relax);
        hero.hips.position.y = THREE.MathUtils.lerp(0.7, 0.72, relax);
        hero.torso.rotation.set(THREE.MathUtils.lerp(0.22, 0.02, relax), ty, 0);
        hero.headGroup.rotation.set(-0.04, -ty * 0.82, 0);
        hero.leftLeg.hip.rotation.set(THREE.MathUtils.lerp(-0.34, -0.18, relax), 0, -0.09);
        hero.leftLeg.knee.rotation.set(THREE.MathUtils.lerp(0.34, 0.24, relax), 0, 0);
        hero.rightLeg.hip.rotation.set(THREE.MathUtils.lerp(0.22, 0.14, relax), 0, 0.09);
        hero.rightLeg.knee.rotation.set(THREE.MathUtils.lerp(0.22, 0.12, relax), 0, 0);
        hero.rightArm.shoulder.rotation.set(
          THREE.MathUtils.lerp(-0.95, -0.98, relax),
          0,
          THREE.MathUtils.lerp(-0.18, 0.16, relax)
        );
        hero.rightArm.elbow.rotation.set(THREE.MathUtils.lerp(-0.52, -1.12, relax), 0, 0);
        hero.leftArm.shoulder.rotation.set(
          THREE.MathUtils.lerp(0.28, -0.92, relax),
          0,
          THREE.MathUtils.lerp(-0.28, -0.18, relax)
        );
        hero.leftArm.elbow.rotation.set(THREE.MathUtils.lerp(-0.88, -1.05, relax), 0, 0);
      }
    };

    const applyAnim = (
      curId: DemoId,
      t: number,
      forcedPhase: number | null,
      guidesOn: boolean
    ): number => {
      resetPose();
      ball.visible = false;
      targetPad.visible = false;
      leftRing.visible = false;
      rightRing.visible = false;
      const meta = DEMOS.find((d) => d.id === curId) || DEMOS[0];
      const showPads = guidesOn && meta.showArc;
      padA.visible = showPads;
      padB.visible = showPads;
      dispGroup.visible = showPads;
      if (showPads) {
        padA.position.z = meta.startZ;
        padB.position.z = meta.endZ;
      }

      let u = 0;
      if (forcedPhase !== null) {
        const iconic =
          curId === "melompat" || curId === "meloncat"
            ? [0.14, 0.38, 0.62, 0.89]
            : curId === "non_lokomotor"
              ? [0.1, 0.46, 0.62, 0.88]
              : curId === "manipulatif"
                ? [0.12, 0.46, 0.62, 0.82]
                : [0.12, 0.37, 0.62, 0.87];
        u = iconic[forcedPhase] ?? 0.14;
      } else {
        const sp =
          curId === "berlari"
            ? 0.9
            : curId === "berjalan"
              ? 0.55
              : curId === "non_lokomotor"
                ? 0.28
                : curId === "manipulatif"
                  ? 0.32
                  : 0.38;
        u = (t * sp) % 1;
      }

      let phase = 0;
      let arcProg = 0;

      if (curId === "berjalan") {
        updateArc(0, 0, 0, 0, false);
        const cyc = u * Math.PI * 2;
        const s = Math.sin(cyc);
        const c = Math.cos(cyc);
        phase = Math.floor(u * 4);
        hero.hips.position.y = 0.735 + Math.abs(c) * 0.042;
        hero.hips.rotation.set(0, s * 0.09, c * 0.04);
        hero.torso.rotation.set(0.03, -s * 0.14, -c * 0.03);
        hero.headGroup.rotation.set(-0.02 + Math.abs(c) * 0.03, s * 0.05, c * 0.025);
        hero.leftLeg.hip.rotation.x = s * 0.46;
        hero.rightLeg.hip.rotation.x = -s * 0.46;
        hero.leftLeg.knee.rotation.x = Math.max(0.04, -s * 0.42 + 0.14);
        hero.rightLeg.knee.rotation.x = Math.max(0.04, s * 0.42 + 0.14);
        hero.leftArm.shoulder.rotation.set(-s * 0.46, 0, -0.15);
        hero.rightArm.shoulder.rotation.set(s * 0.46, 0, 0.15);
        hero.leftArm.elbow.rotation.x = -0.32 - Math.max(0, s) * 0.25;
        hero.rightArm.elbow.rotation.x = -0.32 - Math.max(0, -s) * 0.25;
      } else if (curId === "berlari") {
        updateArc(0, 0, 0, 0, false);
        const cyc = u * Math.PI * 2;
        const s = Math.sin(cyc);
        const c = Math.cos(cyc);
        phase = Math.floor(u * 4);
        hero.hips.position.y = 0.74 + Math.abs(c) * 0.15;
        hero.hips.rotation.set(0, s * 0.16, c * 0.05);
        hero.torso.rotation.set(0.18 + Math.abs(c) * 0.04, -s * 0.24, -c * 0.04);
        hero.headGroup.rotation.set(-0.12, s * 0.08, 0);
        setSquash(1 + Math.abs(c) * 0.04 - 0.02);
        hero.leftLeg.hip.rotation.x = s * 0.85;
        hero.rightLeg.hip.rotation.x = -s * 0.85;
        hero.leftLeg.knee.rotation.x = Math.max(0.14, -s * 0.98 + 0.3);
        hero.rightLeg.knee.rotation.x = Math.max(0.14, s * 0.98 + 0.3);
        hero.leftArm.shoulder.rotation.set(-s * 0.92, 0, -0.18);
        hero.rightArm.shoulder.rotation.set(s * 0.92, 0, 0.18);
        hero.leftArm.elbow.rotation.x = -1.18;
        hero.rightArm.elbow.rotation.x = -1.18;
      } else if (curId === "melompat") {
        if (u < 0.25) {
          phase = 0;
          const k = u / 0.25;
          hero.root.position.z = meta.startZ;
          hero.hips.position.y = 0.74 - 0.08 * k;
          hero.torso.rotation.x = 0.12 * k;
          hero.leftLeg.hip.rotation.x = -0.35;
          hero.leftLeg.knee.rotation.x = 1.15;
          hero.rightLeg.hip.rotation.x = -0.2 * k;
          hero.rightLeg.knee.rotation.x = 0.38 * k;
          hero.leftArm.shoulder.rotation.x = 0.52 * k;
          hero.rightArm.shoulder.rotation.x = -0.42 * k;
          if (guidesOn) {
            rightRing.visible = true;
            rightRing.material = ringMatOne;
            rightRing.position.set(0.125, 0.032, meta.startZ);
          }
          arcProg = 0;
        } else if (u < 0.48) {
          phase = 1;
          const k = (u - 0.25) / 0.23;
          const s = Math.sin(k * Math.PI * 0.5);
          hero.root.position.z = THREE.MathUtils.lerp(meta.startZ, -0.5, s);
          hero.hips.position.y = 0.68 + 0.18 * s;
          hero.torso.rotation.x = 0.18 - 0.06 * s;
          setSquash(1 + 0.07 * s);
          hero.rightLeg.hip.rotation.x = 0.32 * s;
          hero.rightLeg.knee.rotation.x = 0.08;
          hero.leftLeg.hip.rotation.x = -0.82 * s;
          hero.leftLeg.knee.rotation.x = 0.85;
          hero.leftArm.shoulder.rotation.x = 0.5 - 1.35 * s;
          hero.rightArm.shoulder.rotation.x = -0.4 - 0.85 * s;
          hero.leftArm.elbow.rotation.x = -0.75;
          hero.rightArm.elbow.rotation.x = -0.75;
          hero.leftBrow.position.y = 0.49;
          hero.rightBrow.position.y = 0.49;
          if (guidesOn) {
            rightRing.visible = true;
            rightRing.material = ringMatOne;
            rightRing.position.set(0.125, 0.032, meta.startZ);
          }
          arcProg = 0.22 * s;
        } else if (u < 0.78) {
          phase = 2;
          const k = (u - 0.48) / 0.3;
          const arc = Math.sin(k * Math.PI);
          hero.root.position.z = THREE.MathUtils.lerp(-0.5, meta.endZ, k);
          hero.hips.position.y = 0.86 + 0.64 * arc;
          hero.torso.rotation.x = 0.08 - 0.06 * arc;
          setSquash(1 + 0.04 * (1 - arc));
          hero.leftLeg.hip.rotation.x = -0.62;
          hero.leftLeg.knee.rotation.x = 0.72;
          hero.rightLeg.hip.rotation.x = 0.38 - 0.7 * k;
          hero.rightLeg.knee.rotation.x = 0.42 + 0.3 * arc;
          hero.leftArm.shoulder.rotation.set(-0.75, 0, -0.58 * arc);
          hero.rightArm.shoulder.rotation.set(-0.75, 0, 0.58 * arc);
          hero.leftBrow.position.y = 0.495;
          hero.rightBrow.position.y = 0.495;
          arcProg = 0.22 + k * 0.78;
        } else {
          phase = 3;
          const k = (u - 0.78) / 0.22;
          const dip = Math.sin(k * Math.PI);
          hero.root.position.z = meta.endZ;
          hero.hips.position.y = 0.74 - 0.16 * dip;
          hero.torso.rotation.x = 0.22 * dip;
          setSquash(1 - 0.07 * dip);
          hero.leftLeg.hip.rotation.x = -0.38 * dip;
          hero.rightLeg.hip.rotation.x = -0.38 * dip;
          hero.leftLeg.knee.rotation.x = 0.72 * dip;
          hero.rightLeg.knee.rotation.x = 0.72 * dip;
          hero.leftArm.shoulder.rotation.set(-0.25 * dip, 0, -0.35 * dip);
          hero.rightArm.shoulder.rotation.set(-0.25 * dip, 0, 0.35 * dip);
          if (guidesOn) {
            leftRing.visible = true;
            rightRing.visible = true;
            leftRing.material = ringMatTwo;
            rightRing.material = ringMatTwo;
            leftRing.position.set(-0.125, 0.032, meta.endZ);
            rightRing.position.set(0.125, 0.032, meta.endZ);
          }
          arcProg = 1;
        }
        updateArc(meta.startZ, meta.endZ, 1.05, arcProg, guidesOn);
      } else if (curId === "meloncat") {
        if (u < 0.25) {
          phase = 0;
          const k = u / 0.25;
          hero.root.position.z = meta.startZ;
          hero.hips.position.y = 0.74 - 0.15 * k;
          hero.torso.rotation.x = 0.26 * k;
          hero.leftLeg.hip.rotation.x = -0.45 * k;
          hero.rightLeg.hip.rotation.x = -0.45 * k;
          hero.leftLeg.knee.rotation.x = 0.85 * k;
          hero.rightLeg.knee.rotation.x = 0.85 * k;
          hero.leftArm.shoulder.rotation.x = 0.75 * k;
          hero.rightArm.shoulder.rotation.x = 0.75 * k;
          if (guidesOn) {
            leftRing.visible = true;
            rightRing.visible = true;
            leftRing.material = ringMatTwo;
            rightRing.material = ringMatTwo;
            leftRing.position.set(-0.125, 0.032, meta.startZ);
            rightRing.position.set(0.125, 0.032, meta.startZ);
          }
          arcProg = 0;
        } else if (u < 0.48) {
          phase = 1;
          const k = (u - 0.25) / 0.23;
          const s = Math.sin(k * Math.PI * 0.5);
          hero.root.position.z = THREE.MathUtils.lerp(meta.startZ, -0.45, s);
          hero.hips.position.y = 0.62 + 0.24 * s;
          hero.torso.rotation.x = 0.22 - 0.12 * s;
          setSquash(1 + 0.08 * s);
          hero.leftLeg.hip.rotation.x = 0.18 * s;
          hero.rightLeg.hip.rotation.x = 0.18 * s;
          hero.leftLeg.knee.rotation.x = 0.12;
          hero.rightLeg.knee.rotation.x = 0.12;
          hero.leftArm.shoulder.rotation.x = 0.75 - 2.0 * s;
          hero.rightArm.shoulder.rotation.x = 0.75 - 2.0 * s;
          if (guidesOn) {
            leftRing.visible = true;
            rightRing.visible = true;
            leftRing.material = ringMatTwo;
            rightRing.material = ringMatTwo;
            leftRing.position.set(-0.125, 0.032, meta.startZ);
            rightRing.position.set(0.125, 0.032, meta.startZ);
          }
          arcProg = 0.22 * s;
        } else if (u < 0.78) {
          phase = 2;
          const k = (u - 0.48) / 0.3;
          const arc = Math.sin(k * Math.PI);
          hero.root.position.z = THREE.MathUtils.lerp(-0.45, meta.endZ, k);
          hero.hips.position.y = 0.85 + 0.68 * arc;
          hero.torso.rotation.x = 0.1 - 0.06 * arc;
          setSquash(1 + 0.05 * (1 - arc));
          hero.leftLeg.hip.rotation.x = -0.58 * arc;
          hero.rightLeg.hip.rotation.x = -0.58 * arc;
          hero.leftLeg.knee.rotation.x = 0.92 * arc;
          hero.rightLeg.knee.rotation.x = 0.92 * arc;
          hero.leftArm.shoulder.rotation.set(-0.95, 0, -0.35 * arc);
          hero.rightArm.shoulder.rotation.set(-0.95, 0, 0.35 * arc);
          arcProg = 0.22 + k * 0.78;
        } else {
          phase = 3;
          const k = (u - 0.78) / 0.22;
          const dip = Math.sin(k * Math.PI);
          hero.root.position.z = meta.endZ;
          hero.hips.position.y = 0.74 - 0.16 * dip;
          hero.torso.rotation.x = 0.24 * dip;
          setSquash(1 - 0.08 * dip);
          hero.leftLeg.hip.rotation.x = -0.4 * dip;
          hero.rightLeg.hip.rotation.x = -0.4 * dip;
          hero.leftLeg.knee.rotation.x = 0.78 * dip;
          hero.rightLeg.knee.rotation.x = 0.78 * dip;
          if (guidesOn) {
            leftRing.visible = true;
            rightRing.visible = true;
            leftRing.material = ringMatTwo;
            rightRing.material = ringMatTwo;
            leftRing.position.set(-0.125, 0.032, meta.endZ);
            rightRing.position.set(0.125, 0.032, meta.endZ);
          }
          arcProg = 1;
        }
        updateArc(meta.startZ, meta.endZ, 1.12, arcProg, guidesOn);
      } else if (curId === "non_lokomotor") {
        updateArc(0, 0, 0, 0, false);
        phase = Math.floor(u * 4);
        let lift = 0;
        let bend = 0;
        if (u < 0.25) {
          lift = 0;
          bend = 0.06 + 0.04 * Math.sin((u / 0.25) * Math.PI);
        } else if (u < 0.5) {
          const k = smoothstep((u - 0.25) / 0.25);
          lift = k;
          bend = 0.08 * (1 - k);
        } else if (u < 0.75) {
          const breath = Math.sin(((u - 0.5) / 0.25) * Math.PI);
          lift = 1 + 0.03 * breath;
          bend = 0;
        } else {
          const k = smoothstep((u - 0.75) / 0.25);
          lift = 1 - k;
          bend = 0.18 * Math.sin(k * Math.PI);
        }
        // Swing both arms smoothly FORWARD (-X) and UP overhead in a soft V (negative Z = left outward, positive Z = right outward)
        const armX = -lift * 2.68;
        hero.leftArm.shoulder.rotation.set(armX, 0, -0.14 - 0.2 * lift);
        hero.rightArm.shoulder.rotation.set(armX, 0, 0.14 + 0.2 * lift);
        hero.leftArm.elbow.rotation.set(-0.18 + 0.1 * lift, 0, 0);
        hero.rightArm.elbow.rotation.set(-0.18 + 0.1 * lift, 0, 0);
        hero.torso.rotation.set(0.1 * bend - 0.06 * lift, 0, 0);
        hero.headGroup.rotation.set(-0.12 * lift, 0, 0);
        // Grounded shoulder-width stance with coordinated hip+knee bend
        hero.leftLeg.hip.rotation.set(-bend, 0, -0.1);
        hero.rightLeg.hip.rotation.set(-bend, 0, 0.1);
        hero.leftLeg.knee.rotation.set(bend * 2, 0, 0);
        hero.rightLeg.knee.rotation.set(bend * 2, 0, 0);
        hero.hips.position.y = 0.02 + 0.72 * Math.cos(bend);
      } else if (curId === "manipulatif") {
        const RELEASE_U = 0.6;
        ball.visible = true;
        targetPad.visible = guidesOn;
        phase = Math.floor(u * 4);

        // Compute deterministic release point once from the exact hand socket at u = RELEASE_U
        poseThrowBody(RELEASE_U);
        hero.root.updateMatrixWorld(true);
        hero.rightArm.handSocket.getWorldPosition(_relWorld);

        // Now apply the real pose for current u
        poseThrowBody(u);
        hero.root.updateMatrixWorld(true);

        if (u <= RELEASE_U) {
          hero.rightArm.handSocket.getWorldPosition(_handWorld);
          ball.position.copy(_handWorld);
          ball.rotation.set(0, 0, 0);
          updateBallArc(_relWorld.x, _relWorld.y, _relWorld.z, 0, 0.16, 3.2, 1.05, 0, guidesOn);
        } else {
          const flightEnd = 0.9;
          if (u <= flightEnd) {
            const f = (u - RELEASE_U) / (flightEnd - RELEASE_U);
            ball.position.set(
              THREE.MathUtils.lerp(_relWorld.x, 0, f),
              THREE.MathUtils.lerp(_relWorld.y, 0.16, f) + Math.sin(f * Math.PI) * 1.05,
              THREE.MathUtils.lerp(_relWorld.z, 3.2, f)
            );
            ball.rotation.x = f * Math.PI * 3.5;
            updateBallArc(_relWorld.x, _relWorld.y, _relWorld.z, 0, 0.16, 3.2, 1.05, f, guidesOn);
          } else {
            const b = (u - flightEnd) / (1 - flightEnd);
            ball.position.set(
              0,
              0.16 + Math.abs(Math.sin(b * Math.PI)) * 0.22,
              3.2 + b * 0.35
            );
            ball.rotation.x = Math.PI * 3.5 + b * Math.PI * 1.2;
            updateBallArc(_relWorld.x, _relWorld.y, _relWorld.z, 0, 0.16, 3.2, 1.05, 1, guidesOn);
          }
        }
      }

      // Alive secondary motion: gentle breathing + natural blinking every ~3.2s
      hero.torso.position.y += Math.sin(t * 2.5) * 0.01;
      const blinkCycle = t % 3.2;
      const eyeScaleY =
        blinkCycle > 3.02
          ? 1 - Math.sin(((blinkCycle - 3.02) / 0.18) * Math.PI) * 0.92
          : 1;
      hero.eyeGroups.forEach((eg) => {
        eg.scale.y = eyeScaleY;
      });

      const hAbove = Math.max(0, hero.hips.position.y - 0.74);
      const sScale = Math.max(0.55, 1 - hAbove * 0.52);
      shadow.position.set(hero.root.position.x, 0.014, hero.root.position.z);
      shadow.scale.set(sScale, sScale, 1);
      shadowMat.opacity = Math.max(0.16, 0.36 - hAbove * 0.18);
      return phase;
    };

    _vecA.copy(_up);
    if (!isSoftwareGl) renderer.compile(scene, camera);

    let time = 0;
    let lastTs = performance.now();
    let reportAccum = 0;
    let lastPhase = -1;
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
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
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
        camera.position.set(3.55, 1.65, 3.65);
        controls.target.set(0, 1.08, 0);
        resetCamRef.current = 0;
      }

      const st = stateRef.current;
      if (st.playing && st.lockedPhase === null) {
        time += dt * (st.slowMo ? 0.45 : 1);
      }

      clouds.forEach((c) => {
        c.group.position.x = ((c.baseX + time * c.speed + 18) % 36) - 18;
      });

      const ph = applyAnim(st.demoId, time, st.lockedPhase, st.showGuides);
      reportAccum += dt;
      if (st.lockedPhase === null && ph !== lastPhase && reportAccum >= 0.08) {
        lastPhase = ph;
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
      fieldTex.dispose();
      padATex.dispose();
      padBTex.dispose();
      targetPadTex.dispose();
      shirtTex.dispose();
      envTex.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, [mode]);

  const currentQuiz = PJOK_QUIZ[quizIdx];

  return (
    <div
      ref={stageRef}
      className={`relative w-full overflow-hidden rounded-3xl bg-[#7dc2f7] shadow-xl border-2 border-sky-200 select-none ${
        isFullscreen ? "h-screen rounded-none border-0" : "h-[560px] sm:h-[620px]"
      }`}
    >
      {/* === STAGE BACKGROUND: 3D Scene (Modul / Lab) OR Video OR Quiz === */}
      {mode === "modul" || mode === "lab" ? (
        <div ref={mountRef} className="absolute inset-0 w-full h-full" />
      ) : mode === "video" ? (
        <div className="absolute inset-0 bg-[#0b1f3a] flex flex-col items-center justify-center p-4 pb-36 gap-3">
          <div className="w-full max-w-3xl rounded-2xl overflow-hidden bg-black border-2 border-white/20 shadow-2xl">
            <video
              src="/assets/aistudio/videoplayback_1c564fc9.mp4"
              controls
              playsInline
              className="w-full max-h-[380px] mx-auto block"
            />
          </div>
          <p className="max-w-xl text-center text-[11px] sm:text-xs text-sky-100/90 leading-relaxed">
            Info: file video contoh ini hanya berisi trek gambar (tanpa audio). Tekan{" "}
            <strong className="text-amber-300">Narasi</strong> di bawah untuk memutar
            penjelasan suara Bahasa Indonesia sambil menonton.
          </p>
        </div>
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#e0f2fe] via-[#ffffff] to-[#dcfce7] flex items-center justify-center p-4 pb-36 overflow-y-auto">
          <div className="w-full max-w-xl rounded-3xl bg-white border-2 border-sky-200 shadow-lg p-5 sm:p-6 space-y-4 text-slate-900">
            {quizDone ? (
              <div className="text-center space-y-3 py-4">
                <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                  Kuis Selesai!
                </div>
                <div className="font-lentera font-extrabold text-4xl text-[#0b1f3a]">
                  Skor {score} / {PJOK_QUIZ.length}
                </div>
                <p className="text-sm text-slate-600">
                  {score >= 3
                    ? "Hebat sekali! Kamu sudah paham perbedaan gerak dasar PJOK."
                    : "Bagus! Coba lihat lagi peraga 3D lalu ulangi kuisnya ya."}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuizIdx(0);
                    setPicked(null);
                    setScore(0);
                    setQuizDone(false);
                  }}
                  className="h-10 px-6 rounded-full bg-[#0b5ed7] hover:bg-blue-700 text-white font-bold text-xs transition"
                >
                  Ulangi Kuis
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>
                    Soal {quizIdx + 1} dari {PJOK_QUIZ.length}
                  </span>
                  <span className="text-emerald-700">Skor: {score}</span>
                </div>
                <h3 className="font-lentera font-extrabold text-lg sm:text-xl text-[#0b1f3a] leading-snug">
                  {currentQuiz.q}
                </h3>
                <div className="grid grid-cols-1 gap-2">
                  {currentQuiz.options.map((opt, idx) => {
                    const isPicked = picked === idx;
                    const isRight = idx === currentQuiz.answer;
                    let cls =
                      "bg-slate-50 border-slate-200 hover:border-sky-400 hover:bg-sky-50 text-slate-900";
                    if (picked !== null) {
                      if (isRight)
                        cls =
                          "bg-emerald-100 border-emerald-500 text-emerald-950 font-bold";
                      else if (isPicked)
                        cls = "bg-rose-100 border-rose-500 text-rose-950";
                      else cls = "bg-slate-50 border-slate-200 text-slate-400";
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={picked !== null}
                        onClick={() => {
                          setPicked(idx);
                          if (idx === currentQuiz.answer) setScore((s) => s + 1);
                        }}
                        className={`rounded-2xl border-2 px-4 py-3 text-left text-xs sm:text-sm flex items-center gap-3 transition ${cls}`}
                      >
                        <span className="w-6 h-6 rounded-full bg-white border border-slate-300 text-[11px] font-extrabold grid place-items-center shrink-0">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="flex-1">{opt}</span>
                        {picked !== null && isRight && (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        )}
                        {picked !== null && isPicked && !isRight && (
                          <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
                {picked !== null && (
                  <div className="space-y-2.5 pt-1">
                    <p className="rounded-xl bg-sky-50 border border-sky-200 p-3 text-xs font-medium text-slate-800 leading-relaxed">
                      {currentQuiz.explain}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        if (quizIdx + 1 >= PJOK_QUIZ.length) {
                          setQuizDone(true);
                        } else {
                          setQuizIdx((i) => i + 1);
                          setPicked(null);
                        }
                      }}
                      className="h-9 px-5 rounded-full bg-[#0b1f3a] hover:bg-slate-800 text-white text-xs font-bold transition"
                    >
                      {quizIdx + 1 >= PJOK_QUIZ.length
                        ? "Lihat Skor Akhir"
                        : "Soal Berikutnya"}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* === TOP HEADER OVERLAY (Matching Reference Screenshot — Clean & Unobstructed) === */}
      <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2 pointer-events-none">
        <div className="px-3.5 py-1.5 rounded-full bg-white/95 border border-slate-200 shadow-sm text-[#0b1f3a] text-xs font-extrabold whitespace-nowrap">
          Gerak Lokomotor 3D
        </div>

        {(mode === "modul" || mode === "lab") && (
          <div className="text-center flex flex-col items-center">
            <span className="text-[11px] sm:text-xs font-extrabold text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)]">
              Materi {activeDemo.order} dari {DEMOS.length} · {activeDemo.category}
            </span>
            <h2
              style={{
                color: activeDemo.titleColor,
                textShadow: `0 3px 0 ${activeDemo.titleShadow}, 2px 2px 0 ${activeDemo.titleShadow}, -2px -2px 0 ${activeDemo.titleShadow}, 2px -2px 0 ${activeDemo.titleShadow}, -2px 2px 0 ${activeDemo.titleShadow}, 0 6px 14px rgba(0,0,0,0.28)`,
              }}
              className="font-lentera font-black text-3xl sm:text-5xl tracking-wide leading-none mt-0.5"
            >
              {activeDemo.titleDisplay}
            </h2>
            {showGuides && (
              <div className="mt-2 px-3 py-1 rounded-full bg-[#0b1f3a]/90 text-white text-[11px] sm:text-xs font-bold shadow max-w-md">
                {currentPhase.caption}
              </div>
            )}
          </div>
        )}

        <div className="hidden sm:block px-3 py-1 rounded-full bg-white/85 text-[#0b1f3a] text-[10px] font-bold shadow-sm whitespace-nowrap">
          {mode === "modul" || mode === "lab"
            ? "Geser untuk memutar 360°"
            : "Mode Belajar PJOK"}
        </div>
      </div>

      {/* === FLOATING WHITE TWO-ROW BOTTOM PILL DOCK (No backdrop-blur over WebGL!) === */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(96%,860px)] flex flex-col items-center gap-2 z-20">
        {dockVisible && (mode === "modul" || mode === "lab") && (
          <>
            {/* Expandable Lesson / Phase Detail Drawer */}
            {drawerOpen && (
              <div className="w-full rounded-3xl bg-white/98 border border-slate-200 shadow-xl p-4 text-slate-900 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-0.5 max-w-xl">
                    <div
                      style={{ color: activeDemo.accent }}
                      className="text-[11px] font-extrabold uppercase tracking-wide"
                    >
                      {activeDemo.category} — {activeDemo.label}
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-slate-800 leading-relaxed">
                      {activeDemo.tagline}
                    </p>
                  </div>
                  <div className="flex items-start gap-1.5 text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-2.5 py-1.5 max-w-xs">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{activeDemo.safetyTip}</span>
                  </div>
                </div>

                {/* Clickable step-by-step poses */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {activeDemo.phases.map((ph, idx) => {
                    const active = idx === displayedPhaseIdx;
                    return (
                      <button
                        key={`${activeDemo.id}-${idx}`}
                        type="button"
                        onClick={() => {
                          if (lockedPhase === idx) {
                            setLockedPhase(null);
                            setPlaying(true);
                          } else {
                            setLockedPhase(idx);
                          }
                        }}
                        style={{
                          backgroundColor: active ? activeDemo.accent : undefined,
                          borderColor: active ? activeDemo.accent : undefined,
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

                <ul className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[11px] text-slate-700">
                  {activeDemo.keyPoints.map((kp, i) => (
                    <li
                      key={i}
                      className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 font-medium"
                    >
                      • {kp}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Row 1: Movement Picker Pill Bar + Buka */}
            <div className="w-full rounded-full bg-white/98 border border-slate-200 shadow-lg px-2 py-1.5 flex items-center justify-between gap-2 overflow-x-auto">
              <div className="flex items-center gap-1 shrink-0">
                {DEMOS.map((d) => {
                  const active = d.id === activeDemo.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setDemoId(d.id)}
                      style={{
                        backgroundColor: active ? d.accent : undefined,
                      }}
                      className={`h-8 px-3 rounded-full text-xs font-extrabold whitespace-nowrap transition ${
                        active
                          ? "text-white shadow-sm"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {d.order}. {d.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setDrawerOpen((v) => !v)}
                className="h-8 px-3 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1 shrink-0 transition"
              >
                {drawerOpen ? (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    <span>Tutup</span>
                  </>
                ) : (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    <span>Buka</span>
                  </>
                )}
              </button>
            </div>
          </>
        )}

        {/* Collapse / Show Pill Toggle */}
        <button
          type="button"
          onClick={() => {
            setDockVisible((v) => !v);
            setDrawerOpen(false);
          }}
          className="h-6 px-3.5 rounded-full bg-white/96 border border-slate-200 shadow text-[11px] font-bold text-slate-700 inline-flex items-center gap-1 hover:bg-slate-50 transition"
        >
          {dockVisible ? (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>Sembunyikan</span>
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>Tampilkan Kontrol</span>
            </>
          )}
        </button>

        {/* Row 2: Main Mode & Tool Dock */}
        {dockVisible && (
          <div className="w-full rounded-full bg-white/98 border border-slate-200 shadow-lg px-2 py-1.5 flex flex-wrap items-center justify-between gap-2">
            {/* Mode Switcher */}
            <div className="inline-flex items-center bg-slate-100 rounded-full p-0.5">
              {(
                [
                  { id: "modul", label: "Modul" },
                  { id: "video", label: "Video" },
                  { id: "lab", label: "Lab Gerak" },
                  { id: "kuis", label: "Kuis" },
                ] as Array<{ id: StageMode; label: string }>
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setMode(m.id);
                    if (m.id === "lab") setDrawerOpen(true);
                    else if (m.id !== "modul") setDrawerOpen(false);
                  }}
                  className={`h-8 px-3.5 rounded-full text-xs font-extrabold transition ${
                    mode === m.id
                      ? "bg-white text-[#0b1f3a] shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Utility Controls */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(mode === "modul" || mode === "lab") && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setLockedPhase(null);
                      setPlaying((p) => !p);
                    }}
                    className="h-8 px-3 rounded-full bg-[#0b1f3a] text-white text-[11px] font-bold inline-flex items-center gap-1 hover:bg-slate-800 transition"
                  >
                    {playing && lockedPhase === null ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    <span>{playing && lockedPhase === null ? "Jeda" : "Putar"}</span>
                  </button>
                  {mode === "lab" && (
                    <button
                      type="button"
                      onClick={() => setSlowMo((s) => !s)}
                      className={`h-8 px-2.5 rounded-full text-[11px] font-mono font-bold border transition ${
                        slowMo
                          ? "bg-amber-400 border-amber-500 text-slate-900"
                          : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      {slowMo ? "0.5×" : "1×"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      resetCamRef.current += 1;
                    }}
                    className="h-8 px-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 transition"
                    title="Reset sudut kamera 360°"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">360°</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowGuides((v) => !v)}
                    className={`h-8 px-3 rounded-full border text-[11px] font-bold inline-flex items-center gap-1 transition ${
                      showGuides
                        ? "bg-sky-50 border-sky-300 text-sky-800"
                        : "bg-slate-100 border-slate-200 text-slate-600"
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Panduan</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => speakCalm(activeDemo.narration)}
                className={`h-8 px-3 rounded-full border text-[11px] font-bold inline-flex items-center gap-1 transition ${
                  speaking
                    ? "bg-amber-400 border-amber-500 text-slate-900"
                    : "bg-sky-50 border-sky-300 text-sky-800 hover:bg-sky-100"
                }`}
              >
                {speaking ? (
                  <VolumeX className="w-3.5 h-3.5" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
                <span>{speaking ? "Hentikan" : "Narasi"}</span>
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                className="h-8 px-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 transition"
                title="Mode layar penuh"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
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
