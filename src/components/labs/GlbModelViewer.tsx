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
import { CustomModelRecord, formatBytes } from "../../utils/customModels";
import {
  ModelPartInfo,
  buildModelExplainPrompt,
  isNoisePartName,
  matchIndonesianPart,
  translateFallbackPartLabel,
} from "../../utils/glbGlossary";

interface GlbModelViewerProps {
  model: CustomModelRecord;
  compact?: boolean;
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

export const GlbModelViewer: React.FC<GlbModelViewerProps> = ({
  model,
  compact = false,
  getAuthToken,
  onModelUpdated,
  onNotify,
}) => {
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
  const [showNumberedList, setShowNumberedList] = useState(false);
  const [editingParts, setEditingParts] = useState(false);
  const [draftParts, setDraftParts] = useState<ModelPartInfo[]>([]);
  const [savingParts, setSavingParts] = useState(false);

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechSupported] = useState(
    () => typeof window !== "undefined" && "speechSynthesis" in window
  );

  const autoRotateRef = useRef(autoRotate);
  const wireframeRef = useRef(wireframe);
  const lightBgRef = useRef(lightBg);
  const playingAnimRef = useRef(playingAnim);
  const activeClipRef = useRef(activeClipIdx);
  const selectedPartKeyRef = useRef<string | null>(selectedPartKey);
  const resetReqRef = useRef(0);
  const modelPartsRef = useRef<ModelPartInfo[] | undefined>(model.parts);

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
    activeClipRef.current = activeClipIdx;
  }, [activeClipIdx]);

  useEffect(() => {
    selectedPartKeyRef.current = selectedPartKey;
  }, [selectedPartKey]);

  useEffect(() => {
    modelPartsRef.current = model.parts;
    if (model.parts && model.parts.length > 0) {
      setDetectedParts(model.parts);
    }
  }, [model.parts]);

  useEffect(() => {
    setEditingParts(false);
    setShowNumberedList(false);
  }, [model.id]);

  const stopSpeech = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  useEffect(() => {
    stopSpeech();
    setSelectedPartKey(null);
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [model.id]);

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

    const clickableMeshes: THREE.Mesh[] = [];
    const savedEmissive = new Map<
      THREE.MeshStandardMaterial,
      { color: THREE.Color; intensity: number }
    >();
    let lastHighlightedKey: string | null = null;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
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
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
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
        root.traverse((obj) => {
          if (!(obj instanceof THREE.Mesh)) return;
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
          for (const cn of candidateNames) {
            const m = matchIndonesianPart(cn, modelPartsRef.current);
            if (m) {
              matched = m;
              break;
            }
          }

          if (matched) {
            obj.userData.partKey = matched.key;
            clickableMeshes.push(obj);
            if (!partsMap.has(matched.key.toLowerCase())) {
              partsMap.set(matched.key.toLowerCase(), matched);
            }
          } else if (candidateNames.length > 0) {
            // Still make named meshes clickable using translated fallback label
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
          setDetectedParts(Array.from(partsMap.values()).slice(0, 20));
        }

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
          mixer.update(dt);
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

  const openPartsEditor = () => {
    setDraftParts(
      detectedParts.length > 0
        ? detectedParts.map((p) => ({ ...p }))
        : [
            {
              key: `bagian_1`,
              label: "Bagian 1",
              role: "Bagian Utama",
              summary: "Tulis penjelasan ramah siswa SD untuk bagian ini.",
            },
          ]
    );
    setEditingParts(true);
    setShowNumberedList(false);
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
      }))
      .filter((p) => p.label.length > 0 && p.summary.length > 0);

    if (cleaned.length === 0) {
      onNotify?.("Isi minimal 1 bagian lengkap (nama dan penjelasan).", "error");
      return;
    }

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
          mapel: model.mapel,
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
        throw new Error(saveData.error || "Gagal menyimpan daftar bagian.");
      }
      const nextParts = saveData.model.parts || cleaned;
      setDetectedParts(nextParts);
      modelPartsRef.current = nextParts;
      if (selectedPartKey && !nextParts.some((p) => p.key === selectedPartKey)) {
        setSelectedPartKey(null);
      }
      setEditingParts(false);
      onModelUpdated?.(saveData.model);
      onNotify?.("Penomoran & penjelasan bagian berhasil disimpan permanen!", "success");
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : "Gagal menyimpan perubahan bagian.",
        "error"
      );
    } finally {
      setSavingParts(false);
    }
  };

  const speakText = (text: string) => {
    if (!speechSupported) return;
    if (isSpeaking) {
      stopSpeech();
      return;
    }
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
    <div className="space-y-4">
      <div
        className={`relative w-full overflow-hidden rounded-3xl border border-slate-700/60 bg-[#0b1426] ${
          compact ? "h-[360px] sm:h-[420px]" : "h-[430px] sm:h-[520px]"
        }`}
      >
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {loading && (
          <div className="absolute inset-0 bg-[#0b1426]/90 flex flex-col items-center justify-center gap-3 text-white p-6 text-center">
            <Loader2 className="w-8 h-8 text-sky-400 animate-spin" />
            <div className="space-y-0.5">
              <p className="text-sm font-bold">
                Memuat Model 3D{loadPct !== null ? ` (${loadPct}%)` : "..."}
              </p>
              <p className="text-xs text-slate-300 truncate max-w-xs">{model.fileName}</p>
            </div>
          </div>
        )}

        {!loading && errorMsg && (
          <div className="absolute inset-0 bg-[#0b1426]/95 flex flex-col items-center justify-center gap-3 text-white p-6 text-center">
            <AlertTriangle className="w-9 h-9 text-amber-400" />
            <p className="text-sm font-bold max-w-md">{errorMsg}</p>
          </div>
        )}

        {/* Top-Left Live Selected Part / Model Badge */}
        <div
          className={`pointer-events-none absolute top-3.5 left-3.5 max-w-[290px] rounded-2xl border px-3.5 py-2 text-xs ${
            lightBg
              ? "bg-white/92 border-slate-300 text-slate-900"
              : "bg-[rgba(7,15,32,0.88)] border-sky-400/35 text-white"
          }`}
        >
          <div
            className={`text-[10px] font-bold uppercase tracking-[0.12em] tabular-nums ${
              lightBg ? "text-blue-700" : "text-sky-300"
            }`}
          >
            {activePart
              ? `Bagian #${activePartNumber} · ${activePart.role || "Model 3D"}`
              : `3D GLB · ${model.mapel} · Kls ${model.kelasList.join(", ")}`}
          </div>
          <div className="font-lentera font-extrabold text-sm leading-snug mt-0.5 line-clamp-2">
            {activePart ? activePart.label : model.title}
          </div>
          {!activePart && detectedParts.length > 0 && (
            <div className={`text-[10px] mt-0.5 ${lightBg ? "text-slate-600" : "text-slate-300"}`}>
              Klik bagian 3D atau nomor di bawah
            </div>
          )}
        </div>

        {/* Bottom Interactive Controls */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(94%,780px)] flex flex-wrap items-center justify-center gap-1.5 rounded-2xl bg-[rgba(7,15,32,0.9)] border border-sky-400/35 px-3 py-2 text-[11px] text-white">
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className={`h-7 px-2.5 rounded-lg font-bold inline-flex items-center gap-1 transition ${
              autoRotate
                ? "bg-[#38bdf8] text-[#051020]"
                : "bg-white/10 text-slate-200 hover:bg-white/20"
            }`}
          >
            {autoRotate ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>Putar</span>
          </button>

          {clips.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setPlayingAnim((v) => !v)}
                className="h-7 px-2.5 rounded-lg bg-lime-400 text-[#07101d] font-bold inline-flex items-center gap-1"
              >
                {playingAnim ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>Animasi</span>
              </button>
              {clips.length > 1 && (
                <select
                  aria-label="Pilih animasi model"
                  value={activeClipIdx}
                  onChange={(e) => setActiveClipIdx(Number(e.target.value))}
                  className="h-7 px-2 rounded-lg bg-slate-800 border border-slate-600 text-[11px] text-white"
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

          <button
            type="button"
            onClick={() => setWireframe((v) => !v)}
            className={`h-7 px-2.5 rounded-lg font-semibold inline-flex items-center gap-1 transition ${
              wireframe
                ? "bg-amber-400 text-[#07101d]"
                : "bg-white/10 text-slate-200 hover:bg-white/20"
            }`}
          >
            <Grid className="w-3 h-3" />
            <span>Rangka</span>
          </button>

          <button
            type="button"
            onClick={() => setLightBg((v) => !v)}
            className="h-7 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-100 font-semibold inline-flex items-center gap-1 transition"
          >
            {lightBg ? <Moon className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
            <span>{lightBg ? "Gelap" : "Terang"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              resetReqRef.current += 1;
            }}
            className="h-7 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-100 font-semibold inline-flex items-center gap-1 transition"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Indonesian Explanation & Interactive Parts Panel */}
      <div className="rounded-3xl bg-[#07101f] border border-sky-400/30 p-5 sm:p-6 text-white space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3.5 border-b border-white/10">
          <div className="space-y-1 min-w-0">
            <div className="text-[11px] font-bold text-sky-300 tabular-nums">
              {model.mapel} · Kelas {model.kelasList.join(", ")} SD
              {model.sizeBytes ? ` · ${formatBytes(model.sizeBytes)}` : ""}
              {model.source === "folder"
                ? " · Tersimpan di Proyek"
                : model.source === "upload"
                  ? " · Permanen di Server"
                  : " · Link HTTPS"}
            </div>
            <h3 className="font-lentera font-extrabold text-lg sm:text-2xl text-white leading-tight flex flex-wrap items-center gap-2">
              {activePartNumber !== null && (
                <span className="inline-flex items-center justify-center min-w-[28px] h-7 px-2 rounded-full bg-sky-400 text-[#051020] text-sm font-extrabold tabular-nums">
                  {activePartNumber}
                </span>
              )}
              <span>{activePart ? activePart.label : model.title}</span>
              {activePart?.role ? (
                <span className="text-sm font-semibold text-amber-300">
                  — {activePart.role}
                </span>
              ) : null}
            </h3>
          </div>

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
                  className="h-8 w-8 rounded-full grid place-items-center text-slate-200 hover:bg-white/15 transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-2 text-[11px] font-bold text-slate-200 tabular-nums">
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
                  className="h-8 w-8 rounded-full grid place-items-center text-slate-200 hover:bg-white/15 transition"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {getAuthToken && (
              <button
                type="button"
                onClick={() => (editingParts ? setEditingParts(false) : openPartsEditor())}
                className={`h-9 px-3.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition border ${
                  editingParts
                    ? "bg-white/15 border-sky-400 text-sky-200"
                    : "bg-white/10 hover:bg-white/20 border-white/15 text-slate-100"
                }`}
                title="Tambah, ubah urutan, atau edit penomoran dan penjelasan bagian 3D"
              >
                {editingParts ? <X className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />}
                <span>{editingParts ? "Tutup Editor" : "Edit Bagian"}</span>
              </button>
            )}

            {getAuthToken && (
              <button
                type="button"
                disabled={aiBusy}
                onClick={() => void handleGenerateAiIndonesian()}
                className="h-9 px-3.5 rounded-full bg-amber-400 hover:brightness-105 text-[#07101d] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60 transition"
                title="Terjemahkan semua bagian & buat penjelasan Bahasa Indonesia otomatis dengan AI"
              >
                {aiBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Wand2 className="w-3.5 h-3.5" />
                )}
                <span>{aiBusy ? "Menyusun..." : "Penjelasan AI (ID)"}</span>
              </button>
            )}

            {speechSupported && (
              <button
                type="button"
                onClick={() => {
                  if (activePart) {
                    speakText(
                      `Bagian ${activePartNumber}. ${activePart.label}. ${activePart.summary} ${
                        activePart.funFact ? `Tahukah kamu? ${activePart.funFact}` : ""
                      }`
                    );
                  } else {
                    speakText(
                      `${model.title}. ${model.description} ${
                        model.funFact ? `Tahukah kamu? ${model.funFact}` : ""
                      }`
                    );
                  }
                }}
                className={`h-9 px-4 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition ${
                  isSpeaking
                    ? "bg-rose-500 hover:bg-rose-600 text-white"
                    : "bg-[#38bdf8] hover:brightness-105 text-[#051020]"
                }`}
              >
                {isSpeaking ? (
                  <Square className="w-3.5 h-3.5" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
                <span>{isSpeaking ? "Hentikan" : "Bacakan"}</span>
              </button>
            )}
          </div>
        </div>

        {/* Active Explanation Text (whole model OR clicked Indonesian part) */}
        {!editingParts && (
          <>
            <p className="text-sm sm:text-base text-slate-100 leading-relaxed">
              {activePart ? activePart.summary : model.description}
            </p>

            {(activePart?.funFact || (!activePart && model.funFact)) && (
              <div className="rounded-2xl bg-amber-400/10 border border-amber-300/30 p-4 space-y-1">
                <div className="text-xs font-extrabold text-amber-300 inline-flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  <span>Tahukah Kamu?</span>
                </div>
                <p className="text-xs sm:text-sm text-amber-50 leading-relaxed">
                  {activePart?.funFact || model.funFact}
                </p>
              </div>
            )}
          </>
        )}

        {/* Interactive Numbered Parts Editor for Teachers */}
        {editingParts && (
          <div className="rounded-2xl bg-[#0c1a33] border border-sky-400/35 p-4 space-y-3">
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
                className="h-8 px-3 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold text-sky-200 inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Bagian</span>
              </button>
            </div>

            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {draftParts.map((part, idx) => (
                <div
                  key={`${part.key}_${idx}`}
                  className="rounded-2xl bg-[#07101f] border border-white/10 p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-bold text-sky-300 tabular-nums">
                      <span className="w-6 h-6 rounded-full bg-sky-400 text-[#051020] grid place-items-center text-[11px] font-extrabold">
                        {idx + 1}
                      </span>
                      <span>Bagian #{idx + 1}</span>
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
                <span>{savingParts ? "Menyimpan..." : "Simpan Bagian"}</span>
              </button>
            </div>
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

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedPartKey(null)}
                className={`h-8 px-3 rounded-full text-[11px] font-semibold transition ${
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
                    className={`h-8 pl-1.5 pr-3 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 transition tabular-nums ${
                      active
                        ? "bg-[#38bdf8] text-[#051020]"
                        : "bg-white/10 text-slate-200 hover:bg-white/20"
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full grid place-items-center text-[10px] font-extrabold ${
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

            {showNumberedList && (
              <ol className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
                {detectedParts.map((part, idx) => {
                  const active = selectedPartKey === part.key;
                  return (
                    <li key={part.key}>
                      <button
                        type="button"
                        onClick={() => setSelectedPartKey(part.key)}
                        className={`w-full text-left rounded-2xl border p-3.5 transition flex items-start gap-3 ${
                          active
                            ? "bg-sky-400/15 border-sky-400/60"
                            : "bg-white/[0.03] border-white/10 hover:border-sky-400/35"
                        }`}
                      >
                        <span
                          className={`w-7 h-7 rounded-full grid place-items-center text-xs font-extrabold shrink-0 mt-0.5 tabular-nums ${
                            active
                              ? "bg-[#38bdf8] text-[#051020]"
                              : "bg-white/15 text-sky-200"
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-xs sm:text-sm font-bold text-white leading-snug">
                            {part.label}
                            {part.role ? (
                              <span className="text-[11px] font-medium text-amber-300">
                                {" "}
                                · {part.role}
                              </span>
                            ) : null}
                          </div>
                          <p className="text-[11px] sm:text-xs text-slate-300 leading-relaxed">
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
    </div>
  );
};
