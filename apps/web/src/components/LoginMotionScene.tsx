import React from 'react';
import { motion } from 'framer-motion';
import { UserRole } from '../types';
import {
  Sparkles,
  GraduationCap,
  CheckCircle2,
  Mic,
  TrendingUp,
  Globe,
  Award,
  BookOpen,
  ShieldCheck,
  Clock,
} from 'lucide-react';

interface LoginMotionSceneProps {
  role: UserRole;
}

export const LoginMotionScene: React.FC<LoginMotionSceneProps> = ({ role }) => {
  const floatingWidgets: Record<
    UserRole,
    {
      topLeft: { icon: React.ReactNode; label: string; value: string; color: string };
      topRight: { icon: React.ReactNode; label: string; value: string; color: string };
      bottomRight: { icon: React.ReactNode; label: string; value: string; color: string };
    }
  > = {
    ACADEMIC_ADMIN: {
      topLeft: { icon: <CheckCircle2 className="w-4 h-4 text-emerald-500" />, label: 'Attendance', value: '96.4% Today', color: 'border-emerald-300/40' },
      topRight: { icon: <TrendingUp className="w-4 h-4 text-sky-500" />, label: 'Fee Collection', value: '₹2.4L / mo', color: 'border-sky-300/40' },
      bottomRight: { icon: <BookOpen className="w-4 h-4 text-blue-500" />, label: 'Active Batches', value: '18 Live', color: 'border-blue-300/40' },
    },
    SUPER_ADMIN: {
      topLeft: { icon: <Globe className="w-4 h-4 text-indigo-400" />, label: 'Institutes', value: 'Multi-Tenant', color: 'border-indigo-300/40' },
      topRight: { icon: <ShieldCheck className="w-4 h-4 text-emerald-400" />, label: 'System Health', value: '99.9% Uptime', color: 'border-emerald-300/40' },
      bottomRight: { icon: <TrendingUp className="w-4 h-4 text-violet-400" />, label: 'Payroll & Audit', value: 'Verified', color: 'border-violet-300/40' },
    },
    STAFF: {
      topLeft: { icon: <Mic className="w-4 h-4 text-emerald-500" />, label: 'Voice Roster', value: 'Listening...', color: 'border-emerald-300/40' },
      topRight: { icon: <Award className="w-4 h-4 text-teal-500" />, label: 'Evaluate AI', value: 'Auto-Graded', color: 'border-teal-300/40' },
      bottomRight: { icon: <Sparkles className="w-4 h-4 text-amber-400" />, label: 'Q-Paper AI', value: 'Ready PDF', color: 'border-amber-300/40' },
    },
    PARENT: {
      topLeft: { icon: <Clock className="w-4 h-4 text-amber-500" />, label: 'Check-In', value: '04:30 PM', color: 'border-amber-300/40' },
      topRight: { icon: <CheckCircle2 className="w-4 h-4 text-emerald-500" />, label: 'Fee Status', value: 'Paid ✓', color: 'border-emerald-300/40' },
      bottomRight: { icon: <Award className="w-4 h-4 text-orange-500" />, label: 'Latest Score', value: '94% (A1)', color: 'border-orange-300/40' },
    },
    STUDENT: {
      topLeft: { icon: <Sparkles className="w-4 h-4 text-fuchsia-400" />, label: 'Edugen AI', value: 'Ask Anything', color: 'border-fuchsia-300/40' },
      topRight: { icon: <Award className="w-4 h-4 text-amber-400" />, label: 'Study Streak', value: '250 XP 🔥', color: 'border-amber-300/40' },
      bottomRight: { icon: <BookOpen className="w-4 h-4 text-cyan-400" />, label: 'Flashcards', value: '3D Active', color: 'border-cyan-300/40' },
    },
  };

  const w = floatingWidgets[role];

  return (
    <div className="relative w-full max-w-[430px] h-[310px] mx-auto flex items-center justify-center select-none">
      {/* Rotating Outer Orbital Ring */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
        className="absolute w-72 h-72 rounded-full border border-dashed border-white/20 pointer-events-none"
      />
      <motion.div
        animate={{ rotate: -360 }}
        transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
        className="absolute w-52 h-52 rounded-full border border-white/15 pointer-events-none"
      />

      {/* Glowing Center Backdrop */}
      <motion.div
        animate={{ scale: [1, 1.08, 1], opacity: [0.35, 0.55, 0.35] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute w-56 h-56 rounded-full bg-white/15 blur-2xl pointer-events-none"
      />

      {/* Central Animated Illustration (Interactive Classroom / Laptop SVG) */}
      <motion.div
        animate={{ y: [-6, 6, -6] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        className="relative z-10 w-64 h-48"
      >
        <svg viewBox="0 0 320 230" className="w-full h-full drop-shadow-2xl" fill="none">
          {/* Laptop Screen */}
          <rect x="44" y="24" width="232" height="146" rx="14" fill="rgba(255,255,255,0.14)" stroke="rgba(255,255,255,0.45)" strokeWidth="2.5" />
          <rect x="56" y="36" width="208" height="122" rx="8" fill="rgba(15,23,42,0.55)" />

          {/* Screen UI Header Dots */}
          <circle cx="70" cy="48" r="3" fill="#F87171" />
          <circle cx="80" cy="48" r="3" fill="#FBBF24" />
          <circle cx="90" cy="48" r="3" fill="#34D399" />

          {/* Animated Wave / Chart Bars Inside Screen */}
          <rect x="70" y="64" width="84" height="8" rx="4" fill="rgba(255,255,255,0.8)" />
          <rect x="70" y="79" width="60" height="5" rx="2.5" fill="rgba(255,255,255,0.4)" />

          <rect x="72" y="128" width="14" height="20" rx="3" fill="#38BDF8" />
          <rect x="92" y="114" width="14" height="34" rx="3" fill="#34D399" />
          <rect x="112" y="102" width="14" height="46" rx="3" fill="#A78BFA" />
          <rect x="132" y="118" width="14" height="30" rx="3" fill="#FBBF24" />

          {/* Right Side AI Play / Interactive Card on Screen */}
          <rect x="166" y="64" width="84" height="84" rx="10" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.25)" />
          <circle cx="208" cy="96" r="16" fill="rgba(255,255,255,0.9)" />
          <path d="M204 89L216 96L204 103V89Z" fill="#1E293B" />
          <rect x="180" y="122" width="56" height="6" rx="3" fill="rgba(255,255,255,0.75)" />
          <rect x="188" y="133" width="40" height="4" rx="2" fill="rgba(255,255,255,0.4)" />

          {/* Laptop Base */}
          <path d="M22 174H298L282 192C279 195 275 197 270 197H50C45 197 41 195 38 192L22 174Z" fill="rgba(255,255,255,0.85)" />
          <rect x="132" y="178" width="56" height="4" rx="2" fill="rgba(15,23,42,0.25)" />
        </svg>

        {/* Floating Graduation Cap */}
        <motion.div
          animate={{ y: [-4, 5, -4], rotate: [-6, 4, -6] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-4 left-6 w-11 h-11 rounded-2xl bg-white/95 shadow-xl flex items-center justify-center text-slate-900"
        >
          <GraduationCap className="w-6 h-6" />
        </motion.div>
      </motion.div>

      {/* Floating Glassmorphic Card 1 (Top Left) */}
      <motion.div
        key={`${role}-tl`}
        initial={{ opacity: 0, x: -20, y: 10 }}
        animate={{ opacity: 1, x: 0, y: [0, -6, 0] }}
        transition={{ y: { duration: 4.2, repeat: Infinity, ease: 'easeInOut' }, opacity: { duration: 0.3 } }}
        className={`absolute top-3 left-0 sm:left-2 z-20 px-3.5 py-2.5 rounded-2xl bg-white/95 backdrop-blur-md shadow-xl border ${w.topLeft.color} flex items-center gap-2.5`}
      >
        <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
          {w.topLeft.icon}
        </div>
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 leading-none">{w.topLeft.label}</div>
          <div className="text-xs font-extrabold text-slate-900 mt-0.5">{w.topLeft.value}</div>
        </div>
      </motion.div>

      {/* Floating Glassmorphic Card 2 (Top Right) */}
      <motion.div
        key={`${role}-tr`}
        initial={{ opacity: 0, x: 20, y: -10 }}
        animate={{ opacity: 1, x: 0, y: [0, 7, 0] }}
        transition={{ y: { duration: 4.8, repeat: Infinity, ease: 'easeInOut' }, opacity: { duration: 0.35 } }}
        className={`absolute top-6 right-0 sm:right-2 z-20 px-3.5 py-2.5 rounded-2xl bg-white/95 backdrop-blur-md shadow-xl border ${w.topRight.color} flex items-center gap-2.5`}
      >
        <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
          {w.topRight.icon}
        </div>
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 leading-none">{w.topRight.label}</div>
          <div className="text-xs font-extrabold text-slate-900 mt-0.5">{w.topRight.value}</div>
        </div>
      </motion.div>

      {/* Floating Glassmorphic Card 3 (Bottom Right) */}
      <motion.div
        key={`${role}-br`}
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: [0, -5, 0] }}
        transition={{ y: { duration: 3.9, repeat: Infinity, ease: 'easeInOut' }, opacity: { duration: 0.4 } }}
        className={`absolute bottom-3 right-3 sm:right-6 z-20 px-3.5 py-2.5 rounded-2xl bg-white/95 backdrop-blur-md shadow-xl border ${w.bottomRight.color} flex items-center gap-2.5`}
      >
        <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
          {w.bottomRight.icon}
        </div>
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 leading-none">{w.bottomRight.label}</div>
          <div className="text-xs font-extrabold text-slate-900 mt-0.5">{w.bottomRight.value}</div>
        </div>
      </motion.div>
    </div>
  );
};
