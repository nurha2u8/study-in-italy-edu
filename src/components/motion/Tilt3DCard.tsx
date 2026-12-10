"use client";

import type { HTMLAttributes, ReactNode } from "react";

export interface Tilt3DCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  maxTilt?: number;
  springStiffness?: number;
  springDamping?: number;
  perspective?: number;
  glareOpacity?: number;
  elevation?: "sm" | "md" | "lg";
  interactive?: boolean;
  onHover?: (isHovering: boolean) => void;
  "data-testid"?: string;
}

export function Tilt3DCard(props: Tilt3DCardProps) {
  const {
    children,
    className = "",
    elevation = "md",
    interactive = true,
    onHover,
    onMouseEnter,
    onMouseLeave,
    ...rest
  } = props;
  const domProps = { ...rest };
  delete domProps.maxTilt;
  delete domProps.springStiffness;
  delete domProps.springDamping;
  delete domProps.perspective;
  delete domProps.glareOpacity;
  const shadow = elevation === "lg" ? "shadow-lg" : elevation === "sm" ? "shadow-sm" : "shadow-md";
  return (
    <div
      {...domProps}
      className={`relative rounded-3xl border border-slate-200/80 bg-white ${shadow} transition-[transform,box-shadow] duration-200 motion-reduce:transition-none ${interactive ? "[@media(hover:hover)_and_(pointer:fine)]:motion-safe:hover:-translate-y-0.5" : ""} ${className}`}
      onMouseEnter={(event) => {
        onMouseEnter?.(event);
        if (interactive) onHover?.(true);
      }}
      onMouseLeave={(event) => {
        onMouseLeave?.(event);
        if (interactive) onHover?.(false);
      }}
    >
      <div className="relative z-[1] h-full">{children}</div>
    </div>
  );
}
