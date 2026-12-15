import { useEffect, type RefObject } from "react";

/**
 * T23 pointer depth for the dimensional deadline cards on /deadlines.
 *
 * One delegated listener pair on the results container serves every card (no per-card effects, no
 * React state): on pointer move it writes a transform straight to the hovered card and its sheen, and
 * clears them on leave so the CSS transition settles the card back. Mouse only, and only when the
 * device has a fine pointer that hovers and the user has not asked for reduced motion; touch and
 * reduced motion keep the static dimensional look from CSS.
 */
const CARD = ".deadline-card--3d";
const QUERY = "(pointer: fine) and (hover: hover) and (prefers-reduced-motion: no-preference)";
const MAX_TILT_X = 1.6; // degrees, vertical pointer travel
const MAX_TILT_Y = 2.2; // degrees, horizontal pointer travel
const LIFT = -2; // px, the design system's ceiling for linked cards

function reset(card: HTMLElement | null) {
  if (!card) return;
  card.style.transform = "";
  const sheen = card.querySelector<HTMLElement>(".deadline-card__glow");
  if (sheen) sheen.style.transform = "";
}

export function useDeadlineCardTilt(containerRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia(QUERY);
    let active: HTMLElement | null = null;
    let frame = 0;
    let last: PointerEvent | null = null;

    const paint = () => {
      frame = 0;
      const event = last;
      if (!event || !active) return;
      const box = active.getBoundingClientRect();
      const px = Math.min(Math.max((event.clientX - box.left) / box.width, 0), 1);
      const py = Math.min(Math.max((event.clientY - box.top) / box.height, 0), 1);
      active.style.transform = `perspective(1100px) translate3d(0, ${LIFT}px, 0) rotateX(${((0.5 - py) * 2 * MAX_TILT_X).toFixed(2)}deg) rotateY(${((px - 0.5) * 2 * MAX_TILT_Y).toFixed(2)}deg)`;
      const glow = active.querySelector<HTMLElement>(".deadline-card__glow");
      if (glow) glow.style.transform = `translate3d(${(px * box.width).toFixed(0)}px, ${(py * box.height).toFixed(0)}px, 0)`;
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !mq.matches) return;
      const card = (event.target as Element | null)?.closest<HTMLElement>(CARD) ?? null;
      if (card !== active) {
        reset(active);
        active = card;
      }
      if (!active) return;
      last = event;
      if (!frame) frame = requestAnimationFrame(paint);
    };

    const onLeave = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      reset(active);
      active = null;
    };

    const onPreferenceChange = () => {
      if (!mq.matches) onLeave();
    };

    container.addEventListener("pointermove", onMove);
    container.addEventListener("pointerleave", onLeave);
    mq.addEventListener("change", onPreferenceChange);
    return () => {
      onLeave();
      container.removeEventListener("pointermove", onMove);
      container.removeEventListener("pointerleave", onLeave);
      mq.removeEventListener("change", onPreferenceChange);
    };
  }, [containerRef]);
}
