import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ALL_SCENE_STATES,
  StudentSceneState,
  SCENE_EASE,
} from './types';
import { DoorAndOrbit } from './DoorAndOrbit';
import { DeskAndLaptop } from './DeskAndLaptop';
import { Character } from './Character';
import { FloatingStatCards } from './FloatingStatCards';

/**
 * StudentScene — Interactive animated student mascot for the TuitionOS login page.
 *
 * State Machine (`state: StudentSceneState`):
 * - `entering`      : Plays once on mount (~3.5s). Student walks in from doorway, sits, opens laptop, stat cards pop in.
 * - `idle`          : Default resting state. Breathing, blinking, slow head tilt, rotating orbit ring, glowing bar chart.
 * - `emailFocus`    : Triggered by email/identifier input `onFocus` / `onChange`. Looks toward form, leans +6°, tracks `emailLength`.
 * - `passwordFocus` : Triggered by password input `onFocus` while hidden. Raises closed book over eyes + "Private" tag.
 * - `passwordPeek`  : Triggered when user clicks show-password eye toggle while password is focused. Lowers book for one-eye peek.
 * - `submitting`    : Triggered on form submit while request is in flight. Fast typing + laptop progress bar.
 * - `error`         : Triggered on failed login response. Shrug, "?" bubble, worried brows, brief red screen flash.
 * - `success`       : Triggered on successful login. Jump with fist pump, squash/stretch, confetti burst (unmounts after 1.2s), doorway light.
 */

export interface StudentSceneProps {
  state: StudentSceneState;
  emailLength?: number;
  onDevSelectState?: (state: StudentSceneState) => void;
}

const CONFETTI_PIECES = Array.from({ length: 24 }, (_, i) => {
  const angle = (-150 + i * 11) * (Math.PI / 180);
  const speed = 55 + (i % 5) * 18;
  const colors = ['#22D3EE', '#F59E0B', '#60A5FA', '#34D399', '#FB923C', '#A78BFA'];
  return {
    id: i,
    x: 295 + ((i % 7) - 3) * 12,
    y: 195,
    dx: Math.cos(angle) * speed,
    dy: Math.sin(angle) * speed + 45,
    rot: (i % 2 === 0 ? 1 : -1) * (120 + i * 18),
    color: colors[i % colors.length],
  };
});

export const StudentScene: React.FC<StudentSceneProps> = ({
  state,
  emailLength = 0,
  onDevSelectState,
}) => {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [tabVisible, setTabVisible] = useState(true);
  const [enteringPhase, setEnteringPhase] = useState<'walk' | 'sit' | 'done'>(
    prefersReducedMotion ? 'done' : 'walk'
  );
  const [statsVisible, setStatsVisible] = useState(prefersReducedMotion || state !== 'entering');
  const [confettiActive, setConfettiActive] = useState(false);
  const [showDebugSwitcher, setShowDebugSwitcher] = useState(false);
  const [debugOpen, setDebugOpen] = useState(false);

  // Show dev switcher ONLY when non-production AND URL has ?debug=1
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isDev = Boolean((import.meta as any).env?.DEV);
    const hasDebugParam = new URLSearchParams(window.location.search).get('debug') === '1';
    setShowDebugSwitcher(isDev && hasDebugParam);
  }, []);

  // Pause looping animations when tab is hidden
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibilityChange = () => {
      setTabVisible(document.visibilityState === 'visible');
    };
    setTabVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  // Drive sub-phases of `entering`
  useEffect(() => {
    if (prefersReducedMotion) {
      setEnteringPhase('done');
      setStatsVisible(true);
      return;
    }
    if (state !== 'entering') {
      setEnteringPhase('done');
      setStatsVisible(true);
      return;
    }
    setEnteringPhase('walk');
    setStatsVisible(false);
    const sitTimer = setTimeout(() => setEnteringPhase('sit'), 1450);
    const statsTimer = setTimeout(() => setStatsVisible(true), 1950);
    const doneTimer = setTimeout(() => setEnteringPhase('done'), 2600);
    return () => {
      clearTimeout(sitTimer);
      clearTimeout(statsTimer);
      clearTimeout(doneTimer);
    };
  }, [state, prefersReducedMotion]);

  // Mount confetti on success, then UNMOUNT after 1.2s so nothing lingers on screen
  useEffect(() => {
    if (state !== 'success' || prefersReducedMotion) {
      setConfettiActive(false);
      return;
    }
    setConfettiActive(true);
    const unmountTimer = setTimeout(() => setConfettiActive(false), 1200);
    return () => clearTimeout(unmountTimer);
  }, [state, prefersReducedMotion]);

  const animateLoops = !prefersReducedMotion && tabVisible;

  return (
    <div
      data-scene-container="true"
      className="relative w-full max-w-[540px] mx-auto select-none overflow-hidden rounded-3xl"
    >
      {/* Decorative scene — strictly clipped inside 600x420 & aria-hidden */}
      <div
        aria-hidden="true"
        className="relative w-full aspect-[600/420] flex items-center justify-center overflow-hidden"
      >
        <FloatingStatCards
          visible={statsVisible}
          animateLoops={animateLoops}
          reducedMotion={prefersReducedMotion}
        />

        <motion.svg
          viewBox="0 0 600 420"
          className="relative z-20 w-full h-full"
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35, ease: SCENE_EASE }}
        >
          <defs>
            <clipPath id="studentSceneClip">
              <rect x="0" y="0" width="600" height="420" />
            </clipPath>
            <linearGradient id="doorLightGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#22D3EE" stopOpacity="0" />
            </linearGradient>
          </defs>

          <g clipPath="url(#studentSceneClip)">
            <DoorAndOrbit state={state} animateLoops={animateLoops} />
            <DeskAndLaptop
              state={state}
              animateLoops={animateLoops}
              enteringPhase={enteringPhase}
            />
            <Character
              state={state}
              emailLength={emailLength}
              animateLoops={animateLoops}
              enteringPhase={enteringPhase}
            />

            {/* Success Confetti & Mini Graduation Caps (unmounts after 1.2s) */}
            {confettiActive && (
              <g data-confetti-burst="true">
                {CONFETTI_PIECES.map((c) => (
                  <motion.rect
                    key={c.id}
                    x={c.x}
                    y={c.y}
                    width="7"
                    height="4"
                    rx="1"
                    fill={c.color}
                    initial={{ opacity: 1, x: 0, y: 0, rotate: 0, scale: 0.6 }}
                    animate={{
                      opacity: [1, 1, 0],
                      x: c.dx,
                      y: c.dy,
                      rotate: c.rot,
                      scale: [0.8, 1.1, 0.7],
                    }}
                    transition={{ duration: 1.15, ease: SCENE_EASE }}
                  />
                ))}
                {/* Mini Graduation Caps */}
                <motion.g
                  initial={{ opacity: 0, x: 255, y: 190, scale: 0.6, rotate: 0 }}
                  animate={{ opacity: [0, 1, 0], x: 225, y: 120, scale: 1, rotate: -18 }}
                  transition={{ duration: 1.15, ease: SCENE_EASE }}
                >
                  <polygon points="-12,0 0,-6 12,0 0,6" fill="#F59E0B" />
                  <rect x="-5" y="4" width="10" height="5" rx="1" fill="#0F1B4D" />
                </motion.g>
                <motion.g
                  initial={{ opacity: 0, x: 325, y: 190, scale: 0.6, rotate: 0 }}
                  animate={{ opacity: [0, 1, 0], x: 355, y: 125, scale: 1, rotate: 20 }}
                  transition={{ duration: 1.15, ease: SCENE_EASE }}
                >
                  <polygon points="-12,0 0,-6 12,0 0,6" fill="#22D3EE" />
                  <rect x="-5" y="4" width="10" height="5" rx="1" fill="#0F1B4D" />
                </motion.g>
              </g>
            )}
          </g>
        </motion.svg>
      </div>

      {/* Collapsed floating dev-only state switcher fixed to bottom-left ONLY when ?debug=1 */}
      {showDebugSwitcher &&
        onDevSelectState &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            data-debug-switcher="true"
            className="fixed bottom-4 left-4 z-[9999] flex flex-col items-start gap-2"
          >
            {debugOpen && (
              <div className="bg-slate-950/95 border border-cyan-400/30 rounded-xl p-2 shadow-2xl flex flex-wrap gap-1 max-w-[260px]">
                {ALL_SCENE_STATES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => onDevSelectState(s)}
                    className={`px-2 py-1 rounded-md text-[10px] font-mono border transition cursor-pointer ${
                      state === s
                        ? 'bg-cyan-400 text-slate-950 border-cyan-300 font-bold'
                        : 'bg-white/10 text-white/80 border-white/15 hover:bg-white/20'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => setDebugOpen((o) => !o)}
              className="px-2.5 py-1 rounded-lg bg-slate-900/90 border border-cyan-400/40 text-cyan-300 text-[10px] font-mono font-bold shadow-lg hover:bg-slate-800 cursor-pointer"
            >
              {debugOpen ? 'Close Scene Debug' : `Scene: ${state}`}
            </button>
          </div>,
          document.body
        )}
    </div>
  );
};
