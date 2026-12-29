import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { PeragaHighlightZone, PeragaPropKind } from './peragaData';

export interface HandRig {
  wrist: THREE.Group;
  hand: THREE.Group;
  fingers: THREE.Group[]; // [thumb, index, middle, ring, pinky]
  tipMaterials: THREE.MeshStandardMaterial[];
  palmHighlightMat: THREE.MeshStandardMaterial;
  tipAnchor: THREE.Object3D;
  palmAnchor: THREE.Object3D;
}

export interface PeragaCoachRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  lShoulder: THREE.Group;
  lElbow: THREE.Group;
  rShoulder: THREE.Group;
  rElbow: THREE.Group;
  lHand: HandRig;
  rHand: HandRig;
  lHip: THREE.Group;
  lKnee: THREE.Group;
  lAnkle: THREE.Group;
  rHip: THREE.Group;
  rKnee: THREE.Group;
  rAnkle: THREE.Group;
  lKneePad: THREE.Mesh;
  rKneePad: THREE.Mesh;

  // Exact world-space contact anchors for zero-gap ball/shuttlecock placement
  lForearmAnchor: THREE.Object3D;
  rForearmAnchor: THREE.Object3D;
  foreheadAnchor: THREE.Object3D;
  rFootInsideAnchor: THREE.Object3D;
  rFootTopAnchor: THREE.Object3D;
  racketCenterAnchor: THREE.Object3D;

  // Highlight overlays
  forearmHighlightMats: THREE.MeshStandardMaterial[];
  headHighlightMat: THREE.MeshStandardMaterial;
  footInsideHighlightMat: THREE.MeshStandardMaterial;
  footTopHighlightMat: THREE.MeshStandardMaterial;

  // Props
  volleyball: THREE.Mesh;
  soccerball: THREE.Mesh;
  basketball: THREE.Mesh;
  racket: THREE.Group;
  shuttlecock: THREE.Group;
  mat: THREE.Mesh;
  hoop: THREE.Group;
  hoopNet: THREE.Mesh;
  hoopRimMat: THREE.MeshStandardMaterial;

  // Shadow blob grounded on floor
  shadowBlob: THREE.Mesh;

  // Runtime helpers
  setJerseyColor: (hex: number) => void;
  setLogoUrl: (url: string) => void;
  setKneePadsVisible: (visible: boolean) => void;
  setHighlight: (zone: PeragaHighlightZone, pulse: number) => void;
  setPropVisible: (kind: PeragaPropKind) => void;
  setHoopMode: (mode: 'none' | 'shooting' | 'layup') => void;
  setHoopSwish: (amount: number) => void;
  dispose: () => void;
}

export interface PeragaStudioHandle {
  dispose: () => void;
}

// ---------- Procedural Canvas Textures ----------

function paintJerseyCanvas(
  canvas: HTMLCanvasElement,
  hexColor: number,
  logoImg: HTMLImageElement | null,
): void {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  const baseCol = new THREE.Color(hexColor).multiplyScalar(0.84);
  const darkCol = baseCol.clone().multiplyScalar(0.62);
  const deepCol = baseCol.clone().multiplyScalar(0.45);
  const base = `#${baseCol.getHexString()}`;
  const dark = `#${darkCol.getHexString()}`;
  const deep = `#${deepCol.getHexString()}`;

  // Rich vertical gradient (anti-glare classroom tone)
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, base);
  grad.addColorStop(0.65, dark);
  grad.addColorStop(1, deep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle sporty diagonal chevron/geometric motif across torso (1024 x 472 exact cylinder UV ratio!)
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 22;
  for (let i = -2; i < 10; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 140, 0);
    ctx.lineTo(i * 140 + 180, h);
    ctx.stroke();
  }
  // Golden KKG accent chevron V stripes on front (u=0.5 -> x=512)
  ctx.fillStyle = 'rgba(250, 204, 21, 0.24)';
  ctx.beginPath();
  ctx.moveTo(256, 360);
  ctx.lineTo(512, 412);
  ctx.lineTo(768, 360);
  ctx.lineTo(768, 386);
  ctx.lineTo(512, 438);
  ctx.lineTo(256, 386);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.beginPath();
  ctx.moveTo(256, 392);
  ctx.lineTo(512, 444);
  ctx.lineTo(768, 392);
  ctx.lineTo(768, 408);
  ctx.lineTo(512, 460);
  ctx.lineTo(256, 408);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Subtle side dark athletic panels (x=256 left side, x=768 right side)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.fillRect(228, 0, 56, h);
  ctx.fillRect(740, 0, 56, h);
  ctx.fillStyle = 'rgba(250, 204, 21, 0.72)';
  ctx.fillRect(284, 0, 6, h);
  ctx.fillRect(734, 0, 6, h);

  // Subtle collar & bottom trim
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, w, 28);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 28, w, 8);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, h - 16, w, 12);

  // Faint repeating micro-logo watermark motif
  if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
    ctx.save();
    ctx.globalAlpha = 0.08;
    for (const [wx, wy] of [
      [380, 120],
      [644, 120],
      [380, 320],
      [644, 320],
      [130, 140],
      [894, 140],
    ]) {
      ctx.drawImage(logoImg, wx - 34, wy - 34, 68, 68);
    }
    ctx.restore();
  }

  // ---- FRONT CHEST (x = 512, rotated PI to +Z!) : PERFECT CIRCLE KKG PJOK EMBLEM ----
  const cx = w * 0.5;
  const cy = 205;
  if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(248, 250, 252, 0.96)';
    ctx.beginPath();
    ctx.arc(cx, cy, 88, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#facc15';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 82, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(logoImg, cx - 82, cy - 82, 164, 164);
    ctx.restore();

    ctx.fillStyle = '#facc15';
    ctx.font = '900 28px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KKG PJOK', cx, 324);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '800 18px system-ui, -apple-system, sans-serif';
    ctx.fillText('SUKOMORO', cx, 352);
  } else {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(cx, cy, 76, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.arc(cx, cy, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 34px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KKG', cx, cy - 12);
    ctx.font = '800 22px system-ui, -apple-system, sans-serif';
    ctx.fillText('PJOK', cx, cy + 20);
  }

  // ---- BACK (x = 0 & w wrapped seam -> -Z!) : BOLD #7 + KKG ----
  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 180px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('7', 0, 260);
  ctx.fillText('7', w, 260);
  ctx.fillStyle = '#facc15';
  ctx.font = '800 28px system-ui, -apple-system, sans-serif';
  ctx.fillText('KKG PJOK', 0, 128);
  ctx.fillText('KKG PJOK', w, 128);
}

function makeJerseyTexture(
  hexColor: number,
  logoImg: HTMLImageElement | null,
  maxAniso: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  // Match exact cylinder aspect ratio (2 * pi * 0.1515 : 0.44 ≈ 2.164 : 1) so logo stays perfectly round!
  canvas.width = 1024;
  canvas.height = 472;
  paintJerseyCanvas(canvas, hexColor, logoImg);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function makeVolleyballTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 256);

  // Vibrant royal blue & golden yellow curved Mikasa-style panels
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, 512, 82);
  ctx.fillRect(0, 174, 512, 82);

  ctx.fillStyle = '#facc15';
  for (let i = 0; i < 4; i++) {
    const x = i * 128;
    ctx.beginPath();
    ctx.moveTo(x, 82);
    ctx.quadraticCurveTo(x + 64, 18, x + 128, 82);
    ctx.lineTo(x + 128, 134);
    ctx.quadraticCurveTo(x + 64, 92, x, 134);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x + 64, 174);
    ctx.quadraticCurveTo(x + 128, 240, x + 192, 174);
    ctx.lineTo(x + 192, 128);
    ctx.quadraticCurveTo(x + 128, 162, x + 64, 128);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle dark seams
  ctx.strokeStyle = 'rgba(15,23,42,0.45)';
  ctx.lineWidth = 4;
  for (let y of [82, 174]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  for (let x = 0; x <= 512; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function makeSoccerBallTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#111827';
  const spots = [
    [64, 64], [192, 64], [320, 64], [448, 64],
    [128, 128], [256, 128], [384, 128], [0, 128], [512, 128],
    [64, 192], [192, 192], [320, 192], [448, 192],
  ];
  for (const [cx, cy] of spots) {
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = (k * Math.PI * 2) / 5 - Math.PI / 2;
      const px = cx + Math.cos(a) * 26;
      const py = cy + Math.sin(a) * 26;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(17,24,39,0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(512, 128);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function makeBasketballTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle pebble dots
  ctx.fillStyle = 'rgba(124,45,18,0.22)';
  for (let i = 0; i < 650; i++) {
    const x = (i * 73) % 512;
    const y = (i * 137) % 256;
    ctx.fillRect(x, y, 3, 3);
  }

  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(512, 128);
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 256);
  ctx.moveTo(384, 0);
  ctx.lineTo(384, 256);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 128, 92, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(512, 128, 92, Math.PI / 2, (3 * Math.PI) / 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function makeFloorTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Richer warm wood-tan gym court floor (anti-glare classroom tone)
  const grad = ctx.createLinearGradient(0, 0, 0, 1024);
  grad.addColorStop(0, '#a88159');
  grad.addColorStop(0.5, '#b88f64');
  grad.addColorStop(1, '#9e764f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle wood grain planks
  ctx.fillStyle = 'rgba(72, 46, 22, 0.065)';
  for (let y = 0; y < 1024; y += 32) {
    ctx.fillRect(0, y, 1024, 2);
    if ((y / 32) % 2 === 0) {
      ctx.fillStyle = 'rgba(255, 232, 200, 0.025)';
      ctx.fillRect(0, y + 2, 1024, 30);
      ctx.fillStyle = 'rgba(72, 46, 22, 0.065)';
    }
  }

  // Crisp matte off-white court line
  ctx.fillStyle = 'rgba(232, 238, 244, 0.86)';
  ctx.fillRect(0, 502, 1024, 18);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 120);
  g.addColorStop(0, 'rgba(30,20,10,0.40)');
  g.addColorStop(0.55, 'rgba(30,20,10,0.18)');
  g.addColorStop(1, 'rgba(30,20,10,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

function makeMatTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0f766e';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 492, 236);
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(512, 128);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeBackboardTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 340;
  const ctx = canvas.getContext('2d')!;
  // Clean off-white anti-glare acrylic backboard
  ctx.fillStyle = '#eef2f7';
  ctx.fillRect(0, 0, 512, 340);
  // Subtle glass shine diagonal
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(180, 0);
  ctx.lineTo(40, 340);
  ctx.lineTo(0, 340);
  ctx.closePath();
  ctx.fill();
  // Bold red outer frame border
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, 494, 322);
  // Inner crisp shooter's square centered behind rim
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 12;
  ctx.strokeRect(184, 152, 144, 118);
  // Subtle KKG branding bar at top
  ctx.fillStyle = '#1B3568';
  ctx.font = '900 22px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('RING BASKET', 256, 56);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeHoopNetTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 128);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 5;
  const stepX = 32;
  const stepY = 32;
  for (let i = -4; i <= 12; i++) {
    ctx.beginPath();
    ctx.moveTo(i * stepX, 0);
    ctx.lineTo(i * stepX + 128, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i * stepX + 128, 0);
    ctx.lineTo(i * stepX, 128);
    ctx.stroke();
  }
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.lineTo(256, 3);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function makeRacketStringsTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 160);
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.90)';
  ctx.lineWidth = 2.4;
  for (let x = 8; x < 128; x += 10) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 160);
    ctx.stroke();
  }
  for (let y = 8; y < 160; y += 10) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeShuttleFeatherTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 128);
  // 16 crisp radial feather vanes
  for (let i = 0; i < 16; i++) {
    const x = i * 16;
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#e2e8f0';
    ctx.fillRect(x, 0, 14, 128);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x + 7, 0);
    ctx.lineTo(x + 7, 128);
    ctx.stroke();
  }
  // Double stitched binding bands near the cork base
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 88, 256, 6);
  ctx.fillStyle = '#0f766e';
  ctx.fillRect(0, 108, 256, 7);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function makeBadmintonNetTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 128);
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.lineWidth = 2.6;
  const step = 16;
  for (let x = 0; x <= 256; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 128);
    ctx.stroke();
  }
  for (let y = 0; y <= 128; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1.5);
  return tex;
}

// ---------- Studio Setup ----------

export function buildPeragaStudio(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  maxAniso: number,
  isSoftwareGl: boolean,
): PeragaStudioHandle {
  // Balanced glare-free studio gradient background for classroom TVs
  const bgCanvas = document.createElement('canvas');
  bgCanvas.width = 16;
  bgCanvas.height = 256;
  const bctx = bgCanvas.getContext('2d')!;
  const bgrad = bctx.createLinearGradient(0, 0, 0, 256);
  bgrad.addColorStop(0.0, '#96aac2');
  bgrad.addColorStop(0.45, '#b2c1d4');
  bgrad.addColorStop(0.68, '#c8ced4');
  bgrad.addColorStop(1.0, '#b09170');
  bctx.fillStyle = bgrad;
  bctx.fillRect(0, 0, 16, 256);
  const bgTex = new THREE.CanvasTexture(bgCanvas);
  bgTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = bgTex;
  scene.fog = new THREE.Fog('#c2c6c9', 8.5, 22);

  // Subtle RoomEnvironment kept gentle to avoid whitewashed glare
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  if ('environmentIntensity' in scene) {
    (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = 0.42;
  }
  pmrem.dispose();

  // Balanced studio lighting (rich shadows, zero blown-out highlights)
  const hemi = new THREE.HemisphereLight('#dfe8f4', '#8f6b47', 0.72);
  scene.add(hemi);

  const key = new THREE.DirectionalLight('#ffecd6', 1.25);
  key.position.set(3.2, 5.4, 3.8);
  if (!isSoftwareGl) {
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 14;
    const d = 2.6;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0008;
    key.shadow.normalBias = 0.03;
  }
  scene.add(key);

  const rim = new THREE.DirectionalLight('#a8c4ee', 0.42);
  rim.position.set(-2.8, 3.0, -3.2);
  scene.add(rim);

  // Warm walnut-tan studio court floor with off-white line
  const floorTex = makeFloorTexture(maxAniso);
  const floorGeo = new THREE.PlaneGeometry(24, 24);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.94,
    metalness: 0.01,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0.6, 0, -0.4);
  floor.receiveShadow = !isSoftwareGl;
  scene.add(floor);

  return {
    dispose: () => {
      bgTex.dispose();
      envTex.dispose();
      floorTex.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      scene.remove(hemi, key, rim, floor);
    },
  };
}

// ---------- Stylized Articulated 3D Coach Builder ----------

function createHand(
  side: 1 | -1,
  skinMat: THREE.MeshStandardMaterial,
): HandRig {
  const wrist = new THREE.Group();
  const hand = new THREE.Group();
  wrist.add(hand);

  const palmHighlightMat = skinMat.clone();
  const palmGeo = new THREE.BoxGeometry(0.088, 0.084, 0.032);
  const palm = new THREE.Mesh(palmGeo, palmHighlightMat);
  palm.position.set(0, -0.044, 0);
  palm.castShadow = true;
  hand.add(palm);

  const fingers: THREE.Group[] = [];
  const tipMaterials: THREE.MeshStandardMaterial[] = [];

  // Thumb + 4 fingers
  const specs = [
    // thumb
    { x: side * 0.052, y: -0.026, z: 0.012, len: 0.052, r: 0.014, rz: side * -0.58 },
    // index
    { x: side * 0.032, y: -0.084, z: 0.002, len: 0.068, r: 0.012, rz: side * -0.14 },
    // middle
    { x: side * 0.010, y: -0.088, z: 0.002, len: 0.074, r: 0.012, rz: side * -0.04 },
    // ring
    { x: side * -0.013, y: -0.086, z: 0.002, len: 0.067, r: 0.0115, rz: side * 0.06 },
    // pinky
    { x: side * -0.034, y: -0.080, z: 0.002, len: 0.054, r: 0.0105, rz: side * 0.16 },
  ];

  for (const s of specs) {
    const fg = new THREE.Group();
    fg.position.set(s.x, s.y, s.z);
    fg.rotation.z = s.rz;

    const baseGeo = new THREE.CapsuleGeometry(s.r, s.len * 0.55, 6, 10);
    const baseMesh = new THREE.Mesh(baseGeo, skinMat);
    baseMesh.position.set(0, -s.len * 0.35, 0);
    baseMesh.castShadow = true;
    fg.add(baseMesh);

    const tipMat = skinMat.clone();
    tipMaterials.push(tipMat);
    const tipGeo = new THREE.SphereGeometry(s.r * 1.12, 10, 10);
    const tipMesh = new THREE.Mesh(tipGeo, tipMat);
    tipMesh.position.set(0, -s.len * 0.85, 0);
    fg.add(tipMesh);

    hand.add(fg);
    fingers.push(fg);
  }

  // Exact contact anchors for mathematically flush ball contact
  const tipAnchor = new THREE.Object3D();
  tipAnchor.position.set(0, -0.145, 0.008);
  hand.add(tipAnchor);

  const palmAnchor = new THREE.Object3D();
  palmAnchor.position.set(0, -0.052, 0.022);
  hand.add(palmAnchor);

  return { wrist, hand, fingers, tipMaterials, palmHighlightMat, tipAnchor, palmAnchor };
}

export function buildPeragaCoach(maxAniso: number, isSoftwareGl: boolean): PeragaCoachRig {
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: '#efc0a2',
    roughness: 0.62,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: '#31231b',
    roughness: 0.72,
    metalness: 0.04,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: '#1b1b24',
    roughness: 0.15,
    metalness: 0.1,
  });
  const eyeShineMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const cheekMat = new THREE.MeshStandardMaterial({
    color: '#eb8c86',
    roughness: 0.85,
    transparent: true,
    opacity: 0.52,
  });
  const smileMat = new THREE.MeshStandardMaterial({ color: '#9c4e41', roughness: 0.6 });

  let currentJerseyHex = 0x1d56d8;
  let loadedLogoImg: HTMLImageElement | null = null;
  let activeLogoUrl = '';
  let jerseyTex = makeJerseyTexture(currentJerseyHex, null, maxAniso);
  const jerseyMat = new THREE.MeshStandardMaterial({
    map: jerseyTex,
    roughness: 0.76,
    metalness: 0.02,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(currentJerseyHex).multiplyScalar(0.84),
    roughness: 0.76,
    metalness: 0.02,
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: '#e6ebf0',
    roughness: 0.68,
    metalness: 0.02,
  });
  const shortsMat = new THREE.MeshStandardMaterial({
    color: '#1f2633',
    roughness: 0.78,
    metalness: 0.04,
  });
  const kneePadMat = new THREE.MeshStandardMaterial({
    color: '#19202b',
    roughness: 0.65,
    metalness: 0.05,
  });
  const shoeUpperMat = new THREE.MeshStandardMaterial({
    color: '#1c2432',
    roughness: 0.52,
    metalness: 0.08,
  });

  // Highlightable materials
  const forearmHighlightMats: THREE.MeshStandardMaterial[] = [];
  const headHighlightMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    emissive: '#f59e0b',
    emissiveIntensity: 0.9,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const footInsideHighlightMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    emissive: '#f59e0b',
    emissiveIntensity: 0.9,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const footTopHighlightMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    emissive: '#f59e0b',
    emissiveIntensity: 0.9,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  // --- HIPS (root pivot for whole character body & gymnastics flips) ---
  const hips = new THREE.Group();
  hips.position.set(0, 0.86, 0);
  root.add(hips);

  // Pelvis shorts block
  const pelvis = new THREE.Mesh(
    new THREE.CylinderGeometry(0.155, 0.148, 0.18, 18),
    shortsMat,
  );
  pelvis.position.set(0, 0.03, 0);
  pelvis.castShadow = !isSoftwareGl;
  hips.add(pelvis);

  // --- TORSO ---
  const torso = new THREE.Group();
  torso.position.set(0, 0.10, 0);
  hips.add(torso);

  // Tapered athletic torso rotated PI so u=0.5 (KKG PJOK logo crest) faces +Z front, and #7 faces -Z back!
  const chestGeo = new THREE.CylinderGeometry(0.165, 0.138, 0.44, 24);
  const chest = new THREE.Mesh(chestGeo, jerseyMat);
  chest.position.set(0, 0.22, 0);
  chest.rotation.y = Math.PI;
  chest.castShadow = !isSoftwareGl;
  torso.add(chest);

  // Rounded shoulders cap
  const shoulderCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.162, 18, 12),
    sleeveMat,
  );
  shoulderCap.scale.set(1.16, 0.56, 0.90);
  shoulderCap.position.set(0, 0.42, 0);
  torso.add(shoulderCap);

  // White collar ring
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.088, 0.017, 10, 22),
    whiteMat,
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.455, 0);
  torso.add(collar);

  // --- NECK & ADORABLE HEAD ---
  const neck = new THREE.Group();
  neck.position.set(0, 0.46, 0);
  torso.add(neck);

  const neckMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.062, 0.068, 0.11, 14),
    skinMat,
  );
  neckMesh.position.set(0, 0.04, 0);
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.24, 0.01);
  neck.add(head);

  // Oversized friendly rounded head
  const skull = new THREE.Mesh(
    new THREE.SphereGeometry(0.215, 28, 22),
    skinMat,
  );
  skull.scale.set(0.98, 1.02, 0.96);
  skull.castShadow = !isSoftwareGl;
  head.add(skull);

  // Ears
  for (const s of [-1, 1] as const) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 12), skinMat);
    ear.scale.set(0.62, 1.05, 0.85);
    ear.position.set(s * 0.205, -0.01, -0.015);
    head.add(ear);
  }

  // Stylized dark hair cap + cute rounded pompadour crest (just like reference video!)
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.222, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat,
  );
  hairCap.position.set(0, 0.025, -0.028);
  hairCap.rotation.x = -0.32;
  head.add(hairCap);

  const backHair = new THREE.Mesh(
    new THREE.SphereGeometry(0.195, 20, 14),
    hairMat,
  );
  backHair.scale.set(1.02, 0.88, 0.82);
  backHair.position.set(0, 0.04, -0.095);
  head.add(backHair);

  const hairCrest = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 16, 14),
    hairMat,
  );
  hairCrest.scale.set(1.35, 0.78, 1.15);
  hairCrest.position.set(-0.02, 0.205, 0.095);
  head.add(hairCrest);

  // Cute forehead side highlight patch (for heading!)
  const headHighlight = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 18, 14),
    headHighlightMat,
  );
  headHighlight.scale.set(1.05, 0.62, 0.55);
  headHighlight.position.set(0, 0.095, 0.165);
  head.add(headHighlight);

  const foreheadAnchor = new THREE.Object3D();
  foreheadAnchor.position.set(0, 0.095, 0.215);
  head.add(foreheadAnchor);

  // Expressive eyes + white catchlight + brows + cheeks + nose + smile
  for (const s of [-1, 1] as const) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 12), eyeMat);
    eye.position.set(s * 0.072, 0.018, 0.192);
    head.add(eye);

    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 8), eyeShineMat);
    shine.position.set(s * 0.065, 0.028, 0.214);
    head.add(shine);

    const brow = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.009, 0.036, 4, 8),
      hairMat,
    );
    brow.rotation.z = Math.PI / 2 + s * -0.08;
    brow.position.set(s * 0.074, 0.068, 0.194);
    head.add(brow);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), cheekMat);
    cheek.scale.set(1.18, 0.72, 0.35);
    cheek.position.set(s * 0.115, -0.04, 0.175);
    head.add(cheek);
  }

  // Cute button nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), skinMat);
  nose.scale.set(1.0, 0.9, 1.15);
  nose.position.set(0, -0.022, 0.214);
  head.add(nose);

  // Gentle smiling arc
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.034, 0.007, 8, 18, Math.PI * 0.85),
    smileMat,
  );
  smile.rotation.z = Math.PI * 1.075;
  smile.position.set(0, -0.072, 0.192);
  head.add(smile);

  // --- ARMS (with 5-finger articulated hands!) ---
  const buildArm = (side: 1 | -1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.212, 0.405, 0);
    torso.add(shoulder);

    // Short sleeve cap
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.066, 0.058, 0.14, 14),
      sleeveMat,
    );
    sleeve.position.set(0, -0.045, 0);
    sleeve.castShadow = !isSoftwareGl;
    shoulder.add(sleeve);

    const sleeveTrim = new THREE.Mesh(
      new THREE.TorusGeometry(0.058, 0.009, 8, 16),
      whiteMat,
    );
    sleeveTrim.rotation.x = Math.PI / 2;
    sleeveTrim.position.set(0, -0.11, 0);
    shoulder.add(sleeveTrim);

    // Upper arm
    const upperArm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.048, 0.16, 8, 12),
      skinMat,
    );
    upperArm.position.set(0, -0.16, 0);
    upperArm.castShadow = !isSoftwareGl;
    shoulder.add(upperArm);

    // Elbow pivot
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.275, 0);
    shoulder.add(elbow);

    const elbowBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.046, 12, 10),
      skinMat,
    );
    elbow.add(elbowBall);

    // Forearm
    const forearm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.043, 0.18, 8, 12),
      skinMat,
    );
    forearm.position.set(0, -0.125, 0);
    forearm.castShadow = !isSoftwareGl;
    elbow.add(forearm);

    // Golden forearm contact band (for Passing Bawah / Dig!)
    const forearmHlMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: '#f59e0b',
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    forearmHighlightMats.push(forearmHlMat);
    const forearmBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.049, 0.052, 0.16, 16),
      forearmHlMat,
    );
    forearmBand.position.set(0, -0.155, 0);
    elbow.add(forearmBand);

    // Exact forearm contact anchor (on inner/front surface of forearm)
    const forearmAnchor = new THREE.Object3D();
    forearmAnchor.position.set(0, -0.155, 0.048);
    elbow.add(forearmAnchor);

    // 5-finger articulated hand
    const handRig = createHand(side, skinMat);
    handRig.wrist.position.set(0, -0.255, 0);
    elbow.add(handRig.wrist);

    return { shoulder, elbow, handRig, forearmAnchor };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // --- LEGS (with black knee pads, white socks, chunky sneakers) ---
  const buildLeg = (side: 1 | -1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.092, -0.02, 0);
    hips.add(hip);

    // Shorts leg tube + white side stripe
    const shortLeg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.080, 0.22, 16),
      shortsMat,
    );
    shortLeg.position.set(0, -0.07, 0);
    shortLeg.castShadow = !isSoftwareGl;
    hip.add(shortLeg);

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.014, 0.20, 0.032),
      whiteMat,
    );
    stripe.position.set(side * 0.082, -0.07, 0);
    hip.add(stripe);

    // Hip joint sphere cap so shorts never show a seam during wide kicks
    const hipBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.086, 14, 12),
      shortsMat,
    );
    hipBall.position.set(0, 0.02, 0);
    hip.add(hipBall);

    // Thigh (overlaps smoothly into knee sphere)
    const thigh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.062, 0.26, 8, 12),
      skinMat,
    );
    thigh.position.set(0, -0.23, 0);
    thigh.castShadow = !isSoftwareGl;
    hip.add(thigh);

    // Knee pivot
    const knee = new THREE.Group();
    knee.position.set(0, -0.40, 0);
    hip.add(knee);

    // Bare-skin knee joint sphere (ALWAYS visible so knees NEVER show hollow gaps without knee pads!)
    const kneeSkinJoint = new THREE.Mesh(
      new THREE.SphereGeometry(0.059, 14, 12),
      skinMat,
    );
    kneeSkinJoint.castShadow = !isSoftwareGl;
    knee.add(kneeSkinJoint);

    // Black knee pad (toggleable!)
    const kneePad = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.068, 0.08, 8, 14),
      kneePadMat,
    );
    kneePad.scale.set(0.98, 1.0, 1.08);
    kneePad.position.set(0, 0.0, 0.008);
    kneePad.castShadow = !isSoftwareGl;
    knee.add(kneePad);

    // Shin (starts right inside knee joint sphere)
    const shin = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.052, 0.26, 8, 12),
      skinMat,
    );
    shin.position.set(0, -0.175, 0);
    shin.castShadow = !isSoftwareGl;
    knee.add(shin);

    // White athletic sock (radius slightly larger than shin to eliminate z-fighting!)
    const sock = new THREE.Mesh(
      new THREE.CylinderGeometry(0.058, 0.053, 0.145, 16),
      whiteMat,
    );
    sock.position.set(0, -0.295, 0);
    knee.add(sock);

    // Ankle pivot
    const ankle = new THREE.Group();
    ankle.position.set(0, -0.365, 0);
    knee.add(ankle);

    // Sporty sneaker upper + chunky white sole
    const shoeUpper = new THREE.Mesh(
      new THREE.BoxGeometry(0.115, 0.075, 0.225),
      shoeUpperMat,
    );
    shoeUpper.position.set(0, -0.015, 0.042);
    shoeUpper.castShadow = !isSoftwareGl;
    ankle.add(shoeUpper);

    const toeCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.058, 12, 10),
      shoeUpperMat,
    );
    toeCap.scale.set(1.0, 0.65, 1.25);
    toeCap.position.set(0, -0.018, 0.138);
    ankle.add(toeCap);

    const sole = new THREE.Mesh(
      new THREE.BoxGeometry(0.122, 0.036, 0.258),
      whiteMat,
    );
    sole.position.set(0, -0.056, 0.048);
    ankle.add(sole);

    // Foot highlight zones on right foot (dominant kick foot!)
    let footInsideAnchor: THREE.Object3D | null = null;
    let footTopAnchor: THREE.Object3D | null = null;
    if (side === 1) {
      const insideHl = new THREE.Mesh(
        new THREE.BoxGeometry(0.025, 0.068, 0.16),
        footInsideHighlightMat,
      );
      insideHl.position.set(-0.062, -0.018, 0.05);
      ankle.add(insideHl);

      const topHl = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.028, 0.14),
        footTopHighlightMat,
      );
      topHl.position.set(0, 0.028, 0.088);
      ankle.add(topHl);

      footInsideAnchor = new THREE.Object3D();
      footInsideAnchor.position.set(-0.07, -0.018, 0.055);
      ankle.add(footInsideAnchor);

      footTopAnchor = new THREE.Object3D();
      footTopAnchor.position.set(0, 0.032, 0.092);
      ankle.add(footTopAnchor);
    }

    return { hip, knee, ankle, kneePad, footInsideAnchor, footTopAnchor };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // --- PROPS ---
  const vbTex = makeVolleyballTexture(maxAniso);
  const volleyball = new THREE.Mesh(
    new THREE.SphereGeometry(0.135, 24, 18),
    new THREE.MeshStandardMaterial({ map: vbTex, roughness: 0.42, metalness: 0.04 }),
  );
  volleyball.castShadow = !isSoftwareGl;
  volleyball.visible = false;
  root.add(volleyball);

  const sbTex = makeSoccerBallTexture(maxAniso);
  const soccerball = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 24, 18),
    new THREE.MeshStandardMaterial({ map: sbTex, roughness: 0.48, metalness: 0.05 }),
  );
  soccerball.castShadow = !isSoftwareGl;
  soccerball.visible = false;
  root.add(soccerball);

  const bbTex = makeBasketballTexture(maxAniso);
  const basketball = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 24, 18),
    new THREE.MeshStandardMaterial({ map: bbTex, roughness: 0.65, metalness: 0.04 }),
  );
  basketball.castShadow = !isSoftwareGl;
  basketball.visible = false;
  root.add(basketball);

  // Badminton racket — pivot sits EXACTLY at grip center so fingers wrap tightly around handle!
  const racket = new THREE.Group();
  const grip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.016, 0.145, 12),
    new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.72 }),
  );
  grip.position.set(0, 0, 0);
  racket.add(grip);
  const buttCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.019, 0.021, 0.022, 12),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.45 }),
  );
  buttCap.position.set(0, 0.076, 0);
  racket.add(buttCap);
  const coneCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.008, 0.045, 10),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.3 }),
  );
  coneCollar.position.set(0, -0.092, 0);
  racket.add(coneCollar);
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, 0.25, 8),
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.32, metalness: 0.7 }),
  );
  shaft.position.set(0, -0.228, 0);
  racket.add(shaft);
  const tJoint = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.009, 0.032, 10),
    new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.35, metalness: 0.5 }),
  );
  tJoint.position.set(0, -0.355, 0);
  racket.add(tJoint);
  const rimFrame = new THREE.Mesh(
    new THREE.TorusGeometry(0.118, 0.012, 10, 28),
    new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.32, metalness: 0.48 }),
  );
  rimFrame.scale.set(0.84, 1.16, 1);
  rimFrame.position.set(0, -0.49, 0);
  racket.add(rimFrame);
  const racketStringsTex = makeRacketStringsTexture();
  const strings = new THREE.Mesh(
    new THREE.CircleGeometry(0.114, 24),
    new THREE.MeshBasicMaterial({
      map: racketStringsTex,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  strings.scale.set(0.84, 1.16, 1);
  strings.position.set(0, -0.49, 0);
  racket.add(strings);
  const racketCenterAnchor = new THREE.Object3D();
  racketCenterAnchor.position.set(0, -0.49, 0);
  racket.add(racketCenterAnchor);
  // Handshake grip angle right inside the curled fingers!
  racket.rotation.x = -Math.PI * 0.24;
  racket.position.set(0, -0.095, 0.032);
  racket.visible = false;
  rightArm.handRig.hand.add(racket);

  // Shuttlecock (cork tip points straight along local -Y so flight alignment is exact!)
  const shuttlecock = new THREE.Group();
  const cork = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 12, 12),
    new THREE.MeshStandardMaterial({ color: '#fef9c3', roughness: 0.55 }),
  );
  cork.position.set(0, -0.012, 0);
  shuttlecock.add(cork);
  const corkBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.028, 0.014, 14),
    new THREE.MeshStandardMaterial({ color: '#0d9488', roughness: 0.45 }),
  );
  corkBand.position.set(0, 0.006, 0);
  shuttlecock.add(corkBand);
  const shuttleFeatherTex = makeShuttleFeatherTexture();
  const feathers = new THREE.Mesh(
    new THREE.CylinderGeometry(0.056, 0.025, 0.105, 16, 1, true),
    new THREE.MeshStandardMaterial({
      map: shuttleFeatherTex,
      roughness: 0.72,
      side: THREE.DoubleSide,
    }),
  );
  feathers.position.set(0, 0.062, 0);
  shuttlecock.add(feathers);
  shuttlecock.visible = false;
  root.add(shuttlecock);

  // Gymnastics mat on floor
  const matTex = makeMatTexture(maxAniso);
  const mat = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.06, 2.35),
    new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.82 }),
  );
  mat.position.set(0, 0.03, 0.05);
  mat.receiveShadow = !isSoftwareGl;
  mat.visible = false;
  root.add(mat);

  // Composite 3D Basketball Hoop (base, pole, arm, backboard + white shooter's square, rim, transparent mesh net!)
  // Local reference: backboard front face sits at z = 0, rim center at (0, 2.38, -0.26)
  const hoop = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.42, metalness: 0.65 });
  const padMat = new THREE.MeshStandardMaterial({ color: '#1B3568', roughness: 0.72, metalness: 0.08 });
  const hoopBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.62), padMat);
  hoopBase.position.set(0, 0.07, 0.36);
  hoopBase.castShadow = !isSoftwareGl;
  hoop.add(hoopBase);

  const hoopPole = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 2.66, 14), steelMat);
  hoopPole.position.set(0, 1.33, 0.36);
  hoopPole.castShadow = !isSoftwareGl;
  hoop.add(hoopPole);

  const hoopArm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.38), steelMat);
  hoopArm.position.set(0, 2.52, 0.18);
  hoop.add(hoopArm);

  const hoopBrace = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.46), steelMat);
  hoopBrace.position.set(0, 2.36, 0.18);
  hoopBrace.rotation.x = -0.62;
  hoop.add(hoopBrace);

  const backboardTex = makeBackboardTexture(maxAniso);
  const backboardBodyMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.55, metalness: 0.15 });
  const backboardFrontMat = new THREE.MeshStandardMaterial({ map: backboardTex, roughness: 0.28, metalness: 0.08 });
  const backboard = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.76, 0.04),
    [backboardBodyMat, backboardBodyMat, backboardBodyMat, backboardBodyMat, backboardBodyMat, backboardFrontMat],
  );
  backboard.position.set(0, 2.62, 0.0);
  backboard.castShadow = !isSoftwareGl;
  hoop.add(backboard);

  const rimBracket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.08), steelMat);
  rimBracket.position.set(0, 2.38, -0.05);
  hoop.add(rimBracket);

  const hoopRimMat = new THREE.MeshStandardMaterial({
    color: '#ea580c',
    emissive: '#000000',
    emissiveIntensity: 0,
    roughness: 0.32,
    metalness: 0.48,
  });
  const hoopRim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.019, 10, 28), hoopRimMat);
  hoopRim.rotation.x = Math.PI / 2;
  hoopRim.position.set(0, 2.38, -0.26);
  hoop.add(hoopRim);

  const hoopNetTex = makeHoopNetTexture();
  const hoopNet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.125, 0.34, 16, 4, true),
    new THREE.MeshBasicMaterial({
      map: hoopNetTex,
      transparent: true,
      alphaTest: 0.12,
      side: THREE.DoubleSide,
    }),
  );
  hoopNet.position.set(0, 2.21, -0.26);
  hoop.add(hoopNet);

  hoop.visible = false;
  root.add(hoop);

  // 3D Badminton Net positioned in front of the player at z = 1.52m (top white tape at y = 1.24m)
  const badmintonNet = new THREE.Group();
  const netPostMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.42, metalness: 0.6 });
  const netBaseMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.72, metalness: 0.25 });
  for (const sx of [-1.18, 1.18]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 1.32, 12), netPostMat);
    post.position.set(sx, 0.66, 0);
    post.castShadow = !isSoftwareGl;
    badmintonNet.add(post);

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.08, 0.30), netBaseMat);
    base.position.set(sx, 0.04, 0);
    base.castShadow = !isSoftwareGl;
    badmintonNet.add(base);
  }
  const badmintonNetTex = makeBadmintonNetTexture();
  const netMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.34, 0.66),
    new THREE.MeshBasicMaterial({
      map: badmintonNetTex,
      transparent: true,
      alphaTest: 0.1,
      side: THREE.DoubleSide,
    }),
  );
  netMesh.position.set(0, 0.91, 0);
  badmintonNet.add(netMesh);

  const topTape = new THREE.Mesh(
    new THREE.BoxGeometry(2.36, 0.055, 0.018),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55 }),
  );
  topTape.position.set(0, 1.24, 0);
  badmintonNet.add(topTape);

  const bottomTape = new THREE.Mesh(
    new THREE.BoxGeometry(2.36, 0.026, 0.014),
    new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.65 }),
  );
  bottomTape.position.set(0, 0.58, 0);
  badmintonNet.add(bottomTape);

  badmintonNet.position.set(0, 0, 1.52);
  badmintonNet.visible = false;
  root.add(badmintonNet);

  // Soft floor contact shadow blob
  const shadowTex = makeShadowTexture();
  const shadowBlob = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    }),
  );
  shadowBlob.rotation.x = -Math.PI / 2;
  shadowBlob.position.set(0, 0.004, 0);
  root.add(shadowBlob);

  // Colors cached for highlights
  const baseSkin = new THREE.Color('#efc0a2');
  const goldColor = new THREE.Color('#facc15');
  const goldEmissive = new THREE.Color('#f59e0b');
  const blackEmissive = new THREE.Color('#000000');

  const repaintJersey = () => {
    const nextTex = makeJerseyTexture(currentJerseyHex, loadedLogoImg, maxAniso);
    jerseyMat.map = nextTex;
    jerseyMat.needsUpdate = true;
    jerseyTex.dispose();
    jerseyTex = nextTex;
    sleeveMat.color.copy(new THREE.Color(currentJerseyHex).multiplyScalar(0.84));
  };

  const setJerseyColor = (hex: number) => {
    if (hex === currentJerseyHex && jerseyTex) return;
    currentJerseyHex = hex;
    repaintJersey();
  };

  const setLogoUrl = (url: string) => {
    const clean = url.trim();
    if (!clean || clean === activeLogoUrl) return;
    activeLogoUrl = clean;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (activeLogoUrl !== clean) return;
      loadedLogoImg = img;
      repaintJersey();
    };
    img.onerror = () => {
      // keep clean badge fallback
    };
    img.src = clean;
  };

  const setKneePadsVisible = (visible: boolean) => {
    leftLeg.kneePad.visible = visible;
    rightLeg.kneePad.visible = visible;
  };

  const setHighlight = (zone: PeragaHighlightZone, pulse: number) => {
    const p = 0.72 + Math.sin(pulse * 5.2) * 0.25;
    const isFingers = zone === 'fingers' || zone === 'hands';
    const isHands = zone === 'hands';

    for (const hand of [leftArm.handRig, rightArm.handRig]) {
      for (const m of hand.tipMaterials) {
        if (isFingers) {
          m.color.copy(goldColor);
          m.emissive.copy(goldEmissive);
          m.emissiveIntensity = 0.85 * p;
        } else {
          m.color.copy(baseSkin);
          m.emissive.copy(blackEmissive);
          m.emissiveIntensity = 0;
        }
      }
      if (isHands) {
        hand.palmHighlightMat.color.copy(goldColor);
        hand.palmHighlightMat.emissive.copy(goldEmissive);
        hand.palmHighlightMat.emissiveIntensity = 0.55 * p;
      } else {
        hand.palmHighlightMat.color.copy(baseSkin);
        hand.palmHighlightMat.emissive.copy(blackEmissive);
        hand.palmHighlightMat.emissiveIntensity = 0;
      }
    }

    for (const m of forearmHighlightMats) {
      m.opacity = zone === 'forearms' ? 0.55 * p : 0;
    }
    headHighlightMat.opacity = zone === 'head' ? 0.65 * p : 0;
    footInsideHighlightMat.opacity = zone === 'foot_inside' ? 0.68 * p : 0;
    footTopHighlightMat.opacity = zone === 'foot_top' ? 0.68 * p : 0;
  };

  const setPropVisible = (kind: PeragaPropKind) => {
    racket.visible = kind === 'badminton';
    badmintonNet.visible = kind === 'badminton';
    mat.visible = kind === 'mat';
    // Balls/shuttlecock are toggled explicitly per slide via showBall
    if (kind !== 'volleyball') volleyball.visible = false;
    if (kind !== 'soccerball') soccerball.visible = false;
    if (kind !== 'basketball') basketball.visible = false;
    if (kind !== 'badminton') shuttlecock.visible = false;
  };

  const setHoopMode = (mode: 'none' | 'shooting' | 'layup') => {
    if (mode === 'none') {
      hoop.visible = false;
      return;
    }
    hoop.visible = true;
    // Align hoop horizontally with right-hand shooting line (x=0.11) or lay-up release (x=0.19)!
    if (mode === 'shooting') {
      hoop.position.set(0.11, 0, 2.10); // rim center at (0.11, 2.38, 1.84)
    } else {
      hoop.position.set(0.19, 0, 1.58); // rim center at (0.19, 2.38, 1.32), backboard front face at z = 1.56
    }
  };

  const setHoopSwish = (amount: number) => {
    const a = Math.min(1, Math.max(0, amount));
    hoopNet.scale.set(1 + a * 0.28, 1 - a * 0.18, 1 + a * 0.28);
    hoopNet.rotation.x = a * 0.16;
    if (a > 0.02) {
      hoopRimMat.emissive.set('#facc15');
      hoopRimMat.emissiveIntensity = a * 0.9;
    } else {
      hoopRimMat.emissive.set('#000000');
      hoopRimMat.emissiveIntensity = 0;
    }
  };

  const dispose = () => {
    jerseyTex.dispose();
    vbTex.dispose();
    sbTex.dispose();
    bbTex.dispose();
    matTex.dispose();
    shadowTex.dispose();
    backboardTex.dispose();
    hoopNetTex.dispose();
    racketStringsTex.dispose();
    shuttleFeatherTex.dispose();
    badmintonNetTex.dispose();
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mt of mats) mt?.dispose();
      }
    });
  };

  return {
    root,
    hips,
    torso,
    neck,
    head,
    lShoulder: leftArm.shoulder,
    lElbow: leftArm.elbow,
    rShoulder: rightArm.shoulder,
    rElbow: rightArm.elbow,
    lHand: leftArm.handRig,
    rHand: rightArm.handRig,
    lHip: leftLeg.hip,
    lKnee: leftLeg.knee,
    lAnkle: leftLeg.ankle,
    rHip: rightLeg.hip,
    rKnee: rightLeg.knee,
    rAnkle: rightLeg.ankle,
    lKneePad: leftLeg.kneePad,
    rKneePad: rightLeg.kneePad,
    lForearmAnchor: leftArm.forearmAnchor,
    rForearmAnchor: rightArm.forearmAnchor,
    foreheadAnchor,
    rFootInsideAnchor: rightLeg.footInsideAnchor!,
    rFootTopAnchor: rightLeg.footTopAnchor!,
    racketCenterAnchor,
    forearmHighlightMats,
    headHighlightMat,
    footInsideHighlightMat,
    footTopHighlightMat,
    volleyball,
    soccerball,
    basketball,
    racket,
    shuttlecock,
    mat,
    hoop,
    hoopNet,
    hoopRimMat,
    shadowBlob,
    setJerseyColor,
    setLogoUrl,
    setKneePadsVisible,
    setHighlight,
    setPropVisible,
    setHoopMode,
    setHoopSwish,
    dispose,
  };
}
