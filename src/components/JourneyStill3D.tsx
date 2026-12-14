import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/**
 * T20 /checklist visual: a CSS 3D desk still life of the student journey, read left to right:
 * an application folder with divider tabs and a clipped sheet (prepare, apply), a passport-inspired
 * booklet with a boarding-pass-inspired card tucked into it (get ready) and a luggage tag (study in Italy).
 *
 * Every object is decorative and deliberately blank: no names, numbers, flight or booking details,
 * codes, stamps, emblems or seals, so nothing can be mistaken for a real travel or official document.
 * The scene is static server-rendered markup (its own static fallback) and hidden from assistive
 * technology; the short caption under it is ordinary text. On a mouse with motion allowed it tilts a
 * few degrees towards the pointer and settles back on leave, written straight to one transform.
 */

const em = (n: number) => `${n}em`;

interface SlabProps {
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
  z?: number;
  rotate?: number;
  className: string;
  children?: ReactNode;
}

/** A thin solid lying on the desk: a top face (children are drawn on it) plus the two edges the camera sees. */
function Slab({ x, y, w, d, h, z = 0, rotate = 0, className, children }: SlabProps) {
  return (
    <div
      className={`journey-still__slab ${className}`}
      style={{ left: em(x), top: em(y), width: em(w), height: em(d), transform: `rotateZ(${rotate}deg) translateZ(${em(z)})` }}
    >
      <i className="journey-still__shadow" />
      <i className="journey-still__face journey-still__face--front" style={{ top: em(d), width: em(w), height: em(h), transformOrigin: "top", transform: "rotateX(90deg)" }} />
      <i className="journey-still__face journey-still__face--right" style={{ left: em(w), width: em(h), height: em(d), transformOrigin: "left", transform: "rotateY(-90deg)" }} />
      <div className="journey-still__face journey-still__face--top" style={{ transform: `translateZ(${em(h)})` }}>
        {children}
      </div>
    </div>
  );
}

/** A flat sheet or card lying on whatever is under it (no visible thickness). `outside` is drawn unclipped by its shape. */
function Sheet({
  x,
  y,
  w,
  d,
  z = 0,
  rotate = 0,
  className,
  children,
  outside,
  style,
}: Omit<SlabProps, "h"> & { outside?: ReactNode; style?: CSSProperties }) {
  return (
    <div
      className={`journey-still__sheet ${className}`}
      style={{ left: em(x), top: em(y), width: em(w), height: em(d), transform: `rotateZ(${rotate}deg) translateZ(${em(z)})`, ...style }}
    >
      <i className="journey-still__shadow" />
      <div className="journey-still__sheet-face">{children}</div>
      {outside}
    </div>
  );
}

/** Grey bars standing in for text: never real words. */
function Lines({ rows, className = "" }: { rows: number[]; className?: string }) {
  return (
    <span className={`journey-still__lines ${className}`}>
      {rows.map((width, i) => (
        <b key={i} style={{ width: `${width}%` }} />
      ))}
    </span>
  );
}

const TILT_QUERY = "(pointer: fine) and (hover: hover) and (prefers-reduced-motion: no-preference)";

export function JourneyStill3D({ className = "" }: { className?: string }) {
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
        tilt.style.transform = `rotateX(${(-py * 5).toFixed(2)}deg) rotateY(${(px * 5).toFixed(2)}deg)`;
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
    <figure className={`journey-still ${className}`}>
      <div ref={frameRef} className="journey-still__frame" aria-hidden="true">
        <div ref={tiltRef} className="journey-still__tilt">
          <div className="journey-still__scene">
            {/* prepare + apply: folder with divider tabs, a clipped application sheet on top */}
            <Slab x={1} y={2.6} w={12.6} d={9.2} h={0.55} rotate={-5} className="journey-still__folder">
              <i className="journey-still__tab journey-still__tab--1" />
              <i className="journey-still__tab journey-still__tab--2" />
              <i className="journey-still__tab journey-still__tab--3" />
            </Slab>
            <Sheet x={2.3} y={3.2} w={10.4} d={8} z={0.58} rotate={-2} className="journey-still__paper">
              <Lines rows={[46, 0, 88, 92, 84, 0, 90, 70]} />
              <svg className="journey-still__clip" viewBox="0 0 12 34" aria-hidden="true" focusable="false">
                <path d="M3 30 V7 a3 3 0 0 1 6 0 V27 a1.6 1.6 0 0 1 -3.2 0 V10" />
              </svg>
            </Sheet>

            {/* get ready: passport-inspired booklet (blank cover) with a boarding-pass-inspired card tucked in */}
            <Slab x={15.4} y={3.4} w={6.6} d={9} h={0.5} rotate={8} className="journey-still__booklet">
              <i className="journey-still__booklet-frame" />
              <i className="journey-still__booklet-rule" />
            </Slab>
            <Sheet x={18.2} y={6.4} w={13.6} d={5} z={0.52} rotate={-9} className="journey-still__pass">
              <i className="journey-still__pass-band" />
              <svg className="journey-still__route" viewBox="0 0 100 20" aria-hidden="true" focusable="false">
                <circle cx="6" cy="10" r="3" />
                <path d="M12 10 H88" />
                <circle cx="94" cy="10" r="3" />
                <path className="journey-still__plane" d="M44 10 l6 -1.6 l-2.4 -5.4 h2.2 l5 5 h5.6 a1.8 1.8 0 0 1 0 3.6 h-5.6 l-5 5 h-2.2 l2.4 -5.4 z" />
              </svg>
              <Lines rows={[60, 40]} className="journey-still__pass-lines" />
              <i className="journey-still__perforation" />
              <Lines rows={[70, 50, 60]} className="journey-still__stub-lines" />
            </Sheet>

            {/* study in Italy: a luggage tag on a terracotta cord */}
            <Sheet
              x={33.6}
              y={2.6}
              w={4.6}
              d={8}
              z={0}
              rotate={13}
              className="journey-still__tag"
              outside={
                <svg className="journey-still__cord" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
                  <path d="M20 12 C 14 2, 2 2, 3 12 C 4 22, 16 26, 26 22 C 36 18, 38 6, 30 2" />
                </svg>
              }
            >
              <i className="journey-still__tag-hole" />
              <span className="journey-still__tag-window">
                <Lines rows={[80, 55]} />
              </span>
            </Sheet>
          </div>
        </div>
      </div>
      <figcaption className="journey-still__caption">Prepare · Apply · Get ready · Study in Italy</figcaption>
    </figure>
  );
}
