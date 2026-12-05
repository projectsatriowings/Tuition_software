import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, TrendingUp, BookOpen } from 'lucide-react';
import { SCENE_SPRING } from './types';

interface FloatingStatCardsProps {
  visible: boolean;
  animateLoops: boolean;
  reducedMotion: boolean;
}

export const FloatingStatCards: React.FC<FloatingStatCardsProps> = ({
  visible,
  animateLoops,
  reducedMotion,
}) => {
  const [attendanceVal, setAttendanceVal] = useState(reducedMotion ? 96.4 : 0);
  const [feeVal, setFeeVal] = useState(reducedMotion ? 2.4 : 0);
  const [batchesVal, setBatchesVal] = useState(reducedMotion ? 18 : 0);

  useEffect(() => {
    if (!visible) return;
    if (reducedMotion) {
      setAttendanceVal(96.4);
      setFeeVal(2.4);
      setBatchesVal(18);
      return;
    }

    const duration = 1200;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setAttendanceVal(Number((96.4 * eased).toFixed(1)));
      setFeeVal(Number((2.4 * eased).toFixed(1)));
      setBatchesVal(Math.round(18 * eased));
      if (t < 1) rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [visible, reducedMotion]);

  return (
    <>
      {/* Card 1: Attendance — safe upper-left corner above doorway, >=16px clear of character & subtitle */}
      <motion.div
        data-stat-card="attendance"
        initial={reducedMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0 }}
        animate={
          visible
            ? { opacity: 1, scale: 1, y: animateLoops ? [0, -6, 0] : 0 }
            : { opacity: 0, scale: 0 }
        }
        transition={{
          opacity: { duration: 0.25 },
          scale: SCENE_SPRING,
          y: animateLoops
            ? { duration: 5.2, repeat: Infinity, ease: 'easeInOut', delay: 0.2 }
            : { duration: 0 },
        }}
        className="absolute top-3 left-3 bg-white/95 backdrop-blur-md text-slate-900 rounded-2xl px-3 py-2 shadow-xl border border-white/60 flex items-center gap-2 z-10 pointer-events-none"
      >
        <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-4 h-4" />
        </div>
        <div className="text-left leading-tight">
          <div className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Attendance</div>
          <div className="text-xs font-black text-slate-900">{attendanceVal.toFixed(1)}% Today</div>
        </div>
      </motion.div>

      {/* Card 2: Fee Collection — safe upper-right corner */}
      <motion.div
        data-stat-card="fees"
        initial={reducedMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0 }}
        animate={
          visible
            ? { opacity: 1, scale: 1, y: animateLoops ? [0, -6, 0] : 0 }
            : { opacity: 0, scale: 0 }
        }
        transition={{
          opacity: { duration: 0.25, delay: reducedMotion ? 0 : 0.15 },
          scale: { ...SCENE_SPRING, delay: reducedMotion ? 0 : 0.15 },
          y: animateLoops
            ? { duration: 6.1, repeat: Infinity, ease: 'easeInOut', delay: 0.9 }
            : { duration: 0 },
        }}
        className="absolute top-3 right-3 bg-white/95 backdrop-blur-md text-slate-900 rounded-2xl px-3 py-2 shadow-xl border border-white/60 flex items-center gap-2 z-10 pointer-events-none"
      >
        <div className="w-7 h-7 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
          <TrendingUp className="w-4 h-4" />
        </div>
        <div className="text-left leading-tight">
          <div className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Fee Collection</div>
          <div className="text-xs font-black text-slate-900">₹{feeVal.toFixed(1)}L / mo</div>
        </div>
      </motion.div>

      {/* Card 3: Active Batches — safe bottom-right corner, clear of desk */}
      <motion.div
        data-stat-card="batches"
        initial={reducedMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0 }}
        animate={
          visible
            ? { opacity: 1, scale: 1, y: animateLoops ? [0, -6, 0] : 0 }
            : { opacity: 0, scale: 0 }
        }
        transition={{
          opacity: { duration: 0.25, delay: reducedMotion ? 0 : 0.3 },
          scale: { ...SCENE_SPRING, delay: reducedMotion ? 0 : 0.3 },
          y: animateLoops
            ? { duration: 6.8, repeat: Infinity, ease: 'easeInOut', delay: 1.5 }
            : { duration: 0 },
        }}
        className="absolute bottom-3 right-3 bg-white/95 backdrop-blur-md text-slate-900 rounded-2xl px-3 py-2 shadow-xl border border-white/60 flex items-center gap-2 z-10 pointer-events-none"
      >
        <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
          <BookOpen className="w-4 h-4" />
        </div>
        <div className="text-left leading-tight">
          <div className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Active Batches</div>
          <div className="text-xs font-black text-slate-900">{batchesVal} Live</div>
        </div>
      </motion.div>
    </>
  );
};
