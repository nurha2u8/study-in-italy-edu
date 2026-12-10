"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

export interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  once?: boolean;
}

export function ScrollReveal({ children, className, delay = 0, y = 8, once = true }: ScrollRevealProps) {
  const reduced = useReducedMotion();
  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0.94, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, amount: 0.05 }}
      transition={{ duration: 0.3, delay: Math.min(delay, 0.15), ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export interface ScrollStaggerGroupProps {
  children: ReactNode;
  className?: string;
  staggerDelay?: number;
  once?: boolean;
}

export function ScrollStaggerGroup({ children, className, staggerDelay = 0.04, once = true }: ScrollStaggerGroupProps) {
  const reduced = useReducedMotion();
  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial="visible"
      whileInView="visible"
      viewport={{ once, amount: 0.05 }}
      variants={{
        visible: {
          transition: {
            staggerChildren: Math.min(staggerDelay, 0.06),
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export interface ScrollStaggerItemProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

export function ScrollStaggerItem({ children, className, delay = 0 }: ScrollStaggerItemProps) {
  const reduced = useReducedMotion();
  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0.94, y: 8 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{ duration: 0.28, delay: Math.min(delay, 0.15), ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
