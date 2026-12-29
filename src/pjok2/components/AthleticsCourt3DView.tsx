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
  ATHLETICS_DRILLS,
  ATHLETICS_ROLE_MAP,
  ATHLETICS_ROLES,
  ATHLETICS_RULES,
  ATHLETICS_SPECS,
  ATHLETICS_STADIUM_DIMS,
  ATHLETICS_VIOLATIONS,
  buildAthleticsAthletes,
  getLaneCenterZ,
  type AtletikDrillId,
  type AtletikPlayerData,
  type AtletikRoleCode,
  type AtletikViolationId,
} from '../lib/atletikData';
import {
  buildAthleticsDimensionOverlay,
  buildAthleticsStadium,
  buildAtletikAthlete,
  buildF1DimensionOverlay,
  buildF1SlalomCurve,
  buildRelayBaton,
  buildRelayRing,
  buildShotPutSphere,
  createAtletikShadowTexture,
  refreshAtletikBadge,
  type AtletikAthleteRig,
  type AtletikStadiumRefs,
} from '../lib/atletik3dBuilder';
import { applyAtletikPose, dampAngleY, type AtletikPoseType } from '../lib/atletikAnimation';

type CameraPreset = '3d' | 'start' | 'samping' | 'atas' | 'lapangan';

function getCameraPreset(preset: CameraPreset): {
  pos: [number, number, number];
  target: [number, number, number];
} {
  if (preset === 'start') {
    return { pos: [-26.5, 4.2, 23.0], target: [-18.5, 1.0, 12.0] };
  }
  if (preset === 'samping') {
    return { pos: [0, 7.5, 31.0], target: [0, 1.1, 10.5] };
  }
  if (preset === 'atas') {
    return { pos: [0, 48, 0.2], target: [0, 0, 2.0] };
  }
  if (preset === 'lapangan') {
    return { pos: [-3.5, 7.8, 16.5], target: [2.5, 0.8, 1.0] };
  }
  return { pos: [-8.5, 14.2, 34.5], target: [1.5, 1.1, 8.2] };
}

const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _intersect = new THREE.Vector3();
const _handLocal = new THREE.Vector3(0, -0.26, 0.03);
const _handWorld = new THREE.Vector3();
const _slalomPos = new THREE.Vector3();
const _slalomTan = new THREE.Vector3();

function getHandWorldPos(rig: AtletikAthleteRig, side: 'left' | 'right', out: THREE.Vector3): THREE.Vector3 {
  rig.group.updateMatrixWorld(true);
  out.copy(_handLocal);
  if (side === 'left') rig.leftForearmPivot.localToWorld(out);
  else rig.rightForearmPivot.localToWorld(out);
  return out;
}

export function AthleticsCourt3DView() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const dims = ATHLETICS_STADIUM_DIMS;

  const [players, setPlayers] = useState<AtletikPlayerData[]>(() => buildAthleticsAthletes(dims));
  const playersRef = useRef(players);
  playersRef.current = players;

  const [drillId, setDrillId] = useState<AtletikDrillId>('lari_f1');
  const drillIdRef = useRef(drillId);
  drillIdRef.current = drillId;

  const [activeViolation, setActiveViolation] = useState<AtletikViolationId | null>(null);
  const violationRef = useRef(activeViolation);
  violationRef.current = activeViolation;

  const [isPlaying, setIsPlaying] = useState(true);
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const [speed, setSpeed] = useState<number>(1);
  const speedRef = useRef(speed);
  speedRef.current = speed;

  const [showDimensions, setShowDimensions] = useState(true);
  const showDimensionsRef = useRef(showDimensions);
  showDimensionsRef.current = showDimensions;
  const [showLabels, setShowLabels] = useState(true);
  const [showDock, setShowDock] = useState(true);
  const [panelTab, setPanelTab] = useState<'info' | 'role' | 'pelanggaran' | null>(null);
  const [infoSubTab, setInfoSubTab] = useState<'ukuran' | 'peraturan'>('ukuran');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('3d');

  // Edit athlete modal state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editNum, setEditNum] = useState('');
  const [editRole, setEditRole] = useState<AtletikRoleCode>('SPR');

  // Live HUD caption & readout
  const [hudCaption, setHudCaption] = useState('Sirkuit Lari F1 Kids’ Athletics siap dimulai!');
  const [hudMetric, setHudMetric] = useState('F1 READY');

  // Three.js object refs
  const stadiumRef = useRef<AtletikStadiumRefs | null>(null);
  const dimGroupRef = useRef<THREE.Group | null>(null);
  const f1DimGroupRef = useRef<THREE.Group | null>(null);
  const rigsRef = useRef<Map<string, AtletikAthleteRig>>(new Map());
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const camTransitionRef = useRef<{
    active: boolean;
    toPos: THREE.Vector3;
    toTarget: THREE.Vector3;
  }>({
    active: false,
    toPos: new THREE.Vector3(),
    toTarget: new THREE.Vector3(),
  });
  const drillTimeRef = useRef(0);
  const shotReleaseOriginRef = useRef<THREE.Vector3 | null>(null);
  const hudUpdateAccumRef = useRef(0);

  const selectedPlayer = useMemo(
    () => players.find((p) => p.id === selectedId) ?? null,
    [players, selectedId],
  );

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
    (id: AtletikDrillId) => {
      setActiveViolation(null);
      setDrillId(id);
      drillTimeRef.current = 0;
      shotReleaseOriginRef.current = null;
      setIsPlaying(true);

      // Focus camera naturally on the selected event
      if (id === 'start_jongkok') applyPreset('start');
      else if (id === 'lompat_jauh' || id === 'tolak_peluru') applyPreset('lapangan');
      else if (id === 'estafet_4x100' || id === 'lari_gawang') applyPreset('samping');
      else applyPreset('3d');
    },
    [applyPreset],
  );

  const handleSelectViolation = useCallback(
    (id: AtletikViolationId) => {
      setActiveViolation(id);
      drillTimeRef.current = 0;
      shotReleaseOriginRef.current = null;
      setIsPlaying(true);
      if (id === 'false_start') applyPreset('start');
      else if (id === 'foul_jump') applyPreset('lapangan');
      else applyPreset('samping');
    },
    [applyPreset],
  );

  const handleReset = useCallback(() => {
    drillTimeRef.current = 0;
    shotReleaseOriginRef.current = null;
    setActiveViolation(null);
    setPlayers(buildAthleticsAthletes(dims));
    setIsPlaying(true);
    applyPreset('3d');
  }, [applyPreset, dims]);

  const toggleFullscreen = useCallback(() => {
    const el = wrapperRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Sync dimension overlay & badge visibility
  useEffect(() => {
    const showF1 = showDimensions && drillId === 'lari_f1' && !activeViolation;
    const showStd = showDimensions && (drillId !== 'lari_f1' || Boolean(activeViolation));
    if (f1DimGroupRef.current) f1DimGroupRef.current.visible = showF1;
    if (dimGroupRef.current) dimGroupRef.current.visible = showStd;
  }, [showDimensions, drillId, activeViolation]);

  useEffect(() => {
    rigsRef.current.forEach((rig) => {
      rig.badgeSprite.visible = showLabels;
    });
  }, [showLabels]);

  // Sync player edits to badge sprites
  useEffect(() => {
    players.forEach((p) => {
      const rig = rigsRef.current.get(p.id);
      if (rig) refreshAtletikBadge(rig, p);
    });
  }, [players]);

  const openEditModal = useCallback((p: AtletikPlayerData) => {
    setEditingId(p.id);
    setEditName(p.name);
    setEditNum(String(p.number));
    setEditRole(p.role);
  }, []);

  const saveEdit = useCallback(() => {
    if (!editingId) return;
    setPlayers((prev) =>
      prev.map((p) =>
        p.id === editingId
          ? {
              ...p,
              name: editName.trim() || p.name,
              number: Math.max(0, Math.min(99, parseInt(editNum, 10) || p.number)),
              role: editRole,
            }
          : p,
      ),
    );
    setEditingId(null);
  }, [editingId, editName, editNum, editRole]);

  // Main Three.js scene lifecycle
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    // Crisp late-afternoon outdoor sky with soft horizon fog fade-off
    scene.background = new THREE.Color(0x8bb8e8);
    scene.fog = new THREE.FogExp2(0x9ec4ea, 0.0082);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(44, w / h, 0.2, 260);
    const initCam = getCameraPreset('3d');
    camera.position.set(...initCam.pos);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });

    // Software WebGL guard detected from renderer string (never UA)
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg
      ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '')
      : '';
    const isSoftwareGl = /swiftshader|llvmpipe|software|mesa/i.test(rendererStr);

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
    renderer.toneMappingExposure = 0.88;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Subtle procedural studio/sky environment lighting (no glare!)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.26;
    pmrem.dispose();

    // Outdoor golden-afternoon sunlight + cool sky hemisphere bounce
    const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x3b5e35, 0.72);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff1d6, 1.55);
    sun.position.set(28, 34, 24);
    sun.castShadow = !isSoftwareGl;
    if (sun.castShadow) {
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.camera.left = -40;
      sun.shadow.camera.right = 40;
      sun.shadow.camera.top = 30;
      sun.shadow.camera.bottom = -30;
      sun.shadow.camera.near = 5;
      sun.shadow.camera.far = 110;
      sun.shadow.bias = -0.0005;
    }
    scene.add(sun);

    const rim = new THREE.DirectionalLight(0x93c5fd, 0.35);
    rim.position.set(-24, 18, -28);
    scene.add(rim);

    // Build Stadium & Dimension Overlay
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const stadium = buildAthleticsStadium(dims, maxAniso);
    scene.add(stadium.group);
    stadiumRef.current = stadium;

    const dimOverlay = buildAthleticsDimensionOverlay(dims);
    dimOverlay.visible = false;
    scene.add(dimOverlay);
    dimGroupRef.current = dimOverlay;

    const f1DimOverlay = buildF1DimensionOverlay(dims);
    f1DimOverlay.visible = showDimensionsRef.current && drillIdRef.current === 'lari_f1';
    scene.add(f1DimOverlay);
    f1DimGroupRef.current = f1DimOverlay;

    const f1SlalomCurve = buildF1SlalomCurve(dims);

    // Build Athletes
    const shadowTex = createAtletikShadowTexture();
    const rigs = new Map<string, AtletikAthleteRig>();
    const hitMeshes: THREE.Mesh[] = [];
    for (const p of playersRef.current) {
      const rig = buildAtletikAthlete(p, shadowTex);
      rig.group.position.set(p.homeX, 0, p.homeZ);
      rig.group.rotation.y = Math.atan2(p.facingX, p.facingZ);
      scene.add(rig.group);
      rigs.set(p.id, rig);
      hitMeshes.push(rig.hitMesh);
    }
    rigsRef.current = rigs;

    // Relay Batons (Blue lane 3 & Orange lane 5)
    const batonBlue = buildRelayBaton();
    batonBlue.visible = false;
    scene.add(batonBlue);

    const batonOrange = buildRelayBaton();
    batonOrange.material = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.3, metalness: 0.3 });
    batonOrange.visible = false;
    scene.add(batonOrange);

    // F1 Soft Relay Ring (Gelang Estafet Kids' Athletics)
    const relayRing = buildRelayRing(0xfacc15);
    relayRing.visible = false;
    scene.add(relayRing);

    // Shot Put Steel Sphere + Shadow
    const shotSphere = buildShotPutSphere();
    shotSphere.visible = false;
    scene.add(shotSphere);

    const shotShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.45, 0.45),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.6 }),
    );
    shotShadow.rotation.x = -Math.PI / 2;
    shotShadow.position.y = 0.03;
    shotShadow.visible = false;
    scene.add(shotShadow);

    // OrbitControls — full IFP smartboard TV support (pinch zoom, 2-finger pan, 1-finger rotate)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initCam.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4.5;
    controls.maxDistance = 78;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.update();
    controlsRef.current = controls;

    // Cancel camera tween when user touches/drags
    const cancelTween = () => {
      camTransitionRef.current.active = false;
    };
    controls.addEventListener('start', cancelTween);

    // Pointer interaction: tap athlete to select, drag to reposition on track/infield
    let draggingId: string | null = null;
    let moved = false;

    const toNdc = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      toNdc(e);
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const id = hits[0].object.userData.athleteId as string;
        if (id) {
          draggingId = id;
          moved = false;
          setSelectedId(id);
          controls.enabled = false;
          renderer.domElement.setPointerCapture?.(e.pointerId);
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!draggingId) return;
      moved = true;
      toNdc(e);
      _raycaster.setFromCamera(_pointer, camera);
      if (_raycaster.ray.intersectPlane(_groundPlane, _intersect)) {
        const nx = Math.max(-28, Math.min(28, _intersect.x));
        const nz = Math.max(-16, Math.min(18, _intersect.z));
        const rig = rigs.get(draggingId);
        if (rig) {
          rig.group.position.x = nx;
          rig.group.position.z = nz;
        }
      }
    };

    const endDrag = (e?: PointerEvent) => {
      if (draggingId) {
        if (moved) {
          const rig = rigs.get(draggingId);
          if (rig) {
            const finalX = rig.group.position.x;
            const finalZ = rig.group.position.z;
            setPlayers((prev) =>
              prev.map((p) => (p.id === draggingId ? { ...p, homeX: finalX, homeZ: finalZ } : p)),
            );
          }
        }
        draggingId = null;
        controls.enabled = true;
        if (e) renderer.domElement.releasePointerCapture?.(e.pointerId);
      }
    };

    const onPointerCancel = (e: PointerEvent) => endDrag(e);

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', endDrag);
    renderer.domElement.addEventListener('pointercancel', onPointerCancel);

    // ResizeObserver keeps canvas sharp in any layout/fullscreen change
    const ro = new ResizeObserver(() => {
      const nw = Math.max(1, container.clientWidth);
      const nh = Math.max(1, container.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(getCrispDpr());
      renderer.setSize(nw, nh, false);
    });
    ro.observe(container);

    // Animation loop
    let rafId = 0;
    let lastNow = performance.now();
    let elapsedTotal = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      elapsedTotal += rawDt;

      // Smooth camera preset tween
      if (camTransitionRef.current.active) {
        const k = 1 - Math.exp(-5.5 * rawDt);
        camera.position.lerp(camTransitionRef.current.toPos, k);
        controls.target.lerp(camTransitionRef.current.toTarget, k);
        if (camera.position.distanceTo(camTransitionRef.current.toPos) < 0.08) {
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

      // Defaults for props per frame
      const isF1Mode = curDrill === 'lari_f1' && !curViol;
      stadium.setHurdlesVisible(curDrill === 'lari_gawang' || curDrill === 'free_flow');
      stadium.setF1Visible(isF1Mode);
      if (f1DimGroupRef.current) f1DimGroupRef.current.visible = showDimensionsRef.current && isF1Mode;
      if (dimGroupRef.current) dimGroupRef.current.visible = showDimensionsRef.current && !isF1Mode;
      stadium.setFinishTapeBroken(false);
      stadium.setFoulFlagColor(0xf8fafc);
      stadium.sandMarker.visible = false;
      stadium.shotMarker.visible = false;
      batonBlue.visible = false;
      batonOrange.visible = false;
      relayRing.visible = false;
      shotSphere.visible = false;
      shotShadow.visible = false;

      let nextCaption = '';
      let nextMetric = '0.00 s';
      let cheerEnergy = 0;

      // Helper to update athlete smoothly
      const place = (
        id: string,
        x: number,
        y: number,
        z: number,
        pose: AtletikPoseType,
        faceX = 1,
        faceZ = 0,
        phase = 0,
      ) => {
        const rig = rigs.get(id);
        if (!rig || draggingId === id) return;
        rig.group.visible = true;
        rig.group.position.set(x, y, z);
        rig.group.rotation.y = dampAngleY(rig.group.rotation.y, Math.atan2(faceX, faceZ), 14, rawDt);
        rig.shadowMesh.scale.setScalar(Math.max(0.45, 1 - y * 0.35));
        applyAtletikPose(rig, pose, isPlayingRef.current ? t : elapsedTotal * 0.25, rawDt, phase);
      };

      const hide = (id: string) => {
        const rig = rigs.get(id);
        if (rig) rig.group.visible = false;
      };

      // ================= VIOLATION DEMOS =================
      if (curViol === 'false_start') {
        const cyc = t % 5.5;
        const lane4Z = getLaneCenterZ(4, dims);
        hide('est-3');
        hide('est-5');
        hide('gaw-6');
        hide('ljp-1');
        hide('tlp-1');

        const poseOther: AtletikPoseType = cyc < 1.5 ? 'set_bersedia' : 'set_siap';
        const blockStartX = dims.startX - 0.56;
        place('spr-2', blockStartX, 0, getLaneCenterZ(2, dims), poseOther, 1, 0, 0.2);
        place('spr-3', blockStartX, 0, getLaneCenterZ(3, dims), poseOther, 1, 0, 0.8);
        place('spr-5', blockStartX, 0, getLaneCenterZ(5, dims), poseOther, 1, 0, 1.4);

        if (cyc < 2.2) {
          place('spr-4', blockStartX, 0, lane4Z, cyc < 1.4 ? 'set_bersedia' : 'set_siap', 1, 0);
          place('str-1', dims.startX + 1.8, 0, dims.outerRadius + 1.5, 'starter_ready', 0, -1);
          nextCaption = cyc < 1.4 ? 'Aba-aba: BERSEDIA...' : 'Aba-aba: SIAP... (tunggu peluit!)';
          nextMetric = 'HOLD';
          stadium.updateTimer(0, 'TUNGGU ABA-ABA', '#FACC15');
        } else {
          const runT = Math.min(2.2, cyc - 2.2);
          place('spr-4', dims.startX + runT * 6.4, 0, lane4Z, 'sprint', 1, 0);
          place('str-1', dims.startX + 1.8, 0, dims.outerRadius + 1.5, 'starter_signal', 0, -1);
          nextCaption = 'PELANGGARAN! Lintasan 4 (#7) CURI START sebelum tembakan!';
          nextMetric = 'FOUL';
          stadium.updateTimer(0, 'CURI START (DQ)', '#EF4444');
        }
      } else if (curViol === 'lane_violation') {
        const cyc = t % 6.2;
        const p = Math.min(1, cyc / 5.0);
        hide('est-3');
        hide('est-5');
        hide('gaw-6');
        hide('ljp-1');
        hide('tlp-1');
        const x = dims.startX + p * 44;
        const driftZ = p > 0.25 && p < 0.72 ? -Math.sin(((p - 0.25) / 0.47) * Math.PI) * 1.15 : 0;
        place('spr-2', x - 1.2, 0, getLaneCenterZ(2, dims), 'sprint', 1, 0, 0.3);
        place('spr-3', x + 0.4, 0, getLaneCenterZ(3, dims) + driftZ, 'sprint', 1, driftZ < -0.1 ? -0.25 : 0, 0.9);
        place('spr-4', x + 0.2, 0, getLaneCenterZ(4, dims), 'sprint', 1, 0, 1.5);
        place('spr-5', x - 0.8, 0, getLaneCenterZ(5, dims), 'sprint', 1, 0, 2.1);
        place('str-1', dims.startX + 1.8, 0, dims.outerRadius + 1.5, 'starter_signal', 0, -1);
        nextCaption = driftZ < -0.35
          ? 'PELANGGARAN! Lintasan 3 menginjak garis dalam ke Lintasan 2!'
          : 'Amati pelari Lintasan 3 (#4) menyimpang keluar garis putih.';
        nextMetric = driftZ < -0.35 ? 'DQ' : `${(cyc * 2.1).toFixed(2)}s`;
        stadium.updateTimer(Math.min(10.5, cyc * 2.1), driftZ < -0.35 ? 'INJAK GARIS!' : 'PANTAU GARIS', driftZ < -0.35 ? '#EF4444' : '#FACC15');
      } else if (curViol === 'foul_jump') {
        const cyc = t % 5.6;
        hide('spr-2');
        hide('spr-3');
        hide('spr-4');
        hide('spr-5');
        hide('est-3');
        hide('est-5');
        hide('gaw-6');
        hide('tlp-1');
        place('str-1', dims.ljBoardX + 0.8, 0, dims.ljZ - 2.3, 'starter_ready', 0, 1);

        if (cyc < 2.3) {
          const u = cyc / 2.3;
          place('ljp-1', dims.ljRunwayStart + u * (dims.ljBoardX + 0.36 - dims.ljRunwayStart), 0, dims.ljZ, 'sprint', 1, 0);
          nextCaption = 'Awalan cepat menuju papan tolakan...';
          nextMetric = 'RUN-UP';
          stadium.updateTimer(0, 'LOMPAT JAUH', '#38BDF8');
        } else if (cyc < 3.4) {
          const u = (cyc - 2.3) / 1.1;
          const x = dims.ljBoardX + 0.36 + u * 5.2;
          const y = Math.sin(u * Math.PI) * 1.45;
          place('ljp-1', x, y, dims.ljZ, u < 0.25 ? 'lj_takeoff' : u < 0.78 ? 'lj_hang' : 'lj_land', 1, 0);
          stadium.setFoulFlagColor(0xef4444);
          nextCaption = 'FOUL! Sepatu tumpu menginjak garis merah plastisin!';
          nextMetric = 'FOUL';
          stadium.updateTimer(0, 'TOLAKAN GAGAL', '#EF4444');
        } else {
          place('ljp-1', dims.ljBoardX + 5.56, 0, dims.ljZ, 'idle', 1, 0);
          stadium.setFoulFlagColor(0xef4444);
          nextCaption = 'Bendera merah diangkat — lompatan dinyatakan tidak sah!';
          nextMetric = 'FOUL';
          stadium.updateTimer(0, 'BENDERA MERAH', '#EF4444');
        }
      } else if (curViol === 'baton_drop') {
        const cyc = t % 6.2;
        hide('spr-2');
        hide('spr-4');
        hide('spr-5');
        hide('est-5');
        hide('gaw-6');
        hide('ljp-1');
        hide('tlp-1');
        place('str-1', 0, 0, dims.outerRadius + 1.5, 'starter_signal', 0, -1);

        const lane3Z = getLaneCenterZ(3, dims);
        if (cyc < 3.6) {
          const u = cyc / 3.6;
          const x1 = dims.startX + u * 29.8; // passes beyond relayZoneEnd (+5)!
          const x2 = dims.relayZoneStart + Math.max(0, u - 0.35) * 14.0;
          place('spr-3', x1, 0, lane3Z, 'sprint', 1, 0);
          place('est-3', x2, 0, lane3Z, 'relay_reach', 1, 0, 0.8);
          const rig1 = rigs.get('spr-3');
          if (rig1) {
            getHandWorldPos(rig1, 'right', _handWorld);
            batonBlue.visible = true;
            batonBlue.position.copy(_handWorld);
            batonBlue.rotation.set(0, 0, Math.PI / 2);
          }
          nextCaption = x1 > dims.relayZoneEnd
            ? 'PELANGGARAN! Tongkat terlambat keluar zona kuning!'
            : 'Pelari 1 terlambat menyerahkan tongkat estafet...';
          nextMetric = x1 > dims.relayZoneEnd ? 'DQ' : 'ZONE';
          stadium.updateTimer(cyc * 1.4, x1 > dims.relayZoneEnd ? 'LEWAT ZONA!' : 'ESTAFET', x1 > dims.relayZoneEnd ? '#EF4444' : '#FACC15');
        } else {
          place('spr-3', 7.2, 0, lane3Z, 'idle', 1, 0);
          place('est-3', 8.9, 0, lane3Z, 'idle', -1, 0);
          batonBlue.visible = true;
          batonBlue.position.set(8.0, 0.03, lane3Z + 0.15);
          batonBlue.rotation.set(Math.PI / 2, 0.4, 0.2);
          nextCaption = 'Tongkat terjatuh di luar zona pergantian — tim diskualifikasi!';
          nextMetric = 'FOUL';
          stadium.updateTimer(0, 'TONGKAT JATUH', '#EF4444');
        }
      }
      // ================= REGULAR DRILLS =================
      else if (curDrill === 'lari_f1') {
        // FULL FORMULA 1 (Kids' Athletics) CIRCUIT:
        // Start/Exchange -> Matras Guling Depan -> 3 Gawang Mini -> Tikungan -> Slalom 6 Cone -> Tikungan -> Oper Gelang!
        hide('spr-2');
        hide('spr-5');
        hide('est-5');
        hide('gaw-6');
        hide('ljp-1');
        hide('tlp-1');

        const cyc = t % 11.9;
        const lowerZ = dims.f1LowerZ;
        const upperZ = dims.f1UpperZ;
        const midZ = (lowerZ + upperZ) / 2;
        const leftX = dims.f1LeftX;
        const rightX = dims.f1RightX;
        const matStartX = dims.f1MatX - 1.25;
        const matEndX = dims.f1MatX + 1.25;

        // Starter / judge monitoring start & exchange zone
        place('str-1', (dims.f1ZoneStartX + dims.f1ZoneEndX) / 2, 0, dims.outerRadius + 1.5, cyc < 0.8 ? 'starter_signal' : 'starter_ready', 0, -1);

        let rx = dims.f1ZoneStartX + 2.2;
        let ry = 0;
        let rz = lowerZ;
        let fx = 1;
        let fz = 0;
        let rPose: AtletikPoseType = 'sprint';
        let rPhase = 0;
        let handedOff = false;

        if (cyc < 0.9) {
          // 1. Accelerate out of yellow zone toward blue roll mat
          const u = cyc / 0.9;
          rx = THREE.MathUtils.lerp(dims.f1ZoneStartX + 2.0, matStartX, u);
          rPose = 'sprint';
          nextCaption = '1. START — melesat dari zona kuning menuju matras guling depan!';
          nextMetric = 'START F1';
        } else if (cyc < 1.95) {
          // 2. Forward somersault over blue mat
          const u = (cyc - 0.9) / 1.05;
          rx = THREE.MathUtils.lerp(matStartX, matEndX, u);
          rPose = 'f1_roll';
          rPhase = u;
          nextCaption = '2. MATRAS GULING DEPAN — berguling rapi lalu langsung bangkit berlari!';
          nextMetric = 'GULING';
        } else if (cyc < 4.95) {
          // 3. Sprint & clear 3 low mini hurdles (height 48 cm)
          const u = (cyc - 1.95) / 3.0;
          rx = THREE.MathUtils.lerp(matEndX, rightX - 1.2, u);
          rPose = 'sprint';
          for (const hx of dims.f1HurdleXs) {
            const d = rx - hx;
            if (Math.abs(d) < 1.25) {
              const hu = (d + 1.25) / 2.5;
              ry = Math.sin(hu * Math.PI) * 0.56;
              rPose = 'mini_hurdle';
              break;
            }
          }
          nextCaption = '3. 3 GAWANG MINI — lompati cepat & jaga palang tidak jatuh!';
          nextMetric = 'GAWANG';
        } else if (cyc < 6.0) {
          // 4. Right corner bend around yellow bend flags
          const u = (cyc - 4.95) / 1.05;
          const ang = Math.PI / 2 - u * Math.PI;
          rx = rightX - 1.2 + Math.cos(ang) * 3.1;
          rz = midZ + Math.sin(ang) * ((lowerZ - upperZ) / 2);
          fx = -Math.sin(ang);
          fz = -Math.cos(ang);
          rPose = 'slalom_lean';
          rPhase = -0.7;
          nextCaption = '4. TIKUNGAN BENDERA — putari tiang tikungan menuju lintasan slalom!';
          nextMetric = 'TIKUNGAN';
        } else if (cyc < 9.95) {
          // 5. Return leg: TRUE 6-cone zig-zag slalom following the exact curve painted on the track!
          const u = (cyc - 6.0) / 3.95;
          f1SlalomCurve.getPointAt(u, _slalomPos);
          f1SlalomCurve.getTangentAt(u, _slalomTan);
          rx = _slalomPos.x;
          rz = _slalomPos.z;
          fx = _slalomTan.x;
          fz = _slalomTan.z;
          rPose = 'slalom_lean';
          rPhase = THREE.MathUtils.clamp(-_slalomTan.z * 1.45, -1, 1);
          nextCaption = '5. SLALOM 6 CONE — bermanuver zig-zag mengelilingi setiap tiang bendera!';
          nextMetric = 'SLALOM';
        } else if (cyc < 10.95) {
          // 6. Left corner bend back into yellow exchange zone
          const u = (cyc - 9.95) / 1.0;
          const ang = -Math.PI / 2 - u * Math.PI;
          rx = leftX + 1.2 + Math.cos(ang) * 3.1;
          rz = midZ + Math.sin(ang) * ((lowerZ - upperZ) / 2);
          fx = Math.sin(ang);
          fz = -Math.cos(ang);
          rPose = 'slalom_lean';
          rPhase = 0.7;
          nextCaption = '6. KEMBALI KE ZONA OPER — bersiap serahkan gelang estafet!';
          nextMetric = 'FINISH LAP';
        } else {
          // 7. Relay ring handoff to waiting teammate inside yellow zone!
          handedOff = true;
          const u = (cyc - 10.95) / 0.95;
          rx = dims.f1ZoneStartX + 1.6 + u * 1.8;
          rPose = 'sprint';
          nextCaption = 'OPER GELANG SAH! Rekan setim siap melaju putaran berikutnya!';
          nextMetric = 'SAH ✓';
          cheerEnergy = 0.85;
        }

        // Active runner & waiting/receiving teammate
        place('spr-4', rx, ry, rz, handedOff ? 'idle' : rPose, fx, fz, rPhase);
        if (!handedOff) {
          place('est-3', dims.f1ZoneStartX + 1.5, 0, lowerZ, cyc > 10.0 ? 'relay_reach' : 'idle', 1, 0, 0.5);
        } else {
          const u = (cyc - 10.95) / 0.95;
          place('est-3', dims.f1ZoneStartX + 2.4 + u * 3.8, 0, lowerZ, 'sprint', 1, 0, 0.5);
        }

        // Glue yellow soft relay ring right to current carrier hand!
        const carrier = rigs.get(handedOff ? 'est-3' : 'spr-4');
        if (carrier) {
          getHandWorldPos(carrier, handedOff ? 'left' : 'right', _handWorld);
          relayRing.visible = true;
          relayRing.position.copy(_handWorld);
          relayRing.rotation.set(Math.PI / 2, 0.3, 0);
        }
        stadium.updateTimer(cyc * 1.5, handedOff ? 'OPER SAH!' : nextMetric, handedOff ? '#22C55E' : '#FACC15');
      } else if (curDrill === 'start_jongkok') {
        const cyc = t % 6.4;
        hide('est-3');
        hide('est-5');
        hide('gaw-6');
        hide('ljp-1');
        hide('tlp-1');

        const pose: AtletikPoseType =
          cyc < 2.0 ? 'set_bersedia' : cyc < 3.8 ? 'set_siap' : 'sprint';
        const blockStartX = dims.startX - 0.56;
        const runX = cyc < 3.8 ? blockStartX : blockStartX + (cyc - 3.8) * 7.6;

        place('spr-2', runX - (cyc >= 3.8 ? (cyc - 3.8) * 0.4 : 0), 0, getLaneCenterZ(2, dims), pose, 1, 0, 0.2);
        place('spr-3', runX + (cyc >= 3.8 ? (cyc - 3.8) * 0.2 : 0), 0, getLaneCenterZ(3, dims), pose, 1, 0, 0.7);
        place('spr-4', runX + (cyc >= 3.8 ? (cyc - 3.8) * 0.35 : 0), 0, getLaneCenterZ(4, dims), pose, 1, 0, 1.3);
        place('spr-5', runX - (cyc >= 3.8 ? (cyc - 3.8) * 0.15 : 0), 0, getLaneCenterZ(5, dims), pose, 1, 0, 1.9);
        place('str-1', dims.startX + 1.8, 0, dims.outerRadius + 1.5, cyc < 3.8 ? 'starter_ready' : 'starter_signal', 0, -1);

        if (cyc < 2.0) {
          nextCaption = '1. BERSEDIA — kedua tangan menempel di belakang garis, lutut belakang menyentuh lintasan!';
          nextMetric = 'BERSEDIA';
          stadium.updateTimer(0, 'BERSEDIA', '#38BDF8');
        } else if (cyc < 3.8) {
          nextCaption = '2. SIAP — pinggul naik lebih tinggi dari bahu, kedua tangan tetap menempel di garis!';
          nextMetric = 'SIAP';
          stadium.updateTimer(0, 'SIAP!', '#FACC15');
        } else {
          const raceTime = (cyc - 3.8) * 1.1;
          nextCaption = '3. YA! Dorongan kaki eksplosif keluar dari balok start!';
          nextMetric = `${raceTime.toFixed(2)} s`;
          stadium.updateTimer(raceTime, 'AKSELERASI', '#22C55E');
          cheerEnergy = 0.7;
        }
      } else if (curDrill === 'sprint_100m') {
        const cyc = t % 7.8;
        hide('est-3');
        hide('est-5');
        hide('gaw-6');
        hide('ljp-1');
        hide('tlp-1');
        const dist = dims.finishX - dims.startX;

        if (cyc < 1.3) {
          const pose: AtletikPoseType = cyc < 0.65 ? 'set_bersedia' : 'set_siap';
          const blockStartX = dims.startX - 0.56;
          place('spr-2', blockStartX, 0, getLaneCenterZ(2, dims), pose, 1, 0);
          place('spr-3', blockStartX, 0, getLaneCenterZ(3, dims), pose, 1, 0);
          place('spr-4', blockStartX, 0, getLaneCenterZ(4, dims), pose, 1, 0);
          place('spr-5', blockStartX, 0, getLaneCenterZ(5, dims), pose, 1, 0);
          place('str-1', dims.startX + 1.8, 0, dims.outerRadius + 1.5, 'starter_ready', 0, -1);
          nextCaption = cyc < 0.65 ? 'Aba-aba: BERSEDIA...' : 'Aba-aba: SIAP...';
          nextMetric = '0.00 s';
          stadium.updateTimer(0, 'SPRINT 100 M', '#FACC15');
        } else if (cyc < 5.95) {
          const runT = cyc - 1.1;
          const raceClock = Math.min(10.02, runT * 2.08);
          const prog4 = Math.min(1.06, runT / 4.6); // leader lane 4
          const prog3 = Math.min(1.04, runT / 4.72);
          const prog5 = Math.min(1.03, runT / 4.82);
          const prog2 = Math.min(1.01, runT / 4.95);

          place('spr-2', dims.startX + prog2 * dist, 0, getLaneCenterZ(2, dims), prog2 > 0.96 && prog2 < 1.03 ? 'finish_lean' : 'sprint', 1, 0, 0.2);
          place('spr-3', dims.startX + prog3 * dist, 0, getLaneCenterZ(3, dims), prog3 > 0.96 && prog3 < 1.03 ? 'finish_lean' : 'sprint', 1, 0, 0.9);
          place('spr-4', dims.startX + prog4 * dist, 0, getLaneCenterZ(4, dims), prog4 > 0.96 && prog4 < 1.03 ? 'finish_lean' : 'sprint', 1, 0, 1.5);
          place('spr-5', dims.startX + prog5 * dist, 0, getLaneCenterZ(5, dims), prog5 > 0.96 && prog5 < 1.03 ? 'finish_lean' : 'sprint', 1, 0, 2.2);
          place('str-1', dims.startX + 1.8, 0, dims.outerRadius + 1.5, 'starter_signal', 0, -1);

          if (prog4 >= 1.0) {
            stadium.setFinishTapeBroken(true, Math.min(1, (prog4 - 1) * 14));
            nextCaption = 'FINISH! Citra (#7) menembus pita finis lebih dulu!';
            stadium.updateTimer(9.62, 'FINIS · #7', '#22C55E');
            nextMetric = '9.62 s';
            cheerEnergy = 1;
          } else {
            nextCaption = 'Sprint 100 m — frekuensi langkah cepat & ayunan lengan 90°!';
            stadium.updateTimer(raceClock, 'SPRINT 100 M', '#38BDF8');
            nextMetric = `${raceClock.toFixed(2)} s`;
            cheerEnergy = 0.55;
          }
        } else {
          stadium.setFinishTapeBroken(true, 1);
          place('spr-2', dims.finishX + 1.8, 0, getLaneCenterZ(2, dims), 'idle', 1, 0);
          place('spr-3', dims.finishX + 2.6, 0, getLaneCenterZ(3, dims), 'idle', 1, 0);
          place('spr-4', dims.finishX + 3.4, 0, getLaneCenterZ(4, dims), 'celebrate', 1, 0);
          place('spr-5', dims.finishX + 2.1, 0, getLaneCenterZ(5, dims), 'idle', 1, 0);
          place('str-1', dims.startX + 1.8, 0, dims.outerRadius + 1.5, 'starter_ready', 0, -1);
          nextCaption = 'Citra (#7) Juara Seri 100 m · 9.62 detik!';
          nextMetric = '9.62 s';
          stadium.updateTimer(9.62, 'FINIS · #7', '#22C55E');
          cheerEnergy = 1;
        }
      } else if (curDrill === 'estafet_4x100') {
        const cyc = t % 7.2;
        hide('spr-2');
        hide('spr-4');
        hide('gaw-6');
        hide('ljp-1');
        hide('tlp-1');
        place('str-1', 0, 0, dims.outerRadius + 1.5, 'starter_ready', 0, -1);

        const l3 = getLaneCenterZ(3, dims);
        const l5 = getLaneCenterZ(5, dims);

        const exchangeT = 3.0;
        const speedRun = 8.4;
        const x1Blue = dims.startX + Math.min(3.5, cyc) * speedRun;
        const x2BlueStart = dims.relayZoneStart - 1.2;
        const x2Blue = cyc < 1.9 ? x2BlueStart : x2BlueStart + (cyc - 1.9) * speedRun;

        const x1Orange = dims.startX + Math.min(3.7, cyc) * (speedRun - 0.35);
        const x2OrangeStart = dims.relayZoneStart - 1.2;
        const x2Orange = cyc < 2.0 ? x2OrangeStart : x2OrangeStart + (cyc - 2.0) * (speedRun - 0.25);

        const handedBlue = cyc >= exchangeT;
        const handedOrange = cyc >= exchangeT + 0.22;

        place('spr-3', Math.min(dims.relayZoneEnd + 3.0, x1Blue), 0, l3, cyc < 3.6 ? 'sprint' : 'idle', 1, 0, 0.1);
        place('est-3', Math.min(dims.finishX + 2.2, x2Blue), 0, l3, cyc < 1.9 ? 'idle' : !handedBlue ? 'relay_reach' : x2Blue >= dims.finishX ? 'celebrate' : 'sprint', 1, 0, 0.7);

        place('spr-5', Math.min(dims.relayZoneEnd + 3.0, x1Orange), 0, l5, cyc < 3.8 ? 'sprint' : 'idle', 1, 0, 1.3);
        place('est-5', Math.min(dims.finishX + 2.0, x2Orange), 0, l5, cyc < 2.0 ? 'idle' : !handedOrange ? 'relay_reach' : 'sprint', 1, 0, 1.9);

        // Lock batons directly to live carrier hand world coordinates!
        const blueCarrier = rigs.get(handedBlue ? 'est-3' : 'spr-3');
        if (blueCarrier) {
          getHandWorldPos(blueCarrier, handedBlue ? 'left' : 'right', _handWorld);
          batonBlue.visible = true;
          batonBlue.position.copy(_handWorld);
          batonBlue.rotation.set(0.15, 0, Math.PI / 2);
        }

        const orangeCarrier = rigs.get(handedOrange ? 'est-5' : 'spr-5');
        if (orangeCarrier) {
          getHandWorldPos(orangeCarrier, handedOrange ? 'left' : 'right', _handWorld);
          batonOrange.visible = true;
          batonOrange.position.copy(_handWorld);
          batonOrange.rotation.set(0.15, 0, Math.PI / 2);
        }

        if (x2Blue >= dims.finishX) {
          stadium.setFinishTapeBroken(true, 1);
          cheerEnergy = 0.95;
        }

        nextCaption = handedBlue
          ? 'Estafet mulus! Tongkat berpindah di dalam zona kuning lalu melesat finis!'
          : cyc < 1.9
            ? 'Penerima siap di awal zona kuning menunggu pelari 1...'
            : 'Penerima mulai berlari sambil menjulurkan tangan ke belakang!';
        nextMetric = handedBlue ? 'SAH ✓' : 'ZONA';
        stadium.updateTimer(Math.min(40.1, cyc * 5.6), handedBlue ? 'OPERAN SAH!' : 'ESTAFET 4×100', handedBlue ? '#22C55E' : '#FACC15');
      } else if (curDrill === 'lari_gawang') {
        const cyc = t % 7.2;
        hide('spr-2');
        hide('spr-3');
        hide('spr-4');
        hide('spr-5');
        hide('est-3');
        hide('est-5');
        hide('ljp-1');
        hide('tlp-1');
        place('str-1', dims.startX + 1.8, 0, dims.outerRadius + 1.5, 'starter_signal', 0, -1);

        const hurdleXs = [-13.5, -5.0, 3.5, 12.0, 19.5];
        const lane6Z = getLaneCenterZ(6, dims);
        const x = dims.startX + Math.min(dims.finishX + 3 - dims.startX, cyc * 7.8);

        let jumpY = 0;
        let hurdlePose: AtletikPoseType = 'sprint';
        for (const hx of hurdleXs) {
          const d = x - hx;
          if (Math.abs(d) < 1.75) {
            const u = (d + 1.75) / 3.5;
            jumpY = Math.sin(u * Math.PI) * 0.92;
            hurdlePose = 'hurdle_clear';
            break;
          }
        }
        if (x >= dims.finishX) {
          stadium.setFinishTapeBroken(true, Math.min(1, (x - dims.finishX) * 0.4));
          hurdlePose = x > dims.finishX + 1.5 ? 'celebrate' : 'finish_lean';
        }
        place('gaw-6', x, jumpY, lane6Z, hurdlePose, 1, 0);
        nextCaption = hurdlePose === 'hurdle_clear'
          ? 'Kaki depan lurus melewati puncak gawang, kaki belakang menyamping mendatar!'
          : 'Lari gawang — pertahankan irama langkah konstan antar rintangan!';
        nextMetric = `${Math.min(13.8, cyc * 2.05).toFixed(2)} s`;
        stadium.updateTimer(Math.min(13.8, cyc * 2.05), 'LARI GAWANG', '#38BDF8');
      } else if (curDrill === 'lompat_jauh') {
        const cyc = t % 6.8;
        hide('spr-2');
        hide('spr-3');
        hide('spr-4');
        hide('spr-5');
        hide('est-3');
        hide('est-5');
        hide('gaw-6');
        hide('tlp-1');
        place('str-1', dims.ljBoardX + 0.8, 0, dims.ljZ - 2.3, 'starter_ready', 0, 1);

        if (cyc < 2.6) {
          const u = cyc / 2.6;
          const x = dims.ljRunwayStart + u * (dims.ljBoardX - dims.ljRunwayStart);
          place('ljp-1', x, 0, dims.ljZ, 'sprint', 1, 0);
          nextCaption = '1. AWALAN — lari cepat terkendali menuju papan tolakan putih.';
          nextMetric = 'AWALAN';
          stadium.updateTimer(0, 'LOMPAT JAUH', '#38BDF8');
        } else if (cyc < 4.0) {
          const u = (cyc - 2.6) / 1.4;
          const landX = dims.ljPitStartX + 5.1;
          const x = dims.ljBoardX + u * (landX - dims.ljBoardX);
          const y = Math.sin(u * Math.PI) * 1.75;
          const p: AtletikPoseType = u < 0.2 ? 'lj_takeoff' : u < 0.78 ? 'lj_hang' : 'lj_land';
          place('ljp-1', x, y, dims.ljZ, p, 1, 0);
          nextCaption = u < 0.2
            ? '2. TOLAKAN — dorong kuat satu kaki tepat di papan putih!'
            : u < 0.78
              ? '3. MELAYANG — gaya menggantung (hang) menjaga keseimbangan di udara.'
              : '4. MENDARAT — julurkan kedua kaki ke depan di bak pasir!';
          nextMetric = `${(u * 6.45).toFixed(2)} m`;
          stadium.updateTimer(u * 6.45, 'LOMPAT JAUH', '#22C55E');
        } else {
          const landX = dims.ljPitStartX + 5.1;
          place('ljp-1', landX, 0, dims.ljZ, cyc < 4.6 ? 'lj_land' : 'celebrate', 1, 0);
          stadium.sandMarker.visible = true;
          stadium.sandMarker.position.set(landX, 0.14, dims.ljZ);
          nextCaption = 'SAH! Bendera putih · Jarak lompatan tercatat 6,45 meter!';
          nextMetric = '6.45 m';
          stadium.updateTimer(6.45, 'REKOR 6.45 M', '#22C55E');
          cheerEnergy = 0.85;
        }
      } else if (curDrill === 'tolak_peluru') {
        const cyc = t % 6.2;
        hide('spr-2');
        hide('spr-3');
        hide('spr-4');
        hide('spr-5');
        hide('est-3');
        hide('est-5');
        hide('gaw-6');
        hide('ljp-1');
        place('str-1', dims.spCircleX + 3.5, 0, dims.spCircleZ - 3.6, 'starter_ready', 0.4, 0.9);

        const releaseT = 2.4;
        const flightDur = 1.6;
        const landX = dims.spCircleX + 13.4;
        const landZ = dims.spCircleZ + 0.6;

        if (cyc < 1.1) {
          place('tlp-1', dims.spCircleX - 0.55, 0, dims.spCircleZ, 'sp_prep', 1, 0);
          shotReleaseOriginRef.current = null;
          nextCaption = '1. PEGANGAN — peluru besi menempel rapat di leher di bawah rahang.';
          nextMetric = 'SIAP';
          stadium.updateTimer(0, 'TOLAK PELURU', '#38BDF8');
        } else if (cyc < releaseT) {
          const u = (cyc - 1.1) / (releaseT - 1.1);
          const x = dims.spCircleX - 0.55 + u * 0.95;
          place('tlp-1', x, 0, dims.spCircleZ, 'sp_glide', 1, 0);
          nextCaption = '2. LUNCURAN — turunkan pusat gravitasi dan kumpulkan tenaga pinggul!';
          nextMetric = 'GLIDE';
          stadium.updateTimer(0, 'GLIDE POWER', '#FACC15');
        } else if (cyc < releaseT + flightDur) {
          place('tlp-1', dims.spCircleX + 0.4, 0, dims.spCircleZ, 'sp_release', 1, 0);
          if (!shotReleaseOriginRef.current) {
            const rig = rigs.get('tlp-1');
            if (rig) {
              const p = new THREE.Vector3();
              getHandWorldPos(rig, 'right', p);
              shotReleaseOriginRef.current = p;
            }
          }
          const origin = shotReleaseOriginRef.current ?? new THREE.Vector3(dims.spCircleX + 0.85, 2.0, dims.spCircleZ);
          const u = (cyc - releaseT) / flightDur;
          const sx = THREE.MathUtils.lerp(origin.x, landX, u);
          const sz = THREE.MathUtils.lerp(origin.z, landZ, u);
          const sy = THREE.MathUtils.lerp(origin.y, 0.095, u) + Math.sin(u * Math.PI) * 4.4;
          shotSphere.visible = true;
          shotSphere.position.set(sx, sy, sz);
          shotShadow.visible = true;
          shotShadow.position.set(sx, 0.03, sz);
          shotShadow.scale.setScalar(Math.max(0.4, 1.0 - sy * 0.1));
          nextCaption = '3. TOLAKAN ~40° — peluru didorong eksplosif ke sektor 34,92°!';
          nextMetric = `${(u * 13.4).toFixed(2)} m`;
          stadium.updateTimer(u * 13.4, 'MELAYANG', '#F97316');
        } else {
          place('tlp-1', dims.spCircleX + 0.4, 0, dims.spCircleZ, 'celebrate', 1, 0);
          shotSphere.visible = true;
          shotSphere.position.set(landX, 0.095, landZ);
          shotShadow.visible = true;
          shotShadow.position.set(landX, 0.03, landZ);
          stadium.shotMarker.visible = true;
          stadium.shotMarker.position.set(landX, 0.18, landZ);
          nextCaption = 'SAH! Peluru mendarat bersih di dalam sektor — 13,40 meter!';
          nextMetric = '13.40 m';
          stadium.updateTimer(13.4, 'SAH · 13.40 M', '#22C55E');
          cheerEnergy = 0.8;
        }

        // Attach shot put directly to live hand prior to release
        if (cyc < releaseT) {
          const rig = rigs.get('tlp-1');
          if (rig) {
            getHandWorldPos(rig, 'right', _handWorld);
            shotSphere.visible = true;
            shotSphere.position.copy(_handWorld);
            shotShadow.visible = true;
            shotShadow.position.set(_handWorld.x, 0.03, _handWorld.z);
          }
        }
      } else {
        // ================= FREE FLOW (ALL EVENTS ACTIVE) =================
        hide('est-3');
        hide('est-5');
        const dist = dims.finishX - dims.startX;
        const lapT = t % 6.2;
        const p = Math.min(1, lapT / 5.4);
        place('spr-2', dims.startX + p * dist, 0, getLaneCenterZ(2, dims), 'sprint', 1, 0, 0.1);
        place('spr-3', dims.startX + Math.min(1, p * 1.03) * dist, 0, getLaneCenterZ(3, dims), 'sprint', 1, 0, 0.7);
        place('spr-4', dims.startX + Math.min(1, p * 1.06) * dist, 0, getLaneCenterZ(4, dims), 'sprint', 1, 0, 1.3);
        place('spr-5', dims.startX + Math.min(1, p * 0.98) * dist, 0, getLaneCenterZ(5, dims), 'sprint', 1, 0, 1.9);

        // Hurdler on lane 6
        const hX = dims.startX + p * dist;
        const hurdleXs = [-13.5, -5.0, 3.5, 12.0, 19.5];
        let hy = 0;
        let hPose: AtletikPoseType = 'sprint';
        for (const hx of hurdleXs) {
          const d = hX - hx;
          if (Math.abs(d) < 1.7) {
            hy = Math.sin(((d + 1.7) / 3.4) * Math.PI) * 0.9;
            hPose = 'hurdle_clear';
            break;
          }
        }
        place('gaw-6', hX, hy, getLaneCenterZ(6, dims), hPose, 1, 0, 2.2);

        // Long jumper looping infield
        const ljCyc = t % 5.8;
        if (ljCyc < 2.2) {
          const u = ljCyc / 2.2;
          place('ljp-1', dims.ljRunwayStart + u * (dims.ljBoardX - dims.ljRunwayStart), 0, dims.ljZ, 'sprint', 1, 0);
        } else if (ljCyc < 3.6) {
          const u = (ljCyc - 2.2) / 1.4;
          place('ljp-1', dims.ljBoardX + u * 5.8, Math.sin(u * Math.PI) * 1.65, dims.ljZ, u < 0.7 ? 'lj_hang' : 'lj_land', 1, 0);
        } else {
          place('ljp-1', dims.ljBoardX + 5.8, 0, dims.ljZ, 'celebrate', 1, 0);
          stadium.sandMarker.visible = true;
        }

        // Shot putter looping infield
        const spCyc = t % 5.4;
        if (spCyc < 2.0) {
          place('tlp-1', dims.spCircleX - 0.3, 0, dims.spCircleZ, 'sp_glide', 1, 0);
          const rig = rigs.get('tlp-1');
          if (rig) {
            getHandWorldPos(rig, 'right', _handWorld);
            shotSphere.visible = true;
            shotSphere.position.copy(_handWorld);
          }
        } else if (spCyc < 3.5) {
          const u = (spCyc - 2.0) / 1.5;
          place('tlp-1', dims.spCircleX + 0.35, 0, dims.spCircleZ, 'sp_release', 1, 0);
          shotSphere.visible = true;
          shotSphere.position.set(
            dims.spCircleX + 0.8 + u * 12.2,
            2.0 * (1 - u) + Math.sin(u * Math.PI) * 4.0 + 0.095 * u,
            dims.spCircleZ,
          );
        } else {
          place('tlp-1', dims.spCircleX + 0.35, 0, dims.spCircleZ, 'idle', 1, 0);
          stadium.shotMarker.visible = true;
        }

        place('str-1', dims.startX + 1.8, 0, dims.outerRadius + 1.5, 'starter_signal', 0, -1);
        nextCaption = 'Simulasi Stadion Atletik — Sprint, Gawang, Lompat Jauh & Tolak Peluru aktif!';
        nextMetric = 'LIVE';
        stadium.updateTimer(lapT * 1.8, 'SIMULASI STADION', '#38BDF8');
      }

      stadium.updateAmbient(elapsedTotal, cheerEnergy);

      // Update React HUD caption lightly (every ~120ms)
      hudUpdateAccumRef.current += rawDt;
      if (hudUpdateAccumRef.current > 0.12) {
        hudUpdateAccumRef.current = 0;
        if (nextCaption) setHudCaption(nextCaption);
        setHudMetric(nextMetric);
      }

      stadium.updateOcclusion(camera.position);
      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.removeEventListener('start', cancelTween);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', endDrag);
      renderer.domElement.removeEventListener('pointercancel', onPointerCancel);
      controls.dispose();
      stadium.dispose();
      shadowTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [dims]);

  return (
    <div
      ref={wrapperRef}
      className="relative flex flex-1 min-h-0 h-full w-full flex-col overflow-hidden bg-slate-950 select-none"
    >
      {/* Full-bleed 3D WebGL viewport */}
      <div ref={containerRef} className="relative flex-1 min-h-0 h-full w-full" />

      {/* Top-Left HUD Status (NO backdrop-blur over WebGL!) */}
      <div className="pointer-events-none absolute top-3 left-3 z-20 flex flex-col gap-1.5 max-w-[min(420px,calc(100vw-24px))]">
        <div className="flex items-center gap-2 rounded-xl border border-sky-400/35 bg-slate-950/90 px-3 py-1.5 shadow-lg">
          <Trophy className="h-4 w-4 text-amber-400 shrink-0" />
          <span className="text-xs font-extrabold tracking-wide text-slate-100 whitespace-nowrap">
            Stadion Atletik 3D
          </span>
          <span className="text-slate-600">·</span>
          <span className="text-xs font-bold text-sky-400 whitespace-nowrap">{hudMetric}</span>
        </div>
      </div>

      {/* Top-Right Compact Action Strip */}
      <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setPanelTab((cur) => (cur === 'info' ? null : 'info'))}
          className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition whitespace-nowrap shrink-0 cursor-pointer ${
            panelTab === 'info'
              ? 'border-sky-400 bg-sky-500 text-slate-950'
              : 'border-slate-700 bg-slate-950/90 text-slate-200 hover:bg-slate-800'
          }`}
          title="Ukuran Lapangan & Peraturan Resmi"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Ukuran &amp; Aturan</span>
        </button>
        <button
          type="button"
          onClick={() => setPanelTab((cur) => (cur === 'role' ? null : 'role'))}
          className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition whitespace-nowrap shrink-0 cursor-pointer ${
            panelTab === 'role'
              ? 'border-sky-400 bg-sky-500 text-slate-950'
              : 'border-slate-700 bg-slate-950/90 text-slate-200 hover:bg-slate-800'
          }`}
          title="Nomor & Peran Atletik"
        >
          <Users className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Peran</span>
        </button>
        <button
          type="button"
          onClick={() => setPanelTab((cur) => (cur === 'pelanggaran' ? null : 'pelanggaran'))}
          className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition whitespace-nowrap shrink-0 cursor-pointer ${
            panelTab === 'pelanggaran' || activeViolation
              ? 'border-rose-400 bg-rose-500 text-white'
              : 'border-slate-700 bg-slate-950/90 text-slate-200 hover:bg-slate-800'
          }`}
          title="Contoh Pelanggaran Atletik"
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Aturan</span>
        </button>
        <button
          type="button"
          onClick={toggleFullscreen}
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700 bg-slate-950/90 text-slate-200 hover:bg-slate-800 transition cursor-pointer shrink-0"
          title={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
        >
          {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </button>
      </div>

      {/* Selected Athlete Mini Card (Top-Left below HUD) */}
      {selectedPlayer && (
        <div className="absolute left-3 top-14 z-20 flex items-center gap-2 rounded-xl border border-sky-400/45 bg-slate-950/92 px-3 py-2 text-xs shadow-lg">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-lg font-extrabold text-white shrink-0"
            style={{ backgroundColor: ATHLETICS_ROLE_MAP[selectedPlayer.role].color }}
          >
            {selectedPlayer.role === 'STR' ? 'J' : selectedPlayer.number}
          </div>
          <div className="min-w-0">
            <div className="font-bold text-slate-100 truncate">{selectedPlayer.name}</div>
            <div className="text-[11px] text-slate-400">
              {ATHLETICS_ROLE_MAP[selectedPlayer.role].shortName}
              {selectedPlayer.lane ? ` · Lintasan ${selectedPlayer.lane}` : ''}
            </div>
          </div>
          <button
            type="button"
            onClick={() => openEditModal(selectedPlayer)}
            className="ml-1 rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700 cursor-pointer"
            title="Edit Atlet"
          >
            <UserPen className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            className="rounded-lg p-1 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Draggable Side Panel (Info / Roles / Violations) */}
      {panelTab && (
        <DraggablePanel
          initialCorner="top-right"
          title={
            panelTab === 'info'
              ? 'Ukuran & Peraturan Atletik'
              : panelTab === 'role'
                ? 'Nomor & Peran Atletik'
                : 'Simulasi Pelanggaran Atletik'
          }
          subtitle="Seret judul panel untuk memindah"
          headerRight={
            <button
              type="button"
              onClick={() => setPanelTab(null)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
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
                  className={`rounded-md py-1.5 font-bold transition cursor-pointer ${
                    infoSubTab === 'ukuran' ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Ukuran Lapangan
                </button>
                <button
                  type="button"
                  onClick={() => setInfoSubTab('peraturan')}
                  className={`rounded-md py-1.5 font-bold transition cursor-pointer ${
                    infoSubTab === 'peraturan' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Peraturan Resmi
                </button>
              </div>

              {infoSubTab === 'ukuran' ? (
                <div className="space-y-2">
                  {ATHLETICS_SPECS.map((s) => (
                    <div
                      key={s.label}
                      className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-1.5"
                    >
                      <span className="text-slate-400">{s.label}</span>
                      <span className="font-bold text-slate-100 text-right">{s.value}</span>
                    </div>
                  ))}
                  <p className="pt-1 text-[11px] leading-relaxed text-slate-400">
                    Tips TV Layar Sentuh: 1 jari putar kamera, cubit 2 jari zoom in/out, dan geser 2 jari untuk memindah pandangan.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {ATHLETICS_RULES.map((item) => (
                    <div
                      key={item.title}
                      className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-100">{item.title}</span>
                        <span className="text-[10px] font-bold text-sky-400 shrink-0">{item.category}</span>
                      </div>
                      <p className="text-[11px] leading-snug text-slate-300">{item.rule}</p>
                      <p className="text-[10px] font-semibold text-amber-300">{item.penalty}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {panelTab === 'role' && (
            <div className="space-y-2.5 text-xs">
              {ATHLETICS_ROLES.map((r) => (
                <div key={r.code} className="rounded-lg border border-slate-800 bg-slate-900/75 p-2.5">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: r.color }}
                    />
                    <span className="font-bold text-slate-100">{r.name}</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-slate-300">{r.description}</p>
                  <ul className="mt-1.5 space-y-0.5 text-[10px] text-slate-400 list-disc pl-4">
                    {r.keyTasks.map((k) => (
                      <li key={k}>{k}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {panelTab === 'pelanggaran' && (
            <div className="space-y-2 text-xs">
              {ATHLETICS_VIOLATIONS.map((v) => {
                const active = activeViolation === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => handleSelectViolation(v.id)}
                    className={`w-full rounded-lg border p-2.5 text-left transition cursor-pointer ${
                      active
                        ? 'border-rose-400 bg-rose-950/60 text-white'
                        : 'border-slate-800 bg-slate-900/75 text-slate-200 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold">{v.label}</span>
                      {active && <span className="text-[10px] font-bold text-rose-300">AKTIF</span>}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-300 leading-snug">{v.rule}</p>
                    <p className="mt-1 text-[10px] font-semibold text-amber-300">{v.consequence}</p>
                  </button>
                );
              })}
              {activeViolation && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveViolation(null);
                    drillTimeRef.current = 0;
                  }}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 py-1.5 text-xs font-bold text-slate-100 hover:bg-slate-700 cursor-pointer"
                >
                  Kembali ke Simulasi Normal
                </button>
              )}
            </div>
          )}
        </DraggablePanel>
      )}

      {/* Collapsible Bottom Control Dock (single-row friendly, zero backdrop-blur!) */}
      <div className="pointer-events-none absolute bottom-3 inset-x-3 z-20 flex flex-col items-center gap-1.5">
        <TechniqueSubtitleBar
          sport="atletik"
          badge={hudMetric}
          caption={hudCaption}
          accent="sky"
          isAlert={Boolean(activeViolation)}
          onDemoViolation={(vid) => {
            setActiveViolation(vid as AtletikViolationId);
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
            if (activeViolation) {
              const v = ATHLETICS_VIOLATIONS.find((item) => item.id === activeViolation);
              return v
                ? {
                    title: v.label,
                    description: v.rule,
                    extra: v.consequence,
                    extraLabel: 'Akibat / Keputusan Wasit',
                  }
                : null;
            }
            const d = ATHLETICS_DRILLS.find((item) => item.id === drillId);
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
          className="pointer-events-auto flex items-center gap-1 rounded-full border border-slate-700 bg-slate-950/90 px-3 py-0.5 text-[10px] font-bold text-slate-300 hover:text-white cursor-pointer"
        >
          {showDock ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
          {showDock ? 'Sembunyikan Kontrol' : 'Tampilkan Kontrol'}
        </button>

        {showDock && (
          <div className="pointer-events-auto flex max-w-full flex-col gap-1.5 rounded-2xl border border-slate-700/90 bg-slate-950/92 p-2 shadow-2xl">
            {/* Drill Selector Row */}
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {ATHLETICS_DRILLS.map((d) => {
                const active = !activeViolation && drillId === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => handleSelectDrill(d.id)}
                    className={`rounded-xl px-2.5 py-1.5 text-[11px] font-bold whitespace-nowrap shrink-0 transition cursor-pointer ${
                      active
                        ? 'bg-sky-500 text-slate-950 shadow'
                        : 'bg-slate-800/90 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>

            {/* Playback + Camera Presets + Overlays Row */}
            <div className="flex items-center gap-1.5 overflow-x-auto">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="flex items-center gap-1 rounded-xl bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-500 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {isPlaying ? 'Jeda' : 'Putar'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  drillTimeRef.current = 0;
                  shotReleaseOriginRef.current = null;
                }}
                className="flex items-center justify-center rounded-xl bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700 shrink-0 cursor-pointer"
                title="Stop & Awal"
              >
                <Square className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="flex items-center justify-center rounded-xl bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700 shrink-0 cursor-pointer"
                title="Reset Stadion"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>

              <div className="mx-0.5 h-5 w-px bg-slate-800 shrink-0" />

              {/* Speed Cycle */}
              <button
                type="button"
                onClick={() => setSpeed((s) => (s === 1 ? 0.5 : s === 0.5 ? 1.5 : 1))}
                className="flex items-center gap-1 rounded-xl bg-slate-800 px-2 py-1.5 text-[11px] font-bold text-amber-300 hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                title="Kecepatan Simulasi"
              >
                <Timer className="h-3.5 w-3.5" />
                {speed}×
              </button>

              <div className="mx-0.5 h-5 w-px bg-slate-800 shrink-0" />

              {/* Camera Presets */}
              {([
                ['3d', '3D'],
                ['start', 'Start'],
                ['samping', 'Samping'],
                ['lapangan', 'Lompat/Peluru'],
                ['atas', 'Atas'],
              ] as Array<[CameraPreset, string]>).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => applyPreset(id)}
                  className={`rounded-xl px-2 py-1.5 text-[11px] font-bold whitespace-nowrap shrink-0 transition cursor-pointer ${
                    cameraPreset === id
                      ? 'bg-slate-200 text-slate-950'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {label}
                </button>
              ))}

              <div className="mx-0.5 h-5 w-px bg-slate-800 shrink-0" />

              <button
                type="button"
                onClick={() => setShowDimensions((v) => !v)}
                className={`flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                  showDimensions ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
                title="Tampilkan Ukuran Lintasan"
              >
                <Ruler className="h-3.5 w-3.5" />
                Dimensi
              </button>
              <button
                type="button"
                onClick={() => setShowLabels((v) => !v)}
                className={`flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                  showLabels ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
                title="Tampilkan Label Atlet"
              >
                <Tag className="h-3.5 w-3.5" />
                Label
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Athlete Edit Modal */}
      {editingId && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4">
          <div className="w-full max-w-xs rounded-2xl border border-slate-700 bg-slate-900 p-4 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
                <SlidersHorizontal className="h-4 w-4 text-sky-400" />
                Edit Data Atlet
              </div>
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <label className="block">
                <span className="text-slate-400 font-semibold">Nama Atlet</span>
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100 focus:border-sky-400 focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-slate-400 font-semibold">Nomor Dada</span>
                <input
                  type="number"
                  min={0}
                  max={99}
                  value={editNum}
                  onChange={(e) => setEditNum(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100 focus:border-sky-400 focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-slate-400 font-semibold">Peran / Nomor</span>
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value as AtletikRoleCode)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100 focus:border-sky-400 focus:outline-none"
                >
                  {ATHLETICS_ROLES.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingId(null)}
                  className="rounded-lg border border-slate-700 px-3 py-1.5 font-semibold text-slate-300 hover:bg-slate-800 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={saveEdit}
                  className="rounded-lg bg-sky-500 px-3 py-1.5 font-bold text-slate-950 hover:bg-sky-400 cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
