import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { sportAudio } from '../lib/sportAudioEngine';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Ruler,
  Square,
  Tag,
  Timer,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { DraggablePanel } from './DraggablePanel';
import { TechniqueSubtitleBar } from './TechniqueSubtitleBar';
import {
  SENAM_DRILLS,
  SENAM_ROLES,
  SENAM_RULES,
  SENAM_SPECS,
  SENAM_VIOLATIONS,
  type SenamDrillId,
  type SenamViolationId,
} from '../lib/senamData';
import {
  SENAM_MAT_TOP_Y,
  buildSenamAthlete,
  buildSenamDimensionOverlay,
  buildSenamStudio,
  createSenamShadowTexture,
  type SenamAthleteRig,
  type SenamStudioRefs,
} from '../lib/senam3dBuilder';
import {
  applySenamPose,
  dampAngleY,
  getSenamRollSpin,
  type SenamPoseType,
} from '../lib/senamAnimation';

function dampVal(cur: number, target: number, lambda: number, dt: number): number {
  return cur + (target - cur) * (1 - Math.exp(-lambda * dt));
}

function easeInOutSine(t: number): number {
  const c = t < 0 ? 0 : t > 1 ? 1 : t;
  return -(Math.cos(Math.PI * c) - 1) / 2;
}

type CameraPreset = '3d' | 'samping' | 'depan' | 'atas';

function getCameraPreset(preset: CameraPreset): {
  pos: [number, number, number];
  target: [number, number, number];
} {
  if (preset === 'samping') return { pos: [0, 2.0, 5.8], target: [0, 0.85, 0] };
  if (preset === 'depan') return { pos: [5.2, 1.9, 2.2], target: [0, 0.85, 0] };
  if (preset === 'atas') return { pos: [0, 11.8, 0.3], target: [0, 0.2, 0] };
  return { pos: [3.8, 3.0, 6.2], target: [0, 0.85, 0] };
}

export function GymnasticsCourt3DView() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [drillId, setDrillId] = useState<SenamDrillId>('guling_depan');
  const drillIdRef = useRef(drillId);
  drillIdRef.current = drillId;

  const [violationId, setViolationId] = useState<SenamViolationId | null>(null);
  const violationRef = useRef(violationId);
  violationRef.current = violationId;

  const [isPlaying, setIsPlaying] = useState(true);
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const [speed, setSpeed] = useState(1);
  const speedRef = useRef(speed);
  speedRef.current = speed;

  const [showDimensions, setShowDimensions] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showDock, setShowDock] = useState(true);
  const [panelTab, setPanelTab] = useState<'info' | 'role' | 'pelanggaran' | null>(null);
  const [infoSubTab, setInfoSubTab] = useState<'ukuran' | 'peraturan'>('ukuran');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('3d');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [hudCaption, setHudCaption] = useState('Studio Senam Lantai 3D siap diputar!');
  const [hudMetric, setHudMetric] = useState('GULING DEPAN');

  const dimGroupRef = useRef<THREE.Group | null>(null);
  const rigsRef = useRef<SenamAthleteRig[]>([]);
  const studioRef = useRef<SenamStudioRefs | null>(null);
  const camTransitionRef = useRef<{ active: boolean; toPos: THREE.Vector3; toTarget: THREE.Vector3 }>({
    active: false,
    toPos: new THREE.Vector3(),
    toTarget: new THREE.Vector3(),
  });
  const drillTimeRef = useRef(0);
  const hudAccumRef = useRef(0);
  const lastHudCaptionRef = useRef('');
  const lastHudMetricRef = useRef('');

  const applyPreset = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    const { pos, target } = getCameraPreset(preset);
    camTransitionRef.current = {
      active: true,
      toPos: new THREE.Vector3(...pos),
      toTarget: new THREE.Vector3(...target),
    };
  }, []);

  const handleSelectDrill = useCallback(
    (id: SenamDrillId) => {
      setViolationId(null);
      setDrillId(id);
      drillTimeRef.current = 0;
      setIsPlaying(true);
      if (id === 'meroda') applyPreset('samping');
      else applyPreset('3d');
    },
    [applyPreset],
  );

  const handleReset = useCallback(() => {
    setViolationId(null);
    drillTimeRef.current = 0;
    setIsPlaying(true);
    applyPreset('3d');
  }, [applyPreset]);

  const toggleFullscreen = useCallback(() => {
    const el = wrapperRef.current;
    if (!el) return;
    if (!document.fullscreenElement) el.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  useEffect(() => {
    if (dimGroupRef.current) dimGroupRef.current.visible = showDimensions;
  }, [showDimensions]);

  useEffect(() => {
    for (const r of rigsRef.current) {
      r.badgeSprite.visible = showLabels;
    }
  }, [showLabels]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x162033);
    scene.fog = new THREE.FogExp2(0x162033, 0.025);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 80);
    const initCam = getCameraPreset('3d');
    camera.position.set(...initCam.pos);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
    const isSoftwareGl = /swiftshader|llvmpipe|software|mesa/i.test(rStr);

    const getCrispDpr = () =>
      isSoftwareGl ? 1.25 : Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 2);
    renderer.setPixelRatio(getCrispDpr());
    renderer.setSize(w, h, false);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.28;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x3f2e1f, 0.85);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff7ed, 1.35);
    key.position.set(6, 11, 7);
    key.castShadow = !isSoftwareGl;
    if (key.castShadow) {
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.left = -8;
      key.shadow.camera.right = 8;
      key.shadow.camera.top = 8;
      key.shadow.camera.bottom = -8;
    }
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x38bdf8, 0.42);
    rim.position.set(-8, 7, -9);
    scene.add(rim);

    const studio = buildSenamStudio(renderer.capabilities.getMaxAnisotropy());
    scene.add(studio.group);
    studioRef.current = studio;

    const dimOverlay = buildSenamDimensionOverlay();
    dimOverlay.visible = true;
    scene.add(dimOverlay);
    dimGroupRef.current = dimOverlay;

    const shadowTex = createSenamShadowTexture();
    const gymnast = buildSenamAthlete('gymnast', shadowTex);
    scene.add(gymnast.group);

    const spotter = buildSenamAthlete('spotter', shadowTex);
    spotter.group.position.set(-0.6, 0, -2.15);
    spotter.group.rotation.y = 0;
    scene.add(spotter.group);

    const judge = buildSenamAthlete('judge', shadowTex);
    // Seated neatly in the judge chair directly behind the judges table (table at 4.25, -4.25; chair at 4.25, -4.93)
    judge.group.position.set(4.25, 0, -4.93);
    judge.group.rotation.y = -0.32;
    judge.shadowMesh.visible = false;
    scene.add(judge.group);

    rigsRef.current = [gymnast, spotter, judge];

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initCam.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2.6;
    controls.maxDistance = 20;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.update();

    const cancelTween = () => {
      camTransitionRef.current.active = false;
    };
    controls.addEventListener('start', cancelTween);

    const ro = new ResizeObserver(() => {
      const nw = Math.max(1, container.clientWidth);
      const nh = Math.max(1, container.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(getCrispDpr());
      renderer.setSize(nw, nh, false);
    });
    ro.observe(container);

    let rafId = 0;
    let alive = true;
    let lastNow = performance.now();
    let elapsedTotal = 0;
    let cheerEnergy = 0;
    const prevDrillRef = { id: drillIdRef.current, viol: violationRef.current };

    const scheduleNext = () => {
      if (!alive) return;
      if (isSoftwareGl && typeof (renderer as unknown as { afterDraw?: (fn: () => void) => void }).afterDraw === 'function') {
        (renderer as unknown as { afterDraw: (fn: () => void) => void }).afterDraw(() => {
          if (alive) rafId = requestAnimationFrame(animate);
        });
      } else {
        rafId = requestAnimationFrame(animate);
      }
    };

    const animate = (now: number) => {
      if (!alive) return;
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      elapsedTotal += rawDt;

      if (camTransitionRef.current.active) {
        const k = 1 - Math.exp(-5.5 * rawDt);
        camera.position.lerp(camTransitionRef.current.toPos, k);
        controls.target.lerp(camTransitionRef.current.toTarget, k);
        if (camera.position.distanceTo(camTransitionRef.current.toPos) < 0.06) {
          camTransitionRef.current.active = false;
        }
      }
      controls.update();

      const dt =
        isPlayingRef.current && !sportAudio.shouldHoldAnimation()
          ? rawDt * speedRef.current
          : 0;
      drillTimeRef.current += dt;
      const t = drillTimeRef.current;

      const curDrill = drillIdRef.current;
      const curViol = violationRef.current;
      const justSwitched = prevDrillRef.id !== curDrill || prevDrillRef.viol !== curViol;
      prevDrillRef.id = curDrill;
      prevDrillRef.viol = curViol;

      let gx = 0;
      let gz = 0;
      let gRotY = Math.PI / 2; // facing +X down the blue mat
      let gPose: SenamPoseType = 'salute';
      let phase = 0;
      let caption = '';
      let metric = 'READY';
      let spotterAlert = 0;
      let wobbleAmt = 0.03;

      let directPos = false;
      if (curViol === 'leher_salah') {
        const cyc = t % 3.8;
        const u = Math.min(1, Math.max(0, (cyc - 0.5) / 2.0));
        const spinT = getSenamRollSpin(u, false);
        gx = THREE.MathUtils.lerp(-1.25, 1.25, spinT);
        gPose = cyc < 0.5 ? 'idle' : cyc < 2.5 ? 'leher_salah' : 'idle';
        phase = u;
        directPos = cyc >= 0.5 && cyc < 2.5;
        spotterAlert = cyc > 0.5 && cyc < 2.5 ? 1 : 0.35;
        caption = 'BAHAYA! Dagu mendongak membuat ubun-ubun kepala menghantam matras!';
        metric = 'CEK DAGU!';
        studio.updateScore('FOUL', 'KESALAHAN LEHER', '#EF4444');
      } else if (curViol === 'keluar_matras') {
        const cyc = t % 3.8;
        const u = Math.min(1, Math.max(0, (cyc - 0.5) / 2.0));
        const spinT = getSenamRollSpin(u, false);
        gx = THREE.MathUtils.lerp(-1.25, 1.15, spinT);
        gz = spinT * 1.42;
        gPose = cyc < 0.5 ? 'idle' : cyc < 2.5 ? 'guling_depan' : 'idle';
        phase = u;
        directPos = cyc >= 0.5 && cyc < 2.5;
        spotterAlert = 0.8;
        caption = 'PELANGGARAN! Arah guling miring keluar garis batas matras biru!';
        metric = 'OUT MAT';
        studio.updateScore('OUT', 'KELUAR MATRAS', '#EF4444');
      } else if (curViol === 'kurang_tahan') {
        const cyc = t % 3.4;
        gPose = 'pesawat';
        wobbleAmt = 0.14;
        phase = cyc < 1.1 ? easeInOutSine(cyc / 1.1) : cyc < 2.2 ? 0.82 - Math.sin((cyc - 1.1) * 5.0) * 0.18 : 0.15;
        caption = 'Nilai berkurang: sikap pesawat belum ditahan stabil selama 2–3 detik!';
        metric = 'GOYANG';
        studio.updateScore('6.80', 'KURANG STABIL', '#F59E0B');
      } else if (curDrill === 'guling_depan') {
        const cyc = t % 4.6;
        if (cyc < 0.72) {
          gx = -1.25;
          gPose = 'salute';
          caption = '1. Sikap awal tegak & hormat di tepi matras biru.';
          metric = 'AWAL';
        } else if (cyc < 2.95) {
          const u = (cyc - 0.72) / 2.23;
          // Exact 1:1 no-slip roll distance (radius ≈ 0.40 m -> 2π * 0.40 = 2.50 m!)
          gx = THREE.MathUtils.lerp(-1.25, 1.25, getSenamRollSpin(u, false));
          gPose = 'guling_depan';
          phase = u;
          directPos = true;
          spotterAlert = Math.sin(u * Math.PI);
          caption = '2. Guling depan membulat di atas matras — dagu rapat ke dada!';
          metric = 'GULING';
        } else {
          gx = 1.25;
          gPose = 'salute';
          caption = '3. Bangkit seimbang & sikap akhir rapi di atas matras!';
          metric = '9.60 ✓';
        }
        studio.updateScore('9.60', 'GULING DEPAN', '#38BDF8');
      } else if (curDrill === 'guling_belakang') {
        const cyc = t % 4.6;
        if (cyc < 0.72) {
          gx = 1.25;
          gPose = 'idle';
          caption = '1. Sikap jongkok membelakangi arah gulingan.';
          metric = 'AWAL';
        } else if (cyc < 2.95) {
          const u = (cyc - 0.72) / 2.23;
          gx = THREE.MathUtils.lerp(1.25, -1.25, getSenamRollSpin(u, false));
          gPose = 'guling_belakang';
          phase = u;
          directPos = true;
          spotterAlert = Math.sin(u * Math.PI);
          caption = '2. Guling belakang — tangan di samping telinga siap mendorong!';
          metric = 'GULING';
        } else {
          gx = -1.25;
          gPose = 'salute';
          caption = '3. Dorongan telapak tangan kuat — mendarat berdiri mantap!';
          metric = '9.40 ✓';
        }
        studio.updateScore('9.40', 'GULING BELAKANG', '#38BDF8');
      } else if (curDrill === 'sikap_lilin') {
        const cyc = t % 5.8;
        gx = 0;
        gPose = 'sikap_lilin';
        phase = cyc / 5.8;
        if (phase < 0.36) {
          spotterAlert = phase / 0.36;
          caption = '1. Rebahkan punggung perlahan & angkat kedua kaki lurus ke atas!';
          metric = 'NAIK';
        } else if (phase < 0.7) {
          spotterAlert = 0.85;
          caption = '2. TAHAN 3 DETIK — topang pinggang, ujung kaki runcing lurus!';
          metric = 'TAHAN';
        } else {
          spotterAlert = Math.max(0, 1 - (phase - 0.7) / 0.25);
          caption = '3. Turunkan kaki perlahan & bangkit terkendali ke sikap tegak.';
          metric = '9.50 ✓';
        }
        studio.updateScore('9.50', 'SIKAP LILIN', '#34D399');
      } else if (curDrill === 'kayang') {
        const cyc = t % 5.8;
        gx = 0;
        gPose = 'kayang';
        phase = cyc / 5.8;
        if (phase < 0.36) {
          spotterAlert = phase / 0.36;
          caption = '1. Dorong panggul & dada naik membentuk busur jembatan!';
          metric = 'NAIK';
        } else if (phase < 0.72) {
          spotterAlert = 0.9;
          caption = '2. TAHAN KAYANG — telapak tangan & kaki menapak kokoh!';
          metric = 'TAHAN';
        } else {
          spotterAlert = Math.max(0, 1 - (phase - 0.72) / 0.25);
          caption = '3. Turunkan bahu perlahan ke matras agar punggung aman.';
          metric = '9.35 ✓';
        }
        studio.updateScore('9.35', 'KAYANG', '#FACC15');
      } else if (curDrill === 'pesawat') {
        const cyc = t % 5.2;
        gx = 0;
        gPose = 'pesawat';
        if (cyc < 1.15) {
          phase = easeInOutSine(cyc / 1.15);
          caption = '1. Bungkukkan badan sambil angkat kaki belakang lurus!';
          metric = 'ATUR';
        } else if (cyc < 4.0) {
          phase = 1;
          caption = '2. TAHAN 3 DETIK — rentangkan lengan seperti sayap pesawat!';
          metric = 'SEIMBANG';
        } else {
          phase = Math.max(0, easeInOutSine(1 - (cyc - 4.0) / 1.2));
          caption = '3. Kembali tegak dengan tenang tanpa goyang!';
          metric = '9.55 ✓';
        }
        studio.updateScore('9.55', 'SIKAP PESAWAT', '#38BDF8');
      } else {
        // Meroda (Cartwheel) sideways across the mat facing camera (+Z)
        gRotY = 0;
        const cyc = t % 4.6;
        if (cyc < 0.68) {
          gx = -1.4;
          gPose = 'salute';
          caption = '1. Sikap awal menyamping, lengan lurus tinggi di atas kepala.';
          metric = 'AWAL';
        } else if (cyc < 2.95) {
          const u = (cyc - 0.68) / 2.27;
          // Exact 1:1 no-slip cartwheel travel locked to getSenamRollSpin(u, true)!
          gx = THREE.MathUtils.lerp(-1.4, 1.4, getSenamRollSpin(u, true));
          gPose = 'meroda';
          phase = u;
          directPos = true;
          spotterAlert = Math.sin(u * Math.PI) * 0.7;
          caption = '2. MERODA — bertumpu tangan–tangan–kaki–kaki lurus di garis matras!';
          metric = 'MERODA';
        } else {
          gx = 1.4;
          gPose = 'salute';
          caption = '3. Mendarat stabil menghadap lurus & sikap akhir rapi!';
          metric = '9.70 ✓';
        }
        studio.updateScore('9.70', 'MERODA', '#FACC15');
      }

      if (justSwitched || directPos) {
        gymnast.group.position.set(gx, 0, gz);
      } else {
        gymnast.group.position.x = dampVal(gymnast.group.position.x, gx, 14, rawDt);
        gymnast.group.position.z = dampVal(gymnast.group.position.z, gz, 14, rawDt);
      }
      gymnast.group.rotation.y = directPos ? gRotY : dampAngleY(gymnast.group.rotation.y, gRotY, 12, rawDt);
      applySenamPose(gymnast, gPose, phase, elapsedTotal, rawDt, { wobbleAmt });

      // Since bodyPivot cancels the 0.88 m hip orbit, the gymnast's true Center of Mass
      // sits squarely at local (0, 0) inside gymnast.group!
      gymnast.shadowMesh.position.x = 0;
      gymnast.shadowMesh.position.z = 0;
      gymnast.shadowMesh.position.y = SENAM_MAT_TOP_Y + 0.012;
      const bodyHeight = Math.max(0, gymnast.bodyPivot.position.y - SENAM_MAT_TOP_Y);
      gymnast.shadowMesh.scale.setScalar(Math.max(0.6, 1.05 - bodyHeight * 0.2));

      // Keep gymnast badge smoothly framed directly above the gymnast's waist
      gymnast.badgeSprite.position.x = 0;
      gymnast.badgeSprite.position.z = 0;
      gymnast.badgeSprite.position.y = dampVal(
        gymnast.badgeSprite.position.y,
        gPose === 'sikap_lilin' || gPose === 'meroda' ? 2.38 : gPose === 'kayang' ? 1.72 : 2.15,
        8,
        rawDt,
      );

      // Living spotter follows gymnast laterally & reaches protectively during inversions
      const spotTargetX = THREE.MathUtils.clamp(gymnast.group.position.x * 0.55, -1.25, 1.25);
      spotter.group.position.x = dampVal(spotter.group.position.x, spotTargetX, 5.5, rawDt);
      const spotYaw = Math.atan2(gymnast.group.position.x - spotter.group.position.x, gymnast.group.position.z - spotter.group.position.z);
      spotter.group.rotation.y = dampAngleY(spotter.group.rotation.y, spotYaw * 0.75, 7, rawDt);
      applySenamPose(spotter, 'spotter_watch', 0, elapsedTotal, rawDt, {
        spotterAlert,
        lookYaw: (spotYaw - spotter.group.rotation.y) * 0.65,
      });

      // Living judge tracks gymnast gently & jots score after finishing
      const judgeYaw = Math.atan2(gymnast.group.position.x - judge.group.position.x, gymnast.group.position.z - judge.group.position.z);
      const isScoring = metric.includes('✓') || metric === 'FOUL' || metric === 'OUT MAT';
      applySenamPose(judge, 'judge_sit', 0, elapsedTotal, rawDt, {
        lookYaw: (judgeYaw - judge.group.rotation.y) * 0.55,
        judgeWrite: isScoring ? 1 : 0,
      });

      // Crowd cheers warmly when gymnast lands a high score salute!
      const cheerTarget = metric.includes('✓') ? 1 : 0;
      cheerEnergy = dampVal(cheerEnergy, cheerTarget, 3.0, rawDt);
      studio.updateAmbient(elapsedTotal, cheerEnergy);

      if (caption && caption !== lastHudCaptionRef.current) {
        lastHudCaptionRef.current = caption;
        setHudCaption(caption);
      }
      if (metric !== lastHudMetricRef.current) {
        lastHudMetricRef.current = metric;
        setHudMetric(metric);
      }
      hudAccumRef.current = 0;

      studio.updateOcclusion(camera.position);
      renderer.render(scene, camera);
      scheduleNext();
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.removeEventListener('start', cancelTween);
      controls.dispose();
      studio.dispose();
      shadowTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div ref={wrapperRef} className="relative flex flex-1 min-h-0 h-full w-full flex-col overflow-hidden bg-slate-950 select-none">
      <div ref={containerRef} className="relative flex-1 min-h-0 h-full w-full" />

      {/* Top-Left HUD */}
      <div className="pointer-events-none absolute top-3 left-3 z-20 flex flex-col gap-1.5 max-w-[min(420px,calc(100vw-24px))]">
        <div className="flex items-center gap-2 rounded-xl border border-amber-400/35 bg-slate-950/90 px-3 py-1.5 shadow-lg">
          <Trophy className="h-4 w-4 text-amber-400 shrink-0" />
          <span className="text-xs font-extrabold tracking-wide text-slate-100 whitespace-nowrap">
            Studio Senam Lantai 3D
          </span>
          <span className="text-slate-600">·</span>
          <span className="text-xs font-bold text-amber-300 whitespace-nowrap">{hudMetric}</span>
        </div>
      </div>

      {/* Top-Right Actions */}
      <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setPanelTab((c) => (c === 'info' ? null : 'info'))}
          className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
            panelTab === 'info' ? 'border-amber-400 bg-amber-400 text-slate-950' : 'border-slate-700 bg-slate-950/90 text-slate-200'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Ukuran &amp; Aturan</span>
        </button>
        <button
          type="button"
          onClick={() => setPanelTab((c) => (c === 'role' ? null : 'role'))}
          className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
            panelTab === 'role' ? 'border-amber-400 bg-amber-400 text-slate-950' : 'border-slate-700 bg-slate-950/90 text-slate-200'
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Peran</span>
        </button>
        <button
          type="button"
          onClick={() => setPanelTab((c) => (c === 'pelanggaran' ? null : 'pelanggaran'))}
          className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
            panelTab === 'pelanggaran' || violationId ? 'border-rose-400 bg-rose-500 text-white' : 'border-slate-700 bg-slate-950/90 text-slate-200'
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Keselamatan</span>
        </button>
        <button type="button" onClick={toggleFullscreen} className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700 bg-slate-950/90 text-slate-200 cursor-pointer shrink-0">
          {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </button>
      </div>

      {/* Draggable Side Panel */}
      {panelTab && (
        <DraggablePanel
          initialCorner="top-right"
          title={panelTab === 'info' ? 'Ukuran & Aturan Senam Lantai' : panelTab === 'role' ? 'Peran Latihan Senam' : 'Kesalahan & Keselamatan'}
          subtitle="Seret judul untuk memindah"
          headerRight={
            <button type="button" onClick={() => setPanelTab(null)} className="rounded-lg p-1 text-slate-400 hover:text-white cursor-pointer">
              <X className="h-4 w-4" />
            </button>
          }
          className="w-[300px] sm:w-[320px] max-h-[65vh] overflow-y-auto"
        >
          {panelTab === 'info' && (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-900 p-1">
                <button
                  type="button"
                  onClick={() => setInfoSubTab('ukuran')}
                  className={`rounded-md py-1.5 font-bold cursor-pointer ${infoSubTab === 'ukuran' ? 'bg-amber-400 text-slate-950' : 'text-slate-300'}`}
                >
                  Ukuran
                </button>
                <button
                  type="button"
                  onClick={() => setInfoSubTab('peraturan')}
                  className={`rounded-md py-1.5 font-bold cursor-pointer ${infoSubTab === 'peraturan' ? 'bg-sky-400 text-slate-950' : 'text-slate-300'}`}
                >
                  Peraturan
                </button>
              </div>
              {infoSubTab === 'ukuran' ? (
                <div className="space-y-2">
                  {SENAM_SPECS.map((s) => (
                    <div key={s.label} className="flex items-center justify-between gap-2 border-b border-slate-800 pb-1.5">
                      <span className="text-slate-400">{s.label}</span>
                      <span className="font-bold text-slate-100 text-right">{s.value}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {SENAM_RULES.map((r) => (
                    <div key={r.title} className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-100">{r.title}</span>
                        <span className="text-[10px] font-bold text-amber-300">{r.category}</span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-snug">{r.rule}</p>
                      <p className="text-[10px] font-semibold text-rose-300">{r.penalty}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {panelTab === 'role' && (
            <div className="space-y-2 text-xs">
              {SENAM_ROLES.map((r) => (
                <div key={r.code} className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: r.color }} />
                    <span className="font-bold text-slate-100">{r.name}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-300">{r.description}</p>
                </div>
              ))}
            </div>
          )}

          {panelTab === 'pelanggaran' && (
            <div className="space-y-2 text-xs">
              {SENAM_VIOLATIONS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setViolationId(v.id);
                    drillTimeRef.current = 0;
                    setIsPlaying(true);
                  }}
                  className={`w-full rounded-lg border p-2.5 text-left cursor-pointer ${
                    violationId === v.id ? 'border-rose-400 bg-rose-950/60 text-white' : 'border-slate-800 bg-slate-900/80 text-slate-200'
                  }`}
                >
                  <div className="font-bold">{v.label}</div>
                  <p className="mt-1 text-[11px] text-slate-300">{v.rule}</p>
                  <p className="mt-1 text-[10px] font-semibold text-amber-300">{v.consequence}</p>
                </button>
              ))}
              {violationId && (
                <button type="button" onClick={() => { setViolationId(null); drillTimeRef.current = 0; }} className="w-full rounded-lg bg-slate-800 py-1.5 font-bold text-slate-100 cursor-pointer">
                  Kembali Normal
                </button>
              )}
            </div>
          )}
        </DraggablePanel>
      )}

      {/* Bottom Dock */}
      <div className="pointer-events-none absolute bottom-3 inset-x-3 z-20 flex flex-col items-center gap-1.5">
        <TechniqueSubtitleBar
          sport="senam_lantai"
          badge={hudMetric}
          caption={hudCaption}
          accent="amber"
          isAlert={Boolean(violationId)}
          onDemoViolation={(vid) => {
            setViolationId(vid as SenamViolationId);
            drillTimeRef.current = 0;
          }}
          phaseControl={{
            isPlaying,
            onTogglePlay: () => setIsPlaying((p) => !p),
            onStepPrev: () => {
              drillTimeRef.current = Math.max(0, drillTimeRef.current - 0.65);
            },
            onStepNext: () => {
              drillTimeRef.current = Math.max(0, drillTimeRef.current + 0.65);
            },
            speed,
            onCycleSpeed: () => setSpeed((s) => (s === 1 ? 0.5 : s === 0.5 ? 0.25 : 1)),
          }}
          guide={(() => {
            if (violationId) {
              const v = SENAM_VIOLATIONS.find((item) => item.id === violationId);
              return v
                ? {
                    title: v.label,
                    description: v.rule,
                    extra: v.consequence,
                    extraLabel: 'Akibat / Pengurangan',
                  }
                : null;
            }
            const d = SENAM_DRILLS.find((item) => item.id === drillId);
            return d
              ? {
                  title: d.label,
                  description: d.description,
                  cue: d.cue,
                }
              : null;
          })()}
        />

        <button
          type="button"
          onClick={() => setShowDock((v) => !v)}
          className="pointer-events-auto flex items-center gap-1 rounded-full border border-slate-700 bg-slate-950/90 px-3 py-0.5 text-[10px] font-bold text-slate-300 cursor-pointer"
        >
          {showDock ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
          {showDock ? 'Sembunyikan Kontrol' : 'Tampilkan Kontrol'}
        </button>

        {showDock && (
          <div className="pointer-events-auto flex max-w-full flex-col gap-1.5 rounded-2xl border border-slate-700/90 bg-slate-950/92 p-2 shadow-2xl">
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {SENAM_DRILLS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => handleSelectDrill(d.id)}
                  className={`rounded-xl px-2.5 py-1.5 text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                    !violationId && drillId === d.id ? 'bg-amber-400 text-slate-950' : 'bg-slate-800/90 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto">
              <button type="button" onClick={() => setIsPlaying((p) => !p)} className="flex items-center gap-1 rounded-xl bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer shrink-0">
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {isPlaying ? 'Jeda' : 'Putar'}
              </button>
              <button type="button" onClick={() => { setIsPlaying(false); drillTimeRef.current = 0; }} className="rounded-xl bg-slate-800 p-1.5 text-slate-200 cursor-pointer shrink-0">
                <Square className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={handleReset} className="rounded-xl bg-slate-800 p-1.5 text-slate-200 cursor-pointer shrink-0">
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={() => setSpeed((s) => (s === 1 ? 0.5 : s === 0.5 ? 1.5 : 1))} className="flex items-center gap-1 rounded-xl bg-slate-800 px-2 py-1.5 text-[11px] font-bold text-amber-300 cursor-pointer shrink-0">
                <Timer className="h-3.5 w-3.5" />
                {speed}×
              </button>
              <div className="mx-0.5 h-5 w-px bg-slate-800 shrink-0" />
              {([['3d', '3D'], ['samping', 'Samping'], ['depan', 'Depan'], ['atas', 'Atas']] as Array<[CameraPreset, string]>).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => applyPreset(id)}
                  className={`rounded-xl px-2 py-1.5 text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                    cameraPreset === id ? 'bg-slate-200 text-slate-950' : 'bg-slate-800/80 text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
              <div className="mx-0.5 h-5 w-px bg-slate-800 shrink-0" />
              <button
                type="button"
                onClick={() => setShowDimensions((v) => !v)}
                className={`flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-bold shrink-0 cursor-pointer ${
                  showDimensions ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                <Ruler className="h-3.5 w-3.5" />
                Dimensi
              </button>
              <button
                type="button"
                onClick={() => setShowLabels((v) => !v)}
                className={`flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-bold shrink-0 cursor-pointer ${
                  showLabels ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                <Tag className="h-3.5 w-3.5" />
                Label
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
