import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { DotLottieReact } from '@lottiefiles/dotlottie-react';
import { FloatingStatCards } from './FloatingStatCards';
import { StudentSceneState, SCENE_EASE } from './types';

interface LottieLoginSceneProps {
  state: StudentSceneState;
}

export const LottieLoginScene: React.FC<LottieLoginSceneProps> = ({ state }) => {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const animateLoops = !prefersReducedMotion;

  return (
    <div
      data-scene-container="true"
      className="relative w-full max-w-[540px] mx-auto select-none overflow-hidden rounded-3xl"
    >
      <div
        aria-hidden="true"
        className="relative w-full aspect-[600/420] flex items-center justify-center overflow-hidden"
      >
        {/* Ambient state glow behind Lottie */}
        <motion.div
          animate={{
            opacity: state === 'error' ? 0.45 : state === 'success' ? 0.5 : 0.22,
            backgroundColor:
              state === 'error'
                ? '#EF4444'
                : state === 'success'
                  ? '#10B981'
                  : '#22D3EE',
          }}
          transition={{ duration: 0.3, ease: SCENE_EASE }}
          className="absolute w-64 h-64 rounded-full blur-3xl pointer-events-none"
        />

        {/* Floating Stat Cards safely positioned in corners */}
        <FloatingStatCards
          visible={true}
          animateLoops={animateLoops}
          reducedMotion={prefersReducedMotion}
        />

        {/* User-provided Login.lottie animation */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: state === 'success' ? 1.04 : 1 }}
          transition={{ duration: 0.35, ease: SCENE_EASE }}
          className="relative z-20 w-[76%] h-[76%] flex items-center justify-center"
        >
          <DotLottieReact
            src="/animations/login.lottie"
            loop={!prefersReducedMotion}
            autoplay={!prefersReducedMotion}
            className="w-full h-full"
          />
        </motion.div>
      </div>
    </div>
  );
};
