import type { AtletikAthleteRig } from './atletik3dBuilder';

export type AtletikPoseType =
  | 'idle'
  | 'set_bersedia'
  | 'set_siap'
  | 'sprint'
  | 'f1_roll'
  | 'slalom_lean'
  | 'mini_hurdle'
  | 'finish_lean'
  | 'hurdle_clear'
  | 'relay_reach'
  | 'lj_takeoff'
  | 'lj_hang'
  | 'lj_land'
  | 'sp_prep'
  | 'sp_glide'
  | 'sp_release'
  | 'starter_ready'
  | 'starter_signal'
  | 'celebrate';

export function dampAngleY(current: number, target: number, lambda: number, dt: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

export function applyAtletikPose(
  rig: AtletikAthleteRig,
  pose: AtletikPoseType,
  time: number,
  dt: number,
  speedPhase = 0,
): void {
  const fast =
    pose === 'sprint' ||
    pose === 'f1_roll' ||
    pose === 'slalom_lean' ||
    pose === 'mini_hurdle' ||
    pose === 'hurdle_clear' ||
    pose === 'lj_takeoff' ||
    pose === 'lj_hang' ||
    pose === 'sp_release' ||
    pose === 'finish_lean';
  const lam = fast ? 24 : 15;

  let bodyY = 0;
  let bodyRotX = 0;
  let torsoX = 0;
  let torsoY = 0;
  let torsoZ = 0;
  let headX = 0;
  let headY = 0;

  let lArmX = 0;
  let lArmZ = 0.08;
  let rArmX = 0;
  let rArmZ = -0.08;
  let lForeX = -0.2;
  let rForeX = -0.2;

  let lLegX = 0;
  let rLegX = 0;
  let lLegZ = 0;
  let rLegZ = 0;
  let lKneeX = 0.06;
  let rKneeX = 0.06;

  if (pose === 'idle') {
    const breath = Math.sin(time * 2.1 + speedPhase) * 0.015;
    torsoX = 0.04 + breath;
    lArmX = -0.08 + breath * 2;
    rArmX = 0.08 - breath * 2;
    lForeX = -0.28;
    rForeX = -0.28;
    lKneeX = 0.08;
    rKneeX = 0.08;
  } else if (pose === 'set_bersedia') {
    // Exact Olympic crouch-start "BERSEDIA" (hands flat on line, rear knee resting on track!)
    bodyY = -0.44;
    torsoX = 1.38; // shoulderY = 0.46 + 0.48*cos(1.38) = 0.55m -> hands at y ≈ 0.02m
    headX = -0.92; // gaze ~1.5 m ahead down the lane
    // Arms straight down supporting fingers behind start line
    lArmX = -1.36;
    rArmX = -1.36;
    lArmZ = 0.16;
    rArmZ = -0.16;
    lForeX = -0.02;
    rForeX = -0.02;
    // Left (front) knee bent up, shoe squarely on front block pedal
    lLegX = -1.10;
    lKneeX = 2.08;
    // Right (rear) knee resting DOWN on the track surface, shoe on rear pedal
    rLegX = 0.08;
    rKneeX = 1.48;
  } else if (pose === 'set_siap') {
    // Exact "SIAP" (hips clearly higher than shoulders, hands remain glued to line!)
    bodyY = -0.23; // hipY = 0.67m
    torsoX = 1.82; // shoulderY = 0.67 + 0.48*cos(1.82) = 0.55m -> hands at y ≈ 0.02m!
    headX = -1.22; // calm forward-down focus
    lArmX = -1.80;
    rArmX = -1.80;
    lArmZ = 0.16;
    rArmZ = -0.16;
    lForeX = -0.02;
    rForeX = -0.02;
    // Front knee coiled ~90°, foot firmly on front pedal
    lLegX = -0.82;
    lKneeX = 1.50;
    // Rear knee coiled ~120°, foot firmly on rear pedal
    rLegX = -0.25;
    rKneeX = 1.28;
  } else if (pose === 'f1_roll') {
    // Smooth tucked forward somersault ON TOP of the blue mat (mat top y = 0.085 m).
    // Because bodyPivot sits at the feet (0,0,0) while torsoPivot is at y=+0.90,
    // rotating around +X orbits the hip to (0, 0.90*cos(θ), 0.90*sin(θ)).
    // Compensating (y, z) keeps the curled ball center pinned cleanly at y ≈ 0.56 m above the mat!
    const u = Math.max(0, Math.min(1, speedPhase));
    const theta = u * Math.PI * 2;
    const tuckEnv = Math.sin(u * Math.PI); // 0 upright -> 1 fully tucked mid-roll -> 0 standing
    const centerH = 0.64 + (1 - tuckEnv) * 0.26; // mat top = 0.085m; head/back stay safely >= 0.14m
    bodyY = centerH - 0.90 * Math.cos(theta);
    bodyRotX = theta;
    torsoX = 0.25 + tuckEnv * 0.65;
    headX = 0.2 + tuckEnv * 0.55;
    lArmX = -0.5 - tuckEnv * 0.9;
    rArmX = -0.5 - tuckEnv * 0.9;
    lForeX = -0.6 - tuckEnv * 0.85;
    rForeX = -0.6 - tuckEnv * 0.85;
    lLegX = -0.6 - tuckEnv * 1.05;
    rLegX = -0.6 - tuckEnv * 1.05;
    lKneeX = 0.9 + tuckEnv * 1.25;
    rKneeX = 0.9 + tuckEnv * 1.25;
  } else if (pose === 'slalom_lean') {
    // Dynamic zig-zag weave banking laterally around slalom cones
    const w = time * 13.5;
    const stride = Math.sin(w);
    const bounce = Math.abs(Math.cos(w)) * 0.09;
    bodyY = bounce;
    torsoX = 0.26;
    torsoZ = speedPhase * 0.34; // lean into curve (-1..+1)
    torsoY = -stride * 0.12;
    headX = -0.16;
    lLegX = -stride * 0.85;
    rLegX = stride * 0.85;
    lKneeX = Math.max(0.14, 0.24 + Math.max(0, stride) * 1.0);
    rKneeX = Math.max(0.14, 0.24 + Math.max(0, -stride) * 1.0);
    lArmX = stride * 0.95;
    rArmX = -stride * 0.95;
    lArmZ = 0.22;
    rArmZ = -0.22;
    lForeX = -1.38;
    rForeX = -1.38;
  } else if (pose === 'mini_hurdle') {
    // Quick low clearance over 45cm F1 mini hurdles
    bodyY = 0.04;
    torsoX = 0.52;
    headX = -0.32;
    rLegX = -1.22;
    rKneeX = 0.24;
    lLegX = 0.25;
    lLegZ = -0.52;
    lKneeX = 1.28;
    lArmX = -1.18;
    lForeX = -0.45;
    rArmX = 0.48;
    rForeX = -1.22;
  } else if (pose === 'sprint') {
    const w = time * 13.5 + speedPhase;
    const stride = Math.sin(w);
    const bounce = Math.abs(Math.cos(w)) * 0.11;
    bodyY = bounce;
    torsoX = 0.28 + Math.abs(stride) * 0.04;
    torsoY = -stride * 0.14;
    headX = -0.18;

    // Legs vigorous high-knee cycling
    lLegX = -stride * 0.95;
    rLegX = stride * 0.95;
    lKneeX = Math.max(0.12, 0.25 + Math.max(0, stride) * 1.15);
    rKneeX = Math.max(0.12, 0.25 + Math.max(0, -stride) * 1.15);

    // Opposite arms pumping crisp 90°
    lArmX = stride * 1.05;
    rArmX = -stride * 1.05;
    lForeX = -1.45;
    rForeX = -1.45;
    lArmZ = 0.06;
    rArmZ = -0.06;
  } else if (pose === 'finish_lean') {
    bodyY = 0.04;
    torsoX = 0.62;
    headX = -0.25;
    lArmX = 0.85;
    rArmX = 0.85;
    lForeX = -0.45;
    rForeX = -0.45;
    lLegX = -0.58;
    rLegX = 0.52;
    lKneeX = 0.32;
    rKneeX = 0.72;
  } else if (pose === 'hurdle_clear') {
    bodyY = 0.08;
    torsoX = 0.72;
    headX = -0.42;
    // Lead leg straight forward over hurdle bar
    rLegX = -1.42;
    rKneeX = 0.14;
    // Trail leg abducted sideways & bent horizontally
    lLegX = 0.22;
    lLegZ = -0.78;
    lKneeX = 1.48;
    // Opposite reach arm driving forward
    lArmX = -1.45;
    lForeX = -0.35;
    rArmX = 0.65;
    rForeX = -1.35;
  } else if (pose === 'relay_reach') {
    const w = time * 10.2 + speedPhase;
    const stride = Math.sin(w);
    bodyY = Math.abs(Math.cos(w)) * 0.07;
    torsoX = 0.22;
    torsoY = -0.28;
    headY = -0.55;
    // Right arm extended clearly backward palm-up to grab baton
    rArmX = 1.15;
    rArmZ = -0.18;
    rForeX = -0.22;
    lArmX = -stride * 0.75;
    lForeX = -1.35;
    lLegX = -stride * 0.72;
    rLegX = stride * 0.72;
    lKneeX = Math.max(0.14, 0.2 + Math.max(0, stride) * 0.85);
    rKneeX = Math.max(0.14, 0.2 + Math.max(0, -stride) * 0.85);
  } else if (pose === 'lj_takeoff') {
    bodyY = 0.06;
    torsoX = -0.1;
    headX = -0.2;
    // Drive knee high up!
    lLegX = -1.35;
    lKneeX = 1.32;
    rLegX = 0.42;
    rKneeX = 0.12;
    lArmX = 0.6;
    rArmX = -1.95;
    lForeX = -1.1;
    rForeX = -0.55;
  } else if (pose === 'lj_hang') {
    // Graceful hang-style arch mid-flight
    torsoX = -0.26;
    headX = -0.22;
    lArmX = -2.65;
    rArmX = -2.65;
    lArmZ = 0.22;
    rArmZ = -0.22;
    lForeX = -0.35;
    rForeX = -0.35;
    lLegX = 0.55;
    rLegX = 0.35;
    lKneeX = 1.15;
    rKneeX = 1.28;
  } else if (pose === 'lj_land') {
    // Both legs swept forward into sandpit with cushioning crouch
    bodyY = -0.28;
    torsoX = 0.62;
    lLegX = -1.18;
    rLegX = -1.18;
    lKneeX = 0.65;
    rKneeX = 0.65;
    lArmX = -0.55;
    rArmX = -0.55;
    lForeX = -0.35;
    rForeX = -0.35;
  } else if (pose === 'sp_prep') {
    bodyY = -0.06;
    torsoX = 0.22;
    torsoY = -0.35;
    // Right hand holding heavy shot tucked neatly under jaw
    rArmX = -1.02;
    rArmZ = -0.45;
    rForeX = -2.18;
    lArmX = -0.55;
    lArmZ = 0.38;
    lForeX = -0.6;
    lKneeX = 0.32;
    rKneeX = 0.45;
  } else if (pose === 'sp_glide') {
    // Low power-position coil facing back slightly
    bodyY = -0.2;
    torsoX = 0.45;
    torsoY = -0.62;
    torsoZ = -0.1;
    rArmX = -0.95;
    rArmZ = -0.52;
    rForeX = -2.25;
    lArmX = -0.65;
    lArmZ = 0.55;
    lForeX = -0.45;
    lLegX = -0.38;
    rLegX = 0.28;
    lKneeX = 0.62;
    rKneeX = 0.96;
  } else if (pose === 'sp_release') {
    // Explosive chest/hip drive forward-up at ~40° launch angle!
    bodyY = 0.08;
    torsoX = 0.26;
    torsoY = 0.42;
    headX = -0.25;
    rArmX = -2.22;
    rArmZ = -0.12;
    rForeX = -0.08;
    lArmX = 0.42;
    lArmZ = 0.35;
    lForeX = -1.2;
    lLegX = 0.28;
    rLegX = -0.36;
    lKneeX = 0.14;
    rKneeX = 0.22;
  } else if (pose === 'starter_ready') {
    torsoX = 0.05;
    rArmX = -0.65;
    rForeX = -0.65;
    lArmX = 0.05;
    lForeX = -0.35;
  } else if (pose === 'starter_signal') {
    torsoX = -0.06;
    rArmX = -2.75;
    rForeX = -0.1;
    lArmX = 0.12;
    lForeX = -0.4;
  } else if (pose === 'celebrate') {
    const hop = Math.abs(Math.sin(time * 5.2 + speedPhase)) * 0.14;
    bodyY = hop;
    torsoX = -0.06;
    lArmX = -2.65;
    rArmX = -2.65;
    lArmZ = 0.25;
    rArmZ = -0.25;
    lForeX = -0.25;
    rForeX = -0.25;
    lKneeX = 0.2;
    rKneeX = 0.2;
  }

  if (pose === 'f1_roll') {
    rig.bodyPivot.position.y = bodyY;
    rig.bodyPivot.position.z = -0.90 * Math.sin(bodyRotX);
    rig.bodyPivot.rotation.x = bodyRotX;
  } else {
    rig.bodyPivot.position.y = damp(rig.bodyPivot.position.y, bodyY, lam, dt);
    rig.bodyPivot.position.z = damp(rig.bodyPivot.position.z, 0, lam, dt);
    let rxNorm = ((rig.bodyPivot.rotation.x + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (rxNorm < -Math.PI) rxNorm += Math.PI * 2;
    rig.bodyPivot.rotation.x = damp(rxNorm, 0, lam, dt);
  }
  rig.torsoPivot.rotation.x = damp(rig.torsoPivot.rotation.x, torsoX, lam, dt);
  rig.torsoPivot.rotation.y = damp(rig.torsoPivot.rotation.y, torsoY, lam, dt);
  rig.torsoPivot.rotation.z = damp(rig.torsoPivot.rotation.z, torsoZ, lam, dt);
  rig.headPivot.rotation.x = damp(rig.headPivot.rotation.x, headX, lam, dt);
  rig.headPivot.rotation.y = damp(rig.headPivot.rotation.y, headY, lam, dt);

  rig.leftArmPivot.rotation.x = damp(rig.leftArmPivot.rotation.x, lArmX, lam, dt);
  rig.leftArmPivot.rotation.z = damp(rig.leftArmPivot.rotation.z, lArmZ, lam, dt);
  rig.rightArmPivot.rotation.x = damp(rig.rightArmPivot.rotation.x, rArmX, lam, dt);
  rig.rightArmPivot.rotation.z = damp(rig.rightArmPivot.rotation.z, rArmZ, lam, dt);
  rig.leftForearmPivot.rotation.x = damp(rig.leftForearmPivot.rotation.x, lForeX, lam, dt);
  rig.rightForearmPivot.rotation.x = damp(rig.rightForearmPivot.rotation.x, rForeX, lam, dt);

  rig.leftLegPivot.rotation.x = damp(rig.leftLegPivot.rotation.x, lLegX, lam, dt);
  rig.leftLegPivot.rotation.z = damp(rig.leftLegPivot.rotation.z, lLegZ, lam, dt);
  rig.rightLegPivot.rotation.x = damp(rig.rightLegPivot.rotation.x, rLegX, lam, dt);
  rig.rightLegPivot.rotation.z = damp(rig.rightLegPivot.rotation.z, rLegZ, lam, dt);
  rig.leftKneePivot.rotation.x = damp(rig.leftKneePivot.rotation.x, lKneeX, lam, dt);
  rig.rightKneePivot.rotation.x = damp(rig.rightKneePivot.rotation.x, rKneeX, lam, dt);
}
