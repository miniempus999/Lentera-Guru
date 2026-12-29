import * as THREE from 'three';
import { SENAM_CARPET_TOP_Y, SENAM_MAT_TOP_Y, type SenamAthleteRig } from './senam3dBuilder';

export type SenamPoseType =
  | 'salute'
  | 'idle'
  | 'guling_depan'
  | 'guling_belakang'
  | 'sikap_lilin'
  | 'kayang'
  | 'pesawat'
  | 'meroda'
  | 'spotter_watch'
  | 'judge_sit'
  | 'leher_salah';

export function dampAngleY(current: number, target: number, lambda: number, dt: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

function normAngle(a: number): number {
  let n = ((a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (n < -Math.PI) n += Math.PI * 2;
  return n;
}

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * clamp01(t)) - 1) / 2;
}

function easeInOutCubic(t: number): number {
  const u = clamp01(t);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Shared exact normalized spin progress [0..1] for no-slip roll & cartwheel translation. */
export function getSenamRollSpin(u: number, isCartwheel = false): number {
  if (isCartwheel) return easeInOutSine(smoothstep(0.1, 0.88, clamp01(u)));
  return easeInOutSine(smoothstep(0.16, 0.84, clamp01(u)));
}

const HIP_LOCAL_Y = 0.88;
const _tmpVec = new THREE.Vector3();

/**
 * Exact anatomical floor lock: measures the real world-space lowest point across
 * all body contact anchors and shifts bodyPivot.y so ZERO limb or head ever clips
 * through the mat (or hovers artificially above it)!
 */
function alignLowestAnchorToFloor(rig: SenamAthleteRig, floorY: number): void {
  rig.group.updateMatrixWorld(true);
  const a = rig.anchors;
  const pts: Array<[THREE.Object3D, number]> = [
    [a.headTop, 0.02],
    [a.headCenter, 0.15],
    [a.nape, 0.04],
    [a.leftShoulder, 0.08],
    [a.rightShoulder, 0.08],
    [a.hips, 0.15],
    [a.leftKnee, 0.06],
    [a.rightKnee, 0.06],
    [a.leftFoot, 0.0],
    [a.rightFoot, 0.0],
    [a.leftHand, 0.03],
    [a.rightHand, 0.03],
  ];
  let minY = Infinity;
  for (const [obj, pad] of pts) {
    obj.getWorldPosition(_tmpVec);
    const y = _tmpVec.y - pad;
    if (y < minY) minY = y;
  }
  if (Number.isFinite(minY)) {
    rig.bodyPivot.position.y += floorY - minY;
  }
}

/**
 * Smooth, anatomically accurate floor gymnastics kinematics using verified
 * Three.js 'XYZ' Euler right-hand rule signs:
 * - Limbs hang DOWN (0,-1,0): negative X swings FORWARD (+Z), positive X swings BACKWARD (-Z)
 * - Torso points UP (0,+1,0): positive X pitches FORWARD (+Z), negative X arches BACKWARD (-Z)
 * - Left limbs (x < 0): outward = Z < 0; Right limbs (x > 0): outward = Z > 0
 * - Elbows hinge-locked: forearm.rotation.z === 0, bend forward = forearm.rotation.x <= 0
 * - Knees bend backward: knee.rotation.x >= 0
 *
 * CRITICAL NO-SLIP FIX:
 * During rolls & cartwheels, bodyPivot.rotation is driven directly (zero lag!) AND
 * bodyPivot.position.x/z automatically cancels the 0.88 m hip-to-feet orbit so the
 * gymnast rotates cleanly around their own Center of Mass without skidding!
 */
export function applySenamPose(
  rig: SenamAthleteRig,
  pose: SenamPoseType,
  phase: number,
  time: number,
  dt: number,
  extra?: { lookYaw?: number; spotterAlert?: number; judgeWrite?: number; wobbleAmt?: number },
): void {
  const isRoll = pose === 'guling_depan' || pose === 'guling_belakang' || pose === 'leher_salah';
  const isCartwheel = pose === 'meroda';
  const isDirectRot = isRoll || isCartwheel;
  const lam = isDirectRot ? 20 : 14;

  let targetRotX = 0;
  let targetRotZ = 0;
  let useFloorLock = true;
  let floorY = rig.kind === 'gymnast' ? SENAM_MAT_TOP_Y : SENAM_CARPET_TOP_Y;
  let manualBodyY = floorY;

  let torsoX = 0;
  let torsoY = 0;
  let torsoZ = 0;
  let headX = 0;
  let headY = extra?.lookYaw ? Math.max(-0.68, Math.min(0.68, extra.lookYaw)) : 0;

  let lArmX = -0.06;
  let rArmX = -0.06;
  let lArmZ = -0.08;
  let rArmZ = 0.08;
  let lForeX = -0.18;
  let rForeX = -0.18;

  let lLegX = 0;
  let rLegX = 0;
  let lLegZ = -0.04;
  let rLegZ = 0.04;
  let lKneeX = 0.04;
  let rKneeX = 0.04;

  if (pose === 'salute') {
    const breath = Math.sin(time * 2.5) * 0.025;
    torsoX = -0.05 + breath;
    headX = -0.06;
    lArmX = -2.68 + breath * 0.5;
    rArmX = -2.68 + breath * 0.5;
    lArmZ = -0.26;
    rArmZ = 0.26;
    lForeX = -0.05;
    rForeX = -0.05;
    lLegZ = -0.03;
    rLegZ = 0.03;
  } else if (pose === 'idle') {
    const breath = Math.sin(time * 2.1) * 0.02;
    const sway = Math.sin(time * 1.15) * 0.015;
    torsoX = 0.04 + breath;
    torsoZ = sway;
    lArmX = -0.08 + breath * 0.4;
    rArmX = -0.08 + breath * 0.4;
    lArmZ = -0.09;
    rArmZ = 0.09;
    lForeX = -0.24;
    rForeX = -0.24;
    lLegZ = -0.05;
    rLegZ = 0.05;
  } else if (pose === 'spotter_watch') {
    const alert = clamp01(extra?.spotterAlert ?? 0);
    const breath = Math.sin(time * 2.6) * 0.018;
    floorY = SENAM_CARPET_TOP_Y;
    torsoX = 0.14 + alert * 0.14 + breath;
    headX = -0.08 + alert * 0.08;
    lArmX = -0.58 - alert * 0.55;
    rArmX = -0.58 - alert * 0.55;
    lArmZ = -0.16 - alert * 0.1;
    rArmZ = 0.16 + alert * 0.1;
    lForeX = -0.78 + alert * 0.22;
    rForeX = -0.78 + alert * 0.22;
    lLegX = -0.16 - alert * 0.12;
    rLegX = -0.12 - alert * 0.1;
    lLegZ = -0.11;
    rLegZ = 0.11;
    lKneeX = 0.28 + alert * 0.2;
    rKneeX = 0.24 + alert * 0.18;
  } else if (pose === 'judge_sit') {
    useFloorLock = false;
    const write = extra?.judgeWrite ?? 0;
    const breath = Math.sin(time * 1.8) * 0.014;
    manualBodyY = SENAM_CARPET_TOP_Y + 0.51 - 0.78;
    torsoX = 0.05 + breath + write * 0.08;
    headX = 0.04 + write * 0.18;
    lLegX = -1.42;
    rLegX = -1.42;
    lLegZ = -0.06;
    rLegZ = 0.06;
    lKneeX = 1.48;
    rKneeX = 1.48;
    lArmX = -0.62;
    rArmX = -0.62 - write * 0.16;
    lForeX = -0.82;
    rForeX = -0.82 + Math.sin(time * 5.2) * 0.08 * write;
  } else if (pose === 'guling_depan' || pose === 'leher_salah') {
    const u = clamp01(phase);
    const spinT = getSenamRollSpin(u, false);
    const theta = spinT * Math.PI * 2;
    const crouch = smoothstep(0.0, 0.2, u) * (1 - smoothstep(0.78, 1.0, u));
    const tuck = Math.sin(smoothstep(0.12, 0.88, u) * Math.PI);
    const standReach = smoothstep(0.74, 0.96, u);
    const armHug = smoothstep(0.28, 0.48, u) * (1 - smoothstep(0.62, 0.82, u));

    targetRotX = theta;
    torsoX = lerp(0.08, 0.88, Math.max(tuck, crouch * 0.65));
    headX =
      pose === 'leher_salah'
        ? lerp(0.0, -0.58, Math.max(tuck, crouch))
        : lerp(0.0, 0.86, Math.max(tuck, crouch * 0.78));

    lArmX = lerp(-0.25, -1.56, Math.max(crouch, armHug)) - standReach * 0.35;
    rArmX = lArmX;
    lArmZ = -0.14 * (1 - armHug * 0.35);
    rArmZ = -lArmZ;
    lForeX = lerp(-0.22, -1.45, armHug) - crouch * 0.2 * (1 - armHug);
    rForeX = lForeX;

    lLegX = lerp(-0.06, -1.72, Math.max(tuck, crouch * 0.72));
    rLegX = lLegX;
    lLegZ = -0.06;
    rLegZ = 0.06;
    lKneeX = lerp(0.06, 2.18, Math.max(tuck, crouch * 0.8));
    rKneeX = lKneeX;
  } else if (pose === 'guling_belakang') {
    const u = clamp01(phase);
    const spinT = getSenamRollSpin(u, false);
    const theta = -spinT * Math.PI * 2;
    const sit = smoothstep(0.0, 0.22, u) * (1 - smoothstep(0.78, 1.0, u));
    const tuck = Math.sin(smoothstep(0.12, 0.88, u) * Math.PI);
    const pushPhase = Math.sin(smoothstep(0.52, 0.8, u) * Math.PI);

    targetRotX = theta;
    torsoX = lerp(0.08, 0.86, Math.max(tuck, sit * 0.7));
    headX = lerp(0.0, 0.8, Math.max(tuck, sit * 0.7));

    lArmX = lerp(-0.42, -2.18, Math.max(sit, tuck)) + pushPhase * 0.36;
    rArmX = lArmX;
    lArmZ = -0.22;
    rArmZ = 0.22;
    lForeX = lerp(-0.35, -1.28, Math.max(sit, tuck)) + pushPhase * 0.88;
    rForeX = lForeX;

    lLegX = lerp(-0.06, -1.7, Math.max(tuck, sit * 0.72));
    rLegX = lLegX;
    lLegZ = -0.06;
    rLegZ = 0.06;
    lKneeX = lerp(0.06, 2.14, Math.max(tuck, sit * 0.78));
    rKneeX = lKneeX;
  } else if (pose === 'sikap_lilin') {
    // TEXTBOOK BIOMECHANICAL SHOULDERSTAND (world angles verified!):
    // - Upper back & head rest FLAT along mat (head world angle = -90°!)
    // - Torso rises cleanly at -158° supported by elbows on mat & hands cradling hips!
    // - Straight legs point 100% VERTICAL skyward (world angle = -180°)!
    const u = clamp01(phase);
    const lie = easeInOutCubic(smoothstep(0.0, 0.24, u)) * (1 - easeInOutCubic(smoothstep(0.8, 1.0, u)));
    const lift = easeInOutCubic(smoothstep(0.2, 0.44, u)) * (1 - easeInOutCubic(smoothstep(0.66, 0.84, u)));
    const breath = Math.sin(time * 2.3) * 0.014 * lift;

    targetRotX = -(lie * Math.PI * 0.5 + lift * (Math.PI * 0.38)) + breath; // reaches -158°!

    const bend = lie * (1 - lift);
    torsoX = lerp(0.0, 0.08, bend);
    // Keep head flat horizontally along mat (-90° - (-158°) = +68° = +1.18 rad!)
    headX = lerp(0.0, 1.18, lift);

    // Legs stay 100% vertical straight UP (-180° - (-158°) = -22° = -0.38 rad!)
    lLegX = -bend * 0.45 - lift * 0.38;
    rLegX = lLegX;
    lLegZ = -0.03;
    rLegZ = 0.03;
    lKneeX = bend * 0.65 + 0.02;
    rKneeX = lKneeX;

    // Elbows plant back FLAT on mat (+1.18 rad -> world -90°), forearms bend UP (-1.42 rad) bracing hips!
    lArmX = lerp(-0.08, 0.15, bend) + lift * 1.18;
    rArmX = lArmX;
    lArmZ = lerp(-0.08, -0.24, Math.max(lie, lift));
    rArmZ = -lArmZ;
    lForeX = lerp(-0.18, -0.3, bend) - lift * 1.42;
    rForeX = lForeX;
  } else if (pose === 'kayang') {
    const u = clamp01(phase);
    const recline = easeInOutCubic(smoothstep(0.0, 0.22, u)) * (1 - easeInOutCubic(smoothstep(0.8, 1.0, u)));
    const arch = easeInOutCubic(smoothstep(0.18, 0.42, u)) * (1 - easeInOutCubic(smoothstep(0.68, 0.86, u)));
    const breath = Math.sin(time * 2.3) * 0.018 * arch;

    targetRotX = -recline * (Math.PI * 0.5) + breath;
    torsoX = -arch * 0.64 + (recline - arch) * 0.06;
    headX = -arch * 0.38;

    lArmX = lerp(-0.15, 2.48, recline) - arch * 0.12;
    rArmX = lArmX;
    lArmZ = -0.18;
    rArmZ = 0.18;
    lForeX = lerp(-0.2, -0.78, Math.max(recline * 0.5, arch));
    rForeX = lForeX;

    lLegX = recline * 0.28 + arch * 0.12;
    rLegX = lLegX;
    lLegZ = -0.11;
    rLegZ = 0.11;
    lKneeX = lerp(0.06, 1.28, recline) + arch * 0.08;
    rKneeX = lKneeX;
  } else if (pose === 'pesawat') {
    const u = clamp01(phase);
    const wobbleAmp = extra?.wobbleAmt ?? 0.025;
    const sway = Math.sin(time * (wobbleAmp > 0.08 ? 5.2 : 2.1)) * wobbleAmp * u;
    const sideSway = Math.cos(time * (wobbleAmp > 0.08 ? 4.4 : 1.7)) * wobbleAmp * 0.75 * u;

    torsoX = u * 1.48 + sway;
    torsoZ = sideSway;
    headX = -u * 0.92;
    lArmZ = -u * 1.48 + sideSway * 1.4;
    rArmZ = u * 1.48 + sideSway * 1.4;
    lArmX = -u * 0.12;
    rArmX = -u * 0.12;
    lForeX = -0.04;
    rForeX = -0.04;

    lLegX = -sway * 0.2;
    rLegX = u * 1.52 - sway * 0.35;
    lLegZ = -0.02;
    rLegZ = 0.02;
    lKneeX = 0.03;
    rKneeX = 0.02;
  } else if (pose === 'meroda') {
    const u = clamp01(phase);
    const prep = smoothstep(0.0, 0.14, u) * (1 - smoothstep(0.84, 1.0, u));
    const wheelT = getSenamRollSpin(u, true);
    const phi = -wheelT * Math.PI * 2;
    const split = Math.sin(wheelT * Math.PI);
    const scissor = Math.sin(wheelT * Math.PI * 2) * 0.16;

    targetRotZ = phi;
    torsoX = -0.04 * prep;
    torsoZ = scissor * 0.18;
    headX = -0.18 * split;

    lArmX = lerp(-0.12, -2.74, prep) - split * 0.08;
    rArmX = lerp(-0.12, -2.74, prep) + scissor * 0.16;
    lArmZ = lerp(-0.1, -0.44, split) + scissor * 0.1;
    rArmZ = lerp(0.1, 0.44, split) + scissor * 0.1;
    lForeX = -0.03;
    rForeX = -0.03;

    lLegX = scissor * 0.3;
    rLegX = -scissor * 0.3;
    lLegZ = -split * 0.72 - 0.05 * prep;
    rLegZ = split * 0.72 + 0.05 * prep;
    lKneeX = 0.02;
    rKneeX = 0.02;
  }

  // Rotation: DIRECT during rolls/cartwheels (ZERO lag behind horizontal travel!), damped elsewhere!
  if (isDirectRot) {
    rig.bodyPivot.rotation.x = targetRotX;
    rig.bodyPivot.rotation.z = targetRotZ;
  } else {
    rig.bodyPivot.rotation.x = damp(normAngle(rig.bodyPivot.rotation.x), targetRotX, lam, dt);
    rig.bodyPivot.rotation.z = damp(normAngle(rig.bodyPivot.rotation.z), targetRotZ, lam, dt);
  }

  // Cancel the 0.88 m hip-to-feet pivot orbit so gymnast spins PURELY around their own Center of Mass!
  const curRx = rig.bodyPivot.rotation.x;
  const curRz = rig.bodyPivot.rotation.z;
  rig.bodyPivot.position.x = HIP_LOCAL_Y * Math.sin(curRz);
  rig.bodyPivot.position.z = -HIP_LOCAL_Y * Math.sin(curRx);

  // Smooth limb joints (elbows strictly hinge-locked at Z = 0!)
  const jLam = isDirectRot ? 28 : lam;
  rig.torsoPivot.rotation.x = damp(rig.torsoPivot.rotation.x, torsoX, jLam, dt);
  rig.torsoPivot.rotation.y = damp(rig.torsoPivot.rotation.y, torsoY, jLam, dt);
  rig.torsoPivot.rotation.z = damp(rig.torsoPivot.rotation.z, torsoZ, jLam, dt);
  rig.headPivot.rotation.x = damp(rig.headPivot.rotation.x, headX, jLam, dt);
  rig.headPivot.rotation.y = damp(rig.headPivot.rotation.y, headY, lam * 0.85, dt);

  rig.leftArmPivot.rotation.x = damp(rig.leftArmPivot.rotation.x, lArmX, jLam, dt);
  rig.rightArmPivot.rotation.x = damp(rig.rightArmPivot.rotation.x, rArmX, jLam, dt);
  rig.leftArmPivot.rotation.z = damp(rig.leftArmPivot.rotation.z, lArmZ, jLam, dt);
  rig.rightArmPivot.rotation.z = damp(rig.rightArmPivot.rotation.z, rArmZ, jLam, dt);
  rig.leftForearmPivot.rotation.x = damp(rig.leftForearmPivot.rotation.x, lForeX, jLam, dt);
  rig.rightForearmPivot.rotation.x = damp(rig.rightForearmPivot.rotation.x, rForeX, jLam, dt);
  rig.leftForearmPivot.rotation.z = damp(rig.leftForearmPivot.rotation.z, 0, jLam, dt);
  rig.rightForearmPivot.rotation.z = damp(rig.rightForearmPivot.rotation.z, 0, jLam, dt);

  rig.leftLegPivot.rotation.x = damp(rig.leftLegPivot.rotation.x, lLegX, jLam, dt);
  rig.rightLegPivot.rotation.x = damp(rig.rightLegPivot.rotation.x, rLegX, jLam, dt);
  rig.leftLegPivot.rotation.z = damp(rig.leftLegPivot.rotation.z, lLegZ, jLam, dt);
  rig.rightLegPivot.rotation.z = damp(rig.rightLegPivot.rotation.z, rLegZ, jLam, dt);
  rig.leftKneePivot.rotation.x = damp(rig.leftKneePivot.rotation.x, lKneeX, jLam, dt);
  rig.rightKneePivot.rotation.x = damp(rig.rightKneePivot.rotation.x, rKneeX, jLam, dt);

  if (useFloorLock) {
    alignLowestAnchorToFloor(rig, floorY);
  } else {
    rig.bodyPivot.position.y = damp(rig.bodyPivot.position.y, manualBodyY, lam, dt);
  }
}
