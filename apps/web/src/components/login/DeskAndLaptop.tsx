import React from 'react';
import { motion } from 'framer-motion';
import { StudentSceneState, SCENE_EASE, SCENE_SPRING } from './types';

interface DeskAndLaptopProps {
  state: StudentSceneState;
  animateLoops: boolean;
  enteringPhase: 'walk' | 'sit' | 'done';
}

export const DeskAndLaptop: React.FC<DeskAndLaptopProps> = ({
  state,
  animateLoops,
  enteringPhase,
}) => {
  const isLidOpen = state !== 'entering' || enteringPhase !== 'walk';
  const isError = state === 'error';
  const isSubmitting = state === 'submitting';
  const isSuccess = state === 'success';
  const chairPulled = state === 'entering' && enteringPhase === 'walk';

  return (
    <g>
      {/* Soft contact shadows under chair & desk */}
      <ellipse cx="215" cy="347" rx="34" ry="5" fill="rgba(7, 14, 43, 0.6)" />
      <ellipse cx="338" cy="347" rx="84" ry="6" fill="rgba(7, 14, 43, 0.6)" />

      {/* Chair (seat at y=292, backrest x=178..190, legs down to y=346) */}
      <g transform="translate(215, 294)">
        <motion.g
          initial={false}
          animate={{ x: chairPulled ? -20 : 0 }}
          transition={SCENE_SPRING}
        >
          {/* Backrest */}
          <rect
            x="-36"
            y="-54"
            width="12"
            height="58"
            rx="5"
            fill="#1E3A8A"
            stroke="#60A5FA"
            strokeWidth="1.4"
          />
          {/* Seat */}
          <rect x="-32" y="-2" width="60" height="10" rx="5" fill="#2563EB" />
          {/* Chair legs */}
          <line x1="-24" y1="8" x2="-28" y2="52" stroke="#64748B" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="20" y1="8" x2="24" y2="52" stroke="#64748B" strokeWidth="3.5" strokeLinecap="round" />
        </motion.g>
      </g>

      {/* Desk (top at y=274, x=254..422, legs down to y=346) */}
      <g>
        <rect x="266" y="284" width="8" height="62" rx="3" fill="#1E293B" />
        <rect x="402" y="284" width="8" height="62" rx="3" fill="#1E293B" />
        <rect x="274" y="288" width="128" height="16" rx="2" fill="#0F172A" opacity="0.7" />
        <rect
          x="254"
          y="274"
          width="168"
          height="12"
          rx="6"
          fill="#334155"
          stroke="rgba(148, 163, 184, 0.35)"
          strokeWidth="1.2"
        />

        {/* Warm Mug on Desk */}
        <g transform="translate(380, 254)">
          <rect x="0" y="2" width="16" height="18" rx="4" fill="#F59E0B" />
          <path
            d="M16 6 C21 6, 21 16, 16 16"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <motion.path
            d="M5 0 Q7 -5 5 -9"
            fill="none"
            stroke="rgba(255,255,255,0.5)"
            strokeWidth="1.4"
            strokeLinecap="round"
            animate={animateLoops ? { opacity: [0.2, 0.75, 0.2], y: [0, -3, 0] } : { opacity: 0.3 }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
          />
        </g>

        {/* Laptop Base (keyboard centered at x=278..312, y=270) */}
        <rect x="270" y="268" width="66" height="6" rx="3" fill="#94A3B8" />
        <rect x="276" y="266" width="38" height="2.5" rx="1" fill="#CBD5E1" />

        {/* Laptop Lid Hinge at (332, 270) */}
        <g transform="translate(332, 270)">
          <motion.g
            initial={false}
            animate={{ rotate: isLidOpen ? 0 : 82 }}
            transition={{ duration: 0.45, ease: SCENE_EASE }}
          >
            {/* Outer screen shell angled slightly toward character */}
            <g transform="skewX(-8)">
              <rect
                x="-6"
                y="-52"
                width="50"
                height="48"
                rx="5"
                fill="#1E293B"
                stroke="#60A5FA"
                strokeWidth="1.5"
              />
              <motion.rect
                x="-2"
                y="-48"
                width="42"
                height="40"
                rx="3"
                animate={{
                  fill: isError ? '#EF4444' : isSuccess ? '#10B981' : '#0F172A',
                  opacity: isLidOpen ? 1 : 0,
                }}
                transition={{ duration: 0.2 }}
              />

              {isLidOpen && !isError && (
                <g>
                  <motion.rect
                    x="-2"
                    y="-48"
                    width="42"
                    height="40"
                    rx="3"
                    fill="rgba(34, 211, 238, 0.16)"
                    animate={animateLoops ? { opacity: [0.3, 0.75, 0.3] } : { opacity: 0.4 }}
                    transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                  />

                  {isSubmitting ? (
                    <g>
                      <rect x="4" y="-30" width="30" height="5" rx="2.5" fill="rgba(255,255,255,0.2)" />
                      <motion.rect
                        x="4"
                        y="-30"
                        height="5"
                        rx="2.5"
                        fill="#22D3EE"
                        animate={{ width: [6, 30, 6] }}
                        transition={{ duration: 0.85, repeat: Infinity, ease: 'easeInOut' }}
                      />
                    </g>
                  ) : (
                    <g>
                      <g transform="translate(8, -10)">
                        <motion.rect
                          x="-3"
                          y="-16"
                          width="6"
                          height="16"
                          rx="1.5"
                          fill="#22D3EE"
                          animate={animateLoops ? { scaleY: [0.55, 1, 0.55] } : { scaleY: 0.75 }}
                          style={{ transformOrigin: '0px 0px' }}
                          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                        />
                      </g>
                      <g transform="translate(19, -10)">
                        <motion.rect
                          x="-3"
                          y="-24"
                          width="6"
                          height="24"
                          rx="1.5"
                          fill="#60A5FA"
                          animate={animateLoops ? { scaleY: [1, 0.6, 1] } : { scaleY: 0.9 }}
                          style={{ transformOrigin: '0px 0px' }}
                          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                        />
                      </g>
                      <g transform="translate(30, -10)">
                        <motion.rect
                          x="-3"
                          y="-20"
                          width="6"
                          height="20"
                          rx="1.5"
                          fill="#F59E0B"
                          animate={animateLoops ? { scaleY: [0.65, 1, 0.65] } : { scaleY: 0.8 }}
                          style={{ transformOrigin: '0px 0px' }}
                          transition={{ duration: 2.0, repeat: Infinity, ease: 'easeInOut' }}
                        />
                      </g>
                    </g>
                  )}
                </g>
              )}
            </g>
          </motion.g>
        </g>
      </g>
    </g>
  );
};
