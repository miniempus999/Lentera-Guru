import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ChevronDown, ChevronUp, Eye, RotateCcw } from "lucide-react";

type SolidId = "kubus" | "balok" | "tabung" | "kerucut" | "limas" | "prisma" | "bola";

interface SolidDef {
  id: SolidId;
  name: string;
  faces: string;
  edges: string;
  vertices: string;
  volume: string;
  area: string;
  color: string;
}

const SOLIDS: SolidDef[] = [
  {
    id: "kubus",
    name: "Kubus",
    faces: "6 persegi",
    edges: "12 sama panjang",
    vertices: "8 titik sudut",
    volume: "s × s × s",
    area: "6 × s²",
    color: "#2b82f6",
  },
  {
    id: "balok",
    name: "Balok",
    faces: "6 persegi panjang",
    edges: "12 rusuk",
    vertices: "8 titik sudut",
    volume: "p × l × t",
    area: "2(pl + pt + lt)",
    color: "#0ea5e9",
  },
  {
    id: "tabung",
    name: "Tabung",
    faces: "3 sisi (2 lingkaran + selimut)",
    edges: "2 rusuk lengkung",
    vertices: "0 titik sudut",
    volume: "π × r² × t",
    area: "2πr(r + t)",
    color: "#10b981",
  },
  {
    id: "kerucut",
    name: "Kerucut",
    faces: "2 sisi (alas + selimut)",
    edges: "1 rusuk lengkung",
    vertices: "1 titik puncak",
    volume: "⅓ × π × r² × t",
    area: "πr(r + s)",
    color: "#f59e0b",
  },
  {
    id: "limas",
    name: "Limas Segiempat",
    faces: "5 sisi (1 alas + 4 segitiga)",
    edges: "8 rusuk",
    vertices: "5 titik sudut",
    volume: "⅓ × L.alas × t",
    area: "L.alas + L.selimut",
    color: "#8b5cf6",
  },
  {
    id: "prisma",
    name: "Prisma Segitiga",
    faces: "5 sisi (2 segitiga + 3 tegak)",
    edges: "9 rusuk",
    vertices: "6 titik sudut",
    volume: "L.alas × t",
    area: "2×L.alas + K.alas×t",
    color: "#ec4899",
  },
  {
    id: "bola",
    name: "Bola",
    faces: "1 sisi lengkung",
    edges: "0 rusuk",
    vertices: "0 titik sudut",
    volume: "⁴⁄₃ × π × r³",
    area: "4 × π × r²",
    color: "#f97316",
  },
];

const FINISHES = [
  { id: "acrylic", label: "Biru Cerah", hex: "#2b82f6", rough: 0.25, metal: 0.08 },
  { id: "wood", label: "Kayu Edu", hex: "#c99763", rough: 0.72, metal: 0.04 },
  { id: "mint", label: "Hijau Mint", hex: "#14b8a6", rough: 0.35, metal: 0.1 },
  { id: "gold", label: "Emas", hex: "#eab308", rough: 0.22, metal: 0.78 },
];

function buildSolidGroup(
  solidId: SolidId,
  mainColor: string,
  rough: number,
  metal: number,
  xray: boolean,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const group = new THREE.Group();

  let geo: THREE.BufferGeometry;
  let vertexPts: Array<[number, number, number]> = [];
  let yCenterOffset = 1.2;

  switch (solidId) {
    case "kubus":
      geo = new THREE.BoxGeometry(2.1, 2.1, 2.1);
      yCenterOffset = 1.05;
      for (const x of [-1.05, 1.05])
        for (const y of [-1.05, 1.05])
          for (const z of [-1.05, 1.05]) vertexPts.push([x, y, z]);
      break;
    case "balok":
      geo = new THREE.BoxGeometry(2.9, 1.6, 1.75);
      yCenterOffset = 0.8;
      for (const x of [-1.45, 1.45])
        for (const y of [-0.8, 0.8])
          for (const z of [-0.875, 0.875]) vertexPts.push([x, y, z]);
      break;
    case "tabung":
      geo = new THREE.CylinderGeometry(1.05, 1.05, 2.35, 36);
      yCenterOffset = 1.175;
      break;
    case "kerucut":
      geo = new THREE.ConeGeometry(1.22, 2.55, 36);
      yCenterOffset = 1.275;
      vertexPts = [[0, 1.275, 0]];
      break;
    case "limas":
      geo = new THREE.ConeGeometry(1.55, 2.45, 4);
      geo.rotateY(Math.PI / 4);
      yCenterOffset = 1.225;
      vertexPts = [
        [0, 1.225, 0],
        [1.1, -1.225, 1.1],
        [-1.1, -1.225, 1.1],
        [1.1, -1.225, -1.1],
        [-1.1, -1.225, -1.1],
      ];
      break;
    case "prisma": {
      const shape = new THREE.Shape();
      const s = 1.35;
      shape.moveTo(0, s);
      shape.lineTo(-s * 0.95, -s * 0.65);
      shape.lineTo(s * 0.95, -s * 0.65);
      shape.closePath();
      const extrude = new THREE.ExtrudeGeometry(shape, {
        depth: 2.2,
        bevelEnabled: false,
      });
      extrude.center();
      geo = extrude;
      yCenterOffset = s * 0.65;
      vertexPts = [
        [0, s * 0.825, 1.1],
        [-s * 0.95, -s * 0.825, 1.1],
        [s * 0.95, -s * 0.825, 1.1],
        [0, s * 0.825, -1.1],
        [-s * 0.95, -s * 0.825, -1.1],
        [s * 0.95, -s * 0.825, -1.1],
      ];
      break;
    }
    case "bola":
      geo = new THREE.SphereGeometry(1.22, 36, 28);
      yCenterOffset = 1.22;
      break;
  }

  disposables.push(geo);

  // Main face mesh
  const bodyMat = new THREE.MeshStandardMaterial({
    color: mainColor,
    roughness: xray ? 0.15 : rough,
    metalness: xray ? 0.05 : metal,
    transparent: xray,
    opacity: xray ? 0.3 : 1,
    depthWrite: !xray,
  });
  const bodyMesh = new THREE.Mesh(geo, bodyMat);
  bodyMesh.castShadow = !xray;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);
  disposables.push(bodyMat);

  // Distinct structural edge frame (rangka rusuk)
  const edgesGeo = new THREE.EdgesGeometry(geo, 18);
  const edgeMat = new THREE.LineBasicMaterial({
    color: xray ? 0x0f172a : 0xffffff,
    transparent: true,
    opacity: xray ? 0.95 : 0.78,
  });
  const edges = new THREE.LineSegments(edgesGeo, edgeMat);
  edges.scale.setScalar(1.003);
  group.add(edges);
  disposables.push(edgesGeo, edgeMat);

  // Accent vertex marker spheres (titik sudut)
  if (vertexPts.length > 0) {
    const vGeo = new THREE.SphereGeometry(0.11, 14, 12);
    const vMat = new THREE.MeshStandardMaterial({
      color: xray ? "#ef4444" : "#facc15",
      roughness: 0.25,
      metalness: 0.35,
    });
    disposables.push(vGeo, vMat);
    for (const [vx, vy, vz] of vertexPts) {
      const vm = new THREE.Mesh(vGeo, vMat);
      vm.position.set(vx, vy, vz);
      group.add(vm);
    }
  }

  // Lift so bottom rests flush on plinth surface (Y = 0)
  group.position.y = yCenterOffset + 0.08;
  return group;
}

interface BangunRuang3DLabProps {
  compact?: boolean;
}

export const BangunRuang3DLab: React.FC<BangunRuang3DLabProps> = ({ compact = false }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [solidId, setSolidId] = useState<SolidId>("kubus");
  const [finishIdx, setFinishIdx] = useState(0);
  const [xray, setXray] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);

  const rebuildRef = useRef<() => void>(() => {});
  const resetReqRef = useRef(0);
  const stateRef = useRef({ solidId, finishIdx, xray });

  useEffect(() => {
    stateRef.current = { solidId, finishIdx, xray };
    rebuildRef.current();
  }, [solidId, finishIdx, xray]);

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
    scene.background = new THREE.Color("#e8f0fa");
    scene.fog = new THREE.Fog("#e8f0fa", 18, 42);

    const width = Math.max(300, container.clientWidth);
    const height = Math.max(280, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(4.8, 3.8, 5.4);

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
    controls.target.set(0, 1.15, 0);
    controls.minDistance = 3.2;
    controls.maxDistance = 14;
    controls.maxPolarAngle = Math.PI * 0.49;

    // 3-point warm/cool studio lighting rig
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x94a3b8, 0.72);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.2);
    keyLight.position.set(5, 8, 5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.85);
    rimLight.position.set(-5, 4, -5);
    scene.add(rimLight);

    // Multi-part grounded plinth + subtle contact shadow grid
    const plinthBaseGeo = new THREE.CylinderGeometry(2.6, 2.75, 0.24, 48);
    const plinthBaseMat = new THREE.MeshStandardMaterial({
      color: "#cbd5e1",
      roughness: 0.78,
      metalness: 0.08,
    });
    const plinthBase = new THREE.Mesh(plinthBaseGeo, plinthBaseMat);
    plinthBase.position.y = -0.12;
    plinthBase.receiveShadow = true;
    scene.add(plinthBase);

    const plinthTopGeo = new THREE.CylinderGeometry(2.42, 2.42, 0.06, 48);
    const plinthTopMat = new THREE.MeshStandardMaterial({
      color: "#f8fafc",
      roughness: 0.45,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const plinthTop = new THREE.Mesh(plinthTopGeo, plinthTopMat);
    plinthTop.position.y = 0.03;
    plinthTop.receiveShadow = true;
    scene.add(plinthTop);

    // Soft radial contact shadow plane directly beneath the solid
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sCtx = shadowCanvas.getContext("2d")!;
    const sGrad = sCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
    sGrad.addColorStop(0, "rgba(15, 23, 42, 0.35)");
    sGrad.addColorStop(1, "rgba(15, 23, 42, 0)");
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, 128, 128);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowPlaneGeo = new THREE.PlaneGeometry(3.4, 3.4);
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.07;
    scene.add(shadowPlane);

    let solidGroup: THREE.Group | null = null;
    let solidDisposables: Array<{ dispose: () => void }> = [];

    // On-demand coalesced render scheduler
    let disposed = false;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;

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

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        controls.update();
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    controls.addEventListener("change", requestRender);

    const rebuildSolid = () => {
      if (solidGroup) {
        scene.remove(solidGroup);
        solidDisposables.forEach((d) => d.dispose());
        solidDisposables = [];
      }
      const { solidId: sId, finishIdx: fIdx, xray: isXray } = stateRef.current;
      const finish = FINISHES[fIdx] || FINISHES[0];
      solidGroup = buildSolidGroup(
        sId,
        finish.hex,
        finish.rough,
        finish.metal,
        isXray,
        solidDisposables
      );
      scene.add(solidGroup);
      requestRender();
    };

    rebuildRef.current = rebuildSolid;
    rebuildSolid();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onResize = () => {
      if (!container) return;
      const w = Math.max(300, container.clientWidth);
      const h = Math.max(280, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const resizeObs = new ResizeObserver(onResize);
    resizeObs.observe(container);

    const checkReset = window.setInterval(() => {
      if (resetReqRef.current > 0) {
        resetReqRef.current = 0;
        camera.position.set(4.8, 3.8, 5.4);
        controls.target.set(0, 1.15, 0);
        requestRender();
      }
    }, 120);

    return () => {
      disposed = true;
      window.clearInterval(checkReset);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObs.disconnect();
      controls.dispose();
      solidDisposables.forEach((d) => d.dispose());
      [plinthBaseGeo, plinthBaseMat, plinthTopGeo, plinthTopMat, shadowTex, shadowPlaneGeo, shadowPlaneMat, envTex].forEach(
        (d) => d.dispose()
      );
      renderer.dispose();
    };
  }, []);

  const currentSolid = SOLIDS.find((s) => s.id === solidId) || SOLIDS[0];

  return (
    <div
      className={`relative w-full overflow-hidden rounded-3xl border border-slate-300 bg-[#e8f0fa] ${
        compact ? "h-[380px] sm:h-[440px]" : "h-[460px] sm:h-[540px]"
      }`}
    >
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Minimal Top-Left Properties Badge */}
      <div className="pointer-events-none absolute top-3.5 left-3.5 max-w-[270px] rounded-2xl bg-[rgba(255,255,255,0.94)] border border-slate-200 px-4 py-2.5 text-slate-900 shadow-sm">
        <div className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#0b5ed7]">
          Lab Bangun Ruang 3D
        </div>
        <div className="font-lentera font-extrabold text-base mt-0.5">{currentSolid.name}</div>
        <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px] text-slate-700">
          <span>
            Sisi: <strong>{currentSolid.faces}</strong>
          </span>
          <span>
            Rusuk: <strong>{currentSolid.edges}</strong>
          </span>
          <span className="col-span-2">
            Titik sudut: <strong>{currentSolid.vertices}</strong>
          </span>
        </div>
        <div className="mt-1.5 pt-1.5 border-t border-slate-200 text-[11px] font-mono text-[#0b4f9f]">
          V = {currentSolid.volume} · L = {currentSolid.area}
        </div>
      </div>

      {/* Collapsible Unified Bottom Control Dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(94%,860px)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockOpen((o) => !o)}
          className="h-7 px-3 rounded-t-xl bg-[rgba(255,255,255,0.95)] border border-b-0 border-slate-200 text-[11px] font-bold text-slate-700 inline-flex items-center gap-1 hover:text-[#0b5ed7] transition"
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          <span>{dockOpen ? "Sembunyikan Kontrol" : "Tampilkan Kontrol"}</span>
        </button>

        {dockOpen && (
          <div className="w-full rounded-2xl bg-[rgba(255,255,255,0.96)] border border-slate-200 px-3 py-2.5 space-y-2 shadow-lg">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {SOLIDS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSolidId(s.id)}
                  className={`h-7 px-2.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition ${
                    solidId === s.id
                      ? "bg-[#0b5ed7] text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {s.name}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setXray((x) => !x)}
                  className={`h-7 px-3 rounded-lg font-bold inline-flex items-center gap-1 transition ${
                    xray
                      ? "bg-rose-600 text-white"
                      : "bg-slate-100 text-slate-800 hover:bg-slate-200"
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{xray ? "Mode Rangka Aktif" : "Mode Tembus / Rangka"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetReqRef.current += 1;
                  }}
                  className="h-7 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                {FINISHES.map((f, idx) => (
                  <button
                    key={f.id}
                    type="button"
                    title={f.label}
                    aria-label={f.label}
                    onClick={() => setFinishIdx(idx)}
                    className={`w-6 h-6 rounded-full border-2 transition ${
                      finishIdx === idx ? "border-slate-900 scale-110" : "border-white shadow"
                    }`}
                    style={{ backgroundColor: f.hex }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
