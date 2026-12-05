import React from 'react';
import { motion } from 'framer-motion';

interface AnimProps {
  className?: string;
}

/**
 * Cute animated student holding a notebook & pencil (watermark-free SVG + Framer Motion).
 * Inspired by Student.mp4 for Student Portal Hero & Study Materials.
 */
export const StudentStudyBuddyAnimation: React.FC<AnimProps> = ({ className = 'w-20 h-20' }) => {
  return (
    <motion.svg
      viewBox="0 0 120 120"
      fill="none"
      className={className}
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.45 }}
      aria-hidden="true"
    >
      {/* Soft glowing backdrop */}
      <motion.circle
        cx="60"
        cy="62"
        r="46"
        fill="url(#studyBg)"
        animate={{ scale: [1, 1.05, 1] }}
        transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Floating sparkle */}
      <motion.path
        d="M22 30 L24 24 L26 30 L32 32 L26 34 L24 40 L22 34 L16 32 Z"
        fill="#FDE047"
        animate={{ y: [0, -5, 0], opacity: [0.6, 1, 0.6], rotate: [0, 12, 0] }}
        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Character Body */}
      <motion.g
        animate={{ y: [0, -2.5, 0] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
      >
        {/* Mint sweater */}
        <path
          d="M32 96 C32 76, 44 68, 56 68 C68 68, 78 76, 78 96 Z"
          fill="#34D399"
          stroke="#0F172A"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />

        {/* Head & Hair */}
        <circle cx="48" cy="36" r="7" fill="#2563EB" stroke="#0F172A" strokeWidth="2.2" />
        <circle cx="42" cy="43" r="6" fill="#2563EB" stroke="#0F172A" strokeWidth="2.2" />
        <circle cx="56" cy="50" r="14" fill="#FEF3C7" stroke="#0F172A" strokeWidth="2.4" />
        <path
          d="M42 48 C44 37, 58 34, 67 41 C63 45, 53 46, 46 53 Z"
          fill="#2563EB"
          stroke="#0F172A"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Eyes & Smile */}
        <circle cx="54" cy="51" r="1.6" fill="#0F172A" />
        <circle cx="63" cy="50" r="1.6" fill="#0F172A" />
        <path d="M56 56 Q59 59 62 56" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" fill="none" />

        {/* Giant Pencil */}
        <motion.g
          animate={{ rotate: [-3, 4, -3] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          style={{ originX: '76px', originY: '72px' }}
        >
          <path
            d="M58 76 L88 46 L96 54 L66 84 Z"
            fill="#FACC15"
            stroke="#0F172A"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M88 46 L99 43 L96 54 Z" fill="#FDE68A" stroke="#0F172A" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M95 44 L99 43 L98 47 Z" fill="#0F172A" />
        </motion.g>

        {/* Blue Notebook */}
        <g>
          <rect
            x="48"
            y="67"
            width="24"
            height="30"
            rx="4"
            transform="rotate(-12 60 82)"
            fill="#3B82F6"
            stroke="#0F172A"
            strokeWidth="2.4"
          />
          <rect
            x="54"
            y="74"
            width="12"
            height="8"
            rx="2"
            transform="rotate(-12 60 78)"
            fill="#FFFFFF"
          />
          <path d="M56 78 L64 76" stroke="#3B82F6" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      </motion.g>

      <defs>
        <linearGradient id="studyBg" x1="14" y1="16" x2="106" y2="108" gradientUnits="userSpaceOnUse">
          <stop stopColor="#A78BFA" stopOpacity="0.35" />
          <stop offset="1" stopColor="#38BDF8" stopOpacity="0.2" />
        </linearGradient>
      </defs>
    </motion.svg>
  );
};

/**
 * Animated student tapping on a digital study tablet (watermark-free SVG + Framer Motion).
 * Inspired by Student (1).mp4 for Homework & Learning Materials empty states.
 */
export const StudentTabletReaderAnimation: React.FC<AnimProps> = ({ className = 'w-20 h-20' }) => {
  return (
    <motion.svg
      viewBox="0 0 120 120"
      fill="none"
      className={className}
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.45 }}
      aria-hidden="true"
    >
      <circle cx="60" cy="62" r="46" fill="#EDE9FE" />

      {/* Tablet */}
      <motion.g
        animate={{ y: [0, -2, 0] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
      >
        <rect x="54" y="34" width="38" height="50" rx="6" transform="rotate(8 73 59)" fill="#FFFFFF" stroke="#4C1D95" strokeWidth="2.4" />
        <rect x="61" y="42" width="12" height="10" rx="2" transform="rotate(8 67 47)" fill="#C4B5FD" />
        <rect x="75" y="44" width="10" height="10" rx="2" transform="rotate(8 80 49)" fill="#DDD6FE" />
        <motion.path
          d="M59 60 L84 63"
          stroke="#7C3AED"
          strokeWidth="2.4"
          strokeLinecap="round"
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 1.8, repeat: Infinity }}
        />
        <path d="M58 68 L80 71" stroke="#A78BFA" strokeWidth="2.4" strokeLinecap="round" />
      </motion.g>

      {/* Student silhouette */}
      <path d="M24 98 C24 76, 36 66, 48 66 C56 66, 63 72, 65 82 L65 98 Z" fill="#6D28D9" stroke="#3B0764" strokeWidth="2.2" />
      <circle cx="44" cy="46" r="12" fill="#FDBA74" stroke="#3B0764" strokeWidth="2.2" />
      <path d="M32 45 C32 33, 52 31, 56 42 C51 39, 41 40, 36 49 Z" fill="#1E1B4B" />

      {/* Tapping hand */}
      <motion.circle
        cx="69"
        cy="61"
        r="4"
        fill="#FDBA74"
        stroke="#3B0764"
        strokeWidth="1.8"
        animate={{ scale: [1, 1.22, 1], x: [0, 2, 0] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
      />
    </motion.svg>
  );
};

/**
 * Cute puzzled student with floating E=mc² & question bubbles (watermark-free SVG + Framer Motion).
 * Inspired by "Student is totally confused in solving mathematical equations.mp4" for Edugen AI Tutor.
 */
export const StudentMathDoubtAnimation: React.FC<AnimProps> = ({ className = 'w-20 h-20' }) => {
  return (
    <motion.svg
      viewBox="0 0 120 120"
      fill="none"
      className={className}
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.45 }}
      aria-hidden="true"
    >
      <circle cx="60" cy="60" r="48" fill="#EEF2FF" />

      {/* Floating E=mc2 pill */}
      <motion.g
        animate={{ y: [0, -4, 0], rotate: [-4, 2, -4] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
      >
        <rect x="14" y="20" width="38" height="17" rx="6" fill="#FFFFFF" stroke="#6366F1" strokeWidth="1.8" />
        <text x="20" y="32" fill="#4338CA" fontSize="9" fontWeight="bold" fontFamily="monospace">
          E=mc²
        </text>
      </motion.g>

      {/* Floating A / B / C circles */}
      <motion.circle
        cx="72"
        cy="26"
        r="7"
        fill="#FEF3C7"
        stroke="#D97706"
        strokeWidth="1.6"
        animate={{ y: [0, -3, 0] }}
        transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
      />
      <text x="69" y="29" fill="#92400E" fontSize="8" fontWeight="bold">A</text>

      <motion.circle
        cx="89"
        cy="34"
        r="7"
        fill="#DCFCE7"
        stroke="#16A34A"
        strokeWidth="1.6"
        animate={{ y: [0, 3, 0] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
      />
      <text x="86" y="37" fill="#166534" fontSize="8" fontWeight="bold">B</text>

      {/* Big Coral Question Mark */}
      <motion.text
        x="73"
        y="94"
        fill="#FB7185"
        fontSize="54"
        fontWeight="900"
        animate={{ rotate: [-5, 5, -5] }}
        transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
        style={{ originX: '86px', originY: '78px' }}
      >
        ?
      </motion.text>

      {/* Cute Student */}
      <path d="M26 100 C26 80, 36 70, 48 70 C59 70, 68 80, 68 100 Z" fill="#FACC15" stroke="#0F172A" strokeWidth="2.2" />
      <circle cx="46" cy="54" r="12" fill="#FECDD3" stroke="#0F172A" strokeWidth="2.2" />
      <path d="M35 48 C34 40, 44 37, 52 41 C56 43, 58 47, 56 51 C51 47, 41 47, 35 48 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.8" />
      <circle cx="43" cy="54" r="1.4" fill="#0F172A" />
      <circle cx="51" cy="54" r="1.4" fill="#0F172A" />
      <circle cx="47" cy="59" r="1.8" fill="#0F172A" />
    </motion.svg>
  );
};

/**
 * Compact Focus Timer mascot badge that pulses gently when the Pomodoro timer is running.
 */
export const StudentFocusBadgeAnimation: React.FC<{ active: boolean; mode: 'FOCUS' | 'SPRINT' | 'BREAK' }> = ({
  active,
  mode,
}) => {
  const accent = mode === 'BREAK' ? '#34D399' : mode === 'SPRINT' ? '#F472B6' : '#A78BFA';
  return (
    <motion.div
      animate={active ? { scale: [1, 1.08, 1], rotate: [0, 3, -3, 0] } : { scale: 1 }}
      transition={{ duration: 2, repeat: active ? Infinity : 0, ease: 'easeInOut' }}
      className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0"
    >
      <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" aria-hidden="true">
        <circle cx="18" cy="18" r="14" stroke={accent} strokeWidth="2.5" strokeDasharray="4 2" />
        <circle cx="18" cy="18" r="8" fill={accent} fillOpacity="0.25" />
        <path d="M18 12 V18 L22 20" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </motion.div>
  );
};
