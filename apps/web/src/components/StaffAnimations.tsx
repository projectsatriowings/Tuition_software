import React from 'react';
import { motion } from 'framer-motion';

interface AnimProps {
  className?: string;
}

/**
 * Animated teacher explaining on a classroom chalkboard with pointer stick.
 * Watermark-free SVG + Framer Motion for Staff Portal & Classroom headers.
 */
export const TeacherBoardAnimation: React.FC<AnimProps> = ({ className = 'w-20 h-20' }) => {
  return (
    <motion.svg
      viewBox="0 0 130 120"
      fill="none"
      className={className}
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.45 }}
      aria-hidden="true"
    >
      {/* Chalkboard frame */}
      <rect x="34" y="18" width="84" height="58" rx="6" fill="#0F4C3A" stroke="#D97706" strokeWidth="3.5" />
      <rect x="34" y="72" width="84" height="5" rx="2" fill="#B45309" />

      {/* Chalk writing on board */}
      <motion.path
        d="M46 34 H78"
        stroke="#A7F3D0"
        strokeWidth="2.4"
        strokeLinecap="round"
        animate={{ pathLength: [0.3, 1, 0.3] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.path
        d="M46 44 H68"
        stroke="#FDE68A"
        strokeWidth="2.2"
        strokeLinecap="round"
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
      />
      <text x="46" y="61" fill="#FFFFFF" fontSize="11" fontWeight="bold" fontFamily="monospace">
        a²+b²=c²
      </text>
      {/* Small triangle diagram */}
      <path d="M88 58 L106 58 L106 38 Z" stroke="#6EE7B7" strokeWidth="2" fill="#10B981" fillOpacity="0.2" />

      {/* Teacher */}
      <motion.g
        animate={{ y: [0, -1.8, 0] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
      >
        {/* Blazer / Shirt */}
        <path
          d="M12 104 C12 82, 22 72, 34 72 C46 72, 54 82, 54 104 Z"
          fill="#0D9488"
          stroke="#0F172A"
          strokeWidth="2.2"
        />
        {/* Tie */}
        <path d="M33 74 L30 88 L33 93 L36 88 Z" fill="#F59E0B" />
        {/* Head */}
        <circle cx="33" cy="54" r="12" fill="#FDE68A" stroke="#0F172A" strokeWidth="2.2" />
        {/* Hair */}
        <path
          d="M21 52 C21 40, 39 38, 45 49 C40 46, 29 46, 21 52 Z"
          fill="#1E293B"
          stroke="#0F172A"
          strokeWidth="1.6"
        />
        {/* Glasses */}
        <circle cx="29" cy="54" r="3" stroke="#0F172A" strokeWidth="1.5" fill="#FFFFFF" fillOpacity="0.4" />
        <circle cx="37" cy="54" r="3" stroke="#0F172A" strokeWidth="1.5" fill="#FFFFFF" fillOpacity="0.4" />
        <path d="M32 54 H34" stroke="#0F172A" strokeWidth="1.4" />
        {/* Smile */}
        <path d="M30 60 Q33 62.5 36 60" stroke="#0F172A" strokeWidth="1.6" strokeLinecap="round" fill="none" />

        {/* Pointer Stick */}
        <motion.path
          d="M46 82 L72 52"
          stroke="#FDE047"
          strokeWidth="2.6"
          strokeLinecap="round"
          animate={{ rotate: [-5, 5, -5] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          style={{ originX: '46px', originY: '82px' }}
        />
      </motion.g>
    </motion.svg>
  );
};

/**
 * Animated open textbook & floating study pages with glowing bookmark.
 * Watermark-free SVG + Framer Motion for Learning Materials & Lesson Plans.
 */
export const TeacherBooksStackAnimation: React.FC<AnimProps> = ({ className = 'w-20 h-20' }) => {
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
      <circle cx="60" cy="62" r="46" fill="#CCFBF1" fillOpacity="0.65" />

      {/* Stacked closed books at bottom */}
      <rect x="26" y="82" width="68" height="12" rx="3" fill="#0F766E" stroke="#0F172A" strokeWidth="2" />
      <rect x="30" y="85" width="52" height="6" rx="1.5" fill="#FFFFFF" />

      {/* Open book on top */}
      <motion.g
        animate={{ y: [0, -3, 0] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
      >
        {/* Left page */}
        <path
          d="M60 44 C48 39, 34 40, 24 46 V76 C34 70, 48 70, 60 75 Z"
          fill="#FFFFFF"
          stroke="#0F172A"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Right page */}
        <path
          d="M60 44 C72 39, 86 40, 96 46 V76 C86 70, 72 70, 60 75 Z"
          fill="#F8FAFC"
          stroke="#0F172A"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Lines on pages */}
        <path d="M32 52 H52 M32 59 H50 M32 66 H46" stroke="#14B8A6" strokeWidth="2" strokeLinecap="round" />
        <path d="M68 52 H88 M68 59 H86 M68 66 H82" stroke="#64748B" strokeWidth="2" strokeLinecap="round" />

        {/* Animated flipping page */}
        <motion.path
          d="M60 44 C68 35, 78 34, 84 40 V70 C76 66, 68 67, 60 75 Z"
          fill="#ECFEFF"
          stroke="#0D9488"
          strokeWidth="1.8"
          animate={{ scaleX: [1, 0.2, 1], opacity: [0.9, 0.4, 0.9] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          style={{ originX: '60px' }}
        />

        {/* Bookmark ribbon */}
        <path d="M68 73 V88 L72 84 L76 88 V72" fill="#F43F5E" stroke="#0F172A" strokeWidth="1.6" />
      </motion.g>

      {/* Floating sparkle */}
      <motion.circle
        cx="94"
        cy="30"
        r="3.5"
        fill="#14B8A6"
        animate={{ y: [0, -5, 0], opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
      />
    </motion.svg>
  );
};
