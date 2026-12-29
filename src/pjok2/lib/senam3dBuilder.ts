import * as THREE from 'three';
import { updatePerimeterVisibility, type OccludableItem } from './cameraOcclusion';

export interface SenamContactAnchors {
  headTop: THREE.Object3D;
  headCenter: THREE.Object3D;
  nape: THREE.Object3D;
  leftShoulder: THREE.Object3D;
  rightShoulder: THREE.Object3D;
  hips: THREE.Object3D;
  leftKnee: THREE.Object3D;
  rightKnee: THREE.Object3D;
  leftFoot: THREE.Object3D;
  rightFoot: THREE.Object3D;
  leftHand: THREE.Object3D;
  rightHand: THREE.Object3D;
}

export interface SenamAthleteRig {
  kind: 'gymnast' | 'spotter' | 'judge';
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
  anchors: SenamContactAnchors;
  shadowMesh: THREE.Mesh;
  badgeSprite: THREE.Sprite;
}

export interface SenamStudioRefs {
  group: THREE.Group;
  scoreSprite: THREE.Sprite;
  updateScore: (score: string, label: string, accent?: string) => void;
  updateAmbient: (elapsed: number, cheerEnergy: number) => void;
  updateOcclusion: (cameraPos: THREE.Vector3) => void;
  dispose: () => void;
}

/** Exact world Y of the top surface of the royal-blue main tumbling mat (3.6 × 1.5 m). */
export const SENAM_MAT_TOP_Y = 0.12;
export const SENAM_CARPET_TOP_Y = 0.02;
export const SENAM_MAT_HALF_LEN = 2.0; // 4.0 m visual mat (gives generous roll clearance!)
export const SENAM_MAT_HALF_WID = 0.88; // 1.76 m visual mat

const _dummy = new THREE.Object3D();

export function createSenamShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 58);
  g.addColorStop(0, 'rgba(10,18,30,0.52)');
  g.addColorStop(0.55, 'rgba(10,18,30,0.2)');
  g.addColorStop(1, 'rgba(10,18,30,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeHardwoodFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 1024;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#7c5638';
  ctx.fillRect(0, 0, w, h);

  const plankRows = 32;
  const rowH = h / plankRows;
  const tones = ['#7d5739', '#734f33', '#855f40', '#6d4a2f', '#805a3b'];

  for (let r = 0; r < plankRows; r++) {
    const y = r * rowH;
    const cols = 4;
    const offset = (r % 2 === 0 ? 0 : 128) + ((r * 37) % 88);
    for (let col = -1; col <= cols; col++) {
      const x = col * (w / cols) + offset;
      const pw = w / cols;
      ctx.fillStyle = tones[(r * 7 + col * 3 + 12) % tones.length];
      ctx.fillRect(x, y, pw, rowH);
      ctx.fillStyle = 'rgba(48, 26, 10, 0.1)';
      for (let g = 0; g < 3; g++) {
        ctx.fillRect(x + 4, y + 4 + g * (rowH / 3.4), pw - 8, 1.5);
      }
      ctx.strokeStyle = 'rgba(45, 25, 10, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 0.5, y + 0.5, pw - 1, rowH - 1);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeFloorCarpetTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  // FIG outer surround (calm slate-teal)
  ctx.fillStyle = '#0f3c5c';
  ctx.fillRect(0, 0, size, size);

  // Inner 12×12 m competition carpet (classic Olympic muted ice-blue / sky)
  const pad = 44;
  ctx.fillStyle = '#3b82b6';
  ctx.fillRect(pad, pad, size - pad * 2, size - pad * 2);

  // Subtle horizontal felt rolls (classic spring floor seams)
  const rolls = 8;
  const rh = (size - pad * 2) / rolls;
  for (let i = 0; i < rolls; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.045)';
    ctx.fillRect(pad, pad + i * rh, size - pad * 2, rh);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(pad, pad + i * rh, size - pad * 2, 2);
  }

  // Fine carpet weave stipple
  for (let i = 0; i < 12000; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.035)';
    ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }

  // Crisp white FIG boundary tape (zero z-fighting!)
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 10;
  ctx.strokeRect(pad + 6, pad + 6, size - (pad + 6) * 2, size - (pad + 6) * 2);

  // Subtle corner diagonal tick marks
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.35)';
  ctx.lineWidth = 4;
  for (const [cx, cy, dx, dy] of [
    [pad + 18, pad + 18, 1, 1],
    [size - pad - 18, pad + 18, -1, 1],
    [pad + 18, size - pad - 18, 1, -1],
    [size - pad - 18, size - pad - 18, -1, -1],
  ]) {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + dx * 60, cy + dy * 60);
    ctx.stroke();
  }

  // Soft perimeter label
  ctx.fillStyle = 'rgba(226,232,240,0.22)';
  ctx.font = '800 28px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FIG FLOOR EXERCISE · 12 × 12 m', size / 2, size - 22);
  ctx.fillText('KKG PJOK · SENAM LANTAI 3D', size / 2, 22);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeMatTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#0369a1';
  ctx.fillRect(0, 0, w, h);

  // Three padded fold panels with subtle stitching lines
  for (let i = 1; i < 4; i++) {
    const x = (i / 4) * w;
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(x - 3, 0, 6, h);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(x + 3, 0, 2, h);
  }

  // Vinyl sheen grain
  for (let i = 0; i < 8000; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }

  // Outer trim border
  ctx.strokeStyle = '#bae6fd';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // Crisp center alignment line
  ctx.fillStyle = 'rgba(248,250,252,0.86)';
  ctx.fillRect(28, h / 2 - 9, w - 56, 18);

  // Subtle tick dots along centerline for roll/cartwheel distance reference
  ctx.fillStyle = '#0284c7';
  for (let x = 100; x <= w - 100; x += 100) {
    ctx.beginPath();
    ctx.arc(x, h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Safety chin-tuck direction arrows
  ctx.fillStyle = 'rgba(250,204,21,0.55)';
  ctx.font = '800 28px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('▶  ARAH GULING  ▶', w / 2, 54);
  ctx.fillText('START', 92, h - 44);
  ctx.fillText('FINISH', w - 92, h - 44);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeBannerTexture(text: string, subText: string, bg: string, accent: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(56, 0);
  ctx.lineTo(24, 128);
  ctx.lineTo(0, 128);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(456, 0);
  ctx.lineTo(512, 0);
  ctx.lineTo(512, 128);
  ctx.lineTo(488, 128);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 512, 6);
  ctx.fillRect(0, 122, 512, 6);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '800 36px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(text, 256, 52);
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subText, 256, 94);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSingletTexture(primary: string, secondary: string, accent: string, label: string): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, w, h);

  // Athletic diagonal chevron panels (modern gymnastics singlet!)
  ctx.fillStyle = secondary;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w * 0.45, 0);
  ctx.lineTo(w * 0.25, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = accent;
  ctx.fillRect(0, h - 22, w, 22);
  ctx.fillRect(0, 0, w, 16);

  ctx.beginPath();
  ctx.moveTo(w * 0.42, 0);
  ctx.lineTo(w * 0.48, 0);
  ctx.lineTo(w * 0.28, h);
  ctx.lineTo(w * 0.22, h);
  ctx.closePath();
  ctx.fill();

  // Front & back chest badge
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 72px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, w * 0.5, h * 0.54);
  ctx.fillText(label, 0, h * 0.54);
  ctx.fillText(label, w, h * 0.54);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildSenamStudio(maxAnisotropy = 4): SenamStudioRefs {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  // 1. Rich indoor hardwood arena floor
  const woodTex = makeHardwoodFloorTexture(maxAnisotropy);
  disposables.push(woodTex);
  const woodFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(42, 34),
    new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.78, metalness: 0.04 }),
  );
  woodFloor.rotation.x = -Math.PI / 2;
  woodFloor.position.y = -0.02;
  woodFloor.receiveShadow = true;
  group.add(woodFloor);

  // 2. High-res 12×12 m FIG gymnastics spring floor carpet (zero z-fighting!)
  const carpetTex = makeFloorCarpetTexture(maxAnisotropy);
  disposables.push(carpetTex);
  const carpet = new THREE.Mesh(
    new THREE.BoxGeometry(12.6, 0.04, 12.6),
    new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.88, metalness: 0 }),
  );
  carpet.position.y = 0.0;
  carpet.receiveShadow = true;
  group.add(carpet);

  // 3. Main Royal-Blue Tumbling Mat (top surface = SENAM_MAT_TOP_Y = 0.12 m)
  const matTex = makeMatTexture(maxAnisotropy);
  disposables.push(matTex);
  const matSideMat = new THREE.MeshStandardMaterial({ color: 0x075985, roughness: 0.76 });
  const matTopMat = new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.68, metalness: 0.04 });
  const mat = new THREE.Mesh(
    new THREE.BoxGeometry(SENAM_MAT_HALF_LEN * 2, 0.1, SENAM_MAT_HALF_WID * 2),
    [matSideMat, matSideMat, matTopMat, matSideMat, matSideMat, matSideMat],
  );
  mat.position.set(0, SENAM_MAT_TOP_Y - 0.05, 0);
  mat.castShadow = true;
  mat.receiveShadow = true;
  group.add(mat);

  // Rounded-edge yellow safety landing cushions on both sides & subtle corner handles
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.74 });
  const handleMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
  for (const sz of [-SENAM_MAT_HALF_WID - 0.28, SENAM_MAT_HALF_WID + 0.28]) {
    const edge = new THREE.Mesh(new THREE.BoxGeometry(SENAM_MAT_HALF_LEN * 2 + 0.1, 0.06, 0.48), cushionMat);
    edge.position.set(0, 0.05, sz);
    edge.castShadow = true;
    edge.receiveShadow = true;
    group.add(edge);
  }
  for (const hx of [-SENAM_MAT_HALF_LEN, SENAM_MAT_HALF_LEN]) {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.34), handleMat);
    handle.position.set(hx + (hx > 0 ? 0.02 : -0.02), SENAM_MAT_TOP_Y - 0.05, 0);
    group.add(handle);
  }

  // 4. Authentic Magnesium Chalk Bowl on Chrome Tripod Stand near start corner
  const standMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.75 });
  const chalkMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.95 });
  const bowlStand = new THREE.Group();
  bowlStand.position.set(-2.75, SENAM_CARPET_TOP_Y, -1.55);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.88, 10), standMat);
  stem.position.y = 0.44;
  bowlStand.add(stem);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.04, 14), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 }));
  foot.position.y = 0.02;
  bowlStand.add(foot);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.16, 16), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45, metalness: 0.25 }));
  bowl.position.y = 0.92;
  bowl.castShadow = true;
  bowlStand.add(bowl);
  const chalkPile = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), chalkMat);
  chalkPile.scale.set(1, 0.38, 1);
  chalkPile.position.y = 0.97;
  bowlStand.add(chalkPile);
  group.add(bowlStand);

  // 5. Enclosed Olympic Gymnastics Hall (walls, acoustic wood slats, trusses, LED light fixtures)
  const occludables: OccludableItem[] = [];
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.92 });
  const slatMat = new THREE.MeshStandardMaterial({ color: 0x92623a, roughness: 0.78 });
  const backWallGroup = new THREE.Group();
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(34, 7.6, 0.4), wallMat);
  backWall.position.set(0, 3.8, -9.8);
  backWallGroup.add(backWall);
  for (let x = -14; x <= 14; x += 2.8) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.24, 7.2, 0.14), slatMat);
    slat.position.set(x, 3.6, -9.55);
    backWallGroup.add(slat);
  }
  group.add(backWallGroup);
  occludables.push({
    object: backWallGroup,
    pos: new THREE.Vector3(0, 3.8, -9.8),
    outwardNormal: new THREE.Vector3(0, 0, -1),
    margin: -0.4,
  });
  for (const wx of [-15.8, 15.8]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 7.6, 22), wallMat);
    sideWall.position.set(wx, 3.8, 0);
    group.add(sideWall);
    occludables.push({
      object: sideWall,
      pos: new THREE.Vector3(wx, 3.8, 0),
      outwardNormal: new THREE.Vector3(wx < 0 ? -1 : 1, 0, 0),
      margin: -0.4,
    });
  }
  const trussMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.55 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  for (const tx of [-6.5, 0, 6.5]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 20), trussMat);
    beam.position.set(tx, 7.3, 0);
    group.add(beam);
  }
  for (const lz of [-3.6, 3.6]) {
    for (const lx of [-3.8, 3.8]) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.26), lampMat);
      strip.rotation.x = Math.PI / 2;
      strip.position.set(lx, 7.12, lz);
      group.add(strip);
    }
  }

  // 6. Perimeter Branded A-Boards
  const b1 = makeBannerTexture('SENAM LANTAI 3D', 'KKG PJOK KEC. SUKOMORO', '#0C4A6E', '#38BDF8');
  const b2 = makeBannerTexture('DAGU RAPAT DADA', 'UTAMAKAN KESELAMATAN', '#78350F', '#FACC15');
  const b3 = makeBannerTexture('FIG FLOOR 12 × 12 m', 'LENTUR · SEIMBANG · RAPI', '#064E3B', '#34D399');
  disposables.push(b1, b2, b3);
  const backMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.78 });
  const boards = [
    { x: -4.8, z: -6.55, tex: b1, w: 4.4 },
    { x: 0, z: -6.55, tex: b2, w: 4.4 },
    { x: 4.8, z: -6.55, tex: b3, w: 4.4 },
  ];
  for (const bd of boards) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(bd.w, 0.78, 0.14),
      [backMat, backMat, backMat, backMat, new THREE.MeshStandardMaterial({ map: bd.tex, roughness: 0.62 }), backMat],
    );
    mesh.position.set(bd.x, 0.39, bd.z);
    mesh.castShadow = true;
    group.add(mesh);
    occludables.push({
      object: mesh,
      pos: new THREE.Vector3(bd.x, 0.39, bd.z),
      outwardNormal: new THREE.Vector3(0, 0, -1),
      margin: -0.3,
    });
  }

  // 7. Tiered Spectator Bleachers with Instanced Living Crowd
  const stepMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
  const seatCount = 2 * 16;
  const bodyGeo = new THREE.CapsuleGeometry(0.17, 0.34, 4, 8);
  const headGeo = new THREE.SphereGeometry(0.125, 8, 8);
  const crowdBodyMat = new THREE.MeshStandardMaterial({ roughness: 0.8 });
  const crowdHeadMat = new THREE.MeshStandardMaterial({ color: 0xd9a074, roughness: 0.78 });
  const crowdBodies = new THREE.InstancedMesh(bodyGeo, crowdBodyMat, seatCount);
  const crowdHeads = new THREE.InstancedMesh(headGeo, crowdHeadMat, seatCount);
  disposables.push(bodyGeo, headGeo, crowdBodyMat, crowdHeadMat);

  const fanSeats: Array<{ x: number; y: number; z: number; phase: number }> = [];
  const fanPalette = [0x0284c7, 0xea580c, 0x10b981, 0xfacc15, 0x64748b, 0xec4899, 0x38bdf8, 0xe2e8f0];
  let idx = 0;
  for (let row = 0; row < 2; row++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.62 + row * 0.58, 0.92), stepMat);
    step.position.set(0, (0.62 + row * 0.58) / 2, -7.45 - row * 1.0);
    group.add(step);
    for (let s = 0; s < 16; s++) {
      const fx = -7.2 + s * 0.96 + (row % 2) * 0.2;
      const fy = 0.62 + row * 0.58;
      const fz = -7.45 - row * 1.0;
      fanSeats.push({ x: fx, y: fy, z: fz, phase: s * 0.65 + row * 1.2 });
      crowdBodies.setColorAt(idx, new THREE.Color(fanPalette[(s * 5 + row * 3) % fanPalette.length]));
      _dummy.position.set(fx, fy + 0.32, fz);
      _dummy.updateMatrix();
      crowdBodies.setMatrixAt(idx, _dummy.matrix);
      _dummy.position.set(fx, fy + 0.68, fz);
      _dummy.updateMatrix();
      crowdHeads.setMatrixAt(idx, _dummy.matrix);
      idx++;
    }
  }
  crowdBodies.instanceMatrix.needsUpdate = true;
  if (crowdBodies.instanceColor) crowdBodies.instanceColor.needsUpdate = true;
  crowdHeads.instanceMatrix.needsUpdate = true;
  group.add(crowdBodies, crowdHeads);

  // 8. Proper Judges Table & Chair (positioned clearly on right side of floor!)
  const tableMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.2 });
  const woodTopMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
  const jx = 4.25;
  const jz = -4.25;
  const table = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.72, 0.78), tableMat);
  table.position.set(jx, 0.36 + SENAM_CARPET_TOP_Y, jz);
  table.castShadow = true;
  group.add(table);
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.05, 0.84), woodTopMat);
  tableTop.position.set(jx, 0.74 + SENAM_CARPET_TOP_Y, jz);
  group.add(tableTop);
  const clipboard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.32), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 }));
  clipboard.position.set(jx - 0.15, 0.78 + SENAM_CARPET_TOP_Y, jz + 0.08);
  group.add(clipboard);

  // Judge Chair behind the table so the judge truly SITS instead of floating!
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.4 });
  const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.06, 0.48), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.75 }));
  chairSeat.position.set(jx, 0.48 + SENAM_CARPET_TOP_Y, jz - 0.68);
  group.add(chairSeat);
  const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.44, 0.06), chairMat);
  chairBack.position.set(jx, 0.72 + SENAM_CARPET_TOP_Y, jz - 0.9);
  group.add(chairBack);
  for (const [lx, lz] of [[-0.22, -0.2], [0.22, -0.2], [-0.22, 0.2], [0.22, 0.2]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.48, 8), chairMat);
    leg.position.set(jx + lx, 0.24 + SENAM_CARPET_TOP_Y, jz - 0.68 + lz);
    group.add(leg);
  }

  // 9. Crisp LED Scoreboard framed on back wall (cached redraws!)
  const sbCanvas = document.createElement('canvas');
  sbCanvas.width = 560;
  sbCanvas.height = 190;
  const sbTex = new THREE.CanvasTexture(sbCanvas);
  sbTex.colorSpace = THREE.SRGBColorSpace;
  disposables.push(sbTex);

  const sbFrame = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 1.98, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.5 }),
  );
  sbFrame.position.set(0, 4.75, -9.45);
  backWallGroup.add(sbFrame);

  const scoreSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: sbTex, transparent: true, depthTest: true }));
  scoreSprite.position.set(0, 4.75, -9.28);
  scoreSprite.scale.set(5.3, 1.8, 1);
  backWallGroup.add(scoreSprite);

  let lastScoreKey = '';
  const updateScore = (score: string, label: string, accent = '#38BDF8') => {
    const key = `${score}|${label}|${accent}`;
    if (key === lastScoreKey) return;
    lastScoreKey = key;
    const ctx = sbCanvas.getContext('2d')!;
    ctx.clearRect(0, 0, 560, 190);
    ctx.fillStyle = '#0B1220';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.roundRect(8, 8, 544, 174, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1E293B';
    ctx.fillRect(20, 20, 520, 44);
    ctx.fillStyle = accent;
    ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label.toUpperCase(), 280, 42);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '800 76px "Plus Jakarta Sans", monospace';
    ctx.fillText(score, 280, 122);
    sbTex.needsUpdate = true;
  };
  updateScore('9.60', 'SENAM LANTAI 3D', '#38BDF8');

  const updateAmbient = (elapsed: number, cheerEnergy: number) => {
    const bounceAmp = 0.014 + cheerEnergy * 0.08;
    for (let i = 0; i < fanSeats.length; i++) {
      const f = fanSeats[i];
      const bob = Math.abs(Math.sin(elapsed * (2.1 + cheerEnergy * 4.2) + f.phase)) * bounceAmp;
      _dummy.position.set(f.x, f.y + 0.32 + bob, f.z);
      _dummy.updateMatrix();
      crowdBodies.setMatrixAt(i, _dummy.matrix);
      _dummy.position.set(f.x, f.y + 0.68 + bob * 1.15, f.z);
      _dummy.updateMatrix();
      crowdHeads.setMatrixAt(i, _dummy.matrix);
    }
    crowdBodies.instanceMatrix.needsUpdate = true;
    crowdHeads.instanceMatrix.needsUpdate = true;
  };

  const updateOcclusion = (cameraPos: THREE.Vector3) => {
    updatePerimeterVisibility(occludables, cameraPos);
  };

  return {
    group,
    scoreSprite,
    updateScore,
    updateAmbient,
    updateOcclusion,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

function makeBadgeSprite(title: string, role: string, bg: string, border: string, letter: string): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 280;
  c.height = 104;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);

  ctx.fillStyle = 'rgba(15,23,42,0.92)';
  ctx.strokeStyle = border;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(8, 8, c.width - 16, c.height - 16, 22);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(18, 18, 62, c.height - 36, 14);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 32px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 49, c.height / 2 + 1);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(title, 94, 42);
  ctx.fillStyle = border;
  ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(role.toUpperCase(), 94, 74);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true }));
  sp.scale.set(1.08, 0.4, 1);
  sp.position.set(0, 2.25, 0);
  sp.renderOrder = 6;
  return sp;
}

export function buildSenamAthlete(
  kind: 'gymnast' | 'spotter' | 'judge',
  shadowTex: THREE.CanvasTexture,
): SenamAthleteRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const isGymnast = kind === 'gymnast';
  const isSpotter = kind === 'spotter';

  const skinColor = isGymnast ? 0xf1c27d : isSpotter ? 0xd89f72 : 0xe0b08a;
  const hairColor = isGymnast ? 0x1f2937 : isSpotter ? 0x3b2314 : 0x111827;
  const topTex = isGymnast
    ? makeSingletTexture('#0284C7', '#0C4A6E', '#FACC15', '1')
    : isSpotter
      ? makeSingletTexture('#059669', '#064E3B', '#A7F3D0', 'P')
      : makeSingletTexture('#1E293B', '#0F172A', '#94A3B8', 'J');

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.62, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.85 });
  const topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.5, metalness: 0.06 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: isGymnast ? 0x0284c7 : isSpotter ? 0x059669 : 0x1e293b, roughness: 0.52 });
  const shortsMat = new THREE.MeshStandardMaterial({ color: isGymnast ? 0x0f172a : 0x1e293b, roughness: 0.72 });
  const sockMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.78 });
  const slipperMat = new THREE.MeshStandardMaterial({ color: isGymnast ? 0xfacc15 : isSpotter ? 0x059669 : 0x0f172a, roughness: 0.5 });
  const bandMat = new THREE.MeshStandardMaterial({ color: isGymnast ? 0xfef08a : isSpotter ? 0xa7f3d0 : 0x94a3b8, roughness: 0.55 });

  // Sculpted Hips / Pelvis anchored at local y = 0.88 inside bodyPivot
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.18, 0.18, 16), shortsMat);
  hips.position.y = 0.88;
  hips.scale.set(1.06, 1, 0.78);
  hips.castShadow = true;
  bodyPivot.add(hips);

  const hipsAnchor = new THREE.Object3D();
  hipsAnchor.position.set(0, 0.84, 0);
  bodyPivot.add(hipsAnchor);

  // Tapered Athletic Torso (replaces ugly blocky rectangle!)
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.94, 0);
  bodyPivot.add(torsoPivot);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.162, 0.54, 18), topMat);
  chest.scale.set(1.05, 1, 0.72);
  chest.position.y = 0.27;
  chest.castShadow = true;
  torsoPivot.add(chest);

  const napeAnchor = new THREE.Object3D();
  napeAnchor.position.set(0, 0.54, -0.14);
  torsoPivot.add(napeAnchor);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.068, 0.1, 12), skinMat);
  neck.position.y = 0.57;
  torsoPivot.add(neck);

  // Sculpted Head + Hair + Athletic Headband
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.62, 0);
  torsoPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.148, 18, 14), skinMat);
  head.position.y = 0.145;
  head.scale.set(0.95, 1.06, 0.98);
  head.castShadow = true;
  headPivot.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.153, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hair.position.set(0, 0.165, -0.015);
  hair.scale.set(0.97, 1.02, 1.02);
  headPivot.add(hair);

  if (isGymnast) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.015, 6, 20), bandMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.21;
    band.scale.set(0.96, 1.02, 1);
    headPivot.add(band);
  }

  const headCenterAnchor = new THREE.Object3D();
  headCenterAnchor.position.set(0, 0.145, 0);
  headPivot.add(headCenterAnchor);

  const headTopAnchor = new THREE.Object3D();
  headTopAnchor.position.set(0, 0.3, 0);
  headPivot.add(headTopAnchor);

  // Sculpted Arms with Rounded Shoulder Caps, Sleeves, Elbow Joints, Wristbands & Hands
  const makeArm = (side: -1 | 1) => {
    const sh = new THREE.Group();
    sh.position.set(side * 0.238, 0.47, 0);

    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), sleeveMat);
    shoulderCap.castShadow = true;
    sh.add(shoulderCap);

    const shoulderAnchor = new THREE.Object3D();
    shoulderAnchor.position.set(0, 0.04, -0.04);
    sh.add(shoulderAnchor);

    if (!isGymnast) {
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.06, 0.12, 12), sleeveMat);
      sleeve.position.y = -0.06;
      sleeve.castShadow = true;
      sh.add(sleeve);
    }

    const up = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.048, 0.2, 12), skinMat);
    up.position.y = -0.17;
    up.castShadow = true;
    sh.add(up);

    const fo = new THREE.Group();
    fo.position.set(0, -0.275, 0);
    sh.add(fo);

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), skinMat);
    fo.add(elbow);

    const lo = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.039, 0.23, 12), skinMat);
    lo.position.y = -0.12;
    lo.castShadow = true;
    fo.add(lo);

    if (isGymnast) {
      const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.041, 0.048, 10), bandMat);
      wrist.position.y = -0.205;
      fo.add(wrist);
    }

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), skinMat);
    hand.scale.set(0.85, 1.18, 0.62);
    hand.position.y = -0.26;
    fo.add(hand);

    const handAnchor = new THREE.Object3D();
    handAnchor.position.set(0, -0.305, 0);
    fo.add(handAnchor);

    torsoPivot.add(sh);
    return { sh, fo, shoulderAnchor, handAnchor };
  };
  const lArm = makeArm(-1);
  const rArm = makeArm(1);

  // Sculpted Legs with Shorts Cuffs, Rounded Knees, Calves, Socks & Sleek Gymnastics Slippers
  const makeLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.112, 0.88, 0);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.086, 0.2, 12), shortsMat);
    cuff.position.y = -0.085;
    cuff.castShadow = true;
    hip.add(cuff);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.064, 0.23, 12), isGymnast ? skinMat : shortsMat);
    thigh.position.y = -0.255;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.38, 0);
    hip.add(knee);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), skinMat);
    knee.add(kneeCap);

    const kneeAnchor = new THREE.Object3D();
    kneeAnchor.position.set(0, 0, 0.055);
    knee.add(kneeAnchor);

    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.061, 0.047, 0.26, 12), isGymnast || isSpotter ? skinMat : shortsMat);
    calf.position.y = -0.145;
    calf.castShadow = true;
    knee.add(calf);

    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.048, 0.14, 12), sockMat);
    sock.position.y = -0.34;
    knee.add(sock);

    // Sleek gymnast slipper sole flush at local y = -0.495 -> world 0.88 - 0.38 - 0.50 = 0.00!
    const shoeUpper = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.058, 0.225), slipperMat);
    shoeUpper.position.set(0, -0.455, 0.045);
    shoeUpper.castShadow = true;
    knee.add(shoeUpper);

    const shoeSole = new THREE.Mesh(new THREE.BoxGeometry(0.114, 0.022, 0.235), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 }));
    shoeSole.position.set(0, -0.489, 0.045);
    shoeSole.receiveShadow = true;
    knee.add(shoeSole);

    const footAnchor = new THREE.Object3D();
    footAnchor.position.set(0, -0.5, 0.045);
    knee.add(footAnchor);

    bodyPivot.add(hip);
    return { hip, knee, kneeAnchor, footAnchor };
  };
  const lLeg = makeLeg(-1);
  const rLeg = makeLeg(1);

  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.12, 1.12),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.65 }),
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = isGymnast ? SENAM_MAT_TOP_Y + 0.012 : SENAM_CARPET_TOP_Y + 0.012;
  group.add(shadowMesh);

  const badgeSprite = isGymnast
    ? makeBadgeSprite('Raka', 'Pesenam', '#0284C7', '#BAE6FD', '1')
    : isSpotter
      ? makeBadgeSprite('Guru', 'Pendamping', '#059669', '#A7F3D0', 'P')
      : makeBadgeSprite('Juri', 'Penilai', '#D97706', '#FDE68A', 'J');
  group.add(badgeSprite);

  return {
    kind,
    group,
    bodyPivot,
    torsoPivot,
    headPivot,
    leftArmPivot: lArm.sh,
    rightArmPivot: rArm.sh,
    leftForearmPivot: lArm.fo,
    rightForearmPivot: rArm.fo,
    leftLegPivot: lLeg.hip,
    rightLegPivot: rLeg.hip,
    leftKneePivot: lLeg.knee,
    rightKneePivot: rLeg.knee,
    anchors: {
      headTop: headTopAnchor,
      headCenter: headCenterAnchor,
      nape: napeAnchor,
      leftShoulder: lArm.shoulderAnchor,
      rightShoulder: rArm.shoulderAnchor,
      hips: hipsAnchor,
      leftKnee: lLeg.kneeAnchor,
      rightKnee: rLeg.kneeAnchor,
      leftFoot: lLeg.footAnchor,
      rightFoot: rLeg.footAnchor,
      leftHand: lArm.handAnchor,
      rightHand: rArm.handAnchor,
    },
    shadowMesh,
    badgeSprite,
  };
}

function makeDimSign(title: string, accent = '#38BDF8'): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 360;
  c.height = 76;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(6, 6, c.width - 12, c.height - 12, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '800 26px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, c.width / 2, c.height / 2 + 1);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true }));
  sp.scale.set(2.4, 0.5, 1);
  sp.renderOrder = 4;
  return sp;
}

export function buildSenamDimensionOverlay(): THREE.Group {
  const g = new THREE.Group();
  const f = makeDimSign('Lantai FIG: 12 × 12 m', '#38BDF8');
  f.position.set(0, 0.55, -5.8);
  g.add(f);

  const m = makeDimSign('Matras Utama: 4,0 × 1,76 m', '#FACC15');
  m.position.set(0, 0.45, 2.05);
  g.add(m);

  const s = makeDimSign('Zona Aman: 1,5 m', '#34D399');
  s.position.set(-4.0, 0.45, -1.6);
  g.add(s);
  return g;
}
