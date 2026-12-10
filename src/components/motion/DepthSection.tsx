"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode, HTMLAttributes } from "react";

export interface DepthSectionProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  className?: string;
  delayMs?: number;
  depth?: "subtle" | "elevated";
  "data-testid"?: string;
}

export function DepthSection({
  children,
  className = "",
  delayMs = 0,
  depth = "subtle",
  "data-testid": testId,
  ...rest
}: DepthSectionProps) {
  const reduced = useReducedMotion();
  const initialY = depth === "elevated" ? 12 : 8;

  if (reduced) {
    return (
      <div data-testid={testId} className={className} {...rest}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      data-testid={testId}
      initial={{ opacity: 0.94, y: initialY }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{
        duration: 0.32,
        delay: Math.min(delayMs / 1000, 0.15),
        ease: [0.22, 1, 0.36, 1],
      }}
      className={className}
      {...(rest as Record<string, unknown>)}
    >
      {children}
    </motion.div>
  );
}
