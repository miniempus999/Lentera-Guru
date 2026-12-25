import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Info,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Thermometer,
  Volume2,
} from "lucide-react";

interface PlanetDef {
  id: string;
  name: string;
  nickname: string;
  category: string;
  radius: number;
  orbitRadius: number;
  speed: number;
  rotSpeed: number;
  tilt: number;
  colorA: string;
  colorB: string;
  colorC: string;
  fact: string;
  description: string;
  distLabel: string;
  diameter: string;
  distanceFromSun: string;
  rotation: string;
  revolution: string;
  temperature: string;
  moons: string;
  characteristics: string[];
  funFact: string;
  hasRings?: boolean;
  hasMoon?: boolean;
}

const PLANETS: PlanetDef[] = [
  {
    id: "sun",
    name: "Matahari",
    nickname: "Pusat Tata Surya",
    category: "Bintang",
    radius: 2.3,
    orbitRadius: 0,
    speed: 0,
    rotSpeed: 0.14,
    tilt: 0.12,
    colorA: "#ffae2b",
    colorB: "#ff6b00",
    colorC: "#fff1a8",
    distLabel: "Pusat Tata Surya",
    diameter: "1.392.700 km",
    distanceFromSun: "0 km (Pusat)",
    rotation: "±25 hari (ekuator)",
    revolution: "Mengelilingi pusat galaksi",
    temperature: "±5.500°C (permukaan)",
    moons: "8 planet mengorbitnya",
    fact: "Bintang raksasa yang memancarkan cahaya dan panas bagi seluruh planet di Tata Surya.",
    description:
      "Matahari adalah bintang terdekat dengan Bumi yang menjadi pusat Tata Surya. Gravitasi Matahari yang sangat besar membuat semua planet, asteroid, dan komet tetap bergerak di orbitnya masing-masing.",
    characteristics: [
      "Tersusun sebagian besar dari gas hidrogen dan helium yang sangat panas.",
      "Menjadi sumber utama energi cahaya dan panas untuk fotosintesis dan cuaca di Bumi.",
      "Massanya mencakup sekitar 99,8% dari seluruh massa Tata Surya.",
    ],
    funFact:
      "Cahaya Matahari menempuh jarak sekitar 150 juta km dan membutuhkan waktu sekitar 8 menit 20 detik untuk sampai ke Bumi.",
  },
  {
    id: "mercury",
    name: "Merkurius",
    nickname: "Planet Terkecil",
    category: "Planet Dalam (Batuan)",
    radius: 0.42,
    orbitRadius: 4.1,
    speed: 1.55,
    rotSpeed: 0.3,
    tilt: 0.03,
    colorA: "#9b968e",
    colorB: "#6e6a64",
    colorC: "#b8b2a9",
    distLabel: "Planet ke-1",
    diameter: "4.879 km",
    distanceFromSun: "58 juta km",
    rotation: "59 hari Bumi",
    revolution: "88 hari Bumi",
    temperature: "-180°C s.d. 430°C",
    moons: "0 (tidak punya satelit)",
    fact: "Planet terkecil dan terdekat dengan Matahari. Permukaannya dipenuhi kawah seperti Bulan.",
    description:
      "Merkurius adalah planet pertama yang paling dekat dengan Matahari. Karena hampir tidak memiliki atmosfer, suhu siang harinya sangat panas sedangkan malam harinya berubah membeku.",
    characteristics: [
      "Planet batuan terkecil dan bergerak paling cepat mengelilingi Matahari.",
      "Permukaannya berwarna abu-abu dan penuh kawah akibat tumbukan meteoroid.",
      "Tidak memiliki satelit alami maupun cincin.",
    ],
    funFact:
      "Satu tahun di Merkurius hanya berlangsung 88 hari Bumi karena jarak orbitnya yang sangat dekat dengan Matahari.",
  },
  {
    id: "venus",
    name: "Venus",
    nickname: "Bintang Fajar & Senja",
    category: "Planet Dalam (Batuan)",
    radius: 0.68,
    orbitRadius: 5.7,
    speed: 1.18,
    rotSpeed: -0.2,
    tilt: 0.05,
    colorA: "#e6b97a",
    colorB: "#c78642",
    colorC: "#f7dfb3",
    distLabel: "Planet ke-2",
    diameter: "12.104 km",
    distanceFromSun: "108 juta km",
    rotation: "243 hari Bumi (mundur)",
    revolution: "225 hari Bumi",
    temperature: "±465°C",
    moons: "0 (tidak punya satelit)",
    fact: "Planet paling panas karena atmosfernya sangat tebal. Sering dijuluki Bintang Fajar/Senja.",
    description:
      "Venus merupakan planet kedua dari Matahari yang ukurannya hampir sama dengan Bumi. Meski bukan yang terdekat dengan Matahari, Venus justru paling panas karena awan karbon dioksida tebal memerangkap panas (efek rumah kaca).",
    characteristics: [
      "Berputar searah jarum jam (berkebalikan dari Bumi dan sebagian besar planet lain).",
      "Tampak sangat terang di langit pagi sebelum terbit atau sore setelah Matahari terbenam.",
      "Permukaannya tertutup awan asam sulfat tebal dan tidak memiliki satelit alami.",
    ],
    funFact:
      "Di Venus, Matahari terbit dari arah barat dan terbenam di arah timur karena arah rotasinya terbalik.",
  },
  {
    id: "earth",
    name: "Bumi",
    nickname: "Planet Biru",
    category: "Planet Dalam (Batuan)",
    radius: 0.74,
    orbitRadius: 7.7,
    speed: 0.94,
    rotSpeed: 0.95,
    tilt: 0.41,
    colorA: "#2a7ad4",
    colorB: "#3aa655",
    colorC: "#e8f2ff",
    distLabel: "Planet ke-3",
    diameter: "12.742 km",
    distanceFromSun: "150 juta km",
    rotation: "24 jam (1 hari)",
    revolution: "365,25 hari (1 tahun)",
    temperature: "Rata-rata 15°C",
    moons: "1 (Bulan)",
    fact: "Satu-satunya planet yang diketahui memiliki kehidupan dan air cair melimpah. Punya 1 satelit alami: Bulan.",
    description:
      "Bumi adalah planet ketiga dari Matahari dan rumah bagi seluruh makhluk hidup. Jaraknya yang pas dengan Matahari membuat air tetap berbentuk cair, serta atmosfernya kaya oksigen dan nitrogen yang melindungi kita dari radiasi berbahaya.",
    characteristics: [
      "Sekitar 71% permukaannya tertutup lautan air, sehingga tampak biru dari luar angkasa.",
      "Rotasi Bumi menyebabkan pergantian siang dan malam, sedangkan revolusi menyebabkan pergantian musim.",
      "Memiliki 1 satelit alami yaitu Bulan yang memengaruhi pasang surut air laut.",
    ],
    funFact:
      "Bumi berputar dengan kemiringan sumbu 23,5 derajat. Kemiringan inilah yang membuat lama siang dan malam di berbagai belahan Bumi bisa berubah sepanjang tahun.",
    hasMoon: true,
  },
  {
    id: "mars",
    name: "Mars",
    nickname: "Planet Merah",
    category: "Planet Dalam (Batuan)",
    radius: 0.56,
    orbitRadius: 9.8,
    speed: 0.74,
    rotSpeed: 0.85,
    tilt: 0.44,
    colorA: "#c95b38",
    colorB: "#8f3a20",
    colorC: "#e68963",
    distLabel: "Planet ke-4",
    diameter: "6.779 km",
    distanceFromSun: "228 juta km",
    rotation: "24,6 jam",
    revolution: "687 hari Bumi",
    temperature: "Rata-rata -63°C",
    moons: "2 (Phobos & Deimos)",
    fact: "Dijuluki Planet Merah karena tanahnya kaya besi oksida (karat) dan punya gunung tertinggi.",
    description:
      "Mars adalah planet keempat dan batas terakhir planet dalam. Permukaannya berupa padang pasir berbatu yang berdebu merah karena mengandung banyak karat (besi oksida), serta memiliki lapisan es di kutubnya.",
    characteristics: [
      "Lama satu harinya hampir sama dengan Bumi, yaitu sekitar 24 jam 37 menit.",
      "Memiliki dua satelit kecil bernama Phobos dan Deimos.",
      "Atmosfernya tipis sehingga suhu permukaannya jauh lebih dingin daripada Bumi.",
    ],
    funFact:
      "Mars memiliki gunung berapi tertinggi di Tata Surya bernama Olympus Mons yang tingginya hampir tiga kali Gunung Everest.",
  },
  {
    id: "jupiter",
    name: "Jupiter",
    nickname: "Raja Planet",
    category: "Planet Luar (Raksasa Gas)",
    radius: 1.55,
    orbitRadius: 13.8,
    speed: 0.44,
    rotSpeed: 1.45,
    tilt: 0.05,
    colorA: "#d8a878",
    colorB: "#9e6642",
    colorC: "#f0d4b4",
    distLabel: "Planet ke-5",
    diameter: "139.820 km",
    distanceFromSun: "778 juta km",
    rotation: "±10 jam (tercepat)",
    revolution: "11,9 tahun Bumi",
    temperature: "±-110°C (puncak awan)",
    moons: "95 satelit (Io, Europa, dll.)",
    fact: "Planet terbesar di Tata Surya! Tersusun dari gas dengan badai raksasa bernama Bintik Merah Besar.",
    description:
      "Jupiter adalah planet kelima sekaligus yang paling besar di Tata Surya. Ukurannya begitu besar sampai lebih dari seribu Bumi dapat masuk ke dalamnya. Jupiter tersusun dari gas tanpa permukaan tanah padat seperti Bumi.",
    characteristics: [
      "Rotasinya paling cepat di antara semua planet (sekitar 10 jam per putaran).",
      "Memiliki corak garis awan warna-warni dan badai raksasa bernama Bintik Merah Besar.",
      "Memiliki puluhan satelit alami, termasuk empat bulan terbesar: Io, Europa, Ganymede, dan Callisto.",
    ],
    funFact:
      "Bintik Merah Besar di Jupiter adalah badai raksasa yang sudah berlangsung ratusan tahun dan ukurannya lebih lebar daripada seluruh planet Bumi.",
  },
  {
    id: "saturn",
    name: "Saturnus",
    nickname: "Planet Bercincin",
    category: "Planet Luar (Raksasa Gas)",
    radius: 1.28,
    orbitRadius: 18.0,
    speed: 0.33,
    rotSpeed: 1.25,
    tilt: 0.46,
    colorA: "#e0c588",
    colorB: "#b39457",
    colorC: "#f5e6bd",
    distLabel: "Planet ke-6",
    diameter: "116.460 km",
    distanceFromSun: "1,43 miliar km",
    rotation: "±10,7 jam",
    revolution: "29,5 tahun Bumi",
    temperature: "±-140°C",
    moons: "146 satelit (terbesar: Titan)",
    fact: "Terkenal dengan sistem cincin es dan batuan yang sangat indah dan luas mengelilingi tubuhnya.",
    description:
      "Saturnus adalah planet terbesar kedua di Tata Surya yang paling mudah dikenali karena cincin lebarnya. Cincin tersebut bukan benda padat utuh, melainkan miliaran kepingan es, debu, dan batuan yang terus mengorbit Saturnus.",
    characteristics: [
      "Tersusun terutama dari gas hidrogen dan helium dengan massa jenis paling ringan.",
      "Memiliki sistem cincin paling lebar dan terang di Tata Surya.",
      "Satelit terbesarnya bernama Titan yang memiliki atmosfer tebal.",
    ],
    funFact:
      "Massa jenis rata-rata Saturnus lebih kecil daripada air, sehingga secara teori jika ada lautan raksasa seluas planet, Saturnus bisa mengapung.",
    hasRings: true,
  },
  {
    id: "uranus",
    name: "Uranus",
    nickname: "Planet Miring",
    category: "Planet Luar (Raksasa Es)",
    radius: 0.92,
    orbitRadius: 21.8,
    speed: 0.24,
    rotSpeed: -0.9,
    tilt: 1.4,
    colorA: "#73d2de",
    colorB: "#429ead",
    colorC: "#b8f0f5",
    distLabel: "Planet ke-7",
    diameter: "50.724 km",
    distanceFromSun: "2,87 miliar km",
    rotation: "17,2 jam (miring)",
    revolution: "84 tahun Bumi",
    temperature: "±-195°C",
    moons: "28 satelit (Titania, Oberon, dll.)",
    fact: "Planet raksasa es berwarna biru kehijauan yang berputar miring hampir rebah di orbitnya.",
    description:
      "Uranus adalah planet ketujuh yang berwarna biru kehijauan cantik akibat gas metana di atmosfernya. Planet ini sangat unik karena sumbu rotasinya miring hampir 98 derajat sehingga tampak seperti berguling di sepanjang orbitnya.",
    characteristics: [
      "Termasuk raksasa es dengan atmosfer sangat dingin.",
      "Berputar miring hampir rebah (sekitar 98°) sehingga tiap kutub mengalami siang dan malam sangat panjang.",
      "Sebenarnya juga memiliki cincin tipis yang gelap dan sulit terlihat.",
    ],
    funFact:
      "Satu kali putaran Uranus mengelilingi Matahari memakan waktu 84 tahun Bumi—kira-kira sepanjang usia manusia.",
  },
  {
    id: "neptune",
    name: "Neptunus",
    nickname: "Planet Angin Biru",
    category: "Planet Luar (Raksasa Es)",
    radius: 0.88,
    orbitRadius: 25.0,
    speed: 0.19,
    rotSpeed: 0.95,
    tilt: 0.49,
    colorA: "#3766d6",
    colorB: "#1e3d94",
    colorC: "#70a1ff",
    distLabel: "Planet ke-8",
    diameter: "49.244 km",
    distanceFromSun: "4,5 miliar km",
    rotation: "16 jam",
    revolution: "165 tahun Bumi",
    temperature: "±-200°C",
    moons: "16 satelit (terbesar: Triton)",
    fact: "Planet terjauh dari Matahari yang berwarna biru tua dengan angin tercepat di Tata Surya.",
    description:
      "Neptunus adalah planet kedelapan sekaligus yang paling jauh dari Matahari. Letaknya yang sangat jauh membuat planet ini sangat gelap dan dingin, namun justru memiliki badai dan angin super kencang.",
    characteristics: [
      "Berwarna biru tua akibat gas metana dan awan es di atmosfernya.",
      "Kecepatan anginnya paling kencang di Tata Surya, bisa melebihi 2.000 km/jam.",
      "Merupakan planet pertama yang ditemukan berkat perhitungan matematika sebelum dilihat lewat teleskop.",
    ],
    funFact:
      "Satu tahun di Neptunus berlangsung sekitar 165 tahun Bumi. Sejak ditemukan tahun 1846, Neptunus baru menyelesaikan satu putaran penuh pada tahun 2011.",
  },
];

// Reusable math helpers outside render loop (zero GC)
const _tmpTarget = new THREE.Vector3();
const _tmpCamOffset = new THREE.Vector3();
const _tmpPos = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _euler = new THREE.Euler();
const _color = new THREE.Color();

function createPlanetTexture(def: PlanetDef, anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, def.colorB);
  grad.addColorStop(0.5, def.colorA);
  grad.addColorStop(1, def.colorB);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  if (def.id === "sun") {
    for (let i = 0; i < 160; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 256;
      const r = 6 + Math.random() * 26;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, i % 3 === 0 ? def.colorC : "rgba(255,220,100,0.65)");
      rg.addColorStop(1, "rgba(255,107,0,0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (def.id === "earth") {
    // Stylized continents
    ctx.fillStyle = def.colorB;
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      ctx.ellipse(
        Math.random() * 512,
        40 + Math.random() * 176,
        18 + Math.random() * 44,
        12 + Math.random() * 26,
        Math.random() * Math.PI,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    // Polar ice caps
    ctx.fillStyle = def.colorC;
    ctx.fillRect(0, 0, 512, 20);
    ctx.fillRect(0, 236, 512, 20);
    // Soft cloud wisps
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    for (let i = 0; i < 24; i++) {
      ctx.beginPath();
      ctx.ellipse(
        Math.random() * 512,
        24 + Math.random() * 208,
        22 + Math.random() * 40,
        5 + Math.random() * 8,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  } else if (def.id === "jupiter" || def.id === "saturn") {
    // Gas bands
    for (let y = 0; y < 256; y += 8) {
      const alpha = 0.14 + Math.random() * 0.25;
      ctx.fillStyle = y % 16 === 0 ? def.colorC : def.colorB;
      ctx.globalAlpha = alpha;
      ctx.fillRect(0, y, 512, 4 + Math.random() * 10);
    }
    ctx.globalAlpha = 1;
    if (def.id === "jupiter") {
      // Great Red Spot
      ctx.fillStyle = "#b8472e";
      ctx.beginPath();
      ctx.ellipse(310, 152, 28, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#f2cfb0";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  } else {
    // Craters / swirling bands
    for (let i = 0; i < 48; i++) {
      ctx.fillStyle = i % 2 === 0 ? def.colorC : def.colorB;
      ctx.globalAlpha = 0.24;
      ctx.beginPath();
      ctx.arc(Math.random() * 512, Math.random() * 256, 5 + Math.random() * 22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function createRingTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  for (let x = 0; x < 512; x++) {
    const t = x / 512;
    const band = Math.sin(t * 48) * 0.5 + 0.5;
    const gap = (t > 0.58 && t < 0.65) || t < 0.08 || t > 0.94 ? 0.08 : 1;
    const alpha = Math.max(0, (0.35 + band * 0.55) * gap);
    const shade = 210 + Math.floor(band * 35);
    ctx.fillStyle = `rgba(${shade}, ${shade - 18}, ${shade - 52}, ${alpha.toFixed(3)})`;
    ctx.fillRect(x, 0, 1, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

interface TataSurya3DLabProps {
  compact?: boolean;
}

export const TataSurya3DLab: React.FC<TataSurya3DLabProps> = ({ compact = false }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const detailRef = useRef<HTMLDivElement | null>(null);
  const [selectedId, setSelectedId] = useState<string>("earth");
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [dockOpen, setDockOpen] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechSupported] = useState(
    () => typeof window !== "undefined" && "speechSynthesis" in window
  );

  const selectedRef = useRef(selectedId);
  const playingRef = useRef(playing);
  const speedRef = useRef(speed);
  const resetReqRef = useRef(0);
  const focusTransitionRef = useRef(false);

  const stopSpeech = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  useEffect(() => {
    selectedRef.current = selectedId;
    focusTransitionRef.current = true;
    stopSpeech();
  }, [selectedId]);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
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
    scene.background = new THREE.Color("#050a18");
    scene.fog = new THREE.FogExp2("#050a18", 0.0085);

    const width = Math.max(300, container.clientWidth);
    const height = Math.max(280, container.clientHeight);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.2, 240);
    camera.position.set(0, 18, 34);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance",
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(width, height);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Studio environment reflection (mandatory for balanced PBR metallic/gloss highlights)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4;
    controls.maxDistance = 85;
    controls.addEventListener("start", () => {
      focusTransitionRef.current = false;
    });

    // Warm/cool balanced lighting rig + solar point light
    const hemi = new THREE.HemisphereLight(0x88b4ff, 0x20253a, 0.55);
    scene.add(hemi);
    const sunPoint = new THREE.PointLight(0xfff0cc, 3.4, 130, 0.5);
    sunPoint.position.set(0, 0, 0);
    scene.add(sunPoint);
    const rimLight = new THREE.DirectionalLight(0x70a5ff, 0.65);
    rimLight.position.set(-20, 16, -24);
    scene.add(rimLight);

    // Instanced starfield
    const starCount = 900;
    const starGeo = new THREE.OctahedronGeometry(0.14, 0);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const stars = new THREE.InstancedMesh(starGeo, starMat, starCount);
    for (let i = 0; i < starCount; i++) {
      const dist = 55 + Math.random() * 85;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      _tmpPos.set(
        dist * Math.sin(phi) * Math.cos(theta),
        dist * Math.cos(phi),
        dist * Math.sin(phi) * Math.sin(theta)
      );
      const s = 0.4 + Math.random() * 1.1;
      _scale.set(s, s, s);
      _mat4.compose(_tmpPos, _quat.identity(), _scale);
      stars.setMatrixAt(i, _mat4);
      _color.setHSL(0.55 + Math.random() * 0.15, 0.35, 0.72 + Math.random() * 0.25);
      stars.setColorAt(i, _color);
    }
    stars.computeBoundingSphere();
    scene.add(stars);

    // Instanced asteroid belt between Mars and Jupiter
    const asteroidCount = 160;
    const astGeo = new THREE.DodecahedronGeometry(0.12, 0);
    const astMat = new THREE.MeshStandardMaterial({
      color: 0x9b9286,
      roughness: 0.9,
      metalness: 0.1,
    });
    const asteroidBelt = new THREE.InstancedMesh(astGeo, astMat, asteroidCount);
    for (let i = 0; i < asteroidCount; i++) {
      const angle = (i / asteroidCount) * Math.PI * 2 + Math.random() * 0.15;
      const r = 11.2 + Math.random() * 1.25;
      const y = (Math.random() - 0.5) * 0.45;
      _tmpPos.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
      _euler.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      _quat.setFromEuler(_euler);
      const s = 0.65 + Math.random() * 1.2;
      _scale.set(s, s * (0.7 + Math.random() * 0.4), s);
      _mat4.compose(_tmpPos, _quat, _scale);
      asteroidBelt.setMatrixAt(i, _mat4);
    }
    asteroidBelt.computeBoundingSphere();
    scene.add(asteroidBelt);

    // Planets & orbits (each planet is a composite THREE.Group)
    const disposables: Array<{ dispose: () => void }> = [starGeo, starMat, astGeo, astMat, envTex];
    const planetEntries: Array<{
      def: PlanetDef;
      pivot: THREE.Group;
      bodyGroup: THREE.Group;
      spinMesh: THREE.Mesh;
      moonPivot?: THREE.Group;
      angle: number;
    }> = [];
    const clickableMeshes: THREE.Object3D[] = [];

    PLANETS.forEach((def, idx) => {
      const pivot = new THREE.Group();
      const bodyGroup = new THREE.Group();
      bodyGroup.position.set(def.orbitRadius, 0, 0);
      bodyGroup.rotation.z = def.tilt;

      const tex = createPlanetTexture(def, maxAniso);
      disposables.push(tex);

      const sphereGeo = new THREE.SphereGeometry(def.radius, 32, 24);
      disposables.push(sphereGeo);

      const mat =
        def.id === "sun"
          ? new THREE.MeshBasicMaterial({ map: tex })
          : new THREE.MeshStandardMaterial({
              map: tex,
              roughness: def.id === "jupiter" || def.id === "saturn" ? 0.65 : 0.82,
              metalness: 0.05,
            });
      disposables.push(mat);

      const spinMesh = new THREE.Mesh(sphereGeo, mat);
      spinMesh.userData = { planetId: def.id };
      spinMesh.layers.enable(1);
      bodyGroup.add(spinMesh);
      clickableMeshes.push(spinMesh);

      // Larger invisible hit sphere on layer 1 so small planets are easy to click/tap
      const hitRadius = Math.max(def.radius * 1.45, 1.05);
      const hitGeo = new THREE.SphereGeometry(hitRadius, 12, 10);
      const hitMat = new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.userData = { planetId: def.id };
      hitMesh.layers.set(1);
      bodyGroup.add(hitMesh);
      clickableMeshes.push(hitMesh);
      disposables.push(hitGeo, hitMat);

      if (def.id === "sun") {
        // Soft multi-layer corona glow around Sun
        const coronaGeo = new THREE.SphereGeometry(def.radius * 1.24, 24, 20);
        const coronaMat = new THREE.MeshBasicMaterial({
          color: 0xffaa33,
          transparent: true,
          opacity: 0.24,
          depthWrite: false,
          side: THREE.BackSide,
        });
        const corona = new THREE.Mesh(coronaGeo, coronaMat);
        bodyGroup.add(corona);
        disposables.push(coronaGeo, coronaMat);
      }

      let moonPivot: THREE.Group | undefined;
      if (def.hasMoon) {
        moonPivot = new THREE.Group();
        const moonGeo = new THREE.SphereGeometry(0.2, 16, 14);
        const moonMat = new THREE.MeshStandardMaterial({
          color: 0xd4d2cd,
          roughness: 0.92,
          metalness: 0.04,
        });
        const moonMesh = new THREE.Mesh(moonGeo, moonMat);
        moonMesh.position.set(1.38, 0.12, 0);
        moonPivot.add(moonMesh);
        bodyGroup.add(moonPivot);
        disposables.push(moonGeo, moonMat);
      }

      if (def.hasRings) {
        const ringGeo = new THREE.RingGeometry(def.radius * 1.32, def.radius * 2.28, 64);
        const pos = ringGeo.attributes.position;
        const uv = ringGeo.attributes.uv;
        for (let i = 0; i < pos.count; i++) {
          const rx = pos.getX(i);
          const ry = pos.getY(i);
          const dist = Math.sqrt(rx * rx + ry * ry);
          uv.setXY(i, (dist - def.radius * 1.32) / (def.radius * 0.96), 0.5);
        }
        const ringTex = createRingTexture(maxAniso);
        const ringMat = new THREE.MeshStandardMaterial({
          map: ringTex,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
          roughness: 0.72,
          depthWrite: false,
        });
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.rotation.x = Math.PI / 2;
        bodyGroup.add(ringMesh);
        disposables.push(ringGeo, ringMat, ringTex);
      }

      // Orbit track ring
      if (def.orbitRadius > 0) {
        const orbitGeo = new THREE.RingGeometry(
          def.orbitRadius - 0.04,
          def.orbitRadius + 0.04,
          96
        );
        const orbitMat = new THREE.MeshBasicMaterial({
          color: 0x5f88c2,
          transparent: true,
          opacity: 0.28,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const orbitRing = new THREE.Mesh(orbitGeo, orbitMat);
        orbitRing.rotation.x = Math.PI / 2;
        scene.add(orbitRing);
        disposables.push(orbitGeo, orbitMat);
      }

      const startAngle = idx * 0.85;
      pivot.rotation.y = startAngle;
      pivot.add(bodyGroup);
      scene.add(pivot);
      planetEntries.push({ def, pivot, bodyGroup, spinMesh, moonPivot, angle: startAngle });
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Soft selection ring around active planet so students immediately see the focused body
    const selectRingGeo = new THREE.RingGeometry(1.18, 1.32, 48);
    const selectRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const selectRing = new THREE.Mesh(selectRingGeo, selectRingMat);
    selectRing.rotation.x = Math.PI / 2;
    scene.add(selectRing);
    disposables.push(selectRingGeo, selectRingMat);

    // Raycasting on click + hover cursor (layer 1 only)
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      renderer.domElement.style.cursor = hits.length > 0 ? "pointer" : "grab";
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const pid = String(hits[0].object.userData.planetId || "");
        if (pid) {
          setSelectedId(pid);
        }
      }
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(300, container.clientWidth);
      const h = Math.max(280, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObs = new ResizeObserver(onResize);
    resizeObs.observe(container);

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let lastResetSeen = resetReqRef.current;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (playingRef.current) {
        const s = speedRef.current;
        asteroidBelt.rotation.y += dt * 0.045 * s;
        for (const p of planetEntries) {
          p.angle += dt * p.def.speed * 0.25 * s;
          p.pivot.rotation.y = p.angle;
          p.spinMesh.rotation.y += dt * p.def.rotSpeed * 0.6 * s;
          if (p.moonPivot) p.moonPivot.rotation.y += dt * 1.1 * s;
        }
      }

      if (lastResetSeen !== resetReqRef.current) {
        lastResetSeen = resetReqRef.current;
        focusTransitionRef.current = false;
        _tmpTarget.set(0, 0, 0);
        _tmpCamOffset.set(0, 18, 34);
        controls.target.copy(_tmpTarget);
        camera.position.copy(_tmpCamOffset);
      } else if (focusTransitionRef.current) {
        const targetPlanet = planetEntries.find((p) => p.def.id === selectedRef.current);
        if (targetPlanet) {
          targetPlanet.bodyGroup.getWorldPosition(_tmpTarget);
          const dist = Math.max(5.5, targetPlanet.def.radius * 4.5);
          _tmpCamOffset.set(_tmpTarget.x + dist * 0.72, _tmpTarget.y + dist * 0.48, _tmpTarget.z + dist * 0.9);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _tmpTarget.x, 4.5, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _tmpTarget.y, 4.5, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _tmpTarget.z, 4.5, dt);
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _tmpCamOffset.x, 3.2, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _tmpCamOffset.y, 3.2, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _tmpCamOffset.z, 3.2, dt);
          if (camera.position.distanceTo(_tmpCamOffset) < 0.25) {
            focusTransitionRef.current = false;
          }
        }
      }

      // Keep highlight ring around currently selected planet
      const activeEntry = planetEntries.find((p) => p.def.id === selectedRef.current);
      if (activeEntry) {
        activeEntry.bodyGroup.getWorldPosition(_tmpPos);
        selectRing.position.copy(_tmpPos);
        const s = activeEntry.def.hasRings
          ? activeEntry.def.radius * 2.05
          : activeEntry.def.radius * 1.15;
        selectRing.scale.set(s, s, 1);
        selectRing.visible = true;
      } else {
        selectRing.visible = false;
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObs.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, []);

  const currentPlanet = PLANETS.find((p) => p.id === selectedId) || PLANETS[3];

  const speakPlanetInfo = () => {
    if (!speechSupported) return;
    if (isSpeaking) {
      stopSpeech();
      return;
    }
    const text = [
      `${currentPlanet.name}, ${currentPlanet.nickname}.`,
      currentPlanet.description,
      `Ciri-ciri utama: ${currentPlanet.characteristics.join(" ")}`,
      `Fakta unik: ${currentPlanet.funFact}`,
    ].join(" ");
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "id-ID";
    utter.rate = 0.88;
    const voices = window.speechSynthesis.getVoices();
    const idVoice =
      voices.find((v) => v.lang.toLowerCase() === "id-id") ||
      voices.find((v) => v.lang.toLowerCase().startsWith("id"));
    if (idVoice) utter.voice = idVoice;
    utter.onstart = () => setIsSpeaking(true);
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
  };

  const scrollToDetail = () => {
    detailRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  return (
    <div className="space-y-4">
      <div
        className={`relative w-full overflow-hidden rounded-3xl border border-slate-700/60 bg-[#050a18] ${
          compact ? "h-[360px] sm:h-[420px]" : "h-[430px] sm:h-[520px]"
        }`}
      >
        {/* Dedicated WebGL Mount Container */}
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {/* Compact Top-Left Info Badge (clicks down to full IPAS explanation) */}
        <div className="absolute top-3.5 left-3.5 max-w-[290px] rounded-2xl bg-[rgba(7,15,32,0.9)] border border-sky-400/40 px-4 py-2.5 text-white space-y-1.5">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-sky-300">
              {currentPlanet.distLabel} · {currentPlanet.category}
            </div>
            <div className="font-lentera font-extrabold text-base leading-snug">
              {currentPlanet.name}
            </div>
          </div>
          <p className="text-[11px] text-slate-200 leading-relaxed">{currentPlanet.fact}</p>
          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={scrollToDetail}
              className="h-6 px-2.5 rounded-lg bg-sky-400/20 hover:bg-sky-400/35 border border-sky-300/40 text-[10.5px] font-bold text-sky-100 inline-flex items-center gap-1 transition"
            >
              <Info className="w-3 h-3" />
              <span>Lihat Penjelasan</span>
            </button>
            <span className="text-[10px] text-slate-400">Klik planet 3D</span>
          </div>
        </div>

        {/* Collapsible Unified Bottom Control Dock */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(94%,860px)] flex flex-col items-center">
          <button
            type="button"
            onClick={() => setDockOpen((o) => !o)}
            className="h-7 px-3 rounded-t-xl bg-[rgba(7,15,32,0.9)] border border-b-0 border-sky-400/35 text-[11px] font-bold text-sky-200 inline-flex items-center gap-1 hover:text-white transition"
          >
            {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            <span>{dockOpen ? "Sembunyikan Kontrol" : "Tampilkan Kontrol"}</span>
          </button>

          {dockOpen && (
            <div className="w-full rounded-2xl bg-[rgba(7,15,32,0.92)] border border-sky-400/35 px-3 py-2.5 space-y-2 text-white">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {PLANETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedId(p.id)}
                    className={`h-7 px-2.5 rounded-lg text-[11px] font-bold whitespace-nowrap transition shrink-0 inline-flex items-center gap-1.5 ${
                      selectedId === p.id
                        ? "bg-[#38bdf8] text-[#051020]"
                        : "bg-white/10 text-slate-200 hover:bg-white/20"
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0 border border-white/40"
                      style={{ backgroundColor: p.colorA }}
                    />
                    <span>{p.name}</span>
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPlaying((p) => !p)}
                    className="h-7 px-3 rounded-lg bg-lime-400 text-[#07101d] font-bold inline-flex items-center gap-1"
                  >
                    {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    <span>{playing ? "Jeda" : "Putar"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetReqRef.current += 1;
                      focusTransitionRef.current = false;
                    }}
                    className="h-7 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-100 font-semibold inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset Kamera</span>
                  </button>
                </div>
                <label className="inline-flex items-center gap-2 text-slate-200">
                  <span>Kecepatan:</span>
                  <input
                    type="range"
                    min={0.2}
                    max={2.5}
                    step={0.1}
                    value={speed}
                    onChange={(e) => setSpeed(Number(e.target.value))}
                    className="w-24 accent-[#38bdf8]"
                  />
                  <span className="font-mono tabular-nums w-8">{speed.toFixed(1)}×</span>
                </label>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Full IPAS Planet Explanation Panel (outside WebGL so text is always crisp & readable) */}
      <div
        ref={detailRef}
        className="rounded-3xl bg-[#07101f] border border-sky-400/30 p-5 sm:p-6 text-white space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-white/10">
          <div className="flex items-start gap-3.5 min-w-0">
            <div
              className="w-12 h-12 rounded-2xl shrink-0 border border-white/25 shadow-inner"
              style={{
                background: `radial-gradient(circle at 32% 30%, ${currentPlanet.colorC}, ${currentPlanet.colorA} 48%, ${currentPlanet.colorB})`,
              }}
            />
            <div className="min-w-0 space-y-0.5">
              <div className="text-[11px] font-bold text-sky-300 tracking-wide">
                {currentPlanet.distLabel} · {currentPlanet.category}
              </div>
              <h3 className="font-lentera font-extrabold text-xl sm:text-2xl text-white leading-tight">
                {currentPlanet.name}{" "}
                <span className="text-sm font-semibold text-amber-300">
                  — {currentPlanet.nickname}
                </span>
              </h3>
            </div>
          </div>

          {speechSupported && (
            <button
              type="button"
              onClick={speakPlanetInfo}
              className={`h-9 px-4 rounded-full text-xs font-bold inline-flex items-center gap-1.5 shrink-0 self-start transition ${
                isSpeaking
                  ? "bg-rose-500 hover:bg-rose-600 text-white"
                  : "bg-[#38bdf8] hover:brightness-105 text-[#051020]"
              }`}
            >
              {isSpeaking ? <Square className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span>{isSpeaking ? "Hentikan Suara" : "Bacakan Penjelasan"}</span>
            </button>
          )}
        </div>

        {/* Main Description */}
        <p className="text-sm sm:text-base text-slate-100 leading-relaxed">
          {currentPlanet.description}
        </p>

        {/* Key Astronomical Stats */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
          <div className="rounded-2xl bg-white/5 border border-white/10 p-3 space-y-1">
            <div className="text-slate-400 inline-flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-sky-300" />
              <span>Jarak dari Matahari</span>
            </div>
            <div className="font-bold text-sm text-white tabular-nums">
              {currentPlanet.distanceFromSun}
            </div>
          </div>
          <div className="rounded-2xl bg-white/5 border border-white/10 p-3 space-y-1">
            <div className="text-slate-400 inline-flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-sky-300" />
              <span>Diameter</span>
            </div>
            <div className="font-bold text-sm text-white tabular-nums">
              {currentPlanet.diameter}
            </div>
          </div>
          <div className="rounded-2xl bg-white/5 border border-white/10 p-3 space-y-1">
            <div className="text-slate-400 inline-flex items-center gap-1.5">
              <Orbit className="w-3.5 h-3.5 text-emerald-300" />
              <span>Kala Rotasi</span>
            </div>
            <div className="font-bold text-sm text-white tabular-nums">
              {currentPlanet.rotation}
            </div>
          </div>
          <div className="rounded-2xl bg-white/5 border border-white/10 p-3 space-y-1">
            <div className="text-slate-400 inline-flex items-center gap-1.5">
              <RotateCcw className="w-3.5 h-3.5 text-emerald-300" />
              <span>Kala Revolusi</span>
            </div>
            <div className="font-bold text-sm text-white tabular-nums">
              {currentPlanet.revolution}
            </div>
          </div>
          <div className="rounded-2xl bg-white/5 border border-white/10 p-3 space-y-1">
            <div className="text-slate-400 inline-flex items-center gap-1.5">
              <Thermometer className="w-3.5 h-3.5 text-amber-300" />
              <span>Suhu Rata-Rata</span>
            </div>
            <div className="font-bold text-sm text-white tabular-nums">
              {currentPlanet.temperature}
            </div>
          </div>
          <div className="rounded-2xl bg-white/5 border border-white/10 p-3 space-y-1">
            <div className="text-slate-400 inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Satelit Alami</span>
            </div>
            <div className="font-bold text-sm text-white tabular-nums">
              {currentPlanet.moons}
            </div>
          </div>
        </div>

        {/* Characteristics + Fun Fact */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 space-y-2.5">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
              Ciri-Ciri Penting {currentPlanet.name}
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm text-slate-200 leading-relaxed">
              {currentPlanet.characteristics.map((c, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-sky-400/20 text-sky-200 text-[11px] font-bold grid place-items-center shrink-0 mt-0.5 tabular-nums">
                    {idx + 1}
                  </span>
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-amber-400/10 border border-amber-300/30 p-4 space-y-1.5">
            <div className="text-xs font-extrabold text-amber-300 inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              <span>Tahukah Kamu?</span>
            </div>
            <p className="text-xs sm:text-sm text-amber-50 leading-relaxed">
              {currentPlanet.funFact}
            </p>
          </div>
        </div>

        {/* Quick Planet Switcher Footer */}
        <div className="pt-3 border-t border-white/10 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-slate-400 mr-1">Ganti objek:</span>
          {PLANETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedId(p.id)}
              className={`h-7 px-2.5 rounded-full text-[11px] font-semibold transition inline-flex items-center gap-1.5 ${
                selectedId === p.id
                  ? "bg-amber-400 text-[#07101d]"
                  : "bg-white/10 text-slate-200 hover:bg-white/20"
              }`}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: p.colorA }}
              />
              <span>{p.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
