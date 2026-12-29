import * as THREE from 'three';
import type { PeragaCoachRig } from './peragaCoachBuilder';
import type {
  PeragaCameraAngle,
  PeragaHighlightZone,
  PeragaPoseKey,
  PeragaPropKind,
} from './peragaData';

export type Vec3 = [number, number, number];

export interface CoachPose {
  hipPos: Vec3;
  hipRot: Vec3;
  torsoRot: Vec3;
  headRot: Vec3;
  lShoulder: Vec3;
  lElbow: Vec3;
  lWrist: Vec3;
  rShoulder: Vec3;
  rElbow: Vec3;
  rWrist: Vec3;
  /** Finger curl 0 = flat open, 1 = closed fist */
  fingerCurl: number;
  /** Spread fingers wide (true for passing atas / catching) */
  fingerSpread: number;
  lHip: Vec3;
  lKnee: number;
  lAnkle: Vec3;
  rHip: Vec3;
  rKnee: number;
  rAnkle: Vec3;
  /** Optional relative ball contact offset in coach root space */
  ballOffset?: Vec3;
}

const STAND_BASE: CoachPose = {
  hipPos: [0, 0.86, 0],
  hipRot: [0, 0, 0],
  torsoRot: [0.02, 0, 0],
  headRot: [0, 0, 0],
  lShoulder: [0.08, 0, -0.14],
  lElbow: [-0.22, 0, 0],
  lWrist: [0, 0, 0],
  rShoulder: [0.08, 0, 0.14],
  rElbow: [-0.22, 0, 0],
  rWrist: [0, 0, 0],
  fingerCurl: 0.25,
  fingerSpread: 0.25,
  lHip: [-0.04, 0, -0.05],
  lKnee: 0.08,
  lAnkle: [-0.04, 0, 0],
  rHip: [-0.04, 0, 0.05],
  rKnee: 0.08,
  rAnkle: [-0.04, 0, 0],
  ballOffset: [0, 1.35, 0.42],
};

function pose(overrides: Partial<CoachPose>): CoachPose {
  return {
    ...STAND_BASE,
    ...overrides,
    hipPos: overrides.hipPos ?? [...STAND_BASE.hipPos],
    hipRot: overrides.hipRot ?? [...STAND_BASE.hipRot],
    torsoRot: overrides.torsoRot ?? [...STAND_BASE.torsoRot],
    headRot: overrides.headRot ?? [...STAND_BASE.headRot],
    lShoulder: overrides.lShoulder ?? [...STAND_BASE.lShoulder],
    lElbow: overrides.lElbow ?? [...STAND_BASE.lElbow],
    lWrist: overrides.lWrist ?? [...STAND_BASE.lWrist],
    rShoulder: overrides.rShoulder ?? [...STAND_BASE.rShoulder],
    rElbow: overrides.rElbow ?? [...STAND_BASE.rElbow],
    rWrist: overrides.rWrist ?? [...STAND_BASE.rWrist],
    lHip: overrides.lHip ?? [...STAND_BASE.lHip],
    lAnkle: overrides.lAnkle ?? [...STAND_BASE.lAnkle],
    rHip: overrides.rHip ?? [...STAND_BASE.rHip],
    rAnkle: overrides.rAnkle ?? [...STAND_BASE.rAnkle],
    ballOffset: overrides.ballOffset ?? [...(STAND_BASE.ballOffset as Vec3)],
  };
}

// Reusable pose archetypes for clean anatomical clarity
const ATHLETIC_READY = (hipY = 0.78): CoachPose =>
  pose({
    hipPos: [0, hipY, 0],
    torsoRot: [0.22, 0, 0],
    headRot: [-0.14, 0, 0],
    lShoulder: [-0.55, 0.15, -0.22],
    lElbow: [-0.65, 0, 0],
    rShoulder: [-0.55, -0.15, 0.22],
    rElbow: [-0.65, 0, 0],
    lHip: [-0.46, 0, -0.14],
    lKnee: 0.72,
    lAnkle: [-0.28, 0, 0],
    rHip: [-0.34, 0, 0.14],
    rKnee: 0.62,
    rAnkle: [-0.26, 0, 0],
  });

// Passing Atas: elbows flared outward slightly (lShoulder.z < 0, rShoulder.z > 0),
// forearms bent sharply INWARD toward midline (lElbow.z > 0, rElbow.z < 0)
// so both 5-finger hands form a cozy triangle cup RIGHT above the forehead cradling the volleyball!
const VOLI_PASSING_ATAS_AWAL = pose({
  hipPos: [0, 0.77, 0],
  torsoRot: [0.16, 0, 0],
  headRot: [-0.36, 0, 0],
  lShoulder: [-2.22, 0, -0.26],
  lElbow: [-0.88, 0, 0.62],
  lWrist: [-0.42, 0, -0.25],
  rShoulder: [-2.22, 0, 0.26],
  rElbow: [-0.88, 0, -0.62],
  rWrist: [-0.42, 0, 0.25],
  fingerCurl: 0.26,
  fingerSpread: 0.88,
  lHip: [-0.48, 0, -0.14],
  lKnee: 0.82,
  lAnkle: [-0.32, 0, 0],
  rHip: [-0.26, 0, 0.14],
  rKnee: 0.60,
  rAnkle: [-0.30, 0, 0],
  ballOffset: [0, 1.82, 0.28],
});

const VOLI_PASSING_ATAS_KONTAK = pose({
  ...VOLI_PASSING_ATAS_AWAL,
  hipPos: [0, 0.82, 0],
  torsoRot: [0.10, 0, 0],
  lShoulder: [-2.36, 0, -0.22],
  lElbow: [-0.66, 0, 0.56],
  lWrist: [-0.36, 0, -0.22],
  rShoulder: [-2.36, 0, 0.22],
  rElbow: [-0.66, 0, -0.56],
  rWrist: [-0.36, 0, 0.22],
  fingerCurl: 0.34,
  fingerSpread: 0.92,
  lHip: [-0.32, 0, -0.14],
  lKnee: 0.52,
  rHip: [-0.16, 0, 0.14],
  rKnee: 0.38,
  ballOffset: [0, 1.92, 0.31],
});

const VOLI_PASSING_ATAS_AKHIR = pose({
  hipPos: [0, 0.91, 0],
  torsoRot: [-0.04, 0, 0],
  headRot: [-0.42, 0, 0],
  lShoulder: [-2.68, 0, -0.10],
  lElbow: [-0.10, 0, 0.16],
  lWrist: [-0.22, 0, 0],
  rShoulder: [-2.68, 0, 0.10],
  rElbow: [-0.10, 0, -0.16],
  rWrist: [-0.22, 0, 0],
  fingerCurl: 0.10,
  fingerSpread: 0.65,
  lHip: [-0.06, 0, -0.12],
  lKnee: 0.08,
  lAnkle: [0.30, 0, 0],
  rHip: [0.10, 0, 0.12],
  rKnee: 0.08,
  rAnkle: [0.42, 0, 0],
  ballOffset: [0, 2.38, 0.65],
});

// Passing Bawah: INWARD shoulder Z (lShoulder.z = +0.375, rShoulder.z = -0.375!)
// brings BOTH wrists & forearms tightly clasped together at x = 0!
// Arms fully straight (elbow x = -0.02), flat platform plank, thumbs aligned forward.
const VOLI_PB_AWAL = pose({
  hipPos: [0, 0.72, 0],
  torsoRot: [0.34, 0, 0],
  headRot: [-0.24, 0, 0],
  lShoulder: [-1.10, 0, 0.375],
  lElbow: [-0.02, 0, 0.02],
  lWrist: [0.18, 0.25, 0],
  rShoulder: [-1.10, 0, -0.375],
  rElbow: [-0.02, 0, -0.02],
  rWrist: [0.18, -0.25, 0],
  fingerCurl: 0.92,
  fingerSpread: 0.0,
  lHip: [-0.62, 0, -0.16],
  lKnee: 0.96,
  lAnkle: [-0.34, 0, 0],
  rHip: [-0.52, 0, 0.16],
  rKnee: 0.86,
  rAnkle: [-0.32, 0, 0],
  ballOffset: [0, 1.02, 0.56],
});

const VOLI_PB_KONTAK = pose({
  ...VOLI_PB_AWAL,
  hipPos: [0, 0.79, 0],
  torsoRot: [0.26, 0, 0],
  lShoulder: [-1.28, 0, 0.375],
  rShoulder: [-1.28, 0, -0.375],
  lKnee: 0.62,
  rKnee: 0.54,
  ballOffset: [0, 1.08, 0.54],
});

const VOLI_PB_AKHIR = pose({
  hipPos: [0, 0.87, 0],
  torsoRot: [0.10, 0, 0],
  headRot: [-0.26, 0, 0],
  lShoulder: [-1.54, 0, 0.37],
  lElbow: [-0.02, 0, 0.02],
  lWrist: [0.16, 0.25, 0],
  rShoulder: [-1.54, 0, -0.37],
  rElbow: [-0.02, 0, -0.02],
  rWrist: [0.16, -0.25, 0],
  fingerCurl: 0.90,
  fingerSpread: 0,
  lHip: [-0.14, 0, -0.14],
  lKnee: 0.18,
  rHip: [-0.08, 0, 0.14],
  rKnee: 0.14,
  ballOffset: [0, 1.72, 0.85],
});

const VOLI_SB_AWAL = pose({
  hipPos: [0, 0.78, 0],
  torsoRot: [0.22, -0.24, 0],
  headRot: [0.06, 0.22, 0],
  lShoulder: [-1.18, 0.08, 0.12],
  lElbow: [-0.32, 0, 0],
  lWrist: [-0.10, 0, 0],
  rShoulder: [0.88, 0, 0.16],
  rElbow: [-0.16, 0, 0],
  rWrist: [0.10, 0, 0],
  fingerCurl: 0.90,
  fingerSpread: 0.0,
  lHip: [-0.46, 0, -0.10],
  lKnee: 0.66,
  lAnkle: [-0.22, 0, 0],
  rHip: [0.22, 0, 0.10],
  rKnee: 0.42,
  rAnkle: [-0.14, 0, 0],
  ballOffset: [-0.14, 1.06, 0.46],
});

const VOLI_SB_KONTAK = pose({
  hipPos: [0, 0.83, 0],
  torsoRot: [0.14, 0.08, 0],
  headRot: [-0.10, -0.06, 0],
  lShoulder: [-1.32, 0, -0.14],
  lElbow: [-0.28, 0, 0],
  lWrist: [-0.18, 0, 0],
  rShoulder: [-0.96, 0, 0.05],
  rElbow: [-0.06, 0, 0],
  rWrist: [0.22, 0, 0],
  fingerCurl: 0.92,
  fingerSpread: 0,
  lHip: [-0.26, 0, -0.10],
  lKnee: 0.36,
  rHip: [0.10, 0, 0.10],
  rKnee: 0.22,
  ballOffset: [0.06, 1.02, 0.56],
});

const VOLI_SB_AKHIR = pose({
  hipPos: [0, 0.88, 0.04],
  torsoRot: [0.04, 0.20, 0],
  headRot: [-0.28, -0.12, 0],
  lShoulder: [-0.52, 0, -0.26],
  lElbow: [-0.36, 0, 0],
  rShoulder: [-1.88, 0, 0.08],
  rElbow: [-0.14, 0, 0],
  rWrist: [0.16, 0, 0],
  fingerCurl: 0.45,
  fingerSpread: 0.12,
  lHip: [-0.12, 0, -0.10],
  lKnee: 0.14,
  rHip: [0.20, 0, 0.10],
  rKnee: 0.14,
  rAnkle: [0.26, 0, 0],
  ballOffset: [0.12, 1.92, 0.98],
});

// Servis Atas awal: left hand holds ball cleanly at chest/front-shoulder height (palm UP!),
// right elbow cocked high behind ear with open palm facing FORWARD (rWrist.y = Math.PI)!
const VOLI_SA_AWAL = pose({
  hipPos: [0, 0.83, 0],
  torsoRot: [-0.08, -0.24, 0],
  headRot: [-0.16, 0.20, 0],
  lShoulder: [-1.22, 0.06, 0.10],
  lElbow: [-0.42, 0, 0],
  lWrist: [-0.12, 0, 0],
  rShoulder: [-2.02, -0.26, 0.68],
  rElbow: [-1.24, 0, 0],
  rWrist: [-0.12, Math.PI, 0],
  fingerCurl: 0.12,
  fingerSpread: 0.58,
  lHip: [-0.28, 0, -0.10],
  lKnee: 0.40,
  lAnkle: [-0.14, 0, 0],
  rHip: [0.18, 0, 0.10],
  rKnee: 0.30,
  rAnkle: [-0.10, 0, 0],
  ballOffset: [-0.12, 1.24, 0.44],
});

// Servis Atas kontak: right arm reaches straight UP high above right shoulder,
// rWrist.y = Math.PI rotates open palm to face FORWARD (+Z) right against back-center of ball!
const VOLI_SA_KONTAK = pose({
  hipPos: [0, 0.89, 0.02],
  torsoRot: [0.04, 0.10, 0],
  headRot: [-0.38, -0.06, 0],
  lShoulder: [-0.48, 0, -0.26],
  lElbow: [-0.88, 0, 0],
  rShoulder: [-2.96, -0.02, 0.05],
  rElbow: [-0.06, 0, 0],
  rWrist: [-0.12, Math.PI, 0],
  fingerCurl: 0.06,
  fingerSpread: 0.52,
  lHip: [-0.10, 0, -0.10],
  lKnee: 0.14,
  rHip: [0.14, 0, 0.10],
  rKnee: 0.10,
  rAnkle: [0.22, 0, 0],
  ballOffset: [0.18, 1.98, 0.27],
});

const VOLI_SA_AKHIR = pose({
  hipPos: [0, 0.84, 0.06],
  torsoRot: [0.20, 0.28, 0],
  headRot: [-0.18, -0.20, 0],
  lShoulder: [0.18, 0, -0.24],
  lElbow: [-0.52, 0, 0],
  rShoulder: [-0.88, 0.28, 0.12],
  rElbow: [-0.28, 0, 0],
  rWrist: [0.55, Math.PI, 0],
  fingerCurl: 0.30,
  fingerSpread: 0.18,
  lHip: [-0.26, 0, -0.10],
  lKnee: 0.42,
  rHip: [-0.14, 0, 0.10],
  rKnee: 0.32,
  rAnkle: [0.22, 0, 0],
  ballOffset: [0.14, 2.15, 1.35],
});

const OVERHEAD_STRIKE_AWAL = pose({
  hipPos: [0, 0.85, 0],
  torsoRot: [-0.18, -0.32, 0],
  headRot: [-0.36, 0.28, 0],
  lShoulder: [-2.18, 0.08, -0.14],
  lElbow: [-0.18, 0, 0],
  rShoulder: [-2.05, -0.35, 0.95],
  rElbow: [-1.38, 0, 0],
  fingerCurl: 0.12,
  fingerSpread: 0.65,
  lHip: [-0.16, 0, -0.10],
  lKnee: 0.26,
  rHip: [0.14, 0, 0.10],
  rKnee: 0.24,
  ballOffset: [-0.12, 2.02, 0.34],
});

const OVERHEAD_STRIKE_KONTAK = pose({
  hipPos: [0, 0.88, 0],
  torsoRot: [0.06, 0.08, 0],
  headRot: [-0.38, 0, 0],
  lShoulder: [-0.65, 0, -0.32],
  lElbow: [-0.72, 0, 0],
  rShoulder: [-2.82, -0.04, 0.06],
  rElbow: [-0.08, 0, 0],
  fingerCurl: 0.08,
  fingerSpread: 0.55,
  lHip: [-0.08, 0, -0.10],
  lKnee: 0.14,
  rHip: [0.10, 0, 0.10],
  rKnee: 0.10,
  ballOffset: [0.16, 2.02, 0.30],
});

const OVERHEAD_STRIKE_AKHIR = pose({
  hipPos: [0, 0.82, 0.05],
  torsoRot: [0.22, 0.28, 0],
  headRot: [-0.18, -0.22, 0],
  lShoulder: [0.22, 0, -0.24],
  rShoulder: [-0.78, 0.38, 0.12],
  rElbow: [-0.32, 0, 0],
  fingerCurl: 0.35,
  fingerSpread: 0.15,
  lHip: [-0.26, 0, -0.10],
  lKnee: 0.44,
  rHip: [-0.18, 0, 0.10],
  rKnee: 0.36,
  ballOffset: [0.20, 1.48, 0.96],
});

// Right-hand rule around +Y: POSITIVE ry turns buildLeg(+1) toe (+Z) OUTWARD (+X),
// so the YELLOW INSIDE strip (-X) faces straight FORWARD (+Z) into the ball!
// Apply the external rotation primarily at the HIP (real biomechanics: "buka pangkal paha 90°").
const KICK_AWAL = (isPower = false): CoachPose =>
  pose({
    hipPos: [0, 0.85, 0],
    torsoRot: [0.06, -0.14, 0],
    headRot: [0.28, 0.10, 0],
    lShoulder: [-0.45, 0, -0.58],
    lElbow: [-0.42, 0, 0],
    rShoulder: [0.32, 0, 0.52],
    rElbow: [-0.48, 0, 0],
    lHip: [-0.10, 0, -0.04],
    lKnee: 0.20,
    lAnkle: [-0.10, 0, 0],
    rHip: [isPower ? 0.68 : 0.24, isPower ? 0 : 1.28, isPower ? 0.10 : 0.06],
    rKnee: isPower ? 0.88 : 0.16,
    rAnkle: [isPower ? 0.48 : -0.20, isPower ? 0 : 0.26, 0],
    ballOffset: [0.16, 0.14, 0.18],
  });

const KICK_KONTAK = (insideFoot: boolean): CoachPose =>
  pose({
    hipPos: [0, 0.85, 0],
    torsoRot: [0.08, 0.06, 0],
    headRot: [0.30, 0, 0],
    lShoulder: [-0.36, 0, -0.62],
    lElbow: [-0.46, 0, 0],
    rShoulder: [0.28, 0, 0.50],
    rElbow: [-0.45, 0, 0],
    lHip: [-0.10, 0, -0.04],
    lKnee: 0.20,
    lAnkle: [-0.10, 0, 0],
    rHip: [-0.16, insideFoot ? 1.32 : 0, 0.06],
    rKnee: insideFoot ? 0.14 : 0.16,
    rAnkle: [insideFoot ? 0.0 : 0.56, insideFoot ? 0.25 : 0, 0],
    ballOffset: [0.14, 0.14, 0.26],
  });

const KICK_AKHIR_INSIDE: CoachPose = pose({
  hipPos: [0, 0.86, 0],
  torsoRot: [-0.04, 0.16, 0],
  headRot: [0.08, -0.10, 0],
  lShoulder: [0.20, 0, -0.58],
  lElbow: [-0.45, 0, 0],
  rShoulder: [-0.58, 0, 0.45],
  rElbow: [-0.52, 0, 0],
  lHip: [0.02, 0, -0.04],
  lKnee: 0.08,
  lAnkle: [-0.06, 0, 0],
  rHip: [-0.52, 1.26, 0.06],
  rKnee: 0.12,
  rAnkle: [0.34, 0.26, 0],
  ballOffset: [0.14, 0.14, 0.96],
});

const KICK_AKHIR_POWER: CoachPose = pose({
  hipPos: [0, 0.84, 0.12],
  torsoRot: [0.16, 0.18, 0.10],
  headRot: [0.06, -0.10, -0.06],
  lShoulder: [-0.08, 0, -1.10],
  lElbow: [-0.22, 0, 0],
  rShoulder: [-0.52, 0, 0.34],
  rElbow: [-0.48, 0, 0],
  lHip: [0.08, 0, 0.06],
  lKnee: 0.18,
  lAnkle: [0.12, 0, -0.06],
  rHip: [-0.86, 0, 0.08],
  rKnee: 0.16,
  rAnkle: [0.56, 0, 0],
  ballOffset: [0.14, 0.14, 1.35],
});

// Shooting (Punggung Kaki) — matched to athletic reference photo:
// - Torso leans FORWARD (+X) & slightly AWAY from ball/kicking leg (+Z toward -X)
// - Non-kicking arm (left, -X) outstretched WIDE sideways like a wing for balance
// - Kicking-side arm (right, +X) tucked down in front of the hip
// - Plant leg solidly under center of mass right beside ball
// - Kicking leg cocked high behind hip (knee ~108° bent, toe pointed back)
const SHOOT_AWAL: CoachPose = pose({
  hipPos: [0, 0.85, -0.02],
  torsoRot: [0.22, -0.20, 0.18],
  headRot: [0.24, 0.14, -0.12],
  lShoulder: [-0.14, 0, -1.32],
  lElbow: [-0.16, 0, 0],
  rShoulder: [-0.36, 0, 0.18],
  rElbow: [-0.82, 0, 0],
  lHip: [-0.14, 0, 0.10],
  lKnee: 0.22,
  lAnkle: [-0.08, 0, -0.10],
  rHip: [0.64, 0, 0.18],
  rKnee: 1.88,
  rAnkle: [0.58, 0, 0],
  ballOffset: [0.18, 0.14, 0.16],
});

const SHOOT_KONTAK: CoachPose = pose({
  hipPos: [0, 0.84, 0.02],
  torsoRot: [0.26, 0.06, 0.16],
  headRot: [0.20, -0.04, -0.10],
  lShoulder: [-0.12, 0, -1.24],
  lElbow: [-0.20, 0, 0],
  rShoulder: [-0.28, 0, 0.22],
  rElbow: [-0.74, 0, 0],
  lHip: [-0.18, 0, 0.08],
  lKnee: 0.28,
  lAnkle: [-0.10, 0, -0.08],
  rHip: [-0.20, 0, 0.08],
  rKnee: 0.34,
  rAnkle: [0.58, 0, 0],
  ballOffset: [0.14, 0.14, 0.24],
});

// Record strictly guarantees ALL 118 PeragaPoseKey entries exist!
export const PERAGA_POSES: Record<PeragaPoseKey, CoachPose> = {
  idle: pose({
    hipPos: [0, 0.86, 0],
    torsoRot: [0.01, 0, 0],
    headRot: [0, 0.06, 0],
    lShoulder: [0.06, 0, -0.16],
    lElbow: [-0.18, 0, 0],
    rShoulder: [0.06, 0, 0.16],
    rElbow: [-0.18, 0, 0],
    fingerCurl: 0.2,
    fingerSpread: 0.2,
  }),

  // --- BOLA VOLI (7) ---
  voli_pa_awal: VOLI_PASSING_ATAS_AWAL,
  voli_pa_kontak: VOLI_PASSING_ATAS_KONTAK,
  voli_pa_akhir: VOLI_PASSING_ATAS_AKHIR,

  voli_pb_awal: VOLI_PB_AWAL,
  voli_pb_kontak: VOLI_PB_KONTAK,
  voli_pb_akhir: VOLI_PB_AKHIR,

  voli_sb_awal: VOLI_SB_AWAL,
  voli_sb_kontak: VOLI_SB_KONTAK,
  voli_sb_akhir: VOLI_SB_AKHIR,

  voli_sa_awal: VOLI_SA_AWAL,
  voli_sa_kontak: VOLI_SA_KONTAK,
  voli_sa_akhir: VOLI_SA_AKHIR,

  voli_blk_awal: ATHLETIC_READY(0.75),
  voli_blk_kontak: pose({
    hipPos: [0, 1.22, 0],
    torsoRot: [0.08, 0, 0],
    headRot: [-0.18, 0, 0],
    lShoulder: [-2.84, 0, 0.18],
    lElbow: [-0.05, 0, 0],
    lWrist: [-0.18, Math.PI, 0],
    rShoulder: [-2.84, 0, -0.18],
    rElbow: [-0.05, 0, 0],
    rWrist: [-0.18, Math.PI, 0],
    fingerCurl: 0.04,
    fingerSpread: 0.92,
    lHip: [-0.06, 0, -0.08],
    lKnee: 0.16,
    rHip: [-0.06, 0, 0.08],
    rKnee: 0.16,
    ballOffset: [0, 2.22, 0.34],
  }),
  voli_blk_akhir: ATHLETIC_READY(0.78),

  // Smash awal base pose (dynamically animated with 3-step approach in applyDynamicApproach!)
  voli_sm_awal: pose({
    hipPos: [0, 0.72, -0.18],
    torsoRot: [0.36, 0, 0],
    headRot: [-0.28, 0, 0],
    lShoulder: [0.88, 0, -0.18],
    lElbow: [-0.20, 0, 0],
    rShoulder: [0.88, 0, 0.18],
    rElbow: [-0.20, 0, 0],
    fingerCurl: 0.22,
    fingerSpread: 0.45,
    lHip: [-0.62, 0, -0.10],
    lKnee: 0.98,
    lAnkle: [-0.28, 0, 0],
    rHip: [-0.52, 0, 0.10],
    rKnee: 0.88,
    rAnkle: [-0.26, 0, 0],
    ballOffset: [0.14, 2.28, 0.36],
  }),
  // Smash kontak base (airborne peak strike; dynamic jump + left-hand AIM + snap whip in applyDynamicApproach!)
  voli_sm_kontak: pose({
    hipPos: [0, 1.24, 0.06],
    torsoRot: [0.08, 0.12, 0],
    headRot: [-0.36, -0.04, 0],
    lShoulder: [-2.35, 0, -0.08],
    lElbow: [-0.14, 0, 0],
    lWrist: [0, 0, 0],
    rShoulder: [-2.94, -0.02, 0.05],
    rElbow: [-0.04, 0, 0],
    rWrist: [0.02, Math.PI, 0],
    fingerCurl: 0.08,
    fingerSpread: 0.56,
    lHip: [0.18, 0, -0.08],
    lKnee: 0.68,
    rHip: [0.22, 0, 0.08],
    rKnee: 0.74,
    ballOffset: [0.18, 2.27, 0.35],
  }),
  // Smash akhir: soft bent-knee two-foot landing follow-through
  voli_sm_akhir: pose({
    hipPos: [0, 0.74, 0.10],
    torsoRot: [0.32, 0.22, 0],
    headRot: [-0.14, -0.18, 0],
    lShoulder: [-0.48, 0, -0.34],
    lElbow: [-0.88, 0, 0],
    rShoulder: [-0.72, 0.34, 0.22],
    rElbow: [-0.34, 0, 0],
    rWrist: [0.68, Math.PI, 0],
    fingerCurl: 0.36,
    fingerSpread: 0.20,
    lHip: [-0.56, 0, -0.14],
    lKnee: 0.90,
    lAnkle: [-0.28, 0, 0],
    rHip: [-0.50, 0, 0.14],
    rKnee: 0.86,
    rAnkle: [-0.26, 0, 0],
    ballOffset: [0.14, 0.14, 2.35],
  }),

  voli_dig_awal: pose({
    ...VOLI_PB_AWAL,
    hipPos: [0, 0.61, 0],
    torsoRot: [0.48, 0, 0],
    lHip: [-0.88, 0, -0.22],
    lKnee: 1.28,
    rHip: [-0.76, 0, 0.22],
    rKnee: 1.16,
    ballOffset: [0, 0.95, 0.58],
  }),
  voli_dig_kontak: pose({
    ...VOLI_PB_KONTAK,
    hipPos: [0, 0.68, 0],
    torsoRot: [0.38, 0, 0],
    lHip: [-0.72, 0, -0.20],
    lKnee: 1.05,
    rHip: [-0.64, 0, 0.20],
    rKnee: 0.96,
    ballOffset: [0, 0.96, 0.58],
  }),
  voli_dig_akhir: VOLI_PB_AKHIR,

  // --- SEPAK BOLA (7) ---
  sb_pass_awal: KICK_AWAL(false),
  sb_pass_kontak: KICK_KONTAK(true),
  sb_pass_akhir: KICK_AKHIR_INSIDE,

  // Kontrol Bola (Kaki Bagian Dalam): POSITIVE hip/ankle Y turns toe OUTWARD so yellow inside cushions ball!
  sb_ctrl_awal: pose({
    hipPos: [0, 0.84, 0],
    torsoRot: [0.06, 0, 0],
    headRot: [0.30, 0, 0],
    lShoulder: [-0.36, 0, -0.45],
    rShoulder: [-0.36, 0, 0.45],
    lHip: [-0.14, 0, -0.08],
    lKnee: 0.24,
    rHip: [-0.22, 1.28, 0.06],
    rKnee: 0.16,
    rAnkle: [0.0, 0.26, 0],
    ballOffset: [0.14, 0.14, 0.40],
  }),
  sb_ctrl_kontak: pose({
    hipPos: [0, 0.81, 0],
    torsoRot: [0.12, 0, 0],
    headRot: [0.32, 0, 0],
    lShoulder: [-0.32, 0, -0.52],
    rShoulder: [-0.32, 0, 0.52],
    lHip: [-0.22, 0, -0.10],
    lKnee: 0.36,
    rHip: [-0.14, 1.30, 0.06],
    rKnee: 0.22,
    rAnkle: [0.0, 0.26, 0],
    ballOffset: [0.14, 0.14, 0.28],
  }),
  sb_ctrl_akhir: pose({
    ...ATHLETIC_READY(0.82),
    ballOffset: [0.12, 0.14, 0.38],
  }),

  sb_shoot_awal: SHOOT_AWAL,
  sb_shoot_kontak: SHOOT_KONTAK,
  sb_shoot_akhir: KICK_AKHIR_POWER,

  sb_drib_awal: pose({
    hipPos: [0, 0.80, 0],
    torsoRot: [0.22, 0, 0],
    headRot: [0.18, 0, 0],
    lShoulder: [-0.42, 0, -0.28],
    lElbow: [-0.88, 0, 0],
    rShoulder: [0.34, 0, 0.28],
    rElbow: [-0.88, 0, 0],
    lHip: [-0.40, 0, -0.08],
    lKnee: 0.58,
    rHip: [0.24, 0, 0.08],
    rKnee: 0.52,
    ballOffset: [0.12, 0.14, 0.36],
  }),
  sb_drib_kontak: pose({
    hipPos: [0, 0.81, 0.04],
    torsoRot: [0.24, 0, 0],
    headRot: [0.14, 0, 0],
    lShoulder: [0.34, 0, -0.28],
    lElbow: [-0.88, 0, 0],
    rShoulder: [-0.45, 0, 0.28],
    rElbow: [-0.88, 0, 0],
    lHip: [0.18, 0, -0.08],
    lKnee: 0.36,
    rHip: [-0.42, 0, 0.08],
    rKnee: 0.36,
    rAnkle: [0.35, 0, 0],
    ballOffset: [0.10, 0.14, 0.44],
  }),
  sb_drib_akhir: pose({
    hipPos: [0, 0.82, 0.08],
    torsoRot: [0.18, 0, 0],
    headRot: [0.08, 0, 0],
    lShoulder: [-0.28, 0, -0.28],
    rShoulder: [0.22, 0, 0.28],
    lHip: [-0.30, 0, -0.08],
    lKnee: 0.42,
    rHip: [0.14, 0, 0.08],
    rKnee: 0.34,
    ballOffset: [0.10, 0.14, 0.56],
  }),

  sb_head_awal: pose({
    hipPos: [0, 0.78, 0],
    torsoRot: [-0.34, 0, 0],
    headRot: [-0.28, 0, 0],
    lShoulder: [-0.48, 0, -0.68],
    lElbow: [-0.72, 0, 0],
    rShoulder: [-0.48, 0, 0.68],
    rElbow: [-0.72, 0, 0],
    lHip: [-0.42, 0, -0.10],
    lKnee: 0.68,
    rHip: [-0.22, 0, 0.10],
    rKnee: 0.52,
    ballOffset: [0, 1.85, 0.48],
  }),
  sb_head_kontak: pose({
    hipPos: [0, 0.92, 0.04],
    torsoRot: [0.22, 0, 0],
    headRot: [0.12, 0, 0],
    lShoulder: [0.24, 0, -0.58],
    lElbow: [-0.62, 0, 0],
    rShoulder: [0.24, 0, 0.58],
    rElbow: [-0.62, 0, 0],
    lHip: [-0.14, 0, -0.10],
    lKnee: 0.20,
    rHip: [0.10, 0, 0.10],
    rKnee: 0.18,
    ballOffset: [0, 1.72, 0.36],
  }),
  sb_head_akhir: pose({
    hipPos: [0, 0.80, 0.06],
    torsoRot: [0.28, 0, 0],
    headRot: [-0.12, 0, 0],
    lShoulder: [0.14, 0, -0.34],
    rShoulder: [0.14, 0, 0.34],
    lHip: [-0.36, 0, -0.12],
    lKnee: 0.58,
    rHip: [-0.26, 0, 0.12],
    rKnee: 0.48,
    ballOffset: [0, 1.82, 0.92],
  }),

  sb_throw_awal: pose({
    hipPos: [0, 0.86, 0],
    torsoRot: [-0.34, 0, 0],
    headRot: [0.12, 0, 0],
    lShoulder: [-2.85, 0, 0.14],
    lElbow: [-1.18, 0, 0],
    rShoulder: [-2.85, 0, -0.14],
    rElbow: [-1.18, 0, 0],
    fingerCurl: 0.18,
    fingerSpread: 0.72,
    lHip: [-0.24, 0, -0.12],
    lKnee: 0.24,
    rHip: [0.22, 0, 0.12],
    rKnee: 0.22,
    ballOffset: [0, 1.86, -0.14],
  }),
  sb_throw_kontak: pose({
    hipPos: [0, 0.86, 0],
    torsoRot: [0.14, 0, 0],
    headRot: [-0.08, 0, 0],
    lShoulder: [-2.18, 0, 0.16],
    lElbow: [-0.28, 0, 0],
    rShoulder: [-2.18, 0, -0.16],
    rElbow: [-0.28, 0, 0],
    fingerCurl: 0.12,
    fingerSpread: 0.65,
    lHip: [-0.24, 0, -0.12],
    lKnee: 0.22,
    rHip: [0.22, 0, 0.12],
    rKnee: 0.20,
    ballOffset: [0, 1.84, 0.38],
  }),
  sb_throw_akhir: pose({
    hipPos: [0, 0.84, 0],
    torsoRot: [0.22, 0, 0],
    headRot: [-0.14, 0, 0],
    lShoulder: [-1.42, 0, 0.14],
    lElbow: [-0.08, 0, 0],
    rShoulder: [-1.42, 0, -0.14],
    rElbow: [-0.08, 0, 0],
    lHip: [-0.24, 0, -0.12],
    lKnee: 0.24,
    rHip: [0.22, 0, 0.12],
    rKnee: 0.20,
    ballOffset: [0, 1.72, 0.92],
  }),

  sb_gk_awal: ATHLETIC_READY(0.72),
  sb_gk_kontak: pose({
    hipPos: [0, 0.78, 0],
    torsoRot: [0.18, 0, 0],
    headRot: [-0.06, 0, 0],
    lShoulder: [-1.25, 0, 0.18],
    lElbow: [-0.48, 0, 0],
    rShoulder: [-1.25, 0, -0.18],
    rElbow: [-0.48, 0, 0],
    fingerCurl: 0.24,
    fingerSpread: 0.82,
    lHip: [-0.44, 0, -0.18],
    lKnee: 0.74,
    rHip: [-0.44, 0, 0.18],
    rKnee: 0.74,
    ballOffset: [0, 1.18, 0.42],
  }),
  sb_gk_akhir: pose({
    hipPos: [0, 0.84, 0],
    torsoRot: [0.14, 0, 0],
    lShoulder: [-1.02, 0, 0.22],
    lElbow: [-1.18, 0, 0],
    rShoulder: [-1.02, 0, -0.22],
    rElbow: [-1.18, 0, 0],
    fingerCurl: 0.35,
    fingerSpread: 0.5,
    lHip: [-0.14, 0, -0.14],
    lKnee: 0.24,
    rHip: [-0.14, 0, 0.14],
    rKnee: 0.24,
    ballOffset: [0, 1.15, 0.26],
  }),

  // --- BOLA BASKET (6) ---
  bk_chest_awal: pose({
    hipPos: [0, 0.80, 0],
    torsoRot: [0.14, 0, 0],
    lShoulder: [-0.78, 0, -0.16],
    lElbow: [-1.30, 0, 0.28],
    lWrist: [0, 1.40, 0],
    rShoulder: [-0.78, 0, 0.16],
    rElbow: [-1.30, 0, -0.28],
    rWrist: [0, -1.40, 0],
    fingerCurl: 0.22,
    fingerSpread: 0.78,
    lHip: [-0.36, 0, -0.12],
    lKnee: 0.56,
    lAnkle: [-0.20, 0, 0],
    rHip: [-0.18, 0, 0.12],
    rKnee: 0.42,
    rAnkle: [-0.20, 0, 0],
    ballOffset: [0, 1.18, 0.50],
  }),
  bk_chest_kontak: pose({
    hipPos: [0, 0.80, 0.04],
    torsoRot: [0.16, 0, 0],
    lShoulder: [-1.56, 0, 0.12],
    lElbow: [-0.12, 0, 0],
    lWrist: [1.40, 0, -0.35],
    rShoulder: [-1.56, 0, -0.12],
    rElbow: [-0.12, 0, 0],
    rWrist: [1.40, 0, 0.35],
    fingerCurl: 0.12,
    fingerSpread: 0.72,
    lHip: [-0.42, 0, -0.12],
    lKnee: 0.46,
    lAnkle: [-0.14, 0, 0],
    rHip: [0.16, 0, 0.12],
    rKnee: 0.24,
    rAnkle: [-0.14, 0, 0],
    ballOffset: [0, 1.19, 0.68],
  }),
  bk_chest_akhir: pose({
    hipPos: [0, 0.82, 0.06],
    torsoRot: [0.16, 0, 0],
    lShoulder: [-1.62, 0, 0.10],
    lElbow: [-0.04, 0, 0],
    lWrist: [1.35, 0, -1.05],
    rShoulder: [-1.62, 0, -0.10],
    rElbow: [-0.04, 0, 0],
    rWrist: [1.35, 0, 1.05],
    fingerCurl: 0.08,
    fingerSpread: 0.65,
    lHip: [-0.28, 0, -0.12],
    lKnee: 0.26,
    rHip: [0.16, 0, 0.12],
    rKnee: 0.18,
    ballOffset: [0, 1.20, 2.45],
  }),

  bk_bounce_awal: pose({
    hipPos: [0, 0.78, 0],
    torsoRot: [0.20, 0, 0],
    lShoulder: [-0.74, 0, -0.16],
    lElbow: [-1.24, 0, 0.32],
    lWrist: [0, 1.40, 0],
    rShoulder: [-0.74, 0, 0.16],
    rElbow: [-1.24, 0, -0.32],
    rWrist: [0, -1.40, 0],
    fingerCurl: 0.22,
    fingerSpread: 0.78,
    lHip: [-0.44, 0, -0.12],
    lKnee: 0.66,
    lAnkle: [-0.22, 0, 0],
    rHip: [-0.20, 0, 0.12],
    rKnee: 0.50,
    rAnkle: [-0.22, 0, 0],
    ballOffset: [0, 1.09, 0.51],
  }),
  bk_bounce_kontak: pose({
    hipPos: [0, 0.76, 0.04],
    torsoRot: [0.26, 0, 0],
    lShoulder: [-1.12, 0, 0.12],
    lElbow: [-0.12, 0, 0],
    lWrist: [1.15, 0, -0.50],
    rShoulder: [-1.12, 0, -0.12],
    rElbow: [-0.12, 0, 0],
    rWrist: [1.15, 0, 0.50],
    fingerCurl: 0.12,
    fingerSpread: 0.72,
    lHip: [-0.48, 0, -0.12],
    lKnee: 0.60,
    rHip: [0.14, 0, 0.12],
    rKnee: 0.34,
    ballOffset: [0, 0.90, 0.60],
  }),
  bk_bounce_akhir: pose({
    hipPos: [0, 0.78, 0.06],
    torsoRot: [0.22, 0, 0],
    lShoulder: [-1.08, 0, 0.12],
    lElbow: [-0.04, 0, 0],
    lWrist: [1.25, 0, -0.95],
    rShoulder: [-1.08, 0, -0.12],
    rElbow: [-0.04, 0, 0],
    rWrist: [1.25, 0, 0.95],
    fingerCurl: 0.08,
    fingerSpread: 0.65,
    lHip: [-0.36, 0, -0.12],
    lKnee: 0.42,
    rHip: [0.12, 0, 0.12],
    rKnee: 0.24,
    ballOffset: [0, 0.15, 1.72],
  }),

  bk_over_awal: pose({
    hipPos: [0, 0.84, 0],
    torsoRot: [0.02, 0, 0],
    headRot: [-0.10, 0, 0],
    lShoulder: [-2.38, 0, -0.08],
    lElbow: [-0.64, 0, 0.22],
    lWrist: [0, 1.35, 0],
    rShoulder: [-2.38, 0, 0.08],
    rElbow: [-0.64, 0, -0.22],
    rWrist: [0, -1.35, 0],
    fingerCurl: 0.22,
    fingerSpread: 0.78,
    lHip: [-0.22, 0, -0.12],
    lKnee: 0.30,
    rHip: [0.14, 0, 0.12],
    rKnee: 0.22,
    ballOffset: [0, 1.88, 0.24],
  }),
  bk_over_kontak: pose({
    hipPos: [0, 0.85, 0.04],
    torsoRot: [0.08, 0, 0],
    headRot: [-0.14, 0, 0],
    lShoulder: [-2.36, 0, 0.11],
    lElbow: [-0.14, 0, 0],
    lWrist: [0.95, 0, -0.35],
    rShoulder: [-2.36, 0, -0.11],
    rElbow: [-0.14, 0, 0],
    rWrist: [0.95, 0, 0.35],
    fingerCurl: 0.12,
    fingerSpread: 0.72,
    lHip: [-0.30, 0, -0.12],
    lKnee: 0.30,
    rHip: [0.16, 0, 0.12],
    rKnee: 0.18,
    ballOffset: [0, 1.86, 0.50],
  }),
  bk_over_akhir: pose({
    hipPos: [0, 0.86, 0.06],
    torsoRot: [0.12, 0, 0],
    headRot: [-0.18, 0, 0],
    lShoulder: [-2.05, 0, 0.10],
    lElbow: [-0.04, 0, 0],
    lWrist: [1.18, 0, -0.80],
    rShoulder: [-2.05, 0, -0.10],
    rElbow: [-0.04, 0, 0],
    rWrist: [1.18, 0, 0.80],
    fingerCurl: 0.08,
    fingerSpread: 0.65,
    lHip: [-0.24, 0, -0.12],
    lKnee: 0.22,
    rHip: [0.16, 0, 0.12],
    rKnee: 0.16,
    ballOffset: [0, 1.48, 2.40],
  }),

  bk_drib_awal: pose({
    hipPos: [0, 0.74, 0],
    torsoRot: [0.28, 0, 0],
    headRot: [-0.18, 0, 0],
    lShoulder: [-0.95, 0.25, -0.45],
    lElbow: [-0.92, 0, 0],
    rShoulder: [-0.62, 0, 0.28],
    rElbow: [-0.82, 0, 0],
    rWrist: [-0.28, 0, 0],
    fingerCurl: 0.18,
    fingerSpread: 0.86,
    lHip: [-0.54, 0, -0.14],
    lKnee: 0.84,
    rHip: [-0.40, 0, 0.14],
    rKnee: 0.70,
    ballOffset: [0.35, 0.76, 0.30],
  }),
  bk_drib_kontak: pose({
    hipPos: [0, 0.72, 0],
    torsoRot: [0.30, 0, 0],
    headRot: [-0.16, 0, 0],
    lShoulder: [-0.95, 0.25, -0.45],
    lElbow: [-0.92, 0, 0],
    rShoulder: [-0.48, 0, 0.28],
    rElbow: [-0.34, 0, 0],
    rWrist: [0.22, 0, 0],
    fingerCurl: 0.12,
    fingerSpread: 0.88,
    lHip: [-0.58, 0, -0.14],
    lKnee: 0.88,
    rHip: [-0.44, 0, 0.14],
    rKnee: 0.74,
    ballOffset: [0.35, 0.15, 0.30],
  }),
  bk_drib_akhir: pose({
    hipPos: [0, 0.74, 0],
    torsoRot: [0.26, 0, 0],
    headRot: [-0.18, 0, 0],
    lShoulder: [-0.95, 0.25, -0.45],
    lElbow: [-0.92, 0, 0],
    rShoulder: [-0.66, 0, 0.28],
    rElbow: [-0.76, 0, 0],
    rWrist: [-0.22, 0, 0],
    fingerCurl: 0.18,
    fingerSpread: 0.86,
    lHip: [-0.52, 0, -0.14],
    lKnee: 0.80,
    rHip: [-0.38, 0, 0.14],
    rKnee: 0.68,
    ballOffset: [0.35, 0.76, 0.30],
  }),

  bk_shoot_awal: pose({
    hipPos: [0, 0.78, 0],
    torsoRot: [0.0, 0, 0],
    headRot: [-0.30, 0, 0],
    lShoulder: [-2.42, 0, 0.36],
    lElbow: [-0.14, 0, -0.04],
    lWrist: [0, 1.52, 0],
    rShoulder: [-2.04, 0, -0.20],
    rElbow: [-0.90, 0, 0],
    rWrist: [-1.22, Math.PI, 0],
    fingerCurl: 0.14,
    fingerSpread: 0.82,
    lHip: [-0.44, 0, -0.12],
    lKnee: 0.74,
    rHip: [-0.30, 0, 0.12],
    rKnee: 0.58,
    ballOffset: [0.13, 1.84, 0.26],
  }),
  bk_shoot_kontak: pose({
    hipPos: [0, 0.88, 0],
    torsoRot: [-0.02, 0, 0],
    headRot: [-0.42, 0, 0],
    lShoulder: [-2.32, 0, 0.30],
    lElbow: [-0.32, 0, -0.04],
    lWrist: [0, 1.52, 0],
    rShoulder: [-2.32, 0, -0.18],
    rElbow: [-0.36, 0, 0],
    rWrist: [-0.92, Math.PI, 0],
    fingerCurl: 0.10,
    fingerSpread: 0.75,
    lHip: [-0.08, 0, -0.10],
    lKnee: 0.14,
    rHip: [-0.04, 0, 0.10],
    rKnee: 0.10,
    rAnkle: [0.22, 0, 0],
    ballOffset: [0.11, 2.00, 0.29],
  }),
  bk_shoot_akhir: pose({
    hipPos: [0, 0.90, 0],
    torsoRot: [-0.04, 0, 0],
    headRot: [-0.44, 0, 0],
    lShoulder: [-2.24, 0, 0.28],
    lElbow: [-0.36, 0, -0.04],
    lWrist: [0, 1.52, 0],
    rShoulder: [-2.48, 0, -0.16],
    rElbow: [-0.06, 0, 0],
    rWrist: [1.68, Math.PI, 0],
    fingerCurl: 0.18,
    fingerSpread: 0.62,
    lHip: [-0.04, 0, -0.10],
    lKnee: 0.08,
    lAnkle: [0.24, 0, 0],
    rHip: [-0.04, 0, 0.10],
    rKnee: 0.08,
    rAnkle: [0.26, 0, 0],
    ballOffset: [0.11, 2.75, 1.85],
  }),

  bk_lay_awal: pose({
    hipPos: [0, 0.82, 0],
    torsoRot: [0.18, 0, 0],
    headRot: [-0.18, 0, 0],
    lShoulder: [-0.88, 0, -0.14],
    lElbow: [-1.18, 0, 0.26],
    lWrist: [0, 1.40, 0],
    rShoulder: [-0.88, 0, 0.14],
    rElbow: [-1.18, 0, -0.26],
    rWrist: [0, -1.40, 0],
    fingerCurl: 0.22,
    fingerSpread: 0.78,
    lHip: [-0.46, 0, -0.10],
    lKnee: 0.42,
    rHip: [0.22, 0, 0.10],
    rKnee: 0.64,
    ballOffset: [0, 1.24, 0.46],
  }),
  bk_lay_kontak: pose({
    hipPos: [0, 1.14, 0.06],
    torsoRot: [0.0, 0, 0],
    headRot: [-0.36, 0, 0],
    lShoulder: [-1.25, 0.15, -0.28],
    lElbow: [-0.78, 0, 0],
    rShoulder: [-2.58, 0, -0.04],
    rElbow: [-0.10, 0, 0],
    rWrist: [-1.15, Math.PI, 0],
    fingerCurl: 0.10,
    fingerSpread: 0.76,
    lHip: [-0.08, 0, -0.08],
    lKnee: 0.16,
    rHip: [-1.18, 0, 0.08],
    rKnee: 1.48,
    ballOffset: [0.19, 2.26, 0.30],
  }),
  bk_lay_akhir: pose({
    hipPos: [0, 0.76, 0.10],
    torsoRot: [0.20, 0, 0],
    headRot: [-0.28, 0, 0],
    lShoulder: [-0.62, 0, -0.28],
    rShoulder: [-2.12, 0, 0.06],
    rWrist: [0.35, Math.PI, 0],
    lHip: [-0.50, 0, -0.12],
    lKnee: 0.80,
    rHip: [-0.42, 0, 0.12],
    rKnee: 0.70,
    ballOffset: [0.19, 2.52, 1.10],
  }),

  // --- BULU TANGKIS (5) — FK-verified handshake grip & left-side follow-through! ---
  bt_sp_awal: pose({
    hipPos: [0, 0.84, 0],
    torsoRot: [0.06, -0.04, 0],
    lShoulder: [-1.22, 0.44, 0.08],
    lElbow: [-0.36, 0, 0],
    rShoulder: [-1.05, -0.30, -0.14],
    rElbow: [-0.48, 0, 0],
    rWrist: [1.35, 0.12, 0.06],
    fingerCurl: 0.85,
    lHip: [0.16, 0, -0.10],
    lKnee: 0.24,
    rHip: [-0.24, 0, 0.10],
    rKnee: 0.30,
    ballOffset: [0.04, 1.06, 0.68],
  }),
  bt_sp_kontak: pose({
    hipPos: [0, 0.84, 0],
    torsoRot: [0.06, 0.0, 0],
    lShoulder: [-1.24, 0.40, 0.06],
    lElbow: [-0.32, 0, 0],
    rShoulder: [-1.18, -0.22, -0.12],
    rElbow: [-0.36, 0, 0],
    rWrist: [1.28, 0.10, 0.04],
    fingerCurl: 0.85,
    lHip: [0.14, 0, -0.10],
    lKnee: 0.22,
    rHip: [-0.22, 0, 0.10],
    rKnee: 0.28,
    ballOffset: [0.14, 0.94, 0.76],
  }),
  bt_sp_akhir: pose({
    hipPos: [0, 0.85, 0],
    torsoRot: [0.04, 0.04, 0],
    lShoulder: [-0.72, 0.12, -0.24],
    lElbow: [-0.52, 0, 0],
    rShoulder: [-1.36, -0.18, -0.10],
    rElbow: [-0.32, 0, 0],
    rWrist: [1.12, 0.08, 0.04],
    fingerCurl: 0.85,
    lHip: [0.12, 0, -0.10],
    lKnee: 0.18,
    rHip: [-0.18, 0, 0.10],
    rKnee: 0.22,
    ballOffset: [0.14, 1.15, 1.45],
  }),

  bt_sl_awal: pose({
    hipPos: [0, 0.83, 0],
    torsoRot: [0.10, -0.32, 0],
    lShoulder: [-1.25, 0.36, 0.08],
    lElbow: [-0.24, 0, 0],
    rShoulder: [0.68, -0.10, 0.22],
    rElbow: [-0.32, 0, 0],
    rWrist: [0.18, 0, 0],
    fingerCurl: 0.85,
    lHip: [-0.26, 0, -0.12],
    lKnee: 0.36,
    rHip: [0.20, 0, 0.12],
    rKnee: 0.30,
    ballOffset: [-0.10, 1.05, 0.62],
  }),
  bt_sl_kontak: pose({
    hipPos: [0, 0.83, 0],
    torsoRot: [0.08, 0.06, 0],
    lShoulder: [-1.28, 0.34, 0.08],
    lElbow: [-0.20, 0, 0],
    rShoulder: [-0.88, -0.06, 0.08],
    rElbow: [-0.14, 0, 0],
    rWrist: [0.85, 0, 0],
    fingerCurl: 0.85,
    lHip: [-0.24, 0, -0.12],
    lKnee: 0.34,
    rHip: [0.16, 0, 0.12],
    rKnee: 0.26,
    ballOffset: [0.26, 0.74, 0.68],
  }),
  bt_sl_akhir: pose({
    hipPos: [0, 0.85, 0],
    torsoRot: [0.04, 0.24, 0],
    lShoulder: [-0.42, 0, -0.28],
    lElbow: [-0.45, 0, 0],
    rShoulder: [-1.72, -0.58, -0.26],
    rElbow: [-0.55, 0, 0],
    rWrist: [0.12, 0, 0],
    fingerCurl: 0.85,
    lHip: [-0.20, 0, -0.12],
    lKnee: 0.28,
    rHip: [0.14, 0, 0.12],
    rKnee: 0.22,
    ballOffset: [0.18, 2.25, 1.65],
  }),

  bt_lob_awal: pose({
    hipPos: [0, 0.85, 0],
    torsoRot: [-0.14, -0.36, 0],
    headRot: [-0.34, 0.26, 0],
    lShoulder: [-2.02, 0.12, -0.16],
    lElbow: [-0.20, 0, 0],
    rShoulder: [-1.78, -0.35, 0.72],
    rElbow: [-1.38, 0, 0],
    rWrist: [0.18, 0, 0],
    fingerCurl: 0.88,
    lHip: [-0.18, 0, -0.10],
    lKnee: 0.28,
    rHip: [0.16, 0, 0.10],
    rKnee: 0.26,
    ballOffset: [0.22, 2.38, 0.24],
  }),
  bt_lob_kontak: pose({
    hipPos: [0, 0.88, 0],
    torsoRot: [-0.04, 0.06, 0],
    headRot: [-0.36, 0, 0],
    lShoulder: [-0.68, 0, -0.32],
    lElbow: [-0.68, 0, 0],
    rShoulder: [-2.60, 0.0, 0.08],
    rElbow: [-0.08, 0, 0],
    rWrist: [-0.20, 0, 0],
    fingerCurl: 0.88,
    lHip: [-0.10, 0, -0.10],
    lKnee: 0.16,
    rHip: [0.10, 0, 0.10],
    rKnee: 0.14,
    ballOffset: [0.26, 2.28, 0.20],
  }),
  bt_lob_akhir: pose({
    hipPos: [0, 0.82, 0.04],
    torsoRot: [0.16, 0.30, 0],
    headRot: [-0.14, -0.18, 0],
    lShoulder: [0.18, 0, -0.28],
    lElbow: [-0.35, 0, 0],
    rShoulder: [-0.68, -0.68, -0.32],
    rElbow: [-0.55, 0, 0],
    rWrist: [0.22, 0, 0],
    fingerCurl: 0.88,
    lHip: [-0.24, 0, -0.10],
    lKnee: 0.40,
    rHip: [-0.14, 0, 0.10],
    rKnee: 0.32,
    ballOffset: [0.16, 2.45, 1.45],
  }),

  bt_sm_awal: pose({
    hipPos: [0, 0.82, 0],
    torsoRot: [-0.22, -0.40, 0],
    headRot: [-0.36, 0.28, 0],
    lShoulder: [-2.08, 0.10, -0.16],
    lElbow: [-0.18, 0, 0],
    rShoulder: [-1.72, -0.38, 0.78],
    rElbow: [-1.42, 0, 0],
    rWrist: [0.22, 0, 0],
    fingerCurl: 0.90,
    lHip: [-0.22, 0, -0.12],
    lKnee: 0.36,
    rHip: [0.16, 0, 0.12],
    rKnee: 0.32,
    ballOffset: [0.26, 2.44, 0.42],
  }),
  bt_sm_kontak: pose({
    hipPos: [0, 1.06, 0.04],
    torsoRot: [0.10, 0.08, 0],
    headRot: [-0.26, 0, 0],
    lShoulder: [-0.52, 0, -0.34],
    lElbow: [-0.72, 0, 0],
    rShoulder: [-2.60, 0.0, 0.08],
    rElbow: [-0.08, 0, 0],
    rWrist: [0.18, 0, 0],
    fingerCurl: 0.90,
    lHip: [0.10, 0, -0.10],
    lKnee: 0.22,
    rHip: [-0.14, 0, 0.10],
    rKnee: 0.28,
    ballOffset: [0.28, 2.40, 0.48],
  }),
  bt_sm_akhir: pose({
    hipPos: [0, 0.78, 0.08],
    torsoRot: [0.28, 0.36, 0],
    headRot: [0.08, -0.22, 0],
    lShoulder: [0.26, 0, -0.30],
    lElbow: [-0.32, 0, 0],
    rShoulder: [-0.46, -0.78, -0.35],
    rElbow: [-0.50, 0, 0],
    rWrist: [0.28, 0, 0],
    fingerCurl: 0.90,
    lHip: [-0.30, 0, -0.12],
    lKnee: 0.52,
    rHip: [-0.20, 0, 0.12],
    rKnee: 0.42,
    ballOffset: [0.18, 0.65, 1.85],
  }),

  // Dropshot mimics overhead smash prep to deceive the opponent!
  bt_dr_awal: pose({
    hipPos: [0, 0.84, 0],
    torsoRot: [-0.18, -0.36, 0],
    headRot: [-0.32, 0.24, 0],
    lShoulder: [-2.00, 0.10, -0.18],
    lElbow: [-0.20, 0, 0],
    rShoulder: [-1.75, -0.36, 0.74],
    rElbow: [-1.38, 0, 0],
    rWrist: [0.18, 0, 0],
    fingerCurl: 0.88,
    lHip: [-0.20, 0, -0.12],
    lKnee: 0.32,
    rHip: [0.16, 0, 0.12],
    rKnee: 0.28,
    ballOffset: [0.28, 2.24, 0.46],
  }),
  bt_dr_kontak: pose({
    hipPos: [0, 0.86, 0.02],
    torsoRot: [0.08, 0.06, 0],
    headRot: [-0.28, 0, 0],
    lShoulder: [-0.68, 0, -0.32],
    lElbow: [-0.62, 0, 0],
    rShoulder: [-2.35, -0.02, 0.12],
    rElbow: [-0.18, 0, 0],
    rWrist: [0.20, 0, 0],
    fingerCurl: 0.88,
    lHip: [-0.18, 0, -0.12],
    lKnee: 0.28,
    rHip: [0.12, 0, 0.12],
    rKnee: 0.24,
    ballOffset: [0.30, 2.15, 0.56],
  }),
  bt_dr_akhir: pose({
    hipPos: [0, 0.83, 0.04],
    torsoRot: [0.12, 0.16, 0],
    headRot: [-0.08, -0.10, 0],
    lShoulder: [-0.48, 0, -0.30],
    lElbow: [-0.45, 0, 0],
    rShoulder: [-1.22, -0.24, -0.08],
    rElbow: [-0.42, 0, 0],
    rWrist: [0.15, 0, 0],
    fingerCurl: 0.88,
    lHip: [-0.22, 0, -0.12],
    lKnee: 0.34,
    rHip: [-0.12, 0, 0.12],
    rKnee: 0.28,
    ballOffset: [0.18, 1.32, 1.28],
  }),

  // --- SENAM LANTAI (6) ---
  sn_gd_awal: pose({
    hipPos: [0, 0.64, -0.25],
    torsoRot: [0.78, 0, 0],
    headRot: [0.35, 0, 0],
    lShoulder: [-1.52, 0, -0.18],
    lElbow: [-0.14, 0, 0],
    rShoulder: [-1.52, 0, 0.18],
    rElbow: [-0.14, 0, 0],
    fingerSpread: 0.65,
    lHip: [-1.18, 0, -0.10],
    lKnee: 1.48,
    rHip: [-1.18, 0, 0.10],
    rKnee: 1.48,
  }),
  sn_gd_kontak: pose({
    hipPos: [0, 0.42, 0.0],
    hipRot: [Math.PI * 0.98, 0, 0],
    torsoRot: [0.68, 0, 0],
    headRot: [0.48, 0, 0],
    lShoulder: [-1.15, 0.2, -0.2],
    lElbow: [-1.18, 0, 0],
    rShoulder: [-1.15, -0.2, 0.2],
    rElbow: [-1.18, 0, 0],
    lHip: [-1.72, 0, -0.08],
    lKnee: 2.05,
    rHip: [-1.72, 0, 0.08],
    rKnee: 2.05,
  }),
  sn_gd_akhir: pose({
    hipPos: [0, 0.66, 0.30],
    torsoRot: [0.22, 0, 0],
    lShoulder: [-2.18, 0, -0.16],
    rShoulder: [-2.18, 0, 0.16],
    lHip: [-0.72, 0, -0.10],
    lKnee: 1.28,
    rHip: [-0.72, 0, 0.10],
    rKnee: 1.28,
  }),

  sn_gb_awal: pose({
    hipPos: [0, 0.60, 0.22],
    torsoRot: [0.35, 0, 0],
    headRot: [0.42, 0, 0],
    lShoulder: [-2.42, 0, -0.24],
    lElbow: [-1.38, 0, 0],
    rShoulder: [-2.42, 0, 0.24],
    rElbow: [-1.38, 0, 0],
    fingerSpread: 0.65,
    lHip: [-0.95, 0, -0.10],
    lKnee: 1.48,
    rHip: [-0.95, 0, 0.10],
    rKnee: 1.48,
  }),
  sn_gb_kontak: pose({
    hipPos: [0, 0.44, -0.02],
    hipRot: [-Math.PI * 0.96, 0, 0],
    torsoRot: [0.58, 0, 0],
    headRot: [0.45, 0, 0],
    lShoulder: [-2.68, 0, -0.28],
    lElbow: [-0.85, 0, 0],
    rShoulder: [-2.68, 0, 0.28],
    rElbow: [-0.85, 0, 0],
    lHip: [-1.62, 0, -0.08],
    lKnee: 1.95,
    rHip: [-1.62, 0, 0.08],
    rKnee: 1.95,
  }),
  sn_gb_akhir: pose({
    hipPos: [0, 0.78, -0.26],
    torsoRot: [0.16, 0, 0],
    lShoulder: [-1.52, 0, -0.18],
    rShoulder: [-1.52, 0, 0.18],
    lHip: [-0.36, 0, -0.10],
    lKnee: 0.52,
    rHip: [-0.36, 0, 0.10],
    rKnee: 0.52,
  }),

  sn_sl_awal: pose({
    hipPos: [0, 0.20, 0],
    hipRot: [-Math.PI / 2, 0, 0],
    torsoRot: [0.12, 0, 0],
    lShoulder: [0.22, 0, -0.35],
    rShoulder: [0.22, 0, 0.35],
    lHip: [-0.08, 0, -0.08],
    lKnee: 0.06,
    rHip: [-0.08, 0, 0.08],
    rKnee: 0.06,
  }),
  sn_sl_kontak: pose({
    hipPos: [0, 0.78, -0.06],
    hipRot: [-Math.PI * 0.88, 0, 0],
    torsoRot: [0.28, 0, 0],
    headRot: [0.18, 0, 0],
    lShoulder: [0.42, 0, -0.28],
    lElbow: [-1.22, 0, 0],
    rShoulder: [0.42, 0, 0.28],
    rElbow: [-1.22, 0, 0],
    lHip: [-0.14, 0, -0.06],
    lKnee: 0.06,
    rHip: [-0.14, 0, 0.06],
    rKnee: 0.06,
  }),
  sn_sl_akhir: pose({
    hipPos: [0, 0.82, -0.04],
    hipRot: [-Math.PI * 0.96, 0, 0],
    torsoRot: [0.12, 0, 0],
    lShoulder: [0.28, 0, -0.24],
    lElbow: [-1.28, 0, 0],
    rShoulder: [0.28, 0, 0.24],
    rElbow: [-1.28, 0, 0],
    lHip: [-0.08, 0, -0.04],
    lKnee: 0.04,
    rHip: [-0.08, 0, 0.04],
    rKnee: 0.04,
  }),

  sn_ky_awal: pose({
    hipPos: [0, 0.20, 0],
    hipRot: [-Math.PI / 2, 0, 0],
    torsoRot: [0, 0, 0],
    lShoulder: [-2.85, 0, -0.22],
    lElbow: [-1.45, 0, 0],
    rShoulder: [-2.85, 0, 0.22],
    rElbow: [-1.45, 0, 0],
    lHip: [-0.95, 0, -0.14],
    lKnee: 1.85,
    rHip: [-0.95, 0, 0.14],
    rKnee: 1.85,
  }),
  sn_ky_kontak: pose({
    hipPos: [0, 0.72, 0],
    hipRot: [-Math.PI * 0.48, 0, 0],
    torsoRot: [-0.72, 0, 0],
    headRot: [-0.42, 0, 0],
    lShoulder: [-2.42, 0, -0.18],
    lElbow: [-0.14, 0, 0],
    rShoulder: [-2.42, 0, 0.18],
    rElbow: [-0.14, 0, 0],
    lHip: [-0.62, 0, -0.14],
    lKnee: 1.05,
    rHip: [-0.62, 0, 0.14],
    rKnee: 1.05,
  }),
  sn_ky_akhir: pose({
    hipPos: [0, 0.74, 0],
    hipRot: [-Math.PI * 0.48, 0, 0],
    torsoRot: [-0.76, 0, 0],
    headRot: [-0.48, 0, 0],
    lShoulder: [-2.38, 0, -0.18],
    lElbow: [-0.10, 0, 0],
    rShoulder: [-2.38, 0, 0.18],
    rElbow: [-0.10, 0, 0],
    lHip: [-0.58, 0, -0.14],
    lKnee: 0.98,
    rHip: [-0.58, 0, 0.14],
    rKnee: 0.98,
  }),

  sn_pw_awal: pose({
    hipPos: [0, 0.86, 0],
    torsoRot: [0.05, 0, 0],
    lShoulder: [-1.45, 0, -1.35],
    rShoulder: [-1.45, 0, 1.35],
    fingerSpread: 0.45,
    lHip: [-0.04, 0, -0.06],
    lKnee: 0.06,
    rHip: [0.22, 0, 0.06],
    rKnee: 0.12,
  }),
  sn_pw_kontak: pose({
    hipPos: [0, 0.85, 0],
    torsoRot: [1.18, 0, 0],
    headRot: [-0.92, 0, 0],
    lShoulder: [-0.28, 0, -1.48],
    rShoulder: [-0.28, 0, 1.48],
    fingerSpread: 0.55,
    lHip: [-1.18, 0, 0],
    lKnee: 0.06,
    rHip: [0.35, 0, 0],
    rKnee: 0.06,
  }),
  sn_pw_akhir: pose({
    hipPos: [0, 0.86, 0],
    torsoRot: [0.04, 0, 0],
    lShoulder: [-1.45, 0, -1.32],
    rShoulder: [-1.45, 0, 1.32],
    lHip: [-0.04, 0, -0.06],
    lKnee: 0.06,
    rHip: [-0.04, 0, 0.06],
    rKnee: 0.06,
  }),

  sn_mr_awal: pose({
    hipPos: [0, 0.86, 0],
    torsoRot: [0, 0, -0.18],
    lShoulder: [-2.68, 0, -0.45],
    rShoulder: [-2.68, 0, 0.45],
    fingerSpread: 0.6,
    lHip: [0, 0, -0.28],
    lKnee: 0.06,
    rHip: [0, 0, 0.28],
    rKnee: 0.06,
  }),
  sn_mr_kontak: pose({
    hipPos: [0, 0.94, 0],
    hipRot: [0, 0, -Math.PI],
    torsoRot: [0, 0, 0],
    lShoulder: [-2.85, 0, -0.28],
    lElbow: [-0.04, 0, 0],
    rShoulder: [-2.85, 0, 0.28],
    rElbow: [-0.04, 0, 0],
    lHip: [0, 0, -0.58],
    lKnee: 0.04,
    rHip: [0, 0, 0.58],
    rKnee: 0.04,
  }),
  sn_mr_akhir: pose({
    hipPos: [0, 0.86, 0.05],
    torsoRot: [0, 0, 0.08],
    lShoulder: [-2.68, 0, -0.45],
    rShoulder: [-2.68, 0, 0.45],
    lHip: [0, 0, -0.28],
    lKnee: 0.06,
    rHip: [0, 0, 0.28],
    rKnee: 0.06,
  }),
};

// ---------- Interpolation & Application ----------

function damp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function dampVec3(out: Vec3, target: Vec3, t: number): void {
  out[0] = damp(out[0], target[0], t);
  out[1] = damp(out[1], target[1], t);
  out[2] = damp(out[2], target[2], t);
}

export function cloneCoachPose(src: CoachPose): CoachPose {
  return {
    ...src,
    hipPos: [...src.hipPos],
    hipRot: [...src.hipRot],
    torsoRot: [...src.torsoRot],
    headRot: [...src.headRot],
    lShoulder: [...src.lShoulder],
    lElbow: [...src.lElbow],
    lWrist: [...src.lWrist],
    rShoulder: [...src.rShoulder],
    rElbow: [...src.rElbow],
    rWrist: [...src.rWrist],
    lHip: [...src.lHip],
    lAnkle: [...src.lAnkle],
    rHip: [...src.rHip],
    rAnkle: [...src.rAnkle],
    ballOffset: src.ballOffset ? [...src.ballOffset] : [0, 1.4, 0.4],
  };
}

export function blendCoachPose(cur: CoachPose, target: CoachPose, alpha: number): void {
  const t = Math.min(1, Math.max(0, alpha));
  dampVec3(cur.hipPos, target.hipPos, t);
  dampVec3(cur.hipRot, target.hipRot, t);
  dampVec3(cur.torsoRot, target.torsoRot, t);
  dampVec3(cur.headRot, target.headRot, t);
  dampVec3(cur.lShoulder, target.lShoulder, t);
  dampVec3(cur.lElbow, target.lElbow, t);
  dampVec3(cur.lWrist, target.lWrist, t);
  dampVec3(cur.rShoulder, target.rShoulder, t);
  dampVec3(cur.rElbow, target.rElbow, t);
  dampVec3(cur.rWrist, target.rWrist, t);
  cur.fingerCurl = damp(cur.fingerCurl, target.fingerCurl, t);
  cur.fingerSpread = damp(cur.fingerSpread, target.fingerSpread, t);
  dampVec3(cur.lHip, target.lHip, t);
  cur.lKnee = damp(cur.lKnee, target.lKnee, t);
  dampVec3(cur.lAnkle, target.lAnkle, t);
  dampVec3(cur.rHip, target.rHip, t);
  cur.rKnee = damp(cur.rKnee, target.rKnee, t);
  dampVec3(cur.rAnkle, target.rAnkle, t);
  if (cur.ballOffset && target.ballOffset) {
    dampVec3(cur.ballOffset, target.ballOffset, t);
  }
}

// Preallocated zero-GC vectors for exact world-space ball/shuttlecock attachment
const _wA = new THREE.Vector3();
const _wB = new THREE.Vector3();
const _wMid = new THREE.Vector3();
const _wNorm = new THREE.Vector3();
const _wQuat = new THREE.Quaternion();
const _wUp = new THREE.Vector3(0, 1, 0);
const _wFwd = new THREE.Vector3(0, 0, 1);
const _shuttleLocalCork = new THREE.Vector3(0, -1, 0);
const _shuttleVel = new THREE.Vector3();
// Exact bottom-surface extreme points of each shoe in ankle-local coordinates (sole bottom = -0.074)
const SHOE_PROBE_POINTS = [
  new THREE.Vector3(-0.061, -0.074, -0.081),
  new THREE.Vector3(0.061, -0.074, -0.081),
  new THREE.Vector3(-0.061, -0.074, 0.177),
  new THREE.Vector3(0.061, -0.074, 0.177),
  new THREE.Vector3(0, -0.056, 0.210),
  new THREE.Vector3(0, -0.018, 0.2105),
];

function easeInOutSine(x: number): number {
  const c = Math.min(1, Math.max(0, x));
  return -(Math.cos(Math.PI * c) - 1) * 0.5;
}

function easeOutCubic(x: number): number {
  const c = Math.min(1, Math.max(0, x));
  return 1 - Math.pow(1 - c, 3);
}

export type PeragaSlideMotionMode = 'awal' | 'depan' | 'key' | 'kontak' | 'akhir' | 'tempo';

function applyDynamicApproach(
  out: CoachPose,
  poseKey: PeragaPoseKey,
  phaseProgress: number,
  elapsedSec: number,
  slideMode?: PeragaSlideMotionMode,
): void {
  const t = Math.min(1, Math.max(0, phaseProgress));
  const softPulse = Math.sin(elapsedSec * 3.1);
  const readyBounce = Math.sin(elapsedSec * 3.8) * 0.018;

  // --- VOLLEYBALL: PASSING ATAS ---
  if (poseKey === 'voli_pa_awal') {
    out.hipPos[1] += readyBounce;
    out.lKnee += -readyBounce * 2.2;
    out.rKnee += -readyBounce * 2.2;
    out.lShoulder[0] += softPulse * 0.04;
    out.rShoulder[0] += softPulse * 0.04;
    out.torsoRot[0] += softPulse * 0.02;
    return;
  }
  if (poseKey === 'voli_pa_kontak') {
    // Fluid cushion dip -> upward push with elbows extending gently
    const push = t < 0.25 ? -Math.sin((t / 0.25) * Math.PI * 0.5) * 0.45 : easeOutCubic((t - 0.25) / 0.75);
    out.hipPos[1] += push * 0.06;
    out.lKnee += -push * 0.24;
    out.rKnee += -push * 0.22;
    out.lShoulder[0] += -push * 0.14;
    out.rShoulder[0] += -push * 0.14;
    out.lElbow[0] += push * 0.24;
    out.rElbow[0] += push * 0.24;
    return;
  }
  if (poseKey === 'voli_pa_akhir') {
    const ext = Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.65);
    out.hipPos[1] += ext * 0.04;
    out.lAnkle[0] += ext * 0.12;
    out.rAnkle[0] += ext * 0.14;
    return;
  }

  // --- VOLLEYBALL: PASSING BAWAH & DIG ---
  if (poseKey === 'voli_pb_awal' || poseKey === 'voli_dig_awal') {
    const sway = Math.sin(elapsedSec * 2.2) * 0.025;
    out.hipPos[0] += sway;
    out.hipPos[1] += readyBounce;
    out.lKnee += -readyBounce * 2.5;
    out.rKnee += -readyBounce * 2.5;
    out.lShoulder[0] += softPulse * 0.045;
    out.rShoulder[0] += softPulse * 0.045;
    return;
  }
  if (poseKey === 'voli_pb_kontak') {
    const swing = easeInOutSine(Math.min(1, t * 1.35));
    out.hipPos[1] += (swing - 0.35) * 0.06;
    out.lShoulder[0] += (swing - 0.35) * -0.22;
    out.rShoulder[0] += (swing - 0.35) * -0.22;
    out.lKnee += (0.35 - swing) * 0.26;
    out.rKnee += (0.35 - swing) * 0.24;
    return;
  }
  if (poseKey === 'voli_dig_kontak') {
    // Absorb hard spike with tiny downward cushion then lift toward Tosser
    const cushion = Math.sin(Math.min(1, t * 1.2) * Math.PI);
    out.hipPos[1] -= cushion * 0.035;
    out.lKnee += cushion * 0.18;
    out.rKnee += cushion * 0.18;
    out.lShoulder[0] -= cushion * 0.08;
    out.rShoulder[0] -= cushion * 0.08;
    return;
  }
  if (poseKey === 'voli_pb_akhir' || poseKey === 'voli_dig_akhir') {
    const lift = Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.72);
    out.hipPos[1] += lift * 0.03;
    out.lShoulder[0] -= lift * 0.08;
    out.rShoulder[0] -= lift * 0.08;
    return;
  }

  // --- VOLLEYBALL: SERVIS BAWAH ---
  if (poseKey === 'voli_sb_awal') {
    const wind = Math.sin(elapsedSec * 2.6);
    out.rShoulder[0] += wind * 0.18;
    out.torsoRot[1] += wind * -0.05;
    out.lShoulder[0] += Math.sin(elapsedSec * 2.6 + 0.5) * 0.04;
    out.hipPos[1] += readyBounce * 0.65;
    return;
  }
  if (poseKey === 'voli_sb_kontak') {
    const k = easeInOutSine(Math.min(1, t * 1.6));
    out.rShoulder[0] = THREE.MathUtils.lerp(0.68, -1.04, k);
    out.lShoulder[0] = THREE.MathUtils.lerp(-1.18, -1.42, k);
    out.torsoRot[1] = THREE.MathUtils.lerp(-0.18, 0.10, k);
    out.hipPos[1] = THREE.MathUtils.lerp(0.78, 0.85, k);
    return;
  }
  if (poseKey === 'voli_sb_akhir') {
    const k = easeOutCubic(Math.min(1, t * 1.25));
    out.rShoulder[0] = THREE.MathUtils.lerp(-1.28, -1.94, k);
    out.hipPos[2] = THREE.MathUtils.lerp(0.0, 0.08, k);
    return;
  }

  // --- VOLLEYBALL: SERVIS ATAS ---
  if (poseKey === 'voli_sa_awal') {
    if (slideMode === 'key') {
      // Close-up: open right palm clearly visible in front of camera demonstrating wrist snap!
      const flick = Math.sin(elapsedSec * 3.4);
      out.hipPos[0] = 0;
      out.hipPos[1] = 0.85;
      out.hipPos[2] = 0;
      out.torsoRot[0] = 0.04;
      out.torsoRot[1] = 0.0;
      out.lShoulder[0] = -0.35;
      out.lShoulder[2] = -0.18;
      out.lElbow[0] = -0.45;
      out.rShoulder[0] = -1.68;
      out.rShoulder[1] = 0.0;
      out.rShoulder[2] = -0.12;
      out.rElbow[0] = -0.95;
      out.rWrist[0] = -0.15 + flick * 0.38;
      out.rWrist[1] = Math.PI;
      out.fingerCurl = 0.05;
      out.fingerSpread = 0.62;
      return;
    }
    if (slideMode === 'depan') {
      // Tampak Depan: left arm raises straight upward tossing the ball, right palm open facing ball!
      const toss = easeInOutSine(0.5 + 0.5 * Math.sin(elapsedSec * 2.1));
      out.lShoulder[0] = THREE.MathUtils.lerp(-1.28, -2.36, toss);
      out.lElbow[0] = THREE.MathUtils.lerp(-0.42, -0.10, toss);
      out.torsoRot[0] = THREE.MathUtils.lerp(-0.04, -0.16, toss);
      out.torsoRot[1] = -0.28;
      out.headRot[0] = THREE.MathUtils.lerp(-0.16, -0.38, toss);
      out.rShoulder[0] = -2.08;
      out.rShoulder[1] = -0.24;
      out.rShoulder[2] = 0.72;
      out.rElbow[0] = -1.16;
      out.rWrist[0] = -0.18;
      out.rWrist[1] = Math.PI;
      return;
    }
    // Sikap Awal: calm left-hand ball cradle bounce + right arm poised behind ear
    out.hipPos[1] += readyBounce * 0.7;
    out.lShoulder[0] += softPulse * 0.05;
    out.rShoulder[0] += -softPulse * 0.04;
    out.torsoRot[1] += softPulse * 0.025;
    return;
  }
  if (poseKey === 'voli_sa_kontak') {
    // Smooth 3-beat serve motion: 0-0.38 coil & toss-drop -> 0.38-0.62 whip strike -> 0.62-1.0 wrist snap hold!
    if (t < 0.38) {
      const k = easeInOutSine(t / 0.38);
      out.hipPos[1] = THREE.MathUtils.lerp(0.83, 0.87, k);
      out.torsoRot[0] = THREE.MathUtils.lerp(-0.14, -0.06, k);
      out.torsoRot[1] = THREE.MathUtils.lerp(-0.28, -0.14, k);
      out.headRot[0] = -0.38;
      out.lShoulder[0] = THREE.MathUtils.lerp(-1.95, -0.68, k);
      out.lElbow[0] = THREE.MathUtils.lerp(-0.22, -0.78, k);
      out.rShoulder[0] = THREE.MathUtils.lerp(-2.06, -2.32, k);
      out.rShoulder[1] = THREE.MathUtils.lerp(-0.26, -0.16, k);
      out.rShoulder[2] = THREE.MathUtils.lerp(0.74, 0.42, k);
      out.rElbow[0] = THREE.MathUtils.lerp(-1.26, -0.78, k);
      out.rWrist[0] = -0.22;
      out.rWrist[1] = Math.PI;
    } else if (t < 0.62) {
      const k = easeOutCubic((t - 0.38) / 0.24);
      out.hipPos[1] = THREE.MathUtils.lerp(0.87, 0.90, k);
      out.torsoRot[0] = THREE.MathUtils.lerp(-0.06, 0.04, k);
      out.torsoRot[1] = THREE.MathUtils.lerp(-0.14, 0.10, k);
      out.headRot[0] = -0.38;
      out.lShoulder[0] = THREE.MathUtils.lerp(-0.68, -0.44, k);
      out.lElbow[0] = THREE.MathUtils.lerp(-0.78, -0.92, k);
      out.rShoulder[0] = THREE.MathUtils.lerp(-2.32, -2.96, k);
      out.rShoulder[1] = THREE.MathUtils.lerp(-0.16, -0.02, k);
      out.rShoulder[2] = THREE.MathUtils.lerp(0.42, 0.05, k);
      out.rElbow[0] = THREE.MathUtils.lerp(-0.78, -0.06, k);
      // Keep open palm vertical facing straight FORWARD (+Z) against the back-center of the ball!
      out.rWrist[0] = THREE.MathUtils.lerp(-0.24, -0.14, k);
      out.rWrist[1] = Math.PI;
    } else {
      const k = easeOutCubic((t - 0.62) / 0.38);
      out.hipPos[1] = 0.90;
      out.torsoRot[0] = THREE.MathUtils.lerp(0.04, 0.06, k);
      out.torsoRot[1] = THREE.MathUtils.lerp(0.10, 0.14, k);
      out.rShoulder[0] = -2.96;
      out.rShoulder[2] = 0.05;
      out.rElbow[0] = -0.06;
      // Gentle firm drive forward without bending over the top of the ball!
      out.rWrist[0] = THREE.MathUtils.lerp(-0.14, -0.04, k);
      out.rWrist[1] = Math.PI;
    }
    return;
  }
  if (poseKey === 'voli_sa_akhir') {
    const k = easeOutCubic(Math.min(1, t * 1.2));
    out.rShoulder[0] = THREE.MathUtils.lerp(-1.45, -0.78, k);
    out.torsoRot[0] = THREE.MathUtils.lerp(0.12, 0.24, k);
    out.hipPos[2] = THREE.MathUtils.lerp(0.02, 0.10, k);
    return;
  }

  // --- VOLLEYBALL: BLOCK NET ---
  if (poseKey === 'voli_blk_awal') {
    out.hipPos[1] += readyBounce * 1.1;
    out.lKnee += -readyBounce * 2.6;
    out.rKnee += -readyBounce * 2.6;
    out.lShoulder[0] += softPulse * 0.04;
    out.rShoulder[0] += softPulse * 0.04;
    return;
  }
  if (poseKey === 'voli_blk_kontak') {
    const air = t < 0.22 ? easeOutCubic(t / 0.22) : 1 - easeInOutSine(Math.max(0, (t - 0.78) / 0.22)) * 0.25;
    out.hipPos[1] = THREE.MathUtils.lerp(0.76, 1.24, air);
    out.lKnee = THREE.MathUtils.lerp(0.68, 0.14, air);
    out.rKnee = THREE.MathUtils.lerp(0.68, 0.14, air);
    out.lWrist[0] = THREE.MathUtils.lerp(-0.04, -0.26, air);
    out.rWrist[0] = THREE.MathUtils.lerp(-0.04, -0.26, air);
    return;
  }
  if (poseKey === 'voli_blk_akhir') {
    const land = t < 0.45 ? easeOutCubic(t / 0.45) : 1 - easeInOutSine((t - 0.45) / 0.55) * 0.4;
    out.hipPos[1] = THREE.MathUtils.lerp(0.96, 0.70, land);
    out.lKnee = THREE.MathUtils.lerp(0.32, 0.96, land);
    out.rKnee = THREE.MathUtils.lerp(0.32, 0.96, land);
    return;
  }

  // --- VOLLEYBALL: SMASH / SPIKE ---
  if (poseKey === 'voli_sm_awal') {
    if (slideMode === 'key') {
      // Close-up: centered coach demonstrating open palm downward wrist snap ("Lecutan Tangan Smash")!
      const snap = 0.5 + 0.5 * Math.sin(elapsedSec * 3.8);
      out.hipPos[0] = 0;
      out.hipPos[1] = 0.85;
      out.hipPos[2] = 0;
      out.torsoRot[0] = 0.04;
      out.torsoRot[1] = 0.0;
      out.lShoulder[0] = -0.35;
      out.lShoulder[2] = -0.18;
      out.lElbow[0] = -0.45;
      out.rShoulder[0] = -1.78;
      out.rShoulder[1] = 0.0;
      out.rShoulder[2] = -0.10;
      out.rElbow[0] = -0.88;
      out.rWrist[0] = THREE.MathUtils.lerp(-0.28, 0.82, easeOutCubic(snap));
      out.rWrist[1] = Math.PI;
      out.fingerCurl = THREE.MathUtils.lerp(0.06, 0.34, snap);
      out.fingerSpread = 0.65;
      return;
    }
    if (slideMode === 'depan') {
      // Tampak Depan: matches narration "Tangan kiri membidik posisi bola, siku kanan ditarik tinggi ke belakang kepala"!
      const hover = Math.sin(elapsedSec * 2.8) * 0.035;
      out.hipPos[0] = 0;
      out.hipPos[1] = 1.12 + hover;
      out.hipPos[2] = 0.0;
      out.torsoRot[0] = -0.14;
      out.torsoRot[1] = -0.34;
      out.headRot[0] = -0.32;
      out.headRot[1] = 0.24;
      // Left arm straight high forward AIMING squarely at the ball!
      out.lShoulder[0] = -2.38 + hover * 0.6;
      out.lShoulder[1] = 0.04;
      out.lShoulder[2] = -0.08;
      out.lElbow[0] = -0.10;
      out.lWrist[0] = 0.0;
      // Right elbow cocked high behind head, open palm ready to strike!
      out.rShoulder[0] = -2.14;
      out.rShoulder[1] = -0.22;
      out.rShoulder[2] = 0.86;
      out.rElbow[0] = -1.32;
      out.rWrist[0] = -0.24;
      out.rWrist[1] = Math.PI;
      // Athletic airborne knee tuck
      out.lHip[0] = 0.16;
      out.lKnee = 0.66;
      out.rHip[0] = 0.22;
      out.rKnee = 0.78;
      return;
    }

    // Authentic fluid 3-step Volleyball Smash approach:
    // 0.00-0.33: Step 1 (Left forward stride)
    // 0.33-0.68: Step 2 (Right long driving stride + double-arm backswing)
    // 0.68-1.00: Step 3 (Two-foot closing plant, deep coil ready to explode up!)
    if (t < 0.33) {
      const k = easeInOutSine(t / 0.33);
      const swing = Math.sin(k * Math.PI);
      out.hipPos[2] = THREE.MathUtils.lerp(-0.62, -0.34, k);
      out.hipPos[1] = 0.84 + swing * 0.045;
      out.torsoRot[0] = THREE.MathUtils.lerp(0.12, 0.20, k);
      out.lHip[0] = -0.60 * k;
      out.lKnee = 0.42 + swing * 0.34;
      out.rHip[0] = 0.38 * k;
      out.rKnee = 0.24 + swing * 0.20;
      out.lShoulder[0] = THREE.MathUtils.lerp(-0.48, -0.10, k);
      out.rShoulder[0] = THREE.MathUtils.lerp(-0.48, -0.10, k);
      out.lElbow[0] = -0.32;
      out.rElbow[0] = -0.32;
    } else if (t < 0.68) {
      const k = easeInOutSine((t - 0.33) / 0.35);
      const swing = Math.sin(k * Math.PI);
      out.hipPos[2] = THREE.MathUtils.lerp(-0.34, 0.0, k);
      out.hipPos[1] = THREE.MathUtils.lerp(0.84, 0.72, k) + swing * 0.055;
      out.torsoRot[0] = THREE.MathUtils.lerp(0.20, 0.38, k);
      out.lHip[0] = THREE.MathUtils.lerp(-0.60, 0.36, k);
      out.lKnee = THREE.MathUtils.lerp(0.46, 0.32, k) + swing * 0.24;
      out.rHip[0] = THREE.MathUtils.lerp(0.38, -0.78, k);
      out.rKnee = THREE.MathUtils.lerp(0.26, 0.86, k);
      // Iconic double-arm backswing!
      out.lShoulder[0] = THREE.MathUtils.lerp(-0.10, 0.96, k);
      out.rShoulder[0] = THREE.MathUtils.lerp(-0.10, 0.96, k);
      out.lElbow[0] = -0.16;
      out.rElbow[0] = -0.16;
    } else {
      const k = easeInOutSine((t - 0.68) / 0.32);
      out.hipPos[2] = THREE.MathUtils.lerp(0.0, 0.12, k);
      out.hipPos[1] = THREE.MathUtils.lerp(0.72, 0.66, Math.sin(k * Math.PI * 0.75));
      out.torsoRot[0] = THREE.MathUtils.lerp(0.38, 0.42, k);
      out.headRot[0] = -0.36;
      out.lHip[0] = -0.68;
      out.lKnee = 1.08;
      out.rHip[0] = -0.60;
      out.rKnee = 0.98;
      // Arms coil then begin explosive drive upward toward jump!
      out.lShoulder[0] = THREE.MathUtils.lerp(0.96, -0.25, k);
      out.rShoulder[0] = THREE.MathUtils.lerp(0.96, -0.25, k);
      out.lElbow[0] = -0.28;
      out.rElbow[0] = -0.28;
    }
    return;
  }

  if (poseKey === 'voli_sm_kontak') {
    // True explosive Jump + Left-Hand Aim + Torso Whip + High Wrist-Snap Spike!
    // 0.00-0.42: Vertical jump takeoff + LEFT HAND AIMS straight up at ball + right elbow cocks high!
    // 0.42-0.66: Explosive whip — left arm pulls down to ribs, torso twists, right arm snaps straight to peak!
    // 0.66-1.00: Peak contact hold + crisp downward wrist snap driving the spike!
    if (t < 0.42) {
      const k = easeOutCubic(t / 0.42);
      out.hipPos[1] = THREE.MathUtils.lerp(0.70, 1.24, k);
      out.hipPos[2] = THREE.MathUtils.lerp(-0.04, 0.02, k);
      out.torsoRot[0] = THREE.MathUtils.lerp(0.24, -0.20, k);
      out.torsoRot[1] = THREE.MathUtils.lerp(0.0, -0.34, k);
      out.headRot[0] = -0.36;
      out.headRot[1] = THREE.MathUtils.lerp(0, 0.24, k);
      // LEFT ARM shoots straight up forward AIMING squarely at the volleyball!
      out.lShoulder[0] = THREE.MathUtils.lerp(0.22, -2.42, k);
      out.lShoulder[1] = 0.04;
      out.lShoulder[2] = -0.08;
      out.lElbow[0] = THREE.MathUtils.lerp(-0.35, -0.08, k);
      // Right arm drives up into high bow-and-arrow cock behind ear!
      out.rShoulder[0] = THREE.MathUtils.lerp(0.22, -2.16, k);
      out.rShoulder[1] = -0.24;
      out.rShoulder[2] = THREE.MathUtils.lerp(0.18, 0.86, k);
      out.rElbow[0] = THREE.MathUtils.lerp(-0.35, -1.36, k);
      out.rWrist[0] = -0.26;
      out.rWrist[1] = Math.PI;
      // Athletic leg tuck in midair
      out.lHip[0] = THREE.MathUtils.lerp(-0.42, 0.20, k);
      out.lKnee = THREE.MathUtils.lerp(0.92, 0.72, k);
      out.rHip[0] = THREE.MathUtils.lerp(-0.38, 0.26, k);
      out.rKnee = THREE.MathUtils.lerp(0.86, 0.82, k);
    } else if (t < 0.66) {
      const k = easeOutCubic((t - 0.42) / 0.24);
      out.hipPos[1] = 1.24;
      out.hipPos[2] = THREE.MathUtils.lerp(0.02, 0.06, k);
      // Whip torso forward & snap shoulders!
      out.torsoRot[0] = THREE.MathUtils.lerp(-0.20, 0.08, k);
      out.torsoRot[1] = THREE.MathUtils.lerp(-0.34, 0.12, k);
      out.headRot[0] = -0.34;
      out.headRot[1] = THREE.MathUtils.lerp(0.24, -0.10, k);
      // Left arm whips sharply DOWN to ribs to generate rotational spike power!
      out.lShoulder[0] = THREE.MathUtils.lerp(-2.42, -0.48, k);
      out.lShoulder[2] = THREE.MathUtils.lerp(-0.08, -0.26, k);
      out.lElbow[0] = THREE.MathUtils.lerp(-0.08, -1.16, k);
      // Right arm snaps straight UP to highest reach facing forward-down ~16 deg (upper-back!)
      out.rShoulder[0] = THREE.MathUtils.lerp(-2.16, -2.94, k);
      out.rShoulder[1] = THREE.MathUtils.lerp(-0.24, -0.02, k);
      out.rShoulder[2] = THREE.MathUtils.lerp(0.86, 0.05, k);
      out.rElbow[0] = THREE.MathUtils.lerp(-1.36, -0.04, k);
      out.rWrist[0] = THREE.MathUtils.lerp(-0.26, -0.02, k);
      out.rWrist[1] = Math.PI;
      // Legs drive forward slightly into pike position!
      out.lHip[0] = THREE.MathUtils.lerp(0.20, -0.14, k);
      out.lKnee = THREE.MathUtils.lerp(0.72, 0.42, k);
      out.rHip[0] = THREE.MathUtils.lerp(0.26, -0.10, k);
      out.rKnee = THREE.MathUtils.lerp(0.82, 0.48, k);
    } else {
      const k = easeOutCubic((t - 0.66) / 0.34);
      out.hipPos[1] = THREE.MathUtils.lerp(1.24, 1.20, k);
      out.hipPos[2] = 0.06;
      out.torsoRot[0] = THREE.MathUtils.lerp(0.08, 0.12, k);
      out.torsoRot[1] = THREE.MathUtils.lerp(0.12, 0.16, k);
      out.lShoulder[0] = -0.48;
      out.lShoulder[2] = -0.26;
      out.lElbow[0] = -1.16;
      out.rShoulder[0] = -2.94;
      out.rShoulder[2] = 0.05;
      out.rElbow[0] = -0.04;
      // Controlled ~15-24 deg wrist snap hitting upper-back of ball (NEVER flat on top pole!)
      out.rWrist[0] = THREE.MathUtils.lerp(-0.02, 0.18, k);
      out.rWrist[1] = Math.PI;
      out.lHip[0] = -0.14;
      out.lKnee = 0.42;
      out.rHip[0] = -0.10;
      out.rKnee = 0.48;
    }
    return;
  }

  if (poseKey === 'voli_sm_akhir') {
    // Fluid descent into soft two-foot bent-knee landing cushion!
    const descend = Math.min(1, t * 2.2);
    const k = easeOutCubic(descend);
    const rebound = t > 0.48 ? Math.sin(Math.min(1, (t - 0.48) / 0.52) * Math.PI * 0.65) : 0;
    out.hipPos[1] = THREE.MathUtils.lerp(1.06, 0.68, k) + rebound * 0.06;
    out.hipPos[2] = THREE.MathUtils.lerp(0.06, 0.14, k);
    out.torsoRot[0] = THREE.MathUtils.lerp(0.22, 0.36, k) - rebound * 0.08;
    out.lKnee = THREE.MathUtils.lerp(0.42, 1.04, k) - rebound * 0.22;
    out.rKnee = THREE.MathUtils.lerp(0.44, 0.98, k) - rebound * 0.20;
    out.rShoulder[0] = THREE.MathUtils.lerp(-1.35, -0.68, k);
    return;
  }

  if (poseKey === 'sb_shoot_awal') {
    if (slideMode === 'key') {
      // Close-up: plant foot flat on ground; kicking foot lifted cleanly with yellow laces fully visible!
      out.hipPos[0] = 0;
      out.hipPos[1] = 0.85;
      out.hipPos[2] = 0.02;
      out.torsoRot[0] = 0.24;
      out.lHip[0] = -0.18;
      out.lKnee = 0.28;
      out.lAnkle[0] = -0.10;
      out.rHip[0] = -0.26;
      out.rKnee = 0.62;
      out.rAnkle[0] = 0.56;
      return;
    }
    const pulse = Math.sin(elapsedSec * 2.6) * 0.02;
    out.hipPos[1] += pulse * 0.4;
    out.torsoRot[0] += pulse * 0.5;
    out.rHip[0] += Math.sin(elapsedSec * 2.6) * 0.08;
    return;
  }

  if (poseKey === 'sb_shoot_kontak') {
    // Crisp forward whip from high-cocked reference photo pose right through the ball!
    const swing = easeOutCubic(Math.min(1, t * 1.45));
    out.torsoRot[0] = THREE.MathUtils.lerp(0.22, 0.28, swing);
    out.torsoRot[1] = THREE.MathUtils.lerp(-0.20, 0.10, swing);
    out.torsoRot[2] = THREE.MathUtils.lerp(0.18, 0.14, swing);
    out.hipPos[1] = THREE.MathUtils.lerp(0.85, 0.84, swing);
    out.hipPos[2] = THREE.MathUtils.lerp(-0.02, 0.03, swing);
    out.rHip[0] = THREE.MathUtils.lerp(0.62, -0.24, swing);
    out.rHip[2] = THREE.MathUtils.lerp(0.18, 0.08, swing);
    out.rKnee = THREE.MathUtils.lerp(1.82, 0.34, swing);
    out.rAnkle[0] = THREE.MathUtils.lerp(0.58, 0.58, swing);
    return;
  }

  if (poseKey === 'sb_shoot_akhir') {
    const k = easeOutCubic(Math.min(1, t * 1.3));
    out.hipPos[2] = THREE.MathUtils.lerp(0.04, 0.14, k);
    out.torsoRot[0] = THREE.MathUtils.lerp(0.24, 0.16, k);
    out.torsoRot[2] = THREE.MathUtils.lerp(0.14, 0.10, k);
    out.rHip[0] = THREE.MathUtils.lerp(-0.34, -0.86, k);
    out.rAnkle[0] = 0.56;
    return;
  }

  if (poseKey === 'sb_drib_awal') {
    const cyc = elapsedSec * 5.2;
    const s = Math.sin(cyc);
    out.hipPos[2] = THREE.MathUtils.lerp(-0.26, 0.08, t);
    out.hipPos[1] = 0.80 + Math.abs(Math.cos(cyc)) * 0.03;
    out.lHip[0] = -0.18 + s * 0.48;
    out.lKnee = 0.42 + Math.max(0, -s) * 0.48;
    out.rHip[0] = -0.18 - s * 0.48;
    out.rKnee = 0.42 + Math.max(0, s) * 0.48;
    return;
  }

  // --- BASKETBALL: CHEST PASS (flat chest-level push) ---
  if (poseKey === 'bk_chest_awal') {
    out.hipPos[1] += readyBounce * 0.5;
    out.lKnee += -readyBounce * 1.4;
    out.rKnee += -readyBounce * 1.4;
    return;
  }
  if (poseKey === 'bk_chest_kontak') {
    const k = easeOutCubic(Math.min(1, t * 1.45));
    out.hipPos[2] = THREE.MathUtils.lerp(0, 0.06, k);
    out.lShoulder[0] = THREE.MathUtils.lerp(-0.78, -1.58, k);
    out.lShoulder[2] = THREE.MathUtils.lerp(-0.16, 0.12, k);
    out.lElbow[0] = THREE.MathUtils.lerp(-1.28, -0.08, k);
    out.lElbow[2] = THREE.MathUtils.lerp(0.28, 0, k);
    out.lWrist[0] = THREE.MathUtils.lerp(0.0, 1.38, k);
    out.lWrist[1] = THREE.MathUtils.lerp(1.40, 0, k);
    out.lWrist[2] = THREE.MathUtils.lerp(0, -0.65, k);
    out.rShoulder[0] = THREE.MathUtils.lerp(-0.78, -1.58, k);
    out.rShoulder[2] = THREE.MathUtils.lerp(0.16, -0.12, k);
    out.rElbow[0] = THREE.MathUtils.lerp(-1.28, -0.08, k);
    out.rElbow[2] = THREE.MathUtils.lerp(-0.28, 0, k);
    out.rWrist[0] = THREE.MathUtils.lerp(0.0, 1.38, k);
    out.rWrist[1] = THREE.MathUtils.lerp(-1.40, 0, k);
    out.rWrist[2] = THREE.MathUtils.lerp(0, 0.65, k);
    out.lHip[0] = THREE.MathUtils.lerp(-0.34, -0.44, k);
    out.lKnee = THREE.MathUtils.lerp(0.56, 0.44, k);
    out.rHip[0] = THREE.MathUtils.lerp(-0.14, 0.18, k);
    return;
  }

  // --- BASKETBALL: BOUNCE PASS (angled push downward toward floor) ---
  if (poseKey === 'bk_bounce_awal') {
    out.hipPos[1] += readyBounce * 0.55;
    out.lKnee += -readyBounce * 1.5;
    out.rKnee += -readyBounce * 1.5;
    return;
  }
  if (poseKey === 'bk_bounce_kontak') {
    const k = easeOutCubic(Math.min(1, t * 1.45));
    out.hipPos[1] = THREE.MathUtils.lerp(0.78, 0.75, k);
    out.hipPos[2] = THREE.MathUtils.lerp(0, 0.06, k);
    out.torsoRot[0] = THREE.MathUtils.lerp(0.20, 0.28, k);
    out.lShoulder[0] = THREE.MathUtils.lerp(-0.74, -1.12, k);
    out.lShoulder[2] = THREE.MathUtils.lerp(-0.16, 0.12, k);
    out.lElbow[0] = THREE.MathUtils.lerp(-1.24, -0.08, k);
    out.lElbow[2] = THREE.MathUtils.lerp(0.32, 0, k);
    out.lWrist[0] = THREE.MathUtils.lerp(0, 1.22, k);
    out.lWrist[1] = THREE.MathUtils.lerp(1.40, 0, k);
    out.lWrist[2] = THREE.MathUtils.lerp(0, -0.65, k);
    out.rShoulder[0] = THREE.MathUtils.lerp(-0.74, -1.12, k);
    out.rShoulder[2] = THREE.MathUtils.lerp(0.16, -0.12, k);
    out.rElbow[0] = THREE.MathUtils.lerp(-1.24, -0.08, k);
    out.rElbow[2] = THREE.MathUtils.lerp(-0.32, 0, k);
    out.rWrist[0] = THREE.MathUtils.lerp(0, 1.22, k);
    out.rWrist[1] = THREE.MathUtils.lerp(-1.40, 0, k);
    out.rWrist[2] = THREE.MathUtils.lerp(0, 0.65, k);
    return;
  }

  // --- BASKETBALL: OVERHEAD PASS (high forehead release for parabolic arc) ---
  if (poseKey === 'bk_over_awal') {
    out.hipPos[1] += readyBounce * 0.45;
    out.lShoulder[0] += softPulse * 0.03;
    out.rShoulder[0] += softPulse * 0.03;
    return;
  }
  if (poseKey === 'bk_over_kontak') {
    const k = easeOutCubic(Math.min(1, t * 1.45));
    out.hipPos[2] = THREE.MathUtils.lerp(0, 0.06, k);
    out.torsoRot[0] = THREE.MathUtils.lerp(0.02, 0.12, k);
    out.lShoulder[0] = THREE.MathUtils.lerp(-2.38, -2.18, k);
    out.lShoulder[2] = THREE.MathUtils.lerp(-0.08, 0.11, k);
    out.lElbow[0] = THREE.MathUtils.lerp(-0.64, -0.10, k);
    out.lElbow[2] = THREE.MathUtils.lerp(0.22, 0, k);
    out.lWrist[0] = THREE.MathUtils.lerp(0, 1.08, k);
    out.lWrist[1] = THREE.MathUtils.lerp(1.35, 0, k);
    out.lWrist[2] = THREE.MathUtils.lerp(0, -0.55, k);
    out.rShoulder[0] = THREE.MathUtils.lerp(-2.38, -2.18, k);
    out.rShoulder[2] = THREE.MathUtils.lerp(0.08, -0.11, k);
    out.rElbow[0] = THREE.MathUtils.lerp(-0.64, -0.10, k);
    out.rElbow[2] = THREE.MathUtils.lerp(-0.22, 0, k);
    out.rWrist[0] = THREE.MathUtils.lerp(0, 1.08, k);
    out.rWrist[1] = THREE.MathUtils.lerp(-1.35, 0, k);
    out.rWrist[2] = THREE.MathUtils.lerp(0, 0.55, k);
    return;
  }

  // --- BASKETBALL: DRIBBLE (live rhythmic waist-level bounce push!) ---
  if (poseKey.startsWith('bk_drib_')) {
    if (slideMode === 'key') {
      // Close-up: yellow right fingertips clearly pushing down in front of camera
      const flex = 0.5 + 0.5 * Math.sin(elapsedSec * 5.0);
      out.hipPos[0] = 0;
      out.hipPos[1] = 0.85;
      out.hipPos[2] = 0;
      out.torsoRot[0] = 0.04;
      out.lShoulder[0] = -0.30;
      out.lShoulder[2] = -0.18;
      out.rShoulder[0] = -1.60;
      out.rShoulder[2] = -0.14;
      out.rElbow[0] = -0.85;
      out.rWrist[0] = THREE.MathUtils.lerp(-0.25, 0.58, flex);
      out.fingerCurl = 0.14;
      out.fingerSpread = 0.90;
      return;
    }
    const dribPhase = (elapsedSec * 1.65) % 1;
    // Hand pumps down (0..0.38) as ball pushes to floor, rises gently (0.38..1) absorbing ball return
    const pushDown = Math.sin(dribPhase * Math.PI * 2);
    out.hipPos[1] = 0.74 - pushDown * 0.022;
    out.lKnee = 0.84 + pushDown * 0.08;
    out.rKnee = 0.70 + pushDown * 0.08;
    out.rShoulder[0] = -0.58 + pushDown * 0.14;
    out.rElbow[0] = -0.64 + pushDown * 0.34;
    out.rWrist[0] = pushDown * 0.36;
    return;
  }

  // --- BASKETBALL: BEEF SHOOTING (dip -> straight upward drive -> gooseneck flick) ---
  if (poseKey === 'bk_shoot_awal') {
    if (slideMode === 'key') {
      // Close-up: right shooting hand clearly forward & centered showing palm UP, 90° elbow, fingers loaded back
      const breathS = Math.sin(elapsedSec * 2.8) * 0.08;
      out.hipPos[0] = 0;
      out.hipPos[1] = 0.85;
      out.hipPos[2] = 0;
      out.torsoRot[0] = 0.02;
      out.lShoulder[0] = -0.35;
      out.lShoulder[2] = -0.18;
      out.rShoulder[0] = -1.66;
      out.rShoulder[2] = -0.22;
      out.rElbow[0] = -1.42;
      out.rWrist[0] = -1.48 + breathS;
      out.rWrist[1] = Math.PI;
      out.fingerCurl = 0.12;
      out.fingerSpread = 0.84;
      return;
    }
    out.hipPos[1] += readyBounce * 0.45;
    out.lKnee += -readyBounce * 1.4;
    out.rKnee += -readyBounce * 1.4;
    return;
  }
  if (poseKey === 'bk_shoot_kontak') {
    const k = easeOutCubic(Math.min(1, t * 1.4));
    out.hipPos[1] = THREE.MathUtils.lerp(0.78, 0.90, k);
    out.torsoRot[0] = THREE.MathUtils.lerp(0.0, -0.02, k);
    out.lKnee = THREE.MathUtils.lerp(0.72, 0.10, k);
    out.rKnee = THREE.MathUtils.lerp(0.58, 0.08, k);
    out.lAnkle[0] = THREE.MathUtils.lerp(-0.18, 0.22, k);
    out.rAnkle[0] = THREE.MathUtils.lerp(-0.18, 0.24, k);
    out.rShoulder[0] = THREE.MathUtils.lerp(-2.04, -2.44, k);
    out.rShoulder[2] = THREE.MathUtils.lerp(-0.20, -0.16, k);
    out.rElbow[0] = THREE.MathUtils.lerp(-0.90, -0.12, k);
    out.rWrist[0] = THREE.MathUtils.lerp(-1.22, -0.82, k);
    out.rWrist[1] = Math.PI;
    out.lShoulder[0] = THREE.MathUtils.lerp(-2.42, -2.28, k);
    out.lShoulder[2] = THREE.MathUtils.lerp(0.36, 0.28, k);
    out.lElbow[0] = THREE.MathUtils.lerp(-0.14, -0.34, k);
    return;
  }
  if (poseKey === 'bk_shoot_akhir') {
    // True gooseneck ("leher angsa") flick: wrist snaps forward-down to +1.68 so fingers point INTO the hoop!
    const flick = easeOutCubic(Math.min(1, t * 2.2));
    out.rWrist[0] = THREE.MathUtils.lerp(-0.82, 1.68, flick);
    out.rWrist[1] = Math.PI;
    return;
  }

  // --- BASKETBALL: LAY-UP (2-step gather -> explosive knee-drive jump -> soft landing) ---
  if (poseKey === 'bk_lay_awal') {
    const cyc = elapsedSec * 5.0;
    const s = Math.sin(cyc);
    out.hipPos[2] = THREE.MathUtils.lerp(-0.24, 0.08, t);
    out.hipPos[1] = 0.80 + Math.abs(Math.cos(cyc)) * 0.03;
    out.lHip[0] = -0.18 + s * 0.44;
    out.lKnee = 0.40 + Math.max(0, -s) * 0.46;
    out.rHip[0] = -0.18 - s * 0.44;
    out.rKnee = 0.40 + Math.max(0, s) * 0.46;
    return;
  }
  if (poseKey === 'bk_lay_kontak') {
    const air = easeOutCubic(Math.min(1, t * 1.45));
    out.hipPos[1] = THREE.MathUtils.lerp(0.84, 1.15, air);
    out.hipPos[2] = THREE.MathUtils.lerp(-0.04, 0.08, air);
    out.rHip[0] = THREE.MathUtils.lerp(-0.18, -1.18, air);
    out.rKnee = THREE.MathUtils.lerp(0.42, 1.48, air);
    out.rShoulder[0] = THREE.MathUtils.lerp(-1.12, -2.58, air);
    out.rElbow[0] = THREE.MathUtils.lerp(-0.98, -0.08, air);
    out.rWrist[0] = THREE.MathUtils.lerp(-1.25, -1.15, air);
    out.rWrist[1] = Math.PI;
    return;
  }
  if (poseKey === 'bk_lay_akhir') {
    const descend = easeOutCubic(Math.min(1, t * 2.0));
    out.hipPos[1] = THREE.MathUtils.lerp(1.06, 0.74, descend);
    out.lKnee = THREE.MathUtils.lerp(0.32, 0.88, descend);
    out.rKnee = THREE.MathUtils.lerp(0.55, 0.78, descend);
    return;
  }

  // --- BULU TANGKIS: FULL FRAME-LOCKED SWING, DROP, JUMP & LUNGE CHOREOGRAPHY ---
  const lerp3 = (a: [number, number, number], b: [number, number, number], k: number, dst: [number, number, number]) => {
    dst[0] = THREE.MathUtils.lerp(a[0], b[0], k);
    dst[1] = THREE.MathUtils.lerp(a[1], b[1], k);
    dst[2] = THREE.MathUtils.lerp(a[2], b[2], k);
  };

  if (poseKey === 'bt_sp_awal' || poseKey === 'bt_sl_awal') {
    // Subtle alive ready sway & gentle knee poise while holding shuttlecock in left hand
    const bob = Math.sin(elapsedSec * 3.0) * 0.015;
    out.hipPos[1] += bob;
    out.lKnee += -bob * 1.6;
    out.rKnee += -bob * 1.6;
    out.rShoulder[0] += Math.sin(elapsedSec * 2.2) * 0.03;
    return;
  }
  if (poseKey === 'bt_sp_kontak') {
    // Servis Pendek Backhand: t=0..0.38 drop from left hand & slight load -> t=0.38..0.54 crisp thumb tap -> t=0.54..1.00 short follow-through!
    if (t < 0.38) {
      const k = easeInOutSine(t / 0.38);
      out.hipPos[1] = THREE.MathUtils.lerp(0.84, 0.82, k);
      out.torsoRot[1] = THREE.MathUtils.lerp(-0.04, -0.08, k);
      lerp3([-1.05, -0.30, -0.14], [-0.98, -0.34, -0.15], k, out.rShoulder);
      out.rElbow[0] = THREE.MathUtils.lerp(-0.48, -0.56, k);
      lerp3([1.35, 0.12, 0.06], [1.40, 0.14, 0.06], k, out.rWrist);
      // Left arm steady releasing the shuttlecock
      lerp3([-1.22, 0.44, 0.08], [-1.24, 0.40, 0.06], k, out.lShoulder);
      out.lElbow[0] = THREE.MathUtils.lerp(-0.36, -0.30, k);
    } else if (t < 0.54) {
      const k = easeOutCubic((t - 0.38) / 0.16);
      out.hipPos[1] = THREE.MathUtils.lerp(0.82, 0.85, k);
      out.hipPos[2] = THREE.MathUtils.lerp(0.0, 0.03, k);
      out.torsoRot[1] = THREE.MathUtils.lerp(-0.08, 0.02, k);
      lerp3([-0.98, -0.34, -0.15], [-1.22, -0.22, -0.12], k, out.rShoulder);
      out.rElbow[0] = THREE.MathUtils.lerp(-0.56, -0.32, k);
      lerp3([1.40, 0.14, 0.06], [1.20, 0.10, 0.04], k, out.rWrist);
      lerp3([-1.24, 0.40, 0.06], [-1.06, 0.30, -0.06], k, out.lShoulder);
      out.lElbow[0] = THREE.MathUtils.lerp(-0.30, -0.44, k);
    } else {
      const k = easeInOutSine((t - 0.54) / 0.46);
      out.hipPos[1] = THREE.MathUtils.lerp(0.85, 0.84, k);
      out.hipPos[2] = THREE.MathUtils.lerp(0.03, 0.0, k);
      out.torsoRot[1] = THREE.MathUtils.lerp(0.02, 0.04, k);
      lerp3([-1.22, -0.22, -0.12], [-1.36, -0.18, -0.10], k, out.rShoulder);
      out.rElbow[0] = THREE.MathUtils.lerp(-0.32, -0.30, k);
      lerp3([1.20, 0.10, 0.04], [1.10, 0.08, 0.04], k, out.rWrist);
      lerp3([-1.06, 0.30, -0.06], [-0.74, 0.12, -0.24], k, out.lShoulder);
      out.lElbow[0] = THREE.MathUtils.lerp(-0.44, -0.52, k);
    }
    return;
  }
  if (poseKey === 'bt_sp_akhir') {
    const k = easeOutCubic(Math.min(1, t * 1.6));
    lerp3([-1.22, -0.22, -0.12], [-1.38, -0.16, -0.10], k, out.rShoulder);
    out.rElbow[0] = THREE.MathUtils.lerp(-0.32, -0.28, k);
    out.hipPos[1] = THREE.MathUtils.lerp(0.85, 0.81, Math.sin(t * Math.PI) * 0.4);
    return;
  }

  if (poseKey === 'bt_sl_kontak') {
    // Servis Panjang Forehand: t=0..0.38 backswing + left-hand drop -> t=0.38..0.56 fast whip strike -> t=0.56..1.00 sweep over LEFT shoulder!
    if (t < 0.38) {
      const k = easeInOutSine(t / 0.38);
      out.hipPos[1] = THREE.MathUtils.lerp(0.83, 0.80, k);
      lerp3([0.10, -0.30, 0], [0.12, -0.36, 0], k, out.torsoRot);
      lerp3([0.68, -0.10, 0.22], [0.84, -0.12, 0.24], k, out.rShoulder);
      out.rElbow[0] = THREE.MathUtils.lerp(-0.32, -0.36, k);
      out.rWrist[0] = THREE.MathUtils.lerp(0.18, 0.26, k);
      lerp3([-1.25, 0.36, 0.08], [-1.28, 0.34, 0.08], k, out.lShoulder);
      out.lElbow[0] = -0.22;
    } else if (t < 0.56) {
      const k = easeOutCubic((t - 0.38) / 0.18);
      out.hipPos[1] = THREE.MathUtils.lerp(0.80, 0.84, k);
      lerp3([0.12, -0.36, 0], [0.08, 0.08, 0], k, out.torsoRot);
      lerp3([0.84, -0.12, 0.24], [-0.90, -0.06, 0.08], k, out.rShoulder);
      out.rElbow[0] = THREE.MathUtils.lerp(-0.36, -0.12, k);
      out.rWrist[0] = THREE.MathUtils.lerp(0.26, 0.88, k);
      lerp3([-1.28, 0.34, 0.08], [-0.88, 0.18, -0.14], k, out.lShoulder);
      out.lElbow[0] = THREE.MathUtils.lerp(-0.22, -0.38, k);
    } else {
      const k = easeOutCubic((t - 0.56) / 0.44);
      out.hipPos[1] = THREE.MathUtils.lerp(0.84, 0.86, k);
      lerp3([0.08, 0.08, 0], [0.04, 0.26, 0], k, out.torsoRot);
      lerp3([-0.90, -0.06, 0.08], [-1.72, -0.58, -0.26], k, out.rShoulder);
      out.rElbow[0] = THREE.MathUtils.lerp(-0.12, -0.55, k);
      out.rWrist[0] = THREE.MathUtils.lerp(0.88, 0.12, k);
      lerp3([-0.88, 0.18, -0.14], [-0.42, 0, -0.28], k, out.lShoulder);
      out.lElbow[0] = -0.45;
    }
    return;
  }
  if (poseKey === 'bt_sl_akhir') {
    const k = easeOutCubic(Math.min(1, t * 1.4));
    lerp3([-0.90, -0.06, 0.08], [-1.72, -0.58, -0.26], k, out.rShoulder);
    out.rElbow[0] = THREE.MathUtils.lerp(-0.16, -0.55, k);
    out.torsoRot[1] = THREE.MathUtils.lerp(0.08, 0.26, k);
    return;
  }

  if (poseKey === 'bt_lob_kontak') {
    // Lob / Clear: t=0..0.34 sideways coil -> t=0.34..0.52 high upward snap (exact hit t=0.48) -> t=0.52..1.00 sweep across LEFT hip!
    if (t < 0.34) {
      const k = easeInOutSine(t / 0.34);
      out.hipPos[1] = THREE.MathUtils.lerp(0.84, 0.80, k);
      lerp3([-0.14, -0.36, 0], [-0.18, -0.42, 0], k, out.torsoRot);
      lerp3([-0.34, 0.26, 0], [-0.40, 0.30, 0], k, out.headRot);
      lerp3([-2.02, 0.12, -0.16], [-2.12, 0.14, -0.14], k, out.lShoulder);
      out.lElbow[0] = -0.20;
      lerp3([-1.78, -0.35, 0.72], [-1.68, -0.42, 0.82], k, out.rShoulder);
      out.rElbow[0] = THREE.MathUtils.lerp(-1.38, -1.52, k);
      out.rWrist[0] = THREE.MathUtils.lerp(0.18, 0.32, k);
      out.lKnee = THREE.MathUtils.lerp(0.28, 0.42, k);
      out.rKnee = THREE.MathUtils.lerp(0.26, 0.40, k);
    } else if (t < 0.52) {
      const k = easeOutCubic((t - 0.34) / 0.18);
      out.hipPos[1] = THREE.MathUtils.lerp(0.80, 0.90, k);
      lerp3([-0.18, -0.42, 0], [-0.04, 0.06, 0], k, out.torsoRot);
      lerp3([-0.40, 0.30, 0], [-0.36, 0, 0], k, out.headRot);
      lerp3([-2.12, 0.14, -0.14], [-0.68, 0, -0.32], k, out.lShoulder);
      out.lElbow[0] = THREE.MathUtils.lerp(-0.20, -0.68, k);
      lerp3([-1.68, -0.42, 0.82], [-2.60, 0.0, 0.08], k, out.rShoulder);
      out.rElbow[0] = THREE.MathUtils.lerp(-1.52, -0.08, k);
      out.rWrist[0] = THREE.MathUtils.lerp(0.32, -0.20, k);
      out.lKnee = THREE.MathUtils.lerp(0.42, 0.12, k);
      out.rKnee = THREE.MathUtils.lerp(0.40, 0.10, k);
    } else {
      const k = easeOutCubic((t - 0.52) / 0.48);
      out.hipPos[1] = THREE.MathUtils.lerp(0.90, 0.82, k);
      out.hipPos[2] = THREE.MathUtils.lerp(0.0, 0.04, k);
      lerp3([-0.04, 0.06, 0], [0.16, 0.30, 0], k, out.torsoRot);
      lerp3([-0.36, 0, 0], [-0.14, -0.18, 0], k, out.headRot);
      lerp3([-0.68, 0, -0.32], [0.18, 0, -0.28], k, out.lShoulder);
      out.lElbow[0] = -0.35;
      lerp3([-2.60, 0.0, 0.08], [-0.68, -0.68, -0.32], k, out.rShoulder);
      out.rElbow[0] = THREE.MathUtils.lerp(-0.08, -0.55, k);
      out.rWrist[0] = THREE.MathUtils.lerp(-0.20, 0.22, k);
      out.lKnee = THREE.MathUtils.lerp(0.12, 0.40, k);
      out.rKnee = THREE.MathUtils.lerp(0.10, 0.32, k);
    }
    return;
  }
  if (poseKey === 'bt_lob_akhir') {
    const k = easeOutCubic(Math.min(1, t * 1.45));
    lerp3([-2.40, 0, 0.08], [-0.68, -0.68, -0.32], k, out.rShoulder);
    out.rElbow[0] = THREE.MathUtils.lerp(-0.14, -0.55, k);
    out.torsoRot[1] = THREE.MathUtils.lerp(0.06, 0.30, k);
    return;
  }

  if (poseKey === 'bt_sm_kontak') {
    // Smash: t=0..0.30 deep coiled crouch -> t=0.30..0.50 explosive vertical jump + whip smash (hit t=0.46) -> t=0.50..1.00 cushioned land & cross LEFT knee!
    if (t < 0.30) {
      const k = easeInOutSine(t / 0.30);
      out.hipPos[1] = THREE.MathUtils.lerp(0.84, 0.74, k);
      lerp3([-0.22, -0.40, 0], [-0.26, -0.46, 0], k, out.torsoRot);
      lerp3([-0.36, 0.28, 0], [-0.42, 0.30, 0], k, out.headRot);
      lerp3([-2.08, 0.10, -0.16], [-2.18, 0.12, -0.14], k, out.lShoulder);
      out.lElbow[0] = -0.18;
      lerp3([-1.72, -0.38, 0.78], [-1.62, -0.44, 0.88], k, out.rShoulder);
      out.rElbow[0] = THREE.MathUtils.lerp(-1.42, -1.56, k);
      out.rWrist[0] = THREE.MathUtils.lerp(0.22, 0.36, k);
      out.lKnee = THREE.MathUtils.lerp(0.36, 0.66, k);
      out.rKnee = THREE.MathUtils.lerp(0.32, 0.62, k);
    } else if (t < 0.50) {
      const k = easeOutCubic((t - 0.30) / 0.20);
      out.hipPos[1] = THREE.MathUtils.lerp(0.74, 1.08, k);
      out.hipPos[2] = THREE.MathUtils.lerp(0.0, 0.04, k);
      lerp3([-0.26, -0.46, 0], [0.14, 0.10, 0], k, out.torsoRot);
      lerp3([-0.42, 0.30, 0], [-0.26, 0, 0], k, out.headRot);
      lerp3([-2.18, 0.12, -0.14], [-0.52, 0, -0.34], k, out.lShoulder);
      out.lElbow[0] = THREE.MathUtils.lerp(-0.18, -0.72, k);
      lerp3([-1.62, -0.44, 0.88], [-2.60, 0.0, 0.08], k, out.rShoulder);
      out.rElbow[0] = THREE.MathUtils.lerp(-1.56, -0.08, k);
      out.rWrist[0] = THREE.MathUtils.lerp(0.36, 0.20, k);
      out.lKnee = THREE.MathUtils.lerp(0.66, 0.22, k);
      out.rKnee = THREE.MathUtils.lerp(0.62, 0.28, k);
      out.lAnkle[0] = THREE.MathUtils.lerp(-0.20, 0.28, k);
      out.rAnkle[0] = THREE.MathUtils.lerp(-0.20, 0.28, k);
    } else {
      const k = easeOutCubic((t - 0.50) / 0.50);
      out.hipPos[1] = THREE.MathUtils.lerp(1.08, 0.76, k);
      out.hipPos[2] = THREE.MathUtils.lerp(0.04, 0.08, k);
      lerp3([0.14, 0.10, 0], [0.28, 0.36, 0], k, out.torsoRot);
      lerp3([-0.26, 0, 0], [0.08, -0.22, 0], k, out.headRot);
      lerp3([-0.52, 0, -0.34], [0.26, 0, -0.30], k, out.lShoulder);
      out.lElbow[0] = -0.32;
      lerp3([-2.60, 0.0, 0.08], [-0.46, -0.78, -0.35], k, out.rShoulder);
      out.rElbow[0] = THREE.MathUtils.lerp(-0.08, -0.50, k);
      out.rWrist[0] = THREE.MathUtils.lerp(0.20, 0.28, k);
      out.lKnee = THREE.MathUtils.lerp(0.22, 0.56, k);
      out.rKnee = THREE.MathUtils.lerp(0.28, 0.46, k);
      out.lAnkle[0] = THREE.MathUtils.lerp(0.28, -0.10, k);
      out.rAnkle[0] = THREE.MathUtils.lerp(0.28, -0.10, k);
    }
    return;
  }
  if (poseKey === 'bt_sm_akhir') {
    const k = easeOutCubic(Math.min(1, t * 1.65));
    out.hipPos[1] = THREE.MathUtils.lerp(1.00, 0.76, k);
    lerp3([-2.40, 0, 0.08], [-0.46, -0.78, -0.35], k, out.rShoulder);
    out.rElbow[0] = THREE.MathUtils.lerp(-0.14, -0.50, k);
    out.torsoRot[1] = THREE.MathUtils.lerp(0.08, 0.36, k);
    return;
  }

  if (poseKey === 'bt_dr_kontak') {
    // Dropshot: deceptive identical smash coil -> soft decelerated high slice (hit t=0.48) -> controlled stop in front!
    if (t < 0.34) {
      const k = easeInOutSine(t / 0.34);
      out.hipPos[1] = THREE.MathUtils.lerp(0.84, 0.80, k);
      lerp3([-0.18, -0.36, 0], [-0.20, -0.40, 0], k, out.torsoRot);
      lerp3([-2.00, 0.10, -0.18], [-2.08, 0.12, -0.16], k, out.lShoulder);
      out.lElbow[0] = -0.20;
      lerp3([-1.75, -0.36, 0.74], [-1.68, -0.40, 0.80], k, out.rShoulder);
      out.rElbow[0] = THREE.MathUtils.lerp(-1.38, -1.48, k);
      out.rWrist[0] = 0.24;
      out.lKnee = THREE.MathUtils.lerp(0.32, 0.42, k);
      out.rKnee = THREE.MathUtils.lerp(0.28, 0.38, k);
    } else if (t < 0.54) {
      const k = easeOutCubic((t - 0.34) / 0.20);
      out.hipPos[1] = THREE.MathUtils.lerp(0.80, 0.88, k);
      lerp3([-0.20, -0.40, 0], [0.08, 0.06, 0], k, out.torsoRot);
      lerp3([-2.08, 0.12, -0.16], [-0.68, 0, -0.32], k, out.lShoulder);
      out.lElbow[0] = THREE.MathUtils.lerp(-0.20, -0.62, k);
      lerp3([-1.68, -0.40, 0.80], [-2.35, -0.02, 0.12], k, out.rShoulder);
      out.rElbow[0] = THREE.MathUtils.lerp(-1.48, -0.18, k);
      out.rWrist[0] = THREE.MathUtils.lerp(0.24, 0.20, k);
      out.lKnee = THREE.MathUtils.lerp(0.42, 0.24, k);
      out.rKnee = THREE.MathUtils.lerp(0.38, 0.22, k);
    } else {
      const k = easeOutCubic((t - 0.54) / 0.46);
      out.hipPos[1] = THREE.MathUtils.lerp(0.88, 0.82, k);
      out.hipPos[2] = THREE.MathUtils.lerp(0.02, 0.04, k);
      lerp3([0.08, 0.06, 0], [0.12, 0.16, 0], k, out.torsoRot);
      lerp3([-0.68, 0, -0.32], [-0.48, 0, -0.30], k, out.lShoulder);
      out.lElbow[0] = -0.45;
      lerp3([-2.35, -0.02, 0.12], [-1.22, -0.24, -0.08], k, out.rShoulder);
      out.rElbow[0] = THREE.MathUtils.lerp(-0.18, -0.42, k);
      out.rWrist[0] = THREE.MathUtils.lerp(0.20, 0.15, k);
      out.lKnee = THREE.MathUtils.lerp(0.24, 0.34, k);
      out.rKnee = THREE.MathUtils.lerp(0.22, 0.28, k);
    }
    return;
  }
  if (poseKey === 'bt_dr_akhir') {
    const k = easeOutCubic(Math.min(1, t * 1.5));
    lerp3([-2.25, -0.02, 0.12], [-1.22, -0.24, -0.08], k, out.rShoulder);
    out.rElbow[0] = THREE.MathUtils.lerp(-0.20, -0.42, k);
    return;
  }

}

export function applyPeragaPoseToRig(
  rig: PeragaCoachRig,
  p: CoachPose,
  poseKey: PeragaPoseKey,
  highlight: PeragaHighlightZone,
  propKind: PeragaPropKind,
  showBall: boolean,
  ballPhase: 'incoming' | 'contact' | 'outgoing' | 'hold' | 'none',
  phaseProgress: number,
  elapsedSec: number,
  slideMode?: PeragaSlideMotionMode,
): void {
  // Subtle natural breathing motion
  const breath = Math.sin(elapsedSec * 2.4) * 0.010;

  // Apply dynamic stepping/running/volleyball approaches on top of a scratch copy without mutating blended pose
  const eff = cloneCoachPose(p);
  applyDynamicApproach(eff, poseKey, phaseProgress, elapsedSec, slideMode);

  rig.hips.position.set(eff.hipPos[0], eff.hipPos[1] + breath * 0.35, eff.hipPos[2]);
  rig.hips.rotation.set(eff.hipRot[0], eff.hipRot[1], eff.hipRot[2]);

  rig.torso.rotation.set(eff.torsoRot[0] + breath, eff.torsoRot[1], eff.torsoRot[2]);
  rig.head.rotation.set(eff.headRot[0] - breath * 0.5, eff.headRot[1], eff.headRot[2]);

  rig.lShoulder.rotation.set(eff.lShoulder[0], eff.lShoulder[1], eff.lShoulder[2]);
  rig.lElbow.rotation.set(eff.lElbow[0], eff.lElbow[1], eff.lElbow[2]);
  rig.lHand.wrist.rotation.set(eff.lWrist[0], eff.lWrist[1], eff.lWrist[2]);

  rig.rShoulder.rotation.set(eff.rShoulder[0], eff.rShoulder[1], eff.rShoulder[2]);
  rig.rElbow.rotation.set(eff.rElbow[0], eff.rElbow[1], eff.rElbow[2]);
  rig.rHand.wrist.rotation.set(eff.rWrist[0], eff.rWrist[1], eff.rWrist[2]);

  // Finger curl & splay on both 5-finger hands!
  // For badminton, curl fingers FORWARD (-X) around the racket handle instead of bending backward!
  for (const [idx, hand] of [rig.lHand, rig.rHand].entries()) {
    const side = idx === 0 ? -1 : 1;
    const isBadmintonRacketHand = propKind === 'badminton' && idx === 1;
    const isBadmintonServeHold =
      propKind === 'badminton' && idx === 0 && (poseKey === 'bt_sp_awal' || poseKey === 'bt_sl_awal');
    const isBadmintonServeDrop =
      propKind === 'badminton' && idx === 0 && (poseKey === 'bt_sp_kontak' || poseKey === 'bt_sl_kontak');

    for (let f = 0; f < hand.fingers.length; f++) {
      const fg = hand.fingers[f];
      if (isBadmintonRacketHand) {
        if (f === 0) {
          fg.rotation.x = -0.82;
          fg.rotation.z = -0.22;
        } else {
          fg.rotation.x = -1.32;
          fg.rotation.z = 0;
        }
      } else if (isBadmintonServeHold) {
        // Gentle forward pinch holding the shuttlecock feather skirt
        fg.rotation.x = f === 0 ? -0.45 : -0.58;
        fg.rotation.z = f === 0 ? 0.22 : (f - 2.5) * -0.06;
      } else if (isBadmintonServeDrop) {
        // Fingers open gently to release & drop the shuttlecock!
        const releaseK = Math.min(1, phaseProgress / 0.35);
        fg.rotation.x = THREE.MathUtils.lerp(-0.55, -0.08, releaseK);
        fg.rotation.z = f === 0 ? 0.28 : (f - 2.5) * -0.09;
      } else if (f === 0) {
        fg.rotation.x = eff.fingerCurl * 0.55;
        fg.rotation.z = side * -(0.35 + eff.fingerSpread * 0.35);
      } else {
        const splay = (f - 2.5) * 0.14 * eff.fingerSpread;
        fg.rotation.x = eff.fingerCurl * 0.92;
        fg.rotation.z = side * splay;
      }
    }
  }

  rig.lHip.rotation.set(eff.lHip[0], eff.lHip[1], eff.lHip[2]);
  rig.lKnee.rotation.x = eff.lKnee;
  rig.lAnkle.rotation.set(eff.lAnkle[0], eff.lAnkle[1], eff.lAnkle[2]);

  rig.rHip.rotation.set(eff.rHip[0], eff.rHip[1], eff.rHip[2]);
  rig.rKnee.rotation.x = eff.rKnee;
  rig.rAnkle.rotation.set(eff.rAnkle[0], eff.rAnkle[1], eff.rAnkle[2]);

  // Exact world-space ground clamp: NEVER allow either shoe sole or toe tip to sink underground!
  // (Skips gymnastics mat poses where body intentionally rolls/inverts on the floor mat.)
  if (!rig.mat.visible) {
    rig.root.updateMatrixWorld(true);
    let minFootY = Infinity;
    for (const ankle of [rig.lAnkle, rig.rAnkle]) {
      for (let i = 0; i < SHOE_PROBE_POINTS.length; i++) {
        _wA.copy(SHOE_PROBE_POINTS[i]).applyMatrix4(ankle.matrixWorld);
        if (_wA.y < minFootY) minFootY = _wA.y;
      }
    }
    if (minFootY < 0.002) {
      rig.hips.position.y += 0.002 - minFootY;
    }
  }

  // Ground shadow softly tracks coach XZ and scales with height
  const hScale = Math.max(0.55, 1.0 - Math.max(0, rig.hips.position.y - 0.85) * 0.7);
  rig.shadowBlob.position.set(eff.hipPos[0], rig.mat.visible ? 0.064 : 0.004, eff.hipPos[2]);
  rig.shadowBlob.scale.set(hScale, hScale, 1);

  // Active contact highlight pulse
  rig.setHighlight(highlight, elapsedSec);
  rig.setHoopSwish(0);

  // Ball / Shuttlecock arc synced to EXACT WORLD-SPACE RIG ANCHORS (zero floating gap!)
  rig.volleyball.visible = propKind === 'volleyball' && showBall;
  rig.soccerball.visible = propKind === 'soccerball' && showBall;
  rig.basketball.visible = propKind === 'basketball' && showBall;
  rig.shuttlecock.visible = propKind === 'badminton' && showBall;

  const activeBall =
    propKind === 'volleyball'
      ? rig.volleyball
      : propKind === 'soccerball'
        ? rig.soccerball
        : propKind === 'basketball'
          ? rig.basketball
          : propKind === 'badminton'
            ? rig.shuttlecock
            : null;

  if (activeBall && showBall) {
    // Update world matrices once so contact anchors return exact current-frame positions
    rig.root.updateMatrixWorld(true);

    const ballRadius =
      propKind === 'volleyball'
        ? 0.135
        : propKind === 'soccerball'
          ? 0.14
          : propKind === 'basketball'
            ? 0.15
            : 0.03;

    const t = Math.min(1, Math.max(0, phaseProgress));

    // Special exact-physics outgoing launch arcs for all 7 volleyball techniques
    // (always launched from real contact height, NEVER dragged off the lowered follow-through hand!)
    if (ballPhase === 'outgoing' && propKind === 'volleyball') {
      let px = 0;
      let py = 1.5;
      let pz = 0.5;
      let spinX = elapsedSec * 6.0;
      if (poseKey === 'voli_sm_akhir') {
        // FAST, STEEP DOWNWARD SPIKE ("kencang menukik!") slamming onto floor + crisp bounce!
        const hitDur = 0.42;
        if (t < hitDur) {
          const k = t / hitDur;
          px = 0.18;
          py = THREE.MathUtils.lerp(2.27, ballRadius, k);
          pz = THREE.MathUtils.lerp(0.35, 2.25, k);
        } else {
          const bT = Math.min(1, (t - hitDur) / (1 - hitDur));
          px = 0.18;
          py = ballRadius + Math.sin(Math.min(1, bT * 1.15) * Math.PI) * 0.58;
          pz = THREE.MathUtils.lerp(2.25, 3.20, bT);
        }
        spinX = elapsedSec * 22.0;
      } else if (poseKey === 'voli_sa_akhir') {
        // Strong flat-high serve from overhead back-center contact straight over the net!
        const k = Math.min(1, t * 1.25);
        px = 0.18;
        py = THREE.MathUtils.lerp(1.98, 1.52, k) + Math.sin(k * Math.PI) * 0.44;
        pz = THREE.MathUtils.lerp(0.27, 2.65, k);
        spinX = elapsedSec * 13.0;
      } else if (poseKey === 'voli_pa_akhir') {
        const k = Math.min(1, t * 1.15);
        px = 0;
        py = 1.92 + Math.sin(k * Math.PI * 0.88) * 0.82;
        pz = 0.30 + k * 1.38;
        spinX = elapsedSec * 4.5;
      } else if (poseKey === 'voli_pb_akhir' || poseKey === 'voli_dig_akhir') {
        const k = Math.min(1, t * 1.15);
        px = 0;
        py = 1.08 + Math.sin(k * Math.PI * 0.82) * 1.08;
        pz = 0.56 + k * 1.35;
        spinX = elapsedSec * 5.0;
      } else if (poseKey === 'voli_sb_akhir') {
        const k = Math.min(1, t * 1.2);
        px = 0.08;
        py = 1.02 + Math.sin(k * Math.PI * 0.78) * 1.22;
        pz = 0.56 + k * 1.95;
        spinX = elapsedSec * 6.5;
      } else if (poseKey === 'voli_blk_akhir') {
        const k = Math.min(1, t * 1.5);
        px = 0;
        py = THREE.MathUtils.lerp(2.22, ballRadius, k * k);
        pz = THREE.MathUtils.lerp(0.34, 1.68, k);
        spinX = elapsedSec * 9.0;
      }
      activeBall.position.set(px, Math.max(ballRadius, py), pz);
      activeBall.rotation.x = spinX;
      activeBall.rotation.z = elapsedSec * 1.8;
      return;
    }

    // Special target-zone ball positioning for SMASH & SERVIS ATAS toss/aim frames!
    if (poseKey === 'voli_sm_awal' && slideMode === 'depan') {
      // Ball hovers cleanly at high target point directly in front of the AIMING left hand!
      activeBall.position.set(0.18, 2.28 + Math.sin(elapsedSec * 2.8) * 0.03, 0.38);
      activeBall.rotation.x = elapsedSec * 1.4;
      return;
    }
    if (poseKey === 'voli_sm_kontak' && t < 0.58) {
      // Ball descends smoothly into exact upper-back contact point while player jumps & aims left hand at it!
      const k = easeInOutSine(t / 0.58);
      activeBall.position.set(0.18, THREE.MathUtils.lerp(2.60, 2.27, k), THREE.MathUtils.lerp(0.42, 0.35, k));
      activeBall.rotation.x = elapsedSec * 2.2;
      return;
    }
    if (poseKey === 'voli_sa_awal' && slideMode === 'depan') {
      // Tampak Depan toss arc right above left palm!
      const toss = easeInOutSine(0.5 + 0.5 * Math.sin(elapsedSec * 2.1));
      rig.lHand.palmAnchor.getWorldPosition(_wMid);
      rig.root.worldToLocal(_wMid);
      activeBall.position.set(
        THREE.MathUtils.lerp(_wMid.x, 0.18, toss * 0.6),
        THREE.MathUtils.lerp(_wMid.y + ballRadius * 0.9, 2.26, toss),
        THREE.MathUtils.lerp(_wMid.z, 0.27, toss * 0.6),
      );
      activeBall.rotation.x = elapsedSec * 2.0;
      return;
    }
    if (poseKey === 'voli_sa_kontak' && t < 0.50) {
      // Tossed ball descends straight into exact back-center palm strike point!
      const k = easeInOutSine(t / 0.50);
      activeBall.position.set(0.18, THREE.MathUtils.lerp(2.38, 1.98, k), 0.27);
      activeBall.rotation.x = elapsedSec * 2.5;
      return;
    }

    // --- BASKETBALL EXACT-PHYSICS TRAJECTORIES ---
    if (propKind === 'basketball') {
      // Dribble ALWAYS performs live rhythmic floor bounce beside outer right foot!
      if (poseKey.startsWith('bk_drib_')) {
        const dribPhase = (elapsedSec * 1.65) % 1;
        // Sharp bounce off floor at dribPhase = 0.5, gentle hang at hand at dribPhase = 0/1
        const bounceH = Math.abs(Math.cos(dribPhase * Math.PI));
        const px = 0.36;
        const py = ballRadius + Math.pow(bounceH, 0.78) * 0.60;
        const pz = 0.32;
        activeBall.position.set(px, py, pz);
        activeBall.rotation.x = elapsedSec * 5.0;
        activeBall.rotation.z = elapsedSec * 1.2;
        return;
      }

      if (ballPhase === 'outgoing') {
        if (poseKey === 'bk_chest_akhir') {
          // CHEST PASS: fast, FLAT, strictly chest-height ("sejajar dada"!)
          const k = Math.min(1, t * 1.25);
          const px = 0;
          const py = 1.20 - Math.sin(k * Math.PI) * 0.015;
          const pz = THREE.MathUtils.lerp(0.68, 2.48, k);
          activeBall.position.set(px, py, pz);
          activeBall.rotation.x = -elapsedSec * 14.0;
          activeBall.rotation.z = elapsedSec * 0.8;
          return;
        }
        if (poseKey === 'bk_bounce_akhir') {
          // BOUNCE PASS: diagonal drop -> HIT FLOOR at 2/3 distance -> REBOUND UP to waist/chest!
          const bounceT = 0.48;
          const px = 0;
          let py: number;
          let pz: number;
          if (t < bounceT) {
            const k = t / bounceT;
            py = THREE.MathUtils.lerp(1.06, ballRadius, k * k * 0.3 + k * 0.7);
            pz = THREE.MathUtils.lerp(0.62, 1.72, k);
          } else {
            const bK = Math.min(1, (t - bounceT) / (1 - bounceT));
            py = THREE.MathUtils.lerp(ballRadius, 1.10, easeOutCubic(bK));
            pz = THREE.MathUtils.lerp(1.72, 2.52, bK);
          }
          activeBall.position.set(px, Math.max(ballRadius, py), pz);
          activeBall.rotation.x = t < bounceT ? elapsedSec * 11.0 : -elapsedSec * 15.0;
          activeBall.rotation.z = elapsedSec * 1.0;
          return;
        }
        if (poseKey === 'bk_over_akhir') {
          // OVERHEAD PASS: true high sweeping PARABOLA ("melambung parabola") clearing defenders!
          const k = Math.min(1, t * 1.15);
          const startY = 1.88;
          const endY = 1.36;
          const arcH = 0.96; // peaks at ~2.58m cleanly inside frame!
          const px = 0;
          const py = THREE.MathUtils.lerp(startY, endY, k) + 4 * arcH * k * (1 - k);
          const pz = THREE.MathUtils.lerp(0.50, 2.42, k);
          activeBall.position.set(px, py, pz);
          activeBall.rotation.x = -elapsedSec * 10.0;
          activeBall.rotation.z = elapsedSec * 0.8;
          return;
        }
        if (poseKey === 'bk_shoot_akhir') {
          // BEEF SHOOTING: graceful high parabola straight through exact hoop rim (0.11, 2.38, 1.84) + net swish!
          const rimT = 0.62;
          const px = 0.11;
          let py: number;
          let pz: number;
          if (t < rimT) {
            const k = t / rimT;
            const startY = 2.00;
            const rimY = 2.38;
            const arcH = 0.86; // peaks at ~3.05m cleanly inside camera view
            py = THREE.MathUtils.lerp(startY, rimY, k) + 4 * arcH * k * (1 - k);
            pz = THREE.MathUtils.lerp(0.29, 1.84, k);
          } else {
            const dropK = (t - rimT) / (1 - rimT);
            py = THREE.MathUtils.lerp(2.38, 0.52, dropK * dropK * 0.55 + dropK * 0.45);
            pz = 1.84;
          }
          if (t >= 0.60 && t <= 0.94) {
            rig.setHoopSwish(Math.sin(((t - 0.60) / 0.34) * Math.PI));
          }
          activeBall.position.set(px, py, pz);
          activeBall.rotation.x = t < rimT ? -elapsedSec * 14.0 : -elapsedSec * 6.0;
          activeBall.rotation.z = 0;
          return;
        }
        if (poseKey === 'bk_lay_akhir') {
          // LAY-UP: soft bank off backboard shooter's square (0.19, 2.68, 1.42) -> rim (0.19, 2.38, 1.32) -> net!
          const boardT = 0.40;
          const rimT = 0.64;
          const px = 0.19;
          let py: number;
          let pz: number;
          if (t < boardT) {
            const k = t / boardT;
            py = THREE.MathUtils.lerp(2.26, 2.68, k) + 4 * 0.14 * k * (1 - k);
            pz = THREE.MathUtils.lerp(0.30, 1.42, k);
          } else if (t < rimT) {
            const k = (t - boardT) / (rimT - boardT);
            py = THREE.MathUtils.lerp(2.68, 2.38, k * k * 0.55 + k * 0.45);
            pz = THREE.MathUtils.lerp(1.42, 1.32, k);
          } else {
            const dropK = (t - rimT) / (1 - rimT);
            py = THREE.MathUtils.lerp(2.38, 0.54, dropK * dropK * 0.55 + dropK * 0.45);
            pz = 1.32;
          }
          if (t >= 0.62 && t <= 0.94) {
            rig.setHoopSwish(Math.sin(((t - 0.62) / 0.32) * Math.PI));
          }
          activeBall.position.set(px, py, pz);
          activeBall.rotation.x = t < rimT ? -elapsedSec * 9.0 : -elapsedSec * 5.0;
          activeBall.rotation.z = 0;
          return;
        }
      }
    }

    // --- BADMINTON EXACT-PHYSICS SHUTTLECOCK (cork ALWAYS leads flight!) ---
    if (propKind === 'badminton') {
      const pointCorkAlong = (vx: number, vy: number, vz: number) => {
        _shuttleVel.set(vx, vy, vz);
        if (_shuttleVel.lengthSq() < 1e-6) _shuttleVel.set(0, -1, 0);
        else _shuttleVel.normalize();
        activeBall.quaternion.setFromUnitVectors(_shuttleLocalCork, _shuttleVel);
      };

      // Pre-serve hold: shuttlecock hangs cork-DOWN from left fingertips!
      if (poseKey === 'bt_sp_awal' || poseKey === 'bt_sl_awal') {
        rig.lHand.tipAnchor.getWorldPosition(_wMid);
        rig.root.worldToLocal(_wMid);
        activeBall.position.set(_wMid.x, Math.max(0.25, _wMid.y - 0.055), _wMid.z + 0.015);
        activeBall.rotation.set(0, elapsedSec * 0.5, 0);
        return;
      }

      if (ballPhase === 'outgoing') {
        const evalArc = (s: number, out: THREE.Vector3) => {
          const k = Math.min(1, Math.max(0, s));
          if (poseKey === 'bt_sp_akhir') {
            // Servis Pendek: low skim +12cm over net (z=1.52, top=1.24), dropping short!
            out.set(
              0.14,
              THREE.MathUtils.lerp(0.94, 0.56, k) + Math.sin(k * Math.PI) * 0.62,
              THREE.MathUtils.lerp(0.76, 2.22, k),
            );
          } else if (poseKey === 'bt_sl_akhir') {
            // Servis Panjang: soaring high deep serve well over the net!
            out.set(
              THREE.MathUtils.lerp(0.26, 0.18, k),
              THREE.MathUtils.lerp(0.74, 1.38, k) + 4 * 1.48 * k * (1 - k),
              THREE.MathUtils.lerp(0.68, 2.65, k),
            );
          } else if (poseKey === 'bt_lob_akhir') {
            // Lob / Clear: soaring high parabola over net to back line!
            out.set(
              THREE.MathUtils.lerp(0.26, 0.14, k),
              THREE.MathUtils.lerp(2.28, 1.42, k) + 4 * 0.92 * k * (1 - k),
              THREE.MathUtils.lerp(0.20, 2.68, k),
            );
          } else if (poseKey === 'bt_sm_akhir') {
            // Smash: fast steep downward rocket barely skimming net (+9cm) into floor!
            const hitT = 0.56;
            if (k < hitT) {
              const m = k / hitT;
              out.set(
                THREE.MathUtils.lerp(0.28, 0.18, m),
                THREE.MathUtils.lerp(2.48, 0.04, m),
                THREE.MathUtils.lerp(0.48, 2.68, m),
              );
            } else {
              const b = (k - hitT) / (1 - hitT);
              out.set(
                0.18,
                0.04 + Math.sin(Math.min(1, b * 1.2) * Math.PI) * 0.14,
                THREE.MathUtils.lerp(2.68, 3.05, b),
              );
            }
          } else if (poseKey === 'bt_dr_akhir') {
            // Dropshot / Netting: deceptive gentle slice tumbling tightly right over net (+19cm)!
            out.set(
              THREE.MathUtils.lerp(0.30, 0.18, k),
              THREE.MathUtils.lerp(2.15, 0.24, k * k * 0.72 + k * 0.28) + 4 * 0.26 * k * (1 - k),
              THREE.MathUtils.lerp(0.56, 2.02, k),
            );
          } else {
            out.set(0.18, 1.2 + Math.sin(k * Math.PI) * 0.4, 0.6 + k * 1.4);
          }
        };

        evalArc(t, _wA);
        evalArc(Math.min(1, t + 0.025), _wB);
        activeBall.position.copy(_wA);
        pointCorkAlong(_wB.x - _wA.x, _wB.y - _wA.y, _wB.z - _wA.z);
        return;
      }

      // SERVE DROP FROM LEFT HAND (Servis Pendek & Servis Panjang kontak):
      // Uses the FIXED anatomical contact spot where the animated racket sweeps through — NEVER drags shuttlecock backward during backswing!
      if ((poseKey === 'bt_sp_kontak' || poseKey === 'bt_sl_kontak') && ballPhase === 'contact') {
        rig.lHand.tipAnchor.getWorldPosition(_wA);
        rig.root.worldToLocal(_wA);
        const startY = Math.max(0.32, _wA.y - 0.055);
        const isShort = poseKey === 'bt_sp_kontak';
        const hitX = isShort ? 0.15 : 0.37;
        const hitY = isShort ? 0.75 : 0.47;
        const hitZ = isShort ? 0.99 : 0.81;
        const dropEnd = isShort ? 0.42 : 0.44;
        const holdEnd = isShort ? 0.50 : 0.52;
        if (t < dropEnd) {
          // Gravity drop straight down from left fingertips into exact racket contact point!
          const dk = (t / dropEnd) * (t / dropEnd);
          activeBall.position.set(
            THREE.MathUtils.lerp(_wA.x, hitX, dk),
            THREE.MathUtils.lerp(startY, hitY, dk),
            THREE.MathUtils.lerp(_wA.z, hitZ, dk),
          );
          activeBall.rotation.set(0, elapsedSec * 0.6, 0);
        } else if (t < holdEnd) {
          // Crisp contact right as racket swings through!
          activeBall.position.set(hitX, hitY, hitZ + 0.03);
          pointCorkAlong(0, 0.15, -1);
        } else {
          // Launches forward cleanly over the net!
          const pk = (t - holdEnd) / (1 - holdEnd);
          const endY = isShort ? 1.24 : 1.98;
          const endZ = isShort ? 1.85 : 2.15;
          activeBall.position.set(
            THREE.MathUtils.lerp(hitX, 0.16, pk),
            THREE.MathUtils.lerp(hitY, endY, easeOutCubic(pk)),
            THREE.MathUtils.lerp(hitZ + 0.03, endZ, pk),
          );
          pointCorkAlong(0, endY - hitY, endZ - hitZ);
        }
        return;
      }

      // OVERHEAD STROKES KONTAK (Lob, Smash, Dropshot): exact frame-locked arrival -> strike -> launch over net!
      if (
        (poseKey === 'bt_lob_kontak' || poseKey === 'bt_sm_kontak' || poseKey === 'bt_dr_kontak') &&
        ballPhase === 'contact'
      ) {
        const hitX = poseKey === 'bt_lob_kontak' ? 0.28 : poseKey === 'bt_sm_kontak' ? 0.32 : 0.35;
        const hitY = poseKey === 'bt_lob_kontak' ? 2.30 : poseKey === 'bt_sm_kontak' ? 2.49 : 2.23;
        const hitZ = poseKey === 'bt_lob_kontak' ? -0.06 : poseKey === 'bt_sm_kontak' ? 0.45 : 0.52;
        const hitT = poseKey === 'bt_dr_kontak' ? 0.48 : 0.46;
        if (t < hitT) {
          // Incoming shuttlecock drops cleanly from opponent's side into exact contact point!
          const k = easeInOutSine(t / hitT);
          const startY = hitY + 0.42;
          const startZ = hitZ + 1.55;
          activeBall.position.set(
            THREE.MathUtils.lerp(hitX, hitX, k),
            THREE.MathUtils.lerp(startY, hitY, k),
            THREE.MathUtils.lerp(startZ, hitZ + 0.03, k),
          );
          pointCorkAlong(0, hitY - startY, hitZ - startZ);
        } else {
          // Frame-locked launch right off the racket face!
          const pk = (t - hitT) / (1 - hitT);
          const evalOut = (s: number, out: THREE.Vector3) => {
            const m = Math.min(1, Math.max(0, s));
            if (poseKey === 'bt_lob_kontak') {
              out.set(
                THREE.MathUtils.lerp(hitX, 0.14, m),
                THREE.MathUtils.lerp(hitY, 1.55, m) + 4 * 0.72 * m * (1 - m),
                THREE.MathUtils.lerp(hitZ, 2.35, m),
              );
            } else if (poseKey === 'bt_sm_kontak') {
              out.set(
                THREE.MathUtils.lerp(hitX, 0.18, m),
                THREE.MathUtils.lerp(hitY, 0.06, m),
                THREE.MathUtils.lerp(hitZ, 2.55, m),
              );
            } else {
              out.set(
                THREE.MathUtils.lerp(hitX, 0.18, m),
                THREE.MathUtils.lerp(hitY, 0.30, m * m * 0.72 + m * 0.28) + 4 * 0.22 * m * (1 - m),
                THREE.MathUtils.lerp(hitZ, 1.98, m),
              );
            }
          };
          evalOut(pk, _wA);
          evalOut(Math.min(1, pk + 0.03), _wB);
          activeBall.position.copy(_wA);
          pointCorkAlong(_wB.x - _wA.x, _wB.y - _wA.y, _wB.z - _wA.z);
        }
        return;
      }

      // Incoming fallback (Tempo rep phase 0)
      rig.racketCenterAnchor.getWorldPosition(_wMid);
      rig.root.worldToLocal(_wMid);
      if (ballPhase === 'incoming') {
        const k = easeInOutSine(t);
        const startY = poseKey.startsWith('bt_sp_') || poseKey.startsWith('bt_sl_') ? _wMid.y + 0.32 : _wMid.y + 0.65;
        const startZ = poseKey.startsWith('bt_sp_') || poseKey.startsWith('bt_sl_') ? _wMid.z - 0.12 : _wMid.z + 1.35;
        activeBall.position.set(_wMid.x, Math.max(0.08, THREE.MathUtils.lerp(startY, _wMid.y, k)), THREE.MathUtils.lerp(startZ, _wMid.z + 0.032, k));
        pointCorkAlong(0, _wMid.y - startY, _wMid.z - startZ);
        return;
      }
      activeBall.position.set(_wMid.x, Math.max(0.08, _wMid.y), _wMid.z + 0.032);
      pointCorkAlong(0, 0, -1);
      return;
    }

    // Determine exact anatomical contact point in world coordinates
    if (poseKey.startsWith('voli_pa_')) {
      // Midpoint of both cupped fingertips -> ball rests DIRECTLY ON the 10 yellow fingertips!
      rig.lHand.tipAnchor.getWorldPosition(_wA);
      rig.rHand.tipAnchor.getWorldPosition(_wB);
      _wMid.copy(_wA).add(_wB).multiplyScalar(0.5);
      _wMid.addScaledVector(_wUp, ballRadius * 0.62);
    } else if (poseKey.startsWith('voli_pb_') || poseKey.startsWith('voli_dig_')) {
      // Midpoint of golden forearm plank -> ball rests DIRECTLY ON both forearms!
      rig.lForearmAnchor.getWorldPosition(_wA);
      rig.rForearmAnchor.getWorldPosition(_wB);
      _wMid.copy(_wA).add(_wB).multiplyScalar(0.5);
      _wMid.addScaledVector(_wUp, ballRadius * 0.85);
      _wMid.addScaledVector(_wFwd, 0.05);
    } else if (poseKey.startsWith('voli_blk_')) {
      rig.lHand.palmAnchor.getWorldPosition(_wA);
      rig.rHand.palmAnchor.getWorldPosition(_wB);
      rig.rHand.hand.getWorldQuaternion(_wQuat);
      _wNorm.set(0, 0, 1).applyQuaternion(_wQuat).normalize();
      _wMid.copy(_wA).add(_wB).multiplyScalar(0.5);
      _wMid.addScaledVector(_wNorm, ballRadius * 0.94);
    } else if (poseKey === 'voli_sb_awal' || poseKey === 'voli_sa_awal') {
      // Ball rests FLUSH in the LEFT OPEN PALM along its exact world normal!
      rig.lHand.palmAnchor.getWorldPosition(_wMid);
      rig.lHand.hand.getWorldQuaternion(_wQuat);
      _wNorm.set(0, 0, 1).applyQuaternion(_wQuat).normalize();
      _wMid.addScaledVector(_wNorm, ballRadius * 0.94);
    } else if (poseKey === 'voli_sa_kontak') {
      // Servis Atas: exact BACK-CENTER ("tengah belakang bola") contact — ball sits straight in FRONT (+Z) of palm!
      rig.rHand.palmAnchor.getWorldPosition(_wMid);
      _wMid.addScaledVector(_wFwd, ballRadius * 0.94);
    } else if (poseKey === 'voli_sm_kontak') {
      // Smash: exact UPPER-BACK ("atas belakang bola") contact — palm sits behind & ~16 deg above ball equator!
      rig.rHand.palmAnchor.getWorldPosition(_wMid);
      _wMid.addScaledVector(_wFwd, ballRadius * 0.94 * 0.96);
      _wMid.addScaledVector(_wUp, -ballRadius * 0.94 * 0.28);
    } else if (poseKey.startsWith('voli_sb_') || poseKey.startsWith('voli_sa_') || poseKey.startsWith('voli_sm_')) {
      // Fallback for right-hand strikes: exact palm front face
      rig.rHand.palmAnchor.getWorldPosition(_wMid);
      rig.rHand.hand.getWorldQuaternion(_wQuat);
      _wNorm.set(0, 0, 1).applyQuaternion(_wQuat).normalize();
      _wMid.addScaledVector(_wNorm, ballRadius * 0.94);
    } else if (poseKey === 'sb_pass_awal' || poseKey === 'sb_shoot_awal' || poseKey === 'sb_ctrl_awal') {
      rig.root.localToWorld(_wMid.set(0.16, ballRadius, 0.18));
    } else if (poseKey.startsWith('sb_pass_') || poseKey.startsWith('sb_ctrl_')) {
      rig.rFootInsideAnchor.getWorldPosition(_wMid);
      _wMid.addScaledVector(_wFwd, ballRadius * 0.94);
      _wMid.y = ballRadius;
    } else if (poseKey.startsWith('sb_shoot_') || poseKey.startsWith('sb_drib_')) {
      if (poseKey === 'sb_drib_awal') {
        rig.root.localToWorld(_wMid.set(0.12, ballRadius, 0.32));
      } else {
        rig.rFootTopAnchor.getWorldPosition(_wMid);
        _wMid.addScaledVector(_wFwd, ballRadius * 0.78);
        _wMid.y = ballRadius;
      }
    } else if (poseKey.startsWith('sb_head_')) {
      rig.foreheadAnchor.getWorldPosition(_wMid);
      _wMid.addScaledVector(_wFwd, ballRadius * 0.86);
      _wMid.addScaledVector(_wUp, 0.03);
    } else if (poseKey.startsWith('bk_shoot_')) {
      // Ball rests DIRECTLY ON TOP OF right shooting palm & fingertips!
      rig.rHand.palmAnchor.getWorldPosition(_wMid);
      _wMid.addScaledVector(_wUp, ballRadius * 0.88);
    } else if (poseKey === 'bk_lay_awal') {
      // Two-hand gather carry centered cleanly between both palms
      rig.lHand.palmAnchor.getWorldPosition(_wA);
      rig.rHand.palmAnchor.getWorldPosition(_wB);
      _wMid.copy(_wA).add(_wB).multiplyScalar(0.5);
      _wMid.addScaledVector(_wFwd, 0.04);
    } else if (poseKey.startsWith('bk_lay_')) {
      // Lay-Up release: ball sits ON TOP OF right open palm/fingertips (NEVER underneath!)
      rig.rHand.palmAnchor.getWorldPosition(_wMid);
      _wMid.addScaledVector(_wUp, ballRadius * 0.90);
    } else if (
      poseKey.startsWith('sb_throw_') ||
      poseKey.startsWith('sb_gk_') ||
      poseKey.startsWith('bk_chest_') ||
      poseKey.startsWith('bk_bounce_') ||
      poseKey.startsWith('bk_over_')
    ) {
      rig.lHand.palmAnchor.getWorldPosition(_wA);
      rig.rHand.palmAnchor.getWorldPosition(_wB);
      _wMid.copy(_wA).add(_wB).multiplyScalar(0.5);
      if (poseKey.startsWith('bk_chest_') || poseKey.startsWith('bk_bounce_') || poseKey.startsWith('bk_over_')) {
        _wMid.addScaledVector(_wFwd, ballRadius * 0.35);
      } else {
        _wMid.addScaledVector(_wFwd, 0.06);
      }
    } else if (poseKey.startsWith('bk_drib_')) {
      rig.rHand.palmAnchor.getWorldPosition(_wMid);
      _wMid.addScaledVector(_wUp, -ballRadius * 0.82);
    } else if (eff.ballOffset) {
      _wMid.set(eff.ballOffset[0], eff.ballOffset[1], eff.ballOffset[2]);
    }

    // Convert world contact spot into rig.root local space
    rig.root.worldToLocal(_wMid);

    let px = _wMid.x;
    let py = _wMid.y;
    let pz = _wMid.z;

    if (ballPhase === 'incoming') {
      if (propKind !== 'basketball') {
        const k = 1 - Math.pow(1 - t, 2);
        const isGround = propKind === 'soccerball' && !poseKey.startsWith('sb_head_') && !poseKey.startsWith('sb_throw_') && !poseKey.startsWith('sb_gk_');
        py = isGround ? Math.max(ballRadius, py) : THREE.MathUtils.lerp(py + 0.65, py, k);
        pz = THREE.MathUtils.lerp(pz + 0.85, pz, k);
      }
    } else if (ballPhase === 'contact') {
      // Skip arrival override for overhead serve/smash AND basketball (ball already held/pushed from hands!)
      const skipArrival =
        poseKey === 'voli_sa_kontak' ||
        poseKey === 'voli_sm_kontak' ||
        propKind === 'basketball';
      if (!skipArrival && t < 0.22) {
        const k = t / 0.22;
        const isGround = propKind === 'soccerball' && !poseKey.startsWith('sb_head_') && !poseKey.startsWith('sb_throw_') && !poseKey.startsWith('sb_gk_');
        if (!isGround) py = THREE.MathUtils.lerp(py + 0.48, py, k * k);
        pz = THREE.MathUtils.lerp(pz + 0.34, pz, k);
      }
    } else if (ballPhase === 'outgoing') {
      if (poseKey === 'sb_shoot_akhir') {
        // Fast driven low-rising power shot straight off the laces!
        const k = Math.min(1, t * 1.45);
        px = 0.12;
        py = THREE.MathUtils.lerp(ballRadius, 0.86, easeOutCubic(k));
        pz = THREE.MathUtils.lerp(0.26, 2.75, k);
        activeBall.position.set(px, py, pz);
        activeBall.rotation.x = elapsedSec * 18.0;
        activeBall.rotation.z = elapsedSec * 2.2;
        return;
      }
      const k = Math.min(1, t * 1.15);
      const isGround = propKind === 'soccerball' && py < 0.42;
      py = isGround ? Math.max(ballRadius, py) : py + Math.sin(k * Math.PI * 0.82) * 0.62;
      pz = pz + k * 0.92;
    }

    activeBall.position.set(px, Math.max(ballRadius, py), pz);
    if (ballPhase === 'outgoing' || ballPhase === 'incoming') {
      activeBall.rotation.x = elapsedSec * 4.2;
      activeBall.rotation.z = elapsedSec * 1.6;
    }
  }
}

// ---------- Camera Angle Presets (Coach positioned cleanly left of the white card!) ----------

export interface PeragaCameraPreset {
  pos: Vec3;
  target: Vec3;
}

export function getPeragaCameraPreset(angle: PeragaCameraAngle): PeragaCameraPreset {
  switch (angle) {
    case 'side_34':
      return { pos: [3.02, 1.66, 3.60], target: [0.0, 1.20, 0.44] };
    case 'front':
      return { pos: [0.10, 1.52, 3.55], target: [0.0, 1.16, 0.0] };
    case 'closeup_hands':
      return { pos: [0.18, 1.62, 1.38], target: [0.0, 1.50, 0.16] };
    case 'closeup_feet':
      return { pos: [0.92, 0.42, 1.45], target: [0.02, 0.18, 0.12] };
    case 'side':
      return { pos: [3.35, 1.40, 0.42], target: [0.0, 1.12, 0.35] };
    case 'overhead_34':
      return { pos: [1.95, 2.75, 2.40], target: [0.0, 0.78, 0.10] };
    case 'follow':
      return { pos: [2.75, 1.58, 3.35], target: [0.0, 1.15, 0.45] };
    default:
      return { pos: [3.02, 1.66, 3.60], target: [0.0, 1.20, 0.44] };
  }
}
