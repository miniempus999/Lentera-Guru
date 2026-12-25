import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
  Grid,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Sun,
  Moon,
  Volume2,
  AlertTriangle,
  Layers,
} from "lucide-react";
import { CustomModelRecord, formatBytes } from "../../utils/customModels";

interface GlbModelViewerProps {
  model: CustomModelRecord;
  compact?: boolean;
}

function disposeObjectTree(root: THREE.Object3D): void {
  root.traverse((node) => {
    if (node instanceof THREE.Mesh) {
      node.geometry?.dispose();
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      for (const m of mats) {
        if (!m) continue;
        // Dispose any embedded textures safely
        for (const val of Object.values(m)) {
          if (val && typeof val === "object" && "isTexture" in val && typeof (val as THREE.Texture).dispose === "function") {
            (val as THREE.Texture).dispose();
          }
        }
        m.dispose();
      }
    }
  });
}

function cleanPartLabel(raw: string): string {
  return raw
    .replace(/[_-]+/g, " ")
    .replace(/\.\d+$/, "")
    .replace(/\s+/g, " ")
    .trim();
}

export const GlbModelViewer: React.FC<GlbModelViewerProps> = ({ model, compact = false }) => {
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
  const [partNames, setPartNames] = useState<string[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechSupported] = useState(
    () => typeof window !== "undefined" && "speechSynthesis" in window
  );

  const autoRotateRef = useRef(autoRotate);
  const wireframeRef = useRef(wireframe);
  const lightBgRef = useRef(lightBg);
  const playingAnimRef = useRef(playingAnim);
  const activeClipRef = useRef(activeClipIdx);
  const resetReqRef = useRef(0);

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

  const stopSpeech = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  useEffect(() => {
    stopSpeech();
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [model.id]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    setLoading(true);
    setLoadPct(null);
    setErrorMsg("");
    setClips([]);
    setActiveClipIdx(0);
    setPartNames([]);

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
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 0.8;
    controls.maxDistance = 24;
    controls.autoRotateSpeed = 1.3;

    // Balanced studio lighting for anatomy / science / classroom models
    const hemi = new THREE.HemisphereLight(0xf0f6ff, 0x3b445c, 1.1);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfff8eb, 2.2);
    keyLight.position.set(6, 9, 8);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0xaecbff, 1.0);
    fillLight.position.set(-7, 4, 5);
    scene.add(fillLight);
    const rimLight = new THREE.DirectionalLight(0xffffff, 0.8);
    rimLight.position.set(0, 6, -9);
    scene.add(rimLight);

    // Subtle ground disc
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

    const loader = new GLTFLoader();
    loader.load(
      model.url,
      (gltf) => {
        if (disposed) {
          disposeObjectTree(gltf.scene);
          return;
        }
        const root = gltf.scene;

        // Auto-center and normalize scale so any GLB fits neatly inside the viewport
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const targetSpan = 2.9;
        const scale = targetSpan / maxDim;

        const pivot = new THREE.Group();
        root.position.sub(center);
        pivot.add(root);
        pivot.scale.setScalar(scale);

        // Place bottom comfortably above the studio disc
        const scaledBox = new THREE.Box3().setFromObject(pivot);
        const minY = scaledBox.min.y;
        const heightOffset = -1.15 - minY;
        pivot.position.y += heightOffset;
        const finalBox = new THREE.Box3().setFromObject(pivot);
        finalBox.getCenter(defaultTarget);

        scene.add(pivot);
        loadedRoot = pivot;

        // Position camera smoothly from normalized bounds
        defaultCamPos = new THREE.Vector3(
          defaultTarget.x + 2.4,
          defaultTarget.y + 1.4,
          defaultTarget.z + 4.4
        );
        camera.position.copy(defaultCamPos);
        controls.target.copy(defaultTarget);
        controls.update();

        // Collect clean unique part names (for anatomy/science discussion list)
        const partsSet = new Set<string>();
        root.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.name) {
            const label = cleanPartLabel(obj.name);
            if (
              label.length >= 3 &&
              label.length <= 48 &&
              !/^(object|mesh|node|default|cube|sphere|plane|group)\s*\d*$/i.test(label)
            ) {
              partsSet.add(label);
            }
          }
        });
        setPartNames(Array.from(partsSet).slice(0, 12));

        // Embedded animations
        if (gltf.animations && gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(root);
          actions = gltf.animations.map((clip) => mixer!.clipAction(clip));
          actions[0].play();
          currentClipShown = 0;
          setClips(
            gltf.animations.map((c, idx) => cleanPartLabel(c.name) || `Animasi ${idx + 1}`)
          );
          setActiveClipIdx(0);
          setPlayingAnim(true);
        }

        // Apply initial wireframe toggle if active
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
      if (mixer) mixer.stopAllAction();
      if (loadedRoot) disposeObjectTree(loadedRoot);
      floorGeo.dispose();
      floorMat.dispose();
      envTex.dispose();
      controls.dispose();
      renderer.dispose();
    };
  }, [model.url, model.source]);

  const speakInfo = () => {
    if (!speechSupported) return;
    if (isSpeaking) {
      stopSpeech();
      return;
    }
    const text = [
      model.title + ".",
      model.description,
      model.funFact ? `Tahukah kamu? ${model.funFact}` : "",
    ]
      .filter(Boolean)
      .join(" ");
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

  return (
    <div className="space-y-4">
      <div
        className={`relative w-full overflow-hidden rounded-3xl border border-slate-700/60 bg-[#0b1426] ${
          compact ? "h-[360px] sm:h-[420px]" : "h-[430px] sm:h-[520px]"
        }`}
      >
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {/* Loading Overlay */}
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

        {/* Error Overlay */}
        {!loading && errorMsg && (
          <div className="absolute inset-0 bg-[#0b1426]/95 flex flex-col items-center justify-center gap-3 text-white p-6 text-center">
            <AlertTriangle className="w-9 h-9 text-amber-400" />
            <p className="text-sm font-bold max-w-md">{errorMsg}</p>
          </div>
        )}

        {/* Minimal Top-Left Badge */}
        <div
          className={`pointer-events-none absolute top-3.5 left-3.5 max-w-[280px] rounded-2xl border px-3.5 py-2 text-xs ${
            lightBg
              ? "bg-white/92 border-slate-300 text-slate-900"
              : "bg-[rgba(7,15,32,0.88)] border-sky-400/35 text-white"
          }`}
        >
          <div className={`text-[10px] font-bold uppercase tracking-[0.12em] ${lightBg ? "text-blue-700" : "text-sky-300"}`}>
            3D GLB · {model.mapel} · Kelas {model.kelasList.join(", ")}
          </div>
          <div className="font-lentera font-extrabold text-sm leading-snug mt-0.5 line-clamp-2">
            {model.title}
          </div>
        </div>

        {/* Bottom Interactive Controls */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(94%,780px)] flex flex-wrap items-center justify-center gap-1.5 rounded-2xl bg-[rgba(7,15,32,0.9)] border border-sky-400/35 px-3 py-2 text-[11px] text-white">
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className={`h-7 px-2.5 rounded-lg font-bold inline-flex items-center gap-1 transition ${
              autoRotate ? "bg-[#38bdf8] text-[#051020]" : "bg-white/10 text-slate-200 hover:bg-white/20"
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
              wireframe ? "bg-amber-400 text-[#07101d]" : "bg-white/10 text-slate-200 hover:bg-white/20"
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

      {/* Classroom Explanation Panel below 3D stage */}
      <div className="rounded-3xl bg-[#07101f] border border-sky-400/30 p-5 sm:p-6 text-white space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3.5 border-b border-white/10">
          <div className="space-y-1 min-w-0">
            <div className="text-[11px] font-bold text-sky-300 tabular-nums">
              {model.mapel} · Kelas {model.kelasList.join(", ")} SD
              {model.sizeBytes ? ` · ${formatBytes(model.sizeBytes)}` : ""}
              {model.source === "folder" ? " · Tersimpan di Proyek" : model.source === "upload" ? " · Permanen di Server" : " · Link HTTPS"}
            </div>
            <h3 className="font-lentera font-extrabold text-lg sm:text-2xl text-white leading-tight">
              {model.title}
            </h3>
          </div>

          {speechSupported && (
            <button
              type="button"
              onClick={speakInfo}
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

        <p className="text-sm sm:text-base text-slate-100 leading-relaxed">
          {model.description}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {model.funFact && (
            <div className={`${partNames.length > 0 ? "md:col-span-6" : "md:col-span-12"} rounded-2xl bg-amber-400/10 border border-amber-300/30 p-4 space-y-1.5`}>
              <div className="text-xs font-extrabold text-amber-300 inline-flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                <span>Tahukah Kamu?</span>
              </div>
              <p className="text-xs sm:text-sm text-amber-50 leading-relaxed">
                {model.funFact}
              </p>
            </div>
          )}

          {partNames.length > 0 && (
            <div className={`${model.funFact ? "md:col-span-6" : "md:col-span-12"} rounded-2xl bg-white/5 border border-white/10 p-4 space-y-2`}>
              <div className="text-xs font-extrabold text-sky-300 inline-flex items-center gap-1.5">
                <Layers className="w-4 h-4" />
                <span>Bagian yang Ada di Model ({partNames.length})</span>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">
                {partNames.join(" · ")}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
