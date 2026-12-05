export type StudentSceneState =
  | 'entering'
  | 'idle'
  | 'emailFocus'
  | 'passwordFocus'
  | 'passwordPeek'
  | 'submitting'
  | 'error'
  | 'success';

export const ALL_SCENE_STATES: StudentSceneState[] = [
  'entering',
  'idle',
  'emailFocus',
  'passwordFocus',
  'passwordPeek',
  'submitting',
  'error',
  'success',
];

export const SCENE_SPRING = {
  type: 'spring' as const,
  stiffness: 220,
  damping: 22,
};

export const SCENE_EASE = [0.22, 1, 0.36, 1] as const;

export interface CharacterPose {
  rootX: number;
  rootY: number;
  scaleX: number;
  scaleY: number;
  torsoRotate: number;
  headRotate: number;
  shoulderYOffset: number;
  upperArmL: number;
  forearmL: number;
  upperArmR: number;
  forearmR: number;
  thighL: number;
  shinL: number;
  thighR: number;
  shinR: number;
  /** -1..+1 brow tilt/lift */
  browLift: number;
  browTilt: number;
}

export const LIMB = {
  torso: 70,
  headRadius: 26,
  upperArm: 38,
  forearm: 34,
  thigh: 46,
  shin: 44,
} as const;

/**
 * 2-bone planar IK solver for arm (joint at 0,0 pointing +Y downwards at angle 0).
 * Positive rotation rotates clockwise (towards +X? Wait: in SVG, +X is right, +Y is down.
 * Rotating +Y (0, 1) by +theta: x' = -sin(theta), y' = cos(theta).
 * So NEGATIVE angle rotates forward (+X, toward the desk on the right)!
 */
export function solveArmForwardIK(
  shoulderX: number,
  shoulderY: number,
  targetX: number,
  targetY: number,
  L1 = LIMB.upperArm,
  L2 = LIMB.forearm
): { upperArm: number; forearm: number } {
  const dx = targetX - shoulderX;
  const dy = targetY - shoulderY;
  const dist = Math.min(L1 + L2 - 0.5, Math.max(Math.abs(L1 - L2) + 0.5, Math.hypot(dx, dy)));

  // Angle from +Y axis toward +X: atan2(dx, dy) -> positive when target is to the right (+X).
  // In SVG rotate(deg), +Y rotated by `a` goes to (-sin(a), cos(a)), so forward (+X) is NEGATIVE deg.
  const baseAngle = Math.atan2(dx, dy);

  const cosShoulder = (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist);
  const shoulderOffset = Math.acos(Math.max(-1, Math.min(1, cosShoulder)));

  const cosElbow = (L1 * L1 + L2 * L2 - dist * dist) / (2 * L1 * L2);
  const interiorElbow = Math.acos(Math.max(-1, Math.min(1, cosElbow)));

  // Elbow bends downward/back-slightly, so upperArm is slightly higher (more forward), forearm bends up toward target
  const upperRad = -(baseAngle - shoulderOffset * 0.55);
  const forearmRad = -(Math.PI - interiorElbow);

  // Recompute cleanly with standard elbow-down configuration:
  // Upper arm angle from +Y: alpha = baseAngle - shoulderOffset (closer to horizontal? No, larger angle from +Y -> more forward!)
  // Wait: if baseAngle > 0 (target is right & down), baseAngle + shoulderOffset puts elbow DOWN-BACK? No, +shoulderOffset puts elbow higher, -shoulderOffset puts elbow lower!
  // Let's use elbow-DOWN: alpha = baseAngle - shoulderOffset, then forearm bends UP by -(PI - interiorElbow).
  const alpha = baseAngle - shoulderOffset;
  const beta = Math.PI - interiorElbow;
  void upperRad;
  void forearmRad;

  return {
    upperArm: (-alpha * 180) / Math.PI,
    forearm: (-beta * 180) / Math.PI,
  };
}

// Seated shoulder world coordinates when hips=(215, 290), torsoRotate=4deg
// Shoulder local relative to hips is (4, -56). World approx (219, 234).
// Laptop keyboard keys are at (278, 270), well within L1+L2 = 72px reach.
const KEYBOARD_IK = solveArmForwardIK(219, 234, 278, 270);
const IDLE_REST_IK = solveArmForwardIK(219, 234, 264, 272);

export const POSES: Record<string, CharacterPose> = {
  walkA: {
    rootX: 110,
    rootY: 268,
    scaleX: 1,
    scaleY: 1,
    torsoRotate: 4,
    headRotate: 2,
    shoulderYOffset: 0,
    upperArmL: 14,
    forearmL: -18,
    upperArmR: -14,
    forearmR: -22,
    thighL: -18,
    shinL: 16,
    thighR: 18,
    shinR: 10,
    browLift: 0,
    browTilt: 0,
  },
  walkB: {
    rootX: 155,
    rootY: 265,
    scaleX: 1,
    scaleY: 1,
    torsoRotate: 4,
    headRotate: 2,
    shoulderYOffset: 0,
    upperArmL: -14,
    forearmL: -22,
    upperArmR: 14,
    forearmR: -18,
    thighL: 18,
    shinL: 10,
    thighR: -18,
    shinR: 16,
    browLift: 0,
    browTilt: 0,
  },
  seatedIdle: {
    rootX: 215,
    rootY: 290,
    scaleX: 1,
    scaleY: 1,
    torsoRotate: 4,
    headRotate: 0,
    shoulderYOffset: 0,
    upperArmL: IDLE_REST_IK.upperArm,
    forearmL: IDLE_REST_IK.forearm,
    upperArmR: IDLE_REST_IK.upperArm + 6,
    forearmR: IDLE_REST_IK.forearm - 4,
    thighL: -88,
    shinL: 88,
    thighR: -84,
    shinR: 84,
    browLift: 0,
    browTilt: 0,
  },
  typing: {
    rootX: 215,
    rootY: 290,
    scaleX: 1,
    scaleY: 1,
    torsoRotate: 6,
    headRotate: 4,
    shoulderYOffset: 0,
    upperArmL: KEYBOARD_IK.upperArm,
    forearmL: KEYBOARD_IK.forearm,
    upperArmR: KEYBOARD_IK.upperArm + 4,
    forearmR: KEYBOARD_IK.forearm - 4,
    thighL: -88,
    shinL: 88,
    thighR: -84,
    shinR: 84,
    browLift: 0,
    browTilt: 0,
  },
  lookAtForm: {
    rootX: 215,
    rootY: 290,
    scaleX: 1,
    scaleY: 1,
    torsoRotate: 6,
    headRotate: 10,
    shoulderYOffset: 0,
    upperArmL: KEYBOARD_IK.upperArm,
    forearmL: KEYBOARD_IK.forearm,
    upperArmR: KEYBOARD_IK.upperArm + 4,
    forearmR: KEYBOARD_IK.forearm - 4,
    thighL: -88,
    shinL: 88,
    thighR: -84,
    shinR: 84,
    browLift: -2.5,
    browTilt: 0,
  },
  // Both arms raise, elbows bend so BOTH hands hold an open book directly in front of the face!
  coverEyes: {
    rootX: 215,
    rootY: 290,
    scaleX: 1,
    scaleY: 1,
    torsoRotate: 2,
    headRotate: 0,
    shoulderYOffset: 0,
    upperArmL: -98,
    forearmL: -82,
    upperArmR: -94,
    forearmR: -86,
    thighL: -88,
    shinL: 88,
    thighR: -84,
    shinR: 84,
    browLift: 0,
    browTilt: 0,
  },
  // Book lowers ~16px so one eye peeks over it with raised brow
  peek: {
    rootX: 215,
    rootY: 290,
    scaleX: 1,
    scaleY: 1,
    torsoRotate: 3,
    headRotate: 4,
    shoulderYOffset: 0,
    upperArmL: -76,
    forearmL: -82,
    upperArmR: -72,
    forearmR: -86,
    thighL: -88,
    shinL: 88,
    thighR: -84,
    shinR: 84,
    browLift: -3,
    browTilt: -6,
  },
  shrug: {
    rootX: 215,
    rootY: 290,
    scaleX: 1,
    scaleY: 1,
    torsoRotate: -2,
    headRotate: -6,
    shoulderYOffset: -6,
    upperArmL: 18,
    forearmL: -68,
    upperArmR: -28,
    forearmR: -62,
    thighL: -88,
    shinL: 88,
    thighR: -84,
    shinR: 84,
    browLift: -1.5,
    browTilt: 14,
  },
  celebrateAnticipation: {
    rootX: 215,
    rootY: 298,
    scaleX: 1.05,
    scaleY: 0.94,
    torsoRotate: 6,
    headRotate: -4,
    shoulderYOffset: 2,
    upperArmL: 16,
    forearmL: -30,
    upperArmR: 12,
    forearmR: -30,
    thighL: -72,
    shinL: 72,
    thighR: -68,
    shinR: 68,
    browLift: -2,
    browTilt: 0,
  },
  celebrateJump: {
    rootX: 215,
    rootY: 230, // -60px jump!
    scaleX: 0.96,
    scaleY: 1.06,
    torsoRotate: -4,
    headRotate: -6,
    shoulderYOffset: -3,
    upperArmL: -148, // fist pump up!
    forearmL: -24,
    upperArmR: 48, // other arm out!
    forearmR: -24,
    thighL: -22,
    shinL: 34,
    thighR: 18,
    shinR: 28,
    browLift: -3.5,
    browTilt: 0,
  },
  celebrateLand: {
    rootX: 215,
    rootY: 286,
    scaleX: 1.04,
    scaleY: 0.95,
    torsoRotate: 2,
    headRotate: -2,
    shoulderYOffset: 0,
    upperArmL: -120,
    forearmL: -30,
    upperArmR: 28,
    forearmR: -25,
    thighL: -16,
    shinL: 18,
    thighR: 12,
    shinR: 12,
    browLift: -2,
    browTilt: 0,
  },
};
