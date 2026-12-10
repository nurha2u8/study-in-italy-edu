"use client";

export interface Ambient3DBackdropProps {
  variant?: "warm" | "emerald" | "slate";
  className?: string;
}

/**
 * Calm editorial daylight paper-wash backdrop.
 * Preserves component name/API for backwards compatibility while removing
 * decorative 3D rings and looping animations per DESIGN.md.
 */
export function Ambient3DBackdrop({
  variant = "warm",
  className = "",
}: Ambient3DBackdropProps) {
  const accentA =
    variant === "emerald"
      ? "rgba(16, 185, 129, 0.06)"
      : variant === "slate"
        ? "rgba(17, 24, 39, 0.04)"
        : "rgba(217, 107, 39, 0.06)";

  const accentB =
    variant === "emerald"
      ? "rgba(217, 107, 39, 0.04)"
      : "rgba(16, 185, 129, 0.04)";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 75% 45% at 85% 5%, ${accentA}, transparent 65%), radial-gradient(ellipse 65% 40% at 15% 85%, ${accentB}, transparent 65%)`,
        }}
      />
    </div>
  );
}
