import { useEffect, useRef } from "react";

/**
 * T21 /deadlines closing visual: a CSS 3D desk calendar and a small desk clock.
 *
 * Decorative and deliberately non-data-bearing: the calendar has a blank date grid with no numerals,
 * month, year or marked day, and the clock has tick marks only, so nothing in it can be read as a
 * deadline, a countdown or an application date. The live deadline cards on the page stay the only
 * source of dates.
 *
 * Static server-rendered markup (its own static fallback), hidden from assistive technology. On a mouse
 * with motion allowed it tilts a few degrees towards the pointer and settles back on leave, written
 * straight to one element's transform (no React re-render per move).
 */

const PAGES_BEHIND = 3;
const GRID_CELLS = 35; // 5 weeks x 7 days, all blank
const RINGS = 7;
const CLOCK_LAYERS = 5;

function CalendarPage({ depth }: { depth: number }) {
  return (
    <div
      className={`calendar-still__page ${depth === 0 ? "calendar-still__page--front" : ""}`}
      style={depth === 0 ? undefined : { transform: `translate3d(0, ${(depth * 0.14).toFixed(2)}em, ${(-depth * 0.07).toFixed(2)}em)` }}
    >
      {depth === 0 && (
        <>
          <i className="calendar-still__header" />
          <span className="calendar-still__grid">
            {Array.from({ length: GRID_CELLS }, (_, i) => (
              <b key={i} />
            ))}
          </span>
        </>
      )}
    </div>
  );
}

const TICKS = Array.from({ length: 12 }, (_, i) => i * 30);
const TILT_QUERY = "(pointer: fine) and (hover: hover) and (prefers-reduced-motion: no-preference)";

export function CalendarStill3D({ className = "" }: { className?: string }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const frame = frameRef.current;
    const tilt = tiltRef.current;
    if (!frame || !tilt || typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia(TILT_QUERY);
    let raf = 0;
    const onMove = (event: PointerEvent) => {
      if (!mq.matches || event.pointerType !== "mouse") return;
      const box = frame.getBoundingClientRect();
      const px = (event.clientX - box.left) / box.width - 0.5;
      const py = (event.clientY - box.top) / box.height - 0.5;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        tilt.style.transform = `rotateX(${(-py * 5).toFixed(2)}deg) rotateY(${(px * 6).toFixed(2)}deg)`;
      });
    };
    const onLeave = () => {
      cancelAnimationFrame(raf);
      tilt.style.transform = "";
    };
    frame.addEventListener("pointermove", onMove);
    frame.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      frame.removeEventListener("pointermove", onMove);
      frame.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div ref={frameRef} className={`calendar-still__frame ${className}`} aria-hidden="true">
      <div ref={tiltRef} className="calendar-still__tilt">
        <div className="calendar-still__scene">
          <i className="calendar-still__shadow calendar-still__shadow--calendar" />
          <i className="calendar-still__shadow calendar-still__shadow--clock" />
          <i className="calendar-still__shadow calendar-still__shadow--pencil" />

          {/* tent desk calendar: a back stand and a stack of pages hinged at the ring binding */}
          <div className="calendar-still__tent">
            <i className="calendar-still__stand" />
            <div className="calendar-still__pages">
              {Array.from({ length: PAGES_BEHIND + 1 }, (_, i) => PAGES_BEHIND - i).map((depth) => (
                <CalendarPage key={depth} depth={depth} />
              ))}
              {/* ring binding: its own plane just in front of the pages, so the page stack never paints over it */}
              <span className="calendar-still__rings">
                {Array.from({ length: RINGS }, (_, i) => (
                  <b key={i} />
                ))}
              </span>
            </div>
          </div>

          {/* small brass desk clock: tick marks only, no numerals */}
          <div className="calendar-still__clock">
            {Array.from({ length: CLOCK_LAYERS }, (_, i) => (
              <i key={i} className="calendar-still__clock-rim" style={{ transform: `translateZ(${(-i * 0.12).toFixed(2)}em)` }} />
            ))}
            <svg className="calendar-still__clock-face" viewBox="0 0 100 100" focusable="false">
              <circle cx="50" cy="50" r="44" />
              {TICKS.map((deg) => (
                <line key={deg} x1="50" y1="11" x2="50" y2={deg % 90 === 0 ? 19 : 16} transform={`rotate(${deg} 50 50)`} />
              ))}
              <line className="calendar-still__hand" x1="50" y1="50" x2="50" y2="27" transform="rotate(-50 50 50)" />
              <line className="calendar-still__hand calendar-still__hand--long" x1="50" y1="50" x2="50" y2="17" transform="rotate(64 50 50)" />
              <circle className="calendar-still__pin" cx="50" cy="50" r="3.2" />
            </svg>
          </div>

          {/* pencil lying in front */}
          <i className="calendar-still__pencil" />
        </div>
      </div>
    </div>
  );
}
