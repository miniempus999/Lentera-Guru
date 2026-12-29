import * as THREE from 'three';
import { updatePerimeterVisibility, type OccludableItem } from './cameraOcclusion';
import {
  BADMINTON_ROLE_MAP,
  type BadmintonCourtDims,
  type BadmintonPlayerData,
} from './badmintonData';

const SKIN_TONES = [0xe8b48a, 0xd89f72, 0xf1c27d, 0xc68642];
const HAIR_COLORS = [0x1f2937, 0x3b2314, 0x111827, 0x4b2e19];

export interface BadmintonPlayerRig {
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
  racketGroup: THREE.Group;
  racketHeadAnchor: THREE.Object3D;
  shadowMesh: THREE.Mesh;
  highlightRing: THREE.Mesh;
  badgeSprite: THREE.Sprite;
  badgeCanvas: HTMLCanvasElement;
  badgeTexture: THREE.CanvasTexture;
  hitMesh: THREE.Mesh;
}

export interface BadmintonHallRefs {
  group: THREE.Group;
  netMesh: THREE.Mesh;
  scoreboardSprite: THREE.Sprite;
  updateScoreboard: (leftScore: number, rightScore: number, label: string, accent?: string) => void;
  updateAmbient: (elapsed: number, cheerEnergy: number) => void;
  updateOcclusion: (cameraPos: THREE.Vector3) => void;
  setNetSway: (amount: number) => void;
  dispose: () => void;
}

const _dummy = new THREE.Object3D();

export function createBadmintonShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2 - 4);
  g.addColorStop(0, 'rgba(10,18,30,0.52)');
  g.addColorStop(0.55, 'rgba(10,18,30,0.2)');
  g.addColorStop(1, 'rgba(10,18,30,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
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

/**
 * Single high-resolution BWF championship court texture (zero z-fighting lines!):
 * - Outer deep-slate apron / surround mat
 * - Rich matte emerald-teal playing surface with subtle synthetic micro-grain
 * - Ultra-crisp 4 cm white regulation lines
 */
function makeCourtMatTexture(dims: BadmintonCourtDims, maxAnisotropy: number): THREE.CanvasTexture {
  const w = 2048;
  const h = 1024;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const totalL = dims.length + 2.8;
  const totalW = dims.doublesWidth + 2.6;
  const toX = (m: number) => ((m + totalL / 2) / totalL) * w;
  const toY = (m: number) => ((m + totalW / 2) / totalW) * h;

  // Outer BWF mat surround (calm deep slate teal)
  ctx.fillStyle = '#0F4C5C';
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal PVC mat strips
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.03)';
    ctx.fillRect(0, (i * h) / 16, w, h / 16);
  }

  // Inner playing court (vibrant yet matte BWF emerald green)
  const cL = toX(-dims.halfL);
  const cR = toX(dims.halfL);
  const cT = toY(-dims.halfDW);
  const cB = toY(dims.halfDW);
  ctx.fillStyle = '#0D8A6B';
  ctx.fillRect(cL, cT, cR - cL, cB - cT);

  // Slight tonal difference in center strips for broadcast realism
  const stripCount = 10;
  const stripH = (cB - cT) / stripCount;
  for (let i = 0; i < stripCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.028)' : 'rgba(0,0,0,0.032)';
    ctx.fillRect(cL, cT + i * stripH, cR - cL, stripH);
  }

  // Subtle micro-grain stipple across whole mat
  for (let i = 0; i < 14000; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.028)' : 'rgba(0,0,0,0.035)';
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }

  // Subtle painted "BADMINTON" & court marks on apron ends
  ctx.save();
  ctx.fillStyle = 'rgba(226,232,240,0.22)';
  ctx.font = '800 34px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BWF COURT · 13,4 × 6,1 m', w / 2, toY(-dims.halfDW - 0.68));
  ctx.fillText('KKG PJOK · BULU TANGKIS 3D', w / 2, toY(dims.halfDW + 0.68));
  ctx.restore();

  // Official Crisp White Lines (4.5 cm scaled cleanly)
  const lw = Math.max(5, Math.round((0.045 / totalL) * w));
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = lw;

  // Outer doubles rectangle
  ctx.strokeRect(cL, cT, cR - cL, cB - cT);

  // Singles inner sidelines
  for (const sz of [-dims.halfSW, dims.halfSW]) {
    ctx.beginPath();
    ctx.moveTo(cL, toY(sz));
    ctx.lineTo(cR, toY(sz));
    ctx.stroke();
  }

  // Short service lines (1.98 m from net)
  for (const sx of [-dims.shortServiceDist, dims.shortServiceDist]) {
    ctx.beginPath();
    ctx.moveTo(toX(sx), cT);
    ctx.lineTo(toX(sx), cB);
    ctx.stroke();
  }

  // Doubles long service lines (0.76 m inside baseline)
  for (const lx of [-dims.halfL + dims.longServiceDoublesInset, dims.halfL - dims.longServiceDoublesInset]) {
    ctx.beginPath();
    ctx.moveTo(toX(lx), cT);
    ctx.lineTo(toX(lx), cB);
    ctx.stroke();
  }

  // Center lines dividing right/left service courts
  ctx.beginPath();
  ctx.moveTo(cL, toY(0));
  ctx.lineTo(toX(-dims.shortServiceDist), toY(0));
  ctx.moveTo(toX(dims.shortServiceDist), toY(0));
  ctx.lineTo(cR, toY(0));
  ctx.stroke();

  // Faint center net line shadow under the net
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(toX(-0.08), cT - 6, toX(0.08) - toX(-0.08), cB - cT + 12);

  // Soft court service court labels (R / L)
  ctx.font = '800 38px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('KIRI', toX(-4.1), toY(-1.25));
  ctx.fillText('KANAN', toX(-4.1), toY(1.25));
  ctx.fillText('KANAN', toX(4.1), toY(-1.25));
  ctx.fillText('KIRI', toX(4.1), toY(1.25));

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function makeNetTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.72)';
  ctx.lineWidth = 2.2;
  for (let x = 0; x <= c.width; x += 8) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, c.height);
    ctx.stroke();
  }
  for (let y = 0; y <= c.height; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(c.width, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 2);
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
  ctx.lineTo(54, 0);
  ctx.lineTo(24, 128);
  ctx.lineTo(0, 128);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(458, 0);
  ctx.lineTo(512, 0);
  ctx.lineTo(512, 128);
  ctx.lineTo(486, 128);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 512, 6);
  ctx.fillRect(0, 122, 512, 6);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '800 38px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(text, 256, 52);
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subText, 256, 94);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRacketStringTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
  ctx.lineWidth = 2.2;
  for (let i = 8; i < size; i += 10) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFeatherTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);
  for (let i = 0; i < 16; i++) {
    const x = (i / 16) * w;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.moveTo(x + 2, 0);
    ctx.lineTo(x + 12, 0);
    ctx.lineTo(x + 9, h);
    ctx.lineTo(x + 5, h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(203,213,225,0.9)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 7, 0);
    ctx.lineTo(x + 7, h);
    ctx.stroke();
  }
  // Twine collar bands
  ctx.fillStyle = 'rgba(226,232,240,0.95)';
  ctx.fillRect(0, h - 38, w, 6);
  ctx.fillRect(0, h - 18, w, 6);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeJerseyTexture(jerseyHex: string, accentHex: string, numStr: string, textHex: string): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = jerseyHex;
  ctx.fillRect(0, 0, w, h);

  // Sporty badminton jersey diagonal trim + collar + hem
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, w, 24);
  ctx.fillRect(0, h - 16, w, 16);
  ctx.fillRect(114, 0, 18, h);
  ctx.fillRect(380, 0, 18, h);

  ctx.beginPath();
  ctx.moveTo(0, 90);
  ctx.lineTo(w, 34);
  ctx.lineTo(w, 60);
  ctx.lineTo(0, 116);
  ctx.closePath();
  ctx.globalAlpha = 0.28;
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textHex;
  ctx.font = '800 112px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(numStr, w * 0.5, h * 0.54);
  ctx.fillText(numStr, w * 0.0, h * 0.54);
  ctx.fillText(numStr, w * 1.0, h * 0.54);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildBadmintonHall(dims: BadmintonCourtDims, maxAnisotropy: number): BadmintonHallRefs {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  // 1. Rich indoor hardwood arena floor
  const woodTex = makeHardwoodFloorTexture(maxAnisotropy);
  disposables.push(woodTex);
  const hallFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 34),
    new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.78, metalness: 0.04 }),
  );
  hallFloor.rotation.x = -Math.PI / 2;
  hallFloor.position.y = -0.018;
  hallFloor.receiveShadow = true;
  group.add(hallFloor);

  // 2. Single crisp BWF two-tone PVC mat (zero z-fighting!)
  const matTex = makeCourtMatTexture(dims, maxAnisotropy);
  disposables.push(matTex);
  const matMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(dims.length + 2.8, dims.doublesWidth + 2.6),
    new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.74, metalness: 0.04 }),
  );
  matMesh.rotation.x = -Math.PI / 2;
  matMesh.position.y = 0.0;
  matMesh.receiveShadow = true;
  group.add(matMesh);

  // Subtle dark border lip around the PVC mat
  const lipMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
  const matBox = new THREE.Mesh(new THREE.BoxGeometry(dims.length + 2.88, 0.016, dims.doublesWidth + 2.68), lipMat);
  matBox.position.y = -0.009;
  group.add(matBox);

  // 3. Regulation BWF Net System (weighted bases, posts, pulley caps, top/side/bottom tapes)
  const postMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.65 });
  const accentPostMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45, metalness: 0.35 });
  for (const pz of [-dims.halfDW - 0.08, dims.halfDW + 0.08]) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.28), postMat);
    base.position.set(0, 0.04, pz);
    base.castShadow = true;
    group.add(base);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, dims.netHeightPost, 12), postMat);
    post.position.set(0, dims.netHeightPost / 2, pz);
    post.castShadow = true;
    group.add(post);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.28, 12), accentPostMat);
    sleeve.position.set(0, 0.22, pz);
    group.add(sleeve);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), accentPostMat);
    cap.position.set(0, dims.netHeightPost + 0.02, pz);
    group.add(cap);
  }

  const netTex = makeNetTexture();
  disposables.push(netTex);
  const netMat = new THREE.MeshStandardMaterial({
    map: netTex,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    roughness: 0.88,
  });
  const netPivot = new THREE.Group();
  netPivot.position.set(0, dims.netHeightCenter, 0);
  group.add(netPivot);

  const netMesh = new THREE.Mesh(new THREE.PlaneGeometry(dims.doublesWidth + 0.16, 0.76), netMat);
  netMesh.rotation.y = Math.PI / 2;
  netMesh.position.set(0, -0.38, 0);
  netPivot.add(netMesh);

  // Crisp white top tape, thin dark bottom & side tapes attached to netMesh so they sway together!
  const topTape = new THREE.Mesh(
    new THREE.BoxGeometry(0.046, 0.075, dims.doublesWidth + 0.18),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.52 }),
  );
  topTape.position.set(0, 0.38, 0);
  topTape.rotation.y = Math.PI / 2;
  topTape.castShadow = true;
  netMesh.add(topTape);

  const bottomTape = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.04, dims.doublesWidth + 0.16),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 }),
  );
  bottomTape.position.set(0, -0.38, 0);
  bottomTape.rotation.y = Math.PI / 2;
  netMesh.add(bottomTape);

  // 4. Detailed Umpire Chair (step ladder, backrest, armrests, clipboard tray)
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.48, metalness: 0.45 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.72 });
  const chairZ = dims.halfDW + 1.15;
  const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.09, 0.72), padMat);
  chairSeat.position.set(0, 1.38, chairZ);
  chairSeat.castShadow = true;
  group.add(chairSeat);

  const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.52, 0.08), chairMat);
  chairBack.position.set(0, 1.66, chairZ + 0.33);
  chairBack.castShadow = true;
  group.add(chairBack);

  for (const ax of [-0.36, 0.36]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.58), chairMat);
    arm.position.set(ax, 1.62, chairZ + 0.04);
    group.add(arm);
    const upright = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.25, 8), chairMat);
    upright.position.set(ax, 1.5, chairZ - 0.16);
    group.add(upright);
  }
  const footRest = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 0.34), chairMat);
  footRest.position.set(0, 0.92, chairZ - 0.38);
  group.add(footRest);
  const deskTray = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.04, 0.26), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.55 }));
  deskTray.position.set(0, 1.64, chairZ - 0.32);
  group.add(deskTray);
  for (const [lx, lz] of [[-0.31, -0.28], [0.31, -0.28], [-0.31, 0.28], [0.31, 0.28]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.038, 1.38, 8), chairMat);
    leg.position.set(lx, 0.69, chairZ + lz);
    leg.castShadow = true;
    group.add(leg);
  }
  for (const ry of [0.35, 0.68, 1.0]) {
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 6), chairMat);
    rung.rotation.z = Math.PI / 2;
    rung.position.set(0, ry, chairZ + 0.28);
    group.add(rung);
  }

  // Opposite service judge stool
  const sjSeat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.42), padMat);
  sjSeat.position.set(0, 0.55, -dims.halfDW - 1.05);
  group.add(sjSeat);
  const sjPost = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.54, 8), chairMat);
  sjPost.position.set(0, 0.27, -dims.halfDW - 1.05);
  group.add(sjPost);

  // 5. Branded Perimeter A-Boards (sporty broadcast aesthetic!)
  const b1 = makeBannerTexture('BULU TANGKIS 3D', 'KKG PJOK KEC. SUKOMORO', '#0C4A6E', '#38BDF8');
  const b2 = makeBannerTexture('FAIR PLAY & SPORTIF', 'STANDAR LAPANGAN BWF', '#7C2D12', '#FB923C');
  const b3 = makeBannerTexture('TEKNIK & STRATEGI', 'SERVIS · LOB · SMASH · NETTING', '#064E3B', '#34D399');
  disposables.push(b1, b2, b3);
  const boardBackMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.78 });
  const boards: Array<{ x: number; z: number; rotY: number; tex: THREE.CanvasTexture; w: number }> = [
    { x: -5.4, z: -dims.halfDW - 2.35, rotY: 0, tex: b1, w: 5.0 },
    { x: 0, z: -dims.halfDW - 2.35, rotY: 0, tex: b2, w: 5.0 },
    { x: 5.4, z: -dims.halfDW - 2.35, rotY: 0, tex: b3, w: 5.0 },
    { x: -dims.halfL - 3.35, z: -1.8, rotY: Math.PI / 2, tex: b2, w: 4.4 },
    { x: -dims.halfL - 3.35, z: 2.8, rotY: Math.PI / 2, tex: b1, w: 4.4 },
    { x: dims.halfL + 3.35, z: -1.8, rotY: -Math.PI / 2, tex: b3, w: 4.4 },
    { x: dims.halfL + 3.35, z: 2.8, rotY: -Math.PI / 2, tex: b1, w: 4.4 },
  ];
  const occludables: OccludableItem[] = [];
  for (const bd of boards) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(bd.w, 0.88, 0.14),
      [boardBackMat, boardBackMat, boardBackMat, boardBackMat, new THREE.MeshStandardMaterial({ map: bd.tex, roughness: 0.62 }), boardBackMat],
    );
    mesh.position.set(bd.x, 0.44, bd.z);
    mesh.rotation.y = bd.rotY;
    mesh.castShadow = true;
    group.add(mesh);
    occludables.push({
      object: mesh,
      pos: new THREE.Vector3(bd.x, 0.44, bd.z),
      outwardNormal: new THREE.Vector3(-Math.sin(bd.rotY), 0, -Math.cos(bd.rotY)),
      margin: -0.3,
    });
  }

  // 6. Enclosed Championship Hall Walls + Architectural Vertical Slats + Overhead Trusses & Lights
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.92, metalness: 0.04 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 });
  const slatMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.65 });

  const backWallGroup = new THREE.Group();
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(36, 8.2, 0.45), wallMat);
  backWall.position.set(0, 4.1, -10.8);
  backWallGroup.add(backWall);

  for (let sx = -15; sx <= 15; sx += 3.0) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 8.2, 0.32), slatMat);
    pillar.position.set(sx, 4.1, -10.45);
    backWallGroup.add(pillar);
  }
  group.add(backWallGroup);
  occludables.push({
    object: backWallGroup,
    pos: new THREE.Vector3(0, 4.1, -10.8),
    outwardNormal: new THREE.Vector3(0, 0, -1),
    margin: -0.4,
  });

  for (const wx of [-16.8, 16.8]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 8.2, 24), wallMat);
    sideWall.position.set(wx, 4.1, 0);
    group.add(sideWall);
    occludables.push({
      object: sideWall,
      pos: new THREE.Vector3(wx, 4.1, 0),
      outwardNormal: new THREE.Vector3(wx < 0 ? -1 : 1, 0, 0),
      margin: -0.4,
    });
  }

  // Overhead dark-steel trusses & matte LED court light bars (classic pro badminton hall!)
  const trussMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.55 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 });
  for (const tx of [-7.2, 0, 7.2]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 22), trussMat);
    beam.position.set(tx, 7.85, 0);
    group.add(beam);
  }
  for (const lz of [-4.4, 4.4]) {
    for (const lx of [-4.2, 4.2]) {
      const fixture = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 0.46), trimMat);
      fixture.position.set(lx, 7.55, lz);
      group.add(fixture);
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.28), lampMat);
      strip.rotation.x = Math.PI / 2;
      strip.position.set(lx, 7.47, lz);
      group.add(strip);
    }
  }

  // 7. Tiered Spectator Bleachers with Instanced Living Crowd!
  const stepMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
  const seatCount = 3 * 18;
  const bodyGeo = new THREE.CapsuleGeometry(0.18, 0.36, 4, 8);
  const headGeo = new THREE.SphereGeometry(0.13, 8, 8);
  const crowdBodyMat = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0 });
  const crowdHeadMat = new THREE.MeshStandardMaterial({ color: 0xd9a074, roughness: 0.78 });
  const crowdBodies = new THREE.InstancedMesh(bodyGeo, crowdBodyMat, seatCount);
  const crowdHeads = new THREE.InstancedMesh(headGeo, crowdHeadMat, seatCount);
  disposables.push(bodyGeo, headGeo, crowdBodyMat, crowdHeadMat);

  const fanSeats: Array<{ x: number; y: number; z: number; phase: number; color: THREE.Color }> = [];
  const fanPalette = [0x0284c7, 0xea580c, 0x10b981, 0xfacc15, 0x64748b, 0xec4899, 0x38bdf8, 0xe2e8f0];
  let idx = 0;
  for (let row = 0; row < 3; row++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(20.5, 0.65 + row * 0.62, 0.95), stepMat);
    step.position.set(0, (0.65 + row * 0.62) / 2, -6.9 - row * 1.05);
    group.add(step);

    for (let s = 0; s < 18; s++) {
      const fx = -8.5 + s * 1.0 + ((row % 2) * 0.25 - 0.12);
      const fy = 0.65 + row * 0.62;
      const fz = -6.9 - row * 1.05;
      const c = new THREE.Color(fanPalette[(s * 5 + row * 3) % fanPalette.length]);
      fanSeats.push({ x: fx, y: fy, z: fz, phase: (s * 0.7 + row * 1.3), color: c });
      crowdBodies.setColorAt(idx, c);
      _dummy.position.set(fx, fy + 0.34, fz);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      crowdBodies.setMatrixAt(idx, _dummy.matrix);
      _dummy.position.set(fx, fy + 0.72, fz);
      _dummy.updateMatrix();
      crowdHeads.setMatrixAt(idx, _dummy.matrix);
      idx++;
    }
  }
  crowdBodies.instanceMatrix.needsUpdate = true;
  if (crowdBodies.instanceColor) crowdBodies.instanceColor.needsUpdate = true;
  crowdHeads.instanceMatrix.needsUpdate = true;
  group.add(crowdBodies);
  group.add(crowdHeads);

  // Small court-side equipment detail: green shuttlecock tube near umpire
  const tube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.42, 10),
    new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.45 }),
  );
  tube.position.set(-0.9, 0.21, dims.halfDW + 1.15);
  group.add(tube);

  // 8. Crisp LED Scoreboard mounted on back wall (cached redraws!)
  const sbCanvas = document.createElement('canvas');
  sbCanvas.width = 640;
  sbCanvas.height = 220;
  const sbTex = new THREE.CanvasTexture(sbCanvas);
  sbTex.colorSpace = THREE.SRGBColorSpace;
  disposables.push(sbTex);

  const sbFrame = new THREE.Mesh(
    new THREE.BoxGeometry(6.6, 2.32, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.5 }),
  );
  sbFrame.position.set(0, 5.2, -10.3);
  backWallGroup.add(sbFrame);

  const scoreboardSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: sbTex, transparent: true, depthTest: true }));
  scoreboardSprite.position.set(0, 5.2, -10.12);
  scoreboardSprite.scale.set(6.2, 2.13, 1);
  backWallGroup.add(scoreboardSprite);

  let lastScoreKey = '';
  const updateScoreboard = (leftScore: number, rightScore: number, label: string, accent = '#38BDF8') => {
    const key = `${leftScore}|${rightScore}|${label}|${accent}`;
    if (key === lastScoreKey) return;
    lastScoreKey = key;
    const ctx = sbCanvas.getContext('2d')!;
    ctx.clearRect(0, 0, 640, 220);
    ctx.fillStyle = '#0B1220';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(8, 8, 624, 204, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1E293B';
    ctx.fillRect(20, 20, 600, 50);
    ctx.fillStyle = accent;
    ctx.font = '800 28px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label.toUpperCase(), 320, 46);

    ctx.fillStyle = '#38BDF8';
    ctx.font = '800 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('TIM BIRU', 148, 96);
    ctx.fillStyle = '#FB923C';
    ctx.fillText('TIM ORANYE', 492, 96);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '800 84px "Plus Jakarta Sans", monospace';
    ctx.fillText(String(leftScore), 148, 158);
    ctx.fillStyle = '#64748B';
    ctx.font = '800 54px "Plus Jakarta Sans", monospace';
    ctx.fillText('–', 320, 154);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '800 84px "Plus Jakarta Sans", monospace';
    ctx.fillText(String(rightScore), 492, 158);
    sbTex.needsUpdate = true;
  };
  updateScoreboard(11, 9, 'BULU TANGKIS 3D', '#38BDF8');

  const updateAmbient = (elapsed: number, cheerEnergy: number) => {
    const bounceAmp = 0.015 + cheerEnergy * 0.085;
    for (let i = 0; i < fanSeats.length; i++) {
      const f = fanSeats[i];
      const bob = Math.abs(Math.sin(elapsed * (2.2 + cheerEnergy * 4.5) + f.phase)) * bounceAmp;
      _dummy.position.set(f.x, f.y + 0.34 + bob, f.z);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      crowdBodies.setMatrixAt(i, _dummy.matrix);
      _dummy.position.set(f.x, f.y + 0.72 + bob * 1.15, f.z);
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
    netMesh,
    scoreboardSprite,
    updateScoreboard,
    updateAmbient,
    updateOcclusion,
    setNetSway: (amount: number) => {
      if (amount <= 0) {
        netMesh.position.x = 0;
        netMesh.rotation.z = 0;
        return;
      }
      const decay = Math.exp(-4.6 * amount);
      const osc = Math.sin(amount * 26) * decay;
      netMesh.position.x = osc * 0.05;
      netMesh.rotation.z = osc * 0.025;
    },
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

let cachedStringTex: THREE.CanvasTexture | null = null;
let cachedFeatherTex: THREE.CanvasTexture | null = null;

function buildRacket(isBlue: boolean): { racket: THREE.Group; headAnchor: THREE.Object3D } {
  const racket = new THREE.Group();
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
  const coneMat = new THREE.MeshStandardMaterial({ color: isBlue ? 0x38bdf8 : 0xfb923c, roughness: 0.4, metalness: 0.45 });
  const shaftMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.72 });
  const frameMat = new THREE.MeshStandardMaterial({ color: isBlue ? 0x0ea5e9 : 0xf97316, roughness: 0.3, metalness: 0.6 });
  if (!cachedStringTex) cachedStringTex = makeRacketStringTexture();
  const stringMat = new THREE.MeshBasicMaterial({
    map: cachedStringTex,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });

  // Handle starts inside hand at y = 0 and extends along +Y
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.02, 0.17, 10), gripMat);
  grip.position.y = 0.02;
  racket.add(grip);

  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.019, 0.055, 10), coneMat);
  cone.position.y = 0.125;
  racket.add(cone);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.0085, 0.26, 8), shaftMat);
  shaft.position.y = 0.28;
  racket.add(shaft);

  // T-joint collar
  const tJoint = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.024, 0.018), frameMat);
  tJoint.position.y = 0.415;
  racket.add(tJoint);

  // Isometric oval frame facing forward (+Z)
  const head = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.011, 8, 28), frameMat);
  head.scale.set(0.86, 1.18, 1);
  head.position.y = 0.56;
  head.castShadow = true;
  racket.add(head);

  const strings = new THREE.Mesh(new THREE.CircleGeometry(0.108, 24), stringMat);
  strings.scale.set(0.86, 1.18, 1);
  strings.position.y = 0.56;
  racket.add(strings);

  const headAnchor = new THREE.Object3D();
  headAnchor.position.set(0, 0.56, 0.02);
  racket.add(headAnchor);

  // Mounted in right hand pointing straight outward along forearm (-Y) or forward (+Z)
  racket.position.set(0, -0.26, 0.02);
  racket.rotation.set(Math.PI * 0.55, 0, 0);

  return { racket, headAnchor };
}

export function buildShuttlecock(): THREE.Group {
  const g = new THREE.Group();
  const cork = new THREE.Mesh(
    new THREE.SphereGeometry(0.038, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.48 }),
  );
  cork.castShadow = true;
  g.add(cork);

  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.038, 0.038, 0.016, 12),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 }),
  );
  band.position.y = 0.02;
  g.add(band);

  if (!cachedFeatherTex) cachedFeatherTex = makeFeatherTexture();
  const skirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.034, 0.125, 16, 1, true),
    new THREE.MeshStandardMaterial({
      map: cachedFeatherTex,
      transparent: true,
      alphaTest: 0.1,
      side: THREE.DoubleSide,
      roughness: 0.5,
    }),
  );
  skirt.position.y = 0.082;
  g.add(skirt);
  return g;
}

function drawBadge(canvas: HTMLCanvasElement, player: BadmintonPlayerData) {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const role = BADMINTON_ROLE_MAP[player.role];
  const bg = player.team === 'blue' ? '#0284C7' : player.team === 'orange' ? '#EA580C' : '#059669';
  const border = player.team === 'blue' ? '#BAE6FD' : player.team === 'orange' ? '#FED7AA' : '#A7F3D0';

  ctx.fillStyle = 'rgba(15,23,42,0.92)';
  ctx.strokeStyle = border;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(8, 8, w - 16, h - 16, 22);
  ctx.fill();
  ctx.stroke();

  // Number box
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(18, 18, 66, h - 36, 14);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 34px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(player.role === 'UMP' ? 'W' : String(player.number), 51, h / 2 + 2);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 30px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(player.name.split(' ')[0], 98, 44);
  ctx.fillStyle = border;
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(player.role === 'UMP' ? 'WASIT' : role.shortName.toUpperCase(), 98, 78);
}

export function buildBadmintonPlayer(
  player: BadmintonPlayerData,
  shadowTex: THREE.CanvasTexture,
): BadmintonPlayerRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const isBlue = player.team === 'blue';
  const isOfficial = player.team === 'official';
  const jerseyHex = isOfficial ? '#047857' : isBlue ? '#0284C7' : '#EA580C';
  const accentHex = isOfficial ? '#A7F3D0' : isBlue ? '#E0F2FE' : '#FFEDD5';
  const ringHex = isOfficial ? 0x10b981 : isBlue ? 0x38bdf8 : 0xfb923c;
  const skinColor = SKIN_TONES[Math.abs(player.number + player.name.length) % SKIN_TONES.length];
  const hairColor = HAIR_COLORS[Math.abs(player.number * 3 + player.name.length) % HAIR_COLORS.length];

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.65, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.85 });
  const jerseyTex = makeJerseyTexture(jerseyHex, accentHex, isOfficial ? 'W' : String(player.number), '#FFFFFF');
  const torsoMat = new THREE.MeshStandardMaterial({ map: jerseyTex, roughness: 0.54, metalness: 0.05 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(jerseyHex), roughness: 0.54, metalness: 0.05 });
  const shortsMat = new THREE.MeshStandardMaterial({ color: isOfficial ? 0x0f172a : isBlue ? 0x0f172a : 0x1e293b, roughness: 0.78 });
  const sockMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.82 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: isBlue ? 0x0284c7 : isOfficial ? 0x1e293b : 0xf97316, roughness: 0.46, metalness: 0.08 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.68 }); // non-marking gum sole!
  const bandMat = new THREE.MeshStandardMaterial({ color: isBlue ? 0xe0f2fe : 0xfef08a, roughness: 0.6 });

  // Sculpted Pelvis / Hips anchored cleanly at y = 0.88
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.19, 0.18, 16), shortsMat);
  hips.position.y = 0.88;
  hips.castShadow = true;
  bodyPivot.add(hips);

  // Tapered Athletic Torso (replaces boxy rectangle!)
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.94, 0);
  bodyPivot.add(torsoPivot);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.17, 0.54, 18), torsoMat);
  torso.scale.set(1.06, 1, 0.72);
  torso.position.y = 0.27;
  torso.castShadow = true;
  torsoPivot.add(torso);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.072, 0.1, 10), skinMat);
  neck.position.y = 0.58;
  torsoPivot.add(neck);

  // Head + Stylized Hair + Optional Headband
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.63, 0);
  torsoPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 18, 14), skinMat);
  head.position.y = 0.145;
  head.scale.set(0.95, 1.06, 0.98);
  head.castShadow = true;
  headPivot.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hair.position.set(0, 0.165, -0.015);
  hair.scale.set(0.97, 1.02, 1.02);
  headPivot.add(hair);

  if (!isOfficial) {
    const headband = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.015, 6, 20), bandMat);
    headband.rotation.x = Math.PI / 2;
    headband.position.y = 0.21;
    headband.scale.set(0.96, 1.02, 1);
    headPivot.add(headband);
  }

  // Sculpted Arms with Rounded Shoulders, Jersey Sleeves, Elbows & Wristbands
  const makeArm = (side: -1 | 1) => {
    const sh = new THREE.Group();
    sh.position.set(side * 0.245, 0.47, 0);

    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), sleeveMat);
    shoulderCap.castShadow = true;
    sh.add(shoulderCap);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.064, 0.125, 12), sleeveMat);
    sleeve.position.y = -0.065;
    sleeve.castShadow = true;
    sh.add(sleeve);

    const up = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.05, 0.19, 12), skinMat);
    up.position.y = -0.175;
    up.castShadow = true;
    sh.add(up);

    const fo = new THREE.Group();
    fo.position.set(0, -0.275, 0);
    sh.add(fo);

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.049, 10, 10), skinMat);
    fo.add(elbow);

    const lo = new THREE.Mesh(new THREE.CylinderGeometry(0.049, 0.04, 0.23, 12), skinMat);
    lo.position.y = -0.12;
    lo.castShadow = true;
    fo.add(lo);

    if (!isOfficial) {
      const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.042, 0.045, 10), bandMat);
      wrist.position.y = -0.21;
      fo.add(wrist);
    }

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), skinMat);
    hand.scale.set(0.85, 1.15, 0.68);
    hand.position.y = -0.255;
    fo.add(hand);

    torsoPivot.add(sh);
    return { sh, fo };
  };
  const lArm = makeArm(-1);
  const rArm = makeArm(1);

  const { racket, headAnchor } = buildRacket(isBlue);
  if (!isOfficial) rArm.fo.add(racket);

  // Sculpted Legs with Shorts Cuffs, Knees, Socks & Two-Part Court Sneakers (sole flush at y = 0.00!)
  const makeLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.118, 0.88, 0);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.09, 0.21, 12), shortsMat);
    cuff.position.y = -0.085;
    cuff.castShadow = true;
    hip.add(cuff);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.068, 0.23, 12), skinMat);
    thigh.position.y = -0.255;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.38, 0);
    hip.add(knee);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 10), skinMat);
    knee.add(kneeCap);

    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.049, 0.24, 12), skinMat);
    calf.position.y = -0.14;
    calf.castShadow = true;
    knee.add(calf);

    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.052, 0.15, 12), sockMat);
    sock.position.y = -0.32;
    knee.add(sock);

    // Sneaker bottom sits at EXACTLY y = -0.50 -> world 0.88 - 0.38 - 0.50 = 0.00!
    const shoeUpper = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.072, 0.24), shoeMat);
    shoeUpper.position.set(0, -0.436, 0.042);
    shoeUpper.castShadow = true;
    knee.add(shoeUpper);

    const shoeSole = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.03, 0.255), soleMat);
    shoeSole.position.set(0, -0.485, 0.042);
    shoeSole.receiveShadow = true;
    knee.add(shoeSole);

    bodyPivot.add(hip);
    return { hip, knee };
  };
  const lLeg = makeLeg(-1);
  const rLeg = makeLeg(1);

  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 1.1),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.7 }),
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.012;
  group.add(shadowMesh);

  const highlightRing = new THREE.Mesh(
    new THREE.RingGeometry(0.4, 0.5, 28),
    new THREE.MeshBasicMaterial({ color: ringHex, side: THREE.DoubleSide, transparent: true, opacity: 0.62 }),
  );
  highlightRing.rotation.x = -Math.PI / 2;
  highlightRing.position.y = 0.018;
  group.add(highlightRing);

  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 1.9, 10),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  hitMesh.position.y = 0.95;
  hitMesh.userData.playerId = player.id;
  group.add(hitMesh);

  const badgeCanvas = document.createElement('canvas');
  badgeCanvas.width = 280;
  badgeCanvas.height = 108;
  drawBadge(badgeCanvas, player);
  const badgeTexture = new THREE.CanvasTexture(badgeCanvas);
  badgeTexture.colorSpace = THREE.SRGBColorSpace;
  const badgeSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: badgeTexture, transparent: true, depthTest: true }),
  );
  badgeSprite.scale.set(1.18, 0.45, 1);
  badgeSprite.position.set(0, 2.22, 0);
  badgeSprite.renderOrder = 6;
  group.add(badgeSprite);

  return {
    id: player.id,
    team: player.team,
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
    racketGroup: racket,
    racketHeadAnchor: headAnchor,
    shadowMesh,
    highlightRing,
    badgeSprite,
    badgeCanvas,
    badgeTexture,
    hitMesh,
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
  sp.scale.set(2.35, 0.5, 1);
  sp.renderOrder = 4;
  return sp;
}

export function buildBadmintonDimensionOverlay(dims: BadmintonCourtDims): THREE.Group {
  const g = new THREE.Group();
  const len = makeDimSign('Panjang: 13,4 m', '#38BDF8');
  len.position.set(0, 0.55, -dims.halfDW - 1.35);
  g.add(len);

  const wid = makeDimSign('Ganda: 6,1 m · Tunggal: 5,18 m', '#34D399');
  wid.scale.set(2.9, 0.52, 1);
  wid.position.set(-dims.halfL - 1.7, 0.55, 0);
  g.add(wid);

  const net = makeDimSign('Net: 1,55 m', '#FACC15');
  net.position.set(0, dims.netHeightPost + 0.55, -dims.halfDW - 0.5);
  g.add(net);

  const srv = makeDimSign('Servis Pendek: 1,98 m', '#FB923C');
  srv.position.set(dims.shortServiceDist, 0.5, dims.halfDW + 1.15);
  g.add(srv);
  return g;
}

export type BadmintonZoneMode =
  | 'none'
  | 'singles'
  | 'doubles'
  | 'serve_singles'
  | 'serve_doubles'
  | 'footwork_6'
  | 'foot_fault';

export interface BadmintonZoneOverlayRefs {
  group: THREE.Group;
  setMode: (mode: BadmintonZoneMode, activeCornerIdx?: number) => void;
  dispose: () => void;
}

export const FOOTWORK_6_CORNERS: Array<{ x: number; z: number; label: string }> = [
  { x: -1.45, z: -1.85, label: '1 · Depan Kiri' },
  { x: -1.45, z: 1.85, label: '2 · Depan Kanan' },
  { x: -3.55, z: -2.15, label: '3 · Samping Kiri' },
  { x: -3.55, z: 2.15, label: '4 · Samping Kanan' },
  { x: -5.65, z: -1.95, label: '5 · Belakang Kiri' },
  { x: -5.65, z: 1.95, label: '6 · Belakang Kanan' },
];

export const FOOTWORK_CENTER = { x: -3.55, z: 0 };

function makeCornerPadTexture(num: string): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2 - 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '800 58px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(num, size / 2, size / 2 + 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFloorBorder(
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  color: number,
  thickness = 0.08,
  y = 0.011,
): { group: THREE.Group; disposables: Array<{ dispose: () => void }> } {
  const g = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  disposables.push(mat);

  const w = maxX - minX;
  const d = maxZ - minZ;
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;

  const hGeo = new THREE.PlaneGeometry(w + thickness, thickness);
  const vGeo = new THREE.PlaneGeometry(thickness, d + thickness);
  disposables.push(hGeo, vGeo);

  for (const sz of [minZ, maxZ]) {
    const m = new THREE.Mesh(hGeo, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(cx, y, sz);
    g.add(m);
  }
  for (const sx of [minX, maxX]) {
    const m = new THREE.Mesh(vGeo, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(sx, y, cz);
    g.add(m);
  }
  return { group: g, disposables };
}

function makeFloorFill(
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  color: number,
  opacity = 0.16,
  y = 0.006,
): { mesh: THREE.Mesh; disposables: Array<{ dispose: () => void }> } {
  const geo = new THREE.PlaneGeometry(maxX - minX, maxZ - minZ);
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set((minX + maxX) / 2, y, (minZ + maxZ) / 2);
  return { mesh, disposables: [geo, mat] };
}

export function buildBadmintonZoneOverlay(dims: BadmintonCourtDims): BadmintonZoneOverlayRefs {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  // 1. Singles court boundary highlight (teal-cyan)
  const singlesGroup = new THREE.Group();
  const sf = makeFloorFill(-dims.halfL, dims.halfL, -dims.halfSW, dims.halfSW, 0x38bdf8, 0.13);
  const sb = makeFloorBorder(-dims.halfL, dims.halfL, -dims.halfSW, dims.halfSW, 0x38bdf8, 0.09, 0.012);
  singlesGroup.add(sf.mesh, sb.group);
  disposables.push(...sf.disposables, ...sb.disposables);
  group.add(singlesGroup);

  // 2. Doubles court boundary highlight (emerald)
  const doublesGroup = new THREE.Group();
  const df = makeFloorFill(-dims.halfL, dims.halfL, -dims.halfDW, dims.halfDW, 0x34d399, 0.11);
  const db = makeFloorBorder(-dims.halfL, dims.halfL, -dims.halfDW, dims.halfDW, 0x34d399, 0.09, 0.012);
  doublesGroup.add(df.mesh, db.group);
  disposables.push(...df.disposables, ...db.disposables);
  group.add(doublesGroup);

  // 3. Diagonal Service Box (Singles: back baseline, width halfSW)
  const serveSinglesGroup = new THREE.Group();
  const ss1f = makeFloorFill(-dims.halfL, -dims.shortServiceDist, -dims.halfSW, 0, 0x38bdf8, 0.2);
  const ss1b = makeFloorBorder(-dims.halfL, -dims.shortServiceDist, -dims.halfSW, 0, 0x38bdf8, 0.08, 0.013);
  const ss2f = makeFloorFill(dims.shortServiceDist, dims.halfL, 0, dims.halfSW, 0xfacc15, 0.22);
  const ss2b = makeFloorBorder(dims.shortServiceDist, dims.halfL, 0, dims.halfSW, 0xfacc15, 0.08, 0.013);
  serveSinglesGroup.add(ss1f.mesh, ss1b.group, ss2f.mesh, ss2b.group);
  disposables.push(...ss1f.disposables, ...ss1b.disposables, ...ss2f.disposables, ...ss2b.disposables);
  group.add(serveSinglesGroup);

  // 4. Diagonal Service Box (Doubles: shorter back line -0.76m, wider halfDW)
  const serveDoublesGroup = new THREE.Group();
  const dBack = dims.halfL - dims.longServiceDoublesInset;
  const sd1f = makeFloorFill(-dBack, -dims.shortServiceDist, -dims.halfDW, 0, 0x38bdf8, 0.2);
  const sd1b = makeFloorBorder(-dBack, -dims.shortServiceDist, -dims.halfDW, 0, 0x38bdf8, 0.08, 0.013);
  const sd2f = makeFloorFill(dims.shortServiceDist, dBack, 0, dims.halfDW, 0xfacc15, 0.22);
  const sd2b = makeFloorBorder(dims.shortServiceDist, dBack, 0, dims.halfDW, 0xfacc15, 0.08, 0.013);
  serveDoublesGroup.add(sd1f.mesh, sd1b.group, sd2f.mesh, sd2b.group);
  disposables.push(...sd1f.disposables, ...sd1b.disposables, ...sd2f.disposables, ...sd2b.disposables);
  group.add(serveDoublesGroup);

  // 5. Foot-fault red glowing short service line
  const footFaultGroup = new THREE.Group();
  const ffGeo = new THREE.PlaneGeometry(0.18, dims.doublesWidth + 0.2);
  const ffMat = new THREE.MeshBasicMaterial({
    color: 0xf43f5e,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const ffMesh = new THREE.Mesh(ffGeo, ffMat);
  ffMesh.rotation.x = -Math.PI / 2;
  ffMesh.position.set(-dims.shortServiceDist, 0.016, 0);
  footFaultGroup.add(ffMesh);
  disposables.push(ffGeo, ffMat);
  group.add(footFaultGroup);

  // 6. Footwork 6-Corner shadow guides (center ring + spokes + numbered corner pads + active ring)
  const footworkGroup = new THREE.Group();
  const centerRingGeo = new THREE.RingGeometry(0.26, 0.36, 28);
  const centerRingMat = new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide, transparent: true, opacity: 0.75, depthWrite: false });
  const centerRing = new THREE.Mesh(centerRingGeo, centerRingMat);
  centerRing.rotation.x = -Math.PI / 2;
  centerRing.position.set(FOOTWORK_CENTER.x, 0.013, FOOTWORK_CENTER.z);
  footworkGroup.add(centerRing);
  disposables.push(centerRingGeo, centerRingMat);

  const spokeMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 });
  disposables.push(spokeMat);
  const padGeo = new THREE.PlaneGeometry(0.72, 0.72);
  disposables.push(padGeo);

  const activeGeo = new THREE.RingGeometry(0.38, 0.52, 28);
  const activeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.92, depthWrite: false });
  const activeRing = new THREE.Mesh(activeGeo, activeMat);
  activeRing.rotation.x = -Math.PI / 2;
  activeRing.position.y = 0.018;
  footworkGroup.add(activeRing);
  disposables.push(activeGeo, activeMat);

  FOOTWORK_6_CORNERS.forEach((c, idx) => {
    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(FOOTWORK_CENTER.x, 0.012, FOOTWORK_CENTER.z),
      new THREE.Vector3(c.x, 0.012, c.z),
    ]);
    footworkGroup.add(new THREE.Line(lineGeo, spokeMat));
    disposables.push(lineGeo);

    const tex = makeCornerPadTexture(String(idx + 1));
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
    const pad = new THREE.Mesh(padGeo, mat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(c.x, 0.014, c.z);
    footworkGroup.add(pad);
    disposables.push(tex, mat);
  });
  group.add(footworkGroup);

  const setMode = (mode: BadmintonZoneMode, activeCornerIdx = -1) => {
    singlesGroup.visible = mode === 'singles';
    doublesGroup.visible = mode === 'doubles';
    serveSinglesGroup.visible = mode === 'serve_singles';
    serveDoublesGroup.visible = mode === 'serve_doubles';
    footFaultGroup.visible = mode === 'foot_fault';
    footworkGroup.visible = mode === 'footwork_6';
    if (mode === 'footwork_6') {
      if (activeCornerIdx >= 0 && activeCornerIdx < FOOTWORK_6_CORNERS.length) {
        const c = FOOTWORK_6_CORNERS[activeCornerIdx];
        activeRing.visible = true;
        activeRing.position.set(c.x, 0.018, c.z);
      } else {
        activeRing.visible = true;
        activeRing.position.set(FOOTWORK_CENTER.x, 0.018, FOOTWORK_CENTER.z);
      }
    }
  };
  setMode('none');

  return {
    group,
    setMode,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
