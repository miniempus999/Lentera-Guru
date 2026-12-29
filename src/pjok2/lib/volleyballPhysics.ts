import type {
  CalibrationConfig,
  MetricStatus,
  PosePoint,
  TechniqueId,
  ViewAngle,
} from '../types/pjok';
import { mapLandmarkToCanvas, POSE_IDX } from './poseMapping';
import { isAthleticsTechnique, isBasketballTechnique, isSoccerTechnique } from './volleyballRules';

export interface BallEvent {
  type: 'hit_ideal' | 'hit_weak' | 'miss';
  rally: number;
  feedbackText: string;
}

interface TrailPoint {
  x: number;
  y: number;
  r: number;
}

interface ImpactRipple {
  x: number;
  y: number;
  r: number;
  color: string;
  alpha: number;
  label: string;
}

function pointToSegmentDistance(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 1e-4) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
  return Math.hypot(px - (ax + t * abx), py - (ay + t * aby));
}

/**
 * Interactive 2D volleyball physics engine with:
 * - Large unmistakable blue-and-yellow Mikasa-style volleyball
 * - Real camera-frame swing velocity memory (320ms peak upward swing!)
 * - Swept forearm/wrist segment collision (works reliably for Passing Bawah, Passing Atas, and Servis Bawah!)
 * - Self-anchored Servis Bawah toss right in front of the player's actual body position
 */
export class VolleyballGameEngine {
  private x = 0;
  private y = 0;
  private vx = 0;
  private vy = 0;
  private spin = 0;
  private vSpin = 3.2;
  private radius = 48;
  private visualScale = 1;
  private state: 'waiting' | 'held' | 'incoming' | 'controlling' | 'bounced' = 'waiting';
  private timer = 0.5;
  private holdElapsed = 0;
  private hitCooldown = 0;
  private stopProgress = 0; // 0..1 for sb_kontrol_bola (ball must stop completely!)
  private controlOutTimer = 0;
  private spotX = 0; // Fixed ground spot for stationary shooting ball
  private spotY = 0;
  private spotLocked = false;
  private goalFlash = 0; // 0..1 green net celebration flash for sb_menendang_punggung / sb_kiper
  private goalHitPending = false;
  private shotTargetX = 0;
  private shotTargetY = 0;
  private dribbleLaneIdx = 0; // alternates left/center/right through 3 orange cones
  private gkCorner = 0; // -1 left, 0 upper center, +1 right
  private trail: TrailPoint[] = [];
  private ripples: ImpactRipple[] = [];

  // True camera-frame wrist + ankle/foot velocity tracking (decoupled from 60fps ball loop!)
  private lastSampleTs = 0;
  private prevLeftW: { x: number; y: number } | null = null;
  private prevRightW: { x: number; y: number } | null = null;
  private prevLeftTs = 0;
  private prevRightTs = 0;
  private prevLeftA: { x: number; y: number } | null = null;
  private prevRightA: { x: number; y: number } | null = null;
  private prevLeftATs = 0;
  private prevRightATs = 0;
  private sweepLeftFrom: { x: number; y: number } | null = null;
  private sweepRightFrom: { x: number; y: number } | null = null;
  private sweepFootFrom: { x: number; y: number } | null = null;
  private peakSwingUpSpeed = 0; // max upward speed of either hand (screen-heights/sec)
  private peakRightUpSpeed = 0; // dominant right-hand upward speed (screen-heights/sec)
  private peakThrowSpeed = 0; // two-handed overhead throw-in release speed
  private peakFootSpeed = 0; // max ankle/foot kick speed (normalized screen units/sec)
  private currentFootSpeed = 0; // single-frame foot speed to avoid jitter spikes canceling stop
  private peakHeadSpeed = 0; // nose lunge speed for heading
  private prevNose: { x: number; y: number } | null = null;
  private prevNoseTs = 0;
  private prevThrowMidY: number | null = null;
  private prevThrowTs = 0;
  private peakSwingTimestamp = 0;
  private peakRightTimestamp = 0;
  private peakThrowTimestamp = 0;
  private peakFootTimestamp = 0;
  private peakHeadTimestamp = 0;

  public rally = 0;
  public hits = 0;
  public misses = 0;
  public swingPower = 0; // 0..1 readable HUD indicator

  private lastTossSide = 1;

  reset() {
    this.rally = 0;
    this.hits = 0;
    this.misses = 0;
    this.swingPower = 0;
    this.visualScale = 1;
    this.trail = [];
    this.ripples = [];
    this.state = 'waiting';
    this.timer = 0.3;
    this.holdElapsed = 0;
    this.hitCooldown = 0;
    this.stopProgress = 0;
    this.controlOutTimer = 0;
    this.spotLocked = false;
    this.goalFlash = 0;
    this.goalHitPending = false;
    this.lastSampleTs = 0;
    this.prevLeftW = null;
    this.prevRightW = null;
    this.prevLeftTs = 0;
    this.prevRightTs = 0;
    this.prevLeftA = null;
    this.prevRightA = null;
    this.prevLeftATs = 0;
    this.prevRightATs = 0;
    this.prevNose = null;
    this.prevNoseTs = 0;
    this.prevThrowMidY = null;
    this.prevThrowTs = 0;
    this.sweepLeftFrom = null;
    this.sweepRightFrom = null;
    this.sweepFootFrom = null;
    this.peakSwingUpSpeed = 0;
    this.peakRightUpSpeed = 0;
    this.peakThrowSpeed = 0;
    this.peakFootSpeed = 0;
    this.currentFootSpeed = 0;
    this.peakHeadSpeed = 0;
    this.peakSwingTimestamp = 0;
    this.peakRightTimestamp = 0;
    this.peakThrowTimestamp = 0;
    this.peakFootTimestamp = 0;
    this.peakHeadTimestamp = 0;
  }

  /**
   * Call ONLY when a NEW camera pose frame arrives so fast upward swings are
   * captured cleanly instead of being diluted to 0 by duplicate 60fps render frames.
   */
  recordPoseFrame(
    landmarks: PosePoint[] | null,
    width: number,
    height: number,
    config: CalibrationConfig,
    timestampSec: number,
  ) {
    if (!landmarks || width <= 0 || height <= 0) {
      this.prevLeftW = null;
      this.prevRightW = null;
      this.swingPower = Math.max(0, this.swingPower - 0.1);
      return;
    }

    const dt =
      this.lastSampleTs > 0 ? Math.min(0.2, Math.max(0.016, timestampSec - this.lastSampleTs)) : 0.033;
    this.lastSampleTs = timestampSec;

    const lw = landmarks[POSE_IDX.LEFT_WRIST];
    const rw = landmarks[POSE_IDX.RIGHT_WRIST];
    // Tolerate lower visibility during fast webcam motion blur (so swings aren't dropped!)
    const lwOk = lw && (lw.visibility ?? 0) > 0.18;
    const rwOk = rw && (rw.visibility ?? 0) > 0.18;

    let leftUp = 0;
    let rightUp = 0;
    const noiseFloor = 0.010; // ignore tiny stationary shimmer while keeping fast snaps intact

    if (lwOk) {
      const pl = mapLandmarkToCanvas(lw, width, height, config);
      if (this.prevLeftW && timestampSec - this.prevLeftTs < 0.25) {
        const segDt = Math.max(0.016, timestampSec - this.prevLeftTs);
        const dyNorm = (this.prevLeftW.y - pl.y) / height;
        if (dyNorm > noiseFloor) leftUp = dyNorm / segDt;
        this.sweepLeftFrom = this.prevLeftW;
      } else {
        this.sweepLeftFrom = null;
      }
      this.prevLeftW = pl;
      this.prevLeftTs = timestampSec;
    } else if (timestampSec - this.prevLeftTs > 0.16) {
      // Keep prev position briefly across 1-2 blurred frames!
      this.prevLeftW = null;
      this.sweepLeftFrom = null;
    }

    if (rwOk) {
      const pr = mapLandmarkToCanvas(rw, width, height, config);
      if (this.prevRightW && timestampSec - this.prevRightTs < 0.25) {
        const segDt = Math.max(0.016, timestampSec - this.prevRightTs);
        const dyNorm = (this.prevRightW.y - pr.y) / height;
        if (dyNorm > noiseFloor) rightUp = dyNorm / segDt;
        this.sweepRightFrom = this.prevRightW;
      } else {
        this.sweepRightFrom = null;
      }
      this.prevRightW = pr;
      this.prevRightTs = timestampSec;
    } else if (timestampSec - this.prevRightTs > 0.16) {
      this.prevRightW = null;
      this.sweepRightFrom = null;
    }

    const clampedLeft = Math.min(4.5, Math.max(0, leftUp));
    const clampedRight = Math.min(4.5, Math.max(0, rightUp));
    const clampedMax = Math.max(clampedLeft, clampedRight);

    // Remember peak upward swing over the last 500ms so fast follow-throughs on 24-30fps webcams count!
    if (clampedMax >= this.peakSwingUpSpeed || timestampSec - this.peakSwingTimestamp > 0.5) {
      this.peakSwingUpSpeed = clampedMax;
      this.peakSwingTimestamp = timestampSec;
    }
    if (clampedRight >= this.peakRightUpSpeed || timestampSec - this.peakRightTimestamp > 0.5) {
      this.peakRightUpSpeed = clampedRight;
      this.peakRightTimestamp = timestampSec;
    }

    // Track ankle/foot kick speed (left & right) for Sepak Bola drills
    const la = landmarks[POSE_IDX.LEFT_ANKLE];
    const ra = landmarks[POSE_IDX.RIGHT_ANKLE];
    const nose = landmarks[POSE_IDX.NOSE];
    let maxFootSpeed = 0;
    if (la && (la.visibility ?? 0) > 0.16) {
      const pla = mapLandmarkToCanvas(la, width, height, config);
      if (this.prevLeftA && timestampSec - this.prevLeftATs < 0.25) {
        const segDt = Math.max(0.016, timestampSec - this.prevLeftATs);
        const distNorm = Math.hypot(pla.x - this.prevLeftA.x, pla.y - this.prevLeftA.y) / height;
        if (distNorm > 0.012) maxFootSpeed = Math.max(maxFootSpeed, distNorm / segDt);
      }
      this.prevLeftA = pla;
      this.prevLeftATs = timestampSec;
    } else if (timestampSec - this.prevLeftATs > 0.2) {
      this.prevLeftA = null;
    }

    if (ra && (ra.visibility ?? 0) > 0.16) {
      const pra = mapLandmarkToCanvas(ra, width, height, config);
      if (this.prevRightA && timestampSec - this.prevRightATs < 0.25) {
        const segDt = Math.max(0.016, timestampSec - this.prevRightATs);
        const distNorm = Math.hypot(pra.x - this.prevRightA.x, pra.y - this.prevRightA.y) / height;
        if (distNorm > 0.012) maxFootSpeed = Math.max(maxFootSpeed, distNorm / segDt);
        this.sweepFootFrom = this.prevRightA;
      } else {
        this.sweepFootFrom = null;
      }
      this.prevRightA = pra;
      this.prevRightATs = timestampSec;
    } else if (timestampSec - this.prevRightATs > 0.2) {
      this.prevRightA = null;
      this.sweepFootFrom = null;
    }

    // Track two-handed overhead throw-in speed (both wrists moving together near/above head)
    let throwSpeed = 0;
    if (lwOk && rwOk) {
      const pl = mapLandmarkToCanvas(lw, width, height, config);
      const pr = mapLandmarkToCanvas(rw, width, height, config);
      const midY = (pl.y + pr.y) / 2;
      if (this.prevThrowMidY !== null && timestampSec - this.prevThrowTs < 0.25) {
        const segDt = Math.max(0.016, timestampSec - this.prevThrowTs);
        const absDyNorm = Math.abs(midY - this.prevThrowMidY) / height;
        if (absDyNorm > 0.010) {
          throwSpeed = absDyNorm / segDt;
        }
      }
      this.prevThrowMidY = midY;
      this.prevThrowTs = timestampSec;
    } else if (timestampSec - this.prevThrowTs > 0.2) {
      this.prevThrowMidY = null;
    }
    const clampedThrow = Math.min(4.2, throwSpeed);
    if (clampedThrow >= this.peakThrowSpeed || timestampSec - this.peakThrowTimestamp > 0.5) {
      this.peakThrowSpeed = clampedThrow;
      this.peakThrowTimestamp = timestampSec;
    }

    const clampedFoot = Math.min(4.8, maxFootSpeed);
    this.currentFootSpeed = clampedFoot;
    if (clampedFoot >= this.peakFootSpeed || timestampSec - this.peakFootTimestamp > 0.52) {
      this.peakFootSpeed = clampedFoot;
      this.peakFootTimestamp = timestampSec;
    }

    // Track head/nose lunge speed for Menyundul (Heading)
    let headSpeed = 0;
    if (nose && (nose.visibility ?? 0) > 0.35) {
      const pn = mapLandmarkToCanvas(nose, width, height, config);
      if (this.prevNose && timestampSec - this.prevNoseTs < 0.25) {
        const segDt = Math.max(0.016, timestampSec - this.prevNoseTs);
        const distNorm = Math.hypot(pn.x - this.prevNose.x, pn.y - this.prevNose.y) / height;
        if (distNorm > 0.008) headSpeed = distNorm / segDt;
      }
      this.prevNose = pn;
      this.prevNoseTs = timestampSec;
    } else if (timestampSec - this.prevNoseTs > 0.2) {
      this.prevNose = null;
    }
    const clampedHead = Math.min(4.0, headSpeed);
    if (clampedHead >= this.peakHeadSpeed || timestampSec - this.peakHeadTimestamp > 0.5) {
      this.peakHeadSpeed = clampedHead;
      this.peakHeadTimestamp = timestampSec;
    }

    // Smooth visual power bar (0 = still, 1 = strong upward volleyball swing / kick / throw)
    const combinedSignal = Math.max(clampedMax, clampedFoot * 0.85, clampedHead * 0.9, clampedThrow * 0.95);
    const targetPower = Math.min(1, Math.max(0, (combinedSignal - 0.12) / 1.1));
    this.swingPower =
      targetPower > this.swingPower
        ? this.swingPower * 0.15 + targetPower * 0.85
        : this.swingPower * 0.84 + targetPower * 0.16;
  }

  private getHandAnchor(
    width: number,
    height: number,
    techniqueId: TechniqueId,
    landmarks: PosePoint[] | null,
    config?: CalibrationConfig,
  ): { x: number; y: number } {
    if (landmarks && config) {
      const lw = landmarks[POSE_IDX.LEFT_WRIST];
      const rw = landmarks[POSE_IDX.RIGHT_WRIST];
      const lS = landmarks[POSE_IDX.LEFT_SHOULDER];
      const rS = landmarks[POSE_IDX.RIGHT_SHOULDER];

      if (techniqueId === 'bk_chest_pass' || techniqueId === 'bk_bounce_pass') {
        if (lw && rw && (lw.visibility ?? 0) > 0.25 && (rw.visibility ?? 0) > 0.25) {
          const pl = mapLandmarkToCanvas(lw, width, height, config);
          const pr = mapLandmarkToCanvas(rw, width, height, config);
          return { x: (pl.x + pr.x) / 2, y: (pl.y + pr.y) / 2 };
        }
        return { x: width * 0.5, y: height * 0.48 };
      }

      if (techniqueId === 'bk_overhead_pass') {
        if (lw && rw && (lw.visibility ?? 0) > 0.25 && (rw.visibility ?? 0) > 0.25) {
          const pl = mapLandmarkToCanvas(lw, width, height, config);
          const pr = mapLandmarkToCanvas(rw, width, height, config);
          return { x: (pl.x + pr.x) / 2, y: Math.max(this.radius * 0.9, (pl.y + pr.y) / 2 - this.radius * 0.2) };
        }
        return { x: width * 0.5, y: height * 0.16 };
      }

      if (techniqueId === 'bk_dribble') {
        if (rw && (rw.visibility ?? 0) > 0.22) {
          const pr = mapLandmarkToCanvas(rw, width, height, config);
          return { x: pr.x, y: Math.min(height * 0.85, Math.max(height * 0.52, pr.y + this.radius * 0.4)) };
        }
        return { x: width * 0.62, y: height * 0.64 };
      }

      if (techniqueId === 'bk_shooting' || techniqueId === 'bk_layup') {
        if (rw && (rw.visibility ?? 0) > 0.24) {
          const pr = mapLandmarkToCanvas(rw, width, height, config);
          return { x: pr.x, y: Math.max(height * 0.16, pr.y - this.radius * 0.2) };
        }
        return { x: width * 0.56, y: height * (techniqueId === 'bk_layup' ? 0.18 : 0.24) };
      }

      if (techniqueId === 'sb_lemparan_dalam') {
        if (lw && rw && (lw.visibility ?? 0) > 0.28 && (rw.visibility ?? 0) > 0.28) {
          const pl = mapLandmarkToCanvas(lw, width, height, config);
          const pr = mapLandmarkToCanvas(rw, width, height, config);
          return { x: (pl.x + pr.x) / 2, y: Math.max(this.radius * 0.9, (pl.y + pr.y) / 2 - this.radius * 0.18) };
        }
        const nose = landmarks[POSE_IDX.NOSE];
        if (nose && (nose.visibility ?? 0) > 0.35) {
          const pn = mapLandmarkToCanvas(nose, width, height, config);
          return { x: pn.x, y: Math.max(this.radius * 0.9, pn.y - height * 0.12) };
        }
        return { x: width * 0.5, y: height * 0.16 };
      }

      if (techniqueId === 'sb_sundulan') {
        const nose = landmarks[POSE_IDX.NOSE];
        if (nose && (nose.visibility ?? 0) > 0.35) {
          const pn = mapLandmarkToCanvas(nose, width, height, config);
          return { x: pn.x, y: Math.max(height * 0.16, pn.y - this.radius * 0.85) };
        }
        return { x: width * 0.5, y: height * 0.24 };
      }

      if (techniqueId === 'blocking') {
        if (lw && rw && (lw.visibility ?? 0) > 0.25 && (rw.visibility ?? 0) > 0.25) {
          const pl = mapLandmarkToCanvas(lw, width, height, config);
          const pr = mapLandmarkToCanvas(rw, width, height, config);
          return { x: (pl.x + pr.x) / 2, y: Math.max(this.radius * 0.9, Math.min(height * 0.34, (pl.y + pr.y) / 2)) };
        }
        return { x: width * 0.5, y: height * 0.22 };
      }

      if (techniqueId === 'smash') {
        if (rS && (rS.visibility ?? 0) > 0.3) {
          const prS = mapLandmarkToCanvas(rS, width, height, config);
          return { x: prS.x + width * 0.03, y: Math.max(height * 0.14, prS.y - height * 0.22) };
        }
        return { x: width * 0.57, y: height * 0.2 };
      }

      if (techniqueId === 'dig') {
        if (lw && rw && (lw.visibility ?? 0) > 0.25 && (rw.visibility ?? 0) > 0.25) {
          const pl = mapLandmarkToCanvas(lw, width, height, config);
          const pr = mapLandmarkToCanvas(rw, width, height, config);
          return { x: (pl.x + pr.x) / 2, y: Math.max(height * 0.52, Math.min(height * 0.82, (pl.y + pr.y) / 2)) };
        }
        return { x: width * 0.5, y: height * 0.64 };
      }

      if (techniqueId === 'sb_kiper') {
        const cornerX = this.gkCorner < 0 ? width * 0.26 : this.gkCorner > 0 ? width * 0.74 : width * 0.5;
        const cornerY = this.gkCorner === 0 ? height * 0.26 : height * 0.40;
        return { x: cornerX, y: cornerY };
      }

      if (techniqueId === 'sb_passing_dalam' || techniqueId === 'sb_kontrol_bola' || techniqueId === 'sb_menendang_punggung' || techniqueId === 'sb_dribbling') {
        const ra = landmarks[POSE_IDX.RIGHT_ANKLE];
        const la = landmarks[POSE_IDX.LEFT_ANKLE];
        const raOk = ra && (ra.visibility ?? 0) > 0.25 && ra.y < 0.97;
        const laOk = la && (la.visibility ?? 0) > 0.25 && la.y < 0.97;
        if (techniqueId === 'sb_dribbling') {
          const laneOffset = (this.dribbleLaneIdx - 1) * width * 0.13;
          const baseY = raOk ? mapLandmarkToCanvas(ra, width, height, config).y : laOk ? mapLandmarkToCanvas(la, width, height, config).y : height * 0.84;
          return {
            x: Math.max(width * 0.22, Math.min(width * 0.78, width * 0.5 + laneOffset)),
            y: Math.min(height - this.radius * 0.72, Math.max(height * 0.72, baseY - this.radius * 0.12)),
          };
        }
        if (techniqueId === 'sb_kontrol_bola' && raOk && laOk) {
          const pr = mapLandmarkToCanvas(ra, width, height, config);
          const pl = mapLandmarkToCanvas(la, width, height, config);
          return {
            x: (pr.x + pl.x) / 2,
            y: Math.min(height - this.radius * 0.72, Math.max(height * 0.72, (pr.y + pl.y) / 2 - this.radius * 0.12)),
          };
        }
        if (raOk) {
          const pr = mapLandmarkToCanvas(ra, width, height, config);
          return {
            x: pr.x,
            y: Math.min(height - this.radius * 0.72, Math.max(height * 0.72, pr.y - this.radius * 0.15)),
          };
        }
        if (laOk) {
          const pl = mapLandmarkToCanvas(la, width, height, config);
          return {
            x: pl.x,
            y: Math.min(height - this.radius * 0.72, Math.max(height * 0.72, pl.y - this.radius * 0.15)),
          };
        }
        return { x: width * 0.5, y: height * 0.84 };
      }

      // In servis_bawah, ball ALWAYS rests in the non-dominant LEFT hand (right hand strikes!)
      if (techniqueId === 'servis_bawah' && lw && (lw.visibility ?? 0) > 0.32) {
        const pl = mapLandmarkToCanvas(lw, width, height, config);
        return { x: pl.x, y: pl.y - this.radius * 0.52 };
      }

      // In servis_atas, target high overhead right above the hitting shoulder/wrist
      if (techniqueId === 'servis_atas') {
        const nose = landmarks[POSE_IDX.NOSE];
        if (rS && (rS.visibility ?? 0) > 0.32) {
          const prS = mapLandmarkToCanvas(rS, width, height, config);
          return { x: prS.x + width * 0.02, y: Math.max(height * 0.14, prS.y - height * 0.24) };
        }
        if (nose && (nose.visibility ?? 0) > 0.35) {
          const pn = mapLandmarkToCanvas(nose, width, height, config);
          return { x: pn.x + width * 0.06, y: Math.max(height * 0.14, pn.y - height * 0.16) };
        }
        return { x: width * 0.56, y: height * 0.22 };
      }

      // Target midpoint of both wrists for incoming passing_bawah / passing_atas arcs
      if (lw && rw && (lw.visibility ?? 0) > 0.32 && (rw.visibility ?? 0) > 0.32) {
        const pl = mapLandmarkToCanvas(lw, width, height, config);
        const pr = mapLandmarkToCanvas(rw, width, height, config);
        return { x: (pl.x + pr.x) / 2, y: (pl.y + pr.y) / 2 - this.radius * 0.25 };
      }

      if (lS && rS && (lS.visibility ?? 0) > 0.35 && (rS.visibility ?? 0) > 0.35) {
        const pl = mapLandmarkToCanvas(lS, width, height, config);
        const pr = mapLandmarkToCanvas(rS, width, height, config);
        const shSpan = Math.max(height * 0.12, Math.abs(pr.x - pl.x));
        return {
          x: (pl.x + pr.x) / 2 + (techniqueId === 'servis_bawah' ? -shSpan * 0.25 : 0),
          y: (pl.y + pr.y) / 2 + shSpan * 0.65,
        };
      }
    }

    if (techniqueId === 'bk_chest_pass' || techniqueId === 'bk_bounce_pass') {
      return { x: width * 0.5, y: height * 0.48 };
    }
    if (techniqueId === 'bk_overhead_pass') return { x: width * 0.5, y: height * 0.16 };
    if (techniqueId === 'bk_dribble') return { x: width * 0.62, y: height * 0.64 };
    if (techniqueId === 'bk_shooting' || techniqueId === 'bk_layup') {
      return { x: width * 0.56, y: height * (techniqueId === 'bk_layup' ? 0.18 : 0.24) };
    }
    if (techniqueId === 'blocking') return { x: width * 0.5, y: height * 0.22 };
    if (techniqueId === 'smash') return { x: width * 0.57, y: height * 0.2 };
    if (techniqueId === 'dig') return { x: width * 0.5, y: height * 0.64 };
    if (techniqueId === 'sb_kiper') {
      return {
        x: this.gkCorner < 0 ? width * 0.26 : this.gkCorner > 0 ? width * 0.74 : width * 0.5,
        y: this.gkCorner === 0 ? height * 0.26 : height * 0.40,
      };
    }
    if (techniqueId === 'sb_dribbling') {
      return { x: width * 0.5 + (this.dribbleLaneIdx - 1) * width * 0.13, y: height * 0.84 };
    }
    if (techniqueId === 'sb_passing_dalam' || techniqueId === 'sb_kontrol_bola' || techniqueId === 'sb_menendang_punggung') {
      return { x: width * 0.5, y: height * 0.84 };
    }
    if (techniqueId === 'sb_sundulan') {
      return { x: width * 0.5, y: height * 0.24 };
    }
    if (techniqueId === 'sb_lemparan_dalam') {
      return { x: width * 0.5, y: height * 0.16 };
    }

    return {
      x: techniqueId === 'servis_bawah' ? width * 0.42 : width * 0.5,
      y: height * 0.54,
    };
  }

  tossNow(
    width: number,
    height: number,
    techniqueId: TechniqueId,
    viewAngle: ViewAngle,
    landmarks?: PosePoint[] | null,
    config?: CalibrationConfig,
  ) {
    this.radius = Math.max(40, Math.min(72, height * 0.088));
    this.visualScale = 1;
    this.trail = [];
    this.hitCooldown = 0;
    this.holdElapsed = 0;
    this.state = 'incoming';
    this.lastTossSide = this.lastTossSide * -1;

    const hand = this.getHandAnchor(width, height, techniqueId, landmarks ?? null, config);

    if (
      techniqueId === 'bk_chest_pass' ||
      techniqueId === 'bk_bounce_pass' ||
      techniqueId === 'bk_overhead_pass'
    ) {
      // Ball comes straight from teammate ahead toward player's chest / overhead hands
      const startX = width * (0.5 + this.lastTossSide * 0.08);
      const startY = techniqueId === 'bk_bounce_pass' ? height * 0.62 : height * 0.42;
      const flyT = 1.02;
      this.x = startX;
      this.y = startY;
      this.visualScale = 0.52;
      this.vx = (hand.x - startX) / flyT;
      this.vy = (hand.y - startY) / flyT;
      this.vSpin = this.lastTossSide * 4.5;
    } else if (techniqueId === 'bk_dribble') {
      // Vertical bounce directly under the player's right hand!
      this.x = hand.x;
      this.y = height * 0.86;
      this.visualScale = 0.88;
      this.vx = 0;
      this.vy = -height * 0.48;
      this.vSpin = 3.2;
    } else if (techniqueId === 'bk_shooting' || techniqueId === 'bk_layup') {
      // Ready basketball held cleanly in shooting pocket awaiting upward shot push!
      this.state = 'held';
      this.goalHitPending = false;
      this.x = hand.x;
      this.y = hand.y;
      this.visualScale = 0.92;
      this.vx = 0;
      this.vy = 0;
      this.vSpin = 0;
    } else if (techniqueId === 'sb_lemparan_dalam') {
      // Ball held overhead between both hands until player throws forward with both hands
      this.state = 'held';
      this.x = hand.x;
      this.y = hand.y;
      this.visualScale = 0.88;
      this.vx = 0;
      this.vy = 0;
      this.vSpin = 0;
    } else if (techniqueId === 'blocking') {
      const startX = width * (0.5 + this.lastTossSide * 0.34);
      const startY = height * 0.16;
      const targetY = Math.max(height * 0.18, Math.min(height * 0.30, hand.y));
      const flyT = 1.08;
      this.x = startX;
      this.y = startY;
      this.visualScale = 0.62;
      this.vx = (hand.x - startX) / flyT;
      this.vy = (targetY - startY) / flyT;
      this.vSpin = this.lastTossSide * 5.0;
    } else if (techniqueId === 'smash') {
      const gravity = height * 0.44;
      const startX = Math.max(width * 0.25, hand.x - width * 0.12);
      const startY = height * 0.08;
      const initVy = -height * 0.06;
      const flyT = Math.max(0.68, (-initVy + Math.sqrt(Math.max(0, initVy * initVy + 2 * gravity * (hand.y - startY)))) / gravity);
      this.x = startX;
      this.y = startY;
      this.vx = (hand.x - startX) / flyT;
      this.vy = initVy;
      this.vSpin = 4.0;
    } else if (techniqueId === 'dig') {
      // Fast low incoming ball toward knees/hips
      const startX = width * (0.5 + this.lastTossSide * 0.38);
      const startY = height * 0.34;
      const targetY = Math.max(height * 0.56, Math.min(height * 0.78, hand.y));
      const flyT = 0.92;
      this.x = startX;
      this.y = startY;
      this.visualScale = 0.62;
      this.vx = (hand.x - startX) / flyT;
      this.vy = (targetY - startY) / flyT;
      this.vSpin = this.lastTossSide * 7.8;
    } else if (techniqueId === 'sb_kiper') {
      // Random shot aimed at left, upper center, or right corner of the goal mouth!
      const corners = [-1, 0, 1];
      this.gkCorner = corners[Math.floor(Math.random() * corners.length)];
      const cornerX = this.gkCorner < 0 ? width * 0.26 : this.gkCorner > 0 ? width * 0.74 : width * 0.5;
      const cornerY = this.gkCorner === 0 ? height * 0.26 : height * 0.40;
      const startX = width * 0.5 + (Math.random() - 0.5) * width * 0.1;
      const startY = height * 0.88;
      const flyT = 1.05;
      this.x = startX;
      this.y = startY;
      this.visualScale = 0.44;
      this.vx = (cornerX - startX) / flyT;
      this.vy = (cornerY - startY) / flyT;
      this.vSpin = this.gkCorner * 6.5;
    } else if (techniqueId === 'sb_dribbling') {
      // Ground ball weaves alternately across 3 orange cones (0 -> 1 -> 2 -> 1 -> 0)
      this.dribbleLaneIdx = (this.dribbleLaneIdx + 1) % 3;
      const laneX = width * 0.5 + (this.dribbleLaneIdx - 1) * width * 0.13;
      const startX = width * 0.5;
      const startY = height * 0.52;
      const targetY = Math.min(height - this.radius * 0.72, Math.max(height * 0.78, hand.y));
      const rollT = 1.25;
      this.x = startX;
      this.y = startY;
      this.visualScale = 0.46;
      this.vx = (laneX - startX) / rollT;
      this.vy = (targetY - startY) / rollT;
      this.vSpin = 7.2;
    } else if (techniqueId === 'sb_passing_dalam' || techniqueId === 'sb_kontrol_bola') {
      // ALWAYS roll straight FROM THE FRONT (grass horizon -> student's feet), never from behind/sides!
      const lateralJitter = this.lastTossSide * width * 0.025;
      const startX = width * 0.5 + lateralJitter;
      const startY = height * 0.48;
      const targetY = Math.min(height - this.radius * 0.72, Math.max(height * 0.78, hand.y));
      const rollTime = techniqueId === 'sb_kontrol_bola' ? 1.55 : 1.38;
      this.x = startX;
      this.y = startY;
      this.visualScale = 0.40; // starts far in front, grows as it rolls closer!
      this.vx = (hand.x - startX) / rollTime;
      this.vy = (targetY - startY) / rollTime;
      this.vSpin = 7.4;
      this.stopProgress = 0;
      this.controlOutTimer = 0;
    } else if (techniqueId === 'sb_menendang_punggung') {
      // DEAD STILL stationary ball locked on a white spot in front of the player!
      this.state = 'held';
      this.goalHitPending = false;
      this.spotX = Math.max(width * 0.25, Math.min(width * 0.75, hand.x));
      this.spotY = Math.min(height - this.radius * 0.72, Math.max(height * 0.8, hand.y));
      this.spotLocked = true;
      this.x = this.spotX;
      this.y = this.spotY;
      this.visualScale = 1;
      this.vx = 0;
      this.vy = 0;
      this.vSpin = 0;
    } else if (techniqueId === 'sb_sundulan') {
      // High lob arc toward student's forehead
      const gravity = height * 0.45;
      const startX = width * (0.5 + this.lastTossSide * 0.34);
      const startY = height * 0.14;
      const targetY = Math.max(height * 0.16, Math.min(height * 0.38, hand.y));
      const initVy = -height * 0.12;
      const flightTime = Math.max(
        0.75,
        (-initVy + Math.sqrt(Math.max(0, initVy * initVy + 2 * gravity * (targetY - startY)))) /
          gravity,
      );
      this.x = startX;
      this.y = startY;
      this.vx = (hand.x - startX) / flightTime;
      this.vy = initVy;
      this.vSpin = this.lastTossSide * 3.8;
    } else if (viewAngle === 'samping') {
      this.x = width * 0.96;
      this.y = techniqueId === 'passing_atas' ? height * 0.14 : height * 0.28;
      this.vx = -width * 0.28;
      this.vy = -height * 0.16;
      this.vSpin = -4.2;
    } else if (techniqueId === 'servis_bawah') {
      // Toss gently straight up right out of the player's LEFT hand so the RIGHT hand can strike it cleanly
      this.x = hand.x;
      this.y = hand.y;
      this.vx = width * 0.03; // drift slightly toward player's center/right swing path
      this.vy = -height * 0.34;
      this.vSpin = 2.0;
    } else if (techniqueId === 'servis_atas') {
      // Automatic overhead toss high above the player's hitting shoulder/head
      this.x = hand.x;
      this.y = Math.max(height * 0.30, hand.y + height * 0.14);
      this.vx = 0;
      this.vy = -height * 0.42;
      this.vSpin = 2.6;
    } else if (techniqueId === 'passing_bawah') {
      // Auto-toss on a smooth parabolic arc from upper corner straight to the player's forearms
      const gravity = height * 0.6;
      const startX = width * (0.5 + this.lastTossSide * 0.32);
      const startY = height * 0.14;
      const targetY = Math.max(height * 0.45, Math.min(height * 0.76, hand.y + this.radius * 0.25));
      const initVy = -height * 0.14;
      const flightTime = Math.max(
        0.55,
        (-initVy + Math.sqrt(Math.max(0, initVy * initVy + 2 * gravity * (targetY - startY)))) /
          gravity,
      );
      this.x = startX;
      this.y = startY;
      this.vx = (hand.x - startX) / flightTime;
      this.vy = initVy;
      this.vSpin = this.lastTossSide * 3.4;
    } else {
      // passing_atas: high arc from upper corner toward player's forehead
      const startX = width * (0.5 + this.lastTossSide * 0.3);
      this.x = startX;
      this.y = height * 0.06;
      this.vx = (hand.x - startX) * 0.85;
      this.vy = -height * 0.06;
      this.vSpin = this.lastTossSide * 3.6;
    }
  }

  private getTargetRing(
    width: number,
    height: number,
    techniqueId: TechniqueId,
    landmarks: PosePoint[] | null,
    config: CalibrationConfig,
  ): { x: number; y: number; r: number } {
    if (landmarks) {
      const lw = landmarks[POSE_IDX.LEFT_WRIST];
      const rw = landmarks[POSE_IDX.RIGHT_WRIST];
      const lwOk = lw && (lw.visibility ?? 0) > 0.35;
      const rwOk = rw && (rw.visibility ?? 0) > 0.35;

      if (techniqueId === 'bk_chest_pass' || techniqueId === 'bk_bounce_pass' || techniqueId === 'bk_overhead_pass') {
        if (lwOk && rwOk) {
          const pl = mapLandmarkToCanvas(lw, width, height, config);
          const pr = mapLandmarkToCanvas(rw, width, height, config);
          return { x: (pl.x + pr.x) / 2, y: (pl.y + pr.y) / 2, r: this.radius * 1.1 };
        }
        return { x: width * 0.5, y: height * (techniqueId === 'bk_overhead_pass' ? 0.16 : 0.48), r: this.radius * 1.1 };
      } else if (techniqueId === 'bk_dribble') {
        if (rwOk) {
          const pr = mapLandmarkToCanvas(rw, width, height, config);
          return { x: pr.x, y: Math.min(height * 0.84, Math.max(height * 0.52, pr.y + this.radius * 0.35)), r: this.radius * 1.15 };
        }
        return { x: width * 0.62, y: height * 0.64, r: this.radius * 1.15 };
      } else if (techniqueId === 'bk_shooting' || techniqueId === 'bk_layup') {
        const rW = landmarks[POSE_IDX.RIGHT_WRIST];
        if (rW && (rW.visibility ?? 0) > 0.25) {
          const pr = mapLandmarkToCanvas(rW, width, height, config);
          return { x: pr.x, y: Math.max(height * 0.15, pr.y - this.radius * 0.18), r: this.radius * 1.08 };
        }
        return { x: width * 0.56, y: height * 0.22, r: this.radius * 1.08 };
      } else if (techniqueId === 'sb_lemparan_dalam') {
        if (lwOk && rwOk) {
          const pl = mapLandmarkToCanvas(lw, width, height, config);
          const pr = mapLandmarkToCanvas(rw, width, height, config);
          return { x: (pl.x + pr.x) / 2, y: (pl.y + pr.y) / 2 - this.radius * 0.16, r: this.radius * 1.05 };
        }
        return { x: width * 0.5, y: height * 0.16, r: this.radius * 1.05 };
      } else if (techniqueId === 'sb_sundulan') {
        const nose = landmarks[POSE_IDX.NOSE];
        if (nose && (nose.visibility ?? 0) > 0.35) {
          const pn = mapLandmarkToCanvas(nose, width, height, config);
          return { x: pn.x, y: Math.max(height * 0.15, pn.y - this.radius * 0.72), r: this.radius * 1.05 };
        }
      } else if (techniqueId === 'sb_menendang_punggung' && this.spotLocked) {
        return { x: this.spotX, y: this.spotY, r: this.radius * 1.15 };
      } else if (techniqueId === 'blocking') {
        if (lwOk && rwOk) {
          const pl = mapLandmarkToCanvas(lw, width, height, config);
          const pr = mapLandmarkToCanvas(rw, width, height, config);
          return { x: (pl.x + pr.x) / 2, y: Math.min(height * 0.34, (pl.y + pr.y) / 2), r: this.radius * 1.15 };
        }
        return { x: width * 0.5, y: height * 0.22, r: this.radius * 1.15 };
      } else if (techniqueId === 'smash') {
        const rS = landmarks[POSE_IDX.RIGHT_SHOULDER];
        if (rS && (rS.visibility ?? 0) > 0.3) {
          const prS = mapLandmarkToCanvas(rS, width, height, config);
          return { x: prS.x + width * 0.03, y: Math.max(height * 0.14, prS.y - height * 0.22), r: this.radius * 1.1 };
        }
        return { x: width * 0.57, y: height * 0.2, r: this.radius * 1.1 };
      } else if (techniqueId === 'dig') {
        if (lwOk && rwOk) {
          const pl = mapLandmarkToCanvas(lw, width, height, config);
          const pr = mapLandmarkToCanvas(rw, width, height, config);
          return { x: (pl.x + pr.x) / 2, y: Math.max(height * 0.52, (pl.y + pr.y) / 2), r: this.radius * 1.1 };
        }
        return { x: width * 0.5, y: height * 0.64, r: this.radius * 1.1 };
      } else if (techniqueId === 'sb_kiper') {
        const cornerX = this.gkCorner < 0 ? width * 0.26 : this.gkCorner > 0 ? width * 0.74 : width * 0.5;
        const cornerY = this.gkCorner === 0 ? height * 0.26 : height * 0.40;
        return { x: cornerX, y: cornerY, r: this.radius * 1.18 };
      } else if (techniqueId === 'sb_dribbling') {
        const laneX = width * 0.5 + (this.dribbleLaneIdx - 1) * width * 0.13;
        return { x: laneX, y: height * 0.84, r: this.radius * 1.2 };
      } else if (techniqueId === 'sb_passing_dalam' || techniqueId === 'sb_kontrol_bola' || techniqueId === 'sb_menendang_punggung') {
        const ra = landmarks[POSE_IDX.RIGHT_ANKLE];
        const la = landmarks[POSE_IDX.LEFT_ANKLE];
        if (ra && (ra.visibility ?? 0) > 0.22 && ra.y < 0.97) {
          const pr = mapLandmarkToCanvas(ra, width, height, config);
          return {
            x: pr.x,
            y: Math.min(height - this.radius * 0.72, Math.max(height * 0.72, pr.y - this.radius * 0.12)),
            r: this.radius * 1.15,
          };
        }
        if (la && (la.visibility ?? 0) > 0.22 && la.y < 0.97) {
          const pl = mapLandmarkToCanvas(la, width, height, config);
          return {
            x: pl.x,
            y: Math.min(height - this.radius * 0.72, Math.max(height * 0.72, pl.y - this.radius * 0.12)),
            r: this.radius * 1.15,
          };
        }
        return { x: width * 0.5, y: height * 0.84, r: this.radius * 1.15 };
      } else if (techniqueId === 'passing_atas') {
        const nose = landmarks[POSE_IDX.NOSE];
        if (lwOk && rwOk) {
          const pl = mapLandmarkToCanvas(lw, width, height, config);
          const pr = mapLandmarkToCanvas(rw, width, height, config);
          return { x: (pl.x + pr.x) / 2, y: (pl.y + pr.y) / 2, r: this.radius * 0.98 };
        }
        if (nose && (nose.visibility ?? 0) > 0.45) {
          const pn = mapLandmarkToCanvas(nose, width, height, config);
          return { x: pn.x, y: Math.max(height * 0.12, pn.y - height * 0.14), r: this.radius * 0.92 };
        }
      } else if (techniqueId === 'servis_atas') {
        const rS = landmarks[POSE_IDX.RIGHT_SHOULDER];
        if (rS && (rS.visibility ?? 0) > 0.35) {
          const prS = mapLandmarkToCanvas(rS, width, height, config);
          return {
            x: prS.x + width * 0.02,
            y: Math.max(height * 0.14, prS.y - height * 0.22),
            r: this.radius * 1.02,
          };
        }
      } else if (techniqueId === 'servis_bawah') {
        // Show hit zone around player's LEFT hand (where the ball rests)
        if (lwOk) {
          const pl = mapLandmarkToCanvas(lw, width, height, config);
          return { x: pl.x, y: pl.y - this.radius * 0.52, r: this.radius * 1.05 };
        }
      } else if (lwOk && rwOk) {
        const pl = mapLandmarkToCanvas(lw, width, height, config);
        const pr = mapLandmarkToCanvas(rw, width, height, config);
        return { x: (pl.x + pr.x) / 2, y: (pl.y + pr.y) / 2 - this.radius * 0.15, r: this.radius * 0.95 };
      }
    }

    if (techniqueId === 'blocking') return { x: width * 0.5, y: height * 0.22, r: this.radius * 1.15 };
    if (techniqueId === 'smash') return { x: width * 0.57, y: height * 0.2, r: this.radius * 1.1 };
    if (techniqueId === 'dig') return { x: width * 0.5, y: height * 0.64, r: this.radius * 1.1 };
    if (techniqueId === 'sb_kiper') {
      const cornerX = this.gkCorner < 0 ? width * 0.26 : this.gkCorner > 0 ? width * 0.74 : width * 0.5;
      const cornerY = this.gkCorner === 0 ? height * 0.26 : height * 0.40;
      return { x: cornerX, y: cornerY, r: this.radius * 1.18 };
    }
    if (techniqueId === 'sb_dribbling') {
      return { x: width * 0.5 + (this.dribbleLaneIdx - 1) * width * 0.13, y: height * 0.84, r: this.radius * 1.2 };
    }
    if (techniqueId === 'sb_passing_dalam' || techniqueId === 'sb_kontrol_bola' || techniqueId === 'sb_menendang_punggung') {
      return { x: width * 0.5, y: height * 0.84, r: this.radius * 1.15 };
    }
    if (techniqueId === 'sb_sundulan') {
      return { x: width * 0.5, y: height * 0.24, r: this.radius * 1.0 };
    }
    if (techniqueId === 'sb_lemparan_dalam') {
      return { x: width * 0.5, y: height * 0.16, r: this.radius * 1.05 };
    }

    return {
      x: techniqueId === 'servis_bawah' ? width * 0.42 : width * 0.5,
      y: techniqueId === 'passing_atas' ? height * 0.22 : height * 0.58,
      r: this.radius * 0.95,
    };
  }

  /**
   * Checks real swept collision against the player's hands/forearms.
   * For servis_bawah, only the dominant RIGHT hand/forearm counts as the striker!
   */
  private checkCollision(
    width: number,
    height: number,
    techniqueId: TechniqueId,
    landmarks: PosePoint[] | null,
    config: CalibrationConfig,
  ): boolean {
    if (!landmarks) return false;
    const lw = landmarks[POSE_IDX.LEFT_WRIST];
    const rw = landmarks[POSE_IDX.RIGHT_WRIST];
    const le = landmarks[POSE_IDX.LEFT_ELBOW];
    const re = landmarks[POSE_IDX.RIGHT_ELBOW];

    const lwOk = lw && (lw.visibility ?? 0) > 0.18;
    const rwOk = rw && (rw.visibility ?? 0) > 0.18;
    const hitRadius = this.radius * 1.28;

    if (techniqueId === 'sb_sundulan') {
      const nose = landmarks[POSE_IDX.NOSE];
      if (nose && (nose.visibility ?? 0) > 0.32) {
        const pn = mapLandmarkToCanvas(nose, width, height, config);
        const headY = pn.y - this.radius * 0.6;
        return Math.hypot(this.x - pn.x, this.y - headY) <= hitRadius * 1.28;
      }
      return false;
    }

    if (
      techniqueId === 'bk_chest_pass' ||
      techniqueId === 'bk_bounce_pass' ||
      techniqueId === 'bk_overhead_pass' ||
      techniqueId === 'bk_dribble' ||
      techniqueId === 'bk_shooting' ||
      techniqueId === 'bk_layup'
    ) {
      const pad = techniqueId === 'bk_dribble' ? 1.55 : 1.38;
      if (lwOk && techniqueId !== 'bk_dribble') {
        const pl = mapLandmarkToCanvas(lw, width, height, config);
        if (Math.hypot(this.x - pl.x, this.y - pl.y) <= hitRadius * pad) return true;
      }
      if (rwOk) {
        const pr = mapLandmarkToCanvas(rw, width, height, config);
        if (Math.hypot(this.x - pr.x, this.y - pr.y) <= hitRadius * pad) return true;
      }
      if (lwOk && rwOk && techniqueId !== 'bk_dribble') {
        const pl = mapLandmarkToCanvas(lw, width, height, config);
        const pr = mapLandmarkToCanvas(rw, width, height, config);
        if (pointToSegmentDistance(this.x, this.y, pl.x, pl.y, pr.x, pr.y) <= hitRadius * 1.2) return true;
      }
      return false;
    }

    if (techniqueId === 'blocking' || techniqueId === 'sb_kiper') {
      // Generous reach against either wrist/elbow so real webcam saves & blocks feel crisp!
      const pad = techniqueId === 'sb_kiper' ? 1.48 : 1.38;
      if (lwOk) {
        const pl = mapLandmarkToCanvas(lw, width, height, config);
        if (Math.hypot(this.x - pl.x, this.y - pl.y) <= hitRadius * pad) return true;
        if (le && (le.visibility ?? 0) > 0.2) {
          const pe = mapLandmarkToCanvas(le, width, height, config);
          if (pointToSegmentDistance(this.x, this.y, pe.x, pe.y, pl.x, pl.y) <= hitRadius * (pad - 0.18)) return true;
        }
      }
      if (rwOk) {
        const pr = mapLandmarkToCanvas(rw, width, height, config);
        if (Math.hypot(this.x - pr.x, this.y - pr.y) <= hitRadius * pad) return true;
        if (re && (re.visibility ?? 0) > 0.2) {
          const pe = mapLandmarkToCanvas(re, width, height, config);
          if (pointToSegmentDistance(this.x, this.y, pe.x, pe.y, pr.x, pr.y) <= hitRadius * (pad - 0.18)) return true;
        }
      }
      return false;
    }

    if (techniqueId === 'sb_passing_dalam' || techniqueId === 'sb_kontrol_bola' || techniqueId === 'sb_menendang_punggung' || techniqueId === 'sb_dribbling') {
      const ra = landmarks[POSE_IDX.RIGHT_ANKLE];
      const la = landmarks[POSE_IDX.LEFT_ANKLE];
      const rk = landmarks[POSE_IDX.RIGHT_KNEE];
      const lk = landmarks[POSE_IDX.LEFT_KNEE];
      const padMul = this.state === 'controlling' ? 1.68 : 1.4;
      for (const [ank, kn] of [
        [ra, rk],
        [la, lk],
      ]) {
        if (ank && (ank.visibility ?? 0) > 0.16) {
          const pa = mapLandmarkToCanvas(ank, width, height, config);
          if (Math.hypot(this.x - pa.x, this.y - pa.y) <= hitRadius * padMul) return true;
          if (kn && (kn.visibility ?? 0) > 0.2) {
            const pk = mapLandmarkToCanvas(kn, width, height, config);
            if (pointToSegmentDistance(this.x, this.y, pk.x, pk.y, pa.x, pa.y) <= hitRadius * (padMul - 0.18)) {
              return true;
            }
          }
        }
      }
      if (this.sweepFootFrom && ra && (ra.visibility ?? 0) > 0.16) {
        const pa = mapLandmarkToCanvas(ra, width, height, config);
        if (
          pointToSegmentDistance(
            this.x,
            this.y,
            this.sweepFootFrom.x,
            this.sweepFootFrom.y,
            pa.x,
            pa.y,
          ) <= hitRadius * 1.35
        ) {
          return true;
        }
      }
      return false;
    }

    if (techniqueId === 'servis_bawah' || techniqueId === 'servis_atas' || techniqueId === 'smash') {
      // Dominant RIGHT forearm/hand + swept path between frames (prevents tunneling on fast swings!)
      if (rwOk) {
        const pr = mapLandmarkToCanvas(rw, width, height, config);
        if (Math.hypot(this.x - pr.x, this.y - pr.y) <= hitRadius * 1.15) return true;
        if (
          this.sweepRightFrom &&
          pointToSegmentDistance(
            this.x,
            this.y,
            this.sweepRightFrom.x,
            this.sweepRightFrom.y,
            pr.x,
            pr.y,
          ) <= hitRadius * 1.15
        ) {
          return true;
        }
        if (re && (re.visibility ?? 0) > 0.22) {
          const pe = mapLandmarkToCanvas(re, width, height, config);
          if (pointToSegmentDistance(this.x, this.y, pe.x, pe.y, pr.x, pr.y) <= hitRadius * 1.1) {
            return true;
          }
        }
      }
      return false;
    }

    if (techniqueId === 'passing_atas') {
      if (lwOk && rwOk) {
        const pl = mapLandmarkToCanvas(lw, width, height, config);
        const pr = mapLandmarkToCanvas(rw, width, height, config);
        const midDist = Math.hypot(this.x - (pl.x + pr.x) / 2, this.y - (pl.y + pr.y) / 2);
        return (
          midDist <= hitRadius * 1.2 ||
          pointToSegmentDistance(this.x, this.y, pl.x, pl.y, pr.x, pr.y) <= hitRadius
        );
      }
      return false;
    }

    // Passing bawah: bridge between both wrists, both forearms, AND swept inter-frame paths
    if (lwOk && rwOk) {
      const pl = mapLandmarkToCanvas(lw, width, height, config);
      const pr = mapLandmarkToCanvas(rw, width, height, config);
      if (pointToSegmentDistance(this.x, this.y, pl.x, pl.y, pr.x, pr.y) <= hitRadius * 1.15) {
        return true;
      }
    }
    if (lwOk) {
      const pl = mapLandmarkToCanvas(lw, width, height, config);
      if (
        this.sweepLeftFrom &&
        pointToSegmentDistance(
          this.x,
          this.y,
          this.sweepLeftFrom.x,
          this.sweepLeftFrom.y,
          pl.x,
          pl.y,
        ) <= hitRadius * 1.12
      ) {
        return true;
      }
      if (le && (le.visibility ?? 0) > 0.22) {
        const pe = mapLandmarkToCanvas(le, width, height, config);
        if (pointToSegmentDistance(this.x, this.y, pe.x, pe.y, pl.x, pl.y) <= hitRadius) return true;
      }
    }
    if (rwOk) {
      const pr = mapLandmarkToCanvas(rw, width, height, config);
      if (
        this.sweepRightFrom &&
        pointToSegmentDistance(
          this.x,
          this.y,
          this.sweepRightFrom.x,
          this.sweepRightFrom.y,
          pr.x,
          pr.y,
        ) <= hitRadius * 1.12
      ) {
        return true;
      }
      if (re && (re.visibility ?? 0) > 0.22) {
        const pe = mapLandmarkToCanvas(re, width, height, config);
        if (pointToSegmentDistance(this.x, this.y, pe.x, pe.y, pr.x, pr.y) <= hitRadius) return true;
      }
    }
    return false;
  }

  private evaluateAndLaunch(
    width: number,
    height: number,
    gravity: number,
    techniqueId: TechniqueId,
    landmarks: PosePoint[] | null,
    config: CalibrationConfig,
    evalStatus: MetricStatus | null,
    primaryFeedback: string,
    swingSpeed: number,
  ): BallEvent {
    const isRallyMode = techniqueId === 'passing_atas';
    const isSoccer = isSoccerTechnique(techniqueId);
    const isBasketball = isBasketballTechnique(techniqueId);
    const isControl =
      techniqueId === 'sb_kontrol_bola' ||
      techniqueId === 'blocking' ||
      techniqueId === 'dig' ||
      techniqueId === 'sb_kiper' ||
      techniqueId === 'sb_dribbling' ||
      techniqueId === 'bk_chest_pass' ||
      techniqueId === 'bk_bounce_pass' ||
      techniqueId === 'bk_overhead_pass' ||
      techniqueId === 'bk_dribble' ||
      techniqueId === 'bk_shooting' ||
      techniqueId === 'bk_layup';
    const isIdeal = evalStatus === 'ideal';
    const isNear = evalStatus === 'hampir';

    // Real physical swing tiers (reactive block/dig/save/dribble & kontrol do NOT require huge upward speed!)
    const noSwing = isControl ? false : swingSpeed < (isSoccer ? 0.24 : 0.32);
    const weakSwing = isControl ? false : swingSpeed >= (isSoccer ? 0.24 : 0.32) && swingSpeed < (isSoccer ? 0.42 : 0.52);
    const goodSwing = isControl ? true : swingSpeed >= (isSoccer ? 0.42 : 0.52);
    const power = Math.min(1, Math.max(0, (swingSpeed - 0.42) / 0.85));

    this.hitCooldown = 0.45;
    this.state = 'bounced';
    this.hits += 1;

    if (noSwing) {
      this.rally = 0;
      const dir = this.x >= width * 0.5 ? 1 : -1;
      this.vy = -height * 0.22;
      this.vx = dir * width * 0.1;
      this.vSpin = dir * 2.5;
      this.ripples.push({
        x: this.x,
        y: this.y,
        r: this.radius * 0.55,
        color: '#EF4444',
        alpha: 0.95,
        label:
          techniqueId === 'sb_lemparan_dalam'
            ? 'AYUN 2 TANGAN!'
            : techniqueId === 'sb_sundulan'
              ? 'DORONG DAHI!'
              : isSoccer
                ? 'AYUNKAN KAKI!'
                : 'AYUNKAN TANGAN!',
      });
      return {
        type: 'hit_weak',
        rally: 0,
        feedbackText:
          techniqueId === 'sb_lemparan_dalam'
            ? 'Ayunkan kedua tangan bersama melewati atas kepala!'
            : techniqueId === 'sb_sundulan'
              ? 'Dorong kepala sedikit ke depan saat bola di dahi!'
              : isSoccer
                ? 'Ayunkan kaki ke arah bola saat menyentuh lingkaran target!'
                : 'Tangan diam! Ayunkan lengan ke atas saat menyentuh bola.',
      };
    }

    if (weakSwing || (!isIdeal && !isNear)) {
      this.rally = 0;
      const dir = this.x >= width * 0.5 ? 1 : -1;
      this.vy = -height * (0.36 + (weakSwing ? 0.1 : 0.12));
      this.vx = dir * width * (weakSwing ? 0.18 : 0.34);
      this.vSpin = dir * 6.2;
      this.ripples.push({
        x: this.x,
        y: this.y,
        r: this.radius * 0.58,
        color: '#F59E0B',
        alpha: 0.95,
        label: weakSwing
          ? techniqueId === 'sb_lemparan_dalam'
            ? 'LEMPAR LEBIH KUAT!'
            : isSoccer
              ? 'TENDANG LEBIH KUAT!'
              : 'AYUN LEBIH KUAT!'
          : 'KOREKSI POSTUR!',
      });
      return {
        type: 'hit_weak',
        rally: 0,
        feedbackText: weakSwing
          ? techniqueId === 'sb_lemparan_dalam'
            ? 'Ayunan lemparan kurang bertenaga!'
            : isSoccer
              ? 'Ayunan kaki kurang kuat!'
              : 'Ayunan kurang kuat! Ayun lebih tinggi.'
          : primaryFeedback,
      };
    }

    // Good swing + solid form -> powerful launch scaled by real swing speed!
    this.rally += 1;

    if (techniqueId === 'bk_chest_pass' || techniqueId === 'bk_overhead_pass') {
      this.vy = -height * 0.42;
      this.vx = (width * 0.5 - this.x) * 0.4 + (Math.random() - 0.5) * width * 0.1;
      this.vSpin = 5.2;
    } else if (techniqueId === 'bk_bounce_pass') {
      // Crisp downward bounce into the floor marker
      this.vy = height * 0.55;
      this.vx = (width * 0.5 - this.x) * 0.35;
      this.vSpin = -4.2;
    } else if (techniqueId === 'bk_dribble') {
      // Soft rhythmic rebound back toward the floor
      this.vy = height * 0.44;
      this.vx = (Math.random() - 0.5) * width * 0.06;
      this.vSpin = 2.8;
    } else if (techniqueId === 'bk_shooting' || techniqueId === 'bk_layup') {
      // High parabolic arc aiming directly into the center of the drawn orange rim!
      const bh = Math.max(76, height * 0.16);
      const by = Math.max(48, height * 0.08);
      const rimY = by + bh - 6;
      this.shotTargetX = width * 0.5;
      this.shotTargetY = rimY;
      const flightTime = techniqueId === 'bk_layup' ? 0.54 : 0.74;
      this.vx = (this.shotTargetX - this.x) / flightTime;
      this.vy = (this.shotTargetY - this.y - 0.5 * gravity * flightTime * flightTime) / flightTime;
      this.vSpin = -7.2;
      this.goalHitPending = true;
    } else if (techniqueId === 'blocking') {
      // Stuffed block bounces crisply forward/back across the net tape!
      this.vy = -height * 0.48;
      this.vx = (width * 0.5 - this.x) * 0.5 + (Math.random() - 0.5) * width * 0.14;
      this.vSpin = 6.0;
    } else if (techniqueId === 'smash') {
      // Sharp downward spike into the opponent floor!
      this.vy = height * (0.76 + power * 0.28);
      this.vx = (width * 0.5 - this.x) * 0.35 + (Math.random() - 0.5) * width * 0.28;
      this.vSpin = 9.0;
    } else if (techniqueId === 'dig') {
      // Defensive dig pops high and controllable toward center setter area
      this.vy = -height * 0.92;
      this.vx = (width * 0.5 - this.x) * 0.45;
      this.vSpin = 3.2;
    } else if (techniqueId === 'sb_kiper') {
      // Clean parry deflects shot outward safely with green celebration flash!
      const sideDir = this.gkCorner < 0 ? -1 : this.gkCorner > 0 ? 1 : (Math.random() > 0.5 ? 1 : -1);
      this.vy = -height * 0.42;
      this.vx = sideDir * width * 0.55;
      this.vSpin = sideDir * 7.2;
      this.goalFlash = 1;
    } else if (techniqueId === 'sb_dribbling') {
      // Light rhythmic tap keeps ball bouncing gently near the next cone lane
      this.vy = -height * 0.32;
      this.vx = (Math.random() - 0.5) * width * 0.12;
      this.vSpin = 4.2;
    } else if (techniqueId === 'sb_lemparan_dalam') {
      // Clean overhead throw-in sailing forward with perspective shrink
      this.vy = -height * (0.58 + power * 0.2);
      this.vx = (width * 0.5 - this.x) * 0.45 + (Math.random() - 0.5) * width * 0.08;
      this.vSpin = 3.2;
    } else if (techniqueId === 'sb_kontrol_bola') {
      // Clean cushion: ball stops/hops gently near the feet
      this.vy = -height * 0.24;
      this.vx = (width * 0.5 - this.x) * 0.15;
      this.vSpin = 1.6;
    } else if (techniqueId === 'sb_passing_dalam') {
      // Clean ground pass straight forward/upward toward teammate
      this.vy = -height * (0.72 + power * 0.22);
      this.vx = (width * 0.5 - this.x) * 0.4;
      this.vSpin = 4.6 + power * 2.0;
    } else if (techniqueId === 'sb_menendang_punggung') {
      // Aim crisp shot RIGHT INTO the drawn goal mouth!
      const gw = Math.min(width * 0.38, 280);
      const gh = Math.max(66, height * 0.14);
      const gy = Math.max(58, height * 0.11);
      this.shotTargetX = width * 0.5 + (Math.random() - 0.5) * gw * 0.62;
      this.shotTargetY = gy + gh * (0.28 + Math.random() * 0.44);
      const flightTime = Math.max(0.46, 0.62 - power * 0.16);
      this.vx = (this.shotTargetX - this.x) / flightTime;
      this.vy = (this.shotTargetY - this.y - 0.5 * gravity * flightTime * flightTime) / flightTime;
      this.vSpin = 7.2 + power * 2.6;
      this.goalHitPending = true;
    } else if (techniqueId === 'sb_sundulan') {
      // Crisp header directed forward & upward
      this.vy = -height * (0.82 + power * 0.24);
      this.vx = (width * 0.5 - this.x) * 0.4 + (Math.random() - 0.5) * width * 0.1;
      this.vSpin = 5.4;
    } else if (techniqueId === 'servis_bawah' || techniqueId === 'servis_atas') {
      this.vy = -height * (0.98 + power * 0.36);
      this.vx = (width * 0.5 - this.x) * 0.35 + (Math.random() - 0.5) * width * 0.08;
      this.vSpin = 5.4 + power * 3.0;
    } else if (techniqueId === 'passing_bawah') {
      // Successful passing bawah flies high & forward (toward upper center / net) and never returns
      this.vy = -height * (0.98 + power * 0.32);
      this.vx = (width * 0.5 - this.x) * 0.42;
      this.vSpin = (this.x >= width * 0.5 ? -1 : 1) * (4.8 + power * 2.2);
    } else {
      // passing_atas continuous self-rally arc
      let targetX = width * 0.5;
      if (landmarks) {
        const lS = landmarks[POSE_IDX.LEFT_SHOULDER];
        const rS = landmarks[POSE_IDX.RIGHT_SHOULDER];
        if (lS && rS && (lS.visibility ?? 0) > 0.35 && (rS.visibility ?? 0) > 0.35) {
          const pl = mapLandmarkToCanvas(lS, width, height, config);
          const pr = mapLandmarkToCanvas(rS, width, height, config);
          targetX = (pl.x + pr.x) / 2;
        }
      }
      const safeTargetX = Math.max(
        width * 0.24,
        Math.min(width * 0.76, targetX + (Math.random() - 0.5) * width * 0.06),
      );
      const apexY = this.radius * 0.9;
      const riseHeight = Math.max(height * 0.28, this.y - apexY);
      const bounceSpeed = Math.sqrt(2 * gravity * riseHeight) * (0.98 + power * 0.14);
      const airTime = Math.max(0.85, (2 * bounceSpeed) / gravity);

      this.vy = -bounceSpeed;
      this.vx = (safeTargetX - this.x) / airTime;
      this.vSpin = (Math.random() > 0.5 ? 1 : -1) * 4.4;
    }

    this.ripples.push({
      x: this.x,
      y: this.y,
      r: this.radius * 0.6,
      color: '#10B981',
      alpha: 0.95,
      label:
        techniqueId === 'bk_chest_pass'
          ? this.rally >= 2
            ? `CHEST PASS ${this.rally}!`
            : 'PASSING CEPAT!'
          : techniqueId === 'bk_bounce_pass'
            ? this.rally >= 2
              ? `BOUNCE ${this.rally}!`
              : 'PANTUL PAS!'
            : techniqueId === 'bk_overhead_pass'
              ? this.rally >= 2
                ? `OVERHEAD ${this.rally}!`
                : 'OPERAN ATAS!'
              : techniqueId === 'bk_dribble'
                ? this.rally >= 2
                  ? `DRIBBLE ${this.rally}!`
                  : 'DRIBBLE RAPI!'
                : techniqueId === 'bk_shooting'
                  ? this.rally >= 2
                    ? `SWISH ${this.rally}!`
                    : 'TEMBAKAN BAGUS!'
                  : techniqueId === 'bk_layup'
                    ? this.rally >= 2
                      ? `LAY-UP ${this.rally}!`
                      : 'LAY-UP MULUS!'
                    : techniqueId === 'blocking'
                      ? this.rally >= 2
                        ? `BLOK ${this.rally}!`
                        : 'BLOK RAPAT!'
          : techniqueId === 'smash'
            ? this.rally >= 2
              ? `SMASH ${this.rally}!`
              : 'SMASH TAJAM!'
            : techniqueId === 'dig'
              ? this.rally >= 2
                ? `DIG ${this.rally}!`
                : 'DIG MANTAP!'
              : techniqueId === 'sb_kiper'
                ? this.rally >= 2
                  ? `TEPIISAN ${this.rally}!`
                  : 'TEPIISAN HEBAT!'
                : techniqueId === 'sb_dribbling'
                  ? this.rally >= 2
                    ? `DRIBBLE ${this.rally}!`
                    : 'DRIBBLE LINCAH!'
                  : techniqueId === 'sb_lemparan_dalam'
                    ? this.rally >= 2
                      ? `LEMPARAN ${this.rally}!`
                      : 'LEMPARAN SAH!'
                    : techniqueId === 'sb_kontrol_bola'
                      ? 'KONTROL MULUS!'
                      : techniqueId === 'sb_passing_dalam'
                        ? this.rally >= 2
                          ? `PASSING ${this.rally}!`
                          : 'PASSING MANTAP!'
                        : techniqueId === 'sb_menendang_punggung'
                          ? this.rally >= 2
                            ? `GOOOOL ${this.rally}!`
                            : 'TENDANGAN KERAS!'
                          : techniqueId === 'sb_sundulan'
                            ? this.rally >= 2
                              ? `SUNDULAN ${this.rally}!`
                              : 'SUNDULAN BAGUS!'
                            : techniqueId === 'passing_bawah'
                              ? goodSwing && this.rally >= 2
                                ? `SUKSES ${this.rally}!`
                                : 'PASSING BAGUS!'
                              : techniqueId === 'servis_atas'
                                ? this.rally >= 2
                                  ? `SERVIS ATAS ${this.rally}!`
                                  : 'SERVIS ATAS BAGUS!'
                                : techniqueId === 'servis_bawah'
                                  ? this.rally >= 2
                                    ? `SERVIS ${this.rally}!`
                                    : 'SERVIS BAGUS!'
                                  : isRallyMode && this.rally >= 2
                                    ? `RALI ${this.rally}!`
                                    : 'AYUNAN BAGUS!',
    });

    return {
      type: 'hit_ideal',
      rally: this.rally,
      feedbackText:
        isBasketball
          ? techniqueId === 'bk_shooting' || techniqueId === 'bk_layup'
            ? 'Hebat! Bola melengkung mulus menuju ring basket'
            : techniqueId === 'bk_dribble'
              ? 'Mantap! Ritme dribble rendah dan terkontrol'
              : 'Mantap! Operan basket tepat sasaran'
          : techniqueId === 'blocking'
            ? 'Mantap! Kedua tangan rapat menutup net'
          : techniqueId === 'smash'
            ? 'Hebat! Smash keras menukik ke lawan'
            : techniqueId === 'dig'
              ? 'Bagus! Bola keras diredam stabil ke atas'
              : techniqueId === 'sb_kiper'
                ? 'Refleks luar biasa! Tembakan berhasil ditepis'
                : techniqueId === 'sb_dribbling'
                  ? 'Lincah! Sentuhan dribbling tepat melewati cone'
                  : techniqueId === 'sb_lemparan_dalam'
                    ? 'Mantap! Lemparan 2 tangan sah dengan kaki menapak'
                    : techniqueId === 'sb_kontrol_bola'
                      ? 'Bagus! Bola tertahan tenang di kaki'
                      : techniqueId === 'sb_passing_dalam'
                        ? 'Mantap! Umpan kaki dalam terarah'
                        : techniqueId === 'sb_menendang_punggung'
                          ? 'Luar biasa! Bola melesat ke gawang'
                          : techniqueId === 'sb_sundulan'
                            ? 'Mantap! Sundulan dahi lurus kuat'
                            : techniqueId === 'passing_bawah'
                              ? 'Mantap! Bola melambung ke depan'
                              : techniqueId === 'servis_atas'
                                ? 'Mantap! Servis atas melaju ke depan'
                                : techniqueId === 'servis_bawah'
                                  ? 'Mantap! Servis kanan berhasil'
                                  : 'Mantap! Siap passing lagi',
    };
  }

  step(
    dt: number,
    width: number,
    height: number,
    techniqueId: TechniqueId,
    viewAngle: ViewAngle,
    landmarks: PosePoint[] | null,
    config: CalibrationConfig,
    evalStatus: MetricStatus | null,
    primaryFeedback: string,
    enabled: boolean,
    nowSec: number,
  ): BallEvent | null {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    this.radius = Math.max(40, Math.min(72, height * 0.088));

    // Decay swing speed memory cleanly between camera frames (520ms window for low-fps webcams)
    if (nowSec - this.peakSwingTimestamp > 0.52) {
      this.peakSwingUpSpeed = Math.max(0, this.peakSwingUpSpeed * 0.85);
    }
    if (nowSec - this.peakRightTimestamp > 0.52) {
      this.peakRightUpSpeed = Math.max(0, this.peakRightUpSpeed * 0.85);
    }
    if (nowSec - this.peakThrowTimestamp > 0.52) {
      this.peakThrowSpeed = Math.max(0, this.peakThrowSpeed * 0.85);
    }
    if (nowSec - this.peakFootTimestamp > 0.55) {
      this.peakFootSpeed = Math.max(0, this.peakFootSpeed * 0.84);
    }
    if (nowSec - this.peakHeadTimestamp > 0.52) {
      this.peakHeadSpeed = Math.max(0, this.peakHeadSpeed * 0.84);
    }
    if (this.goalFlash > 0) {
      this.goalFlash = Math.max(0, this.goalFlash - safeDt * 1.4);
    }

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.r += safeDt * width * 0.25;
      rp.alpha -= safeDt * 1.85;
      if (rp.alpha <= 0) this.ripples.splice(i, 1);
    }

    if (!enabled) return null;
    if (this.hitCooldown > 0) this.hitCooldown -= safeDt;

    const isGroundRoll =
      this.state === 'incoming' &&
      (techniqueId === 'sb_passing_dalam' ||
        techniqueId === 'sb_kontrol_bola' ||
        techniqueId === 'sb_dribbling');
    const isDirectLine =
      this.state === 'incoming' &&
      (techniqueId === 'blocking' ||
        techniqueId === 'dig' ||
        techniqueId === 'sb_kiper' ||
        techniqueId === 'bk_chest_pass' ||
        techniqueId === 'bk_bounce_pass' ||
        techniqueId === 'bk_overhead_pass');

    const gravity = isGroundRoll || isDirectLine
      ? 0
      : height *
        (techniqueId === 'servis_bawah'
          ? 0.38
          : techniqueId === 'servis_atas' || techniqueId === 'sb_sundulan' || techniqueId === 'smash'
            ? 0.44
            : techniqueId === 'passing_atas'
              ? 0.5
              : 0.6);

    if (this.state === 'waiting') {
      this.timer -= safeDt;
      if (this.timer <= 0) {
        if (techniqueId === 'sb_menendang_punggung') {
          this.tossNow(width, height, techniqueId, viewAngle, landmarks, config);
        } else if (viewAngle === 'depan' && techniqueId === 'servis_bawah') {
          this.state = 'held';
          this.holdElapsed = 0;
          this.visualScale = 1;
          this.trail = [];
        } else {
          this.tossNow(width, height, techniqueId, viewAngle, landmarks, config);
        }
      }
      return null;
    }

    if (this.state === 'controlling') {
      // Ball must smoothly decelerate AND STAY COMPLETELY STOPPED before counting as success!
      this.x += this.vx * safeDt;
      this.y += this.vy * safeDt;
      this.spin += this.vSpin * safeDt;
      const damp = Math.exp(-6.5 * safeDt);
      this.vx *= damp;
      this.vy *= damp;
      this.vSpin *= Math.exp(-7.5 * safeDt);
      this.visualScale = this.visualScale * 0.85 + 1.0 * 0.15;

      const footStillTouching = this.checkCollision(width, height, techniqueId, landmarks, config);
      // Use single-frame currentFootSpeed with higher threshold so 1-frame MediaPipe jitter won't abort stop
      const tooHardKick = this.currentFootSpeed > 1.35;
      if (tooHardKick) {
        // Kicked too hard instead of cushioning — bounce away and reset!
        this.state = 'bounced';
        this.rally = 0;
        this.hitCooldown = 0.45;
        this.stopProgress = 0;
        this.vy = -height * 0.46;
        this.vx = (this.x >= width * 0.5 ? 1 : -1) * width * 0.24;
        this.vSpin = 7.2;
        this.ripples.push({
          x: this.x,
          y: this.y,
          r: this.radius * 0.55,
          color: '#F59E0B',
          alpha: 0.95,
          label: 'TERLALU KERAS!',
        });
        return {
          type: 'hit_weak',
          rally: 0,
          feedbackText: 'Terlalu keras! Redam pelan sampai bola benar-benar berhenti.',
        };
      }

      if (footStillTouching) {
        this.controlOutTimer = 0;
        this.stopProgress = Math.min(1, this.stopProgress + safeDt * 1.45);
      } else {
        this.controlOutTimer += safeDt;
        this.stopProgress = Math.max(0, this.stopProgress - safeDt * 0.45);
      }

      if (this.stopProgress >= 1) {
        // Ball has completely stopped under student's control — NOW success!
        this.vx = 0;
        this.vy = 0;
        this.vSpin = 0;
        this.rally += 1;
        this.hits += 1;
        this.state = 'waiting';
        this.timer = 0.95;
        this.stopProgress = 0;
        this.ripples.push({
          x: this.x,
          y: this.y,
          r: this.radius * 0.65,
          color: '#10B981',
          alpha: 1,
          label: this.rally >= 2 ? `STOP SUKSES ${this.rally}!` : 'BOLA BERHENTI!',
        });
        return {
          type: 'hit_ideal',
          rally: this.rally,
          feedbackText: 'Mantap! Bola benar-benar berhenti dan terkontrol tenang.',
        };
      }

      if (this.controlOutTimer > 1.1) {
        this.state = 'bounced';
        this.rally = 0;
        this.stopProgress = 0;
        this.vy = height * 0.16;
        this.vx = (Math.random() - 0.5) * width * 0.1;
        this.ripples.push({
          x: this.x,
          y: this.y,
          r: this.radius * 0.55,
          color: '#EF4444',
          alpha: 0.9,
          label: 'BELUM BERHENTI!',
        });
        return {
          type: 'hit_weak',
          rally: 0,
          feedbackText: 'Bola lepas sebelum berhenti! Tahan kaki lebih tenang.',
        };
      }

      return null;
    }

    if (this.state === 'held') {
      if (techniqueId === 'sb_lemparan_dalam') {
        const hand = this.getHandAnchor(width, height, techniqueId, landmarks, config);
        this.x = hand.x;
        this.y = hand.y;
        this.vx = 0;
        this.vy = 0;
        this.vSpin = 0;
        this.visualScale = 0.88;
        this.holdElapsed += safeDt;

        // Detect two-handed overhead forward throw motion
        if (this.holdElapsed > 0.55 && this.hitCooldown <= 0 && this.peakThrowSpeed >= 0.34) {
          const ankL = landmarks?.[POSE_IDX.LEFT_ANKLE];
          const ankR = landmarks?.[POSE_IDX.RIGHT_ANKLE];
          const footLifted =
            Boolean(ankL && ankR && (ankL.visibility ?? 0) > 0.4 && (ankR.visibility ?? 0) > 0.4 && Math.abs(ankL.y - ankR.y) > 0.055);
          if (footLifted) {
            this.hitCooldown = 0.55;
            this.state = 'bounced';
            this.rally = 0;
            this.vy = -height * 0.25;
            this.vx = width * 0.14;
            this.vSpin = 5.5;
            this.ripples.push({
              x: this.x,
              y: this.y,
              r: this.radius * 0.55,
              color: '#EF4444',
              alpha: 0.95,
              label: 'KAKI TERANGKAT!',
            });
            return {
              type: 'hit_weak',
              rally: 0,
              feedbackText: 'Foul throw-in! Kedua kaki wajib tetap menapak tanah.',
            };
          }
          return this.evaluateAndLaunch(
            width,
            height,
            gravity,
            techniqueId,
            landmarks,
            config,
            evalStatus,
            primaryFeedback,
            this.peakThrowSpeed,
          );
        }
        return null;
      }

      if (techniqueId === 'sb_menendang_punggung') {
        // Keep the shooting ball 100% LOCKED DEAD STILL on the white ground spot!
        if (!this.spotLocked) {
          const hand = this.getHandAnchor(width, height, techniqueId, landmarks, config);
          this.spotX = Math.max(width * 0.25, Math.min(width * 0.75, hand.x));
          this.spotY = Math.min(height - this.radius * 0.72, Math.max(height * 0.8, hand.y));
          this.spotLocked = true;
        }
        this.x = this.spotX;
        this.y = this.spotY;
        this.vx = 0;
        this.vy = 0;
        this.vSpin = 0;
        this.visualScale = 1;
        this.holdElapsed += safeDt;

        // Launch ONLY when kicking foot actually strikes/sweeps through the stationary ball!
        const footHitBall = this.checkCollision(width, height, techniqueId, landmarks, config);
        if (this.holdElapsed > 0.28 && this.hitCooldown <= 0 && footHitBall && this.peakFootSpeed >= 0.30) {
          return this.evaluateAndLaunch(
            width,
            height,
            gravity,
            techniqueId,
            landmarks,
            config,
            evalStatus,
            primaryFeedback,
            this.peakFootSpeed,
          );
        }
        return null;
      }

      if (techniqueId === 'bk_shooting' || techniqueId === 'bk_layup') {
        const hand = this.getHandAnchor(width, height, techniqueId, landmarks, config);
        this.x = hand.x;
        this.y = hand.y;
        this.vx = 0;
        this.vy = 0;
        this.vSpin = 0;
        this.visualScale = 0.92;
        this.holdElapsed += safeDt;

        // Release when player pushes shooting hand upward (or holds form cleanly!)
        if (
          this.holdElapsed > 0.45 &&
          this.hitCooldown <= 0 &&
          (this.peakRightUpSpeed >= 0.34 || this.peakSwingUpSpeed >= 0.36)
        ) {
          return this.evaluateAndLaunch(
            width,
            height,
            gravity,
            techniqueId,
            landmarks,
            config,
            evalStatus,
            primaryFeedback,
            Math.max(this.peakRightUpSpeed, this.peakSwingUpSpeed),
          );
        }
        return null;
      }

      const hand = this.getHandAnchor(width, height, techniqueId, landmarks, config);
      this.x = hand.x;
      this.y = hand.y;
      this.vx = 0;
      this.vy = 0;
      this.holdElapsed += safeDt;

      if (techniqueId === 'servis_bawah' && viewAngle === 'depan') {
        // Ball stays resting in LEFT hand until the dominant RIGHT arm swings upward through it!
        if (this.holdElapsed > 0.25 && this.hitCooldown <= 0 && this.peakRightUpSpeed >= 0.42) {
          const hitByRight = this.checkCollision(width, height, techniqueId, landmarks, config);
          if (hitByRight || this.peakRightUpSpeed >= 0.58) {
            return this.evaluateAndLaunch(
              width,
              height,
              gravity,
              techniqueId,
              landmarks,
              config,
              evalStatus,
              primaryFeedback,
              this.peakRightUpSpeed,
            );
          }
        }
      } else {
        this.tossNow(width, height, techniqueId, viewAngle, landmarks, config);
      }
      return null;
    }

    this.vy += gravity * safeDt;
    this.x += this.vx * safeDt;
    this.y += this.vy * safeDt;
    this.spin += this.vSpin * safeDt;

    // Depth perspective scaling for soccer ground balls coming FROM front & shots flying TO goal!
    if (isGroundRoll) {
      const p = Math.max(0, Math.min(1, (this.y - height * 0.48) / (height * 0.36)));
      this.visualScale = 0.40 + p * 0.64;
    } else if (techniqueId === 'sb_kiper' && this.state === 'incoming') {
      const p = Math.max(0, Math.min(1, (height * 0.88 - this.y) / (height * 0.58)));
      this.visualScale = 0.44 + p * 0.64;
    } else if ((techniqueId === 'blocking' || techniqueId === 'dig') && this.state === 'incoming') {
      this.visualScale = Math.min(1.04, this.visualScale + safeDt * 0.48);
    } else if (
      this.state === 'bounced' &&
      (techniqueId === 'sb_passing_dalam' ||
        techniqueId === 'sb_menendang_punggung' ||
        techniqueId === 'sb_lemparan_dalam' ||
        techniqueId === 'bk_shooting' ||
        techniqueId === 'bk_layup') &&
      this.vy < -height * 0.14
    ) {
      this.visualScale = Math.max(0.42, this.visualScale - safeDt * 0.62);
    } else if (this.state === 'bounced' && techniqueId !== 'passing_atas' && this.vy < -height * 0.35) {
      this.visualScale = Math.min(1.85, this.visualScale + safeDt * 1.1);
    }

    // Crisp hardwood floor bounce for basketball Bounce Pass & Dribble
    if (
      (techniqueId === 'bk_bounce_pass' || techniqueId === 'bk_dribble') &&
      this.state === 'bounced' &&
      this.vy > 0 &&
      this.y >= height * 0.78
    ) {
      this.y = height * 0.78;
      this.vy = -height * (techniqueId === 'bk_bounce_pass' ? 0.58 : 0.48);
      this.ripples.push({
        x: this.x,
        y: this.y,
        r: this.radius * 0.4,
        color: '#FB923C',
        alpha: 0.9,
        label: techniqueId === 'bk_bounce_pass' ? 'PANTUL!' : 'DRIBBLE!',
      });
    }

    // Detect when soccer shot enters goal mouth OR basketball shot swishes through hoop!
    if (
      (techniqueId === 'sb_menendang_punggung' ||
        techniqueId === 'bk_shooting' ||
        techniqueId === 'bk_layup') &&
      this.state === 'bounced' &&
      this.goalHitPending &&
      this.y <= this.shotTargetY + this.radius * 0.45 &&
      this.vy >= -height * 0.35
    ) {
      this.goalHitPending = false;
      this.goalFlash = 1;
      const isBk = techniqueId === 'bk_shooting' || techniqueId === 'bk_layup';
      this.ripples.push({
        x: this.x,
        y: this.y,
        r: this.radius * 0.45,
        color: '#10B981',
        alpha: 1,
        label: isBk
          ? techniqueId === 'bk_layup'
            ? 'MASUK! +2'
            : this.rally >= 2
              ? `SWISH +3 (${this.rally}!)`
              : 'SWISH! +3'
          : this.rally >= 2
            ? `GOOOOL ${this.rally}!`
            : 'GOOOOL!',
      });
      this.state = 'waiting';
      this.timer = 0.85;
      this.visualScale = 1;
      this.trail = [];
      return null;
    }

    const drawRadius = this.radius * this.visualScale;
    this.trail.push({ x: this.x, y: this.y, r: drawRadius });
    if (this.trail.length > 11) this.trail.shift();

    const isRallyMode = techniqueId === 'passing_atas';
    if (isRallyMode && this.state === 'bounced' && this.vy >= height * 0.06) {
      this.state = 'incoming';
    }

    let event: BallEvent | null = null;

    // Wait until ball has begun descending after a self-toss (or always allow ground rolls / direct lines)
    const canHit =
      this.state === 'incoming' &&
      this.hitCooldown <= 0 &&
      (isGroundRoll || isDirectLine || this.vy > -height * 0.06);
    if (canHit) {
      const hit = this.checkCollision(width, height, techniqueId, landmarks, config);
      if (hit) {
        // Kontrol Bola MUST cushion & stop the ball completely instead of launching immediately!
        if (techniqueId === 'sb_kontrol_bola') {
          if (this.currentFootSpeed > 1.35) {
            this.state = 'bounced';
            this.rally = 0;
            this.hitCooldown = 0.45;
            this.vy = -height * 0.46;
            this.vx = (this.x >= width * 0.5 ? 1 : -1) * width * 0.22;
            this.vSpin = 7.0;
            this.ripples.push({
              x: this.x,
              y: this.y,
              r: this.radius * 0.55,
              color: '#F59E0B',
              alpha: 0.95,
              label: 'TERLALU KERAS!',
            });
            event = {
              type: 'hit_weak',
              rally: 0,
              feedbackText: 'Terlalu keras! Redam laju bola agar berhenti di kaki.',
            };
          } else {
            this.state = 'controlling';
            this.stopProgress = 0.14;
            this.controlOutTimer = 0;
            this.vx *= 0.28;
            this.vy *= 0.28;
            this.vSpin *= 0.35;
            this.ripples.push({
              x: this.x,
              y: this.y,
              r: this.radius * 0.45,
              color: '#38BDF8',
              alpha: 0.88,
              label: 'TAHAN... STOP!',
            });
          }
        } else {
          const swingSpeed =
            techniqueId === 'sb_passing_dalam' ||
            techniqueId === 'sb_menendang_punggung' ||
            techniqueId === 'sb_dribbling'
              ? this.peakFootSpeed
              : techniqueId === 'sb_sundulan'
                ? this.peakHeadSpeed
                : techniqueId === 'servis_bawah' ||
                    techniqueId === 'servis_atas' ||
                    techniqueId === 'smash'
                  ? Math.max(this.peakRightUpSpeed, this.peakSwingUpSpeed * 0.85)
                  : this.peakSwingUpSpeed;
          event = this.evaluateAndLaunch(
            width,
            height,
            gravity,
            techniqueId,
            landmarks,
            config,
            evalStatus,
            primaryFeedback,
            swingSpeed,
          );
        }
      }
    }

    const exitsTopOut =
      !isRallyMode &&
      this.state === 'bounced' &&
      this.y < -drawRadius * 1.15 &&
      this.vy < 0;

    if (
      this.y > height + drawRadius * 1.4 ||
      this.x < -drawRadius * 2 ||
      this.x > width + drawRadius * 2 ||
      exitsTopOut
    ) {
      if (this.state === 'incoming') {
        this.misses += 1;
        this.rally = 0;
        event = {
          type: 'miss',
          rally: 0,
          feedbackText:
            techniqueId === 'servis_bawah'
              ? 'Ayunkan tangan kanan ke bola!'
              : techniqueId === 'sb_passing_dalam' || techniqueId === 'sb_kontrol_bola'
                ? 'Terlewat! Arahkan kaki ke lingkaran target'
                : techniqueId === 'sb_sundulan'
                  ? 'Terlewat! Sambut bola dengan dahi'
                  : 'Terlewat! Arahkan tangan ke bola',
        };
      }
      this.state = 'waiting';
      this.timer = 0.55;
      this.visualScale = 1;
      this.trail = [];
    }

    return event;
  }

  draw(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    techniqueId: TechniqueId,
    landmarks: PosePoint[] | null,
    config: CalibrationConfig,
    enabled: boolean,
  ) {
    if (!enabled || isAthleticsTechnique(techniqueId)) return;
    ctx.save();

    const target = this.getTargetRing(width, height, techniqueId, landmarks, config);

    // Soccer: draw subtle perspective ground lane for front passes so ball clearly rolls on grass!
    if (techniqueId === 'sb_passing_dalam' || techniqueId === 'sb_kontrol_bola') {
      const topY = height * 0.48;
      const topHalfW = Math.max(26, width * 0.032);
      const botY = Math.min(height - 14, target.y + target.r * 0.45);
      const botHalfW = Math.max(76, target.r * 1.45);

      ctx.save();
      const laneGrad = ctx.createLinearGradient(0, topY, 0, botY);
      laneGrad.addColorStop(0, 'rgba(16, 185, 129, 0.05)');
      laneGrad.addColorStop(1, 'rgba(16, 185, 129, 0.20)');
      ctx.fillStyle = laneGrad;
      ctx.beginPath();
      ctx.moveTo(width * 0.5 - topHalfW, topY);
      ctx.lineTo(width * 0.5 + topHalfW, topY);
      ctx.lineTo(target.x + botHalfW, botY);
      ctx.lineTo(target.x - botHalfW, botY);
      ctx.closePath();
      ctx.fill();

      // Side perspective guide rails
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(width * 0.5 - topHalfW, topY);
      ctx.lineTo(target.x - botHalfW, botY);
      ctx.moveTo(width * 0.5 + topHalfW, topY);
      ctx.lineTo(target.x + botHalfW, botY);
      ctx.stroke();

      // Centerline arrow from front toward student's feet
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(width * 0.5, topY + 6);
      ctx.lineTo(target.x, botY - target.r * 0.55);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Soccer Dribbling: draw 3 bright orange slalom cones along the grass lane
    if (techniqueId === 'sb_dribbling') {
      const coneY = height * 0.80;
      for (let i = 0; i < 3; i++) {
        const cx = width * 0.5 + (i - 1) * width * 0.13;
        const activeLane = i === this.dribbleLaneIdx;
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(cx, coneY + 14, activeLane ? 22 : 17, 6, 0, 0, Math.PI * 2);
        ctx.fillStyle = activeLane ? 'rgba(250, 204, 21, 0.35)' : 'rgba(15, 23, 42, 0.35)';
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(cx, coneY - 22);
        ctx.lineTo(cx - 13, coneY + 14);
        ctx.lineTo(cx + 13, coneY + 14);
        ctx.closePath();
        ctx.fillStyle = activeLane ? '#FACC15' : '#F97316';
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
    }

    // Volleyball Blocking: subtle horizontal net tape across upper screen
    if (techniqueId === 'blocking') {
      const netY = height * 0.28;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
      ctx.fillRect(0, netY - 4, width, 8);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 1;
      for (let nx = 0; nx < width; nx += 32) {
        ctx.beginPath();
        ctx.moveTo(nx, netY + 4);
        ctx.lineTo(nx, netY + 64);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Basketball Shooting & Lay-Up: glass backboard, shooter's square, orange rim & net mesh!
    if (techniqueId === 'bk_shooting' || techniqueId === 'bk_layup') {
      const bw = Math.min(width * 0.28, 210);
      const bh = Math.max(76, height * 0.16);
      const bx = width * 0.5 - bw / 2;
      const by = Math.max(48, height * 0.08);
      ctx.save();
      ctx.fillStyle = `rgba(226, 232, 240, ${0.22 + this.goalFlash * 0.28})`;
      ctx.strokeStyle = this.goalFlash > 0.1 ? '#6EE7B7' : '#F8FAFC';
      ctx.lineWidth = 4;
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeRect(bx, by, bw, bh);

      // Red inner shooter's square
      const sw = bw * 0.36;
      const sh = bh * 0.42;
      ctx.strokeStyle = this.goalFlash > 0.1 ? '#10B981' : '#EF4444';
      ctx.lineWidth = 3;
      ctx.strokeRect(width * 0.5 - sw / 2, by + bh - sh - 10, sw, sh);

      // White net mesh hanging below rim
      const rimY = by + bh - 6;
      const rimHalf = Math.max(28, bw * 0.18);
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.72 + this.goalFlash * 0.28})`;
      ctx.lineWidth = 1.6;
      for (let i = -3; i <= 3; i++) {
        const tx = width * 0.5 + (i / 3) * rimHalf;
        const bxn = width * 0.5 + (i / 3) * (rimHalf * 0.58);
        ctx.beginPath();
        ctx.moveTo(tx, rimY);
        ctx.lineTo(bxn, rimY + 34);
        ctx.stroke();
      }
      // Orange breakaway rim
      ctx.strokeStyle = '#EA580C';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(width * 0.5 - rimHalf, rimY);
      ctx.lineTo(width * 0.5 + rimHalf, rimY);
      ctx.stroke();
      ctx.restore();
    }

    // Basketball Bounce Pass: floor bounce target marker ellipse
    if (techniqueId === 'bk_bounce_pass') {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(width * 0.5, height * 0.78, 52, 16, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(249, 115, 22, 0.22)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Soccer Shooting & Goalkeeper: keep wide goal frame & net mesh ALWAYS visible!
    if (techniqueId === 'sb_menendang_punggung' || techniqueId === 'sb_kiper') {
      const gw = Math.min(width * 0.38, 280);
      const gh = Math.max(66, height * 0.14);
      const gx = width * 0.5 - gw / 2;
      const gy = Math.max(58, height * 0.11);
      ctx.save();
      const flashAlpha = 0.12 + this.goalFlash * 0.38;
      ctx.fillStyle = `rgba(16, 185, 129, ${flashAlpha})`;
      ctx.fillRect(gx, gy, gw, gh);

      // Crisp diamond net grid lines
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.18 + this.goalFlash * 0.22})`;
      ctx.lineWidth = 1;
      for (let x = gx + 18; x < gx + gw; x += 22) {
        ctx.beginPath();
        ctx.moveTo(x, gy);
        ctx.lineTo(x, gy + gh);
        ctx.stroke();
      }
      for (let y = gy + 16; y < gy + gh; y += 18) {
        ctx.beginPath();
        ctx.moveTo(gx, y);
        ctx.lineTo(gx + gw, y);
        ctx.stroke();
      }

      // Goal posts & crossbar (bottom open on grass!)
      ctx.strokeStyle = this.goalFlash > 0.1 ? '#6EE7B7' : 'rgba(248, 250, 252, 0.9)';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(gx, gy + gh);
      ctx.lineTo(gx, gy);
      ctx.lineTo(gx + gw, gy);
      ctx.lineTo(gx + gw, gy + gh);
      ctx.stroke();
      ctx.restore();
    }

    if (this.state === 'incoming' || this.state === 'waiting') {
      const dist = Math.hypot(this.x - target.x, this.y - target.y);
      const near = this.state === 'incoming' && dist < this.radius * 3.4;
      ctx.beginPath();
      ctx.arc(target.x, target.y, target.r, 0, Math.PI * 2);
      ctx.strokeStyle = near ? 'rgba(16, 185, 129, 0.9)' : 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = near ? 3.5 : 2;
      ctx.setLineDash(near ? [] : [8, 8]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    for (const rp of this.ripples) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, rp.alpha);
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.strokeStyle = rp.color;
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.font = `700 ${Math.max(18, Math.round(height * 0.038))}px "Outfit", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(11, 18, 32, 0.88)';
      ctx.lineWidth = 5;
      ctx.strokeText(rp.label, rp.x, rp.y - rp.r * 0.45);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(rp.label, rp.x, rp.y - rp.r * 0.45);
      ctx.restore();
    }

    if (this.state === 'waiting') {
      ctx.restore();
      return;
    }

    if (this.state === 'controlling') {
      // Crisp radial stopping progress arc around the decelerating ball!
      const prog = Math.max(0, Math.min(1, this.stopProgress));
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius * 1.24, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.lineWidth = 7;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(
        this.x,
        this.y,
        this.radius * 1.24,
        -Math.PI / 2,
        -Math.PI / 2 + prog * Math.PI * 2,
      );
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 7;
      ctx.stroke();

      drawSoccerBall(ctx, this.x, this.y, this.radius * this.visualScale, this.spin);

      const hint = `TAHAN SAMPAI BERHENTI ${Math.round(prog * 100)}%`;
      ctx.font = `700 ${Math.max(14, Math.round(height * 0.025))}px "Outfit", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.strokeStyle = 'rgba(11, 18, 32, 0.92)';
      ctx.lineWidth = 4;
      ctx.strokeText(hint, this.x, this.y - this.radius * 1.38);
      ctx.fillStyle = '#6EE7B7';
      ctx.fillText(hint, this.x, this.y - this.radius * 1.38);

      ctx.restore();
      return;
    }

    if (this.state === 'held') {
      const isSoccer = isSoccerTechnique(techniqueId);
      if (isSoccer && techniqueId === 'sb_menendang_punggung') {
        // Crisp white penalty/shooting spot ellipse + dark contact shadow directly under the stationary ball
        ctx.beginPath();
        ctx.ellipse(this.x, this.y + this.radius * 0.8, this.radius * 0.82, this.radius * 0.24, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(this.x, this.y + this.radius * 0.78, this.radius * 0.56, this.radius * 0.16, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
        ctx.fill();
      }

      // Soft pulsing readiness ring around the stationary ball
      const pulse = 1 + Math.sin(this.holdElapsed * 6) * 0.08;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius * this.visualScale * 1.18 * pulse, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.stroke();
      ctx.setLineDash([]);

      if (isSoccer) {
        drawSoccerBall(ctx, this.x, this.y, this.radius * this.visualScale, 0);
      } else if (isBasketballTechnique(techniqueId)) {
        drawBasketball(ctx, this.x, this.y, this.radius * this.visualScale, 0);
      } else {
        drawMikasaVolleyball(ctx, this.x, this.y, this.radius * this.visualScale, 0);
      }

      const hint =
        techniqueId === 'bk_shooting'
          ? 'Dorong bola ke atas menuju ring!'
          : techniqueId === 'bk_layup'
            ? 'Angkat tangan tinggi & pantulkan lembut!'
            : techniqueId === 'sb_lemparan_dalam'
              ? 'Ayun 2 tangan ke depan — kaki tetap menapak!'
              : techniqueId === 'sb_menendang_punggung'
                ? 'Bola diam — ayun kaki & tendang ke gawang!'
                : 'Ayun tangan kanan!';
      const labelY =
        techniqueId === 'sb_lemparan_dalam'
          ? this.y + this.radius * this.visualScale * 1.55
          : this.y - this.radius * 1.28;
      ctx.font = `700 ${Math.max(14, Math.round(height * 0.024))}px "Outfit", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = techniqueId === 'sb_lemparan_dalam' ? 'top' : 'bottom';
      ctx.strokeStyle = 'rgba(11, 18, 32, 0.9)';
      ctx.lineWidth = 4;
      ctx.strokeText(hint, this.x, labelY);
      ctx.fillStyle = '#FEF08A';
      ctx.fillText(hint, this.x, labelY);

      ctx.restore();
      return;
    }

    const isSoccerTrail = isSoccerTechnique(techniqueId);
    const isBasketTrail = isBasketballTechnique(techniqueId);
    for (let i = 0; i < this.trail.length - 1; i++) {
      const pt = this.trail[i];
      const frac = (i + 1) / this.trail.length;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r * (0.35 + frac * 0.45), 0, Math.PI * 2);
      ctx.fillStyle = isBasketTrail
        ? `rgba(249, 115, 22, ${frac * 0.25})`
        : isSoccerTrail
          ? `rgba(255, 255, 255, ${frac * 0.24})`
          : `rgba(250, 204, 21, ${frac * 0.22})`;
      ctx.fill();
    }

    if (isBasketTrail) {
      drawBasketball(ctx, this.x, this.y, this.radius * this.visualScale, this.spin);
    } else if (isSoccerTrail) {
      // Draw ground contact shadow under rolling ground passes so depth reads unmistakably
      if (
        (techniqueId === 'sb_passing_dalam' || techniqueId === 'sb_kontrol_bola') &&
        this.state === 'incoming'
      ) {
        const sr = this.radius * this.visualScale;
        ctx.beginPath();
        ctx.ellipse(this.x, this.y + sr * 0.82, sr * 0.72, sr * 0.2, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
        ctx.fill();
      }
      drawSoccerBall(ctx, this.x, this.y, this.radius * this.visualScale, this.spin);
    } else {
      drawMikasaVolleyball(ctx, this.x, this.y, this.radius * this.visualScale, this.spin);
    }

    // Subtle top-edge marker only for returning passing_atas rally balls
    if (techniqueId === 'passing_atas' && this.y < -this.radius * 0.35) {
      const markerX = Math.max(40, Math.min(width - 40, this.x));
      ctx.beginPath();
      ctx.moveTo(markerX, 16);
      ctx.lineTo(markerX - 12, 34);
      ctx.lineTo(markerX + 12, 34);
      ctx.closePath();
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }
}

export function drawMikasaVolleyball(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rotationRad: number,
) {
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.45)';
  ctx.shadowBlur = Math.max(12, r * 0.35);
  ctx.shadowOffsetY = Math.max(4, r * 0.12);

  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#FACC15';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.clip();

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotationRad);

  ctx.fillStyle = '#1D4ED8';
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(r * 0.55, -r * 0.18, r * 1.05, -r * 0.42);
    ctx.arc(0, 0, r * 1.08, -0.4, 0.48);
    ctx.quadraticCurveTo(r * 0.42, r * 0.25, 0, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = Math.max(1.8, r * 0.048);
    ctx.beginPath();
    ctx.moveTo(-r * 0.05, 0);
    ctx.quadraticCurveTo(r * 0.5, -r * 0.18, r * 1.05, -r * 0.42);
    ctx.stroke();

    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = Math.max(1.2, r * 0.035);
    ctx.beginPath();
    ctx.moveTo(r * 0.15, r * 0.06);
    ctx.quadraticCurveTo(r * 0.55, r * 0.16, r * 0.95, r * 0.06);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  const shade = ctx.createRadialGradient(
    x - r * 0.34,
    y - r * 0.34,
    r * 0.08,
    x,
    y,
    r,
  );
  shade.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
  shade.addColorStop(0.32, 'rgba(255, 255, 255, 0.05)');
  shade.addColorStop(0.75, 'rgba(15, 23, 42, 0.12)');
  shade.addColorStop(1, 'rgba(15, 23, 42, 0.48)');
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = Math.max(2, r * 0.045);
  ctx.beginPath();
  ctx.arc(x, y, r - 1, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawSoccerBall(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rotationRad: number,
) {
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.45)';
  ctx.shadowBlur = Math.max(12, r * 0.35);
  ctx.shadowOffsetY = Math.max(4, r * 0.12);

  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#F8FAFC';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.clip();

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotationRad);

  // Classic dark central pentagon
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
    const px = Math.cos(a) * r * 0.38;
    const py = Math.sin(a) * r * 0.38;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // Radial seams + crisp hexagonal panel seams + outer pentagon patches
  const drawPentagon = (cx: number, cy: number, pr: number, rot: number) => {
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const pa = rot + (k * Math.PI * 2) / 5;
      const px = cx + Math.cos(pa) * pr;
      const py = cy + Math.sin(pa) * pr;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  };

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = Math.max(1.6, r * 0.04);
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
    const ix = Math.cos(a) * r * 0.38;
    const iy = Math.sin(a) * r * 0.38;
    const ox = Math.cos(a) * r * 0.86;
    const oy = Math.sin(a) * r * 0.86;
    ctx.beginPath();
    ctx.moveTo(ix, iy);
    ctx.lineTo(ox, oy);
    ctx.stroke();

    // Subtle curved hex ring seam connecting neighboring outer patches
    const nextA = ((i + 1) * Math.PI * 2) / 5 - Math.PI / 2;
    const midA = (a + nextA) / 2;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.quadraticCurveTo(
      Math.cos(midA) * r * 0.68,
      Math.sin(midA) * r * 0.68,
      Math.cos(nextA) * r * 0.86,
      Math.sin(nextA) * r * 0.86,
    );
    ctx.stroke();

    ctx.save();
    ctx.translate(Math.cos(a) * r * 0.94, Math.sin(a) * r * 0.94);
    ctx.rotate(a);
    // Perspective-foreshortened pentagon hugging the curved ball rim
    ctx.scale(0.76, 1.04);
    ctx.fillStyle = '#0F172A';
    drawPentagon(0, 0, r * 0.32, Math.PI / 5);
    ctx.restore();
  }
  ctx.restore();

  // 3D sphere shading
  const shade = ctx.createRadialGradient(
    x - r * 0.35,
    y - r * 0.35,
    r * 0.08,
    x,
    y,
    r,
  );
  shade.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
  shade.addColorStop(0.38, 'rgba(255, 255, 255, 0.02)');
  shade.addColorStop(0.76, 'rgba(15, 23, 42, 0.14)');
  shade.addColorStop(1, 'rgba(15, 23, 42, 0.52)');
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = Math.max(1.8, r * 0.04);
  ctx.beginPath();
  ctx.arc(x, y, r - 1, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawBasketball(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rotationRad: number,
) {
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.45)';
  ctx.shadowBlur = Math.max(12, r * 0.35);
  ctx.shadowOffsetY = Math.max(4, r * 0.12);

  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#EA580C';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.clip();

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotationRad);

  // Classic black rubber basketball seams
  ctx.strokeStyle = '#1E1B18';
  ctx.lineWidth = Math.max(2.2, r * 0.058);

  // Horizontal & vertical cross seams
  ctx.beginPath();
  ctx.moveTo(-r, 0);
  ctx.lineTo(r, 0);
  ctx.moveTo(0, -r);
  ctx.lineTo(0, r);
  ctx.stroke();

  // Curved side panel seams
  ctx.beginPath();
  ctx.arc(-r * 0.85, 0, r * 0.72, -0.95, 0.95);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(r * 0.85, 0, r * 0.72, Math.PI - 0.95, Math.PI + 0.95);
  ctx.stroke();

  ctx.restore();

  // Rich spherical highlight & contact shading
  const shade = ctx.createRadialGradient(
    x - r * 0.34,
    y - r * 0.34,
    r * 0.08,
    x,
    y,
    r,
  );
  shade.addColorStop(0, 'rgba(255, 237, 213, 0.58)');
  shade.addColorStop(0.32, 'rgba(255, 255, 255, 0.04)');
  shade.addColorStop(0.75, 'rgba(67, 20, 7, 0.22)');
  shade.addColorStop(1, 'rgba(28, 12, 5, 0.58)');
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(28, 12, 5, 0.45)';
  ctx.lineWidth = Math.max(1.8, r * 0.04);
  ctx.beginPath();
  ctx.arc(x, y, r - 1, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
