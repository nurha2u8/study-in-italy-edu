"use client";

import { motion } from "motion/react";

export interface Ambient3DBackdropProps {
  variant?: "warm" | "emerald" | "slate";
  className?: string;
}

export function Ambient3DBackdrop({
  variant = "warm",
  className = "",
}: Ambient3DBackdropProps) {
  const accentA =
    variant === "emerald"
      ? "rgba(16, 185, 129, 0.13)"
      : variant === "slate"
        ? "rgba(17, 24, 39, 0.08)"
        : "rgba(217, 107, 39, 0.14)";

  const accentB =
    variant === "emerald"
      ? "rgba(217, 107, 39, 0.09)"
      : "rgba(16, 185, 129, 0.09)";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      {/* Mobile-safe static warm ambient gradient */}
      <div
        className="absolute inset-0 lg:hidden"
        style={{
          background: `radial-gradient(ellipse 80% 50% at 85% 10%, ${accentA}, transparent 65%), radial-gradient(ellipse 70% 45% at 15% 80%, ${accentB}, transparent 65%)`,
        }}
      />

      {/* Desktop 3D architectural glass rings & soft specular mesh */}
      <div className="hidden lg:block absolute inset-0">
        <motion.div
          initial={{ opacity: 0.8, scale: 0.98 }}
          animate={{
            opacity: [0.8, 1, 0.8],
            scale: [0.98, 1.02, 0.98],
            rotateZ: [12, 16, 12],
          }}
          transition={{
            duration: 12,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute -top-28 -right-24 h-[440px] w-[440px] rounded-full border border-white/60 backdrop-blur-[2px]"
          style={{
            background: `radial-gradient(circle at 35% 35%, rgba(255,255,255,0.75), ${accentA} 45%, transparent 72%)`,
            transform: "perspective(1200px) rotateX(58deg) rotateY(-18deg)",
            boxShadow: "inset 0 1px 28px rgba(255,255,255,0.65)",
            willChange: "transform, opacity",
          }}
        />
        <motion.div
          initial={{ opacity: 0.7 }}
          animate={{
            opacity: [0.7, 0.95, 0.7],
            rotateZ: [0, -8, 0],
          }}
          transition={{
            duration: 15,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute top-1/3 -left-32 h-[380px] w-[380px] rounded-full border border-slate-200/50"
          style={{
            background: `radial-gradient(circle at 60% 40%, rgba(255,255,255,0.65), ${accentB} 48%, transparent 74%)`,
            transform: "perspective(1200px) rotateX(62deg) rotateY(22deg)",
            willChange: "transform, opacity",
          }}
        />
        <motion.div
          animate={{
            scale: [1, 1.05, 1],
          }}
          transition={{
            duration: 9,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute bottom-8 right-1/4 h-56 w-56 rounded-full border border-[#D96B27]/15"
          style={{
            background: `radial-gradient(circle, ${accentA}, transparent 70%)`,
            transform: "perspective(900px) rotateX(48deg)",
            willChange: "transform",
          }}
        />
      </div>
    </div>
  );
}
