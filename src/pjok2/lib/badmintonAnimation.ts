import type { BadmintonPlayerRig } from './badminton3dBuilder';

export type BadmintonPoseType =
  | 'idle_ready'
  | 'split_step'
  | 'serve_backhand'
  | 'serve_forehand'
  | 'lob_swing'
  | 'drive_swing'
  | 'jump_smash'
  | 'dropshot_touch'
  | 'lunge_net'
  | 'footwork_shuffle'
  | 'umpire_sit'
  | 'celebrate';

export function dampAngleY(current: number, target: number, lambda: number, dt: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function easeInOutCubic(t: number): number {
  const u = clamp01(t);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

const THIGH_LEN = 0.38;
const CALF_SHOE_LEN = 0.50;
const HIP_BASE_Y = 0.88;

/** Computes vertical hip drop so the lowest shoe stays flush on y = 0.00 */
function autoGroundOffset(
  lLegX: number,
  lKneeX: number,
  lLegZ: number,
  rLegX: number,
  rKneeX: number,
  rLegZ: number,
): number {
  const lSpan = (THIGH_LEN * Math.cos(lLegX) + CALF_SHOE_LEN * Math.cos(lLegX + lKneeX)) * Math.cos(lLegZ);
  const rSpan = (THIGH_LEN * Math.cos(rLegX) + CALF_SHOE_LEN * Math.cos(rLegX + rKneeX)) * Math.cos(rLegZ);
  const lowestFoot = Math.max(lSpan, rSpan);
  return Math.max(-0.34, Math.min(0, HIP_BASE_Y - lowestFoot));
}

/**
 * Verified Three.js right-hand rule signs (default Euler 'XYZ'):
 *   R_x(α) * R_z(θ) * (0, -1, 0) = ( sin(θ), -cos(α)cos(θ), -sin(α)cos(θ) )
 *
 * Therefore (ALWAYS, regardless of pitch α!):
 *   - LEFT side (x < 0):  outward = rotation.z < 0 (NEGATIVE!)
 *   - RIGHT side (x > 0): outward = rotation.z > 0 (POSITIVE!)
 *   - Forward pitch (arm/thigh swings toward +Z): rotation.x < 0 (NEGATIVE!)
 *   - Human knee bend (shin folds backward -Z):   knee.rotation.x >= 0 (POSITIVE!)
 *   - Human elbow bend (forearm folds forward +Z): forearm.rotation.x <= 0 (NEGATIVE!), forearm.rotation.z === 0!
 */
export function applyBadmintonPose(
  rig: BadmintonPlayerRig,
  pose: BadmintonPoseType,
  time: number,
  dt: number,
  phase = 0,
  lookYaw = 0,
  lookPitch = 0,
): void {
  const fast =
    pose === 'lob_swing' ||
    pose === 'drive_swing' ||
    pose === 'jump_smash' ||
    pose === 'dropshot_touch' ||
    pose === 'lunge_net' ||
    pose === 'footwork_shuffle';
  const lam = fast ? 18 : 11;
  const racketLam = fast ? 24 : 14;

  let manualBodyY: number | null = null;
  let torsoX = 0.14;
  let torsoY = 0;
  let torsoZ = 0;
  let headX = Math.max(-0.45, Math.min(0.3, lookPitch));
  let headY = Math.max(-0.55, Math.min(0.55, lookYaw));

  // Neutral athletic guard defaults (left Z < 0 outward, right Z > 0 outward!)
  let lArmX = -0.5;
  let lArmZ = -0.22;
  let rArmX = -0.62;
  let rArmZ = 0.22;
  let lForeX = -0.82;
  let rForeX = -0.92;

  let lLegX = -0.2;
  let rLegX = -0.18;
  let lLegZ = -0.12;
  let rLegZ = 0.12;
  let lKneeX = 0.38;
  let rKneeX = 0.36;

  // Racket shaft local +Y rotated in forearm frame:
  //   PI = straight extension along forearm, 2.25 = angled up/forward ready guard
  let racketX = 2.2;
  let racketY = 0;
  let racketZ = 0;

  if (pose === 'idle_ready') {
    const breath = Math.sin(time * 3.4 + phase);
    const bounce = Math.abs(Math.sin(time * 3.8 + phase * 1.1));
    const sway = Math.sin(time * 1.8 + phase) * 0.03;

    torsoX = 0.2 + breath * 0.02;
    torsoY = sway * 1.2;
    torsoZ = sway * 0.5;
    headX += -0.12;

    // Classic badminton ready stance: racket angled UP & FORWARD at chest height
    lArmX = -0.52 + bounce * 0.04;
    lArmZ = -0.26;
    lForeX = -0.84;

    rArmX = -0.64 + bounce * 0.04;
    rArmZ = 0.24;
    rForeX = -0.94;
    racketX = 2.18 + breath * 0.04;
    racketY = 0.1;
    racketZ = 0.08;

    // Shoulder-width athletic stance (knees slightly bent, feet solidly apart!)
    lLegX = -0.26;
    rLegX = -0.22;
    lLegZ = -0.14;
    rLegZ = 0.14;
    lKneeX = 0.48 - bounce * 0.04;
    rKneeX = 0.44 - bounce * 0.04;
  } else if (pose === 'split_step') {
    const pulse = Math.sin(time * 5.8 + phase) * 0.02;
    torsoX = 0.26;
    headX += -0.18;

    // Wide low defensive split-step (feet wide outward, NEVER crossing!)
    lLegX = -0.44;
    rLegX = -0.42;
    lLegZ = -0.24;
    rLegZ = 0.24;
    lKneeX = 0.8 + pulse;
    rKneeX = 0.78 + pulse;

    lArmX = -0.64;
    lArmZ = -0.34;
    lForeX = -0.86;
    rArmX = -0.74;
    rArmZ = 0.34;
    rForeX = -0.88;
    racketX = 2.15;
    racketZ = 0.08;
  } else if (pose === 'serve_backhand') {
    const s = clamp01(phase);
    const draw = smoothstep(0.0, 0.5, s);
    const tap = smoothstep(0.54, 0.84, s);
    const flick = tap * (1 - smoothstep(0.84, 1.0, s) * 0.25);

    torsoX = 0.24 + draw * 0.03 - tap * 0.04;
    torsoY = lerp(-0.08, -0.18, draw) + tap * 0.12;
    headX += -0.12;

    // Left hand holds shuttle calmly in front of abdomen
    lArmX = lerp(-0.82, -0.9, draw) + tap * 0.2;
    lArmZ = -0.12;
    lForeX = lerp(-0.62, -0.5, draw) + tap * 0.18;

    // Right hand gently swings forward/up under the shuttle (classic short serve)
    rArmX = lerp(-0.74, -0.62, draw) - flick * 0.38;
    rArmZ = 0.08;
    rForeX = lerp(-0.85, -0.98, draw) + flick * 0.42;
    racketX = 2.05 - flick * 0.18;
    racketY = 0.18;
    racketZ = -0.14;

    // Staggered feet: right foot slightly forward, left foot back
    rLegX = -0.3;
    lLegX = 0.12;
    lLegZ = -0.12;
    rLegZ = 0.12;
    rKneeX = 0.48;
    lKneeX = 0.22;
  } else if (pose === 'serve_forehand') {
    const s = clamp01(phase);
    const wind = smoothstep(0.0, 0.42, s);
    const whip = easeInOutCubic(smoothstep(0.4, 0.84, s));

    torsoX = lerp(0.2, 0.1, whip);
    torsoY = lerp(-0.05, -0.42, wind) + whip * 0.88;
    headX += -0.14;

    lArmX = lerp(-0.82, -0.92, wind) + whip * 0.42;
    lArmZ = -0.16;
    lForeX = -0.42;

    // Smooth pendulum forehand high-serve sweep
    rArmX = lerp(0.12, 0.72, wind) - whip * 2.05;
    rArmZ = 0.22 - whip * 0.08;
    rForeX = lerp(-0.38, -0.22, wind) - whip * 0.48;
    racketX = 2.85 - whip * 0.32;
    racketZ = 0.06;

    lLegX = -0.28;
    rLegX = 0.16;
    lLegZ = -0.12;
    rLegZ = 0.12;
    lKneeX = 0.42 - whip * 0.12;
    rKneeX = 0.26;
  } else if (pose === 'lob_swing') {
    // Clean overhead clear: raise both arms -> reach high right overhead -> crisp whip follow-through!
    const s = clamp01(phase);
    const coil = smoothstep(0.0, 0.34, s);
    const swing = easeInOutCubic(smoothstep(0.32, 0.72, s));
    const relax = smoothstep(0.7, 1.0, s);

    manualBodyY = Math.sin(s * Math.PI) * 0.12;
    torsoX = lerp(0.08, -0.2, coil) + swing * 0.44 - relax * 0.08;
    torsoY = lerp(0, -0.48, coil) + swing * 0.96 - relax * 0.16;
    torsoZ = lerp(0, 0.08, coil) - swing * 0.14;
    headX += lerp(-0.18, -0.32, coil) + swing * 0.24;

    // Left arm points skyward toward shuttle during prep, pulls down cleanly during swing
    lArmX = lerp(-0.5, -1.9, coil) + swing * 1.55;
    lArmZ = lerp(-0.22, -0.34, coil) + swing * 0.12;
    lForeX = lerp(-0.7, -0.24, coil) - swing * 0.48;

    // Right arm reaches straight UP overhead (rArmX = -2.72), slight elbow bend, racket points STRAIGHT UP!
    rArmX = lerp(-0.68, -2.72, coil) + swing * 1.85 - relax * 0.18;
    rArmZ = lerp(0.22, 0.28, coil) - swing * 0.1;
    const elbowLag = Math.sin(smoothstep(0.28, 0.62, s) * Math.PI);
    rForeX = lerp(-0.82, -1.05, coil) + swing * 0.85 - elbowLag * 0.2 - relax * 0.28;
    racketX = lerp(2.25, 3.25, coil) - swing * 0.72 + relax * 0.12;
    racketY = 0;
    racketZ = 0.06;

    // Smooth scissor-step legs staying shoulder-width apart
    lLegX = lerp(-0.18, 0.18, coil) - swing * 0.52;
    rLegX = lerp(-0.18, -0.3, coil) + swing * 0.46;
    lLegZ = -0.14;
    rLegZ = 0.14;
    lKneeX = lerp(0.32, 0.36, coil) + relax * 0.12;
    rKneeX = lerp(0.32, 0.42, coil) - swing * 0.16;
  } else if (pose === 'drive_swing') {
    // Crisp flat chest-height drive whip: quick short backswing -> snappy forward punch!
    const s = clamp01(phase);
    const coil = smoothstep(0.0, 0.34, s);
    const snap = easeInOutCubic(smoothstep(0.32, 0.72, s));
    const relax = smoothstep(0.72, 1.0, s);

    torsoX = 0.22 + snap * 0.06;
    torsoY = lerp(0.05, -0.44, coil) + snap * 0.88 - relax * 0.16;
    headX += -0.14;

    // Right arm out at shoulder/chest height, swinging briskly horizontally forward
    rArmX = lerp(-0.85, -1.05, coil) - snap * 0.42 + relax * 0.22;
    rArmZ = lerp(0.34, 0.56, coil) - snap * 0.38;
    rForeX = lerp(-0.78, -0.88, coil) + snap * 0.56 - relax * 0.2;
    racketX = lerp(2.25, 2.75, coil) - snap * 0.28;
    racketY = 0.18;
    racketZ = lerp(0.24, -0.12, snap);

    // Left arm stays compact for balance
    lArmX = lerp(-0.56, -0.68, coil) + snap * 0.22;
    lArmZ = -0.3;
    lForeX = -0.85;

    // Low athletic stance for fast flat exchanges
    lLegX = -0.34;
    rLegX = -0.32;
    lLegZ = -0.2;
    rLegZ = 0.2;
    lKneeX = 0.64;
    rKneeX = 0.62;
  } else if (pose === 'jump_smash') {
    // Athletic jump smash matching Bola Voli smash proportions!
    const s = clamp01(phase);
    const bow = smoothstep(0.0, 0.36, s);
    const whip = easeInOutCubic(smoothstep(0.34, 0.68, s));
    const finish = smoothstep(0.66, 1.0, s);

    manualBodyY = 0; // vertical flight handled by rig.group.position.y
    torsoX = lerp(0.08, -0.28, bow) + whip * 0.76 - finish * 0.14;
    torsoY = lerp(0, -0.52, bow) + whip * 1.04 - finish * 0.16;
    torsoZ = lerp(0, 0.1, bow) - whip * 0.16;
    headX += lerp(-0.22, -0.32, bow) + whip * 0.34;

    lArmX = lerp(-0.5, -2.1, bow) + whip * 1.72;
    lArmZ = lerp(-0.24, -0.36, bow) + swingOffset(whip);
    lForeX = lerp(-0.6, -0.2, bow) - whip * 0.62;

    // High overhead vertical smash reach
    rArmX = lerp(-0.8, -2.92, bow) + whip * 2.15 - finish * 0.2;
    rArmZ = lerp(0.22, 0.26, bow) - whip * 0.08;
    const snapArc = smoothstep(0.34, 0.58, s);
    rForeX = lerp(-0.85, -1.08, bow) + snapArc * 0.96 - finish * 0.42;
    racketX = lerp(2.25, 3.35, bow) - snapArc * 0.85 + finish * 0.14;
    racketY = 0;
    racketZ = 0.06;

    // Clean tucked jump knees (identical athletic silhouette to Bola Voli!)
    lLegX = lerp(-0.12, 0.32, bow) - whip * 0.62;
    rLegX = lerp(-0.1, 0.22, bow) - whip * 0.5;
    lLegZ = -0.14;
    rLegZ = 0.14;
    lKneeX = lerp(0.36, 0.96, bow) - whip * 0.5 + finish * 0.14;
    rKneeX = lerp(0.36, 1.04, bow) - whip * 0.54 + finish * 0.14;
  } else if (pose === 'dropshot_touch') {
    const s = clamp01(phase);
    const coil = smoothstep(0.0, 0.38, s);
    const touch = easeInOutCubic(smoothstep(0.36, 0.78, s));

    torsoX = lerp(0.08, -0.16, coil) + touch * 0.34;
    torsoY = lerp(0, -0.36, coil) + touch * 0.7;
    headX += -0.16 + touch * 0.16;

    rArmX = lerp(-0.72, -2.5, coil) + touch * 1.15;
    rArmZ = 0.24;
    rForeX = lerp(-0.76, -0.9, coil) + touch * 0.46;
    racketX = lerp(2.25, 3.05, coil) - touch * 0.5;
    racketY = touch * 0.22;
    racketZ = 0.08;

    lArmX = lerp(-0.55, -1.45, coil) + touch * 0.9;
    lArmZ = -0.26;
    lForeX = -0.45;

    lLegX = lerp(-0.18, 0.1, coil) - touch * 0.36;
    rLegX = lerp(-0.18, -0.24, coil) + touch * 0.32;
    lLegZ = -0.14;
    rLegZ = 0.14;
    lKneeX = 0.36;
    rKneeX = 0.34;
  } else if (pose === 'lunge_net') {
    const s = clamp01(phase || 0.5);
    const dip = smoothstep(0, 0.4, s);

    torsoX = 0.34 + dip * 0.06;
    torsoY = 0.18;
    headX += -0.26;

    // Proper deep front lunge: right knee above right ankle, rear leg extended straight back!
    rLegX = -0.84;
    rLegZ = 0.12;
    rKneeX = 0.94;
    lLegX = 0.5;
    lLegZ = -0.14;
    lKneeX = 0.24;

    // Extended right racket arm reaching smoothly to shuttle
    rArmX = -1.42;
    rArmZ = 0.1;
    rForeX = -0.26;
    racketX = 2.68;
    racketY = 0.15;
    racketZ = 0.06;

    // Left arm sweeps behind/outward for natural counterbalance
    lArmX = 0.45;
    lArmZ = -0.42;
    lForeX = -0.28;
  } else if (pose === 'footwork_shuffle') {
    const w = time * 9.8 + phase;
    const stride = Math.sin(w);
    const hop = Math.abs(Math.cos(w));

    torsoX = 0.22 + hop * 0.03;
    torsoY = stride * 0.12;
    torsoZ = stride * 0.05;
    headX += -0.14;

    // Quick shoulder-width shuffle steps (legs stay comfortably apart!)
    lLegX = -0.26 + stride * 0.28;
    rLegX = -0.26 - stride * 0.28;
    lLegZ = -0.16;
    rLegZ = 0.16;
    lKneeX = 0.5 + (stride < 0 ? 0.14 : -0.06);
    rKneeX = 0.5 + (stride > 0 ? 0.14 : -0.06);

    rArmX = -0.68 + stride * 0.07;
    rArmZ = 0.26;
    rForeX = -0.86;
    lArmX = -0.56 - stride * 0.07;
    lArmZ = -0.26;
    lForeX = -0.78;
    racketX = 2.18;
    racketZ = 0.06;
  } else if (pose === 'umpire_sit') {
    const scan = Math.sin(time * 0.9) * 0.26;
    const breath = Math.sin(time * 2.0) * 0.01;
    manualBodyY = -0.8;
    torsoX = 0.04 + breath;
    headX = 0.1;
    headY = scan;

    lLegX = -1.42;
    rLegX = -1.42;
    lLegZ = -0.06;
    rLegZ = 0.06;
    lKneeX = 1.5;
    rKneeX = 1.5;

    lArmX = -0.6;
    rArmX = -0.6;
    lArmZ = -0.1;
    rArmZ = 0.1;
    lForeX = -0.88;
    rForeX = -0.88;
  } else if (pose === 'celebrate') {
    const wave = Math.sin(time * 5.8 + phase);
    const hop = Math.abs(Math.sin(time * 4.8 + phase)) * 0.14;
    manualBodyY = hop;
    torsoX = -0.06;
    torsoY = Math.sin(time * 2.6 + phase) * 0.14;
    headX = -0.12;

    lArmX = -2.55 + wave * 0.12;
    rArmX = -2.55 - wave * 0.12;
    lArmZ = -0.32;
    rArmZ = 0.32;
    lForeX = -0.22 + wave * 0.14;
    rForeX = -0.22 - wave * 0.14;

    lLegZ = -0.14;
    rLegZ = 0.14;
    lKneeX = 0.18 + (hop > 0.05 ? 0.16 : 0);
    rKneeX = 0.18 + (hop > 0.05 ? 0.16 : 0);
    racketX = 2.85;
    racketZ = wave * 0.14;
  }

  const targetBodyY = manualBodyY !== null ? manualBodyY : autoGroundOffset(lLegX, lKneeX, lLegZ, rLegX, rKneeX, rLegZ);

  rig.bodyPivot.position.y = damp(rig.bodyPivot.position.y, targetBodyY, lam, dt);
  rig.torsoPivot.rotation.x = damp(rig.torsoPivot.rotation.x, torsoX, lam, dt);
  rig.torsoPivot.rotation.y = damp(rig.torsoPivot.rotation.y, torsoY, lam, dt);
  rig.torsoPivot.rotation.z = damp(rig.torsoPivot.rotation.z, torsoZ, lam, dt);
  rig.headPivot.rotation.x = damp(rig.headPivot.rotation.x, headX, lam * 0.85, dt);
  rig.headPivot.rotation.y = damp(rig.headPivot.rotation.y, headY, lam * 0.85, dt);

  rig.leftArmPivot.rotation.x = damp(rig.leftArmPivot.rotation.x, lArmX, lam, dt);
  rig.leftArmPivot.rotation.z = damp(rig.leftArmPivot.rotation.z, lArmZ, lam, dt);
  rig.rightArmPivot.rotation.x = damp(rig.rightArmPivot.rotation.x, rArmX, lam, dt);
  rig.rightArmPivot.rotation.z = damp(rig.rightArmPivot.rotation.z, rArmZ, lam, dt);

  // Elbows are hinge joints: lock Z strictly at 0 so arms never bend sideways!
  rig.leftForearmPivot.rotation.x = damp(rig.leftForearmPivot.rotation.x, lForeX, lam, dt);
  rig.leftForearmPivot.rotation.z = damp(rig.leftForearmPivot.rotation.z, 0, lam, dt);
  rig.rightForearmPivot.rotation.x = damp(rig.rightForearmPivot.rotation.x, rForeX, lam, dt);
  rig.rightForearmPivot.rotation.z = damp(rig.rightForearmPivot.rotation.z, 0, lam, dt);

  rig.racketGroup.rotation.x = damp(rig.racketGroup.rotation.x, racketX, racketLam, dt);
  rig.racketGroup.rotation.y = damp(rig.racketGroup.rotation.y, racketY, racketLam, dt);
  rig.racketGroup.rotation.z = damp(rig.racketGroup.rotation.z, racketZ, racketLam, dt);

  rig.leftLegPivot.rotation.x = damp(rig.leftLegPivot.rotation.x, lLegX, lam, dt);
  rig.rightLegPivot.rotation.x = damp(rig.rightLegPivot.rotation.x, rLegX, lam, dt);
  rig.leftLegPivot.rotation.z = damp(rig.leftLegPivot.rotation.z, lLegZ, lam, dt);
  rig.rightLegPivot.rotation.z = damp(rig.rightLegPivot.rotation.z, rLegZ, lam, dt);
  rig.leftKneePivot.rotation.x = damp(rig.leftKneePivot.rotation.x, lKneeX, lam, dt);
  rig.rightKneePivot.rotation.x = damp(rig.rightKneePivot.rotation.x, rKneeX, lam, dt);
}

function swingOffset(whip: number): number {
  return whip * 0.14;
}
