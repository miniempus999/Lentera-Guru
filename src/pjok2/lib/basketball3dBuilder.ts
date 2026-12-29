import * as THREE from 'three';
import { updatePerimeterVisibility, type OccludableItem } from './cameraOcclusion';
import {
  BASKETBALL_ROLE_MAP,
  type BasketballCourtDims,
  type BasketballPlayerData,
} from './basketballData';

const SKIN_TONES = [0xe8b48a, 0xd89f72, 0xf1c27d, 0xc68642];
const HAIR_COLORS = [0x1f2937, 0x3b2314, 0x111827, 0x4b2e19];

export interface BasketballAthleteRig {
  id: string;
  team: 'blue' | 'orange';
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

export interface AnimatedBasketballRig {
  group: THREE.Group;
  ball: THREE.Mesh;
  shadow: THREE.Mesh;
  arcBeads: THREE.InstancedMesh;
  arcBeadCount: number;
  targetRing: THREE.Mesh;
  rippleRing: THREE.Mesh;
}

export interface BasketballScoreboardHandle {
  group: THREE.Group;
  update: (blue: number, orange: number, shotClock: number, quarter: number, banner?: string) => void;
  dispose: () => void;
}

export interface BasketballHoopHandle {
  group: THREE.Group;
  rimWorldPos: THREE.Vector3;
  netMesh: THREE.Mesh;
  rimMesh: THREE.Mesh;
  shotClockSprite: THREE.Sprite;
  ledBorderMat: THREE.MeshBasicMaterial;
  updateShotClock: (seconds: number, alarm?: boolean) => void;
  dispose: () => void;
}

export interface BasketballArenaDynamicRefs {
  group: THREE.Group;
  updateAmbient: (elapsed: number, cheerEnergy: number) => void;
  updateOcclusion: (cameraPos: THREE.Vector3) => void;
  dispose: () => void;
}

export function createSoftShadowTexture(): THREE.CanvasTexture {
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

function makeBasketballJerseyTexture(
  jerseyHex: string,
  accentHex: string,
  numStr: string,
  textHex: string,
): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = jerseyHex;
  ctx.fillRect(0, 0, w, h);

  // Subtle breathable mesh diagonal pattern
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 16; i++) {
    ctx.fillRect(i * 32, 0, 12, h);
  }

  // Collar trim, bottom hem & athletic side panels
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, w, 24);
  ctx.fillRect(0, h - 18, w, 18);
  ctx.fillRect(116, 0, 22, h);
  ctx.fillRect(374, 0, 22, h);

  // Thin white accent stripe inside side panels
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(124, 0, 6, h);
  ctx.fillRect(382, 0, 6, h);

  // Front & back jersey numbers (Cylinder seam at u=0/1)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textHex;
  ctx.font = '900 120px "Outfit", sans-serif';
  ctx.fillText(numStr, w * 0.5, h * 0.54);
  ctx.fillText(numStr, 0, h * 0.54);
  ctx.fillText(numStr, w, h * 0.54);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBasketballNetTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.lineWidth = 10;
  const step = 42;
  for (let i = -size; i <= size * 2; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size * 0.85, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i, size);
    ctx.lineTo(i + size * 0.85, 0);
    ctx.stroke();
  }

  // Horizontal knot ring near top
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.96)';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.lineTo(size, 12);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

function createMapleCourtTexture(dims: BasketballCourtDims, maxAnisotropy: number): THREE.CanvasTexture {
  const padM = 2.4;
  const totalL = dims.length + padM * 2;
  const totalW = dims.width + padM * 2;
  const w = 2048;
  const h = Math.round((totalW / totalL) * w);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const toX = (mx: number) => ((mx + totalL / 2) / totalL) * w;
  const toY = (mz: number) => ((mz + totalW / 2) / totalW) * h;
  const pxX = (m: number) => (m / totalL) * w;
  const pxY = (m: number) => (m / totalW) * h;
  const px = (m: number) => (pxX(m) + pxY(m)) * 0.5;

  // Deep royal-navy arena apron around the maple wood
  ctx.fillStyle = '#0F274D';
  ctx.fillRect(0, 0, w, h);

  // Subtle geometric sideline carpet pattern on apron
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let i = 0; i < w; i += 64) {
    ctx.fillRect(i, 0, 2, h);
  }

  const ox = toX(-dims.halfL);
  const oy = toY(-dims.halfW);
  const cw = pxX(dims.length);
  const ch = pxY(dims.width);

  // Warm bronze-orange outer perimeter band
  ctx.fillStyle = '#B45309';
  ctx.fillRect(ox - 16, oy - 16, cw + 32, ch + 32);

  // Maple hardwood playing surface
  ctx.save();
  ctx.beginPath();
  ctx.rect(ox, oy, cw, ch);
  ctx.clip();

  ctx.fillStyle = '#AD723C';
  ctx.fillRect(ox, oy, cw, ch);

  const plankH = Math.max(7, Math.round(ch / 54));
  const tones = ['#B87D44', '#A46B36', '#BC8148', '#9B6330', '#B0753E', '#C1874D'];
  let row = 0;
  for (let y = oy; y < oy + ch; y += plankH) {
    let x = ox - ((row * 47) % 140);
    let idx = row;
    while (x < ox + cw) {
      const len = 96 + ((idx * 37) % 88);
      ctx.fillStyle = tones[(row * 5 + idx) % tones.length];
      ctx.fillRect(x, y, len, plankH - 1);
      // Wood plank seam
      ctx.fillStyle = 'rgba(72, 38, 12, 0.22)';
      ctx.fillRect(x, y + plankH - 1, len, 1.2);
      ctx.fillRect(x + len - 1, y, 1.2, plankH);
      // Fine grain streak inside plank
      ctx.fillStyle = 'rgba(255, 224, 180, 0.05)';
      ctx.fillRect(x + 4, y + plankH * 0.35, len - 8, 1.5);
      x += len;
      idx++;
    }
    row++;
  }

  // Subtle overhead arena gloss reflection (zero blinding glare!)
  const sheen = ctx.createRadialGradient(toX(0), toY(0), px(1.5), toX(0), toY(0), px(dims.length * 0.55));
  sheen.addColorStop(0, 'rgba(255, 240, 210, 0.08)');
  sheen.addColorStop(0.55, 'rgba(255, 232, 195, 0.03)');
  sheen.addColorStop(1, 'rgba(18, 12, 6, 0.16)');
  ctx.fillStyle = sheen;
  ctx.fillRect(ox, oy, cw, ch);

  const lineW = Math.max(4, px(0.06));
  const drawHalfMarkings = (side: 1 | -1) => {
    const baseX = side * dims.halfL;
    const keyEndX = baseX - side * dims.keyLength;
    const rx = Math.min(toX(baseX), toX(keyEndX));
    const rw = Math.abs(toX(baseX) - toX(keyEndX));
    const ry = toY(-dims.keyWidth / 2);
    const rh = pxY(dims.keyWidth);

    // Paint area (deep royal navy with gold inner lane rim)
    ctx.fillStyle = side > 0 ? '#132E5C' : '#9A3412';
    ctx.fillRect(rx, ry, rw, rh);

    // Subtle sheen on painted key
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(rx, ry, rw, rh * 0.45);

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = lineW;
    ctx.strokeRect(rx, ry, rw, rh);

    // Free-throw circle (solid toward court, dashed inside key)
    const ftCx = toX(keyEndX);
    const ftCy = toY(0);
    const ftR = px(1.8);
    ctx.beginPath();
    ctx.arc(ftCx, ftCy, ftR, side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, side > 0 ? Math.PI * 1.5 : Math.PI * 0.5, false);
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    ctx.save();
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.arc(ftCx, ftCy, ftR, side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5, side > 0 ? Math.PI * 0.5 : Math.PI * 1.5, false);
    ctx.stroke();
    ctx.restore();

    // Orange inner top-of-key semi-circle tint
    ctx.fillStyle = 'rgba(234, 88, 12, 0.25)';
    ctx.beginPath();
    ctx.arc(ftCx, ftCy, ftR, 0, Math.PI * 2);
    ctx.fill();

    // Restricted area no-charge semicircle around rim
    const hoopX = toX(side * dims.rimX);
    ctx.beginPath();
    ctx.arc(hoopX, ftCy, px(1.25), side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, side > 0 ? Math.PI * 1.5 : Math.PI * 0.5);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = lineW;
    ctx.stroke();

    // Rebound lane tick marks (FIBA)
    const ticks = [1.75, 2.75, 3.75, 4.75];
    for (let i = 0; i < ticks.length; i++) {
      const d = ticks[i];
      if (d > dims.keyLength - 0.35) continue;
      const tx = toX(baseX - side * d);
      ctx.lineWidth = i === 1 ? lineW * 1.8 : lineW;
      ctx.beginPath();
      ctx.moveTo(tx, ry);
      ctx.lineTo(tx, ry - pxY(0.18));
      ctx.moveTo(tx, ry + rh);
      ctx.lineTo(tx, ry + rh + pxY(0.18));
      ctx.stroke();
    }

    // FIXED Three-point arc (exact math so corner straight lines stay on court!)
    const tpR = dims.threePtRadius;
    const cornerZ = Math.min(dims.halfW - 0.9, tpR - 0.15);
    const dxCorner = Math.sqrt(Math.max(0.01, tpR * tpR - cornerZ * cornerZ));
    const angle = Math.atan2(cornerZ, dxCorner); // radians from -X (right hoop) or +X (left hoop)
    const joinX = side > 0 ? dims.rimX - dxCorner : -dims.rimX + dxCorner;

    ctx.lineWidth = lineW * 1.08;
    ctx.strokeStyle = '#FFFFFF';
    ctx.beginPath();
    if (side > 0) {
      // Right hoop: arc bows left around hoopX
      ctx.moveTo(toX(dims.halfL), toY(-cornerZ));
      ctx.lineTo(toX(joinX), toY(-cornerZ));
      ctx.arc(hoopX, ftCy, px(tpR), Math.PI + angle, Math.PI - angle, true);
      ctx.lineTo(toX(dims.halfL), toY(cornerZ));
    } else {
      // Left hoop: arc bows right around hoopX
      ctx.moveTo(toX(-dims.halfL), toY(-cornerZ));
      ctx.lineTo(toX(joinX), toY(-cornerZ));
      ctx.arc(hoopX, ftCy, px(tpR), -angle, angle, false);
      ctx.lineTo(toX(-dims.halfL), toY(cornerZ));
    }
    ctx.stroke();
  };

  drawHalfMarkings(1);
  if (!dims.isHalfCourt) {
    drawHalfMarkings(-1);

    // Mid-court division line
    ctx.beginPath();
    ctx.moveTo(toX(0), oy);
    ctx.lineTo(toX(0), oy + ch);
    ctx.lineWidth = lineW * 1.08;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    // Center court emblem circle
    ctx.beginPath();
    ctx.arc(toX(0), toY(0), px(dims.centerCircleR), 0, Math.PI * 2);
    ctx.fillStyle = '#0F274D';
    ctx.fill();
    ctx.lineWidth = lineW * 1.15;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(toX(0), toY(0), px(dims.centerCircleR * 0.84), 0, Math.PI * 2);
    ctx.fillStyle = '#EA580C';
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${Math.max(16, Math.round(px(0.58)))}px "Outfit", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PJOK', toX(0), toY(0) - px(0.28));
    ctx.font = `800 ${Math.max(11, Math.round(px(0.3)))}px "Outfit", sans-serif`;
    ctx.fillText('BASKETBALL', toX(0), toY(0) + px(0.34));
  } else {
    // Half-court top check-ball circle
    ctx.beginPath();
    ctx.arc(toX(-dims.halfL), toY(0), px(dims.centerCircleR), -Math.PI / 2, Math.PI / 2);
    ctx.fillStyle = '#EA580C';
    ctx.fill();
    ctx.lineWidth = lineW;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
  }

  ctx.restore();

  // Crisp outer court boundary
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = lineW * 1.25;
  ctx.strokeRect(ox, oy, cw, ch);

  // Subtle sideline typography on apron
  ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
  ctx.font = `800 ${Math.max(16, Math.round(px(0.62)))}px "Outfit", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('KKG PJOK KEC. SUKOMORO', toX(0), toY(dims.halfW + 1.15));
  ctx.fillText('FIBA ARENA · BOLA BASKET', toX(0), toY(-dims.halfW - 1.15));

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function buildBasketballCourtMesh(dims: BasketballCourtDims, maxAnisotropy: number): THREE.Mesh {
  const padM = 2.4;
  const geo = new THREE.PlaneGeometry(dims.length + padM * 2, dims.width + padM * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({
    map: createMapleCourtTexture(dims, maxAnisotropy),
    roughness: 0.58,
    metalness: 0.03,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.name = 'basketball_court_floor';
  return mesh;
}

function drawShotClockCanvas(canvas: HTMLCanvasElement, seconds: number, alarm = false): void {
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#090d14';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = alarm ? '#EF4444' : '#334155';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
  ctx.fillStyle = alarm ? '#FF4D4D' : seconds <= 5 ? '#F59E0B' : '#EF4444';
  ctx.font = 'bold 84px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const txt = Math.max(0, Math.ceil(seconds)).toString().padStart(2, '0');
  ctx.fillText(txt, canvas.width / 2, canvas.height / 2 + 4);
}

export function buildBasketballHoop(
  side: 1 | -1,
  dims: BasketballCourtDims,
  maxAnisotropy = 4,
): BasketballHoopHandle {
  const group = new THREE.Group();
  const baseX = side * (dims.halfL + 1.25);
  const boardX = side * dims.backboardX;
  const rimX = side * dims.rimX;
  const dirToCenter = -side;

  const darkSteel = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.4, metalness: 0.72 });
  const padMat = new THREE.MeshStandardMaterial({
    color: side > 0 ? '#0F274D' : '#9A3412',
    roughness: 0.65,
    metalness: 0.08,
  });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#EA580C', roughness: 0.36, metalness: 0.45 });

  // Heavy rolling hydraulic stanchion base
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.72, 1.5), padMat);
  base.position.set(baseX, 0.36, 0);
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.08, 1.56), new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.4 }));
  baseTrim.position.set(baseX, 0.73, 0);
  group.add(baseTrim);

  // Angled heavy vertical stanchion mast + safety padding
  const mast = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.6, 0.28), darkSteel);
  mast.position.set(baseX, 2.0, 0);
  mast.castShadow = true;
  group.add(mast);

  const frontPad = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.15, 0.44), padMat);
  frontPad.position.set(baseX + dirToCenter * 0.14, 1.5, 0);
  frontPad.castShadow = true;
  group.add(frontPad);

  // Horizontal extension boom connecting mast to backboard
  const boomLen = Math.abs(baseX - boardX);
  const boom = new THREE.Mesh(new THREE.BoxGeometry(boomLen + 0.16, 0.24, 0.26), darkSteel);
  boom.position.set((baseX + boardX) / 2, 3.45, 0);
  boom.castShadow = true;
  group.add(boom);

  // Twin diagonal support struts
  for (const sz of [-0.14, 0.14]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, boomLen * 1.15, 8), darkSteel);
    strut.position.set((baseX + boardX) / 2, 2.95, sz);
    strut.rotation.z = side * 0.48;
    group.add(strut);
  }

  // Tempered crystal-clear glass backboard (no muddy transmission artifact!)
  const bw = dims.backboardWidth;
  const bh = dims.backboardHeight;
  const by = dims.backboardBottomY + bh / 2;
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#E0F2FE',
    transparent: true,
    opacity: 0.34,
    roughness: 0.08,
    metalness: 0.25,
    side: THREE.DoubleSide,
  });
  const boardGlass = new THREE.Mesh(new THREE.BoxGeometry(0.05, bh, bw), glassMat);
  boardGlass.position.set(boardX, by, 0);
  group.add(boardGlass);

  // FIBA white perimeter frame + bottom safety pad + LED buzzer light border
  const frameWhite = new THREE.MeshBasicMaterial({ color: '#F8FAFC' });
  const ledBorderMat = new THREE.MeshBasicMaterial({ color: '#334155' });
  const fTop = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.065, bw + 0.08), frameWhite);
  fTop.position.set(boardX, by + bh / 2, 0);
  const fBot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, bw + 0.1), padMat);
  fBot.position.set(boardX, by - bh / 2, 0);
  const fL = new THREE.Mesh(new THREE.BoxGeometry(0.075, bh, 0.065), frameWhite);
  fL.position.set(boardX, by, -bw / 2);
  const fR = new THREE.Mesh(new THREE.BoxGeometry(0.075, bh, 0.065), frameWhite);
  fR.position.set(boardX, by, bw / 2);
  group.add(fTop, fBot, fL, fR);

  // LED red shot-clock buzzer strip behind outer perimeter
  const ledTop = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, bw + 0.12), ledBorderMat);
  ledTop.position.set(boardX, by + bh / 2 + 0.035, 0);
  group.add(ledTop);

  // Crisp red shooter's target square on front face of backboard
  const sqMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', side: THREE.DoubleSide });
  const sqX = boardX + dirToCenter * 0.032;
  const sqY = dims.rimHeight + 0.24;
  const mkBar = (lenZ: number, lenY: number, oy: number, oz: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(lenZ, lenY), sqMat);
    m.rotation.y = Math.PI / 2;
    m.position.set(sqX, sqY + oy, oz);
    return m;
  };
  group.add(
    mkBar(0.59, 0.05, 0.225, 0),
    mkBar(0.59, 0.05, -0.225, 0),
    mkBar(0.05, 0.45, 0, -0.27),
    mkBar(0.05, 0.45, 0, 0.27),
  );

  // Spring bracket connecting backboard to breakaway rim
  const bracket = new THREE.Mesh(
    new THREE.BoxGeometry(Math.max(0.16, Math.abs(boardX - rimX) - 0.12), 0.11, 0.22),
    rimMat,
  );
  bracket.position.set((boardX + rimX) / 2 - dirToCenter * 0.05, dims.rimHeight, 0);
  group.add(bracket);

  // Orange breakaway rim torus
  const rimMesh = new THREE.Mesh(new THREE.TorusGeometry(dims.rimRadius, 0.028, 12, 32), rimMat);
  rimMesh.rotation.x = Math.PI / 2;
  rimMesh.position.set(rimX, dims.rimHeight, 0);
  rimMesh.castShadow = true;
  group.add(rimMesh);

  // Realistic woven cord net texture (NOT wireframe!)
  const netTex = makeBasketballNetTexture(maxAnisotropy);
  const netMat = new THREE.MeshBasicMaterial({
    map: netTex,
    transparent: true,
    alphaTest: 0.2,
    side: THREE.DoubleSide,
  });
  const netMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(dims.rimRadius * 0.96, dims.rimRadius * 0.56, 0.48, 18, 1, true),
    netMat,
  );
  netMesh.position.set(rimX, dims.rimHeight - 0.24, 0);
  group.add(netMesh);

  // 24-second shot clock mounted above backboard
  const scStand = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.12), darkSteel);
  scStand.position.set(boardX, by + bh / 2 + 0.16, 0);
  const scBox = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.54, 0.72), darkSteel);
  scBox.position.set(boardX, by + bh / 2 + 0.48, 0);
  group.add(scStand, scBox);

  const scCanvas = document.createElement('canvas');
  scCanvas.width = 160;
  scCanvas.height = 128;
  drawShotClockCanvas(scCanvas, 24, false);
  const scTex = new THREE.CanvasTexture(scCanvas);
  scTex.colorSpace = THREE.SRGBColorSpace;
  const scSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: scTex, transparent: false }));
  scSprite.position.set(boardX + dirToCenter * 0.2, by + bh / 2 + 0.48, 0);
  scSprite.scale.set(0.68, 0.5, 1);
  group.add(scSprite);

  return {
    group,
    rimWorldPos: new THREE.Vector3(rimX, dims.rimHeight, 0),
    netMesh,
    rimMesh,
    shotClockSprite: scSprite,
    ledBorderMat,
    updateShotClock: (seconds: number, alarm = false) => {
      drawShotClockCanvas(scCanvas, seconds, alarm);
      scTex.needsUpdate = true;
      ledBorderMat.color.set(alarm ? '#EF4444' : '#334155');
    },
    dispose: () => {
      netTex.dispose();
      scTex.dispose();
    },
  };
}

function makeRibbonAdTexture(text: string, bg: string, accent: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, c.width, 8);
  ctx.fillRect(0, c.height - 8, c.width, 8);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 40px "Outfit", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, c.width / 2, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildBasketballArenaGroup(dims: BasketballCourtDims): BasketballArenaDynamicRefs {
  const group = new THREE.Group();
  const disposables: THREE.Texture[] = [];

  const arenaL = dims.length + 13;
  const arenaW = dims.width + 13;
  const wallH = 10.5;

  // Bright polished concrete outer hall floor
  const outerFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(arenaL + 8, arenaW + 8),
    new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.78, metalness: 0.08 }),
  );
  outerFloor.rotation.x = -Math.PI / 2;
  outerFloor.position.y = -0.02;
  outerFloor.receiveShadow = true;
  group.add(outerFloor);

  // Warm enclosed indoor gymnasium walls (muted rich tones — zero harsh glare)
  const occludables: OccludableItem[] = [];
  const wallMat = new THREE.MeshStandardMaterial({ color: '#1A2436', roughness: 0.88, metalness: 0.05 });
  const timberMat = new THREE.MeshStandardMaterial({ color: '#5F3D22', roughness: 0.78, metalness: 0.03 });

  const farWallGroup = new THREE.Group();
  const farWall = new THREE.Mesh(new THREE.BoxGeometry(arenaL + 1, wallH, 0.45), wallMat);
  farWall.position.set(0, wallH / 2, -arenaW / 2 - 0.5);
  farWallGroup.add(farWall);

  // Warm acoustic wood paneling band along lower far wall
  const farWood = new THREE.Mesh(new THREE.BoxGeometry(arenaL, 3.2, 0.14), timberMat);
  farWood.position.set(0, 1.6, -arenaW / 2 - 0.22);
  farWallGroup.add(farWood);
  group.add(farWallGroup);
  occludables.push({
    object: farWallGroup,
    pos: new THREE.Vector3(0, wallH / 2, -arenaW / 2 - 0.5),
    outwardNormal: new THREE.Vector3(0, 0, -1),
    margin: -0.4,
  });

  // End walls with calm twilight clerestory glass panels
  const windowMat = new THREE.MeshBasicMaterial({ color: '#475569' });
  for (const side of [-1, 1]) {
    const endWallGroup = new THREE.Group();
    const endWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, wallH, arenaW + 1), wallMat);
    endWall.position.set(side * (arenaL / 2 + 0.5), wallH / 2, 0);
    endWallGroup.add(endWall);

    const endWood = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.2, arenaW), timberMat);
    endWood.position.set(side * (arenaL / 2 + 0.22), 1.6, 0);
    endWallGroup.add(endWood);

    // Calm high window band on end walls
    const winBand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.8, arenaW * 0.76), windowMat);
    winBand.position.set(side * (arenaL / 2 + 0.18), 7.4, 0);
    endWallGroup.add(winBand);

    // End wall steel columns
    for (const cz of [-arenaW * 0.3, 0, arenaW * 0.3]) {
      const col = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, wallH, 0.45),
        new THREE.MeshStandardMaterial({ color: '#273449', roughness: 0.55, metalness: 0.55 }),
      );
      col.position.set(side * (arenaL / 2 + 0.05), wallH / 2, cz);
      endWallGroup.add(col);
    }
    group.add(endWallGroup);
    occludables.push({
      object: endWallGroup,
      pos: new THREE.Vector3(side * (arenaL / 2 + 0.5), wallH / 2, 0),
      outwardNormal: new THREE.Vector3(side, 0, 0),
      margin: -0.4,
    });
  }

  // Far-side arena roof trusses + ceiling beams anchored cleanly to walls (nothing floating!)
  const trussMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.55, metalness: 0.6 });
  const lampMat = new THREE.MeshBasicMaterial({ color: '#D9CCB8' });
  const trussXs = dims.isHalfCourt ? [-4, 0, 4] : [-10, -3.4, 3.4, 10];
  for (const tx of trussXs) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, arenaW + 0.8), trussMat);
    beam.position.set(tx, wallH - 0.5, 0);
    group.add(beam);

    // Far-wall vertical support pillar
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.42, wallH, 0.42), trussMat);
    pillar.position.set(tx, wallH / 2, -arenaW / 2 - 0.12);
    group.add(pillar);

    // Hanging LED arena light panels
    for (const lz of [-4.2, 4.2]) {
      const fixture = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.65), lampMat);
      fixture.position.set(tx, wallH - 0.78, lz);
      group.add(fixture);
    }
  }

  // LED Courtside Ribbon Boards (far sideline & endlines)
  const adFarTex = makeRibbonAdTexture(
    'KKG PJOK SUKOMORO  •  FAIR PLAY  •  SPORTIVITAS  •  BOLA BASKET',
    '#0F172A',
    '#EA580C',
  );
  disposables.push(adFarTex);
  const adFar = new THREE.Mesh(
    new THREE.BoxGeometry(dims.length + 1.2, 0.78, 0.16),
    new THREE.MeshBasicMaterial({ map: adFarTex }),
  );
  adFar.position.set(0, 0.39, -dims.halfW - 2.3);
  group.add(adFar);

  // Far-side tiered bleachers with cheering spectators!
  const bleacherMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.75, metalness: 0.12 });
  const trimBlue = new THREE.MeshStandardMaterial({ color: '#1D4ED8', roughness: 0.55 });
  const trimOrange = new THREE.MeshStandardMaterial({ color: '#EA580C', roughness: 0.55 });

  for (let row = 0; row < 5; row++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(dims.length + 2.6, 0.48, 0.92), bleacherMat);
    step.position.set(0, 0.24 + row * 0.52, -dims.halfW - 3.1 - row * 0.92);
    step.receiveShadow = true;
    group.add(step);
    const lip = new THREE.Mesh(
      new THREE.BoxGeometry(dims.length + 2.6, 0.08, 0.08),
      row % 2 === 0 ? trimBlue : trimOrange,
    );
    lip.position.set(0, 0.5 + row * 0.52, -dims.halfW - 2.66 - row * 0.92);
    group.add(lip);
  }

  // Animated instanced spectators across all 5 rows
  const seatCount = dims.isHalfCourt ? 45 : 85;
  const specGeo = new THREE.CapsuleGeometry(0.18, 0.38, 4, 8);
  const specMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.85 });
  const spectators = new THREE.InstancedMesh(specGeo, specMat, seatCount);
  const baseSpecPos: Array<{ x: number; y: number; z: number; phase: number; scaleY: number }> = [];
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const palette = ['#38BDF8', '#F97316', '#E2E8F0', '#FACC15', '#2563EB', '#FB7185', '#34D399', '#A78BFA'];

  for (let i = 0; i < seatCount; i++) {
    const row = i % 5;
    const perRow = Math.ceil(seatCount / 5);
    const colIdx = Math.floor(i / 5);
    const x = -dims.halfL + (colIdx / Math.max(1, perRow - 1)) * dims.length + ((i * 19) % 7 - 3) * 0.08;
    const z = -dims.halfW - 3.1 - row * 0.92;
    const y = 0.78 + row * 0.52;
    const scaleY = 0.88 + ((i * 13) % 5) * 0.05;
    baseSpecPos.push({ x, y, z, phase: i * 0.43, scaleY });
    dummy.position.set(x, y, z);
    dummy.scale.set(1, scaleY, 1);
    dummy.updateMatrix();
    spectators.setMatrixAt(i, dummy.matrix);
    col.set(palette[i % palette.length]);
    spectators.setColorAt(i, col);
  }
  spectators.instanceMatrix.needsUpdate = true;
  if (spectators.instanceColor) spectators.instanceColor.needsUpdate = true;
  group.add(spectators);

  // Team benches (Biru left, Oranye right) & Scorer's table with chairs
  const benchLen = dims.isHalfCourt ? 3.0 : 4.4;
  const benchBlue = new THREE.Mesh(
    new THREE.BoxGeometry(benchLen, 0.44, 0.55),
    new THREE.MeshStandardMaterial({ color: '#1D4ED8', roughness: 0.6 }),
  );
  benchBlue.position.set(-dims.halfL * 0.42, 0.22, -dims.halfW - 1.7);
  benchBlue.castShadow = true;

  const benchOrg = new THREE.Mesh(
    new THREE.BoxGeometry(benchLen, 0.44, 0.55),
    new THREE.MeshStandardMaterial({ color: '#EA580C', roughness: 0.6 }),
  );
  benchOrg.position.set(dims.halfL * 0.42, 0.22, -dims.halfW - 1.7);
  benchOrg.castShadow = true;
  group.add(benchBlue, benchOrg);

  const table = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.76, 0.75),
    new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.55 }),
  );
  table.position.set(0, 0.38, -dims.halfW - 1.65);
  table.castShadow = true;
  group.add(table);

  // Spare Basketball Rack near bench
  const rackMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.75, roughness: 0.35 });
  const rackFrame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.75, 0.36), rackMat);
  rackFrame.position.set(-dims.halfL * 0.68, 0.38, -dims.halfW - 1.65);
  group.add(rackFrame);
  const spareBallMat = new THREE.MeshStandardMaterial({ color: '#E06319', roughness: 0.55 });
  for (let b = 0; b < 3; b++) {
    const sb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), spareBallMat);
    sb.position.set(-dims.halfL * 0.68 - 0.32 + b * 0.32, 0.85, -dims.halfW - 1.65);
    group.add(sb);
  }

  return {
    group,
    updateAmbient: (elapsed: number, cheerEnergy: number) => {
      if (cheerEnergy <= 0.02) return;
      for (let i = 0; i < seatCount; i++) {
        const sp = baseSpecPos[i];
        const hop = Math.abs(Math.sin(elapsed * 9.5 + sp.phase)) * 0.24 * cheerEnergy;
        dummy.position.set(sp.x, sp.y + hop, sp.z);
        dummy.scale.set(1, sp.scaleY, 1);
        dummy.updateMatrix();
        spectators.setMatrixAt(i, dummy.matrix);
      }
      spectators.instanceMatrix.needsUpdate = true;
    },
    updateOcclusion: (cameraPos: THREE.Vector3) => {
      updatePerimeterVisibility(occludables, cameraPos);
    },
    dispose: () => {
      disposables.forEach((t) => t.dispose());
    },
  };
}

export function buildBasketballScoreboard(dims: BasketballCourtDims): BasketballScoreboardHandle {
  const group = new THREE.Group();
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const paint = (blue: number, orange: number, shotClock: number, quarter: number, banner = '') => {
    ctx.fillStyle = '#09111F';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = banner ? '#EF4444' : '#EA580C';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

    ctx.fillStyle = banner ? '#450A0A' : '#16243D';
    ctx.fillRect(10, 10, canvas.width - 20, 40);
    ctx.fillStyle = banner ? '#FCA5A5' : '#FACC15';
    ctx.font = 'bold 21px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(banner || `BOLA BASKET PJOK  •  KUARTER ${quarter}`, canvas.width / 2, 30);

    ctx.fillStyle = '#38BDF8';
    ctx.font = 'bold 26px "Outfit", sans-serif';
    ctx.fillText('BIRU', 120, 82);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 74px monospace';
    ctx.fillText(String(blue).padStart(2, '0'), 120, 140);

    ctx.fillStyle = '#0B1220';
    ctx.fillRect(256, 62, 128, 108);
    ctx.strokeStyle = shotClock <= 5 ? '#EF4444' : '#334155';
    ctx.lineWidth = 4;
    ctx.strokeRect(256, 62, 128, 108);
    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('SHOT CLOCK', 320, 82);
    ctx.fillStyle = shotClock <= 5 ? '#EF4444' : '#FACC15';
    ctx.font = 'bold 62px monospace';
    ctx.fillText(String(Math.max(0, Math.ceil(shotClock))).padStart(2, '0'), 320, 134);

    ctx.fillStyle = '#F97316';
    ctx.font = 'bold 26px "Outfit", sans-serif';
    ctx.fillText('ORANYE', 520, 82);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 74px monospace';
    ctx.fillText(String(orange).padStart(2, '0'), 520, 140);

    tex.needsUpdate = true;
  };

  paint(0, 0, 24, 1);

  const housing = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 1.92, 0.35),
    new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.45, metalness: 0.65 }),
  );
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(5.9, 1.72),
    new THREE.MeshBasicMaterial({ map: tex }),
  );
  screen.position.z = 0.19;
  group.add(housing, screen);

  // Two steel support masts anchoring scoreboard to far wall (never floating!)
  const hangerMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.7, roughness: 0.4 });
  for (const hx of [-2.2, 2.2]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.4, 8), hangerMat);
    rod.position.set(hx, 3.1, -0.05);
    group.add(rod);
  }

  group.position.set(0, 6.2, -dims.halfW - 5.9);

  return {
    group,
    update: paint,
    dispose: () => tex.dispose(),
  };
}

function drawBadgeCanvas(canvas: HTMLCanvasElement, player: BasketballPlayerData): void {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const roleColor = BASKETBALL_ROLE_MAP[player.role]?.color || '#38BDF8';
  const custom = player.name.trim();
  const topText = custom ? custom.slice(0, 11) : player.role;
  const subText = `${player.role} · #${player.number}`;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.strokeStyle = player.team === 'blue' ? '#38BDF8' : '#FB923C';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(10, 10, w - 20, h - 20, 26);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = roleColor;
  ctx.beginPath();
  ctx.roundRect(22, 22, 74, h - 44, 18);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0F172A';
  ctx.font = '900 46px "Outfit", sans-serif';
  ctx.fillText(`${player.number}`, 59, h / 2 + 2);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = topText.length > 8 ? 'bold 34px "Outfit", sans-serif' : 'bold 42px "Outfit", sans-serif';
  ctx.fillText(topText, 114, 52);

  ctx.fillStyle = '#BAE6FD';
  ctx.font = '600 25px "Outfit", sans-serif';
  ctx.fillText(subText, 114, 94);
}

function makeBadgeSprite(player: BasketballPlayerData): {
  sprite: THREE.Sprite;
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 360;
  canvas.height = 136;
  drawBadgeCanvas(canvas, player);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.75, 0.66, 1);
  sprite.position.set(0, 2.34, 0);
  sprite.renderOrder = 22;
  return { sprite, canvas, texture };
}

function buildBasketballLeg(
  side: -1 | 1,
  skinMat: THREE.MeshStandardMaterial,
  shortsMat: THREE.MeshStandardMaterial,
  sockMat: THREE.MeshStandardMaterial,
  shoeMat: THREE.MeshStandardMaterial,
  soleMat: THREE.MeshStandardMaterial,
): { hipPivot: THREE.Group; kneePivot: THREE.Group } {
  const hipPivot = new THREE.Group();
  hipPivot.position.set(side * 0.13, 0.9, 0);

  // Relaxed basketball shorts cuff
  const shortCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.105, 0.28, 12), shortsMat);
  shortCuff.position.y = -0.11;
  shortCuff.castShadow = true;
  hipPivot.add(shortCuff);

  const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.072, 0.22, 12), skinMat);
  thigh.position.y = -0.28;
  thigh.castShadow = true;
  hipPivot.add(thigh);

  const kneePivot = new THREE.Group();
  kneePivot.position.set(0, -0.4, 0);
  hipPivot.add(kneePivot);

  const knee = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), skinMat);
  kneePivot.add(knee);

  const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.055, 0.24, 12), skinMat);
  calf.position.y = -0.14;
  calf.castShadow = true;
  kneePivot.add(calf);

  // High basketball crew socks + accent ring
  const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.054, 0.19, 12), sockMat);
  sock.position.y = -0.34;
  sock.castShadow = true;
  kneePivot.add(sock);

  const sockStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.063, 0.032, 12), shoeMat);
  sockStripe.position.y = -0.27;
  kneePivot.add(sockStripe);

  // High-top basketball sneaker (bottom flush at y = -0.50 -> world y = 0.00)
  const shoeUpper = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.09, 0.27), shoeMat);
  shoeUpper.position.set(0, -0.425, 0.055);
  shoeUpper.castShadow = true;
  kneePivot.add(shoeUpper);

  const shoeSole = new THREE.Mesh(new THREE.BoxGeometry(0.136, 0.03, 0.28), soleMat);
  shoeSole.position.set(0, -0.485, 0.055);
  kneePivot.add(shoeSole);

  return { hipPivot, kneePivot };
}

function buildBasketballArm(
  side: -1 | 1,
  skinMat: THREE.MeshStandardMaterial,
  bandMat: THREE.MeshStandardMaterial,
): { armPivot: THREE.Group; forearmPivot: THREE.Group } {
  const armPivot = new THREE.Group();
  armPivot.position.set(side * 0.265, 0.5, 0);

  // Bare muscular athletic shoulder (sleeveless basketball jersey!)
  const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.086, 12, 10), skinMat);
  shoulder.castShadow = true;
  armPivot.add(shoulder);

  const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.054, 0.26, 10), skinMat);
  upperArm.position.y = -0.14;
  upperArm.castShadow = true;
  armPivot.add(upperArm);

  const forearmPivot = new THREE.Group();
  forearmPivot.position.set(0, -0.27, 0);
  armPivot.add(forearmPivot);

  const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 8), skinMat);
  forearmPivot.add(elbow);

  const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.25, 10), skinMat);
  forearm.position.y = -0.135;
  forearm.castShadow = true;
  forearmPivot.add(forearm);

  // Wristband accent
  const wristBand = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.05, 10), bandMat);
  wristBand.position.y = -0.24;
  forearmPivot.add(wristBand);

  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 8), skinMat);
  hand.position.y = -0.29;
  forearmPivot.add(hand);

  return { armPivot, forearmPivot };
}

export function buildBasketballAthlete(
  player: BasketballPlayerData,
  shadowTex: THREE.CanvasTexture,
): BasketballAthleteRig {
  const group = new THREE.Group();
  group.position.set(player.x, 0, player.z);
  group.userData.playerId = player.id;

  const isBlue = player.team === 'blue';
  const jerseyHex = isBlue ? '#1D4ED8' : '#EA580C';
  const accentHex = isBlue ? '#FACC15' : '#0F172A';
  const shortHex = isBlue ? '#0F296B' : '#9A3412';
  const skinMat = new THREE.MeshStandardMaterial({
    color: SKIN_TONES[player.number % SKIN_TONES.length],
    roughness: 0.72,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: HAIR_COLORS[player.number % HAIR_COLORS.length],
    roughness: 0.85,
  });
  const jerseyTex = makeBasketballJerseyTexture(jerseyHex, accentHex, String(player.number), '#FFFFFF');
  const torsoMat = new THREE.MeshStandardMaterial({ map: jerseyTex, roughness: 0.56, metalness: 0.06 });
  const shortsMat = new THREE.MeshStandardMaterial({ color: shortHex, roughness: 0.62 });
  const sockMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.8 });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: isBlue ? '#F8FAFC' : '#1E293B',
    roughness: 0.42,
    metalness: 0.1,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: isBlue ? '#0284C7' : '#EA580C',
    roughness: 0.6,
  });
  const bandMat = new THREE.MeshStandardMaterial({
    color: isBlue ? '#38BDF8' : '#FACC15',
    roughness: 0.65,
  });

  // Ground shadow
  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.18, 1.18),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.015;
  group.add(shadowMesh);

  // Role highlight ring
  const roleColor = BASKETBALL_ROLE_MAP[player.role]?.color || (isBlue ? '#38BDF8' : '#F97316');
  const ringOrigHex = new THREE.Color(roleColor).getHex();
  const highlightRing = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.62, 32),
    new THREE.MeshBasicMaterial({
      color: ringOrigHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    }),
  );
  highlightRing.rotation.x = -Math.PI / 2;
  highlightRing.position.y = 0.025;
  group.add(highlightRing);

  const bodyPivot = new THREE.Group();
  // Slightly taller athletic proportions for Centers/PF!
  const heightScale = player.role === 'C' ? 1.09 : player.role === 'PF' ? 1.05 : player.role === 'SF' ? 1.02 : 0.98;
  bodyPivot.scale.setScalar(heightScale);
  group.add(bodyPivot);

  // Pelvis / Shorts waist
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.215, 0.22, 14), shortsMat);
  pelvis.position.y = 0.92;
  pelvis.scale.set(1.06, 1, 0.78);
  pelvis.castShadow = true;
  bodyPivot.add(pelvis);

  // Articulated legs with knee joints & high-top sneakers
  const leftLeg = buildBasketballLeg(-1, skinMat, shortsMat, sockMat, shoeMat, soleMat);
  const rightLeg = buildBasketballLeg(1, skinMat, shortsMat, sockMat, shoeMat, soleMat);
  bodyPivot.add(leftLeg.hipPivot, rightLeg.hipPivot);

  // Torso pivot (for lean during dribble, drive, jump shot, defense!)
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 1.02, 0);
  bodyPivot.add(torsoPivot);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.185, 0.56, 16), torsoMat);
  torso.position.y = 0.28;
  torso.scale.set(1.06, 1, 0.74);
  torso.rotation.y = Math.PI / 2;
  torso.castShadow = true;
  torsoPivot.add(torso);

  // Neck + Head + Hair + Athletic Headband
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.076, 0.12, 10), skinMat);
  neck.position.y = 0.59;
  torsoPivot.add(neck);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.76, 0);
  torsoPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 14), skinMat);
  head.castShadow = true;
  headPivot.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
    hairMat,
  );
  hair.position.y = 0.015;
  headPivot.add(hair);

  const headband = new THREE.Mesh(new THREE.TorusGeometry(0.144, 0.016, 8, 20), bandMat);
  headband.rotation.x = Math.PI / 2;
  headband.position.y = 0.05;
  headPivot.add(headband);

  // Articulated arms with elbow joints, wristbands & hands
  const leftArm = buildBasketballArm(-1, skinMat, bandMat);
  const rightArm = buildBasketballArm(1, skinMat, bandMat);
  torsoPivot.add(leftArm.armPivot, rightArm.armPivot);

  // Invisible generous raycast hit mesh
  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.58, 2.2, 10),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 1.1;
  hitMesh.userData.playerId = player.id;
  group.add(hitMesh);

  // Clean compact pill badge sprite
  const badge = makeBadgeSprite(player);
  group.add(badge.sprite);

  return {
    id: player.id,
    team: player.team,
    group,
    bodyPivot,
    torsoPivot,
    headPivot,
    leftArmPivot: leftArm.armPivot,
    rightArmPivot: rightArm.armPivot,
    leftForearmPivot: leftArm.forearmPivot,
    rightForearmPivot: rightArm.forearmPivot,
    leftLegPivot: leftLeg.hipPivot,
    rightLegPivot: rightLeg.hipPivot,
    leftKneePivot: leftLeg.kneePivot,
    rightKneePivot: rightLeg.kneePivot,
    highlightRing,
    badgeSprite: badge.sprite,
    badgeCanvas: badge.canvas,
    badgeTexture: badge.texture,
    hitMesh,
    shadowMesh,
    torsoMat,
    baseColor: new THREE.Color(jerseyHex),
    ringOrigHex,
  };
}

export function refreshBasketballBadge(rig: BasketballAthleteRig, player: BasketballPlayerData): void {
  drawBadgeCanvas(rig.badgeCanvas, player);
  rig.badgeTexture.needsUpdate = true;

  const isBlue = player.team === 'blue';
  const newTex = makeBasketballJerseyTexture(
    isBlue ? '#1D4ED8' : '#EA580C',
    isBlue ? '#FACC15' : '#0F172A',
    String(player.number),
    '#FFFFFF',
  );
  rig.torsoMat.map?.dispose();
  rig.torsoMat.map = newTex;
  rig.torsoMat.needsUpdate = true;

  const roleColor = BASKETBALL_ROLE_MAP[player.role]?.color || (isBlue ? '#38BDF8' : '#F97316');
  rig.ringOrigHex = new THREE.Color(roleColor).getHex();
  (rig.highlightRing.material as THREE.MeshBasicMaterial).color.setHex(rig.ringOrigHex);
}

function makeDimLabel(text: string, color = '#FACC15'): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 380;
  c.height = 84;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(8, 8, c.width - 16, c.height - 16, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 34px "Outfit", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, c.width / 2, c.height / 2 + 2);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true }));
  sp.scale.set(3.2, 0.72, 1);
  sp.renderOrder = 5;
  return sp;
}

export function buildBasketballDimensionOverlay(dims: BasketballCourtDims): THREE.Group {
  const g = new THREE.Group();
  const lineMat = new THREE.MeshBasicMaterial({ color: '#FACC15', side: THREE.DoubleSide });
  const addBar = (x1: number, z1: number, x2: number, z2: number, y = 0.06, thick = 0.08) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(len, thick), lineMat);
    bar.rotation.x = -Math.PI / 2;
    bar.rotation.z = -Math.atan2(dz, dx);
    bar.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
    g.add(bar);
  };

  // Court length along near sideline
  addBar(-dims.halfL, dims.halfW + 0.7, dims.halfL, dims.halfW + 0.7);
  const lenLbl = makeDimLabel(`${dims.length.toFixed(1).replace('.', ',')} m`);
  lenLbl.position.set(0, 0.6, dims.halfW + 1.05);
  g.add(lenLbl);

  // Court width along left baseline
  addBar(-dims.halfL - 0.7, -dims.halfW, -dims.halfL - 0.7, dims.halfW);
  const widLbl = makeDimLabel(`${dims.width.toFixed(1).replace('.', ',')} m`);
  widLbl.position.set(-dims.halfL - 1.5, 0.6, 0);
  g.add(widLbl);

  // Rim height vertical ruler at right hoop
  const vBar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, dims.rimHeight, 8), lineMat);
  vBar.position.set(dims.rimX, dims.rimHeight / 2, 0.65);
  g.add(vBar);
  const rimLbl = makeDimLabel('Ring: 3,05 m', '#FB923C');
  rimLbl.position.set(dims.rimX, dims.rimHeight + 0.72, 1.35);
  g.add(rimLbl);

  // 3-point distance indicator
  addBar(dims.rimX, 0, dims.rimX - dims.threePtRadius, 0, 0.08, 0.07);
  const tpLbl = makeDimLabel(`3P: ${dims.threePtRadius.toFixed(2).replace('.', ',')} m`, '#38BDF8');
  tpLbl.position.set(dims.rimX - dims.threePtRadius - 0.3, 0.72, 0);
  g.add(tpLbl);

  // Paint key label
  const keyLbl = makeDimLabel(
    `Paint: ${dims.keyLength.toFixed(1).replace('.', ',')} × ${dims.keyWidth.toFixed(1).replace('.', ',')} m`,
    '#34D399',
  );
  keyLbl.position.set(dims.halfL - dims.keyLength / 2, 0.55, dims.keyWidth / 2 + 0.55);
  g.add(keyLbl);

  return g;
}

function createBasketballTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#E06319';
  ctx.fillRect(0, 0, c.width, c.height);

  // Crisp leather pebble grain
  ctx.fillStyle = 'rgba(110, 38, 6, 0.28)';
  for (let i = 0; i < 820; i++) {
    const px = (i * 73) % c.width;
    const py = (i * 41) % c.height;
    ctx.fillRect(px, py, 2.2, 2.2);
  }

  // Deep black rubber ribs
  ctx.strokeStyle = '#141414';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, c.height / 2);
  ctx.lineTo(c.width, c.height / 2);
  ctx.moveTo(c.width * 0.25, 0);
  ctx.lineTo(c.width * 0.25, c.height);
  ctx.moveTo(c.width * 0.75, 0);
  ctx.lineTo(c.width * 0.75, c.height);
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(c.width * 0.5, c.height * 0.5, 92, 118, 0, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildAnimatedBasketballRig(shadowTex: THREE.CanvasTexture): AnimatedBasketballRig {
  const group = new THREE.Group();
  const ballTex = createBasketballTexture();
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.165, 24, 18),
    new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.52, metalness: 0.05 }),
  );
  ball.castShadow = true;
  group.add(ball);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.58, 0.58),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.65, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  const arcBeadCount = 20;
  const arcBeads = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.05, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#FDE047', transparent: true, opacity: 0.88 }),
    arcBeadCount,
  );
  arcBeads.visible = false;
  group.add(arcBeads);

  const targetRing = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.46, 28),
    new THREE.MeshBasicMaterial({ color: '#FB923C', side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
  );
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.position.y = 0.03;
  targetRing.visible = false;
  group.add(targetRing);

  const rippleRing = new THREE.Mesh(
    new THREE.RingGeometry(0.24, 0.36, 28),
    new THREE.MeshBasicMaterial({ color: '#38BDF8', side: THREE.DoubleSide, transparent: true, opacity: 0.8 }),
  );
  rippleRing.rotation.x = -Math.PI / 2;
  rippleRing.position.y = 0.035;
  rippleRing.visible = false;
  group.add(rippleRing);

  return { group, ball, shadow, arcBeads, arcBeadCount, targetRing, rippleRing };
}
