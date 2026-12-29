import * as THREE from 'three';
import {
  getSoccerPlayerCaption,
  PITCH_DIMENSIONS,
  type SoccerDrillId,
  type SoccerPlayerData,
  type SoccerTeamSide,
  type SoccerWorldDims,
} from './soccerData';
import type { SoccerAthleteRig } from './soccer3dBuilder';

export type SoccerPoseType =
  | 'idle'
  | 'ready'
  | 'run'
  | 'sprint_back'
  | 'jockey'
  | 'dribble'
  | 'pass_inside'
  | 'receive_cushion'
  | 'shoot_windup'
  | 'shoot_kick'
  | 'cross_kick'
  | 'throw_windup'
  | 'throw_release'
  | 'jump_header'
  | 'header_contest'
  | 'gk_ready'
  | 'gk_dive_left'
  | 'gk_dive_right'
  | 'celebrate';

export interface SoccerDrillPhase {
  label: string;
  caption: string;
  duration: number;
  actorId: string;
  actorPose: SoccerPoseType;
  actorMoveTo?: { x: number; z: number };
  receiverId?: string;
  receiverPose?: SoccerPoseType;
  receiverMoveTo?: { x: number; z: number };
  defenderId?: string;
  defenderPose?: SoccerPoseType;
  defenderMoveTo?: { x: number; z: number };
  gkId?: string;
  gkPose?: SoccerPoseType;
  gkMoveTo?: { x: number; z: number };
  /** Extra scripted players (e.g. box crowd during corner kick) */
  extras?: Array<{
    id: string;
    pose: SoccerPoseType;
    moveTo: { x: number; z: number };
  }>;
  ballStart: { x: number; y: number; z: number };
  ballEnd: { x: number; y: number; z: number };
  ballPeakY: number;
  /** Optional lateral curl for realistic banana crossing & corner kick! */
  curveZ?: number;
  arcColor: number;
  showGuide?: boolean;
  isStraightShot?: boolean;
  isGoal?: SoccerTeamSide;
  isDribbleCarry?: boolean;
  /** Ball stays held above thrower's head during throw-in windup */
  isThrowHold?: boolean;
  /** Optional dynamic offside line X & status badge for jebakan_offside drill */
  showOffsideLine?: boolean;
  offsideStatus?: 'ONSIDE' | 'OFFSIDE';
}

export interface SoccerDrillSequence {
  phases: SoccerDrillPhase[];
  totalDuration: number;
}

function pickSoccerPlayer(
  players: SoccerPlayerData[],
  team: SoccerTeamSide,
  preferredRoles: string[],
  fallbackPick: (list: SoccerPlayerData[]) => SoccerPlayerData | undefined,
  excludeIds: string[] = [],
): SoccerPlayerData | null {
  const all = players.filter((p) => p.team === team);
  if (all.length === 0) return null;
  const filtered = all.filter((p) => !excludeIds.includes(p.id));
  const pool = filtered.length > 0 ? filtered : all;
  for (const r of preferredRoles) {
    const found = pool.find((p) => p.roleCode === r);
    if (found) return found;
  }
  return fallbackPick(pool) ?? pool[0];
}

export function buildSoccerDrillSequence(
  drill: SoccerDrillId,
  players: SoccerPlayerData[],
  dims: SoccerWorldDims = PITCH_DIMENSIONS,
): SoccerDrillSequence | null {
  const BALL_R = dims.ballRadius;
  const sx = dims.halfLength / 17;
  const sz = dims.halfWidth / 11;
  const pt = (x: number, z: number) => ({
    x: Number((x * sx).toFixed(2)),
    z: Number((z * sz).toFixed(2)),
  });

  const cbBiru = pickSoccerPlayer(
    players,
    'biru',
    ['CB', 'LB', 'RB', 'WB'],
    (l) => [...l].sort((a, b) => a.x - b.x)[1] ?? l[0],
  );
  const fbBiru = pickSoccerPlayer(
    players,
    'biru',
    ['RB', 'LB', 'WB', 'LW', 'RW', 'RM', 'LM', 'CM'],
    (l) => [...l].sort((a, b) => b.z - a.z)[0],
    cbBiru ? [cbBiru.id] : [],
  );
  const cmBiru = pickSoccerPlayer(
    players,
    'biru',
    ['CM', 'CDM', 'CAM', 'LM', 'RM'],
    (l) => l[0],
    cbBiru ? [cbBiru.id] : [],
  );
  const wingBiru = pickSoccerPlayer(
    players,
    'biru',
    ['RW', 'LW', 'RM', 'LM', 'WB', 'RB', 'LB', 'CM'],
    (l) => [...l].sort((a, b) => Math.abs(b.z) - Math.abs(a.z))[0],
    [cbBiru?.id ?? '', cmBiru?.id ?? ''],
  );
  const stBiru = pickSoccerPlayer(
    players,
    'biru',
    ['ST', 'CAM', 'LW', 'RW', 'CM'],
    (l) => [...l].sort((a, b) => b.x - a.x)[0],
    [cbBiru?.id ?? '', cmBiru?.id ?? ''],
  );
  const defOranye = pickSoccerPlayer(
    players,
    'oranye',
    ['CB', 'LB', 'RB', 'WB', 'CDM', 'CM'],
    (l) => l.find((p) => p.roleCode !== 'GK') ?? l[0],
  );
  const def2Oranye = pickSoccerPlayer(
    players,
    'oranye',
    ['RB', 'LB', 'WB', 'CB', 'CDM', 'CM'],
    (l) => l.find((p) => p.roleCode !== 'GK') ?? l[0],
    defOranye ? [defOranye.id] : [],
  );
  const def3Oranye = pickSoccerPlayer(
    players,
    'oranye',
    ['LB', 'RB', 'CDM', 'CM', 'LM', 'RM'],
    (l) => l.find((p) => p.roleCode !== 'GK') ?? l[0],
    [defOranye?.id ?? '', def2Oranye?.id ?? ''],
  );
  const def4Oranye = pickSoccerPlayer(
    players,
    'oranye',
    ['CM', 'RM', 'LM', 'LW', 'RW', 'ST'],
    (l) => l.find((p) => p.roleCode !== 'GK') ?? l[0],
    [defOranye?.id ?? '', def2Oranye?.id ?? '', def3Oranye?.id ?? ''],
  );
  const gkOranye = pickSoccerPlayer(
    players,
    'oranye',
    ['GK'],
    (l) => [...l].sort((a, b) => b.x - a.x)[0],
  );

  if (!cbBiru || !fbBiru || !cmBiru || !wingBiru || !stBiru || !defOranye || !gkOranye) return null;

  const goalX = dims.halfLength - 0.12;
  const goalPostZ = dims.goalWidth * 0.34;
  const gkLineX = dims.halfLength - 0.95;
  const phases: SoccerDrillPhase[] = [];

  if (drill === 'umpan_dalam') {
    const p1 = pt(-9.8, -3.0);
    const p2 = pt(-3.8, 0.4);
    const p3 = pt(2.2, -2.0);
    const p4 = pt(-4.8, 4.6);

    phases.push(
      {
        label: '1/4 · PASSING DARI BELAKANG',
        caption: `${getSoccerPlayerCaption(cbBiru)} mengalirkan bola datar kaki dalam ke ${getSoccerPlayerCaption(cmBiru)}`,
        duration: 1.25,
        actorId: cbBiru.id,
        actorPose: 'pass_inside',
        actorMoveTo: p1,
        receiverId: cmBiru.id,
        receiverPose: 'receive_cushion',
        receiverMoveTo: p2,
        defenderId: defOranye.id,
        defenderPose: 'jockey',
        defenderMoveTo: pt(-1.2, 0.8),
        ballStart: { x: p1.x + 0.5, y: BALL_R, z: p1.z },
        ballEnd: { x: p2.x - 0.5, y: BALL_R, z: p2.z },
        ballPeakY: BALL_R + 0.04,
        arcColor: 0x38bdf8,
        showGuide: true,
      },
      {
        label: '2/4 · TERUSKAN KE DEPAN',
        caption: `${getSoccerPlayerCaption(cmBiru)} membuka kaki dalam & mengoper presisi melewati pressing lawan`,
        duration: 1.15,
        actorId: cmBiru.id,
        actorPose: 'pass_inside',
        actorMoveTo: p2,
        receiverId: stBiru.id,
        receiverPose: 'receive_cushion',
        receiverMoveTo: p3,
        defenderId: defOranye.id,
        defenderPose: 'sprint_back',
        defenderMoveTo: pt(3.2, -0.6),
        ballStart: { x: p2.x + 0.5, y: BALL_R, z: p2.z },
        ballEnd: { x: p3.x - 0.5, y: BALL_R, z: p3.z },
        ballPeakY: BALL_R + 0.04,
        arcColor: 0xfacc15,
        showGuide: true,
      },
      {
        label: '3/4 · SWITCH & KONTROL',
        caption: `${getSoccerPlayerCaption(stBiru)} mengalirkan bola ke sisi lebar untuk menghindari jebakan lawan`,
        duration: 1.35,
        actorId: stBiru.id,
        actorPose: 'pass_inside',
        actorMoveTo: p3,
        receiverId: wingBiru.id,
        receiverPose: 'receive_cushion',
        receiverMoveTo: p4,
        defenderId: defOranye.id,
        defenderPose: 'run',
        defenderMoveTo: pt(-1.0, 2.8),
        ballStart: { x: p3.x - 0.4, y: BALL_R, z: p3.z + 0.3 },
        ballEnd: { x: p4.x + 0.4, y: BALL_R, z: p4.z - 0.3 },
        ballPeakY: BALL_R + 0.06,
        arcColor: 0x34d399,
        showGuide: true,
      },
      {
        label: '4/4 · KEMBALI KE POROS',
        caption: `${getSoccerPlayerCaption(wingBiru)} mengembalikan bola datar ke ${getSoccerPlayerCaption(cbBiru)}`,
        duration: 1.35,
        actorId: wingBiru.id,
        actorPose: 'pass_inside',
        actorMoveTo: p4,
        receiverId: cbBiru.id,
        receiverPose: 'receive_cushion',
        receiverMoveTo: p1,
        defenderId: defOranye.id,
        defenderPose: 'run',
        defenderMoveTo: pt(-5.6, -1.2),
        ballStart: { x: p4.x - 0.4, y: BALL_R, z: p4.z - 0.3 },
        ballEnd: { x: p1.x + 0.4, y: BALL_R, z: p1.z + 0.3 },
        ballPeakY: BALL_R + 0.05,
        arcColor: 0x94a3b8,
        showGuide: true,
      },
    );
  } else if (drill === 'segitiga') {
    const a = pt(-8.6, -3.6);
    const b = pt(-1.4, 0.2);
    const c = pt(-6.8, 4.8);
    const bNext = pt(3.2, 2.2);

    phases.push(
      {
        label: '1/4 · SUDUT 1 (OPER)',
        caption: `${getSoccerPlayerCaption(cbBiru)} membuka segitiga pertama ke tengah`,
        duration: 1.05,
        actorId: cbBiru.id,
        actorPose: 'pass_inside',
        actorMoveTo: a,
        receiverId: cmBiru.id,
        receiverPose: 'receive_cushion',
        receiverMoveTo: b,
        defenderId: defOranye.id,
        defenderPose: 'run',
        defenderMoveTo: pt(-2.2, -1.4),
        ballStart: { x: a.x + 0.45, y: BALL_R, z: a.z + 0.25 },
        ballEnd: { x: b.x - 0.45, y: BALL_R, z: b.z - 0.2 },
        ballPeakY: BALL_R + 0.04,
        arcColor: 0x38bdf8,
        showGuide: true,
      },
      {
        label: '2/4 · SUDUT 2 (MOVE!)',
        caption: `${getSoccerPlayerCaption(cmBiru)} oper lalu langsung berlari mencari ruang bebas di belakang bek!`,
        duration: 1.1,
        actorId: cmBiru.id,
        actorPose: 'pass_inside',
        actorMoveTo: b,
        receiverId: wingBiru.id,
        receiverPose: 'receive_cushion',
        receiverMoveTo: c,
        defenderId: defOranye.id,
        defenderPose: 'jockey',
        defenderMoveTo: pt(-3.8, 2.2),
        ballStart: { x: b.x - 0.35, y: BALL_R, z: b.z + 0.3 },
        ballEnd: { x: c.x + 0.4, y: BALL_R, z: c.z - 0.25 },
        ballPeakY: BALL_R + 0.04,
        arcColor: 0xfacc15,
        showGuide: true,
      },
      {
        label: '3/4 · SUDUT 3 (TEROBOSAN)',
        caption: `${getSoccerPlayerCaption(wingBiru)} mengirim umpan terobosan segitiga ke ruang lari`,
        duration: 1.15,
        actorId: wingBiru.id,
        actorPose: 'pass_inside',
        actorMoveTo: c,
        receiverId: cmBiru.id,
        receiverPose: 'run',
        receiverMoveTo: bNext,
        defenderId: defOranye.id,
        defenderPose: 'sprint_back',
        defenderMoveTo: pt(1.5, 0.8),
        ballStart: { x: c.x + 0.4, y: BALL_R, z: c.z - 0.15 },
        ballEnd: { x: bNext.x - 0.45, y: BALL_R, z: bNext.z },
        ballPeakY: BALL_R + 0.06,
        arcColor: 0x34d399,
        showGuide: true,
      },
      {
        label: '4/4 · ULANGI POLA',
        caption: 'Bola dikembalikan rapi untuk pengulangan segitiga cepat',
        duration: 1.2,
        actorId: cmBiru.id,
        actorPose: 'pass_inside',
        actorMoveTo: bNext,
        receiverId: cbBiru.id,
        receiverPose: 'receive_cushion',
        receiverMoveTo: a,
        defenderId: defOranye.id,
        defenderPose: 'run',
        defenderMoveTo: pt(-2.8, -0.4),
        ballStart: { x: bNext.x - 0.5, y: BALL_R, z: bNext.z - 0.2 },
        ballEnd: { x: a.x + 0.4, y: BALL_R, z: a.z + 0.2 },
        ballPeakY: BALL_R + 0.05,
        arcColor: 0x94a3b8,
        showGuide: false,
      },
    );
  } else if (drill === 'dribble_shoot') {
    const startSt = pt(0.5, -1.8);
    const midSt = pt(6.6, -0.8);
    const shootSt = pt(10.8, -0.2);

    phases.push(
      {
        label: '1/4 · UMPAN TEROBOSAN',
        caption: `${getSoccerPlayerCaption(cmBiru)} melepas bola ke jalur lari ${getSoccerPlayerCaption(stBiru)}`,
        duration: 1.0,
        actorId: cmBiru.id,
        actorPose: 'pass_inside',
        actorMoveTo: pt(-4.6, 0.6),
        receiverId: stBiru.id,
        receiverPose: 'run',
        receiverMoveTo: startSt,
        defenderId: defOranye.id,
        defenderPose: 'jockey',
        defenderMoveTo: pt(7.2, 1.0),
        gkId: gkOranye.id,
        gkPose: 'gk_ready',
        gkMoveTo: { x: gkLineX, z: 0 },
        ballStart: { x: -4.2 * sx, y: BALL_R, z: 0.5 * sz },
        ballEnd: { x: startSt.x + 0.35, y: BALL_R, z: startSt.z },
        ballPeakY: BALL_R + 0.05,
        arcColor: 0x38bdf8,
        showGuide: true,
      },
      {
        label: '2/4 · DRIBBLE CEPAT!',
        caption: `${getSoccerPlayerCaption(stBiru)} menggiring kencang melewati pressing ketat bek lawan!`,
        duration: 1.38,
        actorId: stBiru.id,
        actorPose: 'dribble',
        actorMoveTo: midSt,
        defenderId: defOranye.id,
        defenderPose: 'sprint_back',
        defenderMoveTo: pt(8.4, 0.3),
        gkId: gkOranye.id,
        gkPose: 'gk_ready',
        gkMoveTo: { x: gkLineX, z: -0.35 * sz },
        ballStart: { x: startSt.x + 0.58, y: BALL_R, z: startSt.z },
        ballEnd: { x: midSt.x + 0.58, y: BALL_R, z: midSt.z },
        ballPeakY: BALL_R + 0.04,
        arcColor: 0xfacc15,
        showGuide: true,
        isDribbleCarry: true,
      },
      {
        label: '3/4 · ANCANG-ANCANG TEMBAK',
        caption: 'Kaki tumpuan mantap di samping bola, badan condong ke depan',
        duration: 0.68,
        actorId: stBiru.id,
        actorPose: 'shoot_windup',
        actorMoveTo: shootSt,
        defenderId: defOranye.id,
        defenderPose: 'sprint_back',
        defenderMoveTo: pt(9.5, 0.9),
        gkId: gkOranye.id,
        gkPose: 'gk_ready',
        gkMoveTo: { x: gkLineX, z: -0.25 * sz },
        ballStart: { x: midSt.x + 0.58, y: BALL_R, z: midSt.z },
        ballEnd: { x: shootSt.x + 0.55, y: BALL_R, z: shootSt.z },
        ballPeakY: BALL_R + 0.02,
        arcColor: 0xf97316,
        showGuide: false,
        isDribbleCarry: true,
      },
      {
        label: '4/4 · SHOOTING GOOOOL!',
        caption: `Tendangan punggung kaki keras ${getSoccerPlayerCaption(stBiru)} melesat ke pojok atas!`,
        duration: 0.65,
        actorId: stBiru.id,
        actorPose: 'shoot_kick',
        actorMoveTo: shootSt,
        defenderId: defOranye.id,
        defenderPose: 'jockey',
        defenderMoveTo: pt(10.0, 0.9),
        gkId: gkOranye.id,
        gkPose: 'gk_dive_left',
        gkMoveTo: { x: gkLineX, z: goalPostZ * 0.85 },
        ballStart: { x: shootSt.x + 0.55, y: BALL_R + 0.05, z: shootSt.z },
        ballEnd: { x: goalX + 0.65, y: dims.goalHeight * 0.72, z: goalPostZ },
        ballPeakY: dims.goalHeight * 0.78,
        arcColor: 0xef4444,
        showGuide: true,
        isStraightShot: true,
        isGoal: 'biru',
      },
      {
        label: 'SELEBRASI GOL!',
        caption: 'Bola merobek jaring gawang — tribun bersorak merayakan gol Tim Biru!',
        duration: 1.15,
        actorId: stBiru.id,
        actorPose: 'celebrate',
        actorMoveTo: pt(11.4, -1.4),
        receiverId: cmBiru.id,
        receiverPose: 'celebrate',
        receiverMoveTo: pt(3.2, 0.8),
        gkId: gkOranye.id,
        gkPose: 'gk_ready',
        gkMoveTo: { x: gkLineX, z: 0 },
        ballStart: { x: goalX + 0.65, y: dims.goalHeight * 0.72, z: goalPostZ },
        ballEnd: { x: goalX + 0.85, y: BALL_R, z: goalPostZ * 0.75 },
        ballPeakY: dims.goalHeight * 0.72,
        arcColor: 0xef4444,
        showGuide: false,
      },
    );
  } else if (drill === 'crossing_sundul') {
    const wingStart = pt(4.5, 7.6);
    const wingCross = pt(13.8, 8.4);
    const stJump = pt(12.6, 0.0);

    phases.push(
      {
        label: '1/4 · BUKA KE SAYAP',
        caption: `${getSoccerPlayerCaption(cmBiru)} mengalirkan bola lebar ke ${getSoccerPlayerCaption(wingBiru)}`,
        duration: 1.05,
        actorId: cmBiru.id,
        actorPose: 'pass_inside',
        actorMoveTo: pt(-2.0, 1.4),
        receiverId: wingBiru.id,
        receiverPose: 'run',
        receiverMoveTo: wingStart,
        defenderId: defOranye.id,
        defenderPose: 'run',
        defenderMoveTo: pt(9.8, 3.0),
        gkId: gkOranye.id,
        gkPose: 'gk_ready',
        gkMoveTo: { x: gkLineX, z: 0.6 * sz },
        ballStart: { x: -1.5 * sx, y: BALL_R, z: 1.5 * sz },
        ballEnd: { x: wingStart.x + 0.35, y: BALL_R, z: wingStart.z },
        ballPeakY: BALL_R + 0.08,
        arcColor: 0x38bdf8,
        showGuide: true,
      },
      {
        label: '2/4 · SPRINT SAYAP',
        caption: `${getSoccerPlayerCaption(wingBiru)} menggiring cepat menyusuri garis tepi lapangan`,
        duration: 1.28,
        actorId: wingBiru.id,
        actorPose: 'dribble',
        actorMoveTo: wingCross,
        receiverId: stBiru.id,
        receiverPose: 'run',
        receiverMoveTo: pt(10.6, -0.6),
        defenderId: defOranye.id,
        defenderPose: 'sprint_back',
        defenderMoveTo: pt(11.8, 1.1),
        gkId: gkOranye.id,
        gkPose: 'gk_ready',
        gkMoveTo: { x: gkLineX, z: 0.75 * sz },
        ballStart: { x: wingStart.x + 0.55, y: BALL_R, z: wingStart.z },
        ballEnd: { x: wingCross.x + 0.55, y: BALL_R, z: wingCross.z },
        ballPeakY: BALL_R + 0.04,
        arcColor: 0xfacc15,
        showGuide: true,
        isDribbleCarry: true,
      },
      {
        label: '3/4 · CROSSING MELENGKUNG!',
        caption: 'Umpan silang lambung melengkung masuk ke kotak penalti — bek & striker berduel di udara!',
        duration: 1.25,
        actorId: wingBiru.id,
        actorPose: 'cross_kick',
        actorMoveTo: wingCross,
        receiverId: stBiru.id,
        receiverPose: 'run',
        receiverMoveTo: stJump,
        defenderId: defOranye.id,
        defenderPose: 'jockey',
        defenderMoveTo: pt(12.2, 1.15),
        gkId: gkOranye.id,
        gkPose: 'gk_ready',
        gkMoveTo: { x: gkLineX, z: 0.1 },
        ballStart: { x: wingCross.x + 0.35, y: BALL_R + 0.1, z: wingCross.z - 0.3 },
        ballEnd: { x: stJump.x, y: 2.38, z: stJump.z },
        ballPeakY: 4.55,
        curveZ: 2.3 * sz,
        arcColor: 0x34d399,
        showGuide: true,
      },
      {
        label: '4/4 · SUNDULAN GOOOOL!',
        caption: `${getSoccerPlayerCaption(stBiru)} memenangkan duel udara & menyundul tajam dengan dahi!`,
        duration: 0.58,
        actorId: stBiru.id,
        actorPose: 'jump_header',
        actorMoveTo: stJump,
        defenderId: defOranye.id,
        defenderPose: 'ready',
        defenderMoveTo: pt(12.1, 1.2),
        gkId: gkOranye.id,
        gkPose: 'gk_dive_right',
        gkMoveTo: { x: gkLineX, z: -goalPostZ * 0.85 },
        ballStart: { x: stJump.x, y: 2.38, z: stJump.z },
        ballEnd: { x: goalX + 0.65, y: dims.goalHeight * 0.58, z: -goalPostZ },
        ballPeakY: 2.38,
        arcColor: 0xef4444,
        showGuide: true,
        isStraightShot: true,
        isGoal: 'biru',
      },
      {
        label: 'SELEBRASI SUNDULAN!',
        caption: 'Sundulan dahi terarah tidak terjangkau kiper — Gol indah kerja sama sayap!',
        duration: 1.1,
        actorId: stBiru.id,
        actorPose: 'celebrate',
        actorMoveTo: stJump,
        receiverId: wingBiru.id,
        receiverPose: 'celebrate',
        receiverMoveTo: pt(13.0, 5.5),
        ballStart: { x: goalX + 0.65, y: dims.goalHeight * 0.58, z: -goalPostZ },
        ballEnd: { x: goalX + 0.85, y: BALL_R, z: -goalPostZ * 0.72 },
        ballPeakY: dims.goalHeight * 0.58,
        arcColor: 0xef4444,
        showGuide: false,
      },
    );
  } else if (drill === 'lemparan_dalam') {
    // Throw-In (Lemparan Ke Dalam) on the clearly visible near touchline (+Z)!
    const throwSpot = { x: 2.8 * sx, z: dims.halfWidth + 0.55 };
    const recvSpot = pt(6.4, 5.6);
    const runFwd = pt(10.8, 2.2);

    phases.push(
      {
        label: '1/4 · BOLA KELUAR GARIS TEPI',
        caption: `Bola keluar garis samping — ${getSoccerPlayerCaption(fbBiru)} bersiap lemparan ke dalam (throw-in)`,
        duration: 1.05,
        actorId: fbBiru.id,
        actorPose: 'run',
        actorMoveTo: throwSpot,
        receiverId: cmBiru.id,
        receiverPose: 'run',
        receiverMoveTo: pt(4.8, 7.0),
        defenderId: defOranye.id,
        defenderPose: 'jockey',
        defenderMoveTo: pt(6.8, 4.4),
        ballStart: { x: 1.2 * sx, y: BALL_R, z: dims.halfWidth - 1.6 },
        ballEnd: { x: throwSpot.x, y: BALL_R, z: dims.halfWidth + 0.1 },
        ballPeakY: BALL_R + 0.08,
        arcColor: 0x94a3b8,
        showGuide: true,
      },
      {
        label: '2/4 · ANCANG-ANCANG THROW-IN',
        caption: 'Kedua kaki menapak di luar garis tepi, bola diangkat dua tangan di belakang kepala!',
        duration: 0.95,
        actorId: fbBiru.id,
        actorPose: 'throw_windup',
        actorMoveTo: throwSpot,
        receiverId: cmBiru.id,
        receiverPose: 'ready',
        receiverMoveTo: recvSpot,
        defenderId: defOranye.id,
        defenderPose: 'jockey',
        defenderMoveTo: pt(7.2, 4.2),
        ballStart: { x: throwSpot.x, y: 2.38, z: throwSpot.z + 0.12 },
        ballEnd: { x: throwSpot.x, y: 2.38, z: throwSpot.z + 0.12 },
        ballPeakY: 2.38,
        arcColor: 0xfacc15,
        showGuide: false,
        isThrowHold: true,
      },
      {
        label: '3/4 · LEMPARAN DUA TANGAN!',
        caption: `${getSoccerPlayerCaption(fbBiru)} melempar bola dari atas kepala ke ${getSoccerPlayerCaption(cmBiru)} yang membuka ruang`,
        duration: 1.05,
        actorId: fbBiru.id,
        actorPose: 'throw_release',
        actorMoveTo: throwSpot,
        receiverId: cmBiru.id,
        receiverPose: 'receive_cushion',
        receiverMoveTo: recvSpot,
        defenderId: defOranye.id,
        defenderPose: 'run',
        defenderMoveTo: pt(7.6, 5.2),
        ballStart: { x: throwSpot.x, y: 2.28, z: throwSpot.z - 0.15 },
        ballEnd: { x: recvSpot.x, y: 0.72, z: recvSpot.z },
        ballPeakY: 3.1,
        arcColor: 0x38bdf8,
        showGuide: true,
      },
      {
        label: '4/4 · KONTROL & SERANG BALIK',
        caption: `${getSoccerPlayerCaption(cmBiru)} meredam bola lalu mengirim umpan terobosan ke ${getSoccerPlayerCaption(stBiru)}`,
        duration: 1.15,
        actorId: cmBiru.id,
        actorPose: 'pass_inside',
        actorMoveTo: recvSpot,
        receiverId: stBiru.id,
        receiverPose: 'run',
        receiverMoveTo: runFwd,
        defenderId: defOranye.id,
        defenderPose: 'sprint_back',
        defenderMoveTo: pt(9.8, 3.0),
        ballStart: { x: recvSpot.x + 0.35, y: BALL_R, z: recvSpot.z - 0.2 },
        ballEnd: { x: runFwd.x - 0.4, y: BALL_R, z: runFwd.z },
        ballPeakY: BALL_R + 0.08,
        arcColor: 0x34d399,
        showGuide: true,
      },
    );
  } else if (drill === 'tendangan_sudut') {
    // Corner Kick (Tendangan Sudut / Crossing dari Garis Pojok!)
    const cornerSpot = { x: dims.halfLength - 0.18, z: dims.halfWidth - 0.18 };
    const stStart = pt(10.6, -1.6);
    const stHeader = pt(13.0, 0.2);
    const defContest = pt(12.8, 1.3);

    const extrasList: Array<{ id: string; pose: SoccerPoseType; moveTo: { x: number; z: number } }> = [
      { id: cmBiru.id, pose: 'run', moveTo: pt(11.6, 2.5) },
    ];
    if (def2Oranye) {
      extrasList.push({ id: def2Oranye.id, pose: 'jockey', moveTo: pt(13.5, -1.8) });
    }

    phases.push(
      {
        label: '1/5 · PERSIAPAN CORNER KICK',
        caption: `${getSoccerPlayerCaption(wingBiru)} meletakkan bola di busur sudut — pemain berjaga ketat di kotak penalti!`,
        duration: 1.15,
        actorId: wingBiru.id,
        actorPose: 'shoot_windup',
        actorMoveTo: { x: cornerSpot.x + 0.55, z: cornerSpot.z + 0.55 },
        receiverId: stBiru.id,
        receiverPose: 'jockey',
        receiverMoveTo: stStart,
        defenderId: defOranye.id,
        defenderPose: 'jockey',
        defenderMoveTo: pt(12.4, 0.5),
        gkId: gkOranye.id,
        gkPose: 'gk_ready',
        gkMoveTo: { x: gkLineX, z: 0.45 * sz },
        extras: extrasList,
        ballStart: { x: cornerSpot.x, y: BALL_R, z: cornerSpot.z },
        ballEnd: { x: cornerSpot.x, y: BALL_R, z: cornerSpot.z },
        ballPeakY: BALL_R,
        arcColor: 0xfacc15,
        showGuide: false,
      },
      {
        label: '2/5 · CROSSING GARIS POJOK!',
        caption: 'Tendangan sudut melengkung tajam (in-swinger) melambung dari garis pojok ke depan gawang!',
        duration: 1.35,
        actorId: wingBiru.id,
        actorPose: 'cross_kick',
        actorMoveTo: { x: cornerSpot.x + 0.35, z: cornerSpot.z + 0.35 },
        receiverId: stBiru.id,
        receiverPose: 'run',
        receiverMoveTo: stHeader,
        defenderId: defOranye.id,
        defenderPose: 'jockey',
        defenderMoveTo: defContest,
        gkId: gkOranye.id,
        gkPose: 'gk_ready',
        gkMoveTo: { x: gkLineX, z: 0.2 * sz },
        extras: extrasList,
        ballStart: { x: cornerSpot.x, y: BALL_R + 0.08, z: cornerSpot.z },
        ballEnd: { x: stHeader.x, y: 2.38, z: stHeader.z },
        ballPeakY: 4.85,
        curveZ: -2.85 * sz,
        arcColor: 0x34d399,
        showGuide: true,
      },
      {
        label: '3/5 · SUNDULAN DUEL UDARA!',
        caption: `${getSoccerPlayerCaption(stBiru)} melompat paling tinggi mengalahkan kawalan bek Oranye!`,
        duration: 0.62,
        actorId: stBiru.id,
        actorPose: 'jump_header',
        actorMoveTo: stHeader,
        defenderId: defOranye.id,
        defenderPose: 'header_contest',
        defenderMoveTo: defContest,
        gkId: gkOranye.id,
        gkPose: 'gk_dive_right',
        gkMoveTo: { x: gkLineX, z: -goalPostZ * 0.85 },
        ballStart: { x: stHeader.x, y: 2.38, z: stHeader.z },
        ballEnd: { x: goalX + 0.68, y: dims.goalHeight * 0.68, z: -goalPostZ },
        ballPeakY: 2.42,
        arcColor: 0xef4444,
        showGuide: true,
        isStraightShot: true,
        isGoal: 'biru',
      },
      {
        label: '4/5 · GOOOOL DARI CORNER!',
        caption: 'Sundulan mematikan hasil tendangan sudut menjebol pojok gawang lawan!',
        duration: 1.25,
        actorId: stBiru.id,
        actorPose: 'celebrate',
        actorMoveTo: stHeader,
        receiverId: wingBiru.id,
        receiverPose: 'celebrate',
        receiverMoveTo: { x: cornerSpot.x - 1.5, z: cornerSpot.z - 2.4 },
        defenderId: defOranye.id,
        defenderPose: 'ready',
        defenderMoveTo: defContest,
        gkId: gkOranye.id,
        gkPose: 'gk_ready',
        gkMoveTo: { x: gkLineX, z: 0 },
        ballStart: { x: goalX + 0.68, y: dims.goalHeight * 0.68, z: -goalPostZ },
        ballEnd: { x: goalX + 0.88, y: BALL_R, z: -goalPostZ * 0.7 },
        ballPeakY: dims.goalHeight * 0.68,
        arcColor: 0xef4444,
        showGuide: false,
      },
    );
  } else if (drill === 'tendangan_penalti') {
    const spotX = dims.halfLength - dims.penaltySpotDist;
    const runStart = { x: spotX - 2.35, z: 0.45 };
    const kickPos = { x: spotX - 0.55, z: 0.1 };
    phases.push(
      {
        label: '1/3 · ANCANG-ANCANG PENALTI',
        caption: `${getSoccerPlayerCaption(stBiru)} bersiap di titik penalti; seluruh pemain lain wajib di luar kotak penalti`,
        duration: 1.45,
        actorId: stBiru.id,
        actorPose: 'shoot_windup',
        actorMoveTo: runStart,
        defenderId: defOranye.id,
        defenderPose: 'ready',
        defenderMoveTo: { x: dims.halfLength - dims.penaltyDepth - 1.1, z: -2.4 },
        gkId: gkOranye.id,
        gkPose: 'gk_ready',
        gkMoveTo: { x: gkLineX + 0.35, z: 0 },
        ballStart: { x: spotX, y: BALL_R, z: 0 },
        ballEnd: { x: spotX, y: BALL_R, z: 0 },
        ballPeakY: BALL_R,
        arcColor: 0xfacc15,
        showGuide: false,
        isThrowHold: false,
      },
      {
        label: '2/3 · EKSEKUSI & KIPER MELOMPAT!',
        caption: 'Tendangan keras mengarah ke pojok kanan atas sementara kiper menebak arah berlawanan!',
        duration: 0.72,
        actorId: stBiru.id,
        actorPose: 'shoot_kick',
        actorMoveTo: kickPos,
        defenderId: defOranye.id,
        defenderPose: 'jockey',
        defenderMoveTo: { x: dims.halfLength - dims.penaltyDepth - 0.8, z: -2.2 },
        gkId: gkOranye.id,
        gkPose: 'gk_dive_left',
        gkMoveTo: { x: gkLineX + 0.2, z: goalPostZ * 0.9 },
        ballStart: { x: spotX, y: BALL_R, z: 0 },
        ballEnd: { x: goalX + 0.65, y: dims.goalHeight * 0.72, z: -goalPostZ * 0.95 },
        ballPeakY: dims.goalHeight * 0.74,
        arcColor: 0xef4444,
        showGuide: true,
        isStraightShot: true,
        isGoal: 'biru',
      },
      {
        label: '3/3 · GOOOOL PENALTI!',
        caption: 'Kiper melompat ke kiri, bola tepat menghujam sudut atas gawang!',
        duration: 1.25,
        actorId: stBiru.id,
        actorPose: 'celebrate',
        actorMoveTo: { x: spotX - 0.9, z: -1.3 },
        gkId: gkOranye.id,
        gkPose: 'gk_ready',
        gkMoveTo: { x: gkLineX + 0.3, z: 0.4 },
        ballStart: { x: goalX + 0.65, y: dims.goalHeight * 0.72, z: -goalPostZ * 0.95 },
        ballEnd: { x: goalX + 0.88, y: BALL_R, z: -goalPostZ * 0.75 },
        ballPeakY: dims.goalHeight * 0.65,
        arcColor: 0xef4444,
        showGuide: false,
      },
    );
  } else if (drill === 'tendangan_bebas') {
    const fkSpot = { x: dims.halfLength - dims.penaltyDepth - 2.9, z: 1.6 };
    const wallX = fkSpot.x + Math.min(4.2, dims.penaltyDepth * 0.78);
    const wallExtras: SoccerDrillPhase['extras'] = [
      defOranye,
      def2Oranye,
      def3Oranye,
      def4Oranye,
    ]
      .filter((x): x is SoccerPlayerData => Boolean(x))
      .map((pl, idx) => ({
        id: pl.id,
        pose: 'jump_header',
        moveTo: { x: wallX, z: 0.4 + (idx - 1.5) * 0.72 },
      }));
    const wallReadyExtras: SoccerDrillPhase['extras'] = (wallExtras ?? []).map((ex) => ({
      ...ex,
      pose: 'ready',
    }));

    phases.push(
      {
        label: '1/3 · PAGAR BETIS 4 PEMAIN',
        caption: `Free kick di luar kotak penalti! Pagar betis Oranye berdiri rapat menjaga jarak 9,15 m (Standar) / 5 m (Mini)`,
        duration: 1.45,
        actorId: cmBiru.id,
        actorPose: 'shoot_windup',
        actorMoveTo: { x: fkSpot.x - 1.25, z: fkSpot.z + 0.5 },
        gkId: gkOranye.id,
        gkPose: 'gk_ready',
        gkMoveTo: { x: gkLineX, z: -goalPostZ * 0.45 },
        extras: wallReadyExtras,
        ballStart: { x: fkSpot.x, y: BALL_R, z: fkSpot.z },
        ballEnd: { x: fkSpot.x, y: BALL_R, z: fkSpot.z },
        ballPeakY: BALL_R,
        arcColor: 0xfacc15,
        showGuide: false,
      },
      {
        label: '2/3 · LENGKUNGAN PISANG!',
        caption: `${getSoccerPlayerCaption(cmBiru)} memotong sisi bola melengkung melewati atas pagar betis yang melompat!`,
        duration: 1.02,
        actorId: cmBiru.id,
        actorPose: 'cross_kick',
        actorMoveTo: { x: fkSpot.x - 0.5, z: fkSpot.z + 0.2 },
        gkId: gkOranye.id,
        gkPose: 'gk_dive_right',
        gkMoveTo: { x: gkLineX, z: goalPostZ * 0.5 },
        extras: wallExtras,
        ballStart: { x: fkSpot.x, y: BALL_R, z: fkSpot.z },
        ballEnd: { x: goalX + 0.65, y: dims.goalHeight * 0.78, z: goalPostZ * 0.85 },
        ballPeakY: dims.goalHeight * 1.42,
        curveZ: 2.8 * sz,
        arcColor: 0x38bdf8,
        showGuide: true,
        isGoal: 'biru',
      },
      {
        label: '3/3 · GOOOOL FREE KICK!',
        caption: 'Bola melengkung turun tepat ke sudut gawang melewati pagar betis!',
        duration: 1.25,
        actorId: cmBiru.id,
        actorPose: 'celebrate',
        actorMoveTo: { x: fkSpot.x - 0.3, z: fkSpot.z - 0.8 },
        gkId: gkOranye.id,
        gkPose: 'gk_ready',
        gkMoveTo: { x: gkLineX, z: 0 },
        extras: wallReadyExtras,
        ballStart: { x: goalX + 0.65, y: dims.goalHeight * 0.78, z: goalPostZ * 0.85 },
        ballEnd: { x: goalX + 0.88, y: BALL_R, z: goalPostZ * 0.65 },
        ballPeakY: dims.goalHeight * 0.65,
        arcColor: 0xef4444,
        showGuide: false,
      },
    );
  } else if (drill === 'jebakan_offside') {
    const passFrom = pt(1.5, 0.8);
    const lineA = pt(8.2, -1.8);
    const lineB = pt(7.2, 2.2);
    const stStart = pt(6.4, -0.4);
    const stLateRun = pt(11.4, -0.6);

    phases.push(
      {
        label: '1/3 · POSISI ONSIDE',
        caption: 'Saat bola belum dilepas, penyerang berada di DEPAN garis bek kedua terakhir — posisi sah (ONSIDE).',
        duration: 1.5,
        actorId: cmBiru.id,
        actorPose: 'pass_inside',
        actorMoveTo: passFrom,
        receiverId: stBiru.id,
        receiverPose: 'ready',
        receiverMoveTo: stStart,
        defenderId: defOranye.id,
        defenderPose: 'jockey',
        defenderMoveTo: lineA,
        extras: def2Oranye
          ? [{ id: def2Oranye.id, pose: 'jockey', moveTo: lineB }]
          : [],
        ballStart: { x: passFrom.x + 0.4, y: BALL_R, z: passFrom.z },
        ballEnd: { x: passFrom.x + 0.4, y: BALL_R, z: passFrom.z },
        ballPeakY: BALL_R,
        arcColor: 0x34d399,
        showGuide: false,
        showOffsideLine: true,
        offsideStatus: 'ONSIDE',
      },
      {
        label: '2/3 · JEBAKAN OFFSIDE!',
        caption: 'Bek Oranye melangkah maju bersamaan saat operan dilepas — penyerang melewati garis putus-putus!',
        duration: 1.5,
        actorId: cmBiru.id,
        actorPose: 'pass_inside',
        actorMoveTo: passFrom,
        receiverId: stBiru.id,
        receiverPose: 'run',
        receiverMoveTo: stLateRun,
        defenderId: defOranye.id,
        defenderPose: 'sprint_back',
        defenderMoveTo: pt(6.0, -1.8),
        extras: def2Oranye
          ? [{ id: def2Oranye.id, pose: 'sprint_back', moveTo: pt(5.8, 2.2) }]
          : [],
        ballStart: { x: passFrom.x + 0.4, y: BALL_R, z: passFrom.z },
        ballEnd: { x: stLateRun.x - 0.3, y: BALL_R, z: stLateRun.z },
        ballPeakY: BALL_R + 0.14,
        arcColor: 0xef4444,
        showGuide: true,
        showOffsideLine: true,
        offsideStatus: 'OFFSIDE',
      },
      {
        label: '3/3 · BENDERA NAIK!',
        caption: 'Tendangan bebas tidak langsung untuk Tim Oranye karena posisi striker melebihi garis bek saat bola dioper.',
        duration: 1.45,
        actorId: stBiru.id,
        actorPose: 'idle',
        actorMoveTo: stLateRun,
        defenderId: defOranye.id,
        defenderPose: 'ready',
        defenderMoveTo: pt(6.0, -1.8),
        extras: def2Oranye
          ? [{ id: def2Oranye.id, pose: 'ready', moveTo: pt(5.8, 2.2) }]
          : [],
        ballStart: { x: stLateRun.x - 0.3, y: BALL_R, z: stLateRun.z },
        ballEnd: { x: stLateRun.x - 0.3, y: BALL_R, z: stLateRun.z },
        ballPeakY: BALL_R,
        arcColor: 0xef4444,
        showGuide: false,
        showOffsideLine: true,
        offsideStatus: 'OFFSIDE',
      },
    );
  } else if (drill === 'kontrol_bola') {
    const passerPos = pt(-8.5, -2.5);
    const receiverPos = pt(-1.0, 0.2);
    const supportPos = pt(3.2, 4.0);
    const pressPos = pt(0.9, -2.6);

    phases.push(
      {
        label: '1/4 · KONTROL KAKI DALAM',
        caption: `${getSoccerPlayerCaption(cbBiru)} mengumpan datar ke ${getSoccerPlayerCaption(cmBiru)} — tarik kaki sedikit ke belakang untuk meredam laju bola.`,
        duration: 1.35,
        actorId: cbBiru.id,
        actorPose: 'pass_inside',
        actorMoveTo: passerPos,
        receiverId: cmBiru.id,
        receiverPose: 'receive_cushion',
        receiverMoveTo: receiverPos,
        defenderId: defOranye.id,
        defenderPose: 'jockey',
        defenderMoveTo: pressPos,
        ballStart: { x: passerPos.x + 0.45, y: BALL_R, z: passerPos.z },
        ballEnd: { x: receiverPos.x - 0.35, y: BALL_R, z: receiverPos.z },
        ballPeakY: BALL_R + 0.04,
        arcColor: 0x38bdf8,
        showGuide: true,
      },
      {
        label: '2/4 · BOLA MATI DEKAT KAKI',
        caption: 'Bola berhenti rapat di depan kaki sehingga siap diarahkan tanpa direbut bek lawan.',
        duration: 1.1,
        actorId: cmBiru.id,
        actorPose: 'receive_cushion',
        actorMoveTo: receiverPos,
        defenderId: defOranye.id,
        defenderPose: 'jockey',
        defenderMoveTo: pt(0.6, -1.6),
        ballStart: { x: receiverPos.x - 0.35, y: BALL_R, z: receiverPos.z },
        ballEnd: { x: receiverPos.x + 0.22, y: BALL_R, z: receiverPos.z + 0.15 },
        ballPeakY: BALL_R + 0.02,
        arcColor: 0x34d399,
        showGuide: false,
      },
      {
        label: '3/4 · KONTROL BOLA LAMBUNG',
        caption: 'Umpan lambung dihentikan lembut dengan kaki dalam/paha agar langsung jatuh di jangkauan tubuh.',
        duration: 1.5,
        actorId: cmBiru.id,
        actorPose: 'pass_inside',
        actorMoveTo: receiverPos,
        receiverId: wingBiru.id,
        receiverPose: 'receive_cushion',
        receiverMoveTo: supportPos,
        defenderId: defOranye.id,
        defenderPose: 'run',
        defenderMoveTo: pt(1.8, 1.8),
        ballStart: { x: receiverPos.x + 0.22, y: BALL_R, z: receiverPos.z + 0.15 },
        ballEnd: { x: supportPos.x - 0.35, y: BALL_R, z: supportPos.z - 0.2 },
        ballPeakY: 2.3,
        arcColor: 0xfacc15,
        showGuide: true,
      },
      {
        label: '4/4 · OPER BALIK TERKONTROL',
        caption: `${getSoccerPlayerCaption(wingBiru)} menjaga bola tetap tenang lalu mengalirkan kembali ke lini belakang.`,
        duration: 1.35,
        actorId: wingBiru.id,
        actorPose: 'pass_inside',
        actorMoveTo: supportPos,
        receiverId: cbBiru.id,
        receiverPose: 'receive_cushion',
        receiverMoveTo: passerPos,
        defenderId: defOranye.id,
        defenderPose: 'jockey',
        defenderMoveTo: pt(-2.2, 1.0),
        ballStart: { x: supportPos.x - 0.35, y: BALL_R, z: supportPos.z - 0.2 },
        ballEnd: { x: passerPos.x + 0.45, y: BALL_R, z: passerPos.z },
        ballPeakY: BALL_R + 0.04,
        arcColor: 0x34d399,
        showGuide: true,
      },
    );
  } else if (drill === 'kiper') {
    const shooterPos = pt(9.2, 0.2);
    const shooterAlt = pt(8.6, -2.6);
    const cbOutlet = pt(5.0, 5.4);

    phases.push(
      {
        label: '1/4 · SIKAP SIAP KIPER',
        caption: 'Kiper berdiri di depan garis gawang, lutut ditekuk, kedua tangan terbuka selebar bahu fokus pada bola.',
        duration: 1.15,
        actorId: stBiru.id,
        actorPose: 'shoot_windup',
        actorMoveTo: shooterPos,
        gkId: gkOranye.id,
        gkPose: 'gk_ready',
        gkMoveTo: { x: gkLineX, z: 0 },
        defenderId: defOranye.id,
        defenderPose: 'jockey',
        defenderMoveTo: cbOutlet,
        ballStart: { x: shooterPos.x + 0.35, y: BALL_R, z: shooterPos.z },
        ballEnd: { x: shooterPos.x + 0.35, y: BALL_R, z: shooterPos.z },
        ballPeakY: BALL_R,
        arcColor: 0xfacc15,
        showGuide: false,
      },
      {
        label: '2/4 · TANGKAP BOLA DATAR',
        caption: 'Tembakan mendatar ke tengah/bawah — kiper menutup sudut lalu menangkap bola rapat di depan dada.',
        duration: 1.15,
        actorId: stBiru.id,
        actorPose: 'shoot_kick',
        actorMoveTo: shooterPos,
        gkId: gkOranye.id,
        gkPose: 'gk_ready',
        gkMoveTo: { x: gkLineX - 0.3, z: 0.15 },
        ballStart: { x: shooterPos.x + 0.45, y: BALL_R, z: shooterPos.z },
        ballEnd: { x: gkLineX - 0.35, y: 0.72, z: 0.12 },
        ballPeakY: 0.78,
        arcColor: 0x38bdf8,
        showGuide: true,
        isStraightShot: true,
      },
      {
        label: '3/4 · TEPIS TERBANG KE SUDUT',
        caption: 'Tembakan keras mengarah ke pojok gawang — kiper melompat menyamping menepis bola menjauhi tiang!',
        duration: 1.3,
        actorId: wingBiru.id,
        actorPose: 'shoot_kick',
        actorMoveTo: shooterAlt,
        gkId: gkOranye.id,
        gkPose: 'gk_dive_right',
        gkMoveTo: { x: gkLineX, z: -goalPostZ * 0.72 },
        ballStart: { x: shooterAlt.x + 0.45, y: BALL_R, z: shooterAlt.z },
        ballEnd: { x: gkLineX - 0.1, y: dims.goalHeight * 0.62, z: -goalPostZ * 0.75 },
        ballPeakY: dims.goalHeight * 0.66,
        arcColor: 0xf97316,
        showGuide: true,
        isStraightShot: true,
      },
      {
        label: '4/4 · DISTRIBUSI CEPAT KE BEK',
        caption: 'Setelah menyelamatkan bola, kiper segera melempar/mengumpan ke bek kanan yang membuka ruang.',
        duration: 1.4,
        actorId: gkOranye.id,
        actorPose: 'throw_release',
        actorMoveTo: { x: gkLineX - 0.5, z: 0.4 },
        receiverId: defOranye.id,
        receiverPose: 'receive_cushion',
        receiverMoveTo: cbOutlet,
        ballStart: { x: gkLineX - 0.5, y: 1.3, z: 0.4 },
        ballEnd: { x: cbOutlet.x + 0.35, y: BALL_R, z: cbOutlet.z - 0.25 },
        ballPeakY: 2.0,
        arcColor: 0x34d399,
        showGuide: true,
      },
    );
  } else {
    // Tiki-Taka: Rapid 1-touch combination cutting through active pressing defense -> clinical finish!
    const t1 = pt(-9.5, -3.2);
    const t2 = pt(-2.8, 0.6);
    const t3 = pt(2.6, 4.0);
    const t4 = pt(7.4, -1.8);
    const t5 = pt(11.4, 0.5);

    phases.push(
      {
        label: '1/5 · SENTUHAN 1',
        caption: 'Bola digulirkan cepat dari lini belakang memancing pressing lawan',
        duration: 0.72,
        actorId: cbBiru.id,
        actorPose: 'pass_inside',
        actorMoveTo: t1,
        receiverId: cmBiru.id,
        receiverPose: 'pass_inside',
        receiverMoveTo: t2,
        defenderId: defOranye.id,
        defenderPose: 'run',
        defenderMoveTo: pt(0.2, 0.5),
        ballStart: { x: t1.x + 0.45, y: BALL_R, z: t1.z },
        ballEnd: { x: t2.x - 0.45, y: BALL_R, z: t2.z },
        ballPeakY: BALL_R + 0.03,
        arcColor: 0x38bdf8,
        showGuide: true,
      },
      {
        label: '2/5 · SENTUHAN 2',
        caption: 'Satu sentuhan melebar membuka sudut segitiga baru',
        duration: 0.68,
        actorId: cmBiru.id,
        actorPose: 'pass_inside',
        actorMoveTo: t2,
        receiverId: wingBiru.id,
        receiverPose: 'pass_inside',
        receiverMoveTo: t3,
        defenderId: defOranye.id,
        defenderPose: 'jockey',
        defenderMoveTo: pt(3.4, 1.8),
        ballStart: { x: t2.x + 0.4, y: BALL_R, z: t2.z + 0.2 },
        ballEnd: { x: t3.x - 0.4, y: BALL_R, z: t3.z - 0.2 },
        ballPeakY: BALL_R + 0.03,
        arcColor: 0xfacc15,
        showGuide: true,
      },
      {
        label: '3/5 · WALL-PASS!',
        caption: 'Umpan dinding satu-dua membelah garis pertahanan lawan!',
        duration: 0.68,
        actorId: wingBiru.id,
        actorPose: 'pass_inside',
        actorMoveTo: t3,
        receiverId: stBiru.id,
        receiverPose: 'pass_inside',
        receiverMoveTo: t4,
        defenderId: defOranye.id,
        defenderPose: 'sprint_back',
        defenderMoveTo: pt(6.2, 0.5),
        ballStart: { x: t3.x + 0.35, y: BALL_R, z: t3.z - 0.3 },
        ballEnd: { x: t4.x - 0.35, y: BALL_R, z: t4.z + 0.3 },
        ballPeakY: BALL_R + 0.03,
        arcColor: 0x34d399,
        showGuide: true,
      },
      {
        label: '4/5 · TEROBOSAN AKHIR',
        caption: `${getSoccerPlayerCaption(cmBiru)} berlari menerima bola bersih di depan gawang`,
        duration: 0.66,
        actorId: stBiru.id,
        actorPose: 'pass_inside',
        actorMoveTo: t4,
        receiverId: cmBiru.id,
        receiverPose: 'shoot_windup',
        receiverMoveTo: t5,
        defenderId: defOranye.id,
        defenderPose: 'sprint_back',
        defenderMoveTo: pt(9.0, 0.2),
        gkId: gkOranye.id,
        gkPose: 'gk_ready',
        gkMoveTo: { x: gkLineX, z: 0.3 * sz },
        ballStart: { x: t4.x + 0.4, y: BALL_R, z: t4.z + 0.2 },
        ballEnd: { x: t5.x - 0.4, y: BALL_R, z: t5.z },
        ballPeakY: BALL_R + 0.03,
        arcColor: 0xf97316,
        showGuide: true,
      },
      {
        label: '5/5 · TIKI-TAKA GOOOOL!',
        caption: 'Penyelesaian klinis mendatar setelah 5 sentuhan cepat Tim Biru!',
        duration: 0.62,
        actorId: cmBiru.id,
        actorPose: 'shoot_kick',
        actorMoveTo: t5,
        defenderId: defOranye.id,
        defenderPose: 'jockey',
        defenderMoveTo: pt(10.0, 0.4),
        gkId: gkOranye.id,
        gkPose: 'gk_dive_left',
        gkMoveTo: { x: gkLineX, z: goalPostZ * 0.78 },
        ballStart: { x: t5.x + 0.5, y: BALL_R, z: t5.z },
        ballEnd: { x: goalX + 0.68, y: dims.goalHeight * 0.32, z: -goalPostZ },
        ballPeakY: dims.goalHeight * 0.36,
        arcColor: 0xef4444,
        showGuide: true,
        isStraightShot: true,
        isGoal: 'biru',
      },
      {
        label: 'SELEBRASI TIM!',
        caption: 'Kerja sama umpan pendek Tiki-Taka membuahkan gol cantik!',
        duration: 1.08,
        actorId: cmBiru.id,
        actorPose: 'celebrate',
        actorMoveTo: t5,
        receiverId: stBiru.id,
        receiverPose: 'celebrate',
        receiverMoveTo: pt(9.6, -2.0),
        ballStart: { x: goalX + 0.68, y: dims.goalHeight * 0.32, z: -goalPostZ },
        ballEnd: { x: goalX + 0.85, y: BALL_R, z: -goalPostZ * 0.75 },
        ballPeakY: dims.goalHeight * 0.32,
        arcColor: 0xef4444,
        showGuide: false,
      },
    );
  }

  return {
    phases,
    totalDuration: phases.reduce((s, p) => s + p.duration, 0),
  };
}

/**
 * Computes lively, realistic match movement for ALL players on BOTH teams —
 * so teammates make support runs and opponents actively shift, mark, press & recover!
 */
export function computeDynamicMatchTarget(
  player: SoccerPlayerData,
  allPlayers: SoccerPlayerData[],
  ballPos: THREE.Vector3,
  dims: SoccerWorldDims,
  phase: SoccerDrillPhase,
  nearestPresserId: string | null,
  ambientTime: number,
): { x: number; z: number; pose: SoccerPoseType; lambda: number } {
  const maxX = dims.halfLength - 1.0;
  const maxZ = dims.halfWidth - 0.9;
  const clampX = (v: number) => THREE.MathUtils.clamp(v, -maxX, maxX);
  const clampZ = (v: number) => THREE.MathUtils.clamp(v, -maxZ, maxZ);

  const ballFracX = THREE.MathUtils.clamp(ballPos.x / dims.halfLength, -1, 1);
  const ballFracZ = THREE.MathUtils.clamp(ballPos.z / dims.halfWidth, -1, 1);
  const swayX = Math.sin(ambientTime * 1.9 + player.number * 1.3) * 0.65;
  const swayZ = Math.cos(ambientTime * 2.2 + player.number * 0.9) * 0.65;

  // Goalkeepers track the shooting angle dynamically along the goal line!
  if (player.roleCode === 'GK') {
    const goalSide = player.team === 'biru' ? -1 : 1;
    const gx = goalSide * (dims.halfLength - 1.05);
    const gz = THREE.MathUtils.clamp(ballPos.z * 0.36, -dims.goalWidth * 0.36, dims.goalWidth * 0.36);
    return { x: gx, z: gz, pose: 'gk_ready', lambda: 5.5 };
  }

  if (player.team === 'biru') {
    // Uninvolved teammates push up/shift cohesively with the ball like a real attacking block
    const pushFactor =
      player.roleCode === 'ST' || player.roleCode === 'LW' || player.roleCode === 'RW'
        ? 4.2
        : player.roleCode === 'CM' ||
            player.roleCode === 'CAM' ||
            player.roleCode === 'LM' ||
            player.roleCode === 'RM'
          ? 3.4
          : 2.2;
    const tx = clampX(player.x + ballFracX * pushFactor + swayX);
    const tz = clampZ(player.z + ballFracZ * 2.6 + swayZ);
    const isMovingFast = Math.abs(ballFracX) > 0.32 || phase.isGoal === 'biru';
    return {
      x: tx,
      z: tz,
      pose: phase.isGoal === 'biru' ? 'celebrate' : isMovingFast ? 'run' : 'ready',
      lambda: 3.4,
    };
  }

  // Opponent (TIM ORANYE): real defensive pressing, man-marking & compact shifting!
  if (player.id === nearestPresserId) {
    // Closest opponent actively closes down the ball carrier!
    const dist = Math.hypot(ballPos.x - player.x, ballPos.z - player.z);
    const dx = ballPos.x - player.x;
    const dz = ballPos.z - player.z;
    const len = Math.hypot(dx, dz) || 1;
    const stopGap = 1.65;
    const tx = clampX(ballPos.x - (dx / len) * stopGap);
    const tz = clampZ(ballPos.z - (dz / len) * stopGap);
    return {
      x: tx,
      z: tz,
      pose: dist < 3.4 ? 'jockey' : 'run',
      lambda: 4.8,
    };
  }

  // Defenders mark the nearest Biru attacker goal-side!
  if (
    player.roleCode === 'CB' ||
    player.roleCode === 'LB' ||
    player.roleCode === 'RB' ||
    player.roleCode === 'WB'
  ) {
    const attackers = allPlayers.filter(
      (p) =>
        p.team === 'biru' &&
        (p.roleCode === 'ST' ||
          p.roleCode === 'LW' ||
          p.roleCode === 'RW' ||
          p.roleCode === 'CAM' ||
          p.roleCode === 'LM' ||
          p.roleCode === 'RM' ||
          p.roleCode === 'CM'),
    );
    const pick = attackers[player.number % Math.max(1, attackers.length)];
    if (pick) {
      const mx = clampX(pick.x * 0.55 + dims.halfLength * 0.25 + ballFracX * 2.4 + swayX * 0.45);
      const mz = clampZ(pick.z * 0.72 + ballFracZ * 1.4 + swayZ * 0.45);
      return {
        x: mx,
        z: mz,
        pose: ballFracX > 0.2 ? 'sprint_back' : 'jockey',
        lambda: 3.9,
      };
    }
  }

  // Midfielders & forwards compactly shift back to defend / prepare counter
  const shiftX = ballFracX * 4.5 + swayX;
  const shiftZ = ballFracZ * 3.1 + swayZ;
  return {
    x: clampX(player.x + shiftX),
    z: clampZ(player.z + shiftZ),
    pose: ballFracX > 0.1 ? 'sprint_back' : 'run',
    lambda: 3.6,
  };
}

export function sampleSoccerBallArc(
  phase: SoccerDrillPhase,
  localT: number,
  out: THREE.Vector3,
  dims: SoccerWorldDims = PITCH_DIMENSIONS,
): THREE.Vector3 {
  const BALL_R = dims.ballRadius;
  const t = THREE.MathUtils.clamp(localT, 0, 1);
  const { ballStart, ballEnd, ballPeakY, curveZ, isStraightShot, isThrowHold } = phase;

  if (isThrowHold) {
    return out.set(ballStart.x, ballStart.y, ballStart.z);
  }

  const x = ballStart.x + (ballEnd.x - ballStart.x) * t;
  const curve = (curveZ ?? 0) * Math.sin(t * Math.PI);
  const z = ballStart.z + (ballEnd.z - ballStart.z) * t + curve;
  const linY = ballStart.y + (ballEnd.y - ballStart.y) * t;

  if (isStraightShot) {
    const sag = 0.06 * 4 * t * (1 - t);
    return out.set(x, Math.max(BALL_R, linY - sag), z);
  }

  const basePeak = Math.max(ballPeakY, Math.max(ballStart.y, ballEnd.y));
  const midLin = (ballStart.y + ballEnd.y) * 0.5;
  const boost = Math.max(0, basePeak - midLin) * 4 * t * (1 - t);
  return out.set(x, Math.max(BALL_R, linY + boost), z);
}

export function dampAngleY(current: number, target: number, lambda: number, dt: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

export function applySoccerAthletePose(
  rig: SoccerAthleteRig,
  pose: SoccerPoseType,
  phaseT: number,
  ambientTime: number,
  dt: number,
) {
  const breathe = Math.sin(ambientTime * 2.6 + rig.baseFacingY) * 0.018;
  const lambda =
    pose === 'shoot_kick' ||
    pose === 'cross_kick' ||
    pose === 'pass_inside' ||
    pose === 'receive_cushion' ||
    pose === 'jump_header' ||
    pose === 'header_contest' ||
    pose === 'throw_release' ||
    pose === 'gk_dive_left' ||
    pose === 'gk_dive_right'
      ? 26
      : 16;
  const smooth = (cur: number, target: number) => THREE.MathUtils.damp(cur, target, lambda, dt);

  let bodyY = 0;
  let bodyRotZ = 0;
  let torsoX = 0.06;
  let lLegX = -0.06;
  let rLegX = -0.06;
  let lKneeX = 0.12;
  let rKneeX = 0.12;
  let lArmX = -0.16;
  let rArmX = -0.16;
  let lArmZ = 0.18;
  let rArmZ = -0.18;
  let lForeX = -0.35;
  let rForeX = -0.35;
  let headX = 0;

  if (pose === 'idle') {
    bodyY = breathe * 0.5;
    torsoX = 0.06 + breathe * 0.4;
    lLegX = -0.08;
    rLegX = -0.06;
    lKneeX = 0.16;
    rKneeX = 0.14;
  } else if (pose === 'ready' || pose === 'gk_ready') {
    const bounce = Math.abs(Math.sin(ambientTime * 5.2 + rig.baseFacingY)) * 0.025;
    bodyY = -0.08 + bounce;
    torsoX = pose === 'gk_ready' ? 0.3 : 0.2;
    lLegX = -0.34;
    rLegX = -0.3;
    lKneeX = 0.62;
    rKneeX = 0.58;
    lArmX = pose === 'gk_ready' ? -0.9 : -0.45;
    rArmX = pose === 'gk_ready' ? -0.9 : -0.45;
    lArmZ = pose === 'gk_ready' ? 0.42 : 0.25;
    rArmZ = pose === 'gk_ready' ? -0.42 : -0.25;
    lForeX = -0.6;
    rForeX = -0.6;
    headX = -0.2;
  } else if (pose === 'jockey') {
    // Low defensive side-shuffle stance arms wide open
    const shuffle = Math.sin(ambientTime * 7.8 + rig.baseFacingY) * 0.04;
    bodyY = -0.12 + Math.abs(shuffle);
    torsoX = 0.32;
    lLegX = -0.42 + shuffle * 2;
    rLegX = -0.34 - shuffle * 2;
    lKneeX = 0.72;
    rKneeX = 0.68;
    lArmX = -0.65;
    rArmX = -0.65;
    lArmZ = 0.62;
    rArmZ = -0.62;
    lForeX = -0.45;
    rForeX = -0.45;
    headX = -0.22;
  } else if (pose === 'run' || pose === 'dribble' || pose === 'sprint_back') {
    const freq = pose === 'dribble' ? 12.5 : pose === 'sprint_back' ? 14.0 : 10.8;
    const stride = Math.sin(ambientTime * freq + rig.baseFacingY);
    bodyY = Math.abs(stride) * (pose === 'sprint_back' ? 0.1 : 0.08);
    torsoX = pose === 'sprint_back' ? 0.34 : pose === 'dribble' ? 0.26 : 0.22;
    lLegX = stride * 0.68;
    rLegX = -stride * 0.68;
    lKneeX = Math.max(0.12, -stride * 0.74 + 0.32);
    rKneeX = Math.max(0.12, stride * 0.74 + 0.32);
    lArmX = -stride * 0.58;
    rArmX = stride * 0.58;
    lForeX = -0.82;
    rForeX = -0.82;
  } else if (pose === 'pass_inside') {
    // Immediate inside-foot contact at t=0 -> crisp follow-through & quick recovery
    const swing = Math.sin(Math.min(1, phaseT * 2.6) * Math.PI * 0.88);
    torsoX = 0.16 + swing * 0.06;
    lLegX = -0.22;
    lKneeX = 0.36;
    rLegX = -0.15 - swing * 0.78;
    rKneeX = 0.24 - swing * 0.14;
    lArmX = -0.32;
    lArmZ = 0.44;
    rArmX = 0.2 - swing * 0.28;
    rArmZ = -0.36;
  } else if (pose === 'receive_cushion') {
    const give = Math.sin(Math.min(1, phaseT * 1.9) * Math.PI);
    bodyY = -0.08 * give;
    torsoX = 0.24;
    lLegX = -0.3;
    lKneeX = 0.52;
    rLegX = -0.42 + give * 0.38;
    rKneeX = 0.44;
    lArmZ = 0.42;
    rArmZ = -0.42;
  } else if (pose === 'throw_windup') {
    // Classic FIFA throw-in windup: both feet firmly planted, arms arched far behind head!
    bodyY = 0;
    torsoX = -0.36;
    lLegX = -0.14;
    rLegX = 0.12;
    lKneeX = 0.18;
    rKneeX = 0.16;
    lArmX = -3.02;
    rArmX = -3.02;
    lArmZ = 0.12;
    rArmZ = -0.12;
    lForeX = -0.68;
    rForeX = -0.68;
    headX = -0.18;
  } else if (pose === 'throw_release') {
    // Whip both arms forward over head cleanly keeping both feet on turf!
    const snap = Math.sin(Math.min(1, phaseT * 3.4) * Math.PI * 0.5);
    bodyY = 0;
    torsoX = -0.26 + snap * 0.62;
    lLegX = -0.12;
    rLegX = 0.12;
    lKneeX = 0.14;
    rKneeX = 0.14;
    lArmX = -2.85 + snap * 1.7;
    rArmX = -2.85 + snap * 1.7;
    lArmZ = 0.1;
    rArmZ = -0.1;
    lForeX = -0.22;
    rForeX = -0.22;
    headX = 0.15;
  } else if (pose === 'shoot_windup') {
    const load = Math.sin(Math.min(1, phaseT * 1.6) * Math.PI * 0.5);
    bodyY = -0.09 * load;
    torsoX = 0.24 + 0.08 * load;
    lLegX = -0.26;
    lKneeX = 0.44;
    rLegX = 0.35 + 0.58 * load;
    rKneeX = 0.4 + 0.58 * load;
    lArmX = -0.58;
    lArmZ = 0.54;
    rArmX = 0.45;
    rArmZ = -0.36;
  } else if (pose === 'shoot_kick' || pose === 'cross_kick') {
    // Contact already driving through at t=0 -> explosive high follow-through!
    const snap = Math.sin(Math.min(1, phaseT * 3.8) * Math.PI * 0.5);
    bodyY = Math.sin(Math.min(1, phaseT * 1.8) * Math.PI) * 0.14;
    torsoX = pose === 'cross_kick' ? -0.16 - snap * 0.06 : 0.22 + snap * 0.12;
    lLegX = -0.24;
    lKneeX = 0.28;
    rLegX = -0.18 - snap * 1.18;
    rKneeX = 0.38 - snap * 0.28;
    lArmX = -0.68 + snap * 0.38;
    lArmZ = 0.6;
    rArmX = 0.28 - snap * 0.96;
    rArmZ = -0.48;
  } else if (pose === 'jump_header' || pose === 'header_contest') {
    // Explosive leap peaking right at contact -> crisp forehead snap!
    const arc = Math.sin(Math.min(1, phaseT) * Math.PI);
    const whip = Math.sin(Math.min(1, phaseT * 2.8) * Math.PI * 0.5);
    bodyY = arc * (pose === 'jump_header' ? 1.02 : 0.78);
    torsoX = -0.28 * (1 - whip) + 0.42 * whip;
    lLegX = -0.2 * arc;
    rLegX = -0.12 * arc;
    lKneeX = 0.76 * arc;
    rKneeX = 0.86 * arc;
    lArmX = -0.68;
    rArmX = -0.68;
    lArmZ = 0.78;
    rArmZ = -0.78;
    headX = -0.38 + whip * 0.88;
  } else if (pose === 'gk_dive_left' || pose === 'gk_dive_right') {
    const dir = pose === 'gk_dive_left' ? 1 : -1;
    const arc = Math.sin(Math.min(1, phaseT * 1.2) * Math.PI);
    bodyY = arc * 0.68;
    bodyRotZ = dir * Math.min(1, phaseT * 2.8) * 1.22;
    lArmX = -2.55;
    rArmX = -2.55;
    lArmZ = 0.22;
    rArmZ = -0.22;
    lForeX = -0.1;
    rForeX = -0.1;
    lLegX = 0.16;
    rLegX = 0.24;
  } else if (pose === 'celebrate') {
    const jump = Math.abs(Math.sin(ambientTime * 8.5 + rig.baseFacingY)) * 0.34;
    bodyY = jump;
    torsoX = -0.1;
    lArmX = -2.75;
    rArmX = -2.75;
    lArmZ = 0.35;
    rArmZ = -0.35;
    lForeX = -0.25;
    rForeX = -0.25;
  }

  rig.bodyPivot.position.y = smooth(rig.bodyPivot.position.y, bodyY);
  rig.bodyPivot.rotation.z = smooth(rig.bodyPivot.rotation.z, bodyRotZ);
  rig.torsoPivot.rotation.x = smooth(rig.torsoPivot.rotation.x, torsoX);
  rig.leftLegPivot.rotation.x = smooth(rig.leftLegPivot.rotation.x, lLegX);
  rig.rightLegPivot.rotation.x = smooth(rig.rightLegPivot.rotation.x, rLegX);
  rig.leftKneePivot.rotation.x = smooth(rig.leftKneePivot.rotation.x, lKneeX);
  rig.rightKneePivot.rotation.x = smooth(rig.rightKneePivot.rotation.x, rKneeX);
  rig.leftArmPivot.rotation.x = smooth(rig.leftArmPivot.rotation.x, lArmX);
  rig.rightArmPivot.rotation.x = smooth(rig.rightArmPivot.rotation.x, rArmX);
  rig.leftArmPivot.rotation.z = smooth(rig.leftArmPivot.rotation.z, lArmZ);
  rig.rightArmPivot.rotation.z = smooth(rig.rightArmPivot.rotation.z, rArmZ);
  rig.leftForearmPivot.rotation.x = smooth(rig.leftForearmPivot.rotation.x, lForeX);
  rig.rightForearmPivot.rotation.x = smooth(rig.rightForearmPivot.rotation.x, rForeX);
  rig.headPivot.rotation.x = smooth(rig.headPivot.rotation.x, headX);
}
