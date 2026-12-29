import * as THREE from 'three';
import { updatePerimeterVisibility, type OccludableItem } from './cameraOcclusion';
import {
  ATHLETICS_ROLE_MAP,
  getLaneCenterZ,
  type AtletikPlayerData,
  type AtletikStadiumDims,
} from './atletikData';

const SKIN_TONES = [0xe8b48a, 0xd89f72, 0xf1c27d, 0xc68642];
const HAIR_COLORS = [0x1f2937, 0x3b2314, 0x111827, 0x4b2e19];

export interface AtletikAthleteRig {
  id: string;
  team: 'blue' | 'orange' | 'official';
  group: THREE.Group;
  bodyPivot: THREE.Group;
  torsoPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftForearmPivot: THREE.Group;
  rightForearmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftKneePivot: THREE.Group;
  rightKneePivot: THREE.Group;
  highlightRing: THREE.Mesh;
  badgeSprite: THREE.Sprite;
  badgeCanvas: HTMLCanvasElement;
  badgeTexture: THREE.CanvasTexture;
  hitMesh: THREE.Mesh;
  shadowMesh: THREE.Mesh;
  torsoMat: THREE.MeshStandardMaterial;
  baseColor: THREE.Color;
  ringOrigHex: number;
}

export interface AtletikStadiumRefs {
  group: THREE.Group;
  finishTapeLeft: THREE.Mesh;
  finishTapeRight: THREE.Mesh;
  startingBlocks: THREE.Group[];
  hurdles: THREE.Group[];
  timerSprite: THREE.Sprite;
  timerCanvas: HTMLCanvasElement;
  timerTexture: THREE.CanvasTexture;
  foulFlag: THREE.Mesh;
  foulFlagMat: THREE.MeshStandardMaterial;
  sandMarker: THREE.Mesh;
  shotMarker: THREE.Mesh;
  f1Group: THREE.Group;
  updateTimer: (seconds: number, label: string, statusColor?: string) => void;
  setFinishTapeBroken: (broken: boolean, progress?: number) => void;
  setHurdlesVisible: (visible: boolean) => void;
  setF1Visible: (visible: boolean) => void;
  setFoulFlagColor: (hex: number) => void;
  updateAmbient: (elapsed: number, cheerEnergy: number) => void;
  updateOcclusion: (cameraPos: THREE.Vector3) => void;
  dispose: () => void;
}

export function createAtletikShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2 - 4);
  g.addColorStop(0, 'rgba(15,23,42,0.52)');
  g.addColorStop(0.55, 'rgba(15,23,42,0.2)');
  g.addColorStop(1, 'rgba(15,23,42,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeJerseyTexture(
  jerseyHex: string,
  accentHex: string,
  numStr: string,
  textHex: string,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = jerseyHex;
  ctx.fillRect(0, 0, 256, 256);

  // Side accent stripes for athletic singlet feel
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 28, 256);
  ctx.fillRect(228, 0, 28, 256);

  // Collar band
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 256, 18);

  // Bib card in front/back
  if (numStr && numStr !== '0') {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(72, 74, 112, 82);
    ctx.strokeStyle = 'rgba(15,23,42,0.22)';
    ctx.lineWidth = 4;
    ctx.strokeRect(72, 74, 112, 82);

    ctx.fillStyle = '#0F172A';
    ctx.font = '800 56px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(numStr, 128, 116);
  } else {
    // Official shirt stripe
    ctx.fillStyle = textHex;
    ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('JURI', 128, 116);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTrackSurfaceTexture(
  dims: AtletikStadiumDims,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Rich weathered terracotta synthetic track (matte, low glare)
  ctx.fillStyle = '#9E422E';
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle alternating lane shades for visual clarity
  const laneH = c.height / dims.laneCount;
  for (let i = 0; i < dims.laneCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#A84833' : '#963D2A';
    ctx.fillRect(0, i * laneH, c.width, laneH);
  }

  // Fine rubberized track grain
  for (let i = 0; i < 16000; i++) {
    const x = Math.random() * c.width;
    const y = Math.random() * c.height;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,220,200,0.06)' : 'rgba(40,12,8,0.09)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Crisp lane divider lines (white)
  ctx.fillStyle = '#F1F5F9';
  for (let i = 0; i <= dims.laneCount; i++) {
    const y = i === dims.laneCount ? c.height - 5 : i * laneH;
    ctx.fillRect(0, y, c.width, i === 0 || i === dims.laneCount ? 6 : 3);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeGrassTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const stripes = 8;
  const sw = c.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3E7A38' : '#356B30';
    ctx.fillRect(i * sw, 0, sw, c.height);
  }
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * c.width;
    const y = Math.random() * c.height;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(210,245,190,0.06)' : 'rgba(18,45,16,0.08)';
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 3);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeSandTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#C9AC77';
  ctx.fillRect(0, 0, c.width, c.height);
  // Raked horizontal furrows
  for (let y = 8; y < c.height; y += 12) {
    ctx.fillStyle = 'rgba(120,86,42,0.16)';
    ctx.fillRect(0, y, c.width, 3);
    ctx.fillStyle = 'rgba(255,244,214,0.14)';
    ctx.fillRect(0, y + 3, c.width, 2);
  }
  for (let i = 0; i < 6000; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,248,220,0.12)' : 'rgba(110,75,35,0.12)';
    ctx.fillRect(Math.random() * c.width, Math.random() * c.height, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeLaneNumberDecal(num: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
  ctx.font = '800 84px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.save();
  ctx.translate(64, 64);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(String(num), 0, 0);
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCheckeredFinishTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const rows = 16;
  const rowH = c.height / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < 2; col++) {
      ctx.fillStyle = (r + col) % 2 === 0 ? '#F8FAFC' : '#0F172A';
      ctx.fillRect(col * 32, r * rowH, 32, rowH);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBannerTexture(text: string, bg: string, fg: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(0, 0, c.width, 10);
  ctx.fillRect(0, c.height - 10, c.width, 10);
  ctx.fillStyle = fg;
  ctx.font = '800 52px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, c.width / 2, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildStartingBlock(): THREE.Group {
  const g = new THREE.Group();
  const railMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.55 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.88, metalness: 0.05 });

  // Central metal rail
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.045, 0.1), railMat);
  rail.position.set(-0.42, 0.024, 0);
  rail.castShadow = true;
  rail.receiveShadow = true;
  g.add(rail);

  // Two angled foot pedals (front & back staggered)
  for (const [dx, dz] of [
    [-0.24, -0.14],
    [-0.56, 0.14],
  ]) {
    const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.15), padMat);
    pedal.position.set(dx, 0.08, dz);
    pedal.rotation.z = -0.52;
    pedal.castShadow = true;
    g.add(pedal);
  }
  return g;
}

function buildHurdle(): THREE.Group {
  const g = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.65 });
  const barMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 });

  const h = 0.88;
  const w = 1.02;

  for (const sz of [-w / 2, w / 2]) {
    // Base L-foot pointing backward (-X)
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.05), metalMat);
    foot.position.set(-0.18, 0.02, sz);
    foot.castShadow = true;
    g.add(foot);

    // Upright post
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.045, h, 0.045), metalMat);
    post.position.set(0, h / 2, sz);
    post.castShadow = true;
    g.add(post);
  }

  // Top crossbar with red edge stripes
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.09, w + 0.06), barMat);
  topBar.position.set(0, h - 0.03, 0);
  topBar.castShadow = true;
  g.add(topBar);

  for (const sz of [-0.36, 0.36]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.092, 0.14), stripeMat);
    stripe.position.set(0, h - 0.03, sz);
    g.add(stripe);
  }
  return g;
}

function buildOvalTrackShape(
  straightHalf: number,
  radius: number,
  segments = 48,
): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(-straightHalf, radius);
  shape.lineTo(straightHalf, radius);
  shape.absarc(straightHalf, 0, radius, Math.PI / 2, -Math.PI / 2, true);
  shape.lineTo(-straightHalf, -radius);
  shape.absarc(-straightHalf, 0, radius, -Math.PI / 2, Math.PI / 2, true);
  return shape;
}

function buildOvalPath(
  straightHalf: number,
  radius: number,
  segments = 48,
): THREE.Path {
  const path = new THREE.Path();
  path.moveTo(-straightHalf, radius);
  path.lineTo(straightHalf, radius);
  path.absarc(straightHalf, 0, radius, Math.PI / 2, -Math.PI / 2, true);
  path.lineTo(-straightHalf, -radius);
  path.absarc(-straightHalf, 0, radius, -Math.PI / 2, Math.PI / 2, true);
  void segments;
  return path;
}

function buildTreeCluster(x: number, z: number, scale: number, seed: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.92 });
  const leafColors = [0x2d5a27, 0x3b6e32, 0x264e22, 0x45793a];
  const leafMat = new THREE.MeshStandardMaterial({
    color: leafColors[seed % leafColors.length],
    roughness: 0.88,
  });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.28 * scale, 2.2 * scale, 7), trunkMat);
  trunk.position.y = 1.1 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  const canopy1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55 * scale, 1), leafMat);
  canopy1.position.set(0, 2.9 * scale, 0);
  canopy1.scale.set(1.05, 0.88, 1.0);
  canopy1.castShadow = true;
  g.add(canopy1);

  const canopy2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05 * scale, 1), leafMat);
  canopy2.position.set(0.6 * scale, 2.55 * scale, 0.4 * scale);
  canopy2.castShadow = true;
  g.add(canopy2);

  return g;
}

function buildBleacherStand(
  length: number,
  tiers: number,
  facingSign: number, // +1 faces +Z, -1 faces -Z
  withRoof: boolean,
): THREE.Group {
  const stand = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88 });
  const seatPalette = [0x1d4ed8, 0xea580c, 0x0284c7, 0xe2e8f0, 0x16a34a];
  const seatMats = seatPalette.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 }));

  const tierDepth = 1.15;
  const tierRise = 0.68;

  for (let t = 0; t < tiers; t++) {
    const h = (t + 1) * tierRise;
    const zPos = -facingSign * (t * tierDepth + tierDepth * 0.5);
    const step = new THREE.Mesh(new THREE.BoxGeometry(length, h, tierDepth), concreteMat);
    step.position.set(0, h / 2, zPos);
    step.castShadow = true;
    step.receiveShadow = true;
    stand.add(step);

    // Colorful seat strips & occasional spectator blocks
    const segCount = Math.floor(length / 5);
    for (let s = 0; s < segCount; s++) {
      const mat = seatMats[(s + t * 2) % seatMats.length];
      const bench = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.14, 0.45), mat);
      bench.position.set(-length / 2 + 2.5 + s * 5, h + 0.07, zPos + facingSign * 0.18);
      stand.add(bench);
    }
  }

  // Stylized spectator crowd using InstancedMesh for high FPS
  const maxCrowd = Math.floor(length / 1.45) * tiers;
  const crowdGeo = new THREE.CapsuleGeometry(0.19, 0.36, 4, 6);
  const crowdMat = new THREE.MeshStandardMaterial({ roughness: 0.82 });
  const crowdMesh = new THREE.InstancedMesh(crowdGeo, crowdMat, maxCrowd);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const crowdPalette = [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981, 0xf8fafc, 0x6366f1, 0xf97316, 0xec4899];

  let idx = 0;
  for (let t = 0; t < tiers; t++) {
    const h = (t + 1) * tierRise;
    const zPos = -facingSign * (t * tierDepth + tierDepth * 0.5);
    for (let x = -length / 2 + 1.1; x < length / 2 - 1.0 && idx < maxCrowd; x += 1.45) {
      if (Math.sin(x * 1.7 + t * 3.1) > -0.45) {
        dummy.position.set(x + Math.sin(idx) * 0.18, h + 0.42, zPos);
        dummy.rotation.set(0, facingSign > 0 ? 0 : Math.PI, 0);
        dummy.scale.set(1, 0.92 + ((idx * 7) % 10) * 0.015, 1);
        dummy.updateMatrix();
        crowdMesh.setMatrixAt(idx, dummy.matrix);
        color.setHex(crowdPalette[(idx * 3 + t) % crowdPalette.length]);
        crowdMesh.setColorAt(idx, color);
        idx++;
      }
    }
  }
  crowdMesh.count = idx;
  crowdMesh.instanceMatrix.needsUpdate = true;
  if (crowdMesh.instanceColor) crowdMesh.instanceColor.needsUpdate = true;
  stand.add(crowdMesh);

  if (withRoof) {
    const roofH = tiers * tierRise + 4.4;
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.55 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55, metalness: 0.25 });
    const roofZ = -facingSign * (tiers * tierDepth * 0.52);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(length + 2.4, 0.28, tiers * tierDepth + 3.2), roofMat);
    roof.position.set(0, roofH, roofZ);
    roof.rotation.x = facingSign * 0.12;
    roof.castShadow = true;
    stand.add(roof);

    for (let px = -length / 2 + 1.5; px <= length / 2 - 1.4; px += length / 5) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, roofH + 0.2, 8), pillarMat);
      p.position.set(px, roofH / 2, -facingSign * (tiers * tierDepth - 0.4));
      stand.add(p);
    }
  }

  return stand;
}

function buildFloodlightTower(x: number, z: number, lookAtX: number, lookAtZ: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.65 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 20, 8), poleMat);
  pole.position.y = 10;
  pole.castShadow = true;
  g.add(pole);

  const head = new THREE.Group();
  head.position.set(0, 20, 0);
  head.lookAt(lookAtX, 0, lookAtZ);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.2, 0.5), poleMat);
  head.add(frame);

  const panel = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 1.8), lampMat);
  panel.position.z = 0.27;
  head.add(panel);

  g.add(head);
  return g;
}

export function buildAthleticsStadium(
  dims: AtletikStadiumDims,
  maxAnisotropy: number,
): AtletikStadiumRefs {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  // 1. Expansive outdoor ground horizon extending smoothly into fog
  const outerGroundMat = new THREE.MeshStandardMaterial({ color: 0x3b6935, roughness: 0.96, metalness: 0 });
  const outerGround = new THREE.Mesh(new THREE.CircleGeometry(140, 64), outerGroundMat);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.05;
  outerGround.receiveShadow = true;
  group.add(outerGround);

  // Subtle earthen berm / stadium apron around the track
  const apronMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.92, metalness: 0 });
  const apronShape = buildOvalTrackShape(dims.straightHalf + 1.5, dims.outerRadius + 4.2);
  const apronGeo = new THREE.ShapeGeometry(apronShape, 48);
  const apron = new THREE.Mesh(apronGeo, apronMat);
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = -0.02;
  apron.receiveShadow = true;
  group.add(apron);

  // 2. Full 8-lane synthetic oval track (flat terracotta ring + detailed straightaway surface)
  const trackBaseMat = new THREE.MeshStandardMaterial({
    color: 0xa0422f,
    roughness: 0.86,
    metalness: 0.02,
  });
  const trackRingShape = buildOvalTrackShape(dims.straightHalf, dims.outerRadius);
  trackRingShape.holes.push(buildOvalPath(dims.straightHalf, dims.innerRadius));
  const trackRingGeo = new THREE.ShapeGeometry(trackRingShape, 56);
  const trackRing = new THREE.Mesh(trackRingGeo, trackBaseMat);
  trackRing.rotation.x = -Math.PI / 2;
  trackRing.position.y = 0.002;
  trackRing.receiveShadow = true;
  group.add(trackRing);

  // Curved lane divider white lines around the entire oval
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 });
  for (let i = 0; i <= dims.laneCount; i++) {
    const r = dims.innerRadius + i * dims.laneWidth;
    const pts: THREE.Vector3[] = [];
    const segs = 32;
    for (let s = 0; s <= segs; s++) {
      const a = Math.PI / 2 - (s / segs) * Math.PI;
      pts.push(new THREE.Vector3(dims.straightHalf + Math.cos(a) * r, 0.014, -Math.sin(a) * r));
    }
    for (let s = 0; s <= segs; s++) {
      const a = -Math.PI / 2 - (s / segs) * Math.PI;
      pts.push(new THREE.Vector3(-dims.straightHalf + Math.cos(a) * r, 0.014, -Math.sin(a) * r));
    }
    pts.push(pts[0].clone());
    const curveGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const loop = new THREE.Line(curveGeo, new THREE.LineBasicMaterial({ color: 0xf1f5f9 }));
    group.add(loop);
  }

  // Crisp textured straightaway (foreground z > 0)
  const straightLen = dims.straightHalf * 2;
  const straightW = dims.outerRadius - dims.innerRadius;
  const trackTex = makeTrackSurfaceTexture(dims, maxAnisotropy);
  disposables.push(trackTex);
  const straightMat = new THREE.MeshStandardMaterial({
    map: trackTex,
    roughness: 0.85,
    metalness: 0.02,
  });
  const straightZ = dims.innerRadius + straightW / 2;
  const straightFg = new THREE.Mesh(new THREE.PlaneGeometry(straightLen, straightW), straightMat);
  straightFg.rotation.x = -Math.PI / 2;
  straightFg.position.set(0, 0.006, straightZ);
  straightFg.receiveShadow = true;
  group.add(straightFg);

  const straightBg = new THREE.Mesh(new THREE.PlaneGeometry(straightLen, straightW), straightMat);
  straightBg.rotation.x = -Math.PI / 2;
  straightBg.position.set(0, 0.006, -straightZ);
  straightBg.receiveShadow = true;
  group.add(straightBg);

  // Lane numbers painted near start line & finish line
  for (let lane = 1; lane <= dims.laneCount; lane++) {
    const tex = makeLaneNumberDecal(lane);
    disposables.push(tex);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
    const z = getLaneCenterZ(lane, dims);
    const decalStart = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), mat);
    decalStart.rotation.x = -Math.PI / 2;
    decalStart.position.set(dims.startX - 1.35, 0.016, z);
    group.add(decalStart);

    const decalFinish = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), mat);
    decalFinish.rotation.x = -Math.PI / 2;
    decalFinish.position.set(dims.finishX + 1.35, 0.016, z);
    group.add(decalFinish);
  }

  // Start line (white) & Finish line (checkered white/black)
  const startLine = new THREE.Mesh(new THREE.PlaneGeometry(0.22, straightW), lineMat);
  startLine.rotation.x = -Math.PI / 2;
  startLine.position.set(dims.startX, 0.015, straightZ);
  group.add(startLine);

  const checkTex = makeCheckeredFinishTexture();
  disposables.push(checkTex);
  const finishLine = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, straightW),
    new THREE.MeshBasicMaterial({ map: checkTex }),
  );
  finishLine.rotation.x = -Math.PI / 2;
  finishLine.position.set(dims.finishX, 0.016, straightZ);
  group.add(finishLine);

  // Relay Exchange Zone (yellow painted strips & borders between relayZoneStart and relayZoneEnd)
  const relayZoneMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const relayZoneLen = dims.relayZoneEnd - dims.relayZoneStart;
  const relayZonePatch = new THREE.Mesh(new THREE.PlaneGeometry(relayZoneLen, straightW), relayZoneMat);
  relayZonePatch.rotation.x = -Math.PI / 2;
  relayZonePatch.position.set((dims.relayZoneStart + dims.relayZoneEnd) / 2, 0.012, straightZ);
  group.add(relayZonePatch);

  const yellowLineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  for (const zx of [dims.relayZoneStart, dims.relayZoneEnd]) {
    const yl = new THREE.Mesh(new THREE.PlaneGeometry(0.18, straightW), yellowLineMat);
    yl.rotation.x = -Math.PI / 2;
    yl.position.set(zx, 0.017, straightZ);
    group.add(yl);
  }

  // 3. Lush grass infield oval
  const grassTex = makeGrassTexture(maxAnisotropy);
  disposables.push(grassTex);
  const grassMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    roughness: 0.94,
    metalness: 0,
  });
  const infieldShape = buildOvalTrackShape(dims.straightHalf, dims.innerRadius - 0.1);
  const infieldGeo = new THREE.ShapeGeometry(infieldShape, 48);
  const infield = new THREE.Mesh(infieldGeo, grassMat);
  infield.rotation.x = -Math.PI / 2;
  infield.position.y = 0.008;
  infield.receiveShadow = true;
  group.add(infield);

  // Low white inner curb lip
  const curbGeo = new THREE.TorusGeometry(0.08, 0.06, 6, 8);
  void curbGeo;
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 });
  for (const cz of [dims.innerRadius - 0.05, -dims.innerRadius + 0.05]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(straightLen, 0.09, 0.16), curbMat);
    curb.position.set(0, 0.045, cz);
    curb.receiveShadow = true;
    group.add(curb);
  }

  // 4. LONG JUMP (Lompat Jauh) Runway, Takeoff Board, Red Foul Indicator & Sandpit
  const ljRunwayLen = dims.ljBoardX - dims.ljRunwayStart;
  const ljRunway = new THREE.Mesh(
    new THREE.PlaneGeometry(ljRunwayLen + 1.0, 1.35),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.84 }),
  );
  ljRunway.rotation.x = -Math.PI / 2;
  ljRunway.position.set(dims.ljRunwayStart + ljRunwayLen / 2, 0.015, dims.ljZ);
  ljRunway.receiveShadow = true;
  group.add(ljRunway);

  // White side rails on runway
  for (const dz of [-0.66, 0.66]) {
    const rl = new THREE.Mesh(new THREE.PlaneGeometry(ljRunwayLen + 1.0, 0.06), lineMat);
    rl.rotation.x = -Math.PI / 2;
    rl.position.set(dims.ljRunwayStart + ljRunwayLen / 2, 0.019, dims.ljZ + dz);
    group.add(rl);
  }

  // Takeoff board (white wood) + red plasticine foul strip
  const whiteBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.04, 1.35),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.62 }),
  );
  whiteBoard.position.set(dims.ljBoardX, 0.022, dims.ljZ);
  whiteBoard.receiveShadow = true;
  group.add(whiteBoard);

  const foulStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.042, 1.35),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.58 }),
  );
  foulStrip.position.set(dims.ljBoardX + 0.24, 0.023, dims.ljZ);
  group.add(foulStrip);

  // Raked Sandpit with concrete rim
  const pitLen = dims.ljPitEndX - dims.ljPitStartX;
  const pitW = 3.0;
  const pitCenterX = (dims.ljPitStartX + dims.ljPitEndX) / 2;

  const sandTex = makeSandTexture(maxAnisotropy);
  disposables.push(sandTex);
  const sandPit = new THREE.Mesh(
    new THREE.BoxGeometry(pitLen, 0.08, pitW),
    new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.96 }),
  );
  sandPit.position.set(pitCenterX, 0.02, dims.ljZ);
  sandPit.receiveShadow = true;
  group.add(sandPit);

  // Concrete rim around sandpit
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.78 });
  for (const dz of [-pitW / 2 - 0.1, pitW / 2 + 0.1]) {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(pitLen + 0.4, 0.12, 0.2), rimMat);
    rim.position.set(pitCenterX, 0.06, dims.ljZ + dz);
    rim.receiveShadow = true;
    group.add(rim);
  }
  for (const dx of [dims.ljPitStartX - 0.1, dims.ljPitEndX + 0.1]) {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, pitW + 0.4), rimMat);
    rim.position.set(dx, 0.06, dims.ljZ);
    rim.receiveShadow = true;
    group.add(rim);
  }

  // Distance marker flag beside sandpit (turns red on foul!)
  const flagPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 1.35, 8),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 }),
  );
  flagPole.position.set(dims.ljBoardX + 0.4, 0.67, dims.ljZ - 1.55);
  group.add(flagPole);

  const foulFlagMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.6,
    side: THREE.DoubleSide,
  });
  const foulFlag = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.34), foulFlagMat);
  foulFlag.position.set(dims.ljBoardX + 0.68, 1.15, dims.ljZ - 1.55);
  group.add(foulFlag);

  const sandMarker = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.26, 10),
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 }),
  );
  sandMarker.position.set(dims.ljPitStartX + 4.4, 0.15, dims.ljZ);
  sandMarker.visible = false;
  group.add(sandMarker);

  // 5. SHOT PUT (Tolak Peluru) Concrete Ring, Stop Board & 34.92° Sector
  const spRingMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.88 });
  const spRing = new THREE.Mesh(new THREE.CylinderGeometry(dims.spCircleRadius, dims.spCircleRadius, 0.04, 32), spRingMat);
  spRing.position.set(dims.spCircleX, 0.02, dims.spCircleZ);
  spRing.receiveShadow = true;
  group.add(spRing);

  const spBorder = new THREE.Mesh(
    new THREE.RingGeometry(dims.spCircleRadius - 0.05, dims.spCircleRadius + 0.05, 36),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide }),
  );
  spBorder.rotation.x = -Math.PI / 2;
  spBorder.position.set(dims.spCircleX, 0.045, dims.spCircleZ);
  group.add(spBorder);

  // Curved white wooden stop board facing +X
  const stopBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.16, 1.05),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.62 }),
  );
  stopBoard.position.set(dims.spCircleX + dims.spCircleRadius - 0.03, 0.08, dims.spCircleZ);
  stopBoard.castShadow = true;
  group.add(stopBoard);

  // 34.92° white landing sector rays
  const halfAngle = dims.spSectorAngleRad / 2;
  const sectorLen = 19.0;
  for (const sign of [-1, 1]) {
    const a = sign * halfAngle;
    const pts = [
      new THREE.Vector3(dims.spCircleX, 0.022, dims.spCircleZ),
      new THREE.Vector3(
        dims.spCircleX + Math.cos(a) * sectorLen,
        0.022,
        dims.spCircleZ + Math.sin(a) * sectorLen,
      ),
    ];
    const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
    group.add(new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xf8fafc })));
  }

  // Distance arcs inside shot put sector (8 m, 12 m, 16 m)
  for (const dist of [8, 12, 16]) {
    const arcPts: THREE.Vector3[] = [];
    for (let s = 0; s <= 16; s++) {
      const a = -halfAngle + (s / 16) * dims.spSectorAngleRad;
      arcPts.push(
        new THREE.Vector3(
          dims.spCircleX + Math.cos(a) * dist,
          0.022,
          dims.spCircleZ + Math.sin(a) * dist,
        ),
      );
    }
    group.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(arcPts),
        new THREE.LineBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.68 }),
      ),
    );
  }

  const shotMarker = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.36, 10),
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.45 }),
  );
  shotMarker.position.set(dims.spCircleX + 12.2, 0.18, dims.spCircleZ);
  shotMarker.visible = false;
  group.add(shotMarker);

  // 6. Finish Line Arch + Live Digital Timer Display
  const archMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.42, metalness: 0.6 });
  const archH = 5.4;
  for (const az of [dims.innerRadius - 0.55, dims.outerRadius + 0.55]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, archH, 0.42), archMat);
    post.position.set(dims.finishX, archH / 2, az);
    post.castShadow = true;
    group.add(post);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.85, straightW + 1.5), archMat);
  beam.position.set(dims.finishX, archH + 0.18, straightZ);
  beam.castShadow = true;
  group.add(beam);

  const finishBannerTex = makeBannerTexture('GARIS FINIS · STADION ATLETIK', '#0F172A', '#38BDF8');
  disposables.push(finishBannerTex);
  const finishBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(straightW + 0.8, 0.72),
    new THREE.MeshBasicMaterial({ map: finishBannerTex, side: THREE.DoubleSide }),
  );
  finishBanner.rotation.y = -Math.PI / 2;
  finishBanner.position.set(dims.finishX - 0.3, archH + 0.18, straightZ);
  group.add(finishBanner);

  // Digital Timer Screen beside Finish Arch
  const timerCanvas = document.createElement('canvas');
  timerCanvas.width = 512;
  timerCanvas.height = 192;
  const timerTexture = new THREE.CanvasTexture(timerCanvas);
  timerTexture.colorSpace = THREE.SRGBColorSpace;
  disposables.push(timerTexture);
  const timerSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: timerTexture, depthTest: true }));
  timerSprite.position.set(dims.finishX, archH + 1.65, straightZ);
  timerSprite.scale.set(5.4, 2.0, 1);
  group.add(timerSprite);

  const updateTimer = (seconds: number, label: string, statusColor = '#38BDF8') => {
    const ctx = timerCanvas.getContext('2d')!;
    ctx.clearRect(0, 0, 512, 192);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.strokeStyle = statusColor;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(8, 8, 496, 176, 20);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label.toUpperCase(), 256, 54);

    ctx.fillStyle = statusColor;
    ctx.font = '800 84px "Plus Jakarta Sans", monospace';
    ctx.fillText(`${seconds.toFixed(2)}s`, 256, 128);
    timerTexture.needsUpdate = true;
  };
  updateTimer(0, 'SIAP START', '#38BDF8');

  // Breakable Finish Tape (two halves anchored at posts on lane 1..8)
  const tapeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.55, side: THREE.DoubleSide });
  const tapeHalfLen = straightW / 2;
  const finishTapeLeft = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, tapeHalfLen), tapeMat);
  finishTapeLeft.position.set(dims.finishX, 1.16, dims.innerRadius + tapeHalfLen / 2);
  group.add(finishTapeLeft);

  const finishTapeRight = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, tapeHalfLen), tapeMat);
  finishTapeRight.position.set(dims.finishX, 1.16, dims.outerRadius - tapeHalfLen / 2);
  group.add(finishTapeRight);

  // 7. Starting Blocks on lanes 2..6
  const startingBlocks: THREE.Group[] = [];
  for (const lane of [2, 3, 4, 5, 6]) {
    const blk = buildStartingBlock();
    blk.position.set(dims.startX - 0.18, 0.008, getLaneCenterZ(lane, dims));
    group.add(blk);
    startingBlocks.push(blk);
  }

  // 8. Hurdles placed along Lane 6
  const hurdles: THREE.Group[] = [];
  const lane6Z = getLaneCenterZ(6, dims);
  for (const hx of [-13.5, -5.0, 3.5, 12.0, 19.5]) {
    const hurdle = buildHurdle();
    hurdle.position.set(hx, 0.008, lane6Z);
    group.add(hurdle);
    hurdles.push(hurdle);
  }

  // 8b. FORMULA 1 (Kids' Athletics) Arena Props Overlay (matras guling, 3 mini hurdles, 6 slalom cones, corner flags, exchange zone)
  const f1Group = new THREE.Group();
  const f1Lower = dims.f1LowerZ;
  const f1Upper = dims.f1UpperZ;
  const f1MidZ = (f1Lower + f1Upper) / 2;

  // Dashed/crisp yellow loop guide path matching exact runner trajectory (including zig-zag slalom!)
  const slalomCurve = buildF1SlalomCurve(dims);
  const slalomPts = slalomCurve.getPoints(96);
  const f1OutgoingPts: THREE.Vector3[] = [
    new THREE.Vector3(dims.f1LeftX, 0.025, f1Lower),
    new THREE.Vector3(dims.f1RightX - 1.2, 0.025, f1Lower),
  ];
  // Right corner arc
  for (let s = 1; s <= 12; s++) {
    const u = s / 12;
    const ang = Math.PI / 2 - u * Math.PI;
    f1OutgoingPts.push(
      new THREE.Vector3(
        dims.f1RightX - 1.2 + Math.cos(ang) * 3.1,
        0.025,
        f1MidZ + Math.sin(ang) * ((f1Lower - f1Upper) / 2),
      ),
    );
  }
  const f1ReturnBendPts: THREE.Vector3[] = [];
  for (let s = 1; s <= 12; s++) {
    const u = s / 12;
    const ang = -Math.PI / 2 - u * Math.PI;
    f1ReturnBendPts.push(
      new THREE.Vector3(
        dims.f1LeftX + 1.2 + Math.cos(ang) * 3.1,
        0.025,
        f1MidZ + Math.sin(ang) * ((f1Lower - f1Upper) / 2),
      ),
    );
  }
  const f1PathPts = [...f1OutgoingPts, ...slalomPts, ...f1ReturnBendPts];
  f1Group.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(f1PathPts),
      new THREE.LineBasicMaterial({ color: 0xfde047 }),
    ),
  );
  // Subtle zig-zag lane ribbon under the slalom weave so pupils immediately see the weave!
  const slalomRibbonPts = slalomCurve.getPoints(96);
  const ribbonMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  for (let i = 0; i < slalomRibbonPts.length - 1; i++) {
    const a = slalomRibbonPts[i];
    const b = slalomRibbonPts[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const segLen = Math.hypot(dx, dz);
    if (segLen < 0.01) continue;
    const seg = new THREE.Mesh(new THREE.PlaneGeometry(segLen + 0.04, 0.22), ribbonMat);
    seg.rotation.x = -Math.PI / 2;
    seg.rotation.z = -Math.atan2(dz, dx);
    seg.position.set((a.x + b.x) / 2, 0.028, (a.z + b.z) / 2);
    f1Group.add(seg);
  }

  // Yellow Exchange / Start Zone for Relay Ring
  const f1ZoneLen = dims.f1ZoneEndX - dims.f1ZoneStartX;
  const f1ZonePatch = new THREE.Mesh(
    new THREE.PlaneGeometry(f1ZoneLen, 2.2),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.36, depthWrite: false }),
  );
  f1ZonePatch.rotation.x = -Math.PI / 2;
  f1ZonePatch.position.set((dims.f1ZoneStartX + dims.f1ZoneEndX) / 2, 0.022, f1Lower);
  f1Group.add(f1ZonePatch);

  // Blue tumbling mat (Matras Guling Depan 2×1 m)
  const matMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.08, 1.35),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.72 }),
  );
  matMesh.position.set(dims.f1MatX, 0.045, f1Lower);
  matMesh.castShadow = true;
  matMesh.receiveShadow = true;
  f1Group.add(matMesh);

  const matStripe = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.084, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.68 }),
  );
  matStripe.position.set(dims.f1MatX, 0.046, f1Lower);
  f1Group.add(matStripe);

  // 3 Low Mini Hurdles (height 48 cm) for F1
  const miniBarMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
  const miniLegMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42 });
  for (const hx of dims.f1HurdleXs) {
    const mh = new THREE.Group();
    mh.position.set(hx, 0.01, f1Lower);
    for (const dz of [-0.52, 0.52]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.035, 0.05), miniLegMat);
      foot.position.set(0, 0.018, dz);
      mh.add(foot);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.48, 8), miniLegMat);
      post.position.set(0, 0.24, dz);
      post.castShadow = true;
      mh.add(post);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.12, 10), miniBarMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(0, 0.48, 0);
    bar.castShadow = true;
    mh.add(bar);
    f1Group.add(mh);
  }

  // 6 Zig-Zag Slalom Cones + Poles aligned strictly along centerline f1Upper so the weave around each pole is unmistakable!
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.48 });
  const coneBaseMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
  dims.f1SlalomXs.forEach((sx) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 0.56), coneBaseMat);
    base.position.set(sx, 0.02, f1Upper);
    f1Group.add(base);

    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.52, 12), coneMat);
    cone.position.set(sx, 0.28, f1Upper);
    cone.castShadow = true;
    f1Group.add(cone);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.28, 8), poleMat);
    pole.position.set(sx, 0.66, f1Upper);
    pole.castShadow = true;
    f1Group.add(pole);
  });

  // 4 Bright Corner Bend Flags
  const cornerFlagMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.5,
    side: THREE.DoubleSide,
  });
  const cornerPoleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 });
  for (const [fx, fz] of [
    [dims.f1RightX, f1Lower - 0.8],
    [dims.f1RightX, f1Upper + 0.8],
    [dims.f1LeftX, f1Upper + 0.8],
    [dims.f1LeftX, f1Lower - 0.8],
  ]) {
    const cp = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.45, 8), cornerPoleMat);
    cp.position.set(fx, 0.72, fz);
    cp.castShadow = true;
    f1Group.add(cp);
    const cf = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.28), cornerFlagMat);
    cf.position.set(fx + 0.22, 1.28, fz);
    f1Group.add(cf);
  }
  f1Group.visible = false;
  group.add(f1Group);

  // 9. Bleachers / Grandstands (Main North Canopy Stand & South Open Stand)
  const backStand = buildBleacherStand(56, 6, 1, true);
  backStand.position.set(0, 0, -(dims.outerRadius + 4.8));
  group.add(backStand);

  const frontStand = buildBleacherStand(36, 3, -1, false);
  frontStand.position.set(-4, 0, dims.outerRadius + 6.2);
  group.add(frontStand);

  // School branding boards along back curb
  const kkgBannerTex = makeBannerTexture('KKG PJOK KEC. SUKOMORO · STADION ATLETIK DIGITAL', '#1E3A8A', '#FDE047');
  disposables.push(kkgBannerTex);
  const kkgBoard = new THREE.Mesh(
    new THREE.BoxGeometry(26, 1.15, 0.18),
    new THREE.MeshStandardMaterial({ map: kkgBannerTex, roughness: 0.5 }),
  );
  kkgBoard.position.set(0, 0.58, -(dims.outerRadius + 2.4));
  group.add(kkgBoard);
  const occludables: OccludableItem[] = [
    {
      object: kkgBoard,
      pos: new THREE.Vector3(0, 0.58, -(dims.outerRadius + 2.4)),
      outwardNormal: new THREE.Vector3(0, 0, -1),
      margin: -0.3,
    },
  ];

  // 10. Stadium Floodlight Towers (4 corners)
  const towerPositions: Array<[number, number]> = [
    [-38, -28],
    [38, -28],
    [-38, 28],
    [38, 28],
  ];
  for (const [tx, tz] of towerPositions) {
    group.add(buildFloodlightTower(tx, tz, 0, 0));
  }

  // 11. Perimeter Trees & Distant Landscape Berms (prevents floating box void!)
  const treeAngles = 28;
  for (let i = 0; i < treeAngles; i++) {
    const a = (i / treeAngles) * Math.PI * 2;
    const rx = 56 + (i % 3) * 5;
    const rz = 36 + (i % 2) * 5;
    const tx = Math.cos(a) * rx;
    const tz = Math.sin(a) * rz;
    group.add(buildTreeCluster(tx, tz, 1.15 + (i % 4) * 0.25, i));
  }

  // Subtle ambient animation hooks
  const setFinishTapeBroken = (broken: boolean, progress = 1) => {
    if (!broken) {
      finishTapeLeft.position.set(dims.finishX, 1.16, dims.innerRadius + tapeHalfLen / 2);
      finishTapeLeft.rotation.set(0, 0, 0);
      finishTapeRight.position.set(dims.finishX, 1.16, dims.outerRadius - tapeHalfLen / 2);
      finishTapeRight.rotation.set(0, 0, 0);
      return;
    }
    const p = Math.min(1, Math.max(0, progress));
    finishTapeLeft.position.set(dims.finishX + p * 0.85, 1.16 - p * 0.35, dims.innerRadius + tapeHalfLen * 0.38);
    finishTapeLeft.rotation.set(p * 0.35, -p * 0.9, p * 0.15);
    finishTapeRight.position.set(dims.finishX + p * 0.85, 1.16 - p * 0.35, dims.outerRadius - tapeHalfLen * 0.38);
    finishTapeRight.rotation.set(-p * 0.35, p * 0.9, p * 0.15);
  };

  const setHurdlesVisible = (visible: boolean) => {
    for (const h of hurdles) h.visible = visible;
  };

  const setF1Visible = (visible: boolean) => {
    f1Group.visible = visible;
  };

  const setFoulFlagColor = (hex: number) => {
    foulFlagMat.color.setHex(hex);
  };

  const updateAmbient = (elapsed: number, cheerEnergy: number) => {
    foulFlag.rotation.y = Math.sin(elapsed * (2.6 + cheerEnergy * 2)) * 0.18;
  };

  const dispose = () => {
    for (const d of disposables) d.dispose();
  };

  const updateOcclusion = (cameraPos: THREE.Vector3) => {
    updatePerimeterVisibility(occludables, cameraPos);
  };

  return {
    group,
    finishTapeLeft,
    finishTapeRight,
    startingBlocks,
    hurdles,
    timerSprite,
    timerCanvas,
    timerTexture,
    foulFlag,
    foulFlagMat,
    sandMarker,
    shotMarker,
    f1Group,
    updateTimer,
    setFinishTapeBroken,
    setHurdlesVisible,
    setF1Visible,
    setFoulFlagColor,
    updateAmbient,
    updateOcclusion,
    dispose,
  };
}

function drawBadgeCanvas(canvas: HTMLCanvasElement, player: AtletikPlayerData): void {
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const role = ATHLETICS_ROLE_MAP[player.role];
  const bg = player.team === 'blue' ? 'rgba(15,23,42,0.88)' : player.team === 'orange' ? 'rgba(67,20,7,0.88)' : 'rgba(6,78,59,0.9)';
  const accent = player.team === 'blue' ? '#38BDF8' : player.team === 'orange' ? '#FB923C' : '#34D399';

  ctx.fillStyle = bg;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(10, 10, canvas.width - 20, canvas.height - 20, 26);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.font = '800 28px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(player.role === 'STR' ? 'JURI' : `${role.shortName.toUpperCase()} #${player.number}`, canvas.width / 2, 46);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(player.name.split(' ')[0], canvas.width / 2, 86);
}

function makeBadgeSprite(player: AtletikPlayerData): {
  sprite: THREE.Sprite;
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 128;
  drawBadgeCanvas(canvas, player);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: true }));
  sprite.scale.set(1.38, 0.54, 1);
  sprite.position.set(0, 2.38, 0);
  sprite.renderOrder = 6;
  return { sprite, canvas, texture };
}

function buildLeg(
  side: -1 | 1,
  skinMat: THREE.Material,
  shortsMat: THREE.Material,
  sockMat: THREE.Material,
  shoeMat: THREE.Material,
  soleMat: THREE.Material,
): { hip: THREE.Group; knee: THREE.Group } {
  const hip = new THREE.Group();
  hip.position.set(side * 0.11, 0.9, 0);

  const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.28, 5, 8), shortsMat);
  thigh.position.y = -0.2;
  thigh.castShadow = true;
  hip.add(thigh);

  const knee = new THREE.Group();
  knee.position.set(0, -0.42, 0);
  hip.add(knee);

  const calfSkin = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.22, 5, 8), skinMat);
  calfSkin.position.y = -0.14;
  calfSkin.castShadow = true;
  knee.add(calfSkin);

  const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.056, 0.18, 8), sockMat);
  sock.position.y = -0.32;
  knee.add(sock);

  // Track spike shoe
  const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.085, 0.24), shoeMat);
  shoe.position.set(0, -0.43, 0.05);
  shoe.castShadow = true;
  knee.add(shoe);

  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.024, 0.25), soleMat);
  sole.position.set(0, -0.475, 0.05);
  knee.add(sole);

  return { hip, knee };
}

function buildArm(
  side: -1 | 1,
  skinMat: THREE.Material,
  bandMat: THREE.Material,
): { shoulder: THREE.Group; forearm: THREE.Group } {
  const shoulder = new THREE.Group();
  shoulder.position.set(side * 0.25, 0.48, 0);

  const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.19, 5, 8), skinMat);
  upper.position.y = -0.13;
  upper.castShadow = true;
  shoulder.add(upper);

  const forearm = new THREE.Group();
  forearm.position.set(0, -0.27, 0);
  shoulder.add(forearm);

  const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.18, 5, 8), skinMat);
  lower.position.y = -0.12;
  lower.castShadow = true;
  forearm.add(lower);

  const wristBand = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.045, 8), bandMat);
  wristBand.position.y = -0.21;
  forearm.add(wristBand);

  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), skinMat);
  hand.position.y = -0.26;
  forearm.add(hand);

  return { shoulder, forearm };
}

export function buildAtletikAthlete(
  player: AtletikPlayerData,
  shadowTex: THREE.CanvasTexture,
): AtletikAthleteRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const isBlue = player.team === 'blue';
  const isOfficial = player.team === 'official';
  const jerseyHex = isOfficial ? '#047857' : isBlue ? '#1D4ED8' : '#EA580C';
  const accentHex = isOfficial ? '#A7F3D0' : isBlue ? '#38BDF8' : '#FDE047';
  const ringHex = isOfficial ? 0x10b981 : isBlue ? 0x38bdf8 : 0xf97316;

  const skinColor = SKIN_TONES[Math.abs(player.number + player.name.length) % SKIN_TONES.length];
  const hairColor = HAIR_COLORS[Math.abs(player.number * 3 + player.name.length) % HAIR_COLORS.length];

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.68 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.85 });
  const shortsMat = new THREE.MeshStandardMaterial({
    color: isOfficial ? 0x0f172a : isBlue ? 0x1e3a8a : 0x7c2d12,
    roughness: 0.78,
  });
  const sockMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: isOfficial ? 0x1e293b : isBlue ? 0x0ea5e9 : 0xfacc15,
    roughness: 0.5,
  });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
  const bandMat = new THREE.MeshStandardMaterial({ color: ringHex, roughness: 0.55 });

  const jerseyTex = makeJerseyTexture(jerseyHex, accentHex, String(player.number), '#FFFFFF');
  const torsoMat = new THREE.MeshStandardMaterial({ map: jerseyTex, roughness: 0.68 });

  // Torso pivot sits at hip height (0.9)
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.9, 0);
  bodyPivot.add(torsoPivot);

  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.22), shortsMat);
  pelvis.position.y = 0.04;
  pelvis.castShadow = true;
  torsoPivot.add(pelvis);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.48, 0.24), torsoMat);
  chest.position.y = 0.31;
  chest.castShadow = true;
  torsoPivot.add(chest);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.6, 0);
  torsoPivot.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.072, 0.1, 8), skinMat);
  neck.position.y = 0.03;
  headPivot.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), skinMat);
  head.position.y = 0.18;
  head.castShadow = true;
  headPivot.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.152, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  hair.position.set(0, 0.195, -0.015);
  headPivot.add(hair);

  // Subtle headband for visual sportiness
  if (!isOfficial && player.number % 2 === 1) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.146, 0.015, 6, 16), bandMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.22;
    headPivot.add(band);
  }

  const leftLeg = buildLeg(-1, skinMat, shortsMat, sockMat, shoeMat, soleMat);
  const rightLeg = buildLeg(1, skinMat, shortsMat, sockMat, shoeMat, soleMat);
  bodyPivot.add(leftLeg.hip, rightLeg.hip);

  const leftArm = buildArm(-1, skinMat, bandMat);
  const rightArm = buildArm(1, skinMat, bandMat);
  torsoPivot.add(leftArm.shoulder, rightArm.shoulder);

  // Ground contact shadow + selection ring
  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 1.1),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.72 }),
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.025;
  group.add(shadowMesh);

  const highlightRing = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.54, 28),
    new THREE.MeshBasicMaterial({ color: ringHex, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }),
  );
  highlightRing.rotation.x = -Math.PI / 2;
  highlightRing.position.y = 0.03;
  group.add(highlightRing);

  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 2.0, 10),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  hitMesh.position.y = 1.0;
  hitMesh.userData.athleteId = player.id;
  group.add(hitMesh);

  const { sprite: badgeSprite, canvas: badgeCanvas, texture: badgeTexture } = makeBadgeSprite(player);
  group.add(badgeSprite);

  return {
    id: player.id,
    team: player.team,
    group,
    bodyPivot,
    torsoPivot,
    headPivot,
    leftArmPivot: leftArm.shoulder,
    rightArmPivot: rightArm.shoulder,
    leftForearmPivot: leftArm.forearm,
    rightForearmPivot: rightArm.forearm,
    leftLegPivot: leftLeg.hip,
    rightLegPivot: rightLeg.hip,
    leftKneePivot: leftLeg.knee,
    rightKneePivot: rightLeg.knee,
    highlightRing,
    badgeSprite,
    badgeCanvas,
    badgeTexture,
    hitMesh,
    shadowMesh,
    torsoMat,
    baseColor: new THREE.Color(jerseyHex),
    ringOrigHex: ringHex,
  };
}

export function refreshAtletikBadge(rig: AtletikAthleteRig, player: AtletikPlayerData): void {
  drawBadgeCanvas(rig.badgeCanvas, player);
  rig.badgeTexture.needsUpdate = true;
}

export function buildF1SlalomCurve(dims: AtletikStadiumDims): THREE.CatmullRomCurve3 {
  const upperZ = dims.f1UpperZ;
  const entryX = dims.f1RightX - 1.2;
  const exitX = dims.f1LeftX + 1.2;
  const amp = 1.48; // unmistakable left-right zig-zag clearance around every cone!
  const pts: THREE.Vector3[] = [
    new THREE.Vector3(entryX, 0.03, upperZ),
  ];
  // Lead-in swing before first cone
  const firstX = dims.f1SlalomXs[0];
  pts.push(new THREE.Vector3((entryX + firstX) / 2, 0.03, upperZ - amp * 0.62));
  dims.f1SlalomXs.forEach((sx, i) => {
    const side = i % 2 === 0 ? 1 : -1;
    pts.push(new THREE.Vector3(sx, 0.03, upperZ + side * amp));
  });
  const lastX = dims.f1SlalomXs[dims.f1SlalomXs.length - 1];
  const lastSide = (dims.f1SlalomXs.length - 1) % 2 === 0 ? 1 : -1;
  pts.push(new THREE.Vector3((lastX + exitX) / 2, 0.03, upperZ - lastSide * amp * 0.55));
  pts.push(new THREE.Vector3(exitX, 0.03, upperZ));
  return new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.45);
}

function makeLabelSprite(text: string, subText?: string, accent = 'rgba(56, 189, 248, 0.92)'): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 460;
  c.height = subText ? 112 : 84;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(6, 6, c.width - 12, c.height - 12, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '800 28px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, c.width / 2, subText ? 39 : c.height / 2 + 1);

  if (subText) {
    ctx.fillStyle = accent;
    ctx.font = '700 21px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(subText, c.width / 2, 78);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true }));
  sp.scale.set(subText ? 3.55 : 3.05, subText ? 0.86 : 0.56, 1);
  sp.renderOrder = 4;
  return sp;
}

function addDimensionMarker(
  group: THREE.Group,
  label: THREE.Sprite,
  signX: number,
  signY: number,
  signZ: number,
  anchorX: number,
  anchorZ: number,
  hex = 0x38bdf8,
): void {
  label.position.set(signX, signY, signZ);
  group.add(label);
  const stemPts = [
    new THREE.Vector3(anchorX, 0.04, anchorZ),
    new THREE.Vector3(signX, signY - 0.34, signZ),
  ];
  group.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(stemPts),
      new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0.72 }),
    ),
  );
}

export function buildAthleticsDimensionOverlay(dims: AtletikStadiumDims): THREE.Group {
  const g = new THREE.Group();

  const straightLineMat = new THREE.LineBasicMaterial({ color: 0x38bdf8 });
  const zLine = dims.outerRadius + 1.2;
  g.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(dims.startX, 0.08, zLine),
        new THREE.Vector3(dims.finishX, 0.08, zLine),
      ]),
      straightLineMat,
    ),
  );
  // All dimension signs sit cleanly OUTSIDE the running/jumping/throwing path so they never cover athletes!
  addDimensionMarker(
    g,
    makeLabelSprite('Sprint 100 m · 8 Jalur', 'Oval 400 m · 1,22 m/jalur', '#38BDF8'),
    0,
    0.76,
    zLine + 1.35,
    0,
    zLine,
    0x38bdf8,
  );

  addDimensionMarker(
    g,
    makeLabelSprite('Zona Estafet 30 m', 'Oper wajib di area kuning', '#FACC15'),
    0,
    0.74,
    dims.innerRadius - 1.75,
    0,
    dims.innerRadius,
    0xfacc15,
  );

  const ljMidX = (dims.ljPitStartX + dims.ljPitEndX) / 2;
  addDimensionMarker(
    g,
    makeLabelSprite('Bak Lompat Jauh 9 × 2,75 m', 'Papan tolak 20 cm · Plastisin 10 cm', '#FB923C'),
    ljMidX,
    0.72,
    dims.ljZ - 2.65,
    ljMidX,
    dims.ljZ - 1.6,
    0xfb923c,
  );

  addDimensionMarker(
    g,
    makeLabelSprite('Tolak Peluru Ø 2,135 m', 'Sektor 34,92° · Dorong dari leher', '#FBBF24'),
    dims.spCircleX + 2.2,
    0.74,
    dims.spCircleZ - 3.35,
    dims.spCircleX,
    dims.spCircleZ - 1.1,
    0xfbbf24,
  );

  return g;
}

export function buildF1DimensionOverlay(dims: AtletikStadiumDims): THREE.Group {
  const g = new THREE.Group();

  addDimensionMarker(
    g,
    makeLabelSprite('1. Matras Guling 2 × 1 m', 'Guling depan rapi lalu lari', '#38BDF8'),
    dims.f1MatX,
    0.72,
    dims.f1LowerZ + 2.35,
    dims.f1MatX,
    dims.f1LowerZ + 0.72,
    0x38bdf8,
  );

  addDimensionMarker(
    g,
    makeLabelSprite('2. 3 Gawang Mini (40–50 cm)', 'Jarak ±4–5 m · Jangan jatuh', '#FB923C'),
    4.2,
    0.72,
    dims.f1LowerZ + 2.35,
    4.2,
    dims.f1LowerZ + 0.56,
    0xfb923c,
  );

  addDimensionMarker(
    g,
    makeLabelSprite('3. Slalom 6 Cone (±2–3 m)', 'Zig-zag wajib lewati semua tiang', '#F87171'),
    0.8,
    0.76,
    dims.f1UpperZ - 2.85,
    0.8,
    dims.f1UpperZ - 1.5,
    0xf87171,
  );

  const zoneMidX = (dims.f1ZoneStartX + dims.f1ZoneEndX) / 2;
  addDimensionMarker(
    g,
    makeLabelSprite('4. Zona Oper Gelang 10 m', 'Sirkuit F1 ±80 m · Tim estafet', '#FACC15'),
    zoneMidX - 1.8,
    0.72,
    dims.f1LowerZ + 2.35,
    zoneMidX,
    dims.f1LowerZ + 1.05,
    0xfacc15,
  );

  return g;
}

export function buildRelayBaton(): THREE.Mesh {
  const baton = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.3, 10),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.35 }),
  );
  baton.castShadow = true;
  return baton;
}

export function buildRelayRing(hex = 0xfacc15): THREE.Mesh {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.024, 8, 18),
    new THREE.MeshStandardMaterial({ color: hex, roughness: 0.32, metalness: 0.15 }),
  );
  ring.castShadow = true;
  return ring;
}

export function buildShotPutSphere(): THREE.Mesh {
  const shot = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 16, 14),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.28, metalness: 0.85 }),
  );
  shot.castShadow = true;
  return shot;
}
