import * as THREE from 'three';
import {
  getBasketballPlayerCaption,
  type BasketballCourtDims,
  type BasketballDrillId,
  type BasketballPlayerData,
} from './basketballData';
import type { BasketballAthleteRig } from './basketball3dBuilder';

export type BasketballPoseType =
  | 'idle'
  | 'ready'
  | 'run'
  | 'dribble_low'
  | 'crossover'
  | 'chest_pass'
  | 'overhead_pass'
  | 'inbound_hold'
  | 'shoot_jump'
  | 'free_throw'
  | 'layup'
  | 'screen_set'
  | 'defend_stance'
  | 'box_out'
  | 'rebound'
  | 'celebrate';

export interface BasketballPhaseActorMove {
  id: string;
  from: [number, number];
  to: [number, number];
  pose: BasketballPoseType;
  faceTarget?: [number, number];
}

export interface BasketballBallSegment {
  from: THREE.Vector3;
  to: THREE.Vector3;
  apexY: number;
  kind: 'pass' | 'bounce' | 'shot' | 'dribble' | 'layup' | 'hold';
  tStart: number;
  tEnd: number;
  carrierId?: string;
  showArc?: boolean;
  arcColor?: number;
  targetFloor?: [number, number];
  pointsAward?: { team: 'blue' | 'orange'; value: 1 | 2 | 3 };
}

export interface BasketballPhase {
  tStart: number;
  tEnd: number;
  label: string;
  caption: string;
  actors: BasketballPhaseActorMove[];
  ball?: BasketballBallSegment;
}

export interface BasketballSequence {
  drillId: BasketballDrillId;
  duration: number;
  phases: BasketballPhase[];
}

export function dampAngleY(current: number, target: number, alpha: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * Math.min(1, Math.max(0, alpha));
}

export function applyBasketballAthletePose(
  rig: BasketballAthleteRig,
  pose: BasketballPoseType,
  phaseT: number,
  speedNorm = 0,
  elapsed = phaseT,
): void {
  const t = Math.max(0, Math.min(1, phaseT));
  const breath = Math.sin(elapsed * 2.8);
  const runCycle = Math.sin(elapsed * 10.5);
  const runAmp = Math.min(1, speedNorm);

  // Neutral reset across full articulated skeleton
  rig.bodyPivot.position.y = 0;
  rig.torsoPivot.rotation.set(0, 0, 0);
  rig.headPivot.rotation.set(0, 0, 0);
  rig.leftArmPivot.rotation.set(0, 0, 0.14);
  rig.rightArmPivot.rotation.set(0, 0, -0.14);
  rig.leftForearmPivot.rotation.set(-0.28, 0, 0);
  rig.rightForearmPivot.rotation.set(-0.28, 0, 0);
  rig.leftLegPivot.rotation.set(0, 0, 0);
  rig.rightLegPivot.rotation.set(0, 0, 0);
  rig.leftKneePivot.rotation.set(0.06, 0, 0);
  rig.rightKneePivot.rotation.set(0.06, 0, 0);

  // Fluid athletic running gait whenever moving across the court
  if (
    runAmp > 0.12 &&
    pose !== 'shoot_jump' &&
    pose !== 'layup' &&
    pose !== 'screen_set' &&
    pose !== 'free_throw'
  ) {
    rig.leftLegPivot.rotation.x = runCycle * 0.68 * runAmp;
    rig.rightLegPivot.rotation.x = -runCycle * 0.68 * runAmp;
    rig.leftKneePivot.rotation.x = Math.max(0.08, -runCycle * 0.78 * runAmp + 0.22);
    rig.rightKneePivot.rotation.x = Math.max(0.08, runCycle * 0.78 * runAmp + 0.22);
    rig.leftArmPivot.rotation.x = -runCycle * 0.52 * runAmp;
    rig.rightArmPivot.rotation.x = runCycle * 0.52 * runAmp;
    rig.leftForearmPivot.rotation.x = -0.88;
    rig.rightForearmPivot.rotation.x = -0.88;
    rig.torsoPivot.rotation.x = 0.16 * runAmp;
    rig.bodyPivot.position.y = Math.abs(runCycle) * 0.085 * runAmp;
  }

  switch (pose) {
    case 'idle':
      rig.bodyPivot.position.y = breath * 0.015;
      break;
    case 'ready':
      rig.bodyPivot.position.y = -0.09 + breath * 0.015;
      rig.torsoPivot.rotation.x = 0.18;
      rig.leftLegPivot.rotation.x = -0.24;
      rig.rightLegPivot.rotation.x = -0.24;
      rig.leftKneePivot.rotation.x = 0.46;
      rig.rightKneePivot.rotation.x = 0.46;
      rig.leftArmPivot.rotation.set(-0.62, 0, 0.34);
      rig.rightArmPivot.rotation.set(-0.62, 0, -0.34);
      rig.leftForearmPivot.rotation.x = -0.95;
      rig.rightForearmPivot.rotation.x = -0.95;
      break;
    case 'run':
      break;
    case 'dribble_low': {
      // Exact 3-bounce cycle starting high at the hand (cos) so t=0 never snaps to floor
      const wave = Math.cos(t * Math.PI * 3);
      const bounceH = Math.abs(wave); // 1 at hand, 0 at floor
      const pushDown = 1 - bounceH;
      rig.bodyPivot.position.y = -0.14 + bounceH * 0.045;
      rig.torsoPivot.rotation.x = 0.32 + pushDown * 0.06;
      rig.torsoPivot.rotation.z = -0.06;
      rig.headPivot.rotation.x = -0.24;
      rig.leftKneePivot.rotation.x = Math.max(rig.leftKneePivot.rotation.x, 0.56);
      rig.rightKneePivot.rotation.x = Math.max(rig.rightKneePivot.rotation.x, 0.56);
      // Right arm drives straight down as ball drops, rebounds up as ball rises
      rig.rightArmPivot.rotation.set(-0.62 - bounceH * 0.25, 0, -0.32);
      rig.rightForearmPivot.rotation.set(-1.12 + pushDown * 0.72, 0, 0);
      // Left guard arm protects ball naturally
      rig.leftArmPivot.rotation.set(-0.68, 0.22, 0.5);
      rig.leftForearmPivot.rotation.set(-1.18, 0, 0);
      break;
    }
    case 'crossover': {
      // 3 crisp left-to-right crossover dribbles synced with ball sway
      const sideSwing = Math.sin(t * Math.PI * 3); // swings +1 right -> -1 left -> +1 right
      const bounceH = Math.abs(Math.cos(t * Math.PI * 3));
      rig.bodyPivot.position.y = -0.18 + bounceH * 0.05;
      rig.torsoPivot.rotation.x = 0.34;
      rig.torsoPivot.rotation.z = sideSwing * 0.24;
      rig.torsoPivot.rotation.y = sideSwing * 0.22;
      rig.headPivot.rotation.x = -0.24;
      rig.leftLegPivot.rotation.x = Math.max(rig.leftLegPivot.rotation.x, -0.28);
      rig.rightLegPivot.rotation.x = Math.max(rig.rightLegPivot.rotation.x, -0.28);
      rig.leftKneePivot.rotation.x = Math.max(rig.leftKneePivot.rotation.x, 0.64);
      rig.rightKneePivot.rotation.x = Math.max(rig.rightKneePivot.rotation.x, 0.64);
      const rPush = sideSwing > 0 ? 1 - bounceH : 0;
      const lPush = sideSwing < 0 ? 1 - bounceH : 0;
      rig.rightArmPivot.rotation.set(-0.78 - rPush * 0.18, -sideSwing * 0.22, -0.38);
      rig.rightForearmPivot.rotation.set(-1.0 + rPush * 0.65, 0, 0);
      rig.leftArmPivot.rotation.set(-0.78 - lPush * 0.18, -sideSwing * 0.22, 0.38);
      rig.leftForearmPivot.rotation.set(-1.0 + lPush * 0.65, 0, 0);
      break;
    }
    case 'chest_pass': {
      // Crisp windup (0..0.18) -> Explosive push & step forward (0.18..0.52) -> Recover (0.52..1)
      const push =
        t < 0.18
          ? 0
          : t < 0.52
            ? Math.sin(((t - 0.18) / 0.34) * Math.PI * 0.5)
            : 1 - (t - 0.52) / 0.48;
      rig.bodyPivot.position.y = -0.08 - push * 0.03;
      rig.torsoPivot.rotation.x = 0.12 + push * 0.24;
      rig.leftArmPivot.rotation.set(-1.1 - push * 0.48, 0, 0.18);
      rig.rightArmPivot.rotation.set(-1.1 - push * 0.48, 0, -0.18);
      rig.leftForearmPivot.rotation.set(-1.18 + push * 1.05, 0, 0);
      rig.rightForearmPivot.rotation.set(-1.18 + push * 1.05, 0, 0);
      rig.rightLegPivot.rotation.x = -push * 0.42;
      rig.leftLegPivot.rotation.x = push * 0.22;
      rig.rightKneePivot.rotation.x = push * 0.36;
      break;
    }
    case 'overhead_pass':
    case 'inbound_hold': {
      // Crisp raise (0..0.20) -> Fast snap release at t=0.20 -> Recover (0.55..1)
      const snap =
        pose === 'inbound_hold'
          ? 0
          : t < 0.2
            ? -(t / 0.2) * 0.22
            : t < 0.55
              ? Math.sin(((t - 0.2) / 0.35) * Math.PI * 0.5)
              : 1 - (t - 0.55) / 0.45;
      rig.torsoPivot.rotation.x = -0.16 + snap * 0.46;
      rig.leftArmPivot.rotation.set(-2.68 + Math.max(0, snap) * 1.25, 0, 0.16);
      rig.rightArmPivot.rotation.set(-2.68 + Math.max(0, snap) * 1.25, 0, -0.16);
      rig.leftForearmPivot.rotation.set(-0.48 + Math.max(0, snap) * 0.38, 0, 0);
      rig.rightForearmPivot.rotation.set(-0.48 + Math.max(0, snap) * 0.38, 0, 0);
      rig.rightLegPivot.rotation.x = -Math.max(0, snap) * 0.35;
      break;
    }
    case 'shoot_jump': {
      // Snappy jump shot: quick dip (0..0.18) -> SOAR +0.96m (0.18..0.76, release ~0.38!) -> soft land
      let lift = 0;
      let kneeBend = 0.08;
      let armRaise = 0;
      let releaseFlick = 0;
      if (t < 0.18) {
        const g = Math.sin((t / 0.18) * Math.PI * 0.5);
        lift = -g * 0.18;
        kneeBend = 0.08 + g * 0.62;
        armRaise = g * 0.38;
      } else if (t < 0.76) {
        const air = (t - 0.18) / 0.58;
        const arc = Math.sin(air * Math.PI);
        lift = arc * 0.96; // Clearly airborne!
        kneeBend = 0.16 + arc * 0.18;
        armRaise = 0.38 + Math.min(1, air * 1.9) * 0.62;
        releaseFlick = Math.min(1, Math.max(0, (air - 0.16) * 2.8));
      } else {
        const land = (t - 0.76) / 0.24;
        const absorb = Math.sin(land * Math.PI);
        lift = -absorb * 0.14;
        kneeBend = 0.08 + absorb * 0.45;
        armRaise = Math.max(0, 1 - land * 0.85);
        releaseFlick = Math.max(0, 1 - land * 0.7);
      }
      rig.bodyPivot.position.y = lift;
      rig.torsoPivot.rotation.x = -0.06 - releaseFlick * 0.06;
      rig.leftLegPivot.rotation.x = lift > 0.1 ? -0.18 : -kneeBend * 0.42;
      rig.rightLegPivot.rotation.x = lift > 0.1 ? 0.12 : -kneeBend * 0.42;
      rig.leftKneePivot.rotation.x = kneeBend;
      rig.rightKneePivot.rotation.x = kneeBend;
      rig.rightArmPivot.rotation.set(-1.35 - armRaise * 1.32, 0, -0.08);
      rig.rightForearmPivot.rotation.set(-1.18 + releaseFlick * 1.05, 0, 0);
      rig.leftArmPivot.rotation.set(-1.3 - armRaise * 1.05, 0, 0.18);
      rig.leftForearmPivot.rotation.set(-0.92 + releaseFlick * 0.55, 0, 0);
      break;
    }
    case 'free_throw': {
      // Quick dip (0..0.22) -> upward drive & hop release at t=0.38 -> follow-through hold
      const dip = t < 0.22 ? Math.sin((t / 0.22) * Math.PI) : 0;
      const ext = t >= 0.22 ? Math.min(1, (t - 0.22) / 0.24) : 0;
      const airHop = t >= 0.22 && t < 0.58 ? Math.sin(((t - 0.22) / 0.36) * Math.PI) * 0.16 : 0;
      rig.bodyPivot.position.y = -dip * 0.16 + airHop;
      rig.leftKneePivot.rotation.x = dip * 0.56;
      rig.rightKneePivot.rotation.x = dip * 0.56;
      rig.rightArmPivot.rotation.set(-1.5 - ext * 1.08, 0, -0.08);
      rig.rightForearmPivot.rotation.set(-1.15 + ext * 1.02, 0, 0);
      rig.leftArmPivot.rotation.set(-1.45 - ext * 0.72, 0, 0.18);
      rig.leftForearmPivot.rotation.set(-0.95 + ext * 0.62, 0, 0);
      break;
    }
    case 'layup': {
      // Iconic airborne LAY-UP: quick plant (0..0.15) -> SOAR +1.18m (0.15..0.80, release ~0.40!) -> soft land
      let lift = 0;
      let kneeDrive = 0;
      let armReach = 0;
      if (t < 0.15) {
        const g = Math.sin((t / 0.15) * Math.PI * 0.5);
        lift = -g * 0.14;
        kneeDrive = g * 0.22;
        armReach = g * 0.32;
      } else if (t < 0.8) {
        const air = (t - 0.15) / 0.65;
        const arc = Math.sin(air * Math.PI);
        lift = arc * 1.18; // High dramatic lay-up leap!
        kneeDrive = arc * 1.38;
        armReach = 0.32 + Math.min(1, air * 1.9) * 0.68;
      } else {
        const land = (t - 0.8) / 0.2;
        lift = -Math.sin(land * Math.PI) * 0.14;
        kneeDrive = Math.max(0, 1 - land) * 0.25;
        armReach = Math.max(0, 1 - land) * 0.6;
      }
      rig.bodyPivot.position.y = lift;
      rig.torsoPivot.rotation.x = 0.08;
      rig.rightArmPivot.rotation.set(-1.5 - armReach * 1.32, 0, -0.06);
      rig.rightForearmPivot.rotation.set(-0.8 + armReach * 0.68, 0, 0);
      rig.leftArmPivot.rotation.set(-0.78, 0, 0.38);
      rig.leftForearmPivot.rotation.set(-1.05, 0, 0);
      // Iconic right knee drive high toward chest while left leg extends straight off the floor
      rig.rightLegPivot.rotation.x = -kneeDrive * 0.92;
      rig.rightKneePivot.rotation.x = kneeDrive * 1.18;
      rig.leftLegPivot.rotation.x = lift > 0.1 ? 0.24 : 0;
      rig.leftKneePivot.rotation.x = lift > 0.1 ? 0.14 : 0.3;
      break;
    }
    case 'screen_set':
      rig.bodyPivot.position.y = -0.08;
      rig.torsoPivot.rotation.x = 0.08;
      rig.leftLegPivot.rotation.z = 0.15;
      rig.rightLegPivot.rotation.z = -0.15;
      rig.leftArmPivot.rotation.set(-0.95, 0, -0.35);
      rig.rightArmPivot.rotation.set(-0.95, 0, 0.35);
      rig.leftForearmPivot.rotation.set(-1.2, -0.65, 0);
      rig.rightForearmPivot.rotation.set(-1.2, 0.65, 0);
      break;
    case 'defend_stance': {
      const sway = Math.sin(elapsed * 4.5);
      rig.bodyPivot.position.y = -0.15 + Math.abs(sway) * 0.025;
      rig.torsoPivot.rotation.x = 0.22;
      rig.leftLegPivot.rotation.set(-0.26, 0, 0.2);
      rig.rightLegPivot.rotation.set(-0.26, 0, -0.2);
      rig.leftKneePivot.rotation.x = 0.56;
      rig.rightKneePivot.rotation.x = 0.56;
      rig.leftArmPivot.rotation.set(-0.95 + sway * 0.16, 0, 0.92);
      rig.rightArmPivot.rotation.set(-0.95 - sway * 0.16, 0, -0.92);
      rig.leftForearmPivot.rotation.x = -0.55;
      rig.rightForearmPivot.rotation.x = -0.55;
      break;
    }
    case 'box_out':
      rig.bodyPivot.position.y = -0.14;
      rig.torsoPivot.rotation.x = 0.26;
      rig.leftLegPivot.rotation.set(-0.28, 0, 0.22);
      rig.rightLegPivot.rotation.set(-0.28, 0, -0.22);
      rig.leftKneePivot.rotation.x = 0.6;
      rig.rightKneePivot.rotation.x = 0.6;
      rig.leftArmPivot.rotation.set(-0.5, 0, 0.78);
      rig.rightArmPivot.rotation.set(-0.5, 0, -0.78);
      rig.leftForearmPivot.rotation.x = -1.1;
      rig.rightForearmPivot.rotation.x = -1.1;
      break;
    case 'rebound': {
      const jump = Math.max(0, Math.sin(elapsed * 5.8));
      rig.bodyPivot.position.y = jump * 0.62;
      rig.leftArmPivot.rotation.set(-2.58, 0, 0.18);
      rig.rightArmPivot.rotation.set(-2.58, 0, -0.18);
      rig.leftForearmPivot.rotation.x = -0.22;
      rig.rightForearmPivot.rotation.x = -0.22;
      break;
    }
    case 'celebrate': {
      const hop = Math.abs(Math.sin(elapsed * 7.2));
      rig.bodyPivot.position.y = hop * 0.34;
      rig.leftArmPivot.rotation.set(-2.72, 0, 0.28);
      rig.rightArmPivot.rotation.set(-2.72, 0, -0.28);
      rig.leftForearmPivot.rotation.x = -0.2;
      rig.rightForearmPivot.rotation.x = -0.2;
      break;
    }
  }
}

export function sampleBasketballArc(
  seg: BasketballBallSegment,
  localT: number,
  out: THREE.Vector3,
): THREE.Vector3 {
  const t = Math.max(0, Math.min(1, localT));
  out.x = THREE.MathUtils.lerp(seg.from.x, seg.to.x, t);
  out.z = THREE.MathUtils.lerp(seg.from.z, seg.to.z, t);

  if (seg.kind === 'hold') {
    out.y = seg.from.y;
    return out;
  }

  if (seg.kind === 'bounce') {
    const bT = 0.55;
    if (t <= bT) {
      const u = t / bT;
      out.y = THREE.MathUtils.lerp(seg.from.y, 0.165, u * u);
    } else {
      const u = (t - bT) / (1 - bT);
      const lift = 1 - (1 - u) * (1 - u);
      out.y = THREE.MathUtils.lerp(0.165, seg.to.y, lift);
    }
    return out;
  }

  if (seg.kind === 'dribble') {
    const bounces = 3;
    const wave = Math.abs(Math.cos(t * Math.PI * bounces));
    out.y = 0.165 + wave * 0.94;
    return out;
  }

  // Brisk release snap for passes & bounce-like feel; pure parabola for shots/layups
  const hT = seg.kind === 'pass' ? 1 - Math.pow(1 - t, 1.2) : t;
  out.x = THREE.MathUtils.lerp(seg.from.x, seg.to.x, hT);
  out.z = THREE.MathUtils.lerp(seg.from.z, seg.to.z, hT);
  const baseY = THREE.MathUtils.lerp(seg.from.y, seg.to.y, hT);
  const arch = 4 * hT * (1 - hT) * Math.max(0, seg.apexY - Math.max(seg.from.y, seg.to.y) * 0.52);
  out.y = baseY + arch;
  return out;
}

/** Smooth dynamic off-ball spacing & defensive tracking so NO player ever stands frozen */
export function computeBasketballAmbientTarget(
  player: BasketballPlayerData,
  ballPos: THREE.Vector3,
  elapsed: number,
  dims: BasketballCourtDims,
): { x: number; z: number; pose: BasketballPoseType; face: [number, number] } {
  const shiftX = (ballPos.x - (dims.rimX - 5.5)) * 0.18;
  const shiftZ = ballPos.z * 0.22;
  const sway = Math.sin(elapsed * 2.1 + player.number * 1.1) * 0.28;
  if (player.team === 'orange') {
    // Defender slides between ball & rim inside defensive shell
    const tx = THREE.MathUtils.clamp(player.homeX + shiftX * 0.7, dims.rimX - 8.2, dims.rimX - 1.1);
    const tz = THREE.MathUtils.clamp(player.homeZ + shiftZ * 0.8 + sway * 0.6, -dims.halfW + 1.1, dims.halfW - 1.1);
    return { x: tx, z: tz, pose: 'defend_stance', face: [ballPos.x, ballPos.z] };
  }
  // Teammate gently relocates/spaces around perimeter
  const tx = THREE.MathUtils.clamp(player.homeX + shiftX * 0.55 + sway * 0.5, -dims.halfL + 1.4, dims.rimX - 1.2);
  const tz = THREE.MathUtils.clamp(player.homeZ - shiftZ * 0.25 + sway, -dims.halfW + 1.0, dims.halfW - 1.0);
  return { x: tx, z: tz, pose: 'ready', face: [ballPos.x, ballPos.z] };
}

export function buildBasketballDrillSequence(
  drillId: BasketballDrillId,
  players: BasketballPlayerData[],
  dims: BasketballCourtDims,
): BasketballSequence {
  const findBlue = (role: string, fallbackIdx = 0) =>
    players.find((p) => p.team === 'blue' && p.role === role) ||
    players.filter((p) => p.team === 'blue')[fallbackIdx] ||
    players[0];
  const findOrg = (role: string, fallbackIdx = 0) =>
    players.find((p) => p.team === 'orange' && p.role === role) ||
    players.filter((p) => p.team === 'orange')[fallbackIdx] ||
    players[0];

  const pg = findBlue('PG', 0);
  const sg = findBlue('SG', 1);
  const sf = findBlue('SF', 2);
  const pf = findBlue('PF', 1);
  const c = findBlue('C', 2);

  const o1 = findOrg('PG', 0);
  const o2 = findOrg('SG', 1);
  const o3 = findOrg('SF', 2);
  const o4 = findOrg('PF', 1);
  const o5 = findOrg('C', 2);

  const rim = new THREE.Vector3(dims.rimX, dims.rimHeight, 0);
  const rimFloor: [number, number] = [dims.rimX, 0];
  const v3 = (p: [number, number], y = 1.28) => new THREE.Vector3(p[0], y, p[1]);

  if (drillId === 'chest_pass') {
    const p1: [number, number] = [dims.rimX - 8.2, 0];
    const p2: [number, number] = [dims.rimX - 5.9, -4.5];
    const p3: [number, number] = [dims.rimX - 5.9, 4.5];
    return {
      drillId,
      duration: 6.4,
      phases: [
        {
          tStart: 0,
          tEnd: 1.8,
          label: '1/4 · PERSIAPAN',
          caption: `${getBasketballPlayerCaption(pg)} menjaga dribble rendah di puncak busur.`,
          actors: [
            { id: pg.id, from: [pg.x, pg.z], to: p1, pose: 'dribble_low', faceTarget: p2 },
            { id: sg.id, from: [sg.x, sg.z], to: p2, pose: 'ready', faceTarget: p1 },
            { id: sf.id, from: [sf.x, sf.z], to: p3, pose: 'ready', faceTarget: p1 },
            { id: o1.id, from: [o1.x, o1.z], to: [p1[0] + 1.8, -0.4], pose: 'defend_stance', faceTarget: p1 },
          ],
          ball: { from: v3(p1, 1.05), to: v3(p1, 1.05), apexY: 1.15, kind: 'dribble', tStart: 0, tEnd: 1.8, carrierId: pg.id },
        },
        {
          tStart: 1.8,
          tEnd: 3.1,
          label: '2/4 · CHEST PASS',
          caption: `Chest Pass datar setinggi dada dari ${pg.name} ke ${sg.name}!`,
          actors: [
            { id: pg.id, from: p1, to: p1, pose: 'chest_pass', faceTarget: p2 },
            { id: sg.id, from: p2, to: p2, pose: 'ready', faceTarget: p1 },
            { id: o2.id, from: [o2.x, o2.z], to: [p2[0] + 1.4, p2[1] + 1.2], pose: 'defend_stance', faceTarget: p2 },
          ],
          ball: { from: v3(p1, 1.25), to: v3(p2, 1.25), apexY: 1.42, kind: 'pass', tStart: 2.03, tEnd: 2.96, carrierId: pg.id, showArc: true, arcColor: 0x38bdf8 },
        },
        {
          tStart: 3.1,
          tEnd: 4.7,
          label: '3/4 · SWING PASS',
          caption: `${sg.name} memindahkan bola cepat ke sayap seberang (${sf.name}).`,
          actors: [
            { id: sg.id, from: p2, to: p2, pose: 'chest_pass', faceTarget: p3 },
            { id: sf.id, from: p3, to: p3, pose: 'ready', faceTarget: p2 },
            { id: o1.id, from: [p1[0] + 1.8, -0.4], to: [dims.rimX - 5.2, 1.2], pose: 'defend_stance', faceTarget: p3 },
          ],
          ball: { from: v3(p2, 1.25), to: v3(p3, 1.25), apexY: 1.5, kind: 'pass', tStart: 3.38, tEnd: 4.5, carrierId: sg.id, showArc: true, arcColor: 0x38bdf8 },
        },
        {
          tStart: 4.7,
          tEnd: 6.4,
          label: '4/4 · KEMBALI KE PG',
          caption: 'Sirkulasi Chest Pass membuat formasi pertahanan lawan terus bergeser.',
          actors: [
            { id: sf.id, from: p3, to: p3, pose: 'chest_pass', faceTarget: p1 },
            { id: pg.id, from: p1, to: p1, pose: 'ready', faceTarget: p3 },
          ],
          ball: { from: v3(p3, 1.25), to: v3(p1, 1.25), apexY: 1.46, kind: 'pass', tStart: 5.0, tEnd: 6.1, carrierId: sf.id, showArc: true, arcColor: 0x38bdf8 },
        },
      ],
    };
  }

  if (drillId === 'bounce_pass') {
    const p1: [number, number] = [dims.rimX - 7.6, -1.2];
    const cStart: [number, number] = [dims.rimX - 4.4, 3.4];
    const cCut: [number, number] = [dims.rimX - 2.3, 1.3];
    return {
      drillId,
      duration: 6.8,
      phases: [
        {
          tStart: 0,
          tEnd: 1.8,
          label: '1/4 · BACA CELAH',
          caption: `${pg.name} mendribble rendah menunggu ${c.name} memotong masuk paint.`,
          actors: [
            { id: pg.id, from: [pg.x, pg.z], to: p1, pose: 'dribble_low', faceTarget: cStart },
            { id: c.id, from: [c.x, c.z], to: cStart, pose: 'ready', faceTarget: p1 },
            { id: o1.id, from: [o1.x, o1.z], to: [p1[0] + 1.5, -0.7], pose: 'defend_stance', faceTarget: p1 },
          ],
          ball: { from: v3(p1, 1.0), to: v3(p1, 1.0), apexY: 1.05, kind: 'dribble', tStart: 0, tEnd: 1.8, carrierId: pg.id },
        },
        {
          tStart: 1.8,
          tEnd: 3.4,
          label: '2/4 · BOUNCE PASS',
          caption: 'Operan pantul 2/3 jarak melewati jangkauan tangan bek lawan!',
          actors: [
            { id: pg.id, from: p1, to: p1, pose: 'chest_pass', faceTarget: cCut },
            { id: c.id, from: cStart, to: cCut, pose: 'run', faceTarget: p1 },
            { id: o5.id, from: [o5.x, o5.z], to: [cCut[0] + 0.9, cCut[1] - 0.5], pose: 'defend_stance', faceTarget: cCut },
          ],
          ball: {
            from: v3(p1, 1.08),
            to: v3(cCut, 1.15),
            apexY: 1.2,
            kind: 'bounce',
            tStart: 2.08,
            tEnd: 3.25,
            carrierId: pg.id,
            showArc: true,
            arcColor: 0xfb923c,
            targetFloor: [p1[0] * 0.43 + cCut[0] * 0.57, p1[1] * 0.43 + cCut[1] * 0.57],
          },
        },
        {
          tStart: 3.4,
          tEnd: 5.3,
          label: '3/4 · BANK SHOT',
          caption: `${c.name} menangkap bola pantul lalu melompat menyelesaikan di dekat ring!`,
          actors: [
            { id: c.id, from: cCut, to: [dims.rimX - 1.1, 0.7], pose: 'layup', faceTarget: rimFloor },
            { id: pg.id, from: p1, to: [dims.rimX - 6.8, -1.0], pose: 'ready', faceTarget: rimFloor },
          ],
          ball: {
            from: v3([dims.rimX - 1.3, 0.75], 2.15),
            to: rim,
            apexY: 3.55,
            kind: 'layup',
            tStart: 4.18,
            tEnd: 5.12,
            carrierId: c.id,
            showArc: true,
            arcColor: 0xfde047,
            pointsAward: { team: 'blue', value: 2 },
          },
        },
        {
          tStart: 5.3,
          tEnd: 6.8,
          label: '4/4 · POIN +2',
          caption: 'MASUK! +2 poin hasil kombinasi Bounce Pass & backdoor cut tajam.',
          actors: [
            { id: c.id, from: [dims.rimX - 1.1, 0.7], to: [dims.rimX - 1.5, 1.0], pose: 'celebrate', faceTarget: rimFloor },
            { id: pg.id, from: [dims.rimX - 6.8, -1.0], to: [dims.rimX - 6.8, -1.0], pose: 'celebrate', faceTarget: rimFloor },
          ],
        },
      ],
    };
  }

  if (drillId === 'overhead_pass') {
    const p1: [number, number] = [dims.rimX - 8.2, -0.8];
    const post: [number, number] = [dims.rimX - 2.6, 2.2];
    return {
      drillId,
      duration: 6.5,
      phases: [
        {
          tStart: 0,
          tEnd: 1.8,
          label: '1/4 · TEKANAN BEK',
          caption: `${o1.name} menutup operan datar; ${pg.name} mengangkat bola tinggi di atas kepala.`,
          actors: [
            { id: pg.id, from: [pg.x, pg.z], to: p1, pose: 'inbound_hold', faceTarget: post },
            { id: o1.id, from: [o1.x, o1.z], to: [p1[0] + 1.25, -0.2], pose: 'defend_stance', faceTarget: p1 },
            { id: c.id, from: [c.x, c.z], to: post, pose: 'box_out', faceTarget: p1 },
          ],
          ball: { from: v3(p1, 2.15), to: v3(p1, 2.15), apexY: 2.15, kind: 'hold', tStart: 0, tEnd: 1.8, carrierId: pg.id },
        },
        {
          tStart: 1.8,
          tEnd: 3.4,
          label: '2/4 · OVERHEAD PASS',
          caption: 'Operan lob melambung melewati kepala bek langsung ke tangan Center di low post!',
          actors: [
            { id: pg.id, from: p1, to: p1, pose: 'overhead_pass', faceTarget: post },
            { id: c.id, from: post, to: post, pose: 'ready', faceTarget: p1 },
            { id: o5.id, from: [o5.x, o5.z], to: [post[0] + 0.9, post[1] - 0.5], pose: 'defend_stance', faceTarget: post },
          ],
          ball: {
            from: v3(p1, 2.15),
            to: v3(post, 1.85),
            apexY: 3.65,
            kind: 'pass',
            tStart: 2.12,
            tEnd: 3.25,
            carrierId: pg.id,
            showArc: true,
            arcColor: 0xa78bfa,
          },
        },
        {
          tStart: 3.4,
          tEnd: 5.0,
          label: '3/4 · PENYELESAIAN POST',
          caption: `${c.name} berbalik cepat dan melepaskan tembakan dekat ring!`,
          actors: [
            { id: c.id, from: post, to: [dims.rimX - 1.2, 0.9], pose: 'layup', faceTarget: rimFloor },
          ],
          ball: {
            from: v3([dims.rimX - 1.6, 1.2], 2.15),
            to: rim,
            apexY: 3.65,
            kind: 'layup',
            tStart: 4.08,
            tEnd: 4.92,
            carrierId: c.id,
            showArc: true,
            arcColor: 0xfde047,
            pointsAward: { team: 'blue', value: 2 },
          },
        },
        {
          tStart: 5.0,
          tEnd: 6.5,
          label: '4/4 · POIN +2',
          caption: 'Overhead Pass efektif menembus penjagaan ketat (double team).',
          actors: [
            { id: c.id, from: [dims.rimX - 1.2, 0.9], to: [dims.rimX - 1.6, 1.2], pose: 'celebrate', faceTarget: rimFloor },
          ],
        },
      ],
    };
  }

  if (drillId === 'crossover') {
    const startPt: [number, number] = [dims.rimX - 8.6, 0];
    const zigL: [number, number] = [dims.rimX - 6.3, -1.9];
    const zigR: [number, number] = [dims.rimX - 3.6, 1.2];
    const finishPt: [number, number] = [dims.rimX - 1.05, 0.4];
    return {
      drillId,
      duration: 7.2,
      phases: [
        {
          tStart: 0,
          tEnd: 2.0,
          label: '1/4 · JAB & DRIBBLE',
          caption: `${pg.name} merendahkan bahu memancing bek ke sisi kiri.`,
          actors: [
            { id: pg.id, from: [pg.x, pg.z], to: zigL, pose: 'dribble_low', faceTarget: rimFloor },
            { id: o1.id, from: [o1.x, o1.z], to: [zigL[0] + 1.4, zigL[1] + 0.3], pose: 'defend_stance', faceTarget: zigL },
          ],
          ball: { from: v3(startPt, 1.0), to: v3(zigL, 0.95), apexY: 1.05, kind: 'dribble', tStart: 0, tEnd: 2.0, carrierId: pg.id },
        },
        {
          tStart: 2.0,
          tEnd: 3.9,
          label: '2/4 · CROSSOVER!',
          caption: 'Pindah tangan kilat (crossover) ke kanan — bek tertinggal di belakang!',
          actors: [
            { id: pg.id, from: zigL, to: zigR, pose: 'crossover', faceTarget: rimFloor },
            { id: o1.id, from: [zigL[0] + 1.4, zigL[1] + 0.3], to: [zigL[0] + 1.1, zigL[1] - 0.9], pose: 'defend_stance', faceTarget: zigR },
          ],
          ball: { from: v3(zigL, 0.95), to: v3(zigR, 0.95), apexY: 1.05, kind: 'dribble', tStart: 2.0, tEnd: 3.9, carrierId: pg.id, showArc: true, arcColor: 0x34d399 },
        },
        {
          tStart: 3.9,
          tEnd: 5.7,
          label: '3/4 · DRIVE & LAY-UP',
          caption: 'Akselerasi tajam ke ring lalu finish lay-up lembut!',
          actors: [
            { id: pg.id, from: zigR, to: finishPt, pose: 'layup', faceTarget: rimFloor },
            { id: o5.id, from: [o5.x, o5.z], to: [dims.rimX - 1.3, -0.7], pose: 'rebound', faceTarget: rimFloor },
          ],
          ball: {
            from: v3(zigR, 1.4),
            to: rim,
            apexY: 3.65,
            kind: 'layup',
            tStart: 4.65,
            tEnd: 5.58,
            carrierId: pg.id,
            showArc: true,
            arcColor: 0xfde047,
            pointsAward: { team: 'blue', value: 2 },
          },
        },
        {
          tStart: 5.7,
          tEnd: 7.2,
          label: '4/4 · POIN +2',
          caption: 'Crossover + Lay-Up mulus melewati penjagaan satu lawan satu!',
          actors: [
            { id: pg.id, from: finishPt, to: [dims.rimX - 1.4, 1.1], pose: 'celebrate', faceTarget: rimFloor },
          ],
        },
      ],
    };
  }

  if (drillId === 'free_throw') {
    const shooterPt: [number, number] = [dims.halfL - dims.keyLength, 0];
    return {
      drillId,
      duration: 6.2,
      phases: [
        {
          tStart: 0,
          tEnd: 2.1,
          label: '1/3 · FOKUS & ROUTINE',
          caption: `Lemparan Bebas dari garis ${dims.freeThrowDist.toFixed(1).replace('.', ',')} m — pemain berbaris siap rebound di sisi paint.`,
          actors: [
            { id: sg.id, from: [sg.x, sg.z], to: shooterPt, pose: 'dribble_low', faceTarget: rimFloor },
            { id: pf.id, from: [pf.x, pf.z], to: [dims.halfL - 2.6, -dims.keyWidth / 2 - 0.55], pose: 'box_out', faceTarget: rimFloor },
            { id: c.id, from: [c.x, c.z], to: [dims.halfL - 2.6, dims.keyWidth / 2 + 0.55], pose: 'box_out', faceTarget: rimFloor },
            { id: o4.id, from: [o4.x, o4.z], to: [dims.halfL - 1.6, -dims.keyWidth / 2 - 0.55], pose: 'box_out', faceTarget: rimFloor },
            { id: o5.id, from: [o5.x, o5.z], to: [dims.halfL - 1.6, dims.keyWidth / 2 + 0.55], pose: 'box_out', faceTarget: rimFloor },
          ],
          ball: { from: v3(shooterPt, 1.35), to: v3(shooterPt, 1.35), apexY: 1.4, kind: 'dribble', tStart: 0, tEnd: 1.9, carrierId: sg.id },
        },
        {
          tStart: 2.1,
          tEnd: 4.3,
          label: '2/3 · TEMBAKAN BEBAS',
          caption: 'Teknik BEEF: tekuk lutut, angkat siku lurus, follow-through membentuk leher angsa!',
          actors: [
            { id: sg.id, from: shooterPt, to: shooterPt, pose: 'free_throw', faceTarget: rimFloor },
            { id: pf.id, from: [dims.halfL - 2.6, -dims.keyWidth / 2 - 0.55], to: [dims.halfL - 2.6, -dims.keyWidth / 2 - 0.55], pose: 'ready', faceTarget: rimFloor },
            { id: c.id, from: [dims.halfL - 2.6, dims.keyWidth / 2 + 0.55], to: [dims.halfL - 2.6, dims.keyWidth / 2 + 0.55], pose: 'ready', faceTarget: rimFloor },
          ],
          ball: {
            from: v3(shooterPt, 2.2),
            to: rim,
            apexY: 4.85,
            kind: 'shot',
            tStart: 2.94,
            tEnd: 4.15,
            carrierId: sg.id,
            showArc: true,
            arcColor: 0xfde047,
            pointsAward: { team: 'blue', value: 1 },
          },
        },
        {
          tStart: 4.3,
          tEnd: 6.2,
          label: '3/3 · SWISH +1!',
          caption: 'MASUK BERSIH! Lemparan bebas bernilai +1 poin.',
          actors: [
            { id: sg.id, from: shooterPt, to: shooterPt, pose: 'celebrate', faceTarget: rimFloor },
            { id: pf.id, from: [dims.halfL - 2.6, -dims.keyWidth / 2 - 0.55], to: [dims.halfL - 2.6, -dims.keyWidth / 2 - 0.55], pose: 'celebrate', faceTarget: rimFloor },
          ],
        },
      ],
    };
  }

  if (drillId === 'inbound') {
    const outPt: [number, number] = [dims.halfL + 0.55, -2.5];
    const cutStart: [number, number] = [dims.rimX - 4.2, 1.4];
    const cutCatch: [number, number] = [dims.rimX - 2.5, -1.6];
    return {
      drillId,
      duration: 6.6,
      phases: [
        {
          tStart: 0,
          tEnd: 1.9,
          label: '1/4 · POSISI BASELINE',
          caption: `${sf.name} berdiri di luar baseline (batas waktu 5 detik untuk melempar bola masuk).`,
          actors: [
            { id: sf.id, from: [sf.x, sf.z], to: outPt, pose: 'inbound_hold', faceTarget: cutStart },
            { id: pf.id, from: [pf.x, pf.z], to: [dims.rimX - 3.3, -0.5], pose: 'screen_set', faceTarget: cutStart },
            { id: sg.id, from: [sg.x, sg.z], to: cutStart, pose: 'ready', faceTarget: outPt },
            { id: o2.id, from: [o2.x, o2.z], to: [cutStart[0] - 0.6, cutStart[1] + 0.8], pose: 'defend_stance', faceTarget: cutStart },
          ],
          ball: { from: v3(outPt, 2.15), to: v3(outPt, 2.15), apexY: 2.15, kind: 'hold', tStart: 0, tEnd: 1.9, carrierId: sf.id },
        },
        {
          tStart: 1.9,
          tEnd: 3.4,
          label: '2/4 · INBOUND PASS',
          caption: `${sg.name} memotong memanfaatkan screen lalu menerima lemparan ke dalam!`,
          actors: [
            { id: sf.id, from: outPt, to: outPt, pose: 'overhead_pass', faceTarget: cutCatch },
            { id: sg.id, from: cutStart, to: cutCatch, pose: 'run', faceTarget: outPt },
          ],
          ball: {
            from: v3(outPt, 2.05),
            to: v3(cutCatch, 1.35),
            apexY: 2.25,
            kind: 'pass',
            tStart: 2.2,
            tEnd: 3.25,
            carrierId: sf.id,
            showArc: true,
            arcColor: 0x38bdf8,
          },
        },
        {
          tStart: 3.4,
          tEnd: 5.1,
          label: '3/4 · CATCH & SHOOT',
          caption: 'Catch-and-shoot cepat sebelum bek kembali menutup ruang tembak!',
          actors: [
            { id: sg.id, from: cutCatch, to: cutCatch, pose: 'shoot_jump', faceTarget: rimFloor },
            { id: sf.id, from: outPt, to: [dims.halfL - 0.8, -3.5], pose: 'run', faceTarget: rimFloor },
          ],
          ball: {
            from: v3(cutCatch, 2.3),
            to: rim,
            apexY: 4.35,
            kind: 'shot',
            tStart: 4.08,
            tEnd: 5.02,
            carrierId: sg.id,
            showArc: true,
            arcColor: 0xfde047,
            pointsAward: { team: 'blue', value: 2 },
          },
        },
        {
          tStart: 5.1,
          tEnd: 6.6,
          label: '4/4 · POIN +2',
          caption: 'Skema Baseline Out-of-Bounds (BLOB) sukses mencetak angka instan!',
          actors: [
            { id: sg.id, from: cutCatch, to: cutCatch, pose: 'celebrate', faceTarget: rimFloor },
            { id: sf.id, from: [dims.halfL - 0.8, -3.5], to: [dims.halfL - 0.8, -3.5], pose: 'celebrate', faceTarget: rimFloor },
          ],
        },
      ],
    };
  }

  if (drillId === 'pick_roll') {
    const pgStart: [number, number] = [dims.rimX - 8.4, 0.2];
    const pfScreen: [number, number] = [dims.rimX - 6.2, -1.3];
    const pgDrive: [number, number] = [dims.rimX - 4.7, -2.2];
    const pfRoll: [number, number] = [dims.rimX - 1.8, -0.5];
    return {
      drillId,
      duration: 7.6,
      phases: [
        {
          tStart: 0,
          tEnd: 2.0,
          label: '1/5 · SCREEN (PICK)',
          caption: `${pf.name} naik memasang Screen (Pick) kokoh di samping bek PG.`,
          actors: [
            { id: pg.id, from: [pg.x, pg.z], to: pgStart, pose: 'dribble_low', faceTarget: rimFloor },
            { id: pf.id, from: [pf.x, pf.z], to: pfScreen, pose: 'screen_set', faceTarget: pgStart },
            { id: o1.id, from: [o1.x, o1.z], to: [pgStart[0] + 1.5, -0.1], pose: 'defend_stance', faceTarget: pgStart },
          ],
          ball: { from: v3(pgStart, 1.0), to: v3(pgStart, 1.0), apexY: 1.05, kind: 'dribble', tStart: 0, tEnd: 2.0, carrierId: pg.id },
        },
        {
          tStart: 2.0,
          tEnd: 3.7,
          label: '2/5 · MEMOTONG & ROLL',
          caption: 'PG memotong bahu screen sementara PF berputar (roll) bebas menuju ring!',
          actors: [
            { id: pg.id, from: pgStart, to: pgDrive, pose: 'dribble_low', faceTarget: rimFloor },
            { id: pf.id, from: pfScreen, to: [dims.rimX - 3.9, -0.8], pose: 'run', faceTarget: pgDrive },
            { id: o1.id, from: [pgStart[0] + 1.5, -0.1], to: [pfScreen[0] - 0.5, -0.4], pose: 'defend_stance', faceTarget: pgDrive },
            { id: o4.id, from: [o4.x, o4.z], to: [dims.rimX - 3.5, -2.0], pose: 'defend_stance', faceTarget: pgDrive },
          ],
          ball: { from: v3(pgStart, 1.05), to: v3(pgDrive, 1.05), apexY: 1.15, kind: 'dribble', tStart: 2.0, tEnd: 3.7, carrierId: pg.id },
        },
        {
          tStart: 3.7,
          tEnd: 5.0,
          label: '3/5 · POCKET PASS',
          caption: 'Umpan terobosan pantul (Pocket Pass) dari PG ke PF yang bebas di area paint!',
          actors: [
            { id: pg.id, from: pgDrive, to: pgDrive, pose: 'chest_pass', faceTarget: pfRoll },
            { id: pf.id, from: [dims.rimX - 3.9, -0.8], to: pfRoll, pose: 'run', faceTarget: pgDrive },
          ],
          ball: {
            from: v3(pgDrive, 1.12),
            to: v3(pfRoll, 1.25),
            apexY: 1.32,
            kind: 'bounce',
            tStart: 3.93,
            tEnd: 4.85,
            carrierId: pg.id,
            showArc: true,
            arcColor: 0xfb923c,
          },
        },
        {
          tStart: 5.0,
          tEnd: 6.3,
          label: '4/5 · FINISH LAY-UP',
          caption: `${pf.name} menyelesaikan Pick & Roll dengan Lay-Up lembut!`,
          actors: [
            { id: pf.id, from: pfRoll, to: [dims.rimX - 0.9, -0.2], pose: 'layup', faceTarget: rimFloor },
          ],
          ball: {
            from: v3(pfRoll, 2.1),
            to: rim,
            apexY: 3.55,
            kind: 'layup',
            tStart: 5.55,
            tEnd: 6.22,
            carrierId: pf.id,
            showArc: true,
            arcColor: 0xfde047,
            pointsAward: { team: 'blue', value: 2 },
          },
        },
        {
          tStart: 6.3,
          tEnd: 7.6,
          label: '5/5 · POIN +2',
          caption: 'BOLA MASUK! Kolaborasi klasik Pick & Roll sangat efektif memecah pertahanan.',
          actors: [
            { id: pf.id, from: [dims.rimX - 0.9, -0.2], to: [dims.rimX - 1.3, -0.4], pose: 'celebrate', faceTarget: rimFloor },
            { id: pg.id, from: pgDrive, to: pgDrive, pose: 'celebrate', faceTarget: rimFloor },
          ],
        },
      ],
    };
  }

  if (drillId === 'fast_break') {
    const startX = dims.isHalfCourt ? -dims.halfL + 1.8 : -dims.halfL + 4.5;
    const midX = dims.isHalfCourt ? dims.rimX - 5.2 : 0.8;
    const finishPt: [number, number] = [dims.rimX - 1.1, -0.5];
    return {
      drillId,
      duration: 7.4,
      phases: [
        {
          tStart: 0,
          tEnd: 1.9,
          label: '1/4 · REBOUND & OUTLET',
          caption: `${c.name} mengamankan rebound lalu mengirim outlet pass cepat ke PG!`,
          actors: [
            { id: c.id, from: [startX, 1.0], to: [startX + 0.5, 0.8], pose: 'rebound', faceTarget: [startX + 4, -1.2] },
            { id: pg.id, from: [startX + 2.8, -1.6], to: [midX - 2.4, -2.0], pose: 'run', faceTarget: rimFloor },
            { id: sg.id, from: [startX + 3.5, 2.4], to: [midX + 1.5, 3.2], pose: 'run', faceTarget: rimFloor },
          ],
          ball: {
            from: v3([startX, 1.0], 1.7),
            to: v3([midX - 2.4, -2.0], 1.3),
            apexY: 2.35,
            kind: 'pass',
            tStart: 0.4,
            tEnd: 1.72,
            carrierId: c.id,
            showArc: true,
            arcColor: 0x38bdf8,
          },
        },
        {
          tStart: 1.9,
          tEnd: 4.2,
          label: '2/4 · SPRINT 2v1',
          caption: 'Transisi kilat 2 lawan 1 — PG mendribble cepat di jalur tengah!',
          actors: [
            { id: pg.id, from: [midX - 2.4, -2.0], to: [dims.rimX - 4.4, -0.7], pose: 'dribble_low', faceTarget: rimFloor },
            { id: sg.id, from: [midX + 1.5, 3.2], to: [dims.rimX - 2.8, 2.8], pose: 'run', faceTarget: rimFloor },
            { id: o1.id, from: [midX + 1.8, 0.2], to: [dims.rimX - 3.6, 0.2], pose: 'defend_stance', faceTarget: rimFloor },
          ],
          ball: { from: v3([midX - 2.4, -2.0], 1.0), to: v3([dims.rimX - 4.4, -0.7], 1.0), apexY: 1.15, kind: 'dribble', tStart: 1.9, tEnd: 4.2, carrierId: pg.id },
        },
        {
          tStart: 4.2,
          tEnd: 6.0,
          label: '3/4 · SPEED LAY-UP',
          caption: 'PG melesat menyelesaikan speed lay-up sebelum pertahanan lawan kembali!',
          actors: [
            { id: pg.id, from: [dims.rimX - 4.4, -0.7], to: finishPt, pose: 'layup', faceTarget: rimFloor },
            { id: sg.id, from: [dims.rimX - 2.8, 2.8], to: [dims.rimX - 1.6, 2.0], pose: 'run', faceTarget: rimFloor },
          ],
          ball: {
            from: v3([dims.rimX - 2.4, -0.6], 2.1),
            to: rim,
            apexY: 3.55,
            kind: 'layup',
            tStart: 4.95,
            tEnd: 5.88,
            carrierId: pg.id,
            showArc: true,
            arcColor: 0xfde047,
            pointsAward: { team: 'blue', value: 2 },
          },
        },
        {
          tStart: 6.0,
          tEnd: 7.4,
          label: '4/4 · POIN +2',
          caption: 'FAST BREAK SEMPURNA! +2 poin lewat serangan balik cepat.',
          actors: [
            { id: pg.id, from: finishPt, to: [dims.rimX - 1.4, -1.2], pose: 'celebrate', faceTarget: rimFloor },
            { id: sg.id, from: [dims.rimX - 1.6, 2.0], to: [dims.rimX - 1.6, 2.0], pose: 'celebrate', faceTarget: rimFloor },
          ],
        },
      ],
    };
  }

  if (drillId === 'jump_shot') {
    const pgPt: [number, number] = [dims.rimX - 8.1, 0.8];
    const sgSpot: [number, number] = [dims.rimX - 5.1, -(dims.threePtRadius * 0.78)];
    return {
      drillId,
      duration: 6.6,
      phases: [
        {
          tStart: 0,
          tEnd: 1.7,
          label: '1/4 · BUKA RUANG 3P',
          caption: `${sg.name} keluar dari garis 3 poin mencari ruang tembak yang bersih.`,
          actors: [
            { id: pg.id, from: [pg.x, pg.z], to: pgPt, pose: 'dribble_low', faceTarget: sgSpot },
            { id: sg.id, from: [sg.x, sg.z], to: sgSpot, pose: 'ready', faceTarget: rimFloor },
            { id: o2.id, from: [o2.x, o2.z], to: [sgSpot[0] + 1.8, sgSpot[1] + 1.2], pose: 'defend_stance', faceTarget: sgSpot },
          ],
          ball: { from: v3(pgPt, 1.05), to: v3(pgPt, 1.05), apexY: 1.15, kind: 'dribble', tStart: 0, tEnd: 1.7, carrierId: pg.id },
        },
        {
          tStart: 1.7,
          tEnd: 2.9,
          label: '2/4 · SHOOTING POCKET',
          caption: 'Operan presisi ke kantong tembak (shooting pocket) SG.',
          actors: [
            { id: pg.id, from: pgPt, to: pgPt, pose: 'chest_pass', faceTarget: sgSpot },
            { id: sg.id, from: sgSpot, to: sgSpot, pose: 'ready', faceTarget: pgPt },
          ],
          ball: { from: v3(pgPt, 1.25), to: v3(sgSpot, 1.25), apexY: 1.48, kind: 'pass', tStart: 1.92, tEnd: 2.82, carrierId: pg.id, showArc: true, arcColor: 0x38bdf8 },
        },
        {
          tStart: 2.9,
          tEnd: 5.1,
          label: '3/4 · JUMP SHOT 3P',
          caption: 'BEEF! SG melompat seimbang melepas parabola tinggi dari luar busur 3 poin!',
          actors: [
            { id: sg.id, from: sgSpot, to: sgSpot, pose: 'shoot_jump', faceTarget: rimFloor },
            { id: o2.id, from: [sgSpot[0] + 1.8, sgSpot[1] + 1.2], to: [sgSpot[0] + 0.8, sgSpot[1] + 0.5], pose: 'rebound', faceTarget: sgSpot },
          ],
          ball: {
            from: v3(sgSpot, 2.35),
            to: rim,
            apexY: 5.35,
            kind: 'shot',
            tStart: 3.74,
            tEnd: 5.0,
            carrierId: sg.id,
            showArc: true,
            arcColor: 0xfde047,
            pointsAward: { team: 'blue', value: 3 },
          },
        },
        {
          tStart: 5.1,
          tEnd: 6.6,
          label: '4/4 · SWISH +3!',
          caption: `SWISH! +3 POIN bersih dari luar busur ${dims.threePtRadius.toFixed(2).replace('.', ',')} m.`,
          actors: [
            { id: sg.id, from: sgSpot, to: sgSpot, pose: 'celebrate', faceTarget: rimFloor },
            { id: pg.id, from: pgPt, to: pgPt, pose: 'celebrate', faceTarget: rimFloor },
          ],
        },
      ],
    };
  }

  if (drillId === 'lay_up') {
    const startPt: [number, number] = [dims.rimX - 7.8, 2.4];
    const step1: [number, number] = [dims.rimX - 3.6, 1.2];
    const takeoff: [number, number] = [dims.rimX - 1.15, 0.5];
    return {
      drillId,
      duration: 6.9,
      phases: [
        {
          tStart: 0,
          tEnd: 2.5,
          label: '1/4 · DRIVE SAYAP',
          caption: `${sf.name} mendribble eksplosif menembus sisi sayap menuju area key.`,
          actors: [
            { id: sf.id, from: [sf.x, sf.z], to: step1, pose: 'dribble_low', faceTarget: rimFloor },
            { id: o3.id, from: [o3.x, o3.z], to: [step1[0] + 1.2, step1[1] - 0.6], pose: 'defend_stance', faceTarget: step1 },
          ],
          ball: { from: v3(startPt, 1.0), to: v3(step1, 1.0), apexY: 1.15, kind: 'dribble', tStart: 0, tEnd: 2.5, carrierId: sf.id },
        },
        {
          tStart: 2.5,
          tEnd: 3.5,
          label: '2/4 · LANGKAH 1-2',
          caption: 'Ritme langkah kanan-kiri mengumpulkan tenaga sebelum melompat ke ring!',
          actors: [
            { id: sf.id, from: step1, to: takeoff, pose: 'run', faceTarget: rimFloor },
            { id: o5.id, from: [o5.x, o5.z], to: [dims.rimX - 1.3, -0.8], pose: 'defend_stance', faceTarget: rimFloor },
          ],
          ball: { from: v3(step1, 1.3), to: v3(takeoff, 1.35), apexY: 1.4, kind: 'hold', tStart: 2.5, tEnd: 3.5, carrierId: sf.id },
        },
        {
          tStart: 3.5,
          tEnd: 5.4,
          label: '3/4 · FINGER ROLL',
          caption: 'Melompat tinggi angkat lutut, sentuhan lembut ke papan pantul hingga masuk jaring!',
          actors: [
            { id: sf.id, from: takeoff, to: [dims.rimX - 0.6, 0.3], pose: 'layup', faceTarget: rimFloor },
            { id: o5.id, from: [dims.rimX - 1.3, -0.8], to: [dims.rimX - 1.3, -0.8], pose: 'rebound', faceTarget: rimFloor },
          ],
          ball: {
            from: v3(takeoff, 2.35),
            to: rim,
            apexY: 3.65,
            kind: 'layup',
            tStart: 4.26,
            tEnd: 5.28,
            carrierId: sf.id,
            showArc: true,
            arcColor: 0xfde047,
            pointsAward: { team: 'blue', value: 2 },
          },
        },
        {
          tStart: 5.4,
          tEnd: 6.9,
          label: '4/4 · POIN +2',
          caption: 'LAY-UP BERHASIL! +2 poin tanpa pelanggaran traveling.',
          actors: [
            { id: sf.id, from: [dims.rimX - 0.6, 0.3], to: [dims.rimX - 1.2, 1.1], pose: 'celebrate', faceTarget: rimFloor },
          ],
        },
      ],
    };
  }

  if (drillId === 'zone_23') {
    const ballTop: [number, number] = [dims.rimX - 8.2, 0];
    const ballLeft: [number, number] = [dims.rimX - 5.9, -4.8];
    const ballRight: [number, number] = [dims.rimX - 5.9, 4.8];
    return {
      drillId,
      duration: 8.2,
      phases: [
        {
          tStart: 0,
          tEnd: 2.6,
          label: '1/3 · BENTUK ZONA 2-3',
          caption: '2 guard (Oranye) menutup puncak busur, 3 big-man mengunci area paint.',
          actors: [
            { id: pg.id, from: [pg.x, pg.z], to: ballTop, pose: 'dribble_low', faceTarget: rimFloor },
            { id: o1.id, from: [o1.x, o1.z], to: [dims.rimX - 6.0, -1.9], pose: 'defend_stance', faceTarget: ballTop },
            { id: o2.id, from: [o2.x, o2.z], to: [dims.rimX - 6.0, 1.9], pose: 'defend_stance', faceTarget: ballTop },
            { id: o3.id, from: [o3.x, o3.z], to: [dims.rimX - 2.9, -3.4], pose: 'defend_stance', faceTarget: ballTop },
            { id: o4.id, from: [o4.x, o4.z], to: [dims.rimX - 2.9, 3.4], pose: 'defend_stance', faceTarget: ballTop },
            { id: o5.id, from: [o5.x, o5.z], to: [dims.rimX - 1.7, 0], pose: 'defend_stance', faceTarget: ballTop },
          ],
          ball: { from: v3(ballTop, 1.05), to: v3(ballTop, 1.05), apexY: 1.15, kind: 'dribble', tStart: 0, tEnd: 2.4, carrierId: pg.id },
        },
        {
          tStart: 2.6,
          tEnd: 5.4,
          label: '2/3 · ROTASI KIRI',
          caption: 'Bola ke sayap kiri — seluruh formasi zona 2-3 kompak bergeser ke kiri!',
          actors: [
            { id: pg.id, from: ballTop, to: ballTop, pose: 'chest_pass', faceTarget: ballLeft },
            { id: sg.id, from: [sg.x, sg.z], to: ballLeft, pose: 'ready', faceTarget: rimFloor },
            { id: o1.id, from: [dims.rimX - 6.0, -1.9], to: [dims.rimX - 5.4, -3.4], pose: 'defend_stance', faceTarget: ballLeft },
            { id: o2.id, from: [dims.rimX - 6.0, 1.9], to: [dims.rimX - 5.2, 0.2], pose: 'defend_stance', faceTarget: ballLeft },
            { id: o3.id, from: [dims.rimX - 2.9, -3.4], to: [dims.rimX - 2.5, -4.4], pose: 'defend_stance', faceTarget: ballLeft },
            { id: o5.id, from: [dims.rimX - 1.7, 0], to: [dims.rimX - 1.7, -1.4], pose: 'defend_stance', faceTarget: ballLeft },
            { id: o4.id, from: [dims.rimX - 2.9, 3.4], to: [dims.rimX - 2.3, 1.8], pose: 'defend_stance', faceTarget: ballLeft },
          ],
          ball: { from: v3(ballTop, 1.25), to: v3(ballLeft, 1.25), apexY: 1.6, kind: 'pass', tStart: 3.1, tEnd: 4.1, carrierId: pg.id, showArc: true, arcColor: 0x38bdf8 },
        },
        {
          tStart: 5.4,
          tEnd: 8.2,
          label: '3/3 · ROTASI KANAN',
          caption: 'Bola menyilang ke sayap kanan — 5 bek Oranye kembali menutup rapat celah tembak.',
          actors: [
            { id: sg.id, from: ballLeft, to: ballLeft, pose: 'chest_pass', faceTarget: ballRight },
            { id: sf.id, from: [sf.x, sf.z], to: ballRight, pose: 'ready', faceTarget: rimFloor },
            { id: o2.id, from: [dims.rimX - 5.2, 0.2], to: [dims.rimX - 5.4, 3.4], pose: 'defend_stance', faceTarget: ballRight },
            { id: o1.id, from: [dims.rimX - 5.4, -3.4], to: [dims.rimX - 5.2, -0.2], pose: 'defend_stance', faceTarget: ballRight },
            { id: o4.id, from: [dims.rimX - 2.3, 1.8], to: [dims.rimX - 2.5, 4.4], pose: 'defend_stance', faceTarget: ballRight },
            { id: o5.id, from: [dims.rimX - 1.7, -1.4], to: [dims.rimX - 1.7, 1.4], pose: 'defend_stance', faceTarget: ballRight },
            { id: o3.id, from: [dims.rimX - 2.5, -4.4], to: [dims.rimX - 2.3, -1.8], pose: 'defend_stance', faceTarget: ballRight },
          ],
          ball: { from: v3(ballLeft, 1.25), to: v3(ballRight, 1.25), apexY: 2.25, kind: 'pass', tStart: 5.9, tEnd: 6.95, carrierId: sg.id, showArc: true, arcColor: 0x38bdf8 },
        },
      ],
    };
  }

  // Default: free_flow (dynamic half-court basketball possession)
  const top: [number, number] = [dims.rimX - 8.2, 0];
  const leftW: [number, number] = [dims.rimX - 6.3, -4.6];
  const rightW: [number, number] = [dims.rimX - 6.2, 4.6];
  const elbow: [number, number] = [dims.rimX - 4.1, -1.6];
  return {
    drillId: 'free_flow',
    duration: 11.4,
    phases: [
      {
        tStart: 0,
        tEnd: 2.4,
        label: '1/5 · ATUR TEMPO',
        caption: `${pg.name} mengatur tempo serangan dari luar busur sambil membaca bek.`,
        actors: [
          { id: pg.id, from: [pg.x, pg.z], to: top, pose: 'dribble_low', faceTarget: rimFloor },
          { id: sg.id, from: [sg.x, sg.z], to: leftW, pose: 'ready', faceTarget: top },
          { id: sf.id, from: [sf.x, sf.z], to: rightW, pose: 'ready', faceTarget: top },
          { id: o1.id, from: [o1.x, o1.z], to: [dims.rimX - 6.1, -0.4], pose: 'defend_stance', faceTarget: top },
        ],
        ball: { from: v3(top, 1.05), to: v3(top, 1.05), apexY: 1.15, kind: 'dribble', tStart: 0, tEnd: 2.4, carrierId: pg.id },
      },
      {
        tStart: 2.4,
        tEnd: 4.5,
        label: '2/5 · CHEST PASS',
        caption: 'Chest Pass akurat ke Shooting Guard di sayap kiri.',
        actors: [
          { id: pg.id, from: top, to: top, pose: 'chest_pass', faceTarget: leftW },
          { id: sg.id, from: leftW, to: leftW, pose: 'ready', faceTarget: top },
          { id: pf.id, from: [pf.x, pf.z], to: elbow, pose: 'run', faceTarget: leftW },
        ],
        ball: { from: v3(top, 1.25), to: v3(leftW, 1.25), apexY: 1.48, kind: 'pass', tStart: 2.78, tEnd: 3.85, carrierId: pg.id, showArc: true, arcColor: 0x38bdf8 },
      },
      {
        tStart: 4.5,
        tEnd: 6.7,
        label: '3/6 · BOUNCE KE ELBOW',
        caption: 'Bounce Pass melewati penjagaan ke Power Forward di high post (elbow)!',
        actors: [
          { id: sg.id, from: leftW, to: leftW, pose: 'chest_pass', faceTarget: elbow },
          { id: pf.id, from: elbow, to: elbow, pose: 'ready', faceTarget: rimFloor },
          { id: o4.id, from: [o4.x, o4.z], to: [elbow[0] + 1.2, elbow[1] + 0.5], pose: 'defend_stance', faceTarget: elbow },
        ],
        ball: { from: v3(leftW, 1.05), to: v3(elbow, 1.2), apexY: 1.25, kind: 'bounce', tStart: 4.9, tEnd: 6.15, carrierId: sg.id, showArc: true, arcColor: 0xfb923c },
      },
      {
        tStart: 6.7,
        tEnd: 7.75,
        label: '4/6 · KICK-OUT',
        caption: 'Kick-out cepat dari elbow ke SF yang bebas di luar garis 3 poin!',
        actors: [
          { id: pf.id, from: elbow, to: elbow, pose: 'chest_pass', faceTarget: rightW },
          { id: sf.id, from: rightW, to: rightW, pose: 'ready', faceTarget: elbow },
        ],
        ball: { from: v3(elbow, 1.25), to: v3(rightW, 1.28), apexY: 1.52, kind: 'pass', tStart: 6.88, tEnd: 7.66, carrierId: pf.id, showArc: true, arcColor: 0x38bdf8 },
      },
      {
        tStart: 7.75,
        tEnd: 9.7,
        label: '5/6 · JUMP SHOT 3P',
        caption: 'SF melompat seimbang melepas tembakan 3 poin dengan parabola tinggi!',
        actors: [
          { id: sf.id, from: rightW, to: rightW, pose: 'shoot_jump', faceTarget: rimFloor },
          { id: o3.id, from: [o3.x, o3.z], to: [rightW[0] + 1.0, rightW[1] - 0.6], pose: 'rebound', faceTarget: rightW },
        ],
        ball: {
          from: v3(rightW, 2.35),
          to: rim,
          apexY: 5.35,
          kind: 'shot',
          tStart: 8.49,
          tEnd: 9.62,
          carrierId: sf.id,
          showArc: true,
          arcColor: 0xfde047,
          pointsAward: { team: 'blue', value: 3 },
        },
      },
      {
        tStart: 9.7,
        tEnd: 11.4,
        label: '6/6 · SWISH +3!',
        caption: 'BOLA MASUK! +3 poin dari sirkulasi tim yang rapi dan aktif.',
        actors: [
          { id: sf.id, from: rightW, to: rightW, pose: 'celebrate', faceTarget: rimFloor },
          { id: pg.id, from: top, to: top, pose: 'celebrate', faceTarget: rimFloor },
          { id: pf.id, from: elbow, to: elbow, pose: 'celebrate', faceTarget: rimFloor },
        ],
      },
    ],
  };
}
