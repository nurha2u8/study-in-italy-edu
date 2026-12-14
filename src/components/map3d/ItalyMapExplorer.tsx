import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Compass, Minus, Plus, RotateCcw, RotateCw, Rotate3d, Maximize2 } from "lucide-react";
import type { University } from "@/data/universities";
import { plateLayout, type Stage } from "@/lib/map3d/view";
import { groupLabel, type MarkerGroup, type MarkerLayout } from "@/lib/map3d/clusters";
import { ItalyPlate } from "./ItalyPlate";
import { GroupPanel, UniversityPanel } from "./PlacePanel";
import { useMapCamera } from "./useMapCamera";

/**
 * T24 /map: the interactive 3D map of Italy's public universities.
 *
 * Drag to pan, wheel or pinch to zoom, right-drag (or Shift-drag, or two fingers) to rotate and tilt, and
 * the buttons do all of it too. Every university is a real button placed on its own coordinates; cities
 * with several universities show as one numbered marker until you zoom in far enough to tell them apart,
 * or choose from the city's list. The list beside the map stays the accessible way through everything.
 */

export interface ItalyMapExplorerProps {
  /** Universities to show (already filtered, all with a verified location). */
  items: University[];
  selectedSlug: string | null;
  onSelect: (slug: string | null) => void;
  height: number;
  /** Changes whenever the filters change, so the map can fit the new set. */
  fitKey: string;
}

export function ItalyMapExplorer({ items, selectedSlug, onSelect, height, fitKey }: ItalyMapExplorerProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<HTMLDivElement>(null);
  const plateRef = useRef<HTMLDivElement>(null);
  const compassRef = useRef<HTMLSpanElement>(null);
  const [layout, setLayout] = useState<MarkerLayout<University>[]>([]);
  const [openCity, setOpenCity] = useState<MarkerGroup<University> | null>(null);
  const [stage, setStage] = useState<Stage>({ width: 0, height: 0 });
  const [announcement, setAnnouncement] = useState("");
  const helpId = useId();

  const selected = useMemo(() => items.find((u) => u.slug === selectedSlug) ?? null, [items, selectedSlug]);

  const { registerMarker, controls } = useMapCamera<University>({
    stageRef,
    cameraRef,
    plateRef,
    compassRef,
    places: items,
    onLayout: setLayout,
    onBackgroundTap: () => {
      setOpenCity(null);
      onSelect(null);
    },
  });

  // keep a copy of the stage size for the plate's static layout
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const sync = () => setStage((s) => (s.width === el.clientWidth && s.height === el.clientHeight ? s : { width: el.clientWidth, height: el.clientHeight }));
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const plateBox = useMemo(() => plateLayout(stage), [stage]);

  // a new filter set: fit it (or show the whole country)
  const firstFit = useRef(true);
  useEffect(() => {
    if (firstFit.current) {
      firstFit.current = false;
      return;
    }
    setOpenCity(null);
    controls.fitPlaces(items.map((u) => u.slug));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey]);

  // a selection from anywhere (marker, list, search): bring it into view and say so
  useEffect(() => {
    if (!selected) return;
    setOpenCity(null);
    controls.focusPlace(selected.slug);
    setAnnouncement(`${selected.name}, ${selected.city}, ${selected.region}, selected.`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.slug]);

  const chooseCity = useCallback(
    (group: MarkerGroup<University>) => {
      onSelect(null);
      setOpenCity(group);
      controls.openGroup(group);
      setAnnouncement(`${groupLabel(group)}: ${group.members.length} universities. Choose one from the list.`);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [onSelect],
  );

  const closePanel = useCallback(() => {
    setOpenCity(null);
    onSelect(null);
    stageRef.current?.focus();
  }, [onSelect]);

  // Escape closes the panel wherever focus is (a focused marker can disappear when a group splits)
  useEffect(() => {
    if (!selected && !openCity) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closePanel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, openCity, closePanel]);

  // keyboard users get focus moved into a panel they opened; pointer users keep theirs
  const keyboardMode = useRef(false);
  useEffect(() => {
    const onKey = () => (keyboardMode.current = true);
    const onPointer = () => (keyboardMode.current = false);
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", onPointer, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onPointer, true);
    };
  }, []);

  return (
    <div className="map3d" style={{ height }}>
      <div
        ref={stageRef}
        className="map3d-stage"
        tabIndex={0}
        role="group"
        aria-roledescription="interactive map"
        aria-label={`Map of Italy with ${items.length} ${items.length === 1 ? "university" : "universities"}`}
        aria-describedby={helpId}
      >
        <div ref={cameraRef} className="map3d-camera">
          <ItalyPlate plateRef={plateRef} layout={plateBox} />
        </div>

        <div className="map3d-markers">
          {layout.map((m) => {
            if (m.kind === "group") {
              const open = openCity?.key === m.group.key;
              const label = groupLabel(m.group);
              return (
                <button
                  key={m.key}
                  ref={(el) => registerMarker(m.key, el)}
                  type="button"
                  data-map-interactive
                  className="map3d-marker map3d-marker--group"
                  data-selected={open || m.group.members.some((u) => u.slug === selectedSlug) ? "true" : undefined}
                  aria-expanded={open}
                  aria-label={`${label}: ${m.group.members.length} universities`}
                  onClick={() => chooseCity(m.group)}
                >
                  <span className="map3d-marker__count" aria-hidden="true">
                    {m.group.members.length}
                  </span>
                  <span className="map3d-marker__label" aria-hidden="true">
                    {label} · {m.group.members.length}
                  </span>
                </button>
              );
            }
            const on = m.place.slug === selectedSlug;
            return (
              <button
                key={m.key}
                ref={(el) => registerMarker(m.key, el)}
                type="button"
                data-map-interactive
                className="map3d-marker map3d-marker--uni"
                data-selected={on ? "true" : undefined}
                aria-pressed={on}
                aria-label={`${m.place.name}, ${m.place.city}`}
                onClick={() => onSelect(on ? null : m.place.slug)}
              >
                <span className="map3d-marker__pin" aria-hidden="true" />
                <span className="map3d-marker__label" aria-hidden="true">
                  {m.place.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="map3d-controls" data-map-interactive role="toolbar" aria-label="Map controls" aria-orientation="vertical">
        <button type="button" className="map3d-iconbtn" onClick={controls.zoomIn} aria-label="Zoom in" title="Zoom in">
          <Plus aria-hidden="true" className="h-4 w-4" />
        </button>
        <button type="button" className="map3d-iconbtn" onClick={controls.zoomOut} aria-label="Zoom out" title="Zoom out">
          <Minus aria-hidden="true" className="h-4 w-4" />
        </button>
        {/* rotation buttons: on phones two fingers rotate and Reset restores north, so these stay off small screens */}
        <span className="map3d-controls__rule map3d-controls__wide" aria-hidden="true" />
        <button type="button" className="map3d-iconbtn map3d-controls__wide" onClick={() => controls.rotate(-15)} aria-label="Rotate left" title="Rotate left">
          <RotateCcw aria-hidden="true" className="h-4 w-4" />
        </button>
        <button type="button" className="map3d-iconbtn map3d-controls__wide" onClick={() => controls.rotate(15)} aria-label="Rotate right" title="Rotate right">
          <RotateCw aria-hidden="true" className="h-4 w-4" />
        </button>
        <button type="button" className="map3d-iconbtn map3d-controls__wide" onClick={controls.northUp} aria-label="Face north" title="Face north">
          <span ref={compassRef} className="map3d-compass">
            <Compass aria-hidden="true" className="h-4 w-4" />
          </span>
        </button>
        <button type="button" className="map3d-iconbtn" onClick={controls.cyclePitch} aria-label="Change tilt" title="Change tilt">
          <Rotate3d aria-hidden="true" className="h-4 w-4" />
        </button>
        <span className="map3d-controls__rule" aria-hidden="true" />
        <button type="button" className="map3d-iconbtn" onClick={controls.reset} aria-label="Reset view to all of Italy" title="Reset view">
          <Maximize2 aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>

      {(selected || openCity) && (
        <div className="map3d-panel-slot">
          {selected ? (
            <UniversityPanel key={selected.slug} university={selected} onClose={closePanel} autoFocus={keyboardMode.current} />
          ) : openCity ? (
            <GroupPanel key={openCity.key} group={openCity} onChoose={(slug) => onSelect(slug)} onClose={closePanel} autoFocus={keyboardMode.current} />
          ) : null}
        </div>
      )}

      <p id={helpId} className="sr-only">
        Drag to move the map, use the mouse wheel or pinch to zoom, and right-drag or two fingers to rotate and tilt. With the map focused,
        arrow keys move it, plus and minus zoom, Shift with arrow keys rotates and tilts, and 0 resets the view. Each university is a button;
        the list beside the map has the same universities.
      </p>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
