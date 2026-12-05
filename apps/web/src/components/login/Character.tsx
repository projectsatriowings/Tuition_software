import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CharacterPose,
  LIMB,
  POSES,
  SCENE_EASE,
  SCENE_SPRING,
  StudentSceneState,
} from './types';

interface CharacterProps {
  state: StudentSceneState;
  emailLength: number;
  animateLoops: boolean;
  enteringPhase: 'walk' | 'sit' | 'done';
}

function usePose(
  state: StudentSceneState,
  enteringPhase: 'walk' | 'sit' | 'done',
  animateLoops: boolean
) {
  const [walkStep, setWalkStep] = useState(0);
  const [typeTick, setTypeTick] = useState(false);
  const [celebrateStep, setCelebrateStep] = useState<'anticipation' | 'jump' | 'land'>('jump');

  // Walk cycle alternating walkA / walkB every 280ms during entering walk phase
  useEffect(() => {
    if (state !== 'entering' || enteringPhase !== 'walk' || !animateLoops) {
      setWalkStep(0);
      return;
    }
    const id = setInterval(() => setWalkStep((s) => s + 1), 280);
    return () => clearInterval(id);
  }, [state, enteringPhase, animateLoops]);

  // Typing hand alternation (180ms emailFocus, 90ms submitting)
  useEffect(() => {
    if ((state !== 'emailFocus' && state !== 'submitting') || !animateLoops) {
      setTypeTick(false);
      return;
    }
    const interval = state === 'submitting' ? 90 : 180;
    const id = setInterval(() => setTypeTick((t) => !t), interval);
    return () => clearInterval(id);
  }, [state, animateLoops]);

  // Success sequence: 1) anticipation (120ms) -> 2) jump (280ms) -> 3) land (200ms)
  useEffect(() => {
    if (state !== 'success') {
      setCelebrateStep('jump');
      return;
    }
    if (!animateLoops) {
      setCelebrateStep('jump');
      return;
    }
    setCelebrateStep('anticipation');
    const jumpId = setTimeout(() => setCelebrateStep('jump'), 120);
    const landId = setTimeout(() => setCelebrateStep('land'), 460);
    return () => {
      clearTimeout(jumpId);
      clearTimeout(landId);
    };
  }, [state, animateLoops]);

  let pose: CharacterPose = POSES.seatedIdle;

  if (state === 'entering') {
    if (enteringPhase === 'walk') {
      const base = walkStep % 2 === 0 ? POSES.walkA : POSES.walkB;
      const progress = Math.min(1, walkStep / 5);
      pose = {
        ...base,
        rootX: 82 + progress * 110,
        rootY: 266 + (walkStep % 2 === 0 ? 0 : -3),
      };
    } else {
      pose = POSES.seatedIdle;
    }
  } else if (state === 'idle') {
    pose = POSES.seatedIdle;
  } else if (state === 'emailFocus') {
    pose = {
      ...POSES.lookAtForm,
      upperArmL: POSES.lookAtForm.upperArmL + (typeTick ? -4 : 3),
      upperArmR: POSES.lookAtForm.upperArmR + (typeTick ? 3 : -4),
    };
  } else if (state === 'passwordFocus') {
    pose = POSES.coverEyes;
  } else if (state === 'passwordPeek') {
    pose = POSES.peek;
  } else if (state === 'submitting') {
    pose = {
      ...POSES.typing,
      upperArmL: POSES.typing.upperArmL + (typeTick ? -6 : 5),
      upperArmR: POSES.typing.upperArmR + (typeTick ? 5 : -6),
    };
  } else if (state === 'error') {
    pose = POSES.shrug;
  } else if (state === 'success') {
    pose =
      celebrateStep === 'anticipation'
        ? POSES.celebrateAnticipation
        : celebrateStep === 'land'
          ? POSES.celebrateLand
          : POSES.celebrateJump;
  }

  return pose;
}

export const Character: React.FC<CharacterProps> = ({
  state,
  emailLength,
  animateLoops,
  enteringPhase,
}) => {
  const [isBlinking, setIsBlinking] = useState(false);
  const pose = usePose(state, enteringPhase, animateLoops);

  // Random 3-5s blink (120ms close), disabled when reducedMotion or hidden tab
  useEffect(() => {
    if (!animateLoops || state === 'passwordFocus') {
      setIsBlinking(false);
      return;
    }
    let scheduleId: ReturnType<typeof setTimeout>;
    let closeId: ReturnType<typeof setTimeout>;
    const nextBlink = () => {
      scheduleId = setTimeout(() => {
        setIsBlinking(true);
        closeId = setTimeout(() => {
          setIsBlinking(false);
          nextBlink();
        }, 120);
      }, 3000 + Math.random() * 2000);
    };
    nextBlink();
    return () => {
      clearTimeout(scheduleId);
      clearTimeout(closeId);
    };
  }, [animateLoops, state]);

  const isPasswordFocus = state === 'passwordFocus';
  const isPasswordPeek = state === 'passwordPeek';
  const isEmail = state === 'emailFocus';
  const isError = state === 'error';
  const isSuccess = state === 'success';
  const isSubmitting = state === 'submitting';
  const showBook = isPasswordFocus || isPasswordPeek;

  const pupilShiftX = isEmail
    ? 2.2 + Math.min(emailLength, 24) * 0.08
    : isSubmitting
      ? 1.8
      : isPasswordPeek
        ? 1.0
        : 0;

  const poseTransition =
    state === 'passwordFocus' || state === 'passwordPeek' || state === 'success'
      ? SCENE_SPRING
      : { duration: 0.35, ease: SCENE_EASE };

  return (
    <g>
      {/* Contact shadow under feet */}
      <motion.ellipse
        cy="346"
        rx="22"
        ry="4.5"
        fill="rgba(7, 14, 43, 0.55)"
        initial={false}
        animate={{
          cx: pose.rootX + 26,
          scale: isSuccess ? 0.65 : 1,
          opacity: isSuccess ? 0.35 : 0.6,
        }}
        transition={poseTransition}
      />

      {/* ROOT -> HIPS (pivot at origin: (0,0) = hip joint) */}
      <motion.g
        initial={false}
        animate={{
          x: pose.rootX,
          y: pose.rootY,
          scaleX: pose.scaleX,
          scaleY: pose.scaleY,
        }}
        transition={poseTransition}
      >
        {/* LAYER 1: BACK ARM (Left Arm) attached to torso */}
        <g transform="translate(0, 0)">
          <motion.g
            animate={{ rotate: pose.torsoRotate }}
            transition={poseTransition}
          >
            {/* Shoulder L pivot at (4, -56 + shoulderYOffset) */}
            <motion.g
              initial={false}
              animate={{ x: 4, y: -56 + pose.shoulderYOffset }}
              transition={poseTransition}
            >
              <motion.g
                initial={false}
                animate={{ rotate: pose.upperArmL }}
                transition={poseTransition}
              >
                {/* Upper arm L (length 38 down along +Y) */}
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2={LIMB.upperArm}
                  stroke="#1D4ED8"
                  strokeWidth="12"
                  strokeLinecap="round"
                />
                {/* Elbow L pivot at (0, 38) */}
                <g transform={`translate(0, ${LIMB.upperArm})`}>
                  <motion.g
                    initial={false}
                    animate={{ rotate: pose.forearmL }}
                    transition={poseTransition}
                  >
                    {/* Forearm L (length 34 down along +Y) */}
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2={LIMB.forearm}
                      stroke="#1D4ED8"
                      strokeWidth="10.5"
                      strokeLinecap="round"
                    />
                    {/* Hand L at (0, 34) */}
                    <circle cx="0" cy={LIMB.forearm} r="5.5" fill="#F4C29F" />
                  </motion.g>
                </g>
              </motion.g>
            </motion.g>
          </motion.g>
        </g>

        {/* LAYER 2: LEGS (hip -> thigh -> knee -> shin -> foot) */}
        {/* Left Leg (back leg) */}
        <g transform="translate(-4, 2)">
          <motion.g initial={false} animate={{ rotate: pose.thighL }} transition={poseTransition}>
            <line
              x1="0"
              y1="0"
              x2="0"
              y2={LIMB.thigh}
              stroke="#0F1B4D"
              strokeWidth="13"
              strokeLinecap="round"
            />
            <g transform={`translate(0, ${LIMB.thigh})`}>
              <motion.g initial={false} animate={{ rotate: pose.shinL }} transition={poseTransition}>
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2={LIMB.shin}
                  stroke="#0F1B4D"
                  strokeWidth="11.5"
                  strokeLinecap="round"
                />
                {/* Foot L */}
                <g transform={`translate(0, ${LIMB.shin})`}>
                  <rect x="-5" y="-2" width="22" height="10" rx="5" fill="#E2E8F0" />
                </g>
              </motion.g>
            </g>
          </motion.g>
        </g>

        {/* Right Leg (front leg) */}
        <g transform="translate(6, 2)">
          <motion.g initial={false} animate={{ rotate: pose.thighR }} transition={poseTransition}>
            <line
              x1="0"
              y1="0"
              x2="0"
              y2={LIMB.thigh}
              stroke="#172554"
              strokeWidth="13.5"
              strokeLinecap="round"
            />
            <g transform={`translate(0, ${LIMB.thigh})`}>
              <motion.g initial={false} animate={{ rotate: pose.shinR }} transition={poseTransition}>
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2={LIMB.shin}
                  stroke="#172554"
                  strokeWidth="12"
                  strokeLinecap="round"
                />
                {/* Foot R */}
                <g transform={`translate(0, ${LIMB.shin})`}>
                  <rect x="-5" y="-2" width="22" height="10" rx="5" fill="#F8FAFC" />
                </g>
              </motion.g>
            </g>
          </motion.g>
        </g>

        {/* LAYER 3: TORSO + BACKPACK + HEAD + FRONT ARM */}
        <motion.g
          initial={false}
          animate={{ rotate: pose.torsoRotate }}
          transition={poseTransition}
        >
          {/* Subtle breathing loop (torso scaleY 1 -> 1.02 over 3s) */}
          <motion.g
            animate={
              animateLoops && state !== 'entering'
                ? { scaleY: [1, 1.02, 1] }
                : { scaleY: 1 }
            }
            transition={
              animateLoops && state !== 'entering'
                ? { duration: 3, repeat: Infinity, ease: 'easeInOut' }
                : { duration: 0.2 }
            }
          >
            {/* Backpack attached to back of torso */}
            <g transform="translate(-22, -60)">
              <rect
                x="-8"
                y="0"
                width="20"
                height="48"
                rx="8"
                fill="#F59E0B"
                stroke="#D97706"
                strokeWidth="1.4"
              />
              <rect x="-5" y="16" width="13" height="22" rx="4" fill="#FB923C" />
            </g>

            {/* Torso (height ~70 from y=-70 to y=0) */}
            <rect
              x="-18"
              y={-LIMB.torso}
              width="38"
              height={LIMB.torso}
              rx="14"
              fill="#2563EB"
              stroke="#60A5FA"
              strokeWidth="1.4"
            />
            {/* Hoodie pocket */}
            <path d="M-11 -24 L13 -24 L10 -6 L-8 -6 Z" fill="#1D4ED8" />

            {/* School ID Lanyard */}
            <path
              d="M-6 -68 L3 -42 L11 -68"
              fill="none"
              stroke="#22D3EE"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <rect x="-3" y="-42" width="12" height="15" rx="2.5" fill="#F8FAFC" stroke="#22D3EE" strokeWidth="1.2" />
            <rect x="0" y="-38" width="6" height="5" rx="1" fill="#0F1B4D" />

            {/* NECK -> HEAD (pivot at (2, -74)) */}
            <g transform="translate(2, -74)">
              {/* Neck */}
              <rect x="-6" y="-8" width="12" height="14" rx="5" fill="#E8B08A" />

              <motion.g
                initial={false}
                animate={
                  animateLoops && state === 'idle'
                    ? { rotate: [0, 3.5, 0, -2.5, 0] }
                    : { rotate: pose.headRotate }
                }
                transition={
                  animateLoops && state === 'idle'
                    ? { duration: 6, repeat: Infinity, ease: 'easeInOut' }
                    : poseTransition
                }
              >
                {/* Head (radius 26 centered at (0, -28)) */}
                <circle cx="0" cy="-28" r={LIMB.headRadius} fill="#F4C29F" />
                {/* Hair */}
                <path
                  d="M-26 -30 C-26 -54, 24 -58, 26 -34 C20 -44, 6 -46, -4 -42 C-15 -38, -20 -34, -26 -30 Z"
                  fill="#0F1B4D"
                />
                {/* Ear */}
                <circle cx="-24" cy="-26" r="5" fill="#E8B08A" />

                {/* Eyebrows */}
                <motion.g
                  initial={false}
                  animate={{ y: pose.browLift }}
                  transition={{ duration: 0.25, ease: SCENE_EASE }}
                >
                  <g transform="translate(-4, -39)">
                    <motion.path
                      d="M-5 0 Q0 -2.5 5 0"
                      fill="none"
                      stroke="#0F1B4D"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      animate={{ rotate: -pose.browTilt }}
                    />
                  </g>
                  <g transform="translate(13, -39)">
                    <motion.path
                      d="M-5 0 Q0 -2.5 5 0"
                      fill="none"
                      stroke="#0F1B4D"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      animate={{ rotate: pose.browTilt }}
                    />
                  </g>
                </motion.g>

                {/* Eyes (white sclera, pupil, highlight dot, blink lid) */}
                <g>
                  {/* Left eye */}
                  <g transform="translate(-3, -29)">
                    <motion.g
                      animate={{ scaleY: isBlinking ? 0.08 : isPasswordPeek ? 0.65 : 1 }}
                      transition={{ duration: 0.08 }}
                    >
                      <ellipse cx="0" cy="0" rx="4.4" ry="4.8" fill="#FFFFFF" />
                      {!isPasswordFocus && (
                        <motion.g animate={{ x: pupilShiftX }} transition={{ duration: 0.2 }}>
                          <circle cx="0.6" cy="0" r="2.4" fill="#0F1B4D" />
                          <circle cx="1.4" cy="-1.1" r="0.9" fill="#FFFFFF" />
                        </motion.g>
                      )}
                    </motion.g>
                  </g>

                  {/* Right eye */}
                  <g transform="translate(13, -29)">
                    <motion.g
                      animate={{ scaleY: isBlinking ? 0.08 : isPasswordPeek ? 0.78 : 1 }}
                      transition={{ duration: 0.08 }}
                    >
                      <ellipse cx="0" cy="0" rx="4.4" ry="4.8" fill="#FFFFFF" />
                      {!isPasswordFocus && (
                        <motion.g animate={{ x: pupilShiftX }} transition={{ duration: 0.2 }}>
                          <circle cx="0.6" cy="0" r="2.4" fill="#0F1B4D" />
                          <circle cx="1.4" cy="-1.1" r="0.9" fill="#FFFFFF" />
                        </motion.g>
                      )}
                    </motion.g>
                  </g>
                </g>

                {/* Mouth */}
                <motion.path
                  fill="none"
                  stroke="#7C2D12"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  initial={false}
                  animate={{
                    d: isSuccess
                      ? 'M-2 -16 Q6 -7 14 -16'
                      : isError
                        ? 'M-1 -13 Q6 -18 13 -13'
                        : isPasswordPeek
                          ? 'M0 -15 Q6 -13 12 -16'
                          : 'M-1 -16 Q6 -11 13 -16',
                  }}
                  transition={{ duration: 0.25 }}
                />
              </motion.g>
            </g>

            {/* LAYER 4: FRONT ARM (Right Arm) + CHILD BOOK PROP */}
            <motion.g
              initial={false}
              animate={{ x: 2, y: -56 + pose.shoulderYOffset }}
              transition={poseTransition}
            >
              <motion.g
                initial={false}
                animate={{ rotate: pose.upperArmR }}
                transition={poseTransition}
              >
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2={LIMB.upperArm}
                  stroke="#2563EB"
                  strokeWidth="12.5"
                  strokeLinecap="round"
                />
                {/* Elbow R pivot at (0, 38) */}
                <g transform={`translate(0, ${LIMB.upperArm})`}>
                  <motion.g
                    initial={false}
                    animate={{ rotate: pose.forearmR }}
                    transition={poseTransition}
                  >
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2={LIMB.forearm}
                      stroke="#2563EB"
                      strokeWidth="11"
                      strokeLinecap="round"
                    />
                    {/* Hand R at (0, 34) */}
                    <g transform={`translate(0, ${LIMB.forearm})`}>
                      <circle cx="0" cy="0" r="6" fill="#F4C29F" />

                      {/* BOOK PROP: Child of Hand R! Wrapped in static transform so motion scale never overrides translate */}
                      {showBook && (
                        <g transform="translate(-14, 16) rotate(180)">
                          <motion.g
                            initial={{ opacity: 0, scale: 0.7 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={SCENE_SPRING}
                          >
                            <rect
                              x="-28"
                              y="-18"
                              width="56"
                              height="36"
                              rx="4"
                              fill="#F59E0B"
                              stroke="#FEF3C7"
                              strokeWidth="1.6"
                            />
                            <rect x="-3" y="-17" width="6" height="34" rx="1" fill="#D97706" />
                            <line x1="-20" y1="-8" x2="-8" y2="-8" stroke="#FEF3C7" strokeWidth="2" strokeLinecap="round" />
                            <line x1="8" y1="-8" x2="20" y2="-8" stroke="#FEF3C7" strokeWidth="2" strokeLinecap="round" />
                            <line x1="-20" y1="0" x2="-10" y2="0" stroke="#FEF3C7" strokeWidth="2" strokeLinecap="round" />
                            <line x1="8" y1="0" x2="18" y2="0" stroke="#FEF3C7" strokeWidth="2" strokeLinecap="round" />
                          </motion.g>
                        </g>
                      )}
                    </g>
                  </motion.g>
                </g>
              </motion.g>
            </motion.g>
          </motion.g>
        </motion.g>

        {/* REACTION BUBBLES (Children of root so they track character cleanly inside clipPath) */}
        {isEmail && (
          <motion.g
            initial={{ opacity: 0, scale: 0.6, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={SCENE_SPRING}
            transform="translate(32, -148)"
          >
            <rect x="0" y="0" width="38" height="22" rx="11" fill="#22D3EE" />
            <circle cx="11" cy="11" r="2.2" fill="#0F1B4D" />
            <circle cx="19" cy="11" r="2.2" fill="#0F1B4D" />
            <circle cx="27" cy="11" r="2.2" fill="#0F1B4D" />
          </motion.g>
        )}

        {isPasswordFocus && (
          <motion.g
            initial={{ opacity: 0, y: 8, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={SCENE_SPRING}
            transform="translate(-32, -156)"
          >
            <rect x="0" y="0" width="70" height="24" rx="12" fill="#0F1B4D" stroke="#22D3EE" strokeWidth="1.4" />
            <text x="35" y="15.5" textAnchor="middle" fill="#E0F2FE" fontSize="10.5" fontWeight="700">
              🔒 Private
            </text>
          </motion.g>
        )}

        {isError && (
          <g transform="translate(8, -148)">
            <motion.g
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1, rotate: [0, -12, 12, -8, 0] }}
              transition={{ duration: 0.45 }}
            >
              <circle cx="0" cy="0" r="15" fill="#EF4444" stroke="#FECACA" strokeWidth="1.8" />
              <text x="0" y="5.5" textAnchor="middle" fill="#FFFFFF" fontSize="16" fontWeight="900">
                ?
              </text>
            </motion.g>
          </g>
        )}
      </motion.g>
    </g>
  );
};
