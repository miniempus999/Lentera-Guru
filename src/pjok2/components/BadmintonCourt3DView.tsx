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
  Layers,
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
import { BadmintonGripCards } from './BadmintonGripCards';
import { TechniqueSubtitleBar } from './TechniqueSubtitleBar';
import {
  BADMINTON_COURT_DIMS,
  BADMINTON_DRILLS,
  BADMINTON_ROLES,
  BADMINTON_RULES,
  BADMINTON_SPECS,
  BADMINTON_VIOLATIONS,
  buildBadmintonPlayers,
  type BadmintonDrillId,
  type BadmintonViolationId,
} from '../lib/badmintonData';
import {
  FOOTWORK_6_CORNERS,
  FOOTWORK_CENTER,
  buildBadmintonDimensionOverlay,
  buildBadmintonHall,
  buildBadmintonPlayer,
  buildBadmintonZoneOverlay,
  buildShuttlecock,
  createBadmintonShadowTexture,
  type BadmintonHallRefs,
  type BadmintonPlayerRig,
  type BadmintonZoneMode,
  type BadmintonZoneOverlayRefs,
} from '../lib/badminton3dBuilder';
import { applyBadmintonPose, dampAngleY, type BadmintonPoseType } from '../lib/badmintonAnimation';

type ZoneToggle = 'auto' | 'singles' | 'doubles' | 'serve' | 'off';

type CameraPreset = '3d' | 'samping' | 'servis' | 'net' | 'atas';

function getCameraPreset(preset: CameraPreset): {
  pos: [number, number, number];
  target: [number, number, number];
} {
  if (preset === 'samping') return { pos: [0, 4.2, 12.8], target: [0, 1.1, 0] };
  if (preset === 'servis') return { pos: [-7.2, 2.5, 6.2], target: [-0.4, 1.0, 0] };
  if (preset === 'net') return { pos: [-2.8, 2.2, 5.2], target: [0.3, 1.25, 0] };
  if (preset === 'atas') return { pos: [0, 17.5, 0.2], target: [0, 0, 0] };
  return { pos: [-8.6, 7.6, 12.2], target: [0, 0.9, 0] };
}

function dampVal(cur: number, target: number, lambda: number, dt: number): number {
  return cur + (target - cur) * (1 - Math.exp(-lambda * dt));
}

function getShuttleFlightPos(
  start: THREE.Vector3,
  end: THREE.Vector3,
  u: number,
  arcH: number,
  dragBias: number,
  out: THREE.Vector3,
): THREE.Vector3 {
  // Subtle badminton aerodynamic drag: rapid horizontal deceleration near landing!
  const t = Math.max(0, Math.min(1, u));
  const easeH = 1 - Math.pow(1 - t, 1 + dragBias);
  out.x = THREE.MathUtils.lerp(start.x, end.x, easeH);
  out.z = THREE.MathUtils.lerp(start.z, end.z, easeH);
  out.y = THREE.MathUtils.lerp(start.y, end.y, t) + Math.sin(t * Math.PI) * arcH;
  return out;
}

/** Guarantees a shuttle arc cleanly clears the top tape of the net at x = 0. */
function ensureShuttleNetClearance(
  start: THREE.Vector3,
  end: THREE.Vector3,
  desiredArcH: number,
  dragBias: number,
  netTopY: number,
  clearance = 0.14,
): number {
  if (start.x * end.x >= 0) return desiredArcH;
  const easeHAtNet = -start.x / (end.x - start.x);
  if (easeHAtNet <= 0.02 || easeHAtNet >= 0.98) return desiredArcH;
  const tNet = 1 - Math.pow(1 - easeHAtNet, 1 / (1 + dragBias));
  const sinVal = Math.sin(tNet * Math.PI);
  if (sinVal <= 0.05) return desiredArcH;
  const linY = THREE.MathUtils.lerp(start.y, end.y, tNet);
  const reqArc = (netTopY + clearance - linY) / sinVal;
  return Math.max(desiredArcH, reqArc);
}

export function BadmintonCourt3DView() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const dims = BADMINTON_COURT_DIMS;

  const [drillId, setDrillId] = useState<BadmintonDrillId>('jump_smash');
  const drillIdRef = useRef(drillId);
  drillIdRef.current = drillId;

  const [violationId, setViolationId] = useState<BadmintonViolationId | null>(null);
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
  const [zoneToggle, setZoneToggle] = useState<ZoneToggle>('auto');
  const zoneToggleRef = useRef<ZoneToggle>(zoneToggle);
  zoneToggleRef.current = zoneToggle;
  const [showDock, setShowDock] = useState(true);
  const [panelTab, setPanelTab] = useState<'info' | 'role' | 'pelanggaran' | null>(null);
  const [infoSubTab, setInfoSubTab] = useState<'ukuran' | 'pegangan' | 'peraturan'>('ukuran');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('3d');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [hudCaption, setHudCaption] = useState('Simulasi Bulu Tangkis 3D siap diputar!');
  const [hudMetric, setHudMetric] = useState('SMASH');

  const dimGroupRef = useRef<THREE.Group | null>(null);
  const zoneOverlayRef = useRef<BadmintonZoneOverlayRefs | null>(null);
  const rigsRef = useRef<Map<string, BadmintonPlayerRig>>(new Map());
  const hallRef = useRef<BadmintonHallRefs | null>(null);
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
    (id: BadmintonDrillId) => {
      setViolationId(null);
      setDrillId(id);
      drillTimeRef.current = 0;
      setIsPlaying(true);
      if (id === 'servis_pendek' || id === 'servis_panjang' || id === 'flick_serve') applyPreset('servis');
      else if (id === 'dropshot_net') applyPreset('net');
      else if (id === 'footwork_6') applyPreset('atas');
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
    rigsRef.current.forEach((rig) => {
      rig.badgeSprite.visible = showLabels;
    });
  }, [showLabels]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);
    scene.fog = new THREE.FogExp2(0x0f172a, 0.022);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 120);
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

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x3b2a1d, 0.92);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfffbeb, 1.55);
    key.position.set(6, 15, 9);
    key.castShadow = !isSoftwareGl;
    if (key.castShadow) {
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.left = -12;
      key.shadow.camera.right = 12;
      key.shadow.camera.top = 10;
      key.shadow.camera.bottom = -10;
      key.shadow.bias = -0.0005;
    }
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x38bdf8, 0.45);
    rim.position.set(-10, 8, -11);
    scene.add(rim);

    const hall = buildBadmintonHall(dims, renderer.capabilities.getMaxAnisotropy());
    scene.add(hall.group);
    hallRef.current = hall;

    const dimOverlay = buildBadmintonDimensionOverlay(dims);
    dimOverlay.visible = true;
    scene.add(dimOverlay);
    dimGroupRef.current = dimOverlay;

    const zoneOverlay = buildBadmintonZoneOverlay(dims);
    scene.add(zoneOverlay.group);
    zoneOverlayRef.current = zoneOverlay;

    const shadowTex = createBadmintonShadowTexture();
    const rigs = new Map<string, BadmintonPlayerRig>();
    for (const p of buildBadmintonPlayers(dims)) {
      const rig = buildBadmintonPlayer(p, shadowTex);
      rig.group.position.set(p.homeX, 0, p.homeZ);
      rig.group.rotation.y = Math.atan2(p.facingX, p.facingZ);
      scene.add(rig.group);
      rigs.set(p.id, rig);
    }
    rigsRef.current = rigs;

    const shuttle = buildShuttlecock();
    scene.add(shuttle);

    // Broadcast-style glowing shuttle trail ribbon (shows shot arc & speed vividly on TV!)
    const TRAIL_COUNT = 26;
    const trailPositions = new Float32Array(TRAIL_COUNT * 3);
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
    const trailMat = new THREE.LineBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.78 });
    const trailLine = new THREE.Line(trailGeo, trailMat);
    trailLine.frustumCulled = false;
    scene.add(trailLine);

    // Soft target landing ring & contact impact flash
    const landingRingMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.48, depthWrite: false });
    const landingRing = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.28, 24), landingRingMat);
    landingRing.rotation.x = -Math.PI / 2;
    landingRing.position.y = 0.015;
    scene.add(landingRing);

    const impactRingMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide, transparent: true, opacity: 0, depthWrite: false });
    const impactRing = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.22, 24), impactRingMat);
    scene.add(impactRing);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initCam.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 3.2;
    controls.maxDistance = 28;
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

    const pA = new THREE.Vector3();
    const pB = new THREE.Vector3();
    const prevPos = new THREE.Vector3();
    const curPos = new THREE.Vector3();
    const velVec = new THREE.Vector3();
    const upVec = new THREE.Vector3(0, 1, 0);
    const tmpRacket = new THREE.Vector3();
    const tmpHand = new THREE.Vector3();
    const shotStart = new THREE.Vector3();
    const shotEnd = new THREE.Vector3();
    let activeShotKey = '';

    const getRacketPos = (id: string, out: THREE.Vector3): boolean => {
      const rig = rigs.get(id);
      if (!rig) return false;
      rig.group.updateMatrixWorld(true);
      rig.racketHeadAnchor.getWorldPosition(out);
      return true;
    };

    const getLeftHandPos = (id: string, out: THREE.Vector3): boolean => {
      const rig = rigs.get(id);
      if (!rig) return false;
      rig.group.updateMatrixWorld(true);
      out.set(0, -0.255, 0.03);
      rig.leftForearmPivot.localToWorld(out);
      return true;
    };

    const latchShot = (key: string, fromId: string, fallbackStart: THREE.Vector3) => {
      if (activeShotKey !== key) {
        activeShotKey = key;
        if (!getRacketPos(fromId, shotStart)) {
          shotStart.copy(fallbackStart);
        }
      }
    };

    let rafId = 0;
    let alive = true;
    let lastNow = performance.now();
    let elapsedTotal = 0;
    let netHitTime = -10;
    let impactTime = -10;
    let cheerEnergy = 0;
    let trailInit = false;
    let lastArcColor = 0xfacc15;
    const prevDrillRef = { id: drillIdRef.current, viol: violationRef.current };
    const impactPos = new THREE.Vector3();
    const landTarget = new THREE.Vector3(0, 0.015, 0);

    const pushTrailPoint = (x: number, y: number, z: number, reset = false) => {
      const attr = trailGeo.getAttribute('position') as THREE.BufferAttribute;
      if (reset || !trailInit) {
        for (let i = 0; i < TRAIL_COUNT; i++) attr.setXYZ(i, x, y, z);
        trailInit = true;
      } else {
        for (let i = TRAIL_COUNT - 1; i > 0; i--) {
          attr.setXYZ(i, attr.getX(i - 1), attr.getY(i - 1), attr.getZ(i - 1));
        }
        attr.setXYZ(0, x, y, z);
      }
      attr.needsUpdate = true;
    };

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
      const justSwitched = prevDrillRef.id !== curDrill || prevDrillRef.viol !== curViol;
      prevDrillRef.id = curDrill;
      prevDrillRef.viol = curViol;

      const place = (
        id: string,
        x: number,
        y: number,
        z: number,
        pose: BadmintonPoseType,
        fx: number,
        fz: number,
        phase = 0,
        trackShuttle = false,
      ) => {
        const rig = rigs.get(id);
        if (!rig) return;
        rig.group.visible = true;
        if (justSwitched) {
          rig.group.position.set(x, y, z);
        } else {
          // Smooth footwork glide across court (vertical jump responds crisply)
          rig.group.position.x = dampVal(rig.group.position.x, x, 11, rawDt);
          rig.group.position.y = dampVal(rig.group.position.y, y, 22, rawDt);
          rig.group.position.z = dampVal(rig.group.position.z, z, 11, rawDt);
        }
        const targetYaw = Math.atan2(fx, fz);
        rig.group.rotation.y = dampAngleY(rig.group.rotation.y, targetYaw, 13, rawDt);

        // Keep shadow & selection ring glued firmly to the court floor during jumps!
        const isElevatedOfficial = id === 'bt-ump';
        rig.shadowMesh.visible = !isElevatedOfficial;
        rig.highlightRing.visible = !isElevatedOfficial;
        if (!isElevatedOfficial) {
          const jumpHeight = Math.max(0, rig.group.position.y);
          rig.shadowMesh.position.y = 0.012 - rig.group.position.y;
          rig.shadowMesh.scale.setScalar(Math.max(0.45, 1 - jumpHeight * 0.36));
          rig.highlightRing.position.y = 0.018 - rig.group.position.y;
        }

        let lookYaw = 0;
        let lookPitch = 0;
        if (trackShuttle) {
          const dx = curPos.x - rig.group.position.x;
          const dz = curPos.z - rig.group.position.z;
          const distXZ = Math.max(0.3, Math.hypot(dx, dz));
          const shuttleAngle = Math.atan2(dx, dz);
          let diff = ((shuttleAngle - rig.group.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI;
          if (diff < -Math.PI) diff += Math.PI * 2;
          lookYaw = diff * 0.65;
          lookPitch = -Math.atan2(curPos.y - (rig.group.position.y + 1.55), distXZ) * 0.55;
        }
        applyBadmintonPose(rig, pose, isPlayingRef.current ? t : elapsedTotal * 0.25, rawDt, phase, lookYaw, lookPitch);
      };
      const hide = (id: string) => {
        const r = rigs.get(id);
        if (r) r.group.visible = false;
      };

      // Umpire sits calmly beside the net
      place('bt-ump', 0, 1.38, dims.halfDW + 1.15, 'umpire_sit', 0, -1, 0, false);

      let caption = '';
      let metric = 'PLAY';
      let activeCornerIdx = -1;
      prevPos.copy(curPos);
      shuttle.visible = true;

      if (justSwitched) activeShotKey = '';

      if (curViol === 'net_fault') {
        hide('bt-b2');
        hide('bt-o2');
        const cyc = t % 4.0;
        const reach = Math.min(1, cyc / 1.4);
        const lungeIn = Math.sin(reach * Math.PI * 0.5);
        place('bt-b1', -2.1 + lungeIn * 1.55, 0, 0, cyc < 1.9 ? 'lunge_net' : 'footwork_shuffle', 1, 0, reach, true);
        place('bt-o1', 3.4, 0, 0.2, 'idle_ready', -1, 0, 0.5, true);
        if (cyc > 0.7 && cyc < 1.5) netHitTime = elapsedTotal;
        if (cyc < 1.15 && getRacketPos('bt-b1', tmpRacket)) {
          curPos.set(Math.max(0.05, tmpRacket.x + 0.06), Math.min(dims.netHeightCenter, tmpRacket.y), tmpRacket.z);
        } else {
          curPos.set(0.06, Math.max(0.06, 1.25 - Math.max(0, cyc - 1.15) * 0.65), 0);
        }
        pB.set(0.06, 0.05, 0);
        caption = 'PELANGGARAN! Raket menyentuh net saat mengejar kok depan!';
        metric = 'NET FAULT';
        hall.updateScoreboard(11, 10, 'NET FAULT', '#EF4444');
      } else if (curViol === 'out_line') {
        hide('bt-b2');
        hide('bt-o2');
        const cyc = t % 3.8;
        const prepT = 0.72;
        if (cyc < prepT) {
          const pu = cyc / prepT;
          place('bt-b1', -4.2, 0, 0, 'lob_swing', 1, 0, pu * 0.5, true);
          place('bt-o1', 4.8, 0, 0.15, 'idle_ready', -1, 0, 0.3, true);
          if (getRacketPos('bt-b1', tmpRacket)) {
            curPos.set(tmpRacket.x + 0.08, tmpRacket.y + (1 - pu) * 0.65, tmpRacket.z);
          }
          pB.set(dims.halfL + 1.25, 0.06, 0.4);
          activeShotKey = '';
        } else {
          const u = Math.min(1, (cyc - prepT) / 2.2);
          place('bt-b1', -4.2 + Math.sin(u * Math.PI) * 0.2, 0, 0, u < 0.3 ? 'lob_swing' : 'idle_ready', 1, 0, 0.5 + Math.min(0.5, u / 0.3 * 0.5), true);
          place('bt-o1', 4.8, 0, 0.15, 'idle_ready', -1, 0, 0.3, true);
          latchShot('out_line', 'bt-b1', pA.set(-3.9, 2.35, 0));
          pB.set(dims.halfL + 1.25, 0.06, 0.4);
          const arcH = ensureShuttleNetClearance(shotStart, pB, 3.0, 0.45, dims.netHeightCenter + 0.04, 0.2);
          getShuttleFlightPos(shotStart, pB, u, arcH, 0.45, curPos);
        }
        caption = 'KOK KELUAR (OUT)! Pukulan jatuh melewati garis belakang lapangan!';
        metric = 'OUT';
        hall.updateScoreboard(11, 10, 'KOK OUT', '#EF4444');
      } else if (curViol === 'service_height') {
        hide('bt-b2');
        hide('bt-o2');
        const cyc = t % 3.8;
        const hitT = 0.72;
        if (cyc < hitT) {
          const pu = cyc / hitT;
          place('bt-b1', -dims.shortServiceDist - 0.35, 0, -0.5, 'serve_backhand', 1, 0.2, pu * 0.68, true);
          place('bt-o1', dims.shortServiceDist + 1.5, 0, 0.8, 'split_step', -1, -0.2, 0.4, true);
          if (getLeftHandPos('bt-b1', tmpHand)) {
            curPos.set(tmpHand.x + 0.05, Math.max(1.42, tmpHand.y + 0.38), tmpHand.z);
          }
          pB.set(dims.shortServiceDist + 1.6, 0.15, 0.8);
          activeShotKey = '';
        } else {
          const u = Math.min(1, (cyc - hitT) / 2.0);
          place('bt-b1', -dims.shortServiceDist - 0.35, 0, -0.5, 'serve_backhand', 1, 0.2, 0.68 + Math.min(0.32, u), true);
          place('bt-o1', dims.shortServiceDist + 1.5, 0, 0.8, 'split_step', -1, -0.2, 0.4, true);
          latchShot('service_height', 'bt-b1', pA.set(-dims.shortServiceDist + 0.15, 1.48, -0.45));
          pB.set(dims.shortServiceDist + 1.6, 0.15, 0.8);
          const arcH = ensureShuttleNetClearance(shotStart, pB, 0.85, 0.25, dims.netHeightCenter + 0.04, 0.2);
          getShuttleFlightPos(shotStart, pB, u, arcH, 0.25, curPos);
        }
        caption = 'PELANGGARAN! Servis dilakukan terlalu tinggi di atas batas 1,15 m!';
        metric = 'FAULT >1.15m';
        hall.updateScoreboard(11, 10, 'SERVIS TINGGI', '#EF4444');
      } else if (curViol === 'double_hit') {
        hide('bt-b2');
        hide('bt-o2');
        const cyc = t % 3.8;
        place('bt-b1', -2.5, 0, 0, cyc < 1.8 ? 'drive_swing' : 'idle_ready', 1, 0, Math.min(1, cyc / 1.4), true);
        place('bt-o1', 3.6, 0, 0.2, 'idle_ready', -1, 0, 0.4, true);
        if (getRacketPos('bt-b1', tmpRacket)) {
          if (cyc < 0.7) {
            curPos.set(tmpRacket.x + (1 - cyc / 0.7) * 1.4, tmpRacket.y + (1 - cyc / 0.7) * 0.25, tmpRacket.z);
          } else if (cyc < 1.85) {
            // Double tap / carry bounce clinging twice on the string bed!
            const bu = (cyc - 0.7) / 1.15;
            const bounce = Math.abs(Math.sin(bu * Math.PI * 2)) * 0.22;
            curPos.set(tmpRacket.x + 0.06 + bounce * 0.5, tmpRacket.y + bounce, tmpRacket.z);
            if (Math.abs(bu - 0.5) < 0.08 && elapsedTotal - impactTime > 0.35) {
              impactTime = elapsedTotal;
              impactPos.copy(tmpRacket);
            }
          } else {
            const fu = Math.min(1, (cyc - 1.85) / 1.2);
            curPos.set(tmpRacket.x + fu * 2.1, Math.max(0.06, tmpRacket.y + Math.sin(fu * Math.PI) * 0.9 - fu * 0.9), tmpRacket.z);
          }
        }
        pB.set(0.0, 0.05, 0);
        caption = 'PELANGGARAN! Double Hit / Carry — kok memantul 2× atau diseret di senar raket!';
        metric = 'DOUBLE HIT';
        hall.updateScoreboard(11, 10, 'DOUBLE HIT', '#EF4444');
      } else if (curViol === 'foot_fault') {
        hide('bt-b2');
        hide('bt-o2');
        const cyc = t % 3.6;
        const hitT = 0.85;
        // Front foot illegally steps ON the red short service line (-1.98 m)!
        const stepX = -dims.shortServiceDist - 0.14;
        if (cyc < hitT) {
          const pu = cyc / hitT;
          place('bt-b1', stepX, 0, -0.58, 'serve_backhand', 1, 0.2, pu * 0.68, true);
          place('bt-o1', dims.shortServiceDist + 1.25, 0, 0.8, 'split_step', -1, -0.2, 0, true);
          if (getLeftHandPos('bt-b1', tmpHand)) {
            curPos.set(tmpHand.x + 0.04, Math.min(1.1, tmpHand.y), tmpHand.z);
          }
          pB.set(dims.shortServiceDist + 0.45, 0.16, 0.72);
          activeShotKey = '';
        } else {
          const u = Math.min(1, (cyc - hitT) / 1.55);
          place('bt-b1', stepX, 0, -0.58, 'serve_backhand', 1, 0.2, 0.68 + Math.min(0.32, u), true);
          place('bt-o1', dims.shortServiceDist + 1.25, 0, 0.8, 'split_step', -1, -0.2, 0, true);
          latchShot('foot_fault', 'bt-b1', pA.set(-dims.shortServiceDist, 1.0, -0.55));
          pB.set(dims.shortServiceDist + 0.45, 0.16, 0.72);
          const arcH = ensureShuttleNetClearance(shotStart, pB, 1.0, 0.25, dims.netHeightCenter + 0.04, 0.16);
          getShuttleFlightPos(shotStart, pB, u, arcH, 0.25, curPos);
        }
        caption = 'PELANGGARAN! Foot Fault — kaki server menginjak garis servis pendek sebelum kok dipukul!';
        metric = 'FOOT FAULT';
        hall.updateScoreboard(11, 10, 'FOOT FAULT', '#EF4444');
      } else if (curDrill === 'servis_pendek') {
        hide('bt-b2');
        hide('bt-o2');
        const cyc = t % 3.6;
        const hitT = 0.78;
        if (cyc < hitT) {
          const pu = cyc / hitT;
          // Draw racket smoothly back right to the shuttle held in the left hand!
          place('bt-b1', -dims.shortServiceDist - 0.45, 0, -0.75, 'serve_backhand', 1, 0.28, pu * 0.68, true);
          place('bt-o1', dims.shortServiceDist + 1.15, 0, 0.85, 'split_step', -1, -0.25, 0, true);
          if (getLeftHandPos('bt-b1', tmpHand) && getRacketPos('bt-b1', tmpRacket)) {
            const blend = Math.max(0, (pu - 0.55) / 0.45);
            curPos.set(
              THREE.MathUtils.lerp(tmpHand.x + 0.04, tmpRacket.x, blend),
              Math.min(1.12, THREE.MathUtils.lerp(tmpHand.y - 0.02, tmpRacket.y, blend)),
              THREE.MathUtils.lerp(tmpHand.z, tmpRacket.z, blend),
            );
          }
          pB.set(dims.shortServiceDist + 0.35, 0.16, 0.72);
          activeShotKey = '';
        } else {
          const u = Math.min(1, (cyc - hitT) / 1.48);
          place('bt-b1', -dims.shortServiceDist - 0.45, 0, -0.75, 'serve_backhand', 1, 0.28, 0.68 + Math.min(0.32, u * 0.9), true);
          const oppChase = cyc > 1.25 ? Math.min(1, (cyc - 1.25) / 1.0) : 0;
          place(
            'bt-o1',
            dims.shortServiceDist + 1.15 - oppChase * 0.65,
            0,
            0.85 - oppChase * 0.12,
            cyc > 1.6 ? 'lunge_net' : cyc > 1.18 ? 'footwork_shuffle' : 'split_step',
            -1,
            -0.25,
            oppChase,
            true,
          );
          latchShot('servis_pendek', 'bt-b1', pA.set(-dims.shortServiceDist + 0.05, 1.02, -0.62));
          pB.set(dims.shortServiceDist + 0.35, 0.16, 0.72);
          const arcH = ensureShuttleNetClearance(shotStart, pB, 1.04, 0.26, dims.netHeightCenter + 0.04, 0.16);
          getShuttleFlightPos(shotStart, pB, u, arcH, 0.26, curPos);
          if (u < 0.08 && elapsedTotal - impactTime > 0.6) {
            impactTime = elapsedTotal;
            impactPos.copy(shotStart);
          }
        }
        caption = 'Servis Pendek Backhand — tipis di atas pita net, kok di bawah 1,15 m!';
        metric = 'SERVIS';
        hall.updateScoreboard(11, 9, 'SERVIS PENDEK', '#38BDF8');
      } else if (curDrill === 'servis_panjang') {
        hide('bt-b2');
        hide('bt-o2');
        const cyc = t % 4.0;
        const hitT = 0.78;
        if (cyc < hitT) {
          const pu = cyc / hitT;
          place('bt-b1', -dims.shortServiceDist - 1.1, 0, -0.85, 'serve_forehand', 1, 0.22, pu * 0.64, true);
          place('bt-o1', dims.halfL - 2.3, 0, 0.75, 'idle_ready', -1, -0.2, 0, true);
          if (getLeftHandPos('bt-b1', tmpHand) && getRacketPos('bt-b1', tmpRacket)) {
            // Left hand drops shuttle cleanly right into the swinging forehand strings!
            const drop = Math.max(0, (pu - 0.5) / 0.5);
            curPos.set(
              THREE.MathUtils.lerp(tmpHand.x, tmpRacket.x, drop),
              THREE.MathUtils.lerp(tmpHand.y - 0.02, tmpRacket.y, drop),
              THREE.MathUtils.lerp(tmpHand.z, tmpRacket.z, drop),
            );
          }
          pB.set(dims.halfL - 0.95, 1.75, 0.78);
          activeShotKey = '';
        } else {
          const u = Math.min(1, (cyc - hitT) / 2.25);
          place('bt-b1', -dims.shortServiceDist - 1.1, 0, -0.85, 'serve_forehand', 1, 0.22, 0.64 + Math.min(0.36, u * 0.9), true);
          const oppBack = cyc > 1.25 ? Math.min(1, (cyc - 1.25) / 1.1) : 0;
          place(
            'bt-o1',
            dims.halfL - 2.3 + oppBack * 0.75,
            0,
            0.75,
            u > 0.72 ? 'lob_swing' : cyc > 1.25 ? 'footwork_shuffle' : 'idle_ready',
            -1,
            -0.2,
            u > 0.72 ? ((u - 0.72) / 0.28) * 0.5 : 0,
            true,
          );
          latchShot('servis_panjang', 'bt-b1', pA.set(-dims.shortServiceDist - 0.55, 0.92, -0.68));
          pB.set(dims.halfL - 0.95, 1.75, 0.78);
          if (u > 0.65 && getRacketPos('bt-o1', tmpRacket)) {
            const blend = (u - 0.65) / 0.35;
            shotEnd.lerpVectors(pB, tmpRacket, blend);
          } else {
            shotEnd.copy(pB);
          }
          const arcH = ensureShuttleNetClearance(shotStart, shotEnd, 4.1, 0.55, dims.netHeightCenter + 0.04, 0.3);
          getShuttleFlightPos(shotStart, shotEnd, u, arcH, 0.55, curPos);
          if (u < 0.08 && elapsedTotal - impactTime > 0.6) {
            impactTime = elapsedTotal;
            impactPos.copy(shotStart);
          }
        }
        caption = 'Servis Panjang Forehand — melambung tinggi jatuh dekat garis belakang!';
        metric = 'HIGH SERVE';
        hall.updateScoreboard(12, 9, 'SERVIS PANJANG', '#38BDF8');
      } else if (curDrill === 'flick_serve') {
        // Doubles deceptive flick serve: looks like short serve, then snaps over opponent to -0.76m doubles line!
        const cyc = t % 3.9;
        const hitT = 0.82;
        const dBackX = dims.halfL - dims.longServiceDoublesInset - 0.18;
        hide('bt-b2');
        hide('bt-o2');
        if (cyc < hitT) {
          const pu = cyc / hitT;
          place('bt-b1', -dims.shortServiceDist - 0.45, 0, -0.78, 'serve_backhand', 1, 0.28, pu * 0.62, true);
          place('bt-o1', dims.shortServiceDist + 0.9, 0, 0.82, 'split_step', -1, -0.25, 0, true);
          if (getLeftHandPos('bt-b1', tmpHand) && getRacketPos('bt-b1', tmpRacket)) {
            const blend = Math.max(0, (pu - 0.55) / 0.45);
            curPos.set(
              THREE.MathUtils.lerp(tmpHand.x + 0.04, tmpRacket.x, blend),
              Math.min(1.12, THREE.MathUtils.lerp(tmpHand.y - 0.02, tmpRacket.y, blend)),
              THREE.MathUtils.lerp(tmpHand.z, tmpRacket.z, blend),
            );
          }
          pB.set(dBackX, 0.18, 0.95);
          activeShotKey = '';
        } else {
          const u = Math.min(1, (cyc - hitT) / 1.75);
          place('bt-b1', -dims.shortServiceDist - 0.45, 0, -0.78, 'serve_backhand', 1, 0.28, 0.62 + Math.min(0.38, u * 1.15), true);
          // Opponent bites forward then scrambles backward late!
          const bite = Math.min(1, u / 0.35);
          const recover = u > 0.35 ? (u - 0.35) / 0.65 : 0;
          place(
            'bt-o1',
            dims.shortServiceDist + 0.9 - bite * 0.4 + recover * 2.55,
            0,
            0.82 + recover * 0.12,
            u > 0.65 ? 'lob_swing' : 'footwork_shuffle',
            -1,
            -0.25,
            u,
            true,
          );
          latchShot('flick_serve', 'bt-b1', pA.set(-dims.shortServiceDist + 0.05, 1.02, -0.64));
          pB.set(dBackX, 0.22, 0.95);
          const arcH = ensureShuttleNetClearance(shotStart, pB, 2.75, 0.46, dims.netHeightCenter + 0.04, 0.24);
          getShuttleFlightPos(shotStart, pB, u, arcH, 0.46, curPos);
          if (u < 0.08 && elapsedTotal - impactTime > 0.6) {
            impactTime = elapsedTotal;
            impactPos.copy(shotStart);
          }
        }
        caption = 'Flick Serve (Ganda) — awalan seperti servis pendek lalu disentak ke garis belakang ganda (0,76 m)!';
        metric = 'FLICK SERVE';
        hall.updateScoreboard(13, 11, 'FLICK SERVE', '#FACC15');
      } else if (curDrill === 'lob_rally') {
        hide('bt-b2');
        hide('bt-o2');
        const halfDur = 2.2;
        const shotIdx = Math.floor(t / halfDur);
        const half = shotIdx % 2 === 0;
        const u = (t % halfDur) / halfDur;
        const zTarget = Math.sin(shotIdx * 1.35) * 1.05;
        const zPrev = Math.sin((shotIdx - 1) * 1.35) * 1.05;

        // Striker follows through on u [0..0.28], receiver winds up right before impact on u [0.72..1.0]!
        const bPose: BadmintonPoseType = half
          ? u < 0.28 ? 'lob_swing' : 'footwork_shuffle'
          : u > 0.72 ? 'lob_swing' : u > 0.45 ? 'footwork_shuffle' : 'split_step';
        const oPose: BadmintonPoseType = !half
          ? u < 0.28 ? 'lob_swing' : 'footwork_shuffle'
          : u > 0.72 ? 'lob_swing' : u > 0.45 ? 'footwork_shuffle' : 'split_step';
        const bPhase = half ? 0.5 + (u / 0.28) * 0.5 : u > 0.72 ? ((u - 0.72) / 0.28) * 0.5 : 0.2;
        const oPhase = !half ? 0.5 + (u / 0.28) * 0.5 : u > 0.72 ? ((u - 0.72) / 0.28) * 0.5 : 0.2;

        const bX = half ? -4.55 + Math.sin(u * Math.PI) * 0.35 : -3.9 - u * 0.65;
        const oX = !half ? 4.55 - Math.sin(u * Math.PI) * 0.35 : 3.9 + u * 0.65;
        place('bt-b1', bX, 0, half ? zPrev * 0.8 : zTarget * 0.8, bPose, 1, 0, bPhase, true);
        place('bt-o1', oX, 0, !half ? zPrev * 0.8 : zTarget * 0.8, oPose, -1, 0, oPhase, true);

        const fromId = half ? 'bt-b1' : 'bt-o1';
        const toId = half ? 'bt-o1' : 'bt-b1';
        latchShot(`lob_${shotIdx}`, fromId, pA.set(half ? -4.35 : 4.35, 2.35, zPrev * 0.8));
        pB.set(half ? 4.35 : -4.35, 2.35, zTarget * 0.8);
        if (u > 0.6 && getRacketPos(toId, tmpRacket)) {
          shotEnd.lerpVectors(pB, tmpRacket, (u - 0.6) / 0.4);
        } else {
          shotEnd.copy(pB);
        }
        const arcH = ensureShuttleNetClearance(shotStart, shotEnd, 3.6, 0.4, dims.netHeightCenter + 0.04, 0.3);
        getShuttleFlightPos(shotStart, shotEnd, u, arcH, 0.4, curPos);
        if (u < 0.06 && elapsedTotal - impactTime > 0.6) {
          impactTime = elapsedTotal;
          impactPos.copy(shotStart);
        }
        caption = 'Rally Lob (Clear) — pukulan tinggi & jauh ke belakang dengan split-step ritmis!';
        metric = 'LOB RALLY';
        hall.updateScoreboard(14, 13, 'LOB / CLEAR', '#34D399');
      } else if (curDrill === 'drive_rally') {
        hide('bt-b2');
        hide('bt-o2');
        const halfDur = 0.96;
        const shotIdx = Math.floor(t / halfDur);
        const half = shotIdx % 2 === 0;
        const u = (t % halfDur) / halfDur;
        const zTarget = Math.sin(shotIdx * 1.9) * 0.85;
        const zPrev = Math.sin((shotIdx - 1) * 1.9) * 0.85;

        const bPose: BadmintonPoseType = half
          ? u < 0.36 ? 'drive_swing' : 'split_step'
          : u > 0.64 ? 'drive_swing' : 'split_step';
        const oPose: BadmintonPoseType = !half
          ? u < 0.36 ? 'drive_swing' : 'split_step'
          : u > 0.64 ? 'drive_swing' : 'split_step';
        const bPhase = half ? 0.5 + (u / 0.36) * 0.5 : u > 0.64 ? ((u - 0.64) / 0.36) * 0.5 : 0.25;
        const oPhase = !half ? 0.5 + (u / 0.36) * 0.5 : u > 0.64 ? ((u - 0.64) / 0.36) * 0.5 : 0.25;

        place('bt-b1', -2.75, 0, half ? zPrev : zTarget, bPose, 1, 0, bPhase, true);
        place('bt-o1', 2.75, 0, !half ? zPrev : zTarget, oPose, -1, 0, oPhase, true);

        const fromId = half ? 'bt-b1' : 'bt-o1';
        const toId = half ? 'bt-o1' : 'bt-b1';
        latchShot(`drv_${shotIdx}`, fromId, pA.set(half ? -2.4 : 2.4, 1.55, zPrev));
        pB.set(half ? 2.4 : -2.4, 1.55, zTarget);
        if (u > 0.56 && getRacketPos(toId, tmpRacket)) {
          shotEnd.lerpVectors(pB, tmpRacket, (u - 0.56) / 0.44);
        } else {
          shotEnd.copy(pB);
        }
        const arcH = ensureShuttleNetClearance(shotStart, shotEnd, 0.26, 0.14, dims.netHeightCenter + 0.04, 0.12);
        getShuttleFlightPos(shotStart, shotEnd, u, arcH, 0.14, curPos);
        if (u < 0.09 && elapsedTotal - impactTime > 0.32) {
          impactTime = elapsedTotal;
          impactPos.copy(shotStart);
        }
        caption = 'Drive Mendatar — pertukaran cepat sejajar di atas pita net untuk tempo menekan!';
        metric = 'DRIVE FAST';
        hall.updateScoreboard(15, 14, 'DRIVE MENDATAR', '#38BDF8');
      } else if (curDrill === 'footwork_6') {
        hide('bt-b2');
        hide('bt-o1');
        hide('bt-o2');
        shuttle.visible = false;
        const stepDur = 2.0;
        const cIdx = Math.floor(t / stepDur) % FOOTWORK_6_CORNERS.length;
        activeCornerIdx = cIdx;
        const u = (t % stepDur) / stepDur;
        const corner = FOOTWORK_6_CORNERS[cIdx];
        // Out from center -> touch corner -> return back to center base!
        const go = u < 0.45 ? u / 0.45 : u < 0.62 ? 1 : 1 - (u - 0.62) / 0.38;
        const easedGo = Math.sin(go * Math.PI * 0.5);
        const px = THREE.MathUtils.lerp(FOOTWORK_CENTER.x, corner.x, easedGo);
        const pz = THREE.MathUtils.lerp(FOOTWORK_CENTER.z, corner.z, easedGo);
        const isFront = cIdx <= 1;
        const isBack = cIdx >= 4;
        const fwPose: BadmintonPoseType =
          u < 0.12 ? 'split_step'
          : u >= 0.38 && u < 0.64 ? (isFront ? 'lunge_net' : isBack ? 'lob_swing' : 'drive_swing')
          : 'footwork_shuffle';
        const fwPhase = u >= 0.38 && u < 0.64 ? (u - 0.38) / 0.26 : u;
        const fx = corner.x - FOOTWORK_CENTER.x;
        const fz = corner.z - FOOTWORK_CENTER.z;
        place('bt-b1', px, 0, pz, fwPose, u >= 0.12 && u < 0.64 ? Math.max(0.4, fx + 1.2) : 1, u >= 0.12 && u < 0.64 ? fz : 0, fwPhase, false);
        curPos.set(corner.x, 0.2, corner.z);
        caption = `Footwork 6 Sudut — ${corner.label}: mulai split-step di tengah, jangkau sudut, kembali ke pusat!`;
        metric = `SUDUT ${cIdx + 1}/6`;
        hall.updateScoreboard(0, 0, `FOOTWORK · ${corner.label}`, '#34D399');
      } else if (curDrill === 'jump_smash') {
        hide('bt-b2');
        hide('bt-o2');
        const cyc = t % 4.0;
        if (cyc < 1.55) {
          const u = cyc / 1.55;
          const crouch = u > 0.78 ? (u - 0.78) / 0.22 : 0;
          place('bt-b1', -4.5 + u * 0.55, 0, 0, crouch > 0.15 ? 'split_step' : 'footwork_shuffle', 1, 0, u, true);
          place('bt-o1', 4.5, 0, 0, u < 0.32 ? 'lob_swing' : 'split_step', -1, 0, 0.5 + Math.min(0.5, u / 0.32 * 0.5), true);
          latchShot('js_lob', 'bt-o1', pA.set(4.2, 2.15, 0));
          pB.set(-3.75, 3.25, 0);
          getShuttleFlightPos(shotStart, pB, u, 2.75, 0.34, curPos);
          caption = '1. Persiapan melompat — mata terkunci pada kok yang melambung!';
          metric = 'PREP';
        } else if (cyc < 2.35) {
          const u = (cyc - 1.55) / 0.8;
          const jumpY = Math.pow(Math.sin(u * Math.PI), 0.86) * 0.94;
          place('bt-b1', -3.95 + u * 0.18, jumpY, 0, 'jump_smash', 1, 0, u, true);
          place('bt-o1', 4.55, 0, 0.16, 'split_step', -1, 0, u, true);
          if (u < 0.48) {
            // Shuttle drops straight onto the jumper's real overhead racketHeadAnchor!
            const du = u / 0.48;
            if (getRacketPos('bt-b1', tmpRacket)) {
              curPos.lerpVectors(pB.set(-3.75, 3.25, 0), tmpRacket, du);
            } else {
              curPos.set(-3.75, THREE.MathUtils.lerp(3.25, 3.05, du), 0);
            }
          } else {
            const su = (u - 0.48) / 0.52;
            latchShot('js_smash', 'bt-b1', pA.set(-3.55, 3.05, 0));
            pB.set(3.25, 0.18, 0.18);
            const arcH = ensureShuttleNetClearance(shotStart, pB, 0.08, 0.16, dims.netHeightCenter + 0.04, 0.14);
            getShuttleFlightPos(shotStart, pB, su * 0.68, arcH, 0.16, curPos);
            if (su < 0.15 && elapsedTotal - impactTime > 0.7) {
              impactTime = elapsedTotal;
              impactPos.copy(shotStart);
            }
          }
          caption = '2. JUMP SMASH! Lecutan pergelangan tangan menghujam tajam ke bawah!';
          metric = 'SMASH!';
        } else {
          const u = (cyc - 2.35) / 1.65;
          const landPose: BadmintonPoseType = u < 0.22 ? 'split_step' : u < 0.45 ? 'idle_ready' : 'celebrate';
          place('bt-b1', -3.77, 0, 0, landPose, 1, 0, u, u < 0.4);
          place('bt-o1', 3.55 + u * 0.45, 0, 0.2, 'lunge_net', -1, 0, u, true);
          pB.set(3.45, 0.05, 0.2);
          const arcH = ensureShuttleNetClearance(shotStart, pB, 0.06, 0.24, dims.netHeightCenter + 0.04, 0.14);
          getShuttleFlightPos(shotStart, pB, Math.min(1, 0.68 + u * 0.72), arcH, 0.24, curPos);
          caption = 'POIN! Smash menukik tajam tak terjangkau lawan!';
          metric = 'POIN ✓';
        }
        hall.updateScoreboard(18, 15, 'JUMP SMASH', '#FACC15');
      } else if (curDrill === 'dropshot_net') {
        hide('bt-b2');
        hide('bt-o2');
        const cyc = t % 4.4;
        if (cyc < 1.9) {
          const u = cyc / 1.9;
          place('bt-b1', -4.8 + u * 0.9, 0, -0.35, u < 0.34 ? 'dropshot_touch' : 'footwork_shuffle', 1, 0, 0.5 + Math.min(0.5, (u / 0.34) * 0.5), true);
          place('bt-o1', 3.6 - u * 2.05, 0, 0.38, u > 0.62 ? 'lunge_net' : 'footwork_shuffle', -1, 0, u, true);
          latchShot('ds_drop', 'bt-b1', pA.set(-4.5, 2.35, -0.4));
          pB.set(1.25, 0.75, 0.45);
          if (u > 0.62 && getRacketPos('bt-o1', tmpRacket)) {
            shotEnd.lerpVectors(pB, tmpRacket, (u - 0.62) / 0.38);
          } else {
            shotEnd.copy(pB);
          }
          const arcH = ensureShuttleNetClearance(shotStart, shotEnd, 1.35, 0.58, dims.netHeightCenter + 0.04, 0.16);
          getShuttleFlightPos(shotStart, shotEnd, u, arcH, 0.58, curPos);
          if (u < 0.06 && elapsedTotal - impactTime > 0.6) {
            impactTime = elapsedTotal;
            impactPos.copy(shotStart);
          }
          caption = '1. Dropshot tipuan — jatuh tipis di dekat net lawan!';
          metric = 'DROPSHOT';
        } else {
          const u = (cyc - 1.9) / 2.5;
          place('bt-b1', -3.9 + u * 2.35, 0, -0.2, u > 0.55 ? 'lunge_net' : 'footwork_shuffle', 1, 0, u, true);
          place('bt-o1', 1.55 + Math.max(0, u - 0.35) * 1.1, 0, 0.45, u < 0.3 ? 'lunge_net' : 'footwork_shuffle', -1, 0, u, true);
          latchShot('ds_net', 'bt-o1', pA.set(1.2, 0.75, 0.45));
          pB.set(-1.1, 0.58, -0.2);
          if (u > 0.58 && getRacketPos('bt-b1', tmpRacket)) {
            shotEnd.lerpVectors(pB, tmpRacket, (u - 0.58) / 0.42);
          } else {
            shotEnd.copy(pB);
          }
          const arcH = ensureShuttleNetClearance(shotStart, shotEnd, 1.08, 0.4, dims.netHeightCenter + 0.04, 0.14);
          getShuttleFlightPos(shotStart, shotEnd, Math.min(1, u * 1.08), arcH, 0.4, curPos);
          if (u < 0.06 && elapsedTotal - impactTime > 0.6) {
            impactTime = elapsedTotal;
            impactPos.copy(shotStart);
          }
          caption = '2. Lunge cepat & netting halus di atas pita net!';
          metric = 'NETTING';
        }
        hall.updateScoreboard(16, 15, 'DROPSHOT & NET', '#38BDF8');
      } else {
        // Ganda 2 vs 2 dynamic rotation with live racket-to-racket contact!
        const halfDur = 2.1;
        const shotIdx = Math.floor(t / halfDur);
        const half = shotIdx % 2 === 0;
        const u = (t % halfDur) / halfDur;
        const swingSide = Math.sin(t * 1.45) * 0.85;
        const attackShift = half ? 0.35 : -0.35;

        const b1Pose: BadmintonPoseType = half ? (u < 0.3 ? 'lob_swing' : 'footwork_shuffle') : (u > 0.72 ? 'lob_swing' : 'footwork_shuffle');
        const o1Pose: BadmintonPoseType = !half ? (u < 0.3 ? 'jump_smash' : 'split_step') : (u > 0.72 ? 'jump_smash' : 'split_step');
        const b1Phase = half ? 0.5 + Math.min(0.5, (u / 0.3) * 0.5) : u > 0.72 ? ((u - 0.72) / 0.28) * 0.5 : 0.2;
        const o1Phase = !half ? 0.48 + Math.min(0.52, (u / 0.3) * 0.52) : u > 0.72 ? ((u - 0.72) / 0.28) * 0.48 : 0.2;
        const oJump = !half && u < 0.28 ? Math.sin((u / 0.28) * Math.PI * 0.5 + Math.PI * 0.5) * 0.48 : half && u > 0.72 ? Math.sin(((u - 0.72) / 0.28) * Math.PI * 0.5) * 0.48 : 0;

        place('bt-b1', -4.6 + attackShift * 0.55, 0, swingSide * 0.65, b1Pose, 1, 0, b1Phase, true);
        place('bt-b2', -1.85 - (half ? 0 : 0.85), 0, -swingSide * 0.7, half ? 'split_step' : 'footwork_shuffle', 1, 0, 0.4, true);
        place('bt-o1', 4.6 - attackShift * 0.55, oJump, -swingSide * 0.65, o1Pose, -1, 0, o1Phase, true);
        place('bt-o2', 1.85 + (!half ? 0 : 0.85), 0, swingSide * 0.7, !half ? 'split_step' : 'idle_ready', -1, 0, 0.8, true);

        const fromId = half ? 'bt-b1' : 'bt-o1';
        const toId = half ? 'bt-o1' : 'bt-b1';
        latchShot(`dbl_${shotIdx}`, fromId, pA.set(half ? -4.3 : 4.3, 2.35, swingSide * (half ? 0.65 : -0.65)));
        pB.set(half ? 4.3 : -4.3, half ? 2.45 : 2.15, swingSide * (half ? -0.65 : 0.65));
        if (u > 0.62 && getRacketPos(toId, tmpRacket)) {
          shotEnd.lerpVectors(pB, tmpRacket, (u - 0.62) / 0.38);
        } else {
          shotEnd.copy(pB);
        }
        const desiredArc = half ? 3.0 : 0.9;
        const arcH = ensureShuttleNetClearance(shotStart, shotEnd, desiredArc, 0.34, dims.netHeightCenter + 0.04, 0.22);
        getShuttleFlightPos(shotStart, shotEnd, u, arcH, 0.34, curPos);
        if (u < 0.06 && elapsedTotal - impactTime > 0.6) {
          impactTime = elapsedTotal;
          impactPos.copy(shotStart);
        }
        caption = 'Simulasi Ganda 2 vs 2 — rotasi depan-belakang saat menyerang & sejajar saat bertahan!';
        metric = 'GANDA 2v2';
        hall.updateScoreboard(19, 18, 'GANDA 2 VS 2', '#FACC15');
      }

      shuttle.position.copy(curPos);
      velVec.subVectors(curPos, prevPos);
      const speedSq = velVec.lengthSq();
      if (speedSq > 0.00001) {
        velVec.normalize();
        shuttle.quaternion.setFromUnitVectors(upVec, velVec.negate());
      }
      if (!shuttle.visible || justSwitched || speedSq > 1.8) {
        pushTrailPoint(curPos.x, curPos.y, curPos.z, true);
      } else {
        pushTrailPoint(curPos.x, curPos.y, curPos.z, false);
      }
      trailLine.visible = shuttle.visible;

      // Update 3D court boundary highlight overlay (auto matches drill or uses manual toggle)
      if (zoneOverlayRef.current) {
        let mode: BadmintonZoneMode = 'none';
        const zt = zoneToggleRef.current;
        if (curViol === 'foot_fault') mode = 'foot_fault';
        else if (curDrill === 'footwork_6') mode = 'footwork_6';
        else if (zt === 'singles') mode = 'singles';
        else if (zt === 'doubles') mode = 'doubles';
        else if (zt === 'serve') mode = curDrill === 'flick_serve' ? 'serve_doubles' : 'serve_singles';
        else if (zt === 'off') mode = 'none';
        else {
          if (curDrill === 'servis_pendek' || curDrill === 'servis_panjang') mode = 'serve_singles';
          else if (curDrill === 'flick_serve') mode = 'serve_doubles';
          else if (curDrill === 'ganda_rotasi' || curDrill === 'drive_rally') mode = 'doubles';
          else mode = 'singles';
        }
        zoneOverlayRef.current.setMode(mode, activeCornerIdx);
      }

      // Color-code shuttle trail & landing indicator by shot type
      const desiredColor = curViol ? 0xf43f5e : metric === 'SMASH!' || metric === 'POIN ✓' || metric === 'FLICK SERVE' ? 0xfacc15 : metric === 'NETTING' || metric === 'DROPSHOT' ? 0x34d399 : 0x38bdf8;
      if (desiredColor !== lastArcColor) {
        lastArcColor = desiredColor;
        trailMat.color.setHex(desiredColor);
        landingRingMat.color.setHex(desiredColor);
      }
      landTarget.set(pB.x, 0.015, pB.z);
      landingRing.position.copy(landTarget);
      landingRing.scale.setScalar(0.88 + Math.sin(elapsedTotal * 6) * 0.1);
      landingRing.visible = shuttle.visible && !curViol && curDrill !== 'jump_smash' && curDrill !== 'footwork_6';

      // Trigger subtle contact ring burst during smash impact
      if (curDrill === 'jump_smash' && metric === 'SMASH!' && elapsedTotal - impactTime > 0.9) {
        impactTime = elapsedTotal;
        impactPos.copy(curPos);
      }
      const impAge = elapsedTotal - impactTime;
      if (impAge >= 0 && impAge < 0.45) {
        const iu = impAge / 0.45;
        impactRing.position.copy(impactPos);
        impactRing.lookAt(camera.position);
        impactRing.scale.setScalar(0.8 + iu * 2.4);
        impactRingMat.opacity = (1 - iu) * 0.85;
      } else {
        impactRingMat.opacity = 0;
      }

      // Crowd cheers warmly when Smash scores a point!
      const cheerTarget = metric === 'POIN ✓' ? 1 : 0;
      cheerEnergy = dampVal(cheerEnergy, cheerTarget, 3.2, rawDt);
      hall.updateAmbient(elapsedTotal, cheerEnergy);

      if (Math.abs(curPos.x) < 0.12 && curPos.y > dims.netHeightCenter - 0.76 && curPos.y < dims.netHeightCenter + 0.03) {
        netHitTime = elapsedTotal;
      }
      const netAge = elapsedTotal - netHitTime;
      if (netAge >= 0 && netAge < 1.1) {
        hall.setNetSway(netAge);
      } else {
        hall.setNetSway(0);
      }

      if (caption && caption !== lastHudCaptionRef.current) {
        lastHudCaptionRef.current = caption;
        setHudCaption(caption);
      }
      if (metric !== lastHudMetricRef.current) {
        lastHudMetricRef.current = metric;
        setHudMetric(metric);
      }
      hudAccumRef.current = 0;

      hall.updateOcclusion(camera.position);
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
      trailGeo.dispose();
      trailMat.dispose();
      landingRing.geometry.dispose();
      landingRingMat.dispose();
      impactRing.geometry.dispose();
      impactRingMat.dispose();
      zoneOverlay.dispose();
      hall.dispose();
      shadowTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, [dims]);

  return (
    <div ref={wrapperRef} className="relative flex flex-1 min-h-0 h-full w-full flex-col overflow-hidden bg-slate-950 select-none">
      <div ref={containerRef} className="relative flex-1 min-h-0 h-full w-full" />

      {/* Top-Left HUD */}
      <div className="pointer-events-none absolute top-3 left-3 z-20 flex flex-col gap-1.5 max-w-[min(420px,calc(100vw-24px))]">
        <div className="flex items-center gap-2 rounded-xl border border-teal-400/35 bg-slate-950/90 px-3 py-1.5 shadow-lg">
          <Trophy className="h-4 w-4 text-amber-400 shrink-0" />
          <span className="text-xs font-extrabold tracking-wide text-slate-100 whitespace-nowrap">
            Lapangan Bulu Tangkis 3D
          </span>
          <span className="text-slate-600">·</span>
          <span className="text-xs font-bold text-teal-400 whitespace-nowrap">{hudMetric}</span>
        </div>
      </div>

      {/* Top-Right Compact Controls */}
      <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setPanelTab((c) => (c === 'info' ? null : 'info'))}
          className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
            panelTab === 'info' ? 'border-teal-400 bg-teal-400 text-slate-950' : 'border-slate-700 bg-slate-950/90 text-slate-200 hover:bg-slate-800'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Ukuran &amp; Aturan</span>
        </button>
        <button
          type="button"
          onClick={() => setPanelTab((c) => (c === 'role' ? null : 'role'))}
          className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
            panelTab === 'role' ? 'border-teal-400 bg-teal-400 text-slate-950' : 'border-slate-700 bg-slate-950/90 text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Peran</span>
        </button>
        <button
          type="button"
          onClick={() => setPanelTab((c) => (c === 'pelanggaran' ? null : 'pelanggaran'))}
          className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
            panelTab === 'pelanggaran' || violationId ? 'border-rose-400 bg-rose-500 text-white' : 'border-slate-700 bg-slate-950/90 text-slate-200 hover:bg-slate-800'
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Aturan</span>
        </button>
        <button
          type="button"
          onClick={toggleFullscreen}
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700 bg-slate-950/90 text-slate-200 hover:bg-slate-800 cursor-pointer shrink-0"
        >
          {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </button>
      </div>

      {/* Draggable Panel */}
      {panelTab && (
        <DraggablePanel
          initialCorner="top-right"
          title={panelTab === 'info' ? 'Ukuran & Peraturan Bulu Tangkis' : panelTab === 'role' ? 'Peran Pemain' : 'Simulasi Pelanggaran'}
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
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-900 p-1">
                <button
                  type="button"
                  onClick={() => setInfoSubTab('ukuran')}
                  className={`rounded-md py-1.5 font-bold cursor-pointer ${infoSubTab === 'ukuran' ? 'bg-teal-400 text-slate-950' : 'text-slate-300'}`}
                >
                  Ukuran
                </button>
                <button
                  type="button"
                  onClick={() => setInfoSubTab('pegangan')}
                  className={`rounded-md py-1.5 font-bold cursor-pointer ${infoSubTab === 'pegangan' ? 'bg-sky-400 text-slate-950' : 'text-slate-300'}`}
                >
                  Pegangan
                </button>
                <button
                  type="button"
                  onClick={() => setInfoSubTab('peraturan')}
                  className={`rounded-md py-1.5 font-bold cursor-pointer ${infoSubTab === 'peraturan' ? 'bg-amber-400 text-slate-950' : 'text-slate-300'}`}
                >
                  Peraturan
                </button>
              </div>
              {infoSubTab === 'ukuran' ? (
                <div className="space-y-2">
                  {BADMINTON_SPECS.map((s) => (
                    <div key={s.label} className="flex items-center justify-between gap-2 border-b border-slate-800 pb-1.5">
                      <span className="text-slate-400">{s.label}</span>
                      <span className="font-bold text-slate-100 text-right">{s.value}</span>
                    </div>
                  ))}
                </div>
              ) : infoSubTab === 'pegangan' ? (
                <BadmintonGripCards />
              ) : (
                <div className="space-y-2">
                  {BADMINTON_RULES.map((r) => (
                    <div key={r.title} className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-100">{r.title}</span>
                        <span className="text-[10px] font-bold text-teal-400">{r.category}</span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-snug">{r.rule}</p>
                      <p className="text-[10px] font-semibold text-amber-300">{r.penalty}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {panelTab === 'role' && (
            <div className="space-y-2 text-xs">
              {BADMINTON_ROLES.map((r) => (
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
              {BADMINTON_VIOLATIONS.map((v) => (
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
                <button
                  type="button"
                  onClick={() => {
                    setViolationId(null);
                    drillTimeRef.current = 0;
                  }}
                  className="w-full rounded-lg bg-slate-800 py-1.5 font-bold text-slate-100 cursor-pointer"
                >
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
          sport="bulu_tangkis"
          badge={hudMetric}
          caption={hudCaption}
          accent="teal"
          isAlert={Boolean(violationId)}
          onDemoViolation={(vid) => {
            setViolationId(vid as BadmintonViolationId);
            drillTimeRef.current = 0;
          }}
          phaseControl={{
            isPlaying,
            onTogglePlay: () => setIsPlaying((p) => !p),
            onStepPrev: () => {
              drillTimeRef.current = Math.max(0, drillTimeRef.current - 0.55);
            },
            onStepNext: () => {
              drillTimeRef.current = Math.max(0, drillTimeRef.current + 0.55);
            },
            speed,
            onCycleSpeed: () => setSpeed((s) => (s === 1 ? 0.5 : s === 0.5 ? 0.25 : 1)),
          }}
          guide={(() => {
            if (violationId) {
              const v = BADMINTON_VIOLATIONS.find((item) => item.id === violationId);
              return v
                ? {
                    title: v.label,
                    description: v.rule,
                    extra: v.consequence,
                    extraLabel: 'Akibat / Keputusan Wasit',
                  }
                : null;
            }
            const d = BADMINTON_DRILLS.find((item) => item.id === drillId);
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
              {BADMINTON_DRILLS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => handleSelectDrill(d.id)}
                  className={`rounded-xl px-2.5 py-1.5 text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                    !violationId && drillId === d.id ? 'bg-teal-400 text-slate-950' : 'bg-slate-800/90 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="flex items-center gap-1 rounded-xl bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer shrink-0"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {isPlaying ? 'Jeda' : 'Putar'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  drillTimeRef.current = 0;
                }}
                className="rounded-xl bg-slate-800 p-1.5 text-slate-200 cursor-pointer shrink-0"
              >
                <Square className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={handleReset} className="rounded-xl bg-slate-800 p-1.5 text-slate-200 cursor-pointer shrink-0">
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setSpeed((s) => (s === 1 ? 0.5 : s === 0.5 ? 1.5 : 1))}
                className="flex items-center gap-1 rounded-xl bg-slate-800 px-2 py-1.5 text-[11px] font-bold text-amber-300 cursor-pointer shrink-0"
              >
                <Timer className="h-3.5 w-3.5" />
                {speed}×
              </button>
              <div className="mx-0.5 h-5 w-px bg-slate-800 shrink-0" />
              {([['3d', '3D'], ['samping', 'Samping'], ['servis', 'Servis'], ['net', 'Net'], ['atas', 'Atas']] as Array<[CameraPreset, string]>).map(([id, label]) => (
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
                onClick={() => setZoneToggle((z) => (z === 'auto' ? 'singles' : z === 'singles' ? 'doubles' : z === 'doubles' ? 'serve' : z === 'serve' ? 'off' : 'auto'))}
                className={`flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                  zoneToggle === 'off' ? 'bg-slate-800 text-slate-300' : 'bg-sky-400 text-slate-950'
                }`}
                title="Ganti sorotan batas Tunggal / Ganda / Kotak Servis"
              >
                <Layers className="h-3.5 w-3.5" />
                {zoneToggle === 'auto' ? 'Batas: Auto' : zoneToggle === 'singles' ? 'Tunggal' : zoneToggle === 'doubles' ? 'Ganda' : zoneToggle === 'serve' ? 'Servis' : 'Batas: Off'}
              </button>
              <button
                type="button"
                onClick={() => setShowDimensions((v) => !v)}
                className={`flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-bold shrink-0 cursor-pointer ${
                  showDimensions ? 'bg-teal-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                <Ruler className="h-3.5 w-3.5" />
                Dimensi
              </button>
              <button
                type="button"
                onClick={() => setShowLabels((v) => !v)}
                className={`flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-bold shrink-0 cursor-pointer ${
                  showLabels ? 'bg-teal-400 text-slate-950' : 'bg-slate-800 text-slate-300'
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
