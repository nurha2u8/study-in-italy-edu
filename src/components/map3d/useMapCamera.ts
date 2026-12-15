import { useCallback, useEffect, useRef, type RefObject } from "react";
import {
  CITY_ZOOM,
  DEFAULT_VIEW,
  LIMITS,
  cameraTransform,
  centreOn,
  clamp,
  clampPan,
  fitPoints,
  lerpView,
  makeProjector,
  normaliseView,
  plateTransform,
  toScreen,
  zoomAt,
  type MapView,
  type Point,
  type Projector,
  type Stage,
} from "@/lib/map3d/view";
import { cityGroups, layoutMarkers, layoutSignature, SPLIT_DISTANCE, type CityGroup, type MapPlace, type MarkerGroup, type MarkerLayout } from "@/lib/map3d/clusters";

/**
 * T24: the interactive camera for the 3D map.
 *
 * The view lives in a ref and every frame is written straight to the DOM (one transform for the camera,
 * one for the plate, one per marker), so dragging, pinching and wheel zoom never re-render React. React
 * only hears about it when the set of markers changes (a city cluster splitting or merging), through
 * `onLayout`. Fly-to uses requestAnimationFrame and is skipped under reduced motion.
 */

interface Options<T extends MapPlace> {
  stageRef: RefObject<HTMLDivElement | null>;
  cameraRef: RefObject<HTMLDivElement | null>;
  plateRef: RefObject<HTMLDivElement | null>;
  compassRef: RefObject<HTMLSpanElement | null>;
  places: T[];
  onLayout: (layout: MarkerLayout<T>[]) => void;
  /** Called when the background is tapped or clicked without dragging. */
  onBackgroundTap: () => void;
}

const REDUCED = "(prefers-reduced-motion: reduce)";
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

export function useMapCamera<T extends MapPlace>({ stageRef, cameraRef, plateRef, compassRef, places, onLayout, onBackgroundTap }: Options<T>) {
  const view = useRef<MapView>({ ...DEFAULT_VIEW });
  const stage = useRef<Stage>({ width: 0, height: 0 });
  const projector = useRef<Projector | null>(null);
  const base = useRef(new Map<string, Point>());
  const groups = useRef<CityGroup<T>[]>([]);
  const markers = useRef(new Map<string, HTMLElement>());
  const layout = useRef<MarkerLayout<T>[]>([]);
  const signature = useRef("");
  const projectedFor = useRef("");
  const frame = useRef(0);
  const flight = useRef(0);
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resolution = useRef(1);
  const onLayoutRef = useRef(onLayout);
  onLayoutRef.current = onLayout;
  const onTapRef = useRef(onBackgroundTap);
  onTapRef.current = onBackgroundTap;
  // a finger needs more room between targets than a mouse
  const splitDistance = useRef(SPLIT_DISTANCE);
  useEffect(() => {
    splitDistance.current = window.matchMedia?.("(pointer: coarse)").matches ? 34 : 26;
  }, []);

  const reproject = useCallback(() => {
    const s = stage.current;
    if (!s.width || !s.height) return;
    const key = `${s.width}x${s.height}|${view.current.bearing.toFixed(3)}|${view.current.pitch.toFixed(3)}`;
    if (key === projectedFor.current && base.current.size === places.length) return;
    projectedFor.current = key;
    projector.current = makeProjector(s, view.current);
    base.current = new Map(places.map((p) => [p.slug, projector.current!(p.lng, p.lat)]));
  }, [places]);

  /** Write the current view to the DOM and re-decide clusters when zoom or rotation changed. */
  const paint = useCallback(() => {
    const v = view.current;
    const s = stage.current;
    if (!s.width) return;
    if (cameraRef.current) cameraRef.current.style.transform = cameraTransform(v);
    if (plateRef.current) plateRef.current.style.transform = plateTransform(v, v.zoom);
    if (compassRef.current) compassRef.current.style.transform = `rotate(${(-v.bearing).toFixed(2)}deg)`;
    reproject();
    const screenOf = (p: T) => toScreen(base.current.get(p.slug) ?? { x: -9999, y: -9999 }, v, s);
    const next = layoutMarkers(groups.current, screenOf, splitDistance.current);
    layout.current = next;
    const sig = layoutSignature(next);
    if (sig !== signature.current) {
      signature.current = sig;
      onLayoutRef.current(next);
    }
    for (const m of next) {
      const el = markers.current.get(m.key);
      if (el) el.style.transform = `translate3d(${m.at.x.toFixed(1)}px, ${m.at.y.toFixed(1)}px, 0)`;
    }
    // once the zoom stops changing, re-rasterise the plate at a resolution that suits it
    if (settle.current) clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      const box = plateRef.current?.querySelector<HTMLElement>(".map3d-plate__box");
      if (!box) return;
      const area = box.offsetWidth * box.offsetHeight;
      const cap = area > 400_000 ? 2 : 3; // keep graphics memory modest on large plates
      const res = clamp(Math.ceil(view.current.zoom - 0.15), 1, cap);
      if (res !== resolution.current) {
        resolution.current = res;
        box.style.setProperty("--res", String(res));
      }
    }, 180);
  }, [cameraRef, plateRef, compassRef, reproject]);

  const schedule = useCallback(() => {
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      paint();
    });
  }, [paint]);

  const set = useCallback(
    (next: MapView) => {
      view.current = clampPan(normaliseView(next), stage.current);
      schedule();
    },
    [schedule],
  );

  const animateTo = useCallback(
    (target: MapView) => {
      cancelAnimationFrame(flight.current);
      const to = clampPan(normaliseView(target), stage.current);
      if (typeof window !== "undefined" && window.matchMedia?.(REDUCED).matches) {
        set(to);
        return;
      }
      const from = { ...view.current };
      const start = performance.now();
      const duration = 420;
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        view.current = lerpView(from, to, easeOut(t));
        paint();
        if (t < 1) flight.current = requestAnimationFrame(step);
      };
      flight.current = requestAnimationFrame(step);
    },
    [paint, set],
  );

  // places and their city groups
  useEffect(() => {
    groups.current = cityGroups(places);
    projectedFor.current = "";
    signature.current = "";
    schedule();
  }, [places, schedule]);

  // stage size
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      stage.current = { width: el.clientWidth, height: el.clientHeight };
      projectedFor.current = "";
      paint();
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [stageRef, paint]);

  // gestures: drag to pan, right/shift/ctrl-drag to rotate and tilt, pinch and twist, wheel zoom, keys
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const pointers = new Map<number, Point>();
    let mode: "pan" | "rotate" | "pinch" | null = null;
    let moved = 0;
    let last: { a: Point; b?: Point } | null = null;
    const local = (e: { clientX: number; clientY: number }): Point => {
      const r = el.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onDown = (e: PointerEvent) => {
      if ((e.target as Element).closest("[data-map-interactive]")) return; // markers, controls, panel
      cancelAnimationFrame(flight.current);
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // capture is a nicety (drags that leave the map keep working); never let it stop the gesture
      }
      pointers.set(e.pointerId, local(e));
      moved = 0;
      if (pointers.size === 2) {
        mode = "pinch";
        const [a, b] = [...pointers.values()];
        last = { a: a!, b: b! };
      } else {
        mode = e.button === 2 || e.shiftKey || e.ctrlKey ? "rotate" : "pan";
        last = { a: local(e) };
      }
      el.dataset["dragging"] = "true";
    };
    const onMove = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId) || !last) return;
      pointers.set(e.pointerId, local(e));
      const v = view.current;
      if (mode === "pinch" && pointers.size >= 2) {
        const [a, b] = [...pointers.values()];
        const prevMid = { x: (last.a.x + last.b!.x) / 2, y: (last.a.y + last.b!.y) / 2 };
        const mid = { x: (a!.x + b!.x) / 2, y: (a!.y + b!.y) / 2 };
        const prevDist = Math.hypot(last.a.x - last.b!.x, last.a.y - last.b!.y) || 1;
        const dist = Math.hypot(a!.x - b!.x, a!.y - b!.y) || 1;
        const prevAngle = Math.atan2(last.b!.y - last.a.y, last.b!.x - last.a.x);
        const angle = Math.atan2(b!.y - a!.y, b!.x - a!.x);
        let next = zoomAt(v, stage.current, mid, v.zoom * (dist / prevDist));
        next = { ...next, panX: next.panX + mid.x - prevMid.x, panY: next.panY + mid.y - prevMid.y, bearing: next.bearing + ((angle - prevAngle) * 180) / Math.PI };
        moved += Math.abs(dist - prevDist) + Math.hypot(mid.x - prevMid.x, mid.y - prevMid.y);
        last = { a: a!, b: b! };
        set(next);
        return;
      }
      const p = local(e);
      const dx = p.x - last.a.x;
      const dy = p.y - last.a.y;
      moved += Math.abs(dx) + Math.abs(dy);
      last = { a: p };
      if (mode === "rotate") set({ ...v, bearing: v.bearing + dx * 0.4, pitch: clamp(v.pitch - dy * 0.25, LIMITS.minPitch, LIMITS.maxPitch) });
      else set({ ...v, panX: v.panX + dx, panY: v.panY + dy });
    };
    const onUp = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.delete(e.pointerId);
      if (pointers.size === 0) {
        delete el.dataset["dragging"];
        if (moved < 5 && e.type === "pointerup") onTapRef.current();
        mode = null;
        last = null;
      } else {
        const [a] = [...pointers.values()];
        mode = "pan";
        last = { a: a! };
      }
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      cancelAnimationFrame(flight.current);
      const v = view.current;
      set(zoomAt(v, stage.current, local(e), v.zoom * Math.exp(-e.deltaY * 0.0016)));
    };
    const onContext = (e: MouseEvent) => {
      if (!(e.target as Element).closest("[data-map-interactive]")) e.preventDefault();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.target !== el) return; // keys on markers and controls keep their own meaning
      const v = view.current;
      const c = { x: stage.current.width / 2, y: stage.current.height / 2 };
      const step = 60;
      let next: MapView | null = null;
      if (e.shiftKey && e.key === "ArrowLeft") next = { ...v, bearing: v.bearing - 10 };
      else if (e.shiftKey && e.key === "ArrowRight") next = { ...v, bearing: v.bearing + 10 };
      else if (e.shiftKey && e.key === "ArrowUp") next = { ...v, pitch: v.pitch + 6 };
      else if (e.shiftKey && e.key === "ArrowDown") next = { ...v, pitch: v.pitch - 6 };
      else if (e.key === "ArrowLeft") next = { ...v, panX: v.panX + step };
      else if (e.key === "ArrowRight") next = { ...v, panX: v.panX - step };
      else if (e.key === "ArrowUp") next = { ...v, panY: v.panY + step };
      else if (e.key === "ArrowDown") next = { ...v, panY: v.panY - step };
      else if (e.key === "+" || e.key === "=") next = zoomAt(v, stage.current, c, v.zoom * 1.4);
      else if (e.key === "-" || e.key === "_") next = zoomAt(v, stage.current, c, v.zoom / 1.4);
      else if (e.key === "0" || e.key === "Home") next = { ...DEFAULT_VIEW };
      if (next) {
        e.preventDefault();
        animateTo(next);
      }
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("contextmenu", onContext);
    el.addEventListener("keydown", onKey);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("contextmenu", onContext);
      el.removeEventListener("keydown", onKey);
    };
  }, [stageRef, set, animateTo]);

  // release frames on unmount
  useEffect(
    () => () => {
      // reset the ids too: a remount (React Strict Mode in development) must be able to schedule frames again
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      cancelAnimationFrame(flight.current);
      flight.current = 0;
      if (settle.current) clearTimeout(settle.current);
      settle.current = null;
    },
    [],
  );

  const registerMarker = useCallback((key: string, el: HTMLElement | null) => {
    if (el) {
      markers.current.set(key, el);
      const m = layout.current.find((x) => x.key === key);
      if (m) el.style.transform = `translate3d(${m.at.x.toFixed(1)}px, ${m.at.y.toFixed(1)}px, 0)`;
    } else markers.current.delete(key);
  }, []);

  /** Zoom at which the given universities show as separate markers. */
  const splitZoom = useCallback((members: T[]) => {
    const pts = members.map((p) => base.current.get(p.slug)).filter(Boolean) as Point[];
    let min = Infinity;
    for (let i = 0; i < pts.length; i += 1)
      for (let j = i + 1; j < pts.length; j += 1) min = Math.min(min, Math.hypot(pts[i]!.x - pts[j]!.x, pts[i]!.y - pts[j]!.y));
    return Number.isFinite(min) ? clamp((splitDistance.current / Math.max(min, 0.01)) * 1.25, 1, LIMITS.maxZoom) : view.current.zoom;
  }, []);

  /**
   * The part of the map the information panel leaves free: right of the card on larger screens, above the
   * bottom sheet on phones. Selections are centred there so the panel never covers the marker it describes.
   */
  const freeArea = useCallback(() => {
    const { width: w, height: h } = stage.current;
    if (w >= 640) return { left: Math.min(364, w * 0.5), top: 56, right: w - 64, bottom: h - 48 };
    return { left: 40, top: 56, right: w - 64, bottom: h * 0.36 };
  }, []);
  const centreInFree = useCallback(
    (p: Point, zoom: number) => {
      const a = freeArea();
      const v = centreOn(view.current, stage.current, p, zoom);
      const dx = (a.left + a.right) / 2 - stage.current.width / 2;
      const dy = (a.top + a.bottom) / 2 - stage.current.height / 2;
      return { ...v, panX: v.panX + dx, panY: v.panY + dy };
    },
    [freeArea],
  );

  const controls = {
    zoomIn: () => animateTo(zoomAt(view.current, stage.current, { x: stage.current.width / 2, y: stage.current.height / 2 }, view.current.zoom * 1.5)),
    zoomOut: () => animateTo(zoomAt(view.current, stage.current, { x: stage.current.width / 2, y: stage.current.height / 2 }, view.current.zoom / 1.5)),
    rotate: (deg: number) => animateTo({ ...view.current, bearing: view.current.bearing + deg }),
    northUp: () => animateTo({ ...view.current, bearing: 0 }),
    cyclePitch: () => {
      const steps = [0, 34, 52];
      const i = steps.findIndex((p) => p > view.current.pitch + 1);
      animateTo({ ...view.current, pitch: i === -1 ? steps[0]! : steps[i]! });
    },
    reset: () => animateTo({ ...DEFAULT_VIEW }),
    /** Bring a university into view, close enough to see it on its own. */
    focusPlace: (slug: string, opts: { force?: boolean } = {}) => {
      reproject();
      const p = base.current.get(slug);
      if (!p) return;
      const group = groups.current.find((g) => g.members.some((m) => m.slug === slug));
      // Universities of one city are often only 1-10 km apart: they may stay grouped, so never fly past CITY_ZOOM for them.
      const needed = group && group.members.length > 1 ? Math.min(splitZoom(group.members), CITY_ZOOM) : 1;
      const s = toScreen(p, view.current, stage.current);
      const a = freeArea();
      const visible = s.x > a.left && s.y > a.top && s.x < a.right && s.y < a.bottom;
      if (!opts.force && visible && view.current.zoom >= needed) return;
      animateTo(centreInFree(p, Math.max(view.current.zoom, needed, 2.4)));
    },
    /** Zoom into a group until its universities separate (never past CITY_ZOOM). */
    openGroup: (group: MarkerGroup<T>) => {
      reproject();
      const pts = group.members.map((m) => base.current.get(m.slug)).filter(Boolean) as Point[];
      if (!pts.length) return;
      const mid = { x: pts.reduce((s, p) => s + p.x, 0) / pts.length, y: pts.reduce((s, p) => s + p.y, 0) / pts.length };
      animateTo(centreInFree(mid, Math.max(view.current.zoom, Math.min(splitZoom(group.members), CITY_ZOOM))));
    },
    /** Fit the given universities (or reset to the whole country). */
    fitPlaces: (slugs: string[] | null) => {
      reproject();
      if (!slugs || slugs.length >= places.length) {
        animateTo({ ...DEFAULT_VIEW, bearing: view.current.bearing, pitch: view.current.pitch });
        return;
      }
      const pts = slugs.map((s) => base.current.get(s)).filter(Boolean) as Point[];
      animateTo(fitPoints(view.current, stage.current, pts, 72, 5));
    },
  };

  return { registerMarker, controls, layout };
}
