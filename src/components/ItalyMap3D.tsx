import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { universities } from "@/data/universities";
import { ITALY_PATH, ITALY_VIEWBOX, projectLonLat } from "@/data/geo/italy-outline";

/**
 * Homepage signature visual (T17): a floating, layered map of Italy with the cities of the
 * public universities in our directory.
 *
 * Built with CSS 3D transforms over one shared SVG symbol: stacked copies of the outline form the
 * relief edge, a blurred copy is the cast shadow, and the top plate carries a faint graticule.
 * No 3D library, no canvas, no network requests. The shape is Natural Earth 1:10m (public domain);
 * every marker comes from the coordinates already in universities.json, one per city.
 *
 * Motion: a slow float and staggered marker reveal, plus a small pointer tilt on fine pointers.
 * All of it is switched off under prefers-reduced-motion, leaving the same static composition.
 */

const { width: W, height: H } = ITALY_VIEWBOX;
const EDGE_LAYERS = 7;
const SYMBOL_ID = "italy-map-shape";

interface CityMarker {
  city: string;
  count: number;
  x: number; // percent of the plate width
  y: number; // percent of the plate height
}

function buildMarkers(): CityMarker[] {
  const byCity = new Map<string, { lat: number; lng: number; count: number }>();
  for (const u of universities) {
    if (!Number.isFinite(u.lat) || !Number.isFinite(u.lng)) continue;
    const key = u.city.trim().toLowerCase();
    const hit = byCity.get(key);
    if (hit) hit.count += 1;
    else byCity.set(key, { lat: u.lat, lng: u.lng, count: 1 });
  }
  return [...byCity.entries()]
    .map(([key, v]) => {
      const p = projectLonLat(v.lng, v.lat);
      return { city: key, count: v.count, x: (p.x / W) * 100, y: (p.y / H) * 100 };
    })
    .sort((a, b) => a.y - b.y); // north to south, so the reveal sweeps down the peninsula
}

/** Faint latitude/longitude lines every 2 degrees, clipped to the land. */
function graticulePath(): string {
  const parts: string[] = [];
  for (let lat = 36; lat <= 47; lat += 2) {
    const a = projectLonLat(6, lat);
    const b = projectLonLat(19, lat);
    parts.push(`M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`);
  }
  for (let lon = 6; lon <= 19; lon += 2) {
    const a = projectLonLat(lon, 35);
    const b = projectLonLat(lon, 48);
    parts.push(`M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`);
  }
  return parts.join("");
}

function useFinePointerMotion(): boolean {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(pointer: fine) and (hover: hover) and (prefers-reduced-motion: no-preference)");
    setEnabled(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setEnabled(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return enabled;
}

export function ItalyMap3D({ className = "" }: { className?: string }) {
  const markers = useMemo(buildMarkers, []);
  const grid = useMemo(graticulePath, []);
  const universityCount = universities.length;
  const tiltEnabled = useFinePointerMotion();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const frame = useRef<number | null>(null);

  const setTilt = useCallback((x: number, y: number) => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      stageRef.current?.style.setProperty("--map-tilt-x", `${(-y * 5).toFixed(2)}deg`);
      stageRef.current?.style.setProperty("--map-tilt-y", `${(x * 6).toFixed(2)}deg`);
    });
  }, []);

  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
  }, []);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!tiltEnabled || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    setTilt((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
  };

  return (
    <div
      className={`italy-map ${className}`}
      role="img"
      aria-label={`Map of Italy marking the ${markers.length} cities of the ${universityCount} public universities in our directory`}
      onPointerMove={onMove}
      onPointerLeave={() => setTilt(0, 0)}
    >
      {/* One shared outline; every layer below references it. */}
      <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
        <defs>
          <path id={SYMBOL_ID} d={ITALY_PATH} />
          <clipPath id="italy-map-clip">
            <use href={`#${SYMBOL_ID}`} />
          </clipPath>
          <linearGradient id="italy-map-top" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFBF3" />
            <stop offset="55%" stopColor="#F7EEDD" />
            <stop offset="100%" stopColor="#ECDDC2" />
          </linearGradient>
        </defs>
      </svg>

      <div className="italy-map__float" aria-hidden="true">
        <div ref={stageRef} className="italy-map__stage" style={{ aspectRatio: `${W} / ${H}` }}>
          {/* Cast shadow on the "ground" below the floating relief. */}
          <svg className="italy-map__layer italy-map__shadow" viewBox={`0 0 ${W} ${H}`} focusable="false">
            <use href={`#${SYMBOL_ID}`} />
          </svg>

          {/* Relief edge: stacked copies from the base up, darker at the bottom. */}
          {Array.from({ length: EDGE_LAYERS }, (_, i) => (
            <svg
              key={i}
              className="italy-map__layer italy-map__edge"
              viewBox={`0 0 ${W} ${H}`}
              focusable="false"
              style={{ ["--z" as string]: `${i * 2.5}px`, ["--edge-shade" as string]: String(i / (EDGE_LAYERS - 1)) }}
            >
              <use href={`#${SYMBOL_ID}`} />
            </svg>
          ))}

          {/* Top plate with the graticule and coastline. */}
          <svg className="italy-map__layer italy-map__top" viewBox={`0 0 ${W} ${H}`} focusable="false">
            <use href={`#${SYMBOL_ID}`} fill="url(#italy-map-top)" />
            <path d={grid} clipPath="url(#italy-map-clip)" className="italy-map__grid" />
            <use href={`#${SYMBOL_ID}`} className="italy-map__coast" />
          </svg>

          {/* University cities, standing up from the plate. */}
          <div className="italy-map__markers">
            {markers.map((m, i) => (
              <span
                key={m.city}
                className="italy-map__marker"
                data-size={m.count > 2 ? "lg" : m.count > 1 ? "md" : "sm"}
                style={{ left: `${m.x}%`, top: `${m.y}%`, ["--i" as string]: String(i) }}
              >
                <span className="italy-map__pin" />
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
