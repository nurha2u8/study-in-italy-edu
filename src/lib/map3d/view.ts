import { ITALY_VIEWBOX, projectLonLat } from "@/data/geo/italy-outline";

/**
 * T24 /map: the camera maths for the dimensional Italy map.
 *
 * The plate (Natural Earth outline from src/data/geo/italy-outline.ts) is drawn flat, then tilted and
 * rotated in CSS 3D. Universities are projected with the same projectLonLat() as the outline, then pushed
 * through the same 3D transform the plate uses, so a marker always sits on its university's real
 * latitude and longitude. Pan and zoom are a plain 2D camera on top of that.
 */

export interface MapView {
  /** Camera zoom, 1 = the whole of Italy in the frame. */
  zoom: number;
  /** Camera pan in screen pixels. */
  panX: number;
  panY: number;
  /** Rotation about the vertical axis, degrees (0 = north up). */
  bearing: number;
  /** Tilt of the plate, degrees (0 = flat, looking straight down). */
  pitch: number;
}

export interface Stage {
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

export const DEFAULT_VIEW: MapView = { zoom: 1, panX: 0, panY: 0, bearing: 0, pitch: 34 };
export const LIMITS = { minZoom: 0.85, maxZoom: 6, minPitch: 0, maxPitch: 55 } as const;
/** Closest a fly-to goes for a city or a university inside a city group: near enough to read the area, still sharp. */
export const CITY_ZOOM = 3.2;
export const PITCH_STEPS = [0, 34, 52] as const;
/** CSS perspective distance used by the plate, px. */
export const PERSPECTIVE = 1500;
/** Height of the plate's top surface above its base, px (the extrusion). */
export const PLATE_LIFT = 14;

const { width: VB_W, height: VB_H } = ITALY_VIEWBOX;

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function normaliseView(v: MapView): MapView {
  return {
    zoom: clamp(v.zoom, LIMITS.minZoom, LIMITS.maxZoom),
    panX: v.panX,
    panY: v.panY,
    bearing: ((((v.bearing + 180) % 360) + 360) % 360) - 180,
    pitch: clamp(v.pitch, LIMITS.minPitch, LIMITS.maxPitch),
  };
}

/** Where the flat outline sits inside the stage before any 3D transform. */
export function plateLayout(stage: Stage) {
  const scale = Math.min((stage.width * 0.88) / VB_W, (stage.height * 1.02) / VB_H);
  const width = VB_W * scale;
  const height = VB_H * scale;
  return { scale, width, height, left: (stage.width - width) / 2, top: (stage.height - height) / 2 };
}

/**
 * The plate's own 3D transform (origin: the stage centre). Zoom is folded in here rather than scaled on top:
 * scaling the geometry and the perspective distance by the same factor magnifies the projected picture by
 * exactly that factor, but the browser then rasterises the outline at the zoomed size, so it stays sharp.
 */
export function plateTransform(view: Pick<MapView, "bearing" | "pitch">, zoom = 1): string {
  const z = zoom.toFixed(4);
  return `perspective(${(PERSPECTIVE * zoom).toFixed(2)}px) rotateX(${view.pitch.toFixed(3)}deg) rotateZ(${view.bearing.toFixed(3)}deg) scale3d(${z}, ${z}, ${z})`;
}

/** The camera pan on top (zoom lives in plateTransform). */
export function cameraTransform(view: Pick<MapView, "panX" | "panY">): string {
  return `translate3d(${view.panX.toFixed(2)}px, ${view.panY.toFixed(2)}px, 0)`;
}

export type Projector = (lng: number, lat: number) => Point;

/**
 * Projects a longitude/latitude to stage pixels for a given tilt and bearing, at zoom 1 with no pan.
 * Uses DOMMatrix, so it only runs in a browser; `canProject3d()` says whether it can.
 */
export function makeProjector(stage: Stage, view: Pick<MapView, "bearing" | "pitch">): Projector {
  const layout = plateLayout(stage);
  const matrix = new DOMMatrix(plateTransform(view));
  const cx = stage.width / 2;
  const cy = stage.height / 2;
  return (lng, lat) => {
    const p = projectLonLat(lng, lat);
    const q = matrix.transformPoint(new DOMPoint(layout.left + p.x * layout.scale - cx, layout.top + p.y * layout.scale - cy, PLATE_LIFT, 1));
    return { x: cx + q.x / q.w, y: cy + q.y / q.w };
  };
}

export function canProject3d(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.DOMMatrix === "function" &&
    typeof window.DOMPoint === "function" &&
    typeof CSS !== "undefined" &&
    typeof CSS.supports === "function" &&
    CSS.supports("transform-style", "preserve-3d")
  );
}

/** Base (zoom 1, no pan) stage point to the point on screen under the camera. */
export function toScreen(base: Point, view: MapView, stage: Stage): Point {
  const cx = stage.width / 2;
  const cy = stage.height / 2;
  return { x: cx + view.panX + view.zoom * (base.x - cx), y: cy + view.panY + view.zoom * (base.y - cy) };
}

/** Zoom keeping the point under the screen position `s` fixed. */
export function zoomAt(view: MapView, stage: Stage, s: Point, nextZoom: number): MapView {
  const zoom = clamp(nextZoom, LIMITS.minZoom, LIMITS.maxZoom);
  const cx = stage.width / 2;
  const cy = stage.height / 2;
  const bx = cx + (s.x - cx - view.panX) / view.zoom;
  const by = cy + (s.y - cy - view.panY) / view.zoom;
  return clampPan({ ...view, zoom, panX: s.x - cx - zoom * (bx - cx), panY: s.y - cy - zoom * (by - cy) }, stage);
}

/** Keep at least part of the map in the frame. */
export function clampPan(view: MapView, stage: Stage): MapView {
  const mx = stage.width * 0.55 * view.zoom;
  const my = stage.height * 0.55 * view.zoom;
  return { ...view, panX: clamp(view.panX, -mx, mx), panY: clamp(view.panY, -my, my) };
}

/** Centre the camera on a base point at a given zoom. */
export function centreOn(view: MapView, stage: Stage, base: Point, zoom = view.zoom): MapView {
  const z = clamp(zoom, LIMITS.minZoom, LIMITS.maxZoom);
  return clampPan({ ...view, zoom: z, panX: -z * (base.x - stage.width / 2), panY: -z * (base.y - stage.height / 2) }, stage);
}

/** Fit a set of base points in the frame, with padding, never closer than `maxZoom`. */
export function fitPoints(view: MapView, stage: Stage, points: Point[], padding = 64, maxZoom = 4): MapView {
  if (!points.length) return { ...view, zoom: 1, panX: 0, panY: 0 };
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const w = Math.max(maxX - minX, 1);
  const h = Math.max(maxY - minY, 1);
  const zoom = clamp(Math.min((stage.width - padding * 2) / w, (stage.height - padding * 2) / h, maxZoom), 1, LIMITS.maxZoom);
  return centreOn(view, stage, { x: (minX + maxX) / 2, y: (minY + maxY) / 2 }, zoom);
}

/** Ease between two views for a fly-to (t in 0..1). */
export function lerpView(a: MapView, b: MapView, t: number): MapView {
  let db = b.bearing - a.bearing;
  if (db > 180) db -= 360;
  if (db < -180) db += 360;
  return {
    zoom: a.zoom * Math.pow(b.zoom / a.zoom, t),
    panX: a.panX + (b.panX - a.panX) * t,
    panY: a.panY + (b.panY - a.panY) * t,
    bearing: a.bearing + db * t,
    pitch: a.pitch + (b.pitch - a.pitch) * t,
  };
}
