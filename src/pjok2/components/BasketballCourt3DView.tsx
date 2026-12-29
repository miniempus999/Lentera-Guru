import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  SlidersHorizontal,
  Square,
  Tag,
  Timer,
  Trophy,
  UserPen,
  Users,
  X,
} from 'lucide-react';
import { DraggablePanel } from './DraggablePanel';
import { TechniqueSubtitleBar } from './TechniqueSubtitleBar';
import {
  BASKETBALL_DRILLS,
  BASKETBALL_FORMATIONS,
  BASKETBALL_ROLE_MAP,
  BASKETBALL_ROLES,
  BASKETBALL_SPECS,
  BASKETBALL_VIOLATIONS,
  buildBasketballFormation,
  getBasketballCourtDims,
  type BasketballCourtDims,
  type BasketballCourtSize,
  type BasketballDrillId,
  type BasketballFormat,
  type BasketballFormationId,
  type BasketballPlayerData,
  type BasketballRoleCode,
  type BasketballViolationId,
} from '../lib/basketballData';
import {
  buildAnimatedBasketballRig,
  buildBasketballArenaGroup,
  buildBasketballAthlete,
  buildBasketballCourtMesh,
  buildBasketballDimensionOverlay,
  buildBasketballHoop,
  buildBasketballScoreboard,
  createSoftShadowTexture,
  refreshBasketballBadge,
  type AnimatedBasketballRig,
  type BasketballArenaDynamicRefs,
  type BasketballAthleteRig,
  type BasketballHoopHandle,
  type BasketballScoreboardHandle,
} from '../lib/basketball3dBuilder';
import {
  applyBasketballAthletePose,
  buildBasketballDrillSequence,
  computeBasketballAmbientTarget,
  dampAngleY,
  sampleBasketballArc,
  type BasketballBallSegment,
  type BasketballSequence,
} from '../lib/basketballAnimation';

type CameraPreset = '3d' | 'atas' | 'ring' | 'samping';

function getCameraPreset(
  preset: CameraPreset,
  dims: BasketballCourtDims,
): { pos: [number, number, number]; target: [number, number, number] } {
  if (preset === 'atas') {
    return { pos: [0, dims.isHalfCourt ? 21 : 33, 0.1], target: [0, 0, 0] };
  }
  if (preset === 'ring') {
    return {
      pos: [dims.rimX - 9.4, 4.3, 7.6],
      target: [dims.rimX - 0.8, 2.2, 0],
    };
  }
  if (preset === 'samping') {
    return {
      pos: [dims.isHalfCourt ? 1.5 : 4.2, 6.2, dims.halfW + 10.6],
      target: [dims.isHalfCourt ? 1.8 : 5.2, 1.35, 0],
    };
  }
  return dims.isHalfCourt
    ? { pos: [-5.2, 10.8, 16.5], target: [1.6, 1.2, -0.4] }
    : { pos: [3.2, 12.8, 22.0], target: [3.4, 1.2, -0.6] };
}

const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _intersect = new THREE.Vector3();
const _ballPos = new THREE.Vector3();
const _trailPos = new THREE.Vector3();
const _handR = new THREE.Vector3();
const _handL = new THREE.Vector3();
const _beadDummy = new THREE.Object3D();
const _handLocal = new THREE.Vector3(0, -0.34, 0.04);
const _liveSeg: BasketballBallSegment = {
  from: new THREE.Vector3(),
  to: new THREE.Vector3(),
  apexY: 0,
  kind: 'pass',
  tStart: 0,
  tEnd: 1,
};

function getRigHandWorldPos(
  rig: BasketballAthleteRig,
  twoHanded: boolean,
  out: THREE.Vector3,
): THREE.Vector3 {
  rig.group.updateMatrixWorld(true);
  _handR.copy(_handLocal);
  rig.rightForearmPivot.localToWorld(_handR);
  if (twoHanded) {
    _handL.copy(_handLocal);
    rig.leftForearmPivot.localToWorld(_handL);
    out.copy(_handR).add(_handL).multiplyScalar(0.5);
  } else {
    out.copy(_handR);
  }
  return out;
}

function updateArcBeads(seg: BasketballBallSegment, rig: AnimatedBasketballRig) {
  if (!seg.showArc || seg.kind === 'hold') {
    rig.arcBeads.visible = false;
    return;
  }
  const n = rig.arcBeadCount;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    sampleBasketballArc(seg, t, _trailPos);
    _beadDummy.position.copy(_trailPos);
    const s = 0.68 + Math.sin(t * Math.PI) * 0.45;
    _beadDummy.scale.setScalar(s);
    _beadDummy.updateMatrix();
    rig.arcBeads.setMatrixAt(i, _beadDummy.matrix);
  }
  rig.arcBeads.instanceMatrix.needsUpdate = true;
  (rig.arcBeads.material as THREE.MeshBasicMaterial).color.setHex(seg.arcColor ?? 0xfde047);
  rig.arcBeads.visible = true;
}

export function BasketballCourt3DView({ onClose }: { onClose?: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);

  const [courtSize, setCourtSize] = useState<BasketballCourtSize>('full');
  const [format, setFormat] = useState<BasketballFormat>('5v5');
  const [formationId, setFormationId] = useState<BasketballFormationId>('5out');
  const [activeDrill, setActiveDrill] = useState<BasketballDrillId>('free_flow');
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('3d');
  const [showLabels, setShowLabels] = useState(true);
  const [showDimensions, setShowDimensions] = useState(false);
  const [showRolePanel, setShowRolePanel] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<BasketballRoleCode>('PG');
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [phaseLabel, setPhaseLabel] = useState('SIAP SIMULASI');
  const [phaseCaption, setPhaseCaption] = useState(
    'Pilih salah satu dari 12 pola latihan di bawah lalu tekan Putar. Seret pemain untuk mengatur posisi.',
  );

  const [blueScore, setBlueScore] = useState(0);
  const [orangeScore, setOrangeScore] = useState(0);
  const [quarter, setQuarter] = useState(1);
  const [shotClock, setShotClock] = useState(24);
  const [shotClockRunning, setShotClockRunning] = useState(false);
  const [violation, setViolation] = useState<BasketballViolationId | null>(null);

  const dims = useMemo(() => getBasketballCourtDims(courtSize), [courtSize]);
  const [players, setPlayers] = useState<BasketballPlayerData[]>(() =>
    buildBasketballFormation('5v5', 'full', '5out'),
  );

  // Synced refs for zero-stale Three.js animation loop
  const playersRef = useRef(players);
  playersRef.current = players;
  const dimsRef = useRef(dims);
  dimsRef.current = dims;
  const selectedRoleRef = useRef(selectedRole);
  selectedRoleRef.current = selectedRole;
  const showLabelsRef = useRef(showLabels);
  showLabelsRef.current = showLabels;
  const showDimensionsRef = useRef(showDimensions);
  showDimensionsRef.current = showDimensions;
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const blueScoreRef = useRef(blueScore);
  blueScoreRef.current = blueScore;
  const orangeScoreRef = useRef(orangeScore);
  orangeScoreRef.current = orangeScore;
  const quarterRef = useRef(quarter);
  quarterRef.current = quarter;
  const shotClockRef = useRef(shotClock);
  shotClockRef.current = shotClock;

  const worldGroupRef = useRef<THREE.Group | null>(null);
  const arenaRef = useRef<BasketballArenaDynamicRefs | null>(null);
  const dimGroupRef = useRef<THREE.Group | null>(null);
  const athleteRigsRef = useRef<Map<string, BasketballAthleteRig>>(new Map());
  const ballRigRef = useRef<AnimatedBasketballRig | null>(null);
  const hoopsRef = useRef<BasketballHoopHandle[]>([]);
  const scoreboardRef = useRef<BasketballScoreboardHandle | null>(null);
  const shadowTexRef = useRef<THREE.CanvasTexture | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const requestRenderRef = useRef<() => void>(() => {});
  const sequenceRef = useRef<BasketballSequence | null>(null);
  const playTimeRef = useRef(0);
  const awardedSegsRef = useRef<Set<number>>(new Set());
  const releaseOriginsRef = useRef<Map<number, THREE.Vector3>>(new Map());
  const maxAnisoRef = useRef(4);
  const netShakeRef = useRef(0);
  const cheerEnergyRef = useRef(0);

  const handleApplyFormation = useCallback((fmId: BasketballFormationId) => {
    const meta = BASKETBALL_FORMATIONS.find((f) => f.id === fmId) ?? BASKETBALL_FORMATIONS[0];
    setFormationId(meta.id);
    setFormat(meta.format);
    setCourtSize(meta.courtSize);
    setIsPlaying(false);
    isPlayingRef.current = false;
    setShotClockRunning(false);
    sequenceRef.current = null;
    playTimeRef.current = 0;
    const fresh = buildBasketballFormation(meta.format, meta.courtSize, meta.id);
    setPlayers(fresh);
    setEditingPlayerId(null);
    setPhaseLabel(`FORMASI ${meta.label.toUpperCase()}`);
    setPhaseCaption(
      meta.courtSize === 'half'
        ? 'Half-Court 3v3 aktif (15,0 × 11,4 m). Seret pemain atau putar simulasi.'
        : `Formasi ${meta.label} aktif di lapangan FIBA (28,0 × 15,0 m). Siap disimulasikan.`,
    );
  }, []);

  // Update scoreboard & mounted shot clocks
  useEffect(() => {
    const sb = scoreboardRef.current;
    if (sb) {
      const banner = violation ? BASKETBALL_VIOLATIONS[violation].title : undefined;
      sb.update(blueScore, orangeScore, shotClock, quarter, banner);
    }
    hoopsRef.current.forEach((h) => h.updateShotClock(shotClock, shotClock <= 0 || violation === 'shot_clock'));
    requestRenderRef.current();
  }, [blueScore, orangeScore, shotClock, quarter, violation]);

  // Toggle 3D FIBA dimension overlay visibility
  useEffect(() => {
    if (dimGroupRef.current) {
      dimGroupRef.current.visible = showDimensions;
      requestRenderRef.current();
    }
  }, [showDimensions]);

  // 24s Shot Clock timer
  useEffect(() => {
    if (!shotClockRunning && !isPlaying) return;
    const id = window.setInterval(() => {
      setShotClock((prev) => {
        if (prev <= 0.1) {
          setShotClockRunning(false);
          setViolation('shot_clock');
          return 0;
        }
        return Math.max(0, +(prev - 0.1).toFixed(1));
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [shotClockRunning, isPlaying]);

  useEffect(() => {
    if (!violation) return;
    const ms = BASKETBALL_VIOLATIONS[violation].duration * 1000;
    const t = window.setTimeout(() => setViolation(null), ms);
    return () => window.clearTimeout(t);
  }, [violation]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) el.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  }, []);

  const rebuildWorld = useCallback(() => {
    const world = worldGroupRef.current;
    const shadowTex = shadowTexRef.current;
    if (!world || !shadowTex) return;

    hoopsRef.current.forEach((h) => h.dispose());
    hoopsRef.current = [];
    scoreboardRef.current?.dispose();
    scoreboardRef.current = null;
    arenaRef.current?.dispose();
    arenaRef.current = null;
    dimGroupRef.current = null;
    athleteRigsRef.current.clear();

    while (world.children.length > 0) {
      world.remove(world.children[0]);
    }

    const d = dimsRef.current;

    // Court floor + enclosed championship indoor arena + scoreboard
    world.add(buildBasketballCourtMesh(d, maxAnisoRef.current));
    const arena = buildBasketballArenaGroup(d);
    arenaRef.current = arena;
    world.add(arena.group);

    const sb = buildBasketballScoreboard(d);
    sb.update(blueScoreRef.current, orangeScoreRef.current, shotClockRef.current, quarterRef.current);
    scoreboardRef.current = sb;
    world.add(sb.group);

    // Pro FIBA Hoops with woven nets & 24s clocks
    const rightHoop = buildBasketballHoop(1, d, maxAnisoRef.current);
    rightHoop.updateShotClock(shotClockRef.current);
    hoopsRef.current.push(rightHoop);
    world.add(rightHoop.group);
    if (!d.isHalfCourt) {
      const leftHoop = buildBasketballHoop(-1, d, maxAnisoRef.current);
      leftHoop.updateShotClock(shotClockRef.current);
      hoopsRef.current.push(leftHoop);
      world.add(leftHoop.group);
    }

    // 3D FIBA Dimension Overlay
    const dimOverlay = buildBasketballDimensionOverlay(d);
    dimOverlay.visible = showDimensionsRef.current;
    dimGroupRef.current = dimOverlay;
    world.add(dimOverlay);

    // Articulated Players
    for (const p of playersRef.current) {
      const rig = buildBasketballAthlete(p, shadowTex);
      rig.badgeSprite.visible = showLabelsRef.current;
      rig.group.rotation.y = Math.atan2(d.rimX - p.x, 0 - p.z);
      athleteRigsRef.current.set(p.id, rig);
      world.add(rig.group);
    }

    // Animated Pebbled Basketball Rig
    const bRig = buildAnimatedBasketballRig(shadowTex);
    const pg = playersRef.current.find((p) => p.team === 'blue' && p.role === 'PG') || playersRef.current[0];
    bRig.ball.position.set(pg ? pg.x + 0.35 : 0, 1.05, pg ? pg.z + 0.25 : 0);
    bRig.shadow.position.set(bRig.ball.position.x, 0.02, bRig.ball.position.z);
    ballRigRef.current = bRig;
    world.add(bRig.group);

    requestRenderRef.current();
  }, []);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const width = Math.max(1, mount.clientWidth);
    const height = Math.max(1, mount.clientHeight);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /swiftshader|llvmpipe|software/i.test(rendererStr);

    const getCrispDpr = () =>
      isSoftwareGl ? 1.25 : Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 2);
    renderer.setPixelRatio(getCrispDpr());
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.84;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    maxAnisoRef.current = renderer.capabilities.getMaxAnisotropy();
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#131B29');
    scene.fog = new THREE.Fog('#131B29', 38, 82);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.24;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 160);
    const initCam = getCameraPreset('3d', dimsRef.current);
    camera.position.set(...initCam.pos);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initCam.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minDistance = 5.5;
    controls.maxDistance = 48;
    controls.update();
    controlsRef.current = controls;

    // Balanced warm overhead broadcast lighting (rich contrast, zero washed-out glare)
    const hemi = new THREE.HemisphereLight('#CBD5E1', '#3B2314', 0.48);
    scene.add(hemi);

    const key = new THREE.DirectionalLight('#FFEAD5', 1.15);
    key.position.set(10, 22, 14);
    key.castShadow = !isSoftwareGl;
    if (key.castShadow) {
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.near = 2;
      key.shadow.camera.far = 58;
      key.shadow.camera.left = -22;
      key.shadow.camera.right = 22;
      key.shadow.camera.top = 14;
      key.shadow.camera.bottom = -14;
      key.shadow.bias = -0.0005;
    }
    scene.add(key);

    const fillLight = new THREE.DirectionalLight('#93C5FD', 0.28);
    fillLight.position.set(-14, 13, -12);
    scene.add(fillLight);

    const shadowTex = createSoftShadowTexture();
    shadowTexRef.current = shadowTex;

    const world = new THREE.Group();
    worldGroupRef.current = world;
    scene.add(world);

    rebuildWorld();

    // Drag-to-reposition & click-to-edit players
    let draggingId: string | null = null;
    let pointerDownPos = { x: 0, y: 0 };
    let movedDuringDrag = false;

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (ev: PointerEvent) => {
      if (isPlayingRef.current) return;
      updatePointer(ev);
      _raycaster.setFromCamera(_pointer, camera);
      const hitMeshes: THREE.Object3D[] = [];
      athleteRigsRef.current.forEach((rig) => hitMeshes.push(rig.hitMesh));
      const hits = _raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const pid = hits[0].object.userData.playerId as string | undefined;
        if (pid) {
          draggingId = pid;
          movedDuringDrag = false;
          pointerDownPos = { x: ev.clientX, y: ev.clientY };
          controls.enabled = false;
          renderer.domElement.setPointerCapture(ev.pointerId);
        }
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (!draggingId) return;
      if (Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y) > 4) {
        movedDuringDrag = true;
      }
      updatePointer(ev);
      _raycaster.setFromCamera(_pointer, camera);
      if (_raycaster.ray.intersectPlane(_groundPlane, _intersect)) {
        const d = dimsRef.current;
        const nx = THREE.MathUtils.clamp(_intersect.x, -d.halfL + 0.6, d.halfL - 0.6);
        const nz = THREE.MathUtils.clamp(_intersect.z, -d.halfW + 0.6, d.halfW - 0.6);
        const rig = athleteRigsRef.current.get(draggingId);
        if (rig) {
          rig.group.position.set(nx, 0, nz);
          requestRenderRef.current();
        }
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      if (!draggingId) return;
      const pid = draggingId;
      draggingId = null;
      controls.enabled = true;
      renderer.domElement.releasePointerCapture?.(ev.pointerId);
      const rig = athleteRigsRef.current.get(pid);
      if (!movedDuringDrag) {
        setEditingPlayerId(pid);
      } else if (rig) {
        const nx = rig.group.position.x;
        const nz = rig.group.position.z;
        setPlayers((prev) => prev.map((p) => (p.id === pid ? { ...p, x: nx, z: nz, homeX: nx, homeZ: nz } : p)));
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);

    let rafId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    const afterDraw = (done: () => void) => {
      if (isSoftwareGl) window.setTimeout(done, 16);
      else done();
    };

    const renderFrame = (now: number) => {
      rafId = 0;
      if (disposed) return;

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      let needsNext = controls.update();

      // Golden pulsing ring on matching Role-Play athletes
      const selRole = selectedRoleRef.current;
      athleteRigsRef.current.forEach((rig) => {
        const pData = playersRef.current.find((p) => p.id === rig.id);
        const isMatched = pData?.role === selRole;
        const mat = rig.highlightRing.material as THREE.MeshBasicMaterial;
        if (isMatched) {
          mat.color.setHex(0xfacc15);
          mat.opacity = 0.55 + Math.sin(elapsed * 4.5) * 0.28;
          const sc = 1.06 + Math.sin(elapsed * 4.5) * 0.08;
          rig.highlightRing.scale.set(sc, sc, 1);
          needsNext = true;
        } else {
          mat.color.setHex(rig.ringOrigHex);
          mat.opacity = 0.34;
          rig.highlightRing.scale.set(1, 1, 1);
        }
        rig.badgeSprite.visible = showLabelsRef.current;
      });

      // Hoop net swish wave + crowd cheer surge after made shots
      if (netShakeRef.current > 0.01) {
        netShakeRef.current = Math.max(0, netShakeRef.current - dt * 1.9);
        hoopsRef.current.forEach((h) => {
          h.netMesh.rotation.z = Math.sin(elapsed * 30) * netShakeRef.current * 0.28;
          h.netMesh.scale.set(
            1 + netShakeRef.current * 0.16,
            1 - netShakeRef.current * 0.12,
            1 + netShakeRef.current * 0.16,
          );
        });
        needsNext = true;
      }
      if (cheerEnergyRef.current > 0.01) {
        cheerEnergyRef.current = Math.max(0, cheerEnergyRef.current - dt * 0.55);
        arenaRef.current?.updateAmbient(elapsed, cheerEnergyRef.current);
        needsNext = true;
      }

      // Active play simulation
      const seq = sequenceRef.current;
      const bRig = ballRigRef.current;
      if (isPlayingRef.current && seq && bRig) {
        if (!sportAudio.shouldHoldAnimation()) {
          playTimeRef.current += dt * speedRef.current;
        }
        if (playTimeRef.current >= seq.duration) {
          playTimeRef.current = 0;
          awardedSegsRef.current.clear();
          releaseOriginsRef.current.clear();
          setShotClock(24);
        }

        const t = playTimeRef.current;
        const phaseIdx = seq.phases.findIndex((ph) => t >= ph.tStart && t <= ph.tEnd);
        const phase = phaseIdx >= 0 ? seq.phases[phaseIdx] : seq.phases[seq.phases.length - 1];

        if (phase) {
          setPhaseLabel((prev) => (prev === phase.label ? prev : phase.label));
          setPhaseCaption((prev) => (prev === phase.caption ? prev : phase.caption));

          const span = Math.max(0.01, phase.tEnd - phase.tStart);
          const localT = THREE.MathUtils.clamp((t - phase.tStart) / span, 0, 1);
          const smooth = localT * localT * (3 - 2 * localT);

          // 1) Update active actors FIRST so hand world positions are 100% live this frame!
          const activeIds = new Set<string>();
          const activePoses = new Map<string, string>();
          for (const mv of phase.actors) {
            activeIds.add(mv.id);
            activePoses.set(mv.id, mv.pose);
            const rig = athleteRigsRef.current.get(mv.id);
            if (!rig) continue;
            const nx = THREE.MathUtils.lerp(mv.from[0], mv.to[0], smooth);
            const nz = THREE.MathUtils.lerp(mv.from[1], mv.to[1], smooth);
            const dist = Math.hypot(mv.to[0] - mv.from[0], mv.to[1] - mv.from[1]);
            rig.group.position.set(nx, 0, nz);
            const face = mv.faceTarget || [dimsRef.current.rimX, 0];
            const targetYaw = Math.atan2(face[0] - nx, face[1] - nz);
            rig.group.rotation.y = dampAngleY(rig.group.rotation.y, targetYaw, dt * 11);
            applyBasketballAthletePose(rig, mv.pose, localT, dist > 0.25 ? 1 : 0, elapsed);
          }

          // 2) Position ball seamlessly locked to hands pre-release & launched from exact release origin!
          if (phase.ball) {
            const carrierId = phase.ball.carrierId;
            const carrierRig = carrierId ? athleteRigsRef.current.get(carrierId) : undefined;
            const carrierPose = carrierId ? activePoses.get(carrierId) : undefined;
            const twoHanded =
              carrierPose === 'chest_pass' ||
              carrierPose === 'overhead_pass' ||
              carrierPose === 'inbound_hold' ||
              carrierPose === 'free_throw' ||
              carrierPose === 'shoot_jump';

            const isDribblePose =
              phase.ball.kind === 'dribble' &&
              carrierRig &&
              (carrierPose === 'dribble_low' || carrierPose === 'crossover');

            if (isDribblePose && carrierRig) {
              const yaw = carrierRig.group.rotation.y;
              const side = carrierPose === 'crossover' ? Math.sin(localT * Math.PI * 3) * 0.44 : 0.38;
              const fwd = 0.34;
              const cx = carrierRig.group.position.x;
              const cz = carrierRig.group.position.z;
              const bx = cx + Math.sin(yaw) * fwd - Math.cos(yaw) * side;
              const bz = cz + Math.cos(yaw) * fwd + Math.sin(yaw) * side;
              const wave = Math.cos(localT * Math.PI * 3);
              const by = 0.165 + Math.abs(wave) * 0.88;
              _ballPos.set(bx, by, bz);
              bRig.ball.position.copy(_ballPos);
              bRig.ball.rotation.x += dt * 7.2;
              bRig.ball.rotation.z += dt * 2.8;
              bRig.shadow.position.set(bx, 0.02, bz);
              bRig.shadow.scale.setScalar(Math.max(0.38, 1 - by * 0.16));
              bRig.arcBeads.visible = false;
              bRig.targetRing.visible = false;
            } else if (
              carrierRig &&
              (phase.ball.kind === 'hold' || t < phase.ball.tStart)
            ) {
              // Glue ball directly into the carrier's live animated hands while crouching, sprinting, or rising!
              getRigHandWorldPos(carrierRig, twoHanded, _ballPos);
              bRig.ball.position.copy(_ballPos);
              bRig.shadow.position.set(_ballPos.x, 0.02, _ballPos.z);
              bRig.shadow.scale.setScalar(Math.max(0.32, 1 - _ballPos.y * 0.14));
              bRig.arcBeads.visible = false;
              bRig.targetRing.visible = Boolean(phase.ball.targetFloor);
              if (phase.ball.targetFloor) {
                bRig.targetRing.position.set(phase.ball.targetFloor[0], 0.03, phase.ball.targetFloor[1]);
              }
            } else {
              // Capture exact live release origin ONCE the moment ball leaves hand so flight never snaps/teleports
              let origin = releaseOriginsRef.current.get(phaseIdx);
              if (!origin && carrierRig) {
                origin = getRigHandWorldPos(carrierRig, twoHanded, new THREE.Vector3());
                releaseOriginsRef.current.set(phaseIdx, origin);
              }
              _liveSeg.from.copy(origin ?? phase.ball.from);
              _liveSeg.to.copy(phase.ball.to);
              _liveSeg.apexY = phase.ball.apexY;
              _liveSeg.kind = phase.ball.kind;
              _liveSeg.tStart = phase.ball.tStart;
              _liveSeg.tEnd = phase.ball.tEnd;
              _liveSeg.showArc = phase.ball.showArc;
              _liveSeg.arcColor = phase.ball.arcColor;
              _liveSeg.targetFloor = phase.ball.targetFloor;

              const bSpan = Math.max(0.01, phase.ball.tEnd - phase.ball.tStart);
              const bT = THREE.MathUtils.clamp((t - phase.ball.tStart) / bSpan, 0, 1);
              sampleBasketballArc(_liveSeg, bT, _ballPos);
              bRig.ball.position.copy(_ballPos);
              bRig.ball.rotation.x += dt * 9.5;
              bRig.ball.rotation.z += dt * 4.0;
              bRig.shadow.position.set(_ballPos.x, 0.02, _ballPos.z);
              bRig.shadow.scale.setScalar(Math.max(0.32, 1 - _ballPos.y * 0.14));
              updateArcBeads(_liveSeg, bRig);

              if (phase.ball.targetFloor) {
                bRig.targetRing.position.set(phase.ball.targetFloor[0], 0.03, phase.ball.targetFloor[1]);
                bRig.targetRing.visible = true;
              } else {
                bRig.targetRing.visible = false;
              }

              if (phase.ball.pointsAward && bT >= 0.96 && !awardedSegsRef.current.has(phaseIdx)) {
                awardedSegsRef.current.add(phaseIdx);
                const pts = phase.ball.pointsAward;
                netShakeRef.current = 1.0;
                cheerEnergyRef.current = 1.0;
                setShotClock(24);
                if (pts.team === 'blue') setBlueScore((s) => s + pts.value);
                else setOrangeScore((s) => s + pts.value);
              }
            }
          } else {
            bRig.arcBeads.visible = false;
            bRig.targetRing.visible = false;
          }

          // Dynamic off-ball teammate spacing & defender tracking!
          athleteRigsRef.current.forEach((rig, id) => {
            if (activeIds.has(id)) return;
            const p = playersRef.current.find((pl) => pl.id === id);
            if (!p) return;
            const amb = computeBasketballAmbientTarget(p, _ballPos, elapsed, dimsRef.current);
            const curX = rig.group.position.x;
            const curZ = rig.group.position.z;
            const nx = THREE.MathUtils.lerp(curX, amb.x, dt * 2.8);
            const nz = THREE.MathUtils.lerp(curZ, amb.z, dt * 2.8);
            const spd = Math.hypot(nx - curX, nz - curZ) / Math.max(0.01, dt);
            rig.group.position.set(nx, 0, nz);
            const yaw = Math.atan2(amb.face[0] - nx, amb.face[1] - nz);
            rig.group.rotation.y = dampAngleY(rig.group.rotation.y, yaw, dt * 7);
            applyBasketballAthletePose(rig, amb.pose, 0.5, Math.min(0.65, spd * 0.35), elapsed);
          });
        }
        needsNext = true;
      } else if (bRig) {
        bRig.arcBeads.visible = false;
        bRig.targetRing.visible = false;
      }

      arenaRef.current?.updateOcclusion(camera.position);
      renderer.render(scene, camera);

      if (needsNext) {
        afterDraw(() => {
          if (!disposed && !rafId) {
            rafId = window.requestAnimationFrame(renderFrame);
          }
        });
      }
    };

    const requestRender = () => {
      if (!disposed && !rafId) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };
    requestRenderRef.current = requestRender;
    controls.addEventListener('change', requestRender);

    const ro = new ResizeObserver(() => {
      if (!mount) return;
      const w = Math.max(1, mount.clientWidth);
      const h = Math.max(1, mount.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(getCrispDpr());
      renderer.setSize(w, h);
      requestRender();
    });
    ro.observe(mount);
    requestRender();

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.removeEventListener('change', requestRender);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      hoopsRef.current.forEach((h) => h.dispose());
      scoreboardRef.current?.dispose();
      arenaRef.current?.dispose();
      shadowTex.dispose();
      envTex.dispose();
      pmrem.dispose();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [rebuildWorld]);

  useEffect(() => {
    rebuildWorld();
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (cam && ctrl) {
      const preset = getCameraPreset(cameraPreset, dims);
      cam.position.set(...preset.pos);
      ctrl.target.set(...preset.target);
      ctrl.update();
    }
  }, [courtSize, format, formationId, rebuildWorld, dims, cameraPreset]);

  const applyCameraPreset = useCallback((p: CameraPreset) => {
    setCameraPreset(p);
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (cam && ctrl) {
      const cfg = getCameraPreset(p, dimsRef.current);
      cam.position.set(...cfg.pos);
      ctrl.target.set(...cfg.target);
      ctrl.update();
      requestRenderRef.current();
    }
  }, []);

  const handlePlayToggle = useCallback(() => {
    if (isPlayingRef.current) {
      setIsPlaying(false);
      isPlayingRef.current = false;
      setShotClockRunning(false);
      requestRenderRef.current();
      return;
    }
    const seq = buildBasketballDrillSequence(activeDrill, playersRef.current, dimsRef.current);
    sequenceRef.current = seq;
    playTimeRef.current = 0;
    awardedSegsRef.current.clear();
    releaseOriginsRef.current.clear();
    setViolation(null);
    setShotClock(24);
    setShotClockRunning(true);
    setIsPlaying(true);
    isPlayingRef.current = true;
    requestRenderRef.current();
  }, [activeDrill]);

  const handleSelectDrill = useCallback((id: BasketballDrillId) => {
    setActiveDrill(id);
    const seq = buildBasketballDrillSequence(id, playersRef.current, dimsRef.current);
    sequenceRef.current = seq;
    playTimeRef.current = 0;
    awardedSegsRef.current.clear();
    releaseOriginsRef.current.clear();
    setViolation(null);
    setShotClock(24);
    setShotClockRunning(true);
    setIsPlaying(true);
    isPlayingRef.current = true;
    requestRenderRef.current();
  }, []);

  const handleResetPositions = useCallback(() => {
    setIsPlaying(false);
    isPlayingRef.current = false;
    setShotClockRunning(false);
    setShotClock(24);
    sequenceRef.current = null;
    const fresh = buildBasketballFormation(format, courtSize, formationId);
    setPlayers(fresh);
    fresh.forEach((p) => {
      const rig = athleteRigsRef.current.get(p.id);
      if (rig) {
        rig.group.position.set(p.x, 0, p.z);
        applyBasketballAthletePose(rig, 'idle', 0, 0);
      }
    });
    setPhaseLabel('FORMASI RESET');
    setPhaseCaption('Posisi pemain direset ke formasi dasar.');
    requestRenderRef.current();
  }, [format, courtSize, formationId]);

  const handleSavePlayerEdit = useCallback(
    (id: string, name: string, number: number, role: BasketballRoleCode) => {
      setPlayers((prev) =>
        prev.map((p) => {
          if (p.id !== id) return p;
          const updated = { ...p, name, number, role };
          const rig = athleteRigsRef.current.get(id);
          if (rig) refreshBasketballBadge(rig, updated);
          return updated;
        }),
      );
      setEditingPlayerId(null);
      requestRenderRef.current();
    },
    [],
  );

  const editingPlayer = players.find((p) => p.id === editingPlayerId) || null;
  const activeRoleSpec = BASKETBALL_ROLE_MAP[selectedRole];
  const matchedPlayersCount = players.filter((p) => p.role === selectedRole).length;
  const activeViolationMeta = violation ? BASKETBALL_VIOLATIONS[violation] : null;
  const spec = BASKETBALL_SPECS[courtSize];

  return (
    <div
      ref={containerRef}
      className="relative flex-1 min-h-0 h-full w-full overflow-hidden bg-[#1E293B] select-none"
    >
      {/* Isolated WebGL canvas mount */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Violation Alert Banner (no backdrop-blur over WebGL) */}
      {activeViolationMeta && (
        <div className="pointer-events-none absolute left-1/2 top-16 z-40 w-[min(92vw,440px)] -translate-x-1/2 rounded-xl border-2 border-red-400 bg-[#2a0b0e] px-4 py-3 text-center shadow-2xl">
          <div className="mb-1 flex items-center justify-center gap-2 text-[11px] font-bold uppercase tracking-wider text-red-300">
            <AlertTriangle className="h-3.5 w-3.5" />
            {activeViolationMeta.badge}
          </div>
          <div className="text-sm font-black tracking-wide text-white">{activeViolationMeta.title}</div>
          <div className="mt-1 text-xs text-red-100/90">{activeViolationMeta.subtitle}</div>
        </div>
      )}

      {/* Draggable Top-Left Scoreboard & Shot Clock HUD */}
      <DraggablePanel
        initialCorner="top-left"
        title="Bola Basket 3D"
        subtitle={spec.sizeText}
        headerRight={<Trophy className="h-3.5 w-3.5 text-amber-400" />}
        className="w-[276px] border border-white/15 bg-[#0F172A]/95"
      >
        <div className="space-y-2 p-2.5 text-slate-100">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-lg border border-slate-700/80 bg-[#09111F] px-2.5 py-2">
            <div className="text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">Biru</div>
              <div className="font-mono text-2xl font-black leading-none text-white">{blueScore}</div>
            </div>
            <div className="flex flex-col items-center border-x border-slate-700/70 px-2.5">
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Q{quarter}</span>
              <span
                className={`font-mono text-lg font-black leading-tight ${
                  shotClock <= 5 ? 'text-red-400' : 'text-amber-400'
                }`}
              >
                {Math.max(0, Math.ceil(shotClock)).toString().padStart(2, '0')}
              </span>
              <span className="text-[9px] text-slate-400">24s</span>
            </div>
            <div className="text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-orange-400">Oranye</div>
              <div className="font-mono text-2xl font-black leading-none text-white">{orangeScore}</div>
            </div>
          </div>

          <div className="flex items-center justify-between text-[10px] font-semibold text-slate-300">
            <span>{spec.rimText}</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShotClockRunning((r) => !r)}
                className="rounded border border-slate-600 bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-100 hover:bg-slate-700 cursor-pointer"
                title="Mulai/Jeda Shot Clock"
              >
                {shotClockRunning ? <Pause className="h-2.5 w-2.5" /> : <Timer className="h-2.5 w-2.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShotClock(24);
                  setViolation(null);
                }}
                className="rounded border border-slate-600 bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-amber-300 hover:bg-slate-700 cursor-pointer"
              >
                24s
              </button>
            </div>
          </div>

        </div>
      </DraggablePanel>

      {/* Draggable Top-Right Role-Play Inspector */}
      {showRolePanel && (
        <DraggablePanel
          initialCorner="top-right"
          title="Peran Pemain (Role-Play)"
          subtitle={`${matchedPlayersCount} pemain aktif`}
          headerRight={
            <button
              type="button"
              onClick={() => setShowRolePanel(false)}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-700 hover:text-white cursor-pointer"
              title="Tutup panel peran"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          }
          className="w-[292px] border border-white/15 bg-[#0F172A]/95"
        >
          <div className="space-y-2.5 p-2.5 text-slate-100">
            <div className="grid grid-cols-5 gap-1">
              {BASKETBALL_ROLES.map((r) => {
                const active = selectedRole === r.code;
                return (
                  <button
                    key={r.code}
                    type="button"
                    onClick={() => {
                      setSelectedRole(r.code);
                      requestRenderRef.current();
                    }}
                    className={`rounded-md border px-1 py-1 text-[11px] font-black transition cursor-pointer ${
                      active
                        ? 'border-amber-400 bg-amber-500/25 text-amber-200'
                        : 'border-slate-700 bg-slate-800/90 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {r.shortLabel}
                  </button>
                );
              })}
            </div>

            <div className="rounded-lg border border-slate-700 bg-slate-900 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-extrabold text-amber-300">{activeRoleSpec.label}</div>
                <BookOpen className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              </div>
              <p className="mt-1 text-[11px] leading-snug text-slate-300">{activeRoleSpec.desc}</p>
              <div className="mt-2 space-y-1 text-[10.5px] leading-snug text-slate-200">
                <div>
                  <span className="font-bold text-sky-400">Menyerang:</span> {activeRoleSpec.attackTip}
                </div>
                <div>
                  <span className="font-bold text-orange-400">Bertahan:</span> {activeRoleSpec.defendTip}
                </div>
                <div>
                  <span className="font-bold text-amber-400">Aturan:</span> {activeRoleSpec.ruleNote}
                </div>
              </div>
            </div>
          </div>
        </DraggablePanel>
      )}

      {/* Compact Settings Popover */}
      {showSettings && (
        <div className="absolute bottom-16 right-3 z-30 w-[308px] rounded-2xl border border-white/15 bg-[#0F172A] p-3 text-slate-100 shadow-2xl space-y-3">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-200">
              Pengaturan Lapangan
            </span>
            <button
              type="button"
              onClick={() => setShowSettings(false)}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Formasi & Ukuran
            </div>
            <div className="grid grid-cols-4 gap-1">
              {BASKETBALL_FORMATIONS.map((fm) => (
                <button
                  key={fm.id}
                  type="button"
                  onClick={() => handleApplyFormation(fm.id)}
                  className={`h-8 rounded-lg text-[10.5px] font-bold cursor-pointer transition-colors ${
                    formationId === fm.id
                      ? 'bg-orange-500 text-slate-950'
                      : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {fm.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Sudut Kamera
            </div>
            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  ['3d', '3D TV'],
                  ['atas', 'Atas'],
                  ['ring', 'Ring'],
                  ['samping', 'Samping'],
                ] as [CameraPreset, string][]
              ).map(([id, lbl]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => applyCameraPreset(id)}
                  className={`h-8 rounded-lg text-[11px] font-bold cursor-pointer ${
                    cameraPreset === id
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Skor & Kuarter
            </div>
            <div className="grid grid-cols-4 gap-1">
              <button
                type="button"
                onClick={() => setBlueScore((s) => s + 2)}
                className="h-7 rounded border border-sky-700 bg-sky-900/60 text-[10px] font-bold text-sky-200 hover:bg-sky-800 cursor-pointer"
              >
                +2 Biru
              </button>
              <button
                type="button"
                onClick={() => setBlueScore((s) => s + 3)}
                className="h-7 rounded border border-sky-500 bg-sky-800/70 text-[10px] font-bold text-sky-100 hover:bg-sky-700 cursor-pointer"
              >
                +3 Biru
              </button>
              <button
                type="button"
                onClick={() => setOrangeScore((s) => s + 2)}
                className="h-7 rounded border border-orange-700 bg-orange-900/60 text-[10px] font-bold text-orange-200 hover:bg-orange-800 cursor-pointer"
              >
                +2 Orny
              </button>
              <button
                type="button"
                onClick={() => setOrangeScore((s) => s + 3)}
                className="h-7 rounded border border-orange-500 bg-orange-800/70 text-[10px] font-bold text-orange-100 hover:bg-orange-700 cursor-pointer"
              >
                +3 Orny
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1 pt-1">
              <button
                type="button"
                onClick={() => setQuarter((q) => (q >= 4 ? 1 : q + 1))}
                className="h-7 rounded bg-slate-800 text-[10px] font-bold text-slate-200 hover:bg-slate-700 cursor-pointer"
              >
                Kuarter +1 (Q{quarter})
              </button>
              <button
                type="button"
                onClick={() => {
                  setBlueScore(0);
                  setOrangeScore(0);
                  setQuarter(1);
                  setShotClock(24);
                  setViolation(null);
                }}
                className="h-7 rounded bg-slate-800 text-[10px] font-bold text-rose-300 hover:bg-slate-700 cursor-pointer"
              >
                Reset Skor
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Demo Pelanggaran
            </div>
            <div className="grid grid-cols-2 gap-1">
              {(
                [
                  ['traveling', 'Traveling'],
                  ['double_dribble', 'Double Dribble'],
                  ['three_seconds', '3 Detik Paint'],
                  ['shot_clock', 'Shot Clock 24s'],
                ] as [BasketballViolationId, string][]
              ).map(([id, lbl]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setViolation(id);
                    if (id === 'shot_clock') {
                      setShotClock(0);
                      setShotClockRunning(false);
                    }
                  }}
                  className="h-7 rounded border border-red-800/80 bg-red-950/75 text-[10px] font-bold text-red-200 hover:bg-red-900 cursor-pointer"
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-white/10">
            <button
              type="button"
              onClick={() => {
                setShowLabels((v) => !v);
                requestRenderRef.current();
              }}
              className={`inline-flex items-center justify-center gap-1 h-8 rounded-lg text-[11px] font-bold cursor-pointer ${
                showLabels
                  ? 'bg-emerald-500/25 border border-emerald-400/50 text-emerald-200'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              <Tag className="w-3.5 h-3.5" />
              <span>{showLabels ? 'Label' : 'Off'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowDimensions((v) => !v)}
              className={`inline-flex items-center justify-center gap-1 h-8 rounded-lg text-[11px] font-bold cursor-pointer ${
                showDimensions
                  ? 'bg-emerald-500/25 border border-emerald-400/50 text-emerald-200'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              <Ruler className="w-3.5 h-3.5" />
              <span>{showDimensions ? 'Ukuran' : 'Off'}</span>
            </button>
            <button
              type="button"
              onClick={handleResetPositions}
              className="inline-flex items-center justify-center gap-1 h-8 rounded-lg bg-slate-800 hover:bg-rose-600/80 text-slate-200 hover:text-white text-[11px] font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      )}

      {/* Player Edit Modal */}
      {editingPlayer && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-xs rounded-xl border border-slate-600 bg-[#0F172A] p-4 text-slate-100 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                <UserPen className="h-4 w-4" /> Edit Pemain
              </div>
              <button
                type="button"
                onClick={() => setEditingPlayerId(null)}
                className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <PlayerEditForm player={editingPlayer} onSave={handleSavePlayerEdit} />
          </div>
        </div>
      )}

      {/* Collapsible Single-Row Broadcast Control Dock */}
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-20 flex flex-col items-center gap-1.5">
        <TechniqueSubtitleBar
          sport="bola_basket"
          badge={violation ? BASKETBALL_VIOLATIONS[violation].badge : phaseLabel}
          caption={violation ? BASKETBALL_VIOLATIONS[violation].subtitle : phaseCaption}
          accent="orange"
          isAlert={Boolean(violation)}
          onDemoViolation={(vid) => {
            setViolation(vid as BasketballViolationId);
            playTimeRef.current = 0;
          }}
          phaseControl={{
            isPlaying,
            onTogglePlay: handlePlayToggle,
            onStepPrev: () => {
              playTimeRef.current = Math.max(0, playTimeRef.current - 0.6);
            },
            onStepNext: () => {
              playTimeRef.current = Math.max(0, playTimeRef.current + 0.6);
            },
            speed,
            onCycleSpeed: () => setSpeed((s) => (s === 1 ? 0.5 : s === 0.5 ? 0.25 : 1)),
          }}
          guide={(() => {
            if (violation) {
              const v = BASKETBALL_VIOLATIONS[violation];
              return {
                title: v.title,
                description: v.subtitle,
                extra: v.badge,
                extraLabel: 'Pelanggaran / Sanksi',
              };
            }
            const d = BASKETBALL_DRILLS.find((item) => item.id === activeDrill);
            return d
              ? {
                  title: d.label,
                  description: d.desc,
                  extra: d.badge,
                  extraLabel: 'Kategori',
                }
              : null;
          })()}
        />

        {dockCollapsed ? (
          <button
            type="button"
            onClick={() => setDockCollapsed(false)}
            className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#0F172A] px-3 py-1.5 text-xs font-bold text-slate-100 shadow-lg hover:bg-slate-800 cursor-pointer"
          >
            <ChevronUp className="h-3.5 w-3.5 text-orange-400" /> Kontrol Simulasi Basket
          </button>
        ) : (
          <div className="pointer-events-auto max-w-full flex items-center gap-2 px-2.5 py-1.5 rounded-2xl bg-[#0F172A] border border-white/15 shadow-2xl overflow-x-auto">
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handlePlayToggle}
                className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-extrabold cursor-pointer transition-colors whitespace-nowrap ${
                  isPlaying
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-orange-500 hover:bg-orange-400 text-slate-950'
                }`}
              >
                {isPlaying ? (
                  <Square className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current" />
                )}
                <span>{isPlaying ? 'Stop' : 'Putar'}</span>
              </button>

              <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-800/90 border border-white/10">
                {([0.5, 1] as const).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSpeed(sp)}
                    className={`h-8 px-2 rounded-md text-[11px] font-bold cursor-pointer ${
                      speed === sp
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {sp}×
                  </button>
                ))}
              </div>
            </div>

            {/* All 12 Basketball Drill Tabs */}
            <div className="flex items-center gap-0.5 p-0.5 rounded-xl bg-slate-800/90 border border-white/10 shrink-0">
              {BASKETBALL_DRILLS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  title={d.desc}
                  onClick={() => handleSelectDrill(d.id)}
                  className={`h-8 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap ${
                    activeDrill === d.id
                      ? 'bg-orange-500 text-slate-950'
                      : 'text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {d.shortLabel}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowRolePanel((v) => !v)}
                className={`h-8 px-2 rounded-lg border text-[11px] font-bold cursor-pointer ${
                  showRolePanel
                    ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                    : 'border-slate-700 bg-slate-800 text-slate-200'
                }`}
                title="Peran Pemain"
              >
                <Users className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setShowSettings((v) => !v)}
                className={`h-8 px-2 rounded-lg border text-[11px] font-bold cursor-pointer ${
                  showSettings
                    ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                    : 'border-slate-700 bg-slate-800 text-slate-200'
                }`}
                title="Pengaturan"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                className="h-8 px-2 rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
                title="Layar Penuh"
              >
                {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => setDockCollapsed(true)}
                className="h-8 px-2 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
                title="Sembunyikan Kontrol"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>

              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className="h-8 px-2 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
                  title="Tutup"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function PlayerEditForm({
  player,
  onSave,
}: {
  player: BasketballPlayerData;
  onSave: (id: string, name: string, number: number, role: BasketballRoleCode) => void;
}) {
  const [name, setName] = useState(player.name);
  const [number, setNumber] = useState(player.number);
  const [role, setRole] = useState<BasketballRoleCode>(player.role);

  return (
    <form
      className="space-y-3 text-xs"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(player.id, name.trim() || player.name, Math.max(0, Math.min(99, Number(number) || 0)), role);
      }}
    >
      <div>
        <label className="mb-1 block text-[10px] font-bold uppercase text-slate-400">Nama Pemain</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-400"
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="mb-1 block text-[10px] font-bold uppercase text-slate-400">Nomor</label>
          <input
            type="number"
            min={0}
            max={99}
            value={number}
            onChange={(e) => setNumber(Number(e.target.value))}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-400"
          />
        </div>
        <div>
          <label className="mb-1 block text-[10px] font-bold uppercase text-slate-400">Peran</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as BasketballRoleCode)}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-white outline-none focus:border-amber-400"
          >
            {BASKETBALL_ROLES.map((r) => (
              <option key={r.code} value={r.code}>
                {r.shortLabel}
              </option>
            ))}
          </select>
        </div>
      </div>
      <button
        type="submit"
        className="w-full rounded-lg bg-orange-500 py-2 text-xs font-black text-slate-950 hover:bg-orange-400 cursor-pointer"
      >
        Simpan Perubahan
      </button>
    </form>
  );
}
