import React from 'react';
import { motion } from 'framer-motion';
import { StudentSceneState, SCENE_EASE } from './types';

interface DoorAndOrbitProps {
  state: StudentSceneState;
  animateLoops: boolean;
}

export const DoorAndOrbit: React.FC<DoorAndOrbitProps> = ({ state, animateLoops }) => {
  const doorOpen = state === 'entering' || state === 'success';
  const lightSpill = state === 'success';

  return (
    <g>
      {/* Dotted orbit ring behind the scene (60s per turn) */}
      <g transform="translate(300, 205)">
        <motion.g
          animate={animateLoops ? { rotate: 360 } : { rotate: 0 }}
          transition={
            animateLoops
              ? { duration: 60, repeat: Infinity, ease: 'linear' }
              : { duration: 0 }
          }
        >
          <circle
            cx="0"
            cy="0"
            r="148"
            fill="none"
            stroke="rgba(34, 211, 238, 0.22)"
            strokeWidth="1.5"
            strokeDasharray="5 8"
          />
          <circle cx="0" cy="-148" r="4" fill="#22D3EE" opacity="0.75" />
          <circle cx="148" cy="0" r="3" fill="#60A5FA" opacity="0.65" />
          <circle cx="-104" cy="105" r="2.5" fill="#F59E0B" opacity="0.6" />
        </motion.g>
      </g>

      {/* Floor line & ambient ground */}
      <ellipse cx="290" cy="348" rx="230" ry="12" fill="rgba(9, 17, 51, 0.55)" />
      <line
        x1="36"
        y1="346"
        x2="564"
        y2="346"
        stroke="rgba(148, 163, 184, 0.28)"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Left-edge doorway (x=36..80, y=156..346) */}
      <g>
        {/* Warm light cone spilling out on success */}
        <motion.polygon
          points="80,158 210,346 42,346 42,158"
          fill="url(#doorLightGradient)"
          initial={false}
          animate={{ opacity: lightSpill ? 0.9 : state === 'entering' ? 0.35 : 0 }}
          transition={{ duration: 0.4, ease: SCENE_EASE }}
        />

        {/* Doorway recess */}
        <rect
          x="36"
          y="156"
          width="44"
          height="190"
          rx="4"
          fill="#070E2B"
          stroke="rgba(96, 165, 250, 0.4)"
          strokeWidth="1.5"
        />

        {/* Hinged door leaf (pivot at left jamb x=38, y=251) */}
        <g transform="translate(38, 251)">
          <motion.g
            initial={false}
            animate={{
              scaleX: doorOpen ? 0.22 : 1,
              skewY: doorOpen ? -7 : 0,
            }}
            transition={{ duration: 0.45, ease: SCENE_EASE }}
          >
            <rect
              x="0"
              y="-93"
              width="40"
              height="186"
              rx="3"
              fill="#172A6E"
              stroke="#3B82F6"
              strokeWidth="1.4"
            />
            <rect
              x="7"
              y="-78"
              width="26"
              height="62"
              rx="3"
              fill="rgba(34, 211, 238, 0.14)"
              stroke="rgba(34, 211, 238, 0.35)"
              strokeWidth="1"
            />
            <circle cx="33" cy="4" r="2.8" fill="#F59E0B" />
          </motion.g>
        </g>
      </g>
    </g>
  );
};
