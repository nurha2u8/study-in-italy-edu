import { useEffect, useRef, type CSSProperties } from "react";

/**
 * T18 Scholarships page visual: a small academic still life in CSS 3D (no WebGL, no images).
 *
 * A travertine slab holds a stack of three cloth-bound books, a rolled diploma tied with a ribbon and a
 * plain laurel medal on a muted Italian tricolour ribbon. It is decorative only: no words, figures, seals
 * or institutions appear on any object, so nothing can be read as an official document or an amount.
 *
 * Everything is static markup, so the server render is the finished picture and the static fallback.
 * On a mouse with motion allowed, the scene tilts a few degrees towards the pointer and settles back on
 * leave; the tilt is written straight to one element's transform (no inherited variables, no re-render).
 */

const em = (n: number) => `${n}em`;

interface BoxProps {
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
  z?: number;
  rotate?: number;
  className: string;
}

/** A rectangular solid lying on the slab: top face plus four sides, sized in em. */
function Box({ x, y, w, d, h, z = 0, rotate = 0, className }: BoxProps) {
  return (
    <div
      className={`academic-still__box ${className}`}
      style={{
        left: em(x),
        top: em(y),
        width: em(w),
        height: em(d),
        transform: `rotateZ(${rotate}deg) translateZ(${em(z)})`,
      }}
    >
      <i className="academic-still__face academic-still__face--top" style={{ transform: `translateZ(${em(h)})` }} />
      <i
        className="academic-still__face academic-still__face--front"
        style={{ top: em(d), width: em(w), height: em(h), transformOrigin: "top", transform: "rotateX(90deg)" }}
      />
      <i
        className="academic-still__face academic-still__face--back"
        style={{ top: 0, width: em(w), height: em(h), transformOrigin: "top", transform: "rotateX(90deg)" }}
      />
      <i
        className="academic-still__face academic-still__face--spine"
        style={{ left: 0, width: em(h), height: em(d), transformOrigin: "left", transform: "rotateY(-90deg)" }}
      />
      <i
        className="academic-still__face academic-still__face--right"
        style={{ left: em(w), width: em(h), height: em(d), transformOrigin: "left", transform: "rotateY(-90deg)" }}
      />
    </div>
  );
}

const FACETS = 16;
/** Light comes from above and slightly behind the scene. */
const facetLight = (i: number) => {
  const angle = (i / FACETS) * 2 * Math.PI;
  const lit = Math.max(0, Math.cos(angle - 0.55));
  return 0.62 + 0.38 * lit;
};

/** A rolled sheet lying on the slab: a faceted cylinder with spiral end caps and a ribbon band. */
function Scroll({ x, y, length, radius, rotate }: { x: number; y: number; length: number; radius: number; rotate: number }) {
  const facet = (2 * Math.PI * radius) / FACETS + 0.02;
  const ring = (cls: string, left: number, width: number, r: number) =>
    Array.from({ length: FACETS }, (_, i) => (
      <i
        key={`${cls}-${i}`}
        className={`academic-still__facet ${cls}`}
        style={
          {
            left: em(left),
            width: em(width),
            height: em(facet),
            top: em(-facet / 2),
            transform: `rotateX(${(i * 360) / FACETS}deg) translateZ(${em(r)})`,
            "--light": facetLight(i).toFixed(3),
          } as CSSProperties
        }
      />
    ));
  const band = 1.05;
  return (
    <div
      className="academic-still__scroll"
      style={{ left: em(x), top: em(y), width: em(length), transform: `rotateZ(${rotate}deg) translateZ(${em(radius)})` }}
    >
      {ring("academic-still__facet--paper", 0, length, radius)}
      {ring("academic-still__facet--ribbon", length / 2 - band / 2, band, radius + 0.05)}
      {[0, length].map((at) => (
        <i
          key={at}
          className="academic-still__scroll-cap"
          style={{ left: em(at - radius), top: em(-radius), width: em(radius * 2), height: em(radius * 2) }}
        />
      ))}
    </div>
  );
}

/** Laurel wreath for the medal face, drawn once as two mirrored branches. */
const LAUREL_LEAVES = Array.from({ length: 8 }, (_, i) => {
  const a = ((122 + i * 16) * Math.PI) / 180;
  return { cx: 50 + 31 * Math.cos(a), cy: 50 + 31 * Math.sin(a), rot: (a * 180) / Math.PI + 58 };
});

function Medal({ x, y, r }: { x: number; y: number; r: number }) {
  const layers = 6;
  return (
    <div className="academic-still__medal-wrap" style={{ left: em(x - r), top: em(y - r), width: em(r * 2), height: em(r * 2) }}>
      {/* the ribbon runs from under the medal towards the front of the slab */}
      {[-34, -6].map((angle) => (
        <i
          key={angle}
          className="academic-still__ribbon-tail"
          style={{ left: em(r - 0.8), top: em(r), height: em(r * 2.6), transform: `rotateZ(${angle}deg) translateZ(0.04em)` }}
        />
      ))}
      <i className="academic-still__shadow academic-still__shadow--medal" />
      {Array.from({ length: layers }, (_, i) => (
        <i
          key={i}
          className="academic-still__medal-edge"
          style={{ transform: `translateZ(${em(0.12 + i * 0.07)})` }}
        />
      ))}
      <div className="academic-still__medal-face" style={{ transform: `translateZ(${em(0.12 + layers * 0.07)})` }}>
        <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
          <circle cx="50" cy="50" r="41" className="academic-still__medal-ring" />
          {[1, -1].map((side) => (
            <g key={side} transform={side === -1 ? "translate(100 0) scale(-1 1)" : undefined}>
              <path d="M 44 82 Q 22 70 21 44 Q 22 30 30 22" className="academic-still__laurel-stem" />
              {LAUREL_LEAVES.map((leaf, i) => (
                <ellipse
                  key={i}
                  cx={leaf.cx.toFixed(2)}
                  cy={leaf.cy.toFixed(2)}
                  rx="6.2"
                  ry="2.5"
                  transform={`rotate(${leaf.rot.toFixed(1)} ${leaf.cx.toFixed(2)} ${leaf.cy.toFixed(2)})`}
                  className="academic-still__laurel-leaf"
                />
              ))}
            </g>
          ))}
          <circle cx="50" cy="50" r="9" className="academic-still__medal-boss" />
        </svg>
      </div>
    </div>
  );
}

const TILT_QUERY = "(pointer: fine) and (hover: hover) and (prefers-reduced-motion: no-preference)";

export function AcademicStill3D({ className = "" }: { className?: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const tilt = tiltRef.current;
    if (!root || !tilt || typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia(TILT_QUERY);
    let frame = 0;

    const onMove = (event: PointerEvent) => {
      if (!mq.matches || event.pointerType !== "mouse") return;
      const box = root.getBoundingClientRect();
      const px = (event.clientX - box.left) / box.width - 0.5;
      const py = (event.clientY - box.top) / box.height - 0.5;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        tilt.style.transform = `rotateX(${(-py * 6).toFixed(2)}deg) rotateY(${(px * 7).toFixed(2)}deg)`;
      });
    };
    const onLeave = () => {
      cancelAnimationFrame(frame);
      tilt.style.transform = "";
    };

    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div ref={rootRef} className={`academic-still ${className}`} aria-hidden="true">
      <div ref={tiltRef} className="academic-still__tilt">
        <div className="academic-still__scene">
          <i className="academic-still__shadow academic-still__shadow--slab" />
          <Box x={0} y={0} w={30} d={17} h={1.1} className="academic-still__slab" />
          <div className="academic-still__surface">
            <i className="academic-still__shadow academic-still__shadow--books" />
            <Box x={2.2} y={2.4} w={11.5} d={8.2} h={1.55} rotate={-4} className="academic-still__book academic-still__book--1" />
            <Box x={2.8} y={2.6} w={10.4} d={7.4} h={1.25} z={1.55} rotate={-11} className="academic-still__book academic-still__book--2" />
            <Box x={3.4} y={3} w={9.2} d={6.6} h={1.05} z={2.8} rotate={-1} className="academic-still__book academic-still__book--3" />
            <i className="academic-still__shadow academic-still__shadow--scroll" />
            <Scroll x={10.4} y={12.7} length={12.5} radius={1.1} rotate={-7} />
            <Medal x={23.4} y={4.6} r={2.6} />
          </div>
        </div>
      </div>
    </div>
  );
}
