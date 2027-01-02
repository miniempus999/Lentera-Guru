import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Grid,
  Layers,
  ListOrdered,
  Loader2,
  MapPin,
  Maximize2,
  Minimize2,
  Moon,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Square,
  Sun,
  Trash2,
  Volume2,
  Wand2,
  X,
} from "lucide-react";
import { MateriAvatarStyle, UserRole } from "../../types";
import { getAllMapelNames, subscribeCustomMapels } from "../../utils/customMapel";
import { CustomModelRecord, formatBytes } from "../../utils/customModels";
import {
  ModelPartInfo,
  buildModelExplainPrompt,
  isNoisePartName,
  matchIndonesianPart,
  translateFallbackPartLabel,
} from "../../utils/glbGlossary";
import {
  fetchSharedMediaAudio,
  generateAndSaveSharedMediaAudio,
  makeGlbAudioKey,
  normalizeSharedNarrationText,
  type SharedMediaAudioRecord,
} from "../../utils/sharedMediaAudio";
import { isPjokMapelText } from "../../utils/teacherAvatars";
import { getSelectedTtsVoice } from "../../utils/ttsVoices";
import { FloatingTeacherPresenter } from "../FloatingTeacherPresenter";

interface GlbModelViewerProps {
  model: CustomModelRecord;
  compact?: boolean;
  /** Place the Indonesian explanation & step-by-step panel beside the 3D viewport on desktop */
  sidePanel?: boolean;
  userRole?: UserRole;
  getAuthToken?: () => Promise<string | null>;
  onModelUpdated?: (updated: CustomModelRecord) => void;
  onNotify?: (msg: string, tone?: "success" | "error" | "info") => void;
}

function disposeObjectTree(root: THREE.Object3D): void {
  root.traverse((node) => {
    if (node instanceof THREE.Mesh) {
      node.geometry?.dispose();
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      for (const m of mats) {
        if (!m) continue;
        for (const val of Object.values(m)) {
          if (
            val &&
            typeof val === "object" &&
            "isTexture" in val &&
            typeof (val as THREE.Texture).dispose === "function"
          ) {
            (val as THREE.Texture).dispose();
          }
        }
        m.dispose();
      }
    }
  });
}

function extractCandidateNames(mesh: THREE.Mesh): string[] {
  const names: string[] = [];
  if (mesh.name && !isNoisePartName(mesh.name)) names.push(mesh.name);
  let p: THREE.Object3D | null = mesh.parent;
  let depth = 0;
  while (p && depth < 5) {
    if (p.name && !isNoisePartName(p.name)) {
      names.push(p.name);
    }
    p = p.parent;
    depth += 1;
  }
  const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  for (const m of mats) {
    if (m?.name && !isNoisePartName(m.name)) {
      names.push(m.name);
    }
  }
  return names;
}

function extractJsonBlock(rawText: string): string {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced && fenced[1]) return fenced[1].trim();
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

const CLAY_TINT_RULES: Array<[RegExp, number]> = [
  [/\bsun\b|matahari/i, 0xfbbf24],
  [/\bbumi\b|\bearth\b/i, 0x3b82f6],
  [/\bmoon\b|\bbulan\b/i, 0xcbd5e1],
  [/g1lava|lava|magma/i, 0xea580c],
  [/g1dataran|dataran/i, 0x64748b],
  [/g1bawah/i, 0x78350f],
  [/tympanic|gendang/i, 0xf59e0b],
  [/ossicles|osikula/i, 0xf1eadc],
  [/labirynth|labyrinth|cochlea|koklea/i, 0xf472b6],
  [/vestibulocochlear|nerve|saraf/i, 0xfde047],
  [/ear1|ear_part|\bear\b|telinga/i, 0xe4b898],
  [/m_heart_new|\bheart\b|jantung/i, 0xc83737],
  [/names_heart|label/i, 0xe2e8f0],
  [/mt_cs_ht1|circulat/i, 0xd86c60],
  [/ant|cockroach|beetle|dung/i, 0x7c4a2d],
  [/bee|scorpion/i, 0xeab308],
  [/ladybug|firebug/i, 0xdc2626],
  [/grasshopper|mantis|stick_insect/i, 0x4d9a3e],
  [/snail/i, 0xa87c51],
  [/spider|tarantula|centopede/i, 0x6b5b52],
  [/salmon|piranha|redseabream/i, 0xe06c65],
  [/regalbluetang/i, 0x2563eb],
  [/koifish|pufferfish/i, 0xf59e0b],
  [/sailfish|tuna|barracuda|cutlass|butterfish|flounder/i, 0x5c8ab5],
];

const CLAY_PALETTE = [
  0x93b7d8, 0xd9a08a, 0x8cc2a3, 0xd8bf86, 0xa69fd6, 0x84c1c6, 0xc792a6, 0xb2bf8f,
];

function pickFallbackClayColor(
  candidateNames: string[],
  matName: string,
  fileName: string,
  meshIdx: number
): number {
  const combined = `${matName} ${candidateNames.join(" ")}`.toLowerCase();
  for (const [re, hex] of CLAY_TINT_RULES) {
    if (re.test(combined)) return hex;
  }
  const fn = fileName.toLowerCase();
  if (/pernapasan|respir|lung/i.test(fn)) return 0xd9a598;
  if (/lapisan_bumi|earth.*layer/i.test(fn)) return 0x6b9ac4;
  if (/ear|telinga/i.test(fn)) return 0xe4b898;
  if (/heart|jantung|circulat/i.test(fn)) return 0xd0605a;
  if (/volcano|gunung/i.test(fn)) return 0x8c7365;
  if (/fish|insect|animal/i.test(fn)) {
    return CLAY_PALETTE[meshIdx % CLAY_PALETTE.length];
  }
  return 0xcbd5e1;
}

const BRAIN_PART_BADGE_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  brain_frontal: { bg: "#0d9488", border: "#99f6e4", text: "#ffffff" },
  brain_parietal: { bg: "#eab308", border: "#fef08a", text: "#111827" },
  brain_temporal: { bg: "#16a34a", border: "#bbf7d0", text: "#ffffff" },
  brain_occipital: { bg: "#dc2626", border: "#fecaca", text: "#ffffff" },
  brain_part_02: { bg: "#7c3f24", border: "#fdba74", text: "#ffffff" },
  brain_part_05: { bg: "#7c3f24", border: "#fdba74", text: "#ffffff" },
};

function computeBrainColorAnchors(
  root: THREE.Object3D
): Map<string, { mesh: THREE.Mesh; localCenter: THREE.Vector3 }> {
  const result = new Map<string, { mesh: THREE.Mesh; localCenter: THREE.Vector3 }>();
  let hemiMesh: THREE.Mesh | null = null;
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && /brain_part_04/i.test(obj.name)) {
      hemiMesh = obj;
    }
  });
  if (!hemiMesh) return result;
  const targetMesh = hemiMesh as THREE.Mesh;
  const geo = targetMesh.geometry;
  const posAttr = geo.getAttribute("position");
  const uvAttr = geo.getAttribute("uv");
  const mat = Array.isArray(targetMesh.material) ? targetMesh.material[0] : targetMesh.material;
  const mapImg =
    mat instanceof THREE.MeshStandardMaterial && mat.map?.image
      ? (mat.map.image as HTMLImageElement | HTMLCanvasElement | ImageBitmap)
      : null;
  if (!posAttr || !uvAttr || !mapImg) return result;

  try {
    const size = 128;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return result;
    ctx.drawImage(mapImg, 0, 0, size, size);
    const pixels = ctx.getImageData(0, 0, size, size).data;

    const buckets: Record<string, { sx: number; sy: number; sz: number; verts: Array<[number, number, number]> }> = {
      brain_frontal: { sx: 0, sy: 0, sz: 0, verts: [] },
      brain_parietal: { sx: 0, sy: 0, sz: 0, verts: [] },
      brain_temporal: { sx: 0, sy: 0, sz: 0, verts: [] },
      brain_occipital: { sx: 0, sy: 0, sz: 0, verts: [] },
    };

    const step = Math.max(1, Math.floor(posAttr.count / 4000));
    for (let i = 0; i < posAttr.count; i += step) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const z = posAttr.getZ(i);
      // Sample only the outer convex face of the hemisphere so pins sit visibly on the outside
      if (x < 0.08) continue;
      const u = Math.max(0, Math.min(0.999, uvAttr.getX(i)));
      const v = Math.max(0, Math.min(0.999, uvAttr.getY(i)));
      const px = Math.floor(u * size);
      const py = Math.floor(v * size);
      const idx = (py * size + px) * 4;
      const r = pixels[idx];
      const g = pixels[idx + 1];
      const b = pixels[idx + 2];

      let key: string | null = null;
      if (r < 95 && g > 110 && b > 110) key = "brain_frontal"; // Teal / Biru
      else if (r > 175 && g > 175 && b < 120) key = "brain_parietal"; // Kuning
      else if (r < 110 && g > 140 && b < 110) key = "brain_temporal"; // Hijau
      else if (r > 155 && g < 95 && b < 95) key = "brain_occipital"; // Merah

      if (key) {
        const bk = buckets[key];
        bk.sx += x;
        bk.sy += y;
        bk.sz += z;
        bk.verts.push([x, y, z]);
      }
    }

    for (const [key, bk] of Object.entries(buckets)) {
      if (bk.verts.length === 0) continue;
      const cx = bk.sx / bk.verts.length;
      const cy = bk.sy / bk.verts.length;
      const cz = bk.sz / bk.verts.length;
      // Snap to actual painted outer surface vertex closest to that color region's centroid
      let best = bk.verts[0];
      let bestD = Infinity;
      for (const pt of bk.verts) {
        const d = (pt[0] - cx) ** 2 + (pt[1] - cy) ** 2 + (pt[2] - cz) ** 2;
        if (d < bestD) {
          bestD = d;
          best = pt;
        }
      }
      result.set(key, {
        mesh: targetMesh,
        localCenter: new THREE.Vector3(best[0], best[1], best[2]),
      });
    }
  } catch {
    return result;
  }
  return result;
}

export const GlbModelViewer: React.FC<GlbModelViewerProps> = ({
  model,
  compact = false,
  sidePanel = false,
  userRole,
  getAuthToken,
  onModelUpdated,
  onNotify,
}) => {
  const isSuperAdmin = userRole === "superadmin";
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadPct, setLoadPct] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [autoRotate, setAutoRotate] = useState(true);
  const [wireframe, setWireframe] = useState(false);
  const [lightBg, setLightBg] = useState(false);
  const [clips, setClips] = useState<string[]>([]);
  const [activeClipIdx, setActiveClipIdx] = useState(0);
  const [playingAnim, setPlayingAnim] = useState(true);

  const [detectedParts, setDetectedParts] = useState<ModelPartInfo[]>([]);
  const [rawNodeNames, setRawNodeNames] = useState<string[]>([]);
  const [selectedPartKey, setSelectedPartKey] = useState<string | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [animSpeed, setAnimSpeed] = useState(1);
  const [showNumberedList, setShowNumberedList] = useState(false);
  const [editingParts, setEditingParts] = useState(false);
  const [draftParts, setDraftParts] = useState<ModelPartInfo[]>([]);
  const [draftMapel, setDraftMapel] = useState(model.mapel);
  const [draftTopic, setDraftTopic] = useState(model.topic || "");
  const [draftKelasList, setDraftKelasList] = useState<number[]>(model.kelasList);
  const [mapelOptions, setMapelOptions] = useState<string[]>(() =>
    getAllMapelNames([model.mapel])
  );
  const [savingParts, setSavingParts] = useState(false);
  const [placingPinMode, setPlacingPinMode] = useState(false);
  const [repositionKey, setRepositionKey] = useState<string | null>(null);
  const [draggingPinKey, setDraggingPinKey] = useState<string | null>(null);
  const [focusPartKey, setFocusPartKey] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showPins, setShowPins] = useState(true);
  const [matchedPinKeys, setMatchedPinKeys] = useState<string[]>([]);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const pinElementsRef = useRef<Map<string, HTMLButtonElement>>(new Map());
  const detectedPartsRef = useRef<ModelPartInfo[]>(detectedParts);
  const rebuildPinsRef = useRef(0);
  const editingPartsRef = useRef(editingParts);
  const placingPinModeRef = useRef(placingPinMode);
  const repositionKeyRef = useRef<string | null>(repositionKey);
  const draggingPinKeyRef = useRef<string | null>(draggingPinKey);
  const placeClickHandlerRef = useRef<(anchor: [number, number, number]) => void>(() => {});
  const sceneApiRef = useRef<{
    raycastSurface: (
      clientX: number,
      clientY: number,
      fallbackKey?: string
    ) => [number, number, number] | null;
    updatePinAnchorLive: (key: string, anchor: [number, number, number]) => void;
  } | null>(null);
  const dragMovedRef = useRef(false);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const dragLatestAnchorRef = useRef<[number, number, number] | null>(null);

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [cloudGlbAudio, setCloudGlbAudio] = useState<SharedMediaAudioRecord | null>(null);
  const [isSavingMp3, setIsSavingMp3] = useState(false);
  const [voiceStyle, setVoiceStyle] = useState<MateriAvatarStyle>(() =>
    isPjokMapelText(model.mapel) ? "guru_pjok" : "bu_guru"
  );
  const [showFloatingGuru, setShowFloatingGuru] = useState(false);

  useEffect(() => {
    setVoiceStyle(isPjokMapelText(model.mapel) ? "guru_pjok" : "bu_guru");
  }, [model.id, model.mapel]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Map<string, string>>(new Map());
  const abortTtsRef = useRef<AbortController | null>(null);
  const ttsSessionRef = useRef(0);
  const [speechSupported] = useState(
    () =>
      typeof window !== "undefined" &&
      (Boolean(window.Audio) || "speechSynthesis" in window)
  );

  const autoRotateRef = useRef(autoRotate);
  const wireframeRef = useRef(wireframe);
  const lightBgRef = useRef(lightBg);
  const playingAnimRef = useRef(playingAnim);
  const animSpeedRef = useRef(animSpeed);
  const activeClipRef = useRef(activeClipIdx);
  const selectedPartKeyRef = useRef<string | null>(selectedPartKey);
  const showPinsRef = useRef(showPins);
  const resetReqRef = useRef(0);
  const modelPartsRef = useRef<ModelPartInfo[] | undefined>(model.parts);

  useEffect(() => {
    setMapelOptions(getAllMapelNames([model.mapel]));
    return subscribeCustomMapels(() => {
      setMapelOptions(getAllMapelNames([model.mapel]));
    });
  }, [model.mapel]);

  useEffect(() => {
    editingPartsRef.current = editingParts;
  }, [editingParts]);

  useEffect(() => {
    placingPinModeRef.current = placingPinMode;
  }, [placingPinMode]);

  useEffect(() => {
    repositionKeyRef.current = repositionKey;
  }, [repositionKey]);

  useEffect(() => {
    draggingPinKeyRef.current = draggingPinKey;
  }, [draggingPinKey]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    wireframeRef.current = wireframe;
  }, [wireframe]);

  useEffect(() => {
    lightBgRef.current = lightBg;
  }, [lightBg]);

  useEffect(() => {
    playingAnimRef.current = playingAnim;
  }, [playingAnim]);

  useEffect(() => {
    animSpeedRef.current = animSpeed;
  }, [animSpeed]);

  useEffect(() => {
    activeClipRef.current = activeClipIdx;
  }, [activeClipIdx]);

  useEffect(() => {
    selectedPartKeyRef.current = selectedPartKey;
  }, [selectedPartKey]);

  useEffect(() => {
    showPinsRef.current = showPins;
  }, [showPins]);

  useEffect(() => {
    detectedPartsRef.current = detectedParts;
    rebuildPinsRef.current += 1;
  }, [detectedParts]);

  useEffect(() => {
    modelPartsRef.current = model.parts;
    if (model.parts && model.parts.length > 0) {
      setDetectedParts(model.parts);
    }
  }, [model.parts]);

  useEffect(() => {
    setEditingParts(false);
    setPlacingPinMode(false);
    setRepositionKey(null);
    setDraggingPinKey(null);
    setFocusPartKey(null);
    setShowNumberedList(false);
    setDraftMapel(model.mapel);
    setDraftTopic(model.topic || "");
    setDraftKelasList(model.kelasList);
  }, [model.id, model.mapel, model.topic, model.kelasList]);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isFullscreen]);

  const stopSpeech = () => {
    ttsSessionRef.current += 1;
    if (abortTtsRef.current) {
      abortTtsRef.current.abort();
      abortTtsRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsLoadingAudio(false);
    setIsSpeaking(false);
  };

  useEffect(() => {
    stopSpeech();
    setSelectedPartKey(null);
    return () => {
      stopSpeech();
    };
  }, [model.id]);

  // Revoke cached AI TTS blob URLs on unmount
  useEffect(() => {
    const cache = audioCacheRef.current;
    return () => {
      for (const url of cache.values()) {
        URL.revokeObjectURL(url);
      }
      cache.clear();
    };
  }, []);

  // Stop speech when switching active part so audio always matches visible text
  useEffect(() => {
    stopSpeech();
  }, [selectedPartKey]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    setLoading(true);
    setLoadPct(null);
    setErrorMsg("");
    setClips([]);
    setActiveClipIdx(0);
    setDetectedParts(modelPartsRef.current || []);
    setRawNodeNames([]);
    setSelectedPartKey(null);
    setMatchedPinKeys([]);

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
    scene.background = new THREE.Color(lightBgRef.current ? "#eef4fc" : "#0b1426");

    const width = Math.max(300, container.clientWidth);
    const height = Math.max(280, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.05, 160);
    camera.position.set(0, 1.8, 5.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance",
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.45;
    pmrem.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 0.8;
    controls.maxDistance = 24;
    controls.autoRotateSpeed = 1.1;

    // Balanced studio lighting so curves stay sculpted and never blow out to flat white
    const hemi = new THREE.HemisphereLight(0xf0f6ff, 0x263248, 0.6);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.5);
    keyLight.position.set(6, 9, 8);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0x9ec0f5, 0.58);
    fillLight.position.set(-7, 4, 5);
    scene.add(fillLight);
    const rimLight = new THREE.DirectionalLight(0xffffff, 0.48);
    rimLight.position.set(0, 6, -9);
    scene.add(rimLight);

    const floorGeo = new THREE.CircleGeometry(4.2, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: lightBgRef.current ? 0xdbe6f5 : 0x152238,
      roughness: 0.92,
      metalness: 0.05,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.35;
    scene.add(floor);

    let loadedRoot: THREE.Object3D | null = null;
    let mixer: THREE.AnimationMixer | null = null;
    let actions: THREE.AnimationAction[] = [];
    let currentClipShown = -1;
    let lastWire = wireframeRef.current;
    let lastLight = lightBgRef.current;
    let lastReset = resetReqRef.current;
    let defaultCamPos = new THREE.Vector3(0, 1.8, 5.2);
    let defaultTarget = new THREE.Vector3(0, 0, 0);
    let disposed = false;

    const allModelMeshes: THREE.Mesh[] = [];
    const clickableMeshes: THREE.Mesh[] = [];
    const partJointNodes: Array<{ partKey: string; node: THREE.Object3D }> = [];
    const savedEmissive = new Map<
      THREE.MeshStandardMaterial,
      { color: THREE.Color; intensity: number }
    >();
    let lastHighlightedKey: string | null = null;
    interface PinAnchor {
      key: string;
      rootLocal?: THREE.Vector3;
      mesh?: THREE.Mesh;
      localCenter?: THREE.Vector3;
      boneNode?: THREE.Object3D;
    }
    let pinAnchors: PinAnchor[] = [];
    let lastPinBuild = -1;
    let modelCenterWorld = new THREE.Vector3(0, 0, 0);
    let modelBoxWorld = new THREE.Box3();
    const tmpPinPos = new THREE.Vector3();
    const tmpProj = new THREE.Vector3();
    const dragPlane = new THREE.Plane();
    const dragCamNormal = new THREE.Vector3();
    const dragHitWorld = new THREE.Vector3();

    const buildPinAnchors = () => {
      pinAnchors = [];
      const parts = detectedPartsRef.current;
      if (!loadedRoot || parts.length === 0) {
        if (!disposed) setMatchedPinKeys([]);
        return;
      }

      loadedRoot.updateMatrixWorld(true);
      modelBoxWorld.setFromObject(loadedRoot);
      modelBoxWorld.getCenter(modelCenterWorld);

      const meshSize = new THREE.Vector3();
      const matchedKeys: string[] = [];
      const brainColorAnchors = /brain_project/i.test(model.fileName)
        ? computeBrainColorAnchors(loadedRoot)
        : new Map<string, { mesh: THREE.Mesh; localCenter: THREE.Vector3 }>();

      parts.forEach((part) => {
        // Manual placed / dragged anchor always wins over auto mesh center
        if (
          Array.isArray(part.anchor) &&
          part.anchor.length === 3 &&
          part.anchor.every((n) => Number.isFinite(n))
        ) {
          pinAnchors.push({
            key: part.key,
            rootLocal: new THREE.Vector3(part.anchor[0], part.anchor[1], part.anchor[2]),
          });
          matchedKeys.push(part.key);
          return;
        }
        const lowerKey = part.key.toLowerCase();
        const brainAnchor = brainColorAnchors.get(lowerKey);
        if (brainAnchor) {
          pinAnchors.push({
            key: part.key,
            mesh: brainAnchor.mesh,
            localCenter: brainAnchor.localCenter,
          });
          matchedKeys.push(part.key);
          return;
        }
        const matches = clickableMeshes.filter(
          (m) => String(m.userData.partKey || "").toLowerCase() === lowerKey
        );
        if (matches.length > 0) {
          // Prefer a mesh whose own name matches directly (not a sibling/child), then largest volume
          let bestMesh = matches[0];
          let bestScore = -1;
          for (const m of matches) {
            if (!m.geometry) continue;
            if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
            let vol = 0;
            if (m.geometry.boundingBox) {
              m.geometry.boundingBox.getSize(meshSize);
              vol =
                Math.max(meshSize.x, 0.001) *
                Math.max(meshSize.y, 0.001) *
                Math.max(meshSize.z, 0.001);
            }
            const directBoost = m.userData.directMatch ? 1000 : 0;
            // Penalize compound prefix like "dung_beetle" when key is plain "beetle"
            const namePenalty =
              m.name && m.name.toLowerCase().includes("dung_") && lowerKey === "beetle" ? -500 : 0;
            const score = directBoost + namePenalty + vol;
            if (score > bestScore) {
              bestScore = score;
              bestMesh = m;
            }
          }
          const localCenter = new THREE.Vector3();
          if (bestMesh.geometry) {
            if (!bestMesh.geometry.boundingBox) bestMesh.geometry.computeBoundingBox();
            bestMesh.geometry.boundingBox?.getCenter(localCenter);
          }
          pinAnchors.push({ key: part.key, mesh: bestMesh, localCenter });
          matchedKeys.push(part.key);
          return;
        }

        // Fall back to exact named skeleton/joint nodes (e.g. heart chambers & valves inside beating-heart)
        const boneMatch = partJointNodes.find((j) => j.partKey.toLowerCase() === lowerKey);
        if (boneMatch) {
          pinAnchors.push({ key: part.key, boneNode: boneMatch.node });
          matchedKeys.push(part.key);
        }
      });

      if (!disposed) setMatchedPinKeys(matchedKeys);
      lastPinBuild = rebuildPinsRef.current;
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const getAnchorWorldPos = (anchor: PinAnchor, target: THREE.Vector3): boolean => {
      if (anchor.rootLocal && loadedRoot) {
        target.copy(anchor.rootLocal).applyMatrix4(loadedRoot.matrixWorld);
        return true;
      }
      if (anchor.boneNode) {
        anchor.boneNode.getWorldPosition(target);
        return true;
      }
      if (anchor.mesh && anchor.localCenter) {
        target.copy(anchor.localCenter).applyMatrix4(anchor.mesh.matrixWorld);
        return true;
      }
      return false;
    };

    const raycastSurface = (
      clientX: number,
      clientY: number,
      fallbackKey?: string
    ): [number, number, number] | null => {
      if (!loadedRoot || allModelMeshes.length === 0) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(allModelMeshes, false);
      let hitPoint: THREE.Vector3 | null = hits.length > 0 ? hits[0].point.clone() : null;
      if (!hitPoint && fallbackKey) {
        const existing = pinAnchors.find((a) => a.key === fallbackKey);
        const planeOrigin = new THREE.Vector3().copy(modelCenterWorld);
        if (existing) getAnchorWorldPos(existing, planeOrigin);
        camera.getWorldDirection(dragCamNormal).negate();
        dragPlane.setFromNormalAndCoplanarPoint(dragCamNormal, planeOrigin);
        if (raycaster.ray.intersectPlane(dragPlane, dragHitWorld)) {
          hitPoint = dragHitWorld.clone();
        }
      }
      if (!hitPoint) return null;
      loadedRoot.updateMatrixWorld(true);
      const localPt = loadedRoot.worldToLocal(hitPoint);
      return [
        Math.round(localPt.x * 10000) / 10000,
        Math.round(localPt.y * 10000) / 10000,
        Math.round(localPt.z * 10000) / 10000,
      ];
    };

    const updatePinAnchorLive = (key: string, anchor: [number, number, number]) => {
      const existing = pinAnchors.find((a) => a.key === key);
      if (existing) {
        existing.rootLocal = new THREE.Vector3(anchor[0], anchor[1], anchor[2]);
        existing.mesh = undefined;
        existing.localCenter = undefined;
        existing.boneNode = undefined;
      } else {
        pinAnchors.push({
          key,
          rootLocal: new THREE.Vector3(anchor[0], anchor[1], anchor[2]),
        });
      }
      detectedPartsRef.current = detectedPartsRef.current.map((p) =>
        p.key === key ? { ...p, anchor } : p
      );
    };

    sceneApiRef.current = { raycastSurface, updatePinAnchorLive };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (placingPinModeRef.current || repositionKeyRef.current) {
        renderer.domElement.style.cursor = "crosshair";
        return;
      }
      if (clickableMeshes.length === 0) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      renderer.domElement.style.cursor =
        hits.some((h) => Boolean(h.object.userData.partKey)) ? "pointer" : "grab";
    };

    const onPointerUp = (e: PointerEvent) => {
      if (draggingPinKeyRef.current) return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      if (placingPinModeRef.current || repositionKeyRef.current) {
        const anchor = raycastSurface(e.clientX, e.clientY);
        if (anchor) {
          placeClickHandlerRef.current(anchor);
        }
        return;
      }
      if (clickableMeshes.length === 0) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      const hitWithPart = hits.find((h) => Boolean(h.object.userData.partKey));
      if (hitWithPart) {
        const key = String(hitWithPart.object.userData.partKey);
        setSelectedPartKey((prev) => (prev === key ? null : key));
      }
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const loader = new GLTFLoader();
    // Compatibility plugin for legacy Sketchfab GLB files using KHR_materials_pbrSpecularGlossiness
    loader.register((parser) => ({
      name: "KHR_materials_pbrSpecularGlossiness",
      extendMaterialParams: async (materialIndex, materialParams) => {
        const materialDef = parser.json.materials?.[materialIndex];
        const ext = materialDef?.extensions?.KHR_materials_pbrSpecularGlossiness;
        if (!ext) return;

        const pending: Promise<unknown>[] = [];
        if (Array.isArray(ext.diffuseFactor) && ext.diffuseFactor.length >= 3) {
          const [r, g, b, a = 1] = ext.diffuseFactor;
          materialParams.color = new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace);
          materialParams.opacity = a;
        }
        if (ext.diffuseTexture) {
          pending.push(
            parser.assignTexture(
              materialParams,
              "map",
              ext.diffuseTexture,
              THREE.SRGBColorSpace
            )
          );
        }
        const gloss =
          typeof ext.glossinessFactor === "number" ? ext.glossinessFactor : 0.4;
        materialParams.roughness = Math.max(0.08, Math.min(1, 1 - gloss));
        materialParams.metalness = 0.05;
        await Promise.all(pending);
      },
    }));
    loader.load(
      model.url,
      (gltf) => {
        if (disposed) {
          disposeObjectTree(gltf.scene);
          return;
        }
        const root = gltf.scene;

        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const scale = 2.9 / maxDim;

        const pivot = new THREE.Group();
        root.position.sub(center);
        pivot.add(root);
        pivot.scale.setScalar(scale);

        const scaledBox = new THREE.Box3().setFromObject(pivot);
        const minY = scaledBox.min.y;
        pivot.position.y += -1.15 - minY;
        const finalBox = new THREE.Box3().setFromObject(pivot);
        finalBox.getCenter(defaultTarget);

        scene.add(pivot);
        loadedRoot = pivot;

        defaultCamPos = new THREE.Vector3(
          defaultTarget.x + 2.4,
          defaultTarget.y + 1.4,
          defaultTarget.z + 4.4
        );
        camera.position.copy(defaultCamPos);
        controls.target.copy(defaultTarget);
        controls.update();

        // Collect real educational parts by walking parent nodes + materials
        const rawSet = new Set<string>();
        const partsMap = new Map<string, ModelPartInfo>();
        // Pre-seed with any saved custom/AI Indonesian parts
        if (modelPartsRef.current) {
          for (const cp of modelPartsRef.current) {
            partsMap.set(cp.key.toLowerCase(), cp);
          }
        }

        let untexturedIdx = 0;
        let hasBuiltInNumberLabels = false;
        const hasCuratedParts = Boolean(modelPartsRef.current && modelPartsRef.current.length > 0);
        const seenJointKeys = new Set<string>();
        root.traverse((obj) => {
          if (obj.name && /^(nomor\s*\d+|papan\s*penjelasan)/i.test(obj.name.trim())) {
            hasBuiltInNumberLabels = true;
          }
          // Track exact named anatomy bones/joints (skip endjnt/storage helper joints)
          if (
            !(obj instanceof THREE.Mesh) &&
            obj.name &&
            hasCuratedParts &&
            !/endjnt|storage|rootjoint|rootnode|sketchfab|gltf/i.test(obj.name) &&
            (obj instanceof THREE.Bone || /_jnt|jnt\./i.test(obj.name))
          ) {
            const jm = matchIndonesianPart(obj.name, modelPartsRef.current);
            if (jm && !seenJointKeys.has(jm.key.toLowerCase())) {
              seenJointKeys.add(jm.key.toLowerCase());
              partJointNodes.push({ partKey: jm.key, node: obj });
            }
          }
          if (!(obj instanceof THREE.Mesh)) return;
          allModelMeshes.push(obj);
          const candidateNames = extractCandidateNames(obj);
          for (const cn of candidateNames) rawSet.add(cn);

          // Apply readable matte clay/educational tint ONLY to pure-white untextured meshes
          const hasVertexColors = Boolean(obj.geometry?.attributes?.color);
          const matsArr = Array.isArray(obj.material) ? obj.material : [obj.material];
          const updatedMats = matsArr.map((rawMat) => {
            if (!(rawMat instanceof THREE.MeshStandardMaterial)) return rawMat;
            if (rawMat.map || hasVertexColors || rawMat.vertexColors) return rawMat;
            const c = rawMat.color;
            const isPureWhite = c && c.r > 0.94 && c.g > 0.94 && c.b > 0.94;
            if (!isPureWhite) {
              // Tone down mirror-like zero roughness on untextured colored materials
              if (rawMat.roughness < 0.22 && rawMat.metalness < 0.3) {
                const cloned = rawMat.clone();
                cloned.roughness = 0.42;
                return cloned;
              }
              return rawMat;
            }
            const cloned = rawMat.clone();
            const hex = pickFallbackClayColor(
              candidateNames,
              rawMat.name || "",
              model.fileName,
              untexturedIdx
            );
            cloned.color.setHex(hex);
            cloned.roughness = Math.max(0.56, rawMat.roughness);
            cloned.metalness = Math.min(0.12, rawMat.metalness);
            untexturedIdx += 1;
            return cloned;
          });
          if (Array.isArray(obj.material)) {
            obj.material = updatedMats;
          } else {
            obj.material = updatedMats[0];
          }

          let matched: ModelPartInfo | null = null;
          let matchedFromOwnName = false;
          for (let ci = 0; ci < candidateNames.length; ci++) {
            const cn = candidateNames[ci];
            const m = matchIndonesianPart(cn, modelPartsRef.current);
            if (m) {
              matched = m;
              matchedFromOwnName = ci === 0 && Boolean(obj.name && cn === obj.name);
              break;
            }
          }

          if (matched) {
            obj.userData.partKey = matched.key;
            obj.userData.directMatch = matchedFromOwnName;
            clickableMeshes.push(obj);
            if (!partsMap.has(matched.key.toLowerCase())) {
              partsMap.set(matched.key.toLowerCase(), matched);
            }
          } else if (!hasCuratedParts && candidateNames.length > 0) {
            // Only add translated fallback mesh labels when the model has no curated/saved parts
            const cleanKey = candidateNames[0].toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 40);
            if (cleanKey) {
              obj.userData.partKey = cleanKey;
              clickableMeshes.push(obj);
              if (!partsMap.has(cleanKey)) {
                partsMap.set(cleanKey, {
                  key: cleanKey,
                  label: translateFallbackPartLabel(candidateNames[0]),
                  summary:
                    "Bagian dari model 3D ini. Gunakan tombol Penjelasan AI di bawah untuk menerjemahkan dan menjelaskan semua bagian model ke Bahasa Indonesia.",
                });
              }
            }
          }
        });

        setRawNodeNames(Array.from(rawSet).slice(0, 28));
        if (partsMap.size > 0) {
          const nextParts = Array.from(partsMap.values()).slice(0, 20);
          detectedPartsRef.current = nextParts;
          setDetectedParts(nextParts);
        }
        if (hasBuiltInNumberLabels) {
          setShowPins(false);
          showPinsRef.current = false;
        } else {
          setShowPins(true);
          showPinsRef.current = true;
        }
        buildPinAnchors();

        if (gltf.animations && gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(root);
          actions = gltf.animations.map((clip) => mixer!.clipAction(clip));
          actions[0].play();
          currentClipShown = 0;
          setClips(
            gltf.animations.map((c, idx) =>
              c.name && c.name.toLowerCase() !== "animation"
                ? translateFallbackPartLabel(c.name)
                : `Animasi ${idx + 1}`
            )
          );
          setActiveClipIdx(0);
          setPlayingAnim(true);
        }

        if (wireframeRef.current) {
          root.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
              const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
              mats.forEach((m) => {
                if (m && "wireframe" in m) (m as THREE.MeshStandardMaterial).wireframe = true;
              });
            }
          });
        }

        setLoading(false);
      },
      (progress) => {
        if (disposed) return;
        if (progress.total > 0) {
          setLoadPct(Math.min(99, Math.round((progress.loaded / progress.total) * 100)));
        }
      },
      (err) => {
        if (disposed) return;
        console.error("Failed to load GLB:", err);
        setLoading(false);
        setErrorMsg(
          model.source === "link"
            ? "Gagal memuat file .glb dari tautan eksternal. Pastikan URL langsung menuju file .glb dan mengizinkan akses (CORS)."
            : "File model 3D tidak dapat dibuka. Pastikan file .glb tidak rusak lalu coba unggah ulang."
        );
      }
    );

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

    let frameId = 0;
    let lastTime = performance.now();

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (lastLight !== lightBgRef.current) {
        lastLight = lightBgRef.current;
        scene.background = new THREE.Color(lastLight ? "#eef4fc" : "#0b1426");
        floorMat.color.setHex(lastLight ? 0xdbe6f5 : 0x152238);
      }

      if (loadedRoot && lastWire !== wireframeRef.current) {
        lastWire = wireframeRef.current;
        loadedRoot.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((m) => {
              if (m && "wireframe" in m) (m as THREE.MeshStandardMaterial).wireframe = lastWire;
            });
          }
        });
      }

      // Highlight selected 3D part cleanly with emissive tint
      if (lastHighlightedKey !== selectedPartKeyRef.current) {
        for (const [mat, orig] of savedEmissive.entries()) {
          mat.emissive.copy(orig.color);
          mat.emissiveIntensity = orig.intensity;
        }
        savedEmissive.clear();
        lastHighlightedKey = selectedPartKeyRef.current;

        if (lastHighlightedKey) {
          for (const mesh of clickableMeshes) {
            if (mesh.userData.partKey !== lastHighlightedKey) continue;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            for (const m of mats) {
              if (m instanceof THREE.MeshStandardMaterial && !savedEmissive.has(m)) {
                savedEmissive.set(m, {
                  color: m.emissive.clone(),
                  intensity: m.emissiveIntensity,
                });
                m.emissive.setHex(0x38bdf8);
                m.emissiveIntensity = Math.max(0.45, m.emissiveIntensity);
              }
            }
          }
        }
      }

      if (mixer && actions.length > 0) {
        if (currentClipShown !== activeClipRef.current && actions[activeClipRef.current]) {
          actions.forEach((a) => a.stop());
          actions[activeClipRef.current].reset().play();
          currentClipShown = activeClipRef.current;
        }
        if (playingAnimRef.current) {
          mixer.update(dt * animSpeedRef.current);
        }
      }

      if (lastReset !== resetReqRef.current) {
        lastReset = resetReqRef.current;
        camera.position.copy(defaultCamPos);
        controls.target.copy(defaultTarget);
      }

      controls.autoRotate = autoRotateRef.current;
      controls.update();
      renderer.render(scene, camera);

      // Keep 3D numbered hotspot pins projected smoothly at 60fps without React re-renders
      if (loadedRoot && lastPinBuild !== rebuildPinsRef.current) {
        buildPinAnchors();
      }
      if (pinAnchors.length > 0) {
        const viewW = container.clientWidth;
        const viewH = container.clientHeight;
        const camCenterDist = camera.position.distanceTo(modelCenterWorld);
        const visiblePins: Array<{
          key: string;
          el: HTMLButtonElement;
          x: number;
          y: number;
          isBack: boolean;
          isActive: boolean;
        }> = [];

        for (const anchor of pinAnchors) {
          const el = pinElementsRef.current.get(anchor.key);
          if (!el) continue;
          if (!showPinsRef.current) {
            el.style.opacity = "0";
            el.style.pointerEvents = "none";
            continue;
          }
          if (!getAnchorWorldPos(anchor, tmpPinPos)) {
            continue;
          }
          const camPinDist = camera.position.distanceTo(tmpPinPos);
          tmpProj.copy(tmpPinPos).project(camera);
          const x = (tmpProj.x * 0.5 + 0.5) * viewW;
          const y = (-tmpProj.y * 0.5 + 0.5) * viewH;
          const inView =
            tmpProj.z >= -1 &&
            tmpProj.z <= 1 &&
            x >= -16 &&
            x <= viewW + 16 &&
            y >= -16 &&
            y <= viewH + 16;

          if (!inView) {
            el.style.opacity = "0";
            el.style.pointerEvents = "none";
            continue;
          }
          visiblePins.push({
            key: anchor.key,
            el,
            x: Math.max(18, Math.min(viewW - 18, x)),
            y: Math.max(18, Math.min(viewH - 18, y)),
            isBack: camPinDist > camCenterDist + 0.45 && !anchor.rootLocal,
            isActive:
              selectedPartKeyRef.current === anchor.key ||
              draggingPinKeyRef.current === anchor.key,
          });
        }

        // Lightweight separation pass so two nearby pins never completely cover each other
        for (let i = 0; i < visiblePins.length; i++) {
          for (let j = i + 1; j < visiblePins.length; j++) {
            const a = visiblePins[i];
            const b = visiblePins[j];
            if (
              draggingPinKeyRef.current === a.key ||
              draggingPinKeyRef.current === b.key
            ) {
              continue;
            }
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const dist = Math.hypot(dx, dy);
            const minGap = 28;
            if (dist < minGap) {
              const push = (minGap - dist) / 2;
              const ux = dist > 0.01 ? dx / dist : Math.cos((i + j) * 1.1);
              const uy = dist > 0.01 ? dy / dist : Math.sin((i + j) * 1.1);
              a.x = Math.max(18, Math.min(viewW - 18, a.x - ux * push));
              a.y = Math.max(18, Math.min(viewH - 18, a.y - uy * push));
              b.x = Math.max(18, Math.min(viewW - 18, b.x + ux * push));
              b.y = Math.max(18, Math.min(viewH - 18, b.y + uy * push));
            }
          }
        }

        for (const p of visiblePins) {
          p.el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
          p.el.style.opacity = p.isActive ? "1" : p.isBack ? "0.52" : "0.96";
          p.el.style.zIndex = p.isActive ? "30" : p.isBack ? "1" : "12";
          p.el.style.pointerEvents = "auto";
        }
      }

      if (isSoftwareGl) {
        frameId = window.setTimeout(tick, 90);
      } else {
        frameId = requestAnimationFrame(tick);
      }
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
      sceneApiRef.current = null;
      if (mixer) mixer.stopAllAction();
      if (loadedRoot) disposeObjectTree(loadedRoot);
      floorGeo.dispose();
      floorMat.dispose();
      envTex.dispose();
      controls.dispose();
      renderer.dispose();
    };
  }, [model.url, model.source]);

  const activePartIdx = selectedPartKey
    ? detectedParts.findIndex((p) => p.key === selectedPartKey)
    : -1;
  const activePart = activePartIdx >= 0 ? detectedParts[activePartIdx] : null;
  const activePartNumber = activePartIdx >= 0 ? activePartIdx + 1 : null;
  const currentPartKey = activePart ? activePart.key : "overview";
  const glbAudioKey = makeGlbAudioKey(model.id, currentPartKey);
  const currentNarrationText = normalizeSharedNarrationText(
    activePart
      ? `Bagian ${activePartNumber}. ${activePart.label}. ${activePart.summary} ${
          activePart.funFact ? `Tahukah kamu? ${activePart.funFact}` : ""
        }`
      : `${model.title}. ${model.description} ${
          model.funFact ? `Tahukah kamu? ${model.funFact}` : ""
        }`
  );
  const cloudGlbAudioMatches = Boolean(
    cloudGlbAudio &&
      cloudGlbAudio.audioKey === glbAudioKey &&
      currentNarrationText.length > 0 &&
      cloudGlbAudio.text === currentNarrationText
  );

  useEffect(() => {
    setCloudGlbAudio(null);
    if (!getAuthToken || !glbAudioKey) return;
    let cancelled = false;
    void fetchSharedMediaAudio(glbAudioKey, getAuthToken).then((record) => {
      if (!cancelled && record) {
        setCloudGlbAudio(record);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [glbAudioKey, getAuthToken]);

  const openPartsEditor = (sourceParts?: ModelPartInfo[], highlightKey?: string) => {
    const base = sourceParts ?? detectedParts;
    setDraftMapel(model.mapel);
    setDraftTopic(model.topic || "");
    setDraftKelasList(
      model.kelasList && model.kelasList.length > 0 ? [...model.kelasList] : [5]
    );
    setDraftParts(
      base.length > 0
        ? base.map((p) => ({ ...p }))
        : [
            {
              key: `bagian_1`,
              label: "",
              role: "",
              summary: "",
            },
          ]
    );
    setEditingParts(true);
    setShowNumberedList(false);
    if (highlightKey) setFocusPartKey(highlightKey);
  };

  const togglePlacingPinMode = () => {
    setPlacingPinMode((prev) => {
      const next = !prev;
      if (next) {
        setAutoRotate(false);
        setShowPins(true);
        showPinsRef.current = true;
        setRepositionKey(null);
      }
      return next;
    });
  };

  const persistPartsArray = async (
    nextParts: ModelPartInfo[],
    successMsg?: string
  ): Promise<boolean> => {
    if (!getAuthToken) return false;
    const authToken = await getAuthToken();
    if (!authToken) {
      onNotify?.("Sesi login tidak ditemukan. Silakan masuk ulang.", "error");
      return false;
    }
    const cleaned: ModelPartInfo[] = nextParts
      .map((p, idx) => ({
        key:
          (p.key || `bagian_${idx + 1}`)
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9_]+/g, "_")
            .slice(0, 48) || `bagian_${idx + 1}`,
        label: p.label.trim(),
        role: p.role?.trim() || undefined,
        summary: p.summary.trim(),
        funFact: p.funFact?.trim() || undefined,
        ...(Array.isArray(p.anchor) &&
        p.anchor.length === 3 &&
        p.anchor.every((n) => Number.isFinite(n))
          ? { anchor: p.anchor }
          : {}),
      }))
      .filter((p) => p.label.length > 0 && (p.summary.length > 0 || Boolean(p.anchor)));

    try {
      const saveRes = await fetch(`/api/models/${encodeURIComponent(model.id)}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${authToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: model.title,
          mapel: model.mapel,
          topic: model.topic || "",
          kelasList: model.kelasList,
          description: model.description,
          funFact: model.funFact,
          parts: cleaned,
        }),
      });
      const saveData = (await saveRes.json().catch(() => ({}))) as {
        ok?: boolean;
        model?: CustomModelRecord;
        error?: string;
      };
      if (!saveRes.ok || !saveData.ok || !saveData.model) {
        throw new Error(saveData.error || "Gagal menyimpan posisi nomor.");
      }
      const savedParts = saveData.model.parts || [];
      setDetectedParts(savedParts);
      detectedPartsRef.current = savedParts;
      modelPartsRef.current = savedParts;
      onModelUpdated?.(saveData.model);
      if (successMsg) onNotify?.(successMsg, "success");
      return true;
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : "Gagal menyimpan posisi nomor.",
        "error"
      );
      return false;
    }
  };

  placeClickHandlerRef.current = (anchor: [number, number, number]) => {
    setAutoRotate(false);
    setShowPins(true);
    showPinsRef.current = true;

    const targetKey = repositionKeyRef.current;
    if (targetKey) {
      sceneApiRef.current?.updatePinAnchorLive(targetKey, anchor);
      const nextDetected = detectedPartsRef.current.map((p) =>
        p.key === targetKey ? { ...p, anchor } : p
      );
      setDetectedParts(nextDetected);
      detectedPartsRef.current = nextDetected;
      setDraftParts((prev) =>
        prev.map((p) => (p.key === targetKey ? { ...p, anchor } : p))
      );
      setMatchedPinKeys((prev) =>
        prev.includes(targetKey) ? prev : [...prev, targetKey]
      );
      setSelectedPartKey(targetKey);
      setRepositionKey(null);
      setFocusPartKey(targetKey);
      const movedIdx = nextDetected.findIndex((p) => p.key === targetKey);
      onNotify?.(
        `Posisi nomor #${movedIdx >= 0 ? movedIdx + 1 : ""} dipindahkan. Klik Simpan Perubahan untuk mengunci permanen.`,
        "info"
      );
      return;
    }

    // Add a new numbered pin directly at the clicked 3D surface point!
    const existingList = editingPartsRef.current ? draftParts : detectedParts;
    const newKey = `pin_${Date.now().toString(36)}`;
    const newPart: ModelPartInfo = {
      key: newKey,
      label: "",
      role: "",
      summary: "",
      anchor,
    };
    const nextList = [...existingList, newPart];
    setDetectedParts(nextList);
    detectedPartsRef.current = nextList;
    setMatchedPinKeys((prev) => (prev.includes(newKey) ? prev : [...prev, newKey]));
    setSelectedPartKey(newKey);
    openPartsEditor(nextList, newKey);
    onNotify?.(
      `Nomor #${nextList.length} dipasang di gambar! Isi nama & penjelasan di bawah lalu klik Simpan Perubahan.`,
      "info"
    );
  };

  const handlePinPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    partKey: string,
    partIdx: number
  ) => {
    e.stopPropagation();
    const canDrag = Boolean(getAuthToken);
    if (!canDrag) return;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    dragMovedRef.current = false;
    dragLatestAnchorRef.current = null;
    e.currentTarget.setPointerCapture?.(e.pointerId);

    const onMove = (ev: PointerEvent) => {
      if (!dragStartRef.current) return;
      const dist = Math.hypot(
        ev.clientX - dragStartRef.current.x,
        ev.clientY - dragStartRef.current.y
      );
      if (dist > 5 && !dragMovedRef.current) {
        dragMovedRef.current = true;
        setDraggingPinKey(partKey);
        draggingPinKeyRef.current = partKey;
        setAutoRotate(false);
      }
      if (!dragMovedRef.current) return;
      const nextAnchor = sceneApiRef.current?.raycastSurface(
        ev.clientX,
        ev.clientY,
        partKey
      );
      if (nextAnchor) {
        dragLatestAnchorRef.current = nextAnchor;
        sceneApiRef.current?.updatePinAnchorLive(partKey, nextAnchor);
      }
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      const moved = dragMovedRef.current;
      const latestAnchor = dragLatestAnchorRef.current;
      setDraggingPinKey(null);
      draggingPinKeyRef.current = null;
      dragStartRef.current = null;
      dragLatestAnchorRef.current = null;

      if (!moved || !latestAnchor) return;

      const updatedDetected = detectedPartsRef.current.map((p) =>
        p.key === partKey ? { ...p, anchor: latestAnchor } : p
      );
      setDetectedParts(updatedDetected);
      detectedPartsRef.current = updatedDetected;
      setDraftParts((prev) =>
        prev.map((p) => (p.key === partKey ? { ...p, anchor: latestAnchor } : p))
      );

      // If teacher is outside the unsaved text editor, auto-save moved position immediately
      if (!editingPartsRef.current) {
        void persistPartsArray(
          updatedDetected,
          `Posisi nomor #${partIdx + 1} berhasil digeser & disimpan!`
        );
      } else {
        onNotify?.(
          `Posisi nomor #${partIdx + 1} digeser. Klik Simpan Perubahan untuk menyimpan permanen.`,
          "info"
        );
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const handleSaveEditedParts = async () => {
    if (!getAuthToken || savingParts) return;
    const authToken = await getAuthToken();
    if (!authToken) {
      onNotify?.("Sesi login tidak ditemukan. Silakan masuk ulang.", "error");
      return;
    }
    const cleaned: ModelPartInfo[] = draftParts
      .map((p, idx) => ({
        key:
          (p.key || `bagian_${idx + 1}`)
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9_]+/g, "_")
            .slice(0, 48) || `bagian_${idx + 1}`,
        label: p.label.trim(),
        role: p.role?.trim() || undefined,
        summary: p.summary.trim(),
        funFact: p.funFact?.trim() || undefined,
        ...(Array.isArray(p.anchor) &&
        p.anchor.length === 3 &&
        p.anchor.every((n) => Number.isFinite(n))
          ? { anchor: p.anchor }
          : {}),
      }))
      .filter((p) => p.label.length > 0 && p.summary.length > 0);

    const hasPartialRow = draftParts.some(
      (p) =>
        (p.label.trim().length > 0 && p.summary.trim().length === 0) ||
        (p.label.trim().length === 0 && p.summary.trim().length > 0)
    );
    if (hasPartialRow) {
      onNotify?.(
        "Ada baris penomoran yang belum lengkap. Lengkapi nama & penjelasan bagian atau hapus baris kosongnya.",
        "error"
      );
      return;
    }

    const nextKelas =
      draftKelasList.length > 0
        ? [...draftKelasList].sort((a, b) => a - b)
        : model.kelasList;

    setSavingParts(true);
    try {
      const saveRes = await fetch(`/api/models/${encodeURIComponent(model.id)}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${authToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: model.title,
          mapel: draftMapel,
          topic: draftTopic.trim(),
          kelasList: nextKelas,
          description: model.description,
          funFact: model.funFact,
          parts: cleaned,
        }),
      });
      const saveData = (await saveRes.json().catch(() => ({}))) as {
        ok?: boolean;
        model?: CustomModelRecord;
        error?: string;
      };
      if (!saveRes.ok || !saveData.ok || !saveData.model) {
        throw new Error(saveData.error || "Gagal menyimpan penomoran & kelas.");
      }
      const nextParts = saveData.model.parts || [];
      setDetectedParts(nextParts);
      detectedPartsRef.current = nextParts;
      modelPartsRef.current = nextParts;
      if (selectedPartKey && !nextParts.some((p) => p.key === selectedPartKey)) {
        setSelectedPartKey(null);
      }
      setEditingParts(false);
      setPlacingPinMode(false);
      setRepositionKey(null);
      setFocusPartKey(null);
      onModelUpdated?.(saveData.model);
      const movedMeta =
        draftMapel !== model.mapel ||
        nextKelas.join(",") !== [...model.kelasList].sort((a, b) => a - b).join(",");
      onNotify?.(
        movedMeta
          ? `Tersimpan! Model dipindah ke ${draftMapel} · Kelas ${nextKelas.join(", ")} SD.`
          : "Penomoran & posisi bagian berhasil disimpan permanen!",
        "success"
      );
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : "Gagal menyimpan perubahan model.",
        "error"
      );
    } finally {
      setSavingParts(false);
    }
  };

  const playBlobAudio = (blobUrl: string, sessionId: number) => {
    const audio = new Audio(blobUrl);
    audioRef.current = audio;
    audio.playbackRate = 1.0;
    audio.onplay = () => {
      if (ttsSessionRef.current !== sessionId) return;
      setIsLoadingAudio(false);
      setIsSpeaking(true);
    };
    audio.onended = () => {
      if (ttsSessionRef.current !== sessionId) return;
      audioRef.current = null;
      setIsLoadingAudio(false);
      setIsSpeaking(false);
    };
    audio.onerror = () => {
      if (ttsSessionRef.current !== sessionId) return;
      audioRef.current = null;
      setIsLoadingAudio(false);
      setIsSpeaking(false);
    };
    audio.play().catch(() => {
      if (ttsSessionRef.current !== sessionId) return;
      audioRef.current = null;
      setIsLoadingAudio(false);
      setIsSpeaking(false);
    });
  };

  const speakWithBrowserFallback = (text: string, sessionId: number) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setIsLoadingAudio(false);
      setIsSpeaking(false);
      return;
    }
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "id-ID";
    utter.rate = 0.92;
    const voices = window.speechSynthesis.getVoices();
    const idVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("id"));
    const isMale = voiceStyle !== "bu_guru";
    const preferredVoice =
      idVoices.find((v) =>
        isMale
          ? /ardi|male|pria/i.test(v.name)
          : /gadis|damayanti|female/i.test(v.name)
      ) ||
      idVoices.find((v) => /google|natural|online|microsoft/i.test(v.name)) ||
      idVoices.find((v) => v.lang.toLowerCase() === "id-id") ||
      idVoices[0];
    if (preferredVoice) utter.voice = preferredVoice;
    utter.pitch = voiceStyle === "bu_guru" ? 1.04 : voiceStyle === "guru_pjok" ? 0.96 : 0.92;
    utter.onstart = () => {
      if (ttsSessionRef.current !== sessionId) return;
      setIsLoadingAudio(false);
      setIsSpeaking(true);
    };
    utter.onend = () => {
      if (ttsSessionRef.current !== sessionId) return;
      setIsLoadingAudio(false);
      setIsSpeaking(false);
    };
    utter.onerror = () => {
      if (ttsSessionRef.current !== sessionId) return;
      setIsLoadingAudio(false);
      setIsSpeaking(false);
    };
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
  };

  const speakText = async (text: string) => {
    if (!speechSupported) return;
    if (isSpeaking || isLoadingAudio) {
      stopSpeech();
      return;
    }
    const clean = normalizeSharedNarrationText(text);
    if (!clean) return;

    stopSpeech();
    setShowFloatingGuru(true);
    const sessionId = ttsSessionRef.current;

    // 1. Instant zero-delay playback from permanent SuperAdmin MP3 when text matches verbatim
    if (cloudGlbAudio && cloudGlbAudio.audioKey === glbAudioKey && cloudGlbAudio.text === clean) {
      playBlobAudio(cloudGlbAudio.blobUrl, sessionId);
      return;
    }

    const selectedVoice = getSelectedTtsVoice(voiceStyle);
    const cacheKey = `${voiceStyle}:${selectedVoice}:${clean}`;
    const cachedUrl = audioCacheRef.current.get(cacheKey);
    if (cachedUrl) {
      playBlobAudio(cachedUrl, sessionId);
      return;
    }

    // Use natural Indonesian neural teacher voice via shared MP3 or /api/tts when available
    if (getAuthToken) {
      setIsLoadingAudio(true);
      try {
        const sharedRecord = await fetchSharedMediaAudio(glbAudioKey, getAuthToken);
        if (ttsSessionRef.current !== sessionId) return;
        if (sharedRecord && sharedRecord.text === clean) {
          setCloudGlbAudio(sharedRecord);
          playBlobAudio(sharedRecord.blobUrl, sessionId);
          return;
        }
        const token = await getAuthToken();
        if (ttsSessionRef.current !== sessionId) return;
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (token) headers.Authorization = `Bearer ${token}`;

        const controller = new AbortController();
        abortTtsRef.current = controller;
        const res = await fetch("/api/tts", {
          method: "POST",
          headers,
          body: JSON.stringify({
            text: clean.slice(0, 2400),
            avatarStyle: voiceStyle,
            voice: selectedVoice,
          }),
          signal: controller.signal,
        });
        abortTtsRef.current = null;
        if (ttsSessionRef.current !== sessionId) return;
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const data = (await res.json()) as {
          ok?: boolean;
          audioBase64?: string;
          mimeType?: string;
        };
        if (!data.ok || !data.audioBase64) throw new Error("Audio kosong");

        const binary = atob(data.audioBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) {
          bytes[i] = binary.charCodeAt(i);
        }
        const blobUrl = URL.createObjectURL(
          new Blob([bytes], { type: data.mimeType || "audio/wav" })
        );
        audioCacheRef.current.set(cacheKey, blobUrl);
        playBlobAudio(blobUrl, sessionId);
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (ttsSessionRef.current !== sessionId) return;
        onNotify?.(
          "Suara AI sementara belum terhubung — memakai suara cadangan perangkat.",
          "info"
        );
      }
    }

    speakWithBrowserFallback(clean, sessionId);
  };

  const handleGenerateAiIndonesian = async () => {
    if (!getAuthToken || aiBusy) return;
    const authToken = await getAuthToken();
    if (!authToken) {
      onNotify?.("Sesi login tidak ditemukan. Silakan masuk ulang.", "error");
      return;
    }
    setAiBusy(true);
    try {
      const { system, prompt } = buildModelExplainPrompt({
        title: model.title,
        fileName: model.fileName,
        mapel: model.mapel,
        kelasList: model.kelasList,
        rawPartNames: rawNodeNames,
      });

      const genRes = await fetch("/api/generate", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${authToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ system, prompt }),
      });
      const genData = (await genRes.json().catch(() => ({}))) as {
        ok?: boolean;
        text?: string;
        error?: string;
      };
      if (!genRes.ok || !genData.ok || !genData.text) {
        throw new Error(genData.error || "Gagal membuat penjelasan otomatis.");
      }

      const parsed = JSON.parse(extractJsonBlock(genData.text)) as {
        title?: string;
        mapel?: string;
        kelasList?: number[];
        description?: string;
        funFact?: string;
        parts?: ModelPartInfo[];
      };

      const saveRes = await fetch(`/api/models/${encodeURIComponent(model.id)}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${authToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: parsed.title || model.title,
          mapel: parsed.mapel || model.mapel,
          kelasList: parsed.kelasList || model.kelasList,
          description: parsed.description || model.description,
          funFact: parsed.funFact || model.funFact,
          parts: Array.isArray(parsed.parts) ? parsed.parts : model.parts,
        }),
      });
      const saveData = (await saveRes.json().catch(() => ({}))) as {
        ok?: boolean;
        model?: CustomModelRecord;
        error?: string;
      };
      if (!saveRes.ok || !saveData.ok || !saveData.model) {
        throw new Error(saveData.error || "Gagal menyimpan penjelasan ke server.");
      }
      if (saveData.model.parts && saveData.model.parts.length > 0) {
        setDetectedParts(saveData.model.parts);
      }
      onModelUpdated?.(saveData.model);
      onNotify?.("Penjelasan Bahasa Indonesia berhasil dibuat & disimpan permanen!", "success");
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : "Gagal menyusun penjelasan Bahasa Indonesia.",
        "error"
      );
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <div
      ref={stageRef}
      className={
        isFullscreen
          ? "fixed inset-0 z-50 bg-[#050b16] p-3 sm:p-5 lg:p-6 overflow-y-auto space-y-4"
          : sidePanel
            ? "flex flex-col lg:flex-row lg:items-start gap-4"
            : "space-y-4"
      }
    >
      {/* Unified unobstructed 3D viewport + clean docked toolbar below */}
      <div
        className={`overflow-hidden rounded-3xl border border-slate-700/60 bg-[#0b1426] ${
          sidePanel && !isFullscreen ? "lg:flex-1 lg:min-w-0" : ""
        }`}
      >
        <div
          className={`relative w-full ${
            isFullscreen
              ? "h-[58vh] sm:h-[64vh] min-h-[360px]"
              : sidePanel
                ? "h-[340px] sm:h-[430px] lg:h-[520px]"
                : compact
                  ? "h-[300px] sm:h-[380px]"
                  : "h-[340px] sm:h-[460px] lg:h-[520px]"
          }`}
        >
          <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

          {loading && (
            <div className="absolute inset-0 bg-[#0b1426]/90 flex flex-col items-center justify-center gap-3 text-white p-6 text-center">
              <Loader2 className="w-8 h-8 text-sky-400 animate-spin" />
              <div className="space-y-1">
                <p className="text-sm sm:text-base font-bold">
                  Memuat Model 3D{loadPct !== null ? ` (${loadPct}%)` : "..."}
                </p>
                <p className="text-xs text-slate-300 truncate max-w-xs">{model.fileName}</p>
              </div>
            </div>
          )}

          {!loading && errorMsg && (
            <div className="absolute inset-0 bg-[#0b1426]/95 flex flex-col items-center justify-center gap-3 text-white p-6 text-center">
              <AlertTriangle className="w-9 h-9 text-amber-400" />
              <p className="text-sm sm:text-base font-bold max-w-md">{errorMsg}</p>
            </div>
          )}

          {/* Interactive 3D-Projected Numbered Pins Overlay (click to read, drag to move!) */}
          {!loading && !errorMsg && matchedPinKeys.length > 0 && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {detectedParts.map((part, idx) => {
                if (!matchedPinKeys.includes(part.key)) return null;
                const isSelected = selectedPartKey === part.key;
                const isDragging = draggingPinKey === part.key;
                const customColor = BRAIN_PART_BADGE_COLORS[part.key.toLowerCase()];
                return (
                  <button
                    key={part.key}
                    type="button"
                    ref={(node) => {
                      if (node) {
                        pinElementsRef.current.set(part.key, node);
                      } else {
                        pinElementsRef.current.delete(part.key);
                      }
                    }}
                    onPointerDown={(e) => handlePinPointerDown(e, part.key, idx)}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (dragMovedRef.current) {
                        dragMovedRef.current = false;
                        return;
                      }
                      setSelectedPartKey((prev) => (prev === part.key ? null : part.key));
                      if (editingParts) setFocusPartKey(part.key);
                    }}
                    title={
                      getAuthToken
                        ? `${idx + 1}. ${part.label || "Bagian baru"} — klik untuk baca, seret untuk geser posisi`
                        : `${idx + 1}. ${part.label}`
                    }
                    style={{
                      opacity: 0,
                      willChange: "transform, opacity",
                      touchAction: "none",
                      ...(customColor && !isSelected && !isDragging
                        ? {
                            backgroundColor: customColor.bg,
                            borderColor: customColor.border,
                            color: customColor.text,
                          }
                        : {}),
                    }}
                    className={`absolute top-0 left-0 inline-flex items-center gap-1.5 rounded-full border-2 font-extrabold transition-[background-color,border-color,color,box-shadow] duration-150 tabular-nums select-none ${
                      getAuthToken && (editingParts || placingPinMode)
                        ? "cursor-move"
                        : "cursor-pointer"
                    } ${
                      isDragging
                        ? "h-8 pl-1 pr-2.5 bg-amber-400 border-white text-[#051020] shadow-[0_0_0_4px_rgba(251,191,36,0.45)] scale-110"
                        : isSelected
                          ? "h-8 pl-1 pr-2.5 bg-[#38bdf8] border-white text-[#051020] shadow-[0_0_0_3px_rgba(56,189,248,0.35)]"
                          : customColor
                            ? "w-7 h-7 sm:w-8 sm:h-8 justify-center shadow-lg"
                            : lightBg
                              ? "w-7 h-7 sm:w-8 sm:h-8 justify-center bg-white/95 hover:bg-sky-100 border-slate-700 text-slate-900 shadow-md"
                              : "w-7 h-7 sm:w-8 sm:h-8 justify-center bg-[rgba(7,16,31,0.9)] hover:bg-[#38bdf8] hover:text-[#051020] border-sky-300 text-white shadow-md"
                    }`}
                  >
                    <span
                      className={
                        isSelected || isDragging
                          ? "w-6 h-6 rounded-full bg-[#051020] text-[#38bdf8] grid place-items-center text-[11px] font-extrabold shrink-0"
                          : "text-[11px] sm:text-xs leading-none"
                      }
                    >
                      {idx + 1}
                    </span>
                    {(isSelected || isDragging) && (
                      <span className="text-[11px] sm:text-xs font-bold whitespace-nowrap max-w-[140px] sm:max-w-[190px] truncate">
                        {part.label || `Bagian #${idx + 1}`}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Active Click-to-Place / Reposition Hint Chip */}
          {(placingPinMode || repositionKey) && !loading && !errorMsg && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 max-w-[90%] rounded-full bg-[#07101f]/95 border border-sky-400/70 pl-4 pr-2 py-1.5 flex items-center gap-2.5 text-xs text-white shadow-xl">
              <MapPin className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              <span className="truncate font-semibold">
                {repositionKey
                  ? "Klik titik baru pada gambar 3D untuk memindahkan nomor"
                  : "Klik titik pada gambar 3D untuk memasang nomor baru · Seret nomor untuk menggeser"}
              </span>
              <button
                type="button"
                onClick={() => {
                  setPlacingPinMode(false);
                  setRepositionKey(null);
                }}
                className="h-6 px-2.5 rounded-full bg-sky-400 text-[#051020] font-bold text-[11px] whitespace-nowrap shrink-0"
              >
                Selesai
              </button>
            </div>
          )}

          {/* Minimal Top-Left Badge only when a specific part is selected (keeps viewport calm!) */}
          {activePart && !placingPinMode && !repositionKey && (
            <div
              className={`pointer-events-none absolute top-3 left-3 max-w-[75%] sm:max-w-[320px] rounded-2xl border px-3 py-1.5 text-xs ${
                lightBg
                  ? "bg-white/92 border-slate-300 text-slate-900"
                  : "bg-[rgba(7,15,32,0.88)] border-sky-400/40 text-white"
              }`}
            >
              <div
                className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.08em] tabular-nums ${
                  lightBg ? "text-blue-700" : "text-sky-300"
                }`}
              >
                Bagian #{activePartNumber}
              </div>
              <div className="font-lentera font-bold text-xs sm:text-sm leading-snug line-clamp-1">
                {activePart.label || "Belum diberi nama"}
              </div>
            </div>
          )}

          {/* Compact Fullscreen / Exit button in top-right corner */}
          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            title={isFullscreen ? "Keluar layar penuh (Esc)" : "Mode layar penuh untuk TV/IFP"}
            className={`absolute top-3 right-3 h-9 px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition ${
              lightBg
                ? "bg-white/90 hover:bg-white border-slate-300 text-slate-900"
                : "bg-[rgba(7,15,32,0.82)] hover:bg-[rgba(15,28,54,0.95)] border-white/20 text-white"
            }`}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-4 h-4" />
                <span className="hidden sm:inline">Keluar</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-4 h-4" />
                <span className="hidden sm:inline">Layar Penuh</span>
              </>
            )}
          </button>
        </div>

        {/* Clean Docked Control Strip BELOW canvas — zero overlap on mobile & TV */}
        <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2 px-3 sm:px-5 py-2.5 bg-[#07101f] border-t border-white/10 text-xs text-white">
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              className={`h-9 px-3 sm:px-3.5 rounded-xl font-bold inline-flex items-center gap-1.5 transition ${
                autoRotate
                  ? "bg-[#38bdf8] text-[#051020]"
                  : "bg-white/10 text-slate-200 hover:bg-white/20"
              }`}
            >
              {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>Putar</span>
            </button>

            {clips.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setPlayingAnim((v) => !v)}
                  className="h-9 px-3 sm:px-3.5 rounded-xl bg-lime-400 text-[#07101d] font-bold inline-flex items-center gap-1.5"
                >
                  {playingAnim ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>Animasi</span>
                </button>
                <div
                  className="inline-flex items-center h-9 rounded-xl bg-slate-800/90 border border-slate-600/80 p-0.5 tabular-nums"
                  role="group"
                  aria-label="Kecepatan animasi"
                  title="Atur kecepatan gerakan animasi"
                >
                  {[0.25, 0.5, 1, 1.5, 2].map((spd) => {
                    const active = animSpeed === spd;
                    return (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => setAnimSpeed(spd)}
                        className={`h-full px-2 rounded-lg text-[11px] font-bold transition whitespace-nowrap ${
                          active
                            ? "bg-lime-400 text-[#07101d]"
                            : "text-slate-200 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        {spd}×
                      </button>
                    );
                  })}
                </div>
                {clips.length > 1 && (
                  <select
                    aria-label="Pilih animasi model"
                    value={activeClipIdx}
                    onChange={(e) => setActiveClipIdx(Number(e.target.value))}
                    className="h-9 px-2.5 rounded-xl bg-slate-800 border border-slate-600 text-xs text-white"
                  >
                    {clips.map((name, i) => (
                      <option key={i} value={i}>
                        {name}
                      </option>
                    ))}
                  </select>
                )}
              </>
            )}

            {matchedPinKeys.length > 0 && (
              <button
                type="button"
                onClick={() => setShowPins((v) => !v)}
                className={`h-9 px-3 rounded-xl font-semibold inline-flex items-center gap-1.5 transition ${
                  showPins
                    ? "bg-emerald-400 text-[#051020]"
                    : "bg-white/10 text-slate-200 hover:bg-white/20"
                }`}
                title="Tampilkan atau sembunyikan angka penomoran langsung di atas gambar 3D"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Nomor</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setWireframe((v) => !v)}
              className={`h-9 px-3 rounded-xl font-semibold inline-flex items-center gap-1.5 transition ${
                wireframe
                  ? "bg-amber-400 text-[#07101d]"
                  : "bg-white/10 text-slate-200 hover:bg-white/20"
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>Rangka</span>
            </button>

            <button
              type="button"
              onClick={() => setLightBg((v) => !v)}
              className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-slate-100 font-semibold inline-flex items-center gap-1.5 transition"
            >
              {lightBg ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
              <span>{lightBg ? "Gelap" : "Terang"}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                resetReqRef.current += 1;
              }}
              className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-slate-100 font-semibold inline-flex items-center gap-1.5 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>

            {getAuthToken && (
              <button
                type="button"
                onClick={togglePlacingPinMode}
                title="Klik langsung pada gambar 3D untuk memasang nomor baru atau seret nomor untuk menggeser"
                className={`h-9 px-3.5 rounded-xl font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
                  placingPinMode
                    ? "bg-sky-400 text-[#051020] shadow-[0_0_0_2px_rgba(56,189,248,0.4)]"
                    : "bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200"
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>{placingPinMode ? "Selesai Pasang" : "+ Pasang Nomor"}</span>
              </button>
            )}
          </div>

          <span className="hidden md:inline text-xs text-slate-400">
            {getAuthToken
              ? "Klik nomor untuk baca · Seret nomor untuk geser · Putar/zoom bebas"
              : "Geser untuk putar · Cubit/gulir untuk zoom · Klik objek"}
          </span>
        </div>

        {!loading && !errorMsg && detectedParts.length > 0 && matchedPinKeys.length === 0 && (
          <div className="px-4 py-2 bg-slate-900/80 border-t border-white/10 text-[11px] sm:text-xs text-slate-300 text-center">
            Model ini menyatu dalam 1 lapisan 3D tanpa nama bagian terpisah. Klik{" "}
            <strong className="text-sky-300">+ Pasang Nomor</strong> di atas atau{" "}
            <strong className="text-sky-300">Pindah Posisi</strong> di editor untuk menempelkan angka langsung di gambar 3D.
          </div>
        )}
      </div>

      {/* Spacious Indonesian Explanation & Interactive Parts Panel */}
      <div
        className={`rounded-3xl bg-[#07101f] border border-sky-400/25 p-4 sm:p-6 text-white space-y-4 ${
          sidePanel && !isFullscreen
            ? "lg:w-[360px] xl:w-[400px] lg:shrink-0 lg:max-h-[585px] lg:overflow-y-auto"
            : "lg:p-7 space-y-5"
        }`}
      >
        <div className="flex flex-col gap-3 pb-4 border-b border-white/10">
          <div
            className={`flex flex-col justify-between gap-3 ${
              sidePanel && !isFullscreen ? "" : "sm:flex-row sm:items-start"
            }`}
          >
            <div className="space-y-1.5 min-w-0">
              <div className="text-xs font-semibold text-sky-300 tabular-nums">
                {model.topic ? `${model.topic}` : `${model.mapel}`}
                {model.kelasList && model.kelasList.length > 0
                  ? ` · Kelas ${model.kelasList.join(", ")} SD`
                  : ""}
                {model.sizeBytes ? ` · ${formatBytes(model.sizeBytes)}` : ""}
              </div>
              <h3
                className={`font-lentera font-extrabold text-white leading-tight flex flex-wrap items-center gap-2 ${
                  sidePanel && !isFullscreen
                    ? "text-lg sm:text-xl"
                    : "text-xl sm:text-2xl lg:text-3xl gap-2.5"
                }`}
              >
                {activePartNumber !== null && (
                  <span className="inline-flex items-center justify-center min-w-[32px] h-8 px-2.5 rounded-full bg-sky-400 text-[#051020] text-sm sm:text-base font-extrabold tabular-nums">
                    {activePartNumber}
                  </span>
                )}
                <span>{activePart ? activePart.label : model.title}</span>
                {activePart?.role ? (
                  <span className="text-sm sm:text-base font-semibold text-amber-300">
                    — {activePart.role}
                  </span>
                ) : null}
              </h3>
            </div>

            {/* Primary Student-Facing Controls */}
            <div className="flex flex-wrap items-center gap-2 shrink-0 self-start">
              {detectedParts.length > 0 && (
                <div className="inline-flex items-center rounded-full bg-white/10 border border-white/15 p-0.5">
                  <button
                    type="button"
                    title="Bagian sebelumnya"
                    onClick={() => {
                      if (activePartIdx <= 0) {
                        setSelectedPartKey(detectedParts[detectedParts.length - 1].key);
                      } else {
                        setSelectedPartKey(detectedParts[activePartIdx - 1].key);
                      }
                    }}
                    className="h-9 w-9 rounded-full grid place-items-center text-slate-100 hover:bg-white/15 transition"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="px-2.5 text-xs font-bold text-slate-100 tabular-nums">
                    {activePartNumber ?? 0}/{detectedParts.length}
                  </span>
                  <button
                    type="button"
                    title="Bagian berikutnya"
                    onClick={() => {
                      if (activePartIdx < 0 || activePartIdx >= detectedParts.length - 1) {
                        setSelectedPartKey(detectedParts[0].key);
                      } else {
                        setSelectedPartKey(detectedParts[activePartIdx + 1].key);
                      }
                    }}
                    className="h-9 w-9 rounded-full grid place-items-center text-slate-100 hover:bg-white/15 transition"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {speechSupported && (
                <div className="inline-flex flex-wrap items-center gap-1.5">
                  {getAuthToken && (
                    <div
                      className="inline-flex items-center h-10 rounded-full bg-white/10 border border-white/15 p-0.5 text-[11px] font-bold"
                      role="group"
                      aria-label="Pilih suara guru"
                    >
                      {(
                        [
                          { id: "bu_guru", label: "Bu Guru" },
                          { id: "pak_guru", label: "Pak Guru" },
                          { id: "guru_pjok", label: "PJOK" },
                        ] as Array<{ id: MateriAvatarStyle; label: string }>
                      ).map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            stopSpeech();
                            setVoiceStyle(v.id);
                          }}
                          className={`h-full px-2.5 rounded-full transition whitespace-nowrap ${
                            voiceStyle === v.id
                              ? v.id === "guru_pjok"
                                ? "bg-emerald-400 text-[#051020]"
                                : "bg-white text-[#051020]"
                              : "text-slate-200 hover:text-white"
                          }`}
                        >
                          {v.label}
                        </button>
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowFloatingGuru((v) => !v)}
                    title={showFloatingGuru ? "Sembunyikan karakter guru" : "Tampilkan karakter guru (bisa digeser & diubah ukurannya)"}
                    className={`h-10 px-3 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border transition whitespace-nowrap ${
                      showFloatingGuru
                        ? "bg-amber-400 border-amber-300 text-[#051020]"
                        : "bg-white/10 border-white/15 text-slate-100 hover:bg-white/20"
                    }`}
                  >
                    <span>{showFloatingGuru ? "Guru: Aktif" : "Karakter Guru"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!isSpeaking && !isLoadingAudio) {
                        setShowFloatingGuru(true);
                      }
                      if (activePart) {
                        void speakText(
                          `Bagian ${activePartNumber}. ${activePart.label}. ${activePart.summary} ${
                            activePart.funFact ? `Tahukah kamu? ${activePart.funFact}` : ""
                          }`
                        );
                      } else {
                        void speakText(
                          `${model.title}. ${model.description} ${
                            model.funFact ? `Tahukah kamu? ${model.funFact}` : ""
                          }`
                        );
                      }
                    }}
                    className={`h-10 px-4 sm:px-5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition whitespace-nowrap ${
                      isSpeaking || isLoadingAudio
                        ? "bg-rose-500 hover:bg-rose-600 text-white"
                        : "bg-[#38bdf8] hover:brightness-105 text-[#051020]"
                    }`}
                  >
                    {isLoadingAudio ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : isSpeaking ? (
                      <Square className="w-3.5 h-3.5" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                    <span>
                      {isLoadingAudio
                        ? "Menyiapkan..."
                        : isSpeaking
                          ? "Hentikan"
                          : "Bacakan"}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Subtle Secondary Teacher Tools Row */}
          {getAuthToken && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => (editingParts ? setEditingParts(false) : openPartsEditor())}
                className={`h-8 px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition border whitespace-nowrap shrink-0 ${
                  editingParts
                    ? "bg-sky-400/20 border-sky-400 text-sky-200"
                    : "bg-sky-500/10 hover:bg-sky-500/20 border-sky-400/40 text-sky-200"
                }`}
                title="Pindah kelas/mapel serta tambah, ubah urutan, atau edit penomoran dan penjelasan bagian 3D"
              >
                {editingParts ? <X className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />}
                <span>{editingParts ? "Tutup Editor" : "Edit Penomoran & Pindah Kelas"}</span>
              </button>

              <button
                type="button"
                disabled={aiBusy}
                onClick={() => void handleGenerateAiIndonesian()}
                className="h-8 px-3.5 rounded-full bg-amber-400/15 hover:bg-amber-400/25 border border-amber-300/40 text-amber-200 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 transition"
                title="Terjemahkan semua bagian & buat penjelasan Bahasa Indonesia otomatis dengan AI"
              >
                {aiBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Wand2 className="w-3.5 h-3.5" />
                )}
                <span>{aiBusy ? "Menyusun..." : "Penjelasan AI (ID)"}</span>
              </button>

              {isSuperAdmin && (
                <button
                  type="button"
                  disabled={isSavingMp3 || !currentNarrationText}
                  onClick={async () => {
                    if (!getAuthToken || isSavingMp3 || !currentNarrationText) return;
                    setIsSavingMp3(true);
                    try {
                      const { savedToCloud, audio } = await generateAndSaveSharedMediaAudio(
                        {
                          audioKey: glbAudioKey,
                          kind: "glb",
                          title: activePart ? `${model.title} - ${activePart.label}` : model.title,
                          text: currentNarrationText,
                          voice: getSelectedTtsVoice(voiceStyle),
                        },
                        getAuthToken
                      );
                      setCloudGlbAudio(audio);
                      onNotify?.(
                        savedToCloud
                          ? `MP3 permanen "${activePart ? activePart.label : model.title}" tersimpan! Semua sekolah langsung memutar tanpa delay.`
                          : "MP3 siap di sesi ini, tetapi gagal disimpan ke penyimpanan bersama.",
                        savedToCloud ? "success" : "info"
                      );
                    } catch (err) {
                      onNotify?.(
                        err instanceof Error ? err.message : "Gagal menyimpan audio MP3 permanen.",
                        "error"
                      );
                    } finally {
                      setIsSavingMp3(false);
                    }
                  }}
                  className={`h-8 px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 transition border whitespace-nowrap shrink-0 ${
                    cloudGlbAudioMatches
                      ? "bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-400/55 text-emerald-200"
                      : "bg-amber-500/20 hover:bg-amber-500/30 border-amber-400/55 text-amber-200"
                  }`}
                  title={
                    cloudGlbAudioMatches
                      ? "Perbarui audio MP3 permanen untuk tampilan/bagian 3D ini"
                      : "Buat & simpan audio MP3 permanen dari penjelasan 3D ini agar semua sekolah langsung memutar tanpa delay"
                  }
                >
                  {isSavingMp3 ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isSavingMp3
                      ? "Menyimpan MP3..."
                      : cloudGlbAudioMatches
                        ? "Perbarui MP3"
                        : "Simpan MP3"}
                  </span>
                </button>
              )}

              {cloudGlbAudioMatches && (
                <span className="text-[11px] font-medium text-emerald-300/90 whitespace-nowrap">
                  MP3 Permanen Siap
                </span>
              )}
            </div>
          )}
        </div>

        {/* Active Explanation Text (whole model OR clicked Indonesian part) */}
        {!editingParts && (
          <>
            <p className="text-sm sm:text-base lg:text-lg text-slate-100 leading-relaxed">
              {activePart ? activePart.summary : model.description}
            </p>

            {(activePart?.funFact || (!activePart && model.funFact)) && (
              <div className="rounded-2xl bg-amber-400/10 border border-amber-300/30 p-4 sm:p-5 space-y-1.5">
                <div className="text-xs sm:text-sm font-extrabold text-amber-300 inline-flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  <span>Tahukah Kamu?</span>
                </div>
                <p className="text-sm sm:text-base text-amber-50 leading-relaxed">
                  {activePart?.funFact || model.funFact}
                </p>
              </div>
            )}
          </>
        )}

        {/* Interactive Move-Class & Numbered Parts Editor for Teachers */}
        {editingParts && (
          <div className="rounded-2xl bg-[#0c1a33] border border-sky-400/35 p-4 sm:p-5 space-y-4">
            {/* Move Class / Subject / Topic Bar */}
            <div className="rounded-2xl bg-[#07101f] border border-white/10 p-3.5 space-y-3">
              <div className="text-xs font-bold text-amber-300">
                Pindah Kelas, Mata Pelajaran &amp; Topik
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-slate-300 block">
                    Mata Pelajaran
                  </label>
                  <select
                    aria-label="Mata pelajaran model 3D"
                    value={draftMapel}
                    onChange={(e) => setDraftMapel(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl bg-slate-900 border border-white/15 text-xs text-white focus:border-sky-400 outline-none"
                  >
                    {mapelOptions.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-slate-300 block">
                    Topik / Kelompok (opsional)
                  </label>
                  <input
                    type="text"
                    value={draftTopic}
                    onChange={(e) => setDraftTopic(e.target.value)}
                    placeholder="Cth: Tubuh Manusia, Bangun Ruang, Alat Musik Nusantara"
                    className="w-full h-9 px-3 rounded-xl bg-slate-900 border border-white/15 text-xs text-white focus:border-sky-400 outline-none"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-[11px] font-medium text-slate-300">Kelas SD:</span>
                {[1, 2, 3, 4, 5, 6].map((k) => {
                  const active = draftKelasList.includes(k);
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() =>
                        setDraftKelasList((prev) =>
                          prev.includes(k)
                            ? prev.length > 1
                              ? prev.filter((x) => x !== k)
                              : prev
                            : [...prev, k].sort((a, b) => a - b)
                        )
                      }
                      className={`h-8 w-8 rounded-lg font-bold border transition tabular-nums ${
                        active
                          ? "bg-amber-400 text-[#051020] border-amber-400"
                          : "bg-slate-900 border-white/15 text-slate-200 hover:border-amber-300/60"
                      }`}
                    >
                      {k}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
              <div>
                <h4 className="text-sm font-bold text-white">
                  Edit Penomoran &amp; Penjelasan Bagian ({draftParts.length})
                </h4>
                <p className="text-[11px] text-slate-300">
                  Urutan di bawah otomatis menjadi nomor 1, 2, 3… dan tersimpan permanen di server.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setDraftParts((prev) => [
                    ...prev,
                    {
                      key: `bagian_${Date.now().toString(36)}`,
                      label: "",
                      role: "",
                      summary: "",
                      funFact: "",
                    },
                  ])
                }
                className="h-8 px-3 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold text-sky-200 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Nomor Bagian</span>
              </button>
            </div>

            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {draftParts.map((part, idx) => (
                <div
                  key={`${part.key}_${idx}`}
                  className={`rounded-2xl bg-[#07101f] border p-3.5 space-y-2.5 transition ${
                    focusPartKey === part.key || repositionKey === part.key
                      ? "border-sky-400/80 shadow-[0_0_0_2px_rgba(56,189,248,0.18)]"
                      : "border-white/10"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-bold text-sky-300 tabular-nums">
                      <span className="w-6 h-6 rounded-full bg-sky-400 text-[#051020] grid place-items-center text-[11px] font-extrabold">
                        {idx + 1}
                      </span>
                      <span>Bagian #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setShowPins(true);
                          showPinsRef.current = true;
                          setAutoRotate(false);
                          setPlacingPinMode(false);
                          setRepositionKey((prev) =>
                            prev === part.key ? null : part.key
                          );
                          setSelectedPartKey(part.key);
                          stageRef.current?.scrollIntoView({
                            behavior: "smooth",
                            block: "center",
                          });
                        }}
                        title="Klik titik di gambar 3D untuk menempatkan atau memindahkan nomor ini"
                        className={`h-6 px-2.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 border transition whitespace-nowrap ${
                          repositionKey === part.key
                            ? "bg-sky-400 border-sky-300 text-[#051020]"
                            : "bg-white/5 hover:bg-sky-500/20 border-white/15 text-sky-200"
                        }`}
                      >
                        <MapPin className="w-3 h-3" />
                        <span>
                          {repositionKey === part.key
                            ? "Klik di Gambar..."
                            : part.anchor
                              ? "Pindah Titik 3D"
                              : "Pasang di Gambar"}
                        </span>
                      </button>
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        title="Naikkan urutan"
                        onClick={() =>
                          setDraftParts((prev) => {
                            const next = [...prev];
                            [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                            return next;
                          })
                        }
                        className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-30 grid place-items-center text-slate-200"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === draftParts.length - 1}
                        title="Turunkan urutan"
                        onClick={() =>
                          setDraftParts((prev) => {
                            const next = [...prev];
                            [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                            return next;
                          })
                        }
                        className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-30 grid place-items-center text-slate-200"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Hapus bagian ini"
                        onClick={() =>
                          setDraftParts((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="w-7 h-7 rounded-lg bg-rose-500/20 hover:bg-rose-500/40 grid place-items-center text-rose-200"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={part.label}
                      placeholder="Nama bagian (cth: Paru-Paru Kiri)"
                      onChange={(e) =>
                        setDraftParts((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, label: e.target.value } : item
                          )
                        )
                      }
                      className="h-9 px-3 rounded-xl bg-slate-900 border border-white/15 text-xs text-white focus:border-sky-400 outline-none"
                    />
                    <input
                      type="text"
                      value={part.role || ""}
                      placeholder="Peran singkat (cth: Organ Pernapasan)"
                      onChange={(e) =>
                        setDraftParts((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, role: e.target.value } : item
                          )
                        )
                      }
                      className="h-9 px-3 rounded-xl bg-slate-900 border border-white/15 text-xs text-white focus:border-sky-400 outline-none"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={part.summary}
                    placeholder="Penjelasan jelas dalam Bahasa Indonesia untuk siswa SD..."
                    onChange={(e) =>
                      setDraftParts((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, summary: e.target.value } : item
                        )
                      )
                    }
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-white/15 text-xs text-white focus:border-sky-400 outline-none resize-y"
                  />
                  <input
                    type="text"
                    value={part.funFact || ""}
                    placeholder="Fakta unik singkat (opsional)"
                    onChange={(e) =>
                      setDraftParts((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, funFact: e.target.value } : item
                        )
                      )
                    }
                    className="w-full h-8 px-3 rounded-xl bg-slate-900 border border-white/10 text-[11px] text-amber-100 focus:border-amber-300 outline-none"
                  />
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setEditingParts(false)}
                className="h-9 px-4 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold text-slate-200"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={savingParts}
                onClick={() => void handleSaveEditedParts()}
                className="h-9 px-4 rounded-full bg-emerald-400 hover:brightness-105 text-[#051020] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                {savingParts ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>{savingParts ? "Menyimpan..." : "Simpan Perubahan"}</span>
              </button>
            </div>
          </div>
        )}

        {/* Helpful empty CTA when model has no numbered parts yet */}
        {!editingParts && detectedParts.length === 0 && (
          <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-white/[0.03] px-4 py-3.5">
            <div className="space-y-0.5">
              <p className="text-xs sm:text-sm font-semibold text-white">
                Belum ada penomoran bagian pada model ini
              </p>
              <p className="text-[11px] sm:text-xs text-slate-300">
                Tambahkan nomor 1, 2, 3 beserta penjelasan ramah siswa SD secara manual, atau susun otomatis dengan AI.
              </p>
            </div>
            {getAuthToken && (
              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setPlacingPinMode(true);
                    setAutoRotate(false);
                    setShowPins(true);
                    showPinsRef.current = true;
                    stageRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                  }}
                  className="h-9 px-4 rounded-full bg-sky-400 hover:brightness-105 text-[#051020] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Klik Pasang Nomor di Gambar</span>
                </button>
                <button
                  type="button"
                  onClick={() => openPartsEditor()}
                  className="h-9 px-4 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Manual</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Clickable Numbered Indonesian Parts Switcher + Overview List */}
        {!editingParts && detectedParts.length > 0 && (
          <div className="pt-3 border-t border-white/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-sky-300 inline-flex items-center gap-1.5 tabular-nums">
                <Layers className="w-3.5 h-3.5" />
                <span>Penomoran Bagian Bahasa Indonesia ({detectedParts.length})</span>
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowNumberedList((v) => !v)}
                  className="text-[11px] font-semibold text-sky-200 hover:text-white inline-flex items-center gap-1"
                >
                  <ListOrdered className="w-3.5 h-3.5" />
                  <span>{showNumberedList ? "Tutup Daftar Lengkap" : "Lihat Daftar Bernomor"}</span>
                </button>
                {activePart && (
                  <button
                    type="button"
                    onClick={() => setSelectedPartKey(null)}
                    className="text-[11px] font-semibold text-amber-300 hover:underline"
                  >
                    Ringkasan Umum
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedPartKey(null)}
                className={`h-9 px-4 rounded-full text-xs sm:text-sm font-semibold transition ${
                  !selectedPartKey
                    ? "bg-amber-400 text-[#07101d]"
                    : "bg-white/10 text-slate-200 hover:bg-white/20"
                }`}
              >
                Ringkasan Umum
              </button>
              {detectedParts.map((part, idx) => {
                const active = selectedPartKey === part.key;
                return (
                  <button
                    key={part.key}
                    type="button"
                    onClick={() => setSelectedPartKey(part.key)}
                    className={`h-9 pl-1.5 pr-3.5 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition tabular-nums ${
                      active
                        ? "bg-[#38bdf8] text-[#051020]"
                        : "bg-white/10 text-slate-200 hover:bg-white/20"
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full grid place-items-center text-[11px] font-extrabold ${
                        active
                          ? "bg-[#051020] text-[#38bdf8]"
                          : "bg-white/15 text-sky-200"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span>{part.label}</span>
                  </button>
                );
              })}
            </div>

            {(showNumberedList || (sidePanel && !isFullscreen)) && (
              <ol className={`grid grid-cols-1 gap-2.5 pt-1 ${sidePanel && !isFullscreen ? "" : "md:grid-cols-2 gap-3"}`}>
                {detectedParts.map((part, idx) => {
                  const active = selectedPartKey === part.key;
                  return (
                    <li key={part.key}>
                      <button
                        type="button"
                        onClick={() => setSelectedPartKey(part.key)}
                        className={`w-full text-left rounded-2xl border p-4 transition flex items-start gap-3.5 ${
                          active
                            ? "bg-sky-400/15 border-sky-400/60"
                            : "bg-white/[0.03] border-white/10 hover:border-sky-400/35"
                        }`}
                      >
                        <span
                          className={`w-8 h-8 rounded-full grid place-items-center text-xs sm:text-sm font-extrabold shrink-0 mt-0.5 tabular-nums ${
                            active
                              ? "bg-[#38bdf8] text-[#051020]"
                              : "bg-white/15 text-sky-200"
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0 space-y-1">
                          <div className="text-sm font-bold text-white leading-snug">
                            {part.label}
                            {part.role ? (
                              <span className="text-xs font-medium text-amber-300">
                                {" "}
                                · {part.role}
                              </span>
                            ) : null}
                          </div>
                          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                            {part.summary}
                          </p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        )}
      </div>

      {/* Draggable & Resizable Floating Teacher Video Presenter inside Lab 3D */}
      {showFloatingGuru && (
        <FloatingTeacherPresenter
          avatarStyle={voiceStyle}
          isTalking={isSpeaking || isLoadingAudio}
          onChangeAvatar={(next) => {
            stopSpeech();
            setVoiceStyle(next);
          }}
          onHide={() => setShowFloatingGuru(false)}
          storageKey="lentera_lab3d_presenter_guru_v1"
          defaultScale={0.85}
          bottomClearance={48}
          zIndexClass="z-[70]"
        />
      )}
    </div>
  );
};
