import { memo, type Ref } from "react";
import { ITALY_PATH, ITALY_VIEWBOX, projectLonLat } from "@/data/geo/italy-outline";
import { PLATE_LIFT } from "@/lib/map3d/view";

/**
 * T24: the dimensional Italy plate for /map.
 *
 * One outline (Natural Earth 1:10m, src/data/geo/italy-outline.ts: mainland, Sicily, Sardinia, Elba),
 * drawn once in <defs> and reused: a soft shadow, a stack of edge layers for the extrusion and a lit top
 * surface with a latitude/longitude graticule. No terrain, relief or regional borders are drawn, because
 * the project has no verified geometry for them. Static markup: it never re-renders while the map moves.
 */

const { width: W, height: H } = ITALY_VIEWBOX;
const EDGE_LAYERS = 6;

function graticule(): string {
  const parts: string[] = [];
  for (let lat = 36; lat <= 47; lat += 1) {
    const a = projectLonLat(6, lat);
    const b = projectLonLat(19, lat);
    parts.push(`M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`);
  }
  for (let lng = 6; lng <= 19; lng += 1) {
    const a = projectLonLat(lng, 35.5);
    const b = projectLonLat(lng, 47.5);
    parts.push(`M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`);
  }
  return parts.join("");
}
const GRATICULE = graticule();

function Layer({ className, z, children }: { className: string; z: number; children: React.ReactNode }) {
  return (
    <svg className={`map3d-plate__layer ${className}`} viewBox={`0 0 ${W} ${H}`} style={{ "--lz": z } as React.CSSProperties} aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

export const ItalyPlate = memo(function ItalyPlate({
  plateRef,
  layout,
}: {
  plateRef: Ref<HTMLDivElement>;
  layout: { left: number; top: number; width: number; height: number };
}) {
  const box = { left: layout.left, top: layout.top, width: layout.width, height: layout.height };
  return (
    <div ref={plateRef} className="map3d-plate">
      <svg className="map3d-plate__defs" width="0" height="0" aria-hidden="true" focusable="false">
        <defs>
          <path id="map3d-italy" d={ITALY_PATH} />
          <clipPath id="map3d-italy-clip">
            <use href="#map3d-italy" />
          </clipPath>
          <linearGradient id="map3d-top" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fbf7ef" />
            <stop offset="0.55" stopColor="#f3eadb" />
            <stop offset="1" stopColor="#e8dbc4" />
          </linearGradient>
        </defs>
      </svg>
      <div className="map3d-plate__box" style={box}>
        <Layer className="map3d-plate__shadow" z={-2}>
          <use href="#map3d-italy" />
        </Layer>
        {Array.from({ length: EDGE_LAYERS }, (_, i) => (
          <Layer key={i} className="map3d-plate__edge" z={(i * PLATE_LIFT) / EDGE_LAYERS}>
            <use href="#map3d-italy" style={{ "--edge-shade": i / (EDGE_LAYERS - 1) } as React.CSSProperties} />
          </Layer>
        ))}
        <Layer className="map3d-plate__top" z={PLATE_LIFT}>
          <use href="#map3d-italy" fill="url(#map3d-top)" />
          <path d={GRATICULE} clipPath="url(#map3d-italy-clip)" className="map3d-plate__grid" />
          <use href="#map3d-italy" className="map3d-plate__coast" />
        </Layer>
      </div>
    </div>
  );
});
