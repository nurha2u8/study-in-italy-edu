import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/**
 * T19 University detail visual: an editorial CSS 3D vignette of Italian academic architecture.
 *
 * One shared, abstract composition for every university: an arcaded L-shaped wing around a courtyard,
 * a bell tower and two cypresses on a travertine plinth. It is deliberately generic. It is not a model
 * of any institution, and the visible caption says so; the only per-university content is real data
 * passed in from the page (the university's name and the caption of its own verified campus photo).
 *
 * The 3D scene is static server-rendered markup (the static fallback) and hidden from assistive
 * technology; the caption is ordinary text. On a mouse with motion allowed the scene tilts a few
 * degrees towards the pointer and settles back on leave, written straight to one element's transform.
 */

const em = (n: number) => `${n}em`;

type Facade = "arcade" | "arcade-short" | "tower" | "end";

/** Elevations drawn flat in SVG and mapped onto a face. Plaster, arches and windows only: no signs, crests or text. */
function Elevation({ kind }: { kind: Facade }) {
  if (kind === "tower") {
    return (
      <svg viewBox="0 0 36 125" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <rect width="36" height="125" className="campus-vignette__plaster" />
        <rect y="0" width="36" height="3" className="campus-vignette__cornice" />
        <path d="M8 30 V14 A5 5 0 0 1 18 14 V30 Z M18 30 V14 A5 5 0 0 1 28 14 V30 Z" className="campus-vignette__opening" />
        <rect y="31" width="36" height="1.6" className="campus-vignette__cornice" />
        <rect x="16" y="52" width="4" height="12" rx="2" className="campus-vignette__window" />
        <rect x="16" y="82" width="4" height="12" rx="2" className="campus-vignette__window" />
        <rect y="112" width="36" height="13" className="campus-vignette__base" />
      </svg>
    );
  }
  if (kind === "end") {
    return (
      <svg viewBox="0 0 46 62" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <rect width="46" height="62" className="campus-vignette__plaster" />
        <rect width="46" height="2.4" className="campus-vignette__cornice" />
        <rect x="18" y="11" width="10" height="13" className="campus-vignette__window" />
        <rect y="29" width="46" height="1.6" className="campus-vignette__cornice" />
        <rect x="17" y="38" width="12" height="16" className="campus-vignette__window" />
        <rect y="56" width="46" height="6" className="campus-vignette__base" />
      </svg>
    );
  }
  const bays = kind === "arcade" ? 8 : 4;
  const width = bays * 25;
  return (
    <svg viewBox={`0 0 ${width} 62`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <rect width={width} height="62" className="campus-vignette__plaster" />
      <rect width={width} height="2.4" className="campus-vignette__cornice" />
      {Array.from({ length: bays }, (_, i) => {
        const x = i * 25;
        return (
          <g key={i}>
            <rect x={x + 9} y="10" width="7" height="12" className="campus-vignette__window" />
            <rect x={x + 8} y="8.6" width="9" height="1.2" className="campus-vignette__cornice" />
            <path d={`M${x + 4.5} 62 V41 A8 8 0 0 1 ${x + 20.5} 41 V62 Z`} className="campus-vignette__opening" />
          </g>
        );
      })}
      <rect y="28.5" width={width} height="1.8" className="campus-vignette__cornice" />
      <rect y="59.5" width={width} height="2.5" className="campus-vignette__base" />
    </svg>
  );
}

interface VolumeProps {
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
  z?: number;
  className: string;
  front?: Facade;
  right?: Facade;
  top?: ReactNode;
}

/**
 * A building volume on the plinth. The front face (y = d) and the right face (x = w) are the two the
 * camera sees; the elevation drawn on each is turned upright inside its face.
 */
function Volume({ x, y, w, d, h, z = 0, className, front, right, top }: VolumeProps) {
  return (
    <div className={`campus-vignette__volume ${className}`} style={{ left: em(x), top: em(y), width: em(w), height: em(d), transform: z ? `translateZ(${em(z)})` : undefined }}>
      <i className="campus-vignette__face campus-vignette__face--top" style={{ transform: `translateZ(${em(h)})` }}>
        {top}
      </i>
      <i
        className="campus-vignette__face campus-vignette__face--front"
        style={{ top: em(d), width: em(w), height: em(h), transformOrigin: "top", transform: "rotateX(90deg)" }}
      >
        {front && (
          <span className="campus-vignette__elevation" style={{ width: em(w), height: em(h), transform: "scaleY(-1)" }}>
            <Elevation kind={front} />
          </span>
        )}
      </i>
      <i
        className="campus-vignette__face campus-vignette__face--right"
        style={{ left: em(w), width: em(h), height: em(d), transformOrigin: "left", transform: "rotateY(-90deg)" }}
      >
        {right && (
          <span
            className="campus-vignette__elevation"
            style={{ width: em(d), height: em(h), transformOrigin: "top left", transform: `translateX(${em(h)}) rotate(90deg)` }}
          >
            <Elevation kind={right} />
          </span>
        )}
      </i>
    </div>
  );
}

function Cypress({ x, y, h }: { x: number; y: number; h: number }) {
  return (
    <>
      <i className="campus-vignette__shadow campus-vignette__shadow--cypress" style={{ left: em(x), top: em(y - 0.4), width: em(h * 0.7) }} />
      <i
        className="campus-vignette__cypress"
        style={{ left: em(x - 0.65), top: em(y - h), width: em(1.3), height: em(h) } as CSSProperties}
      />
    </>
  );
}

const TILT_QUERY = "(pointer: fine) and (hover: hover) and (prefers-reduced-motion: no-preference)";

export interface CampusVignette3DProps {
  /** The university's own name, used only in the caption. */
  universityName: string;
  /** Caption of the university's verified campus photo (src/data/university-images.ts), if it has one. */
  photoCaption?: string | undefined;
  className?: string;
}

export function CampusVignette3D({ universityName, photoCaption, className = "" }: CampusVignette3DProps) {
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
    <figure className={`campus-vignette ${className}`}>
      <div ref={frameRef} className="campus-vignette__frame" aria-hidden="true">
        <div ref={tiltRef} className="campus-vignette__tilt">
          <div className="campus-vignette__scene">
            <i className="campus-vignette__shadow campus-vignette__shadow--plinth" />
            <Volume x={0} y={0} w={32} d={20} h={0.9} className="campus-vignette__plinth" />
            <div className="campus-vignette__ground">
              <i className="campus-vignette__court" />
              <i className="campus-vignette__shadow campus-vignette__shadow--wing-a" />
              <i className="campus-vignette__shadow campus-vignette__shadow--wing-b" />
              <i className="campus-vignette__shadow campus-vignette__shadow--tower" />
              <Volume x={3} y={2.4} w={20} d={4.6} h={6.2} front="arcade" className="campus-vignette__wing" top={<b className="campus-vignette__roof" />} />
              <Volume x={3} y={7} w={4.6} d={10} h={6.2} front="end" right="arcade-short" className="campus-vignette__wing" top={<b className="campus-vignette__roof" />} />
              <Volume x={23.2} y={2} w={3.6} d={3.6} h={12.5} front="tower" right="tower" className="campus-vignette__tower" top={<b className="campus-vignette__roof" />} />
              <Volume x={22.95} y={1.75} w={4.1} d={4.1} h={0.5} z={12.5} className="campus-vignette__tower-cap" />
              <Volume x={16.2} y={11.6} w={1.4} d={1.4} h={0.8} className="campus-vignette__well" />
              <Cypress x={27.6} y={15.6} h={5.6} />
              <Cypress x={29.4} y={14.4} h={4.6} />
            </div>
          </div>
        </div>
      </div>
      <figcaption className="campus-vignette__caption">
        Illustration of Italian university architecture, not a model of the {universityName} campus.
        {photoCaption ? ` The photo at the top of this page shows ${photoCaption}.` : null}
      </figcaption>
    </figure>
  );
}
