"use client";

import { motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import type { ReactNode } from "react";
import type { EditorialImageAsset } from "@/data/editorial-assets";

export function ScrollProgress({ className = "" }: { className?: string }) {
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 28, restDelta: 0.001 });

  if (reduced) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: "0% 50%" }}
      className={`pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 bg-[#D96B27] ${className}`}
    />
  );
}

export function PageTransition({ children, className = "" }: { children: ReactNode; className?: string }) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;

  return (
    <motion.div
      initial={{ opacity: 0.96, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function ImageReveal({
  asset,
  className = "",
  imgClassName = "",
  sizes = "(max-width: 768px) 100vw, 50vw",
  priority = false,
}: {
  asset: EditorialImageAsset;
  className?: string;
  imgClassName?: string;
  sizes?: string;
  priority?: boolean;
}) {
  const reduced = useReducedMotion();
  const imageEl = (
    <img
      src={asset.src}
      srcSet={asset.srcSet}
      sizes={sizes}
      width={asset.width}
      height={asset.height}
      alt={asset.alt}
      loading={priority ? "eager" : "lazy"}
      decoding={priority ? "sync" : "async"}
      className={`h-full w-full object-cover object-center ${imgClassName}`}
    />
  );

  if (reduced) {
    return (
      <div className={`relative overflow-hidden rounded-2xl bg-[#F3F0EA] aspect-video ${className}`}>
        {imageEl}
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0.94, scale: 1.02 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={`relative overflow-hidden rounded-2xl bg-[#F3F0EA] aspect-video ${className}`}
    >
      {imageEl}
    </motion.div>
  );
}

export function TextReveal({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;

  return (
    <motion.div
      initial={{ opacity: 0.94, y: 6 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.3, delay: Math.min(delay, 0.15), ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function HoverMotion({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`transition-[transform,box-shadow] duration-200 motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:motion-safe:hover:-translate-y-0.5 ${className}`}
    >
      {children}
    </div>
  );
}

export function SectionDivider({ label, className = "" }: { label?: string; className?: string }) {
  return (
    <div className={`mx-auto max-w-6xl px-4 ${className}`} aria-hidden={!label}>
      <div className="flex items-center gap-4 border-t border-[#111827]/10 pt-3">
        {label && (
          <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#4B5563]">
            {label}
          </span>
        )}
      </div>
    </div>
  );
}
