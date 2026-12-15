import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { universities, type University } from "@/data/universities";
import { hasMapLocation } from "@/lib/discovery";

function escapeHtml(str: unknown): string {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function ensureLeafletCss() {
  if (typeof document === "undefined") return;
  const id = "leaflet-css-cdn";
  if (!document.getElementById(id)) {
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    document.head.appendChild(link);
  }
}

const ITALY_CENTER: [number, number] = [42.5, 12.5];
const ITALY_ZOOM = 6;

function pinHtml(selected: boolean): string {
  const size = selected ? 34 : 26;
  const fill = selected ? "#1F1A17" : "#B5532F";
  return `<span style="display:block;width:${size}px;height:${size}px;background:${fill};border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3)"><span style="display:block;width:${size / 3.5}px;height:${size / 3.5}px;margin:${size / 2 - size / 7 - 2}px auto 0;background:#fff;border-radius:50%"></span></span>`;
}

export interface ItalyMapProps {
  items: University[];
  height?: number;
  /** Slug of the university highlighted in an adjacent list. */
  selectedSlug?: string | null;
  /** Called when a pin is chosen on the map. */
  onSelect?: (slug: string) => void;
}

/**
 * Leaflet map of university locations. Only records with real coordinates (hasMapLocation) get a pin;
 * the caller is responsible for listing any others. Popups show facts from the record only.
 */
export function ItalyMap({ items, height = 620, selectedSlug = null, onSelect }: ItalyMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markerGroupRef = useRef<any>(null);
  const leafletRef = useRef<any>(null);
  const markersRef = useRef<Map<string, any>>(new Map());
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const navigate = useNavigate();
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);

  useEffect(() => {
    ensureLeafletCss();
    let unmounted = false;

    import("leaflet")
      .then((L) => {
        if (unmounted || !containerRef.current) return;
        leafletRef.current = L;
        if (mapRef.current) {
          try {
            mapRef.current.remove();
          } catch {
            // ignore
          }
          mapRef.current = null;
        }
        if ((containerRef.current as any)._leaflet_id) delete (containerRef.current as any)._leaflet_id;

        const map = L.map(containerRef.current, {
          center: ITALY_CENTER,
          zoom: ITALY_ZOOM,
          minZoom: 5,
          maxZoom: 18,
          scrollWheelZoom: true,
          touchZoom: true,
          doubleClickZoom: true,
          boxZoom: true,
          zoomControl: false,
        });
        mapRef.current = map;
        L.control.zoom({ position: "topright" }).addTo(map);
        // OpenStreetMap tiles: free, no API key.
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
          subdomains: ["a", "b", "c"],
          maxZoom: 19,
        }).addTo(map);
        markerGroupRef.current = L.featureGroup().addTo(map);
        setMapLoaded(true);
      })
      .catch((err) => {
        console.error("Failed to load Leaflet map:", err);
        setMapFailed(true);
      });

    return () => {
      unmounted = true;
      if (mapRef.current) {
        try {
          mapRef.current.remove();
        } catch {
          // ignore
        }
        mapRef.current = null;
        markerGroupRef.current = null;
      }
    };
  }, []);

  // Render markers whenever the filtered set changes.
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    const group = markerGroupRef.current;
    if (!mapLoaded || !L || !map || !group) return;

    group.clearLayers();
    markersRef.current.clear();

    for (const u of items) {
      if (!hasMapLocation(u)) continue;
      const icon = L.divIcon({ className: "leaflet-university-marker", html: pinHtml(false), iconSize: [26, 26], iconAnchor: [13, 26], popupAnchor: [0, -26] });
      const marker = L.marker([u.lat, u.lng], { icon, title: `${u.name}, ${u.city}`, alt: `${u.name}, ${u.city}`, keyboard: true, riseOnHover: true });
      const courses = (u.bachelors?.length ?? 0) + (u.masters?.length ?? 0);
      const phd = u.phd?.length ?? 0;

      const popup = document.createElement("div");
      popup.style.cssText = "font-family:'Manrope',system-ui,sans-serif;min-width:200px;max-width:240px;color:#1F1A17";
      popup.innerHTML = `
        <p style="margin:0 0 2px;font-size:12px;color:#5C524B">${escapeHtml(u.city)}, ${escapeHtml(u.region)}</p>
        <p style="margin:0 0 6px;font-size:14px;font-weight:800;line-height:1.3">${escapeHtml(u.name)}</p>
        <p style="margin:0 0 10px;font-size:12px;color:#5C524B">${courses} English-taught Bachelor's/Master's listed${phd ? ` · ${phd} PhD` : ""}</p>
        <button type="button" data-open style="display:block;width:100%;min-height:40px;border:0;border-radius:10px;background:#B5532F;color:#fff;font:700 13px/1 inherit;cursor:pointer">View university</button>`;
      popup.querySelector("[data-open]")?.addEventListener("click", () => {
        void navigate({ to: "/universities/$slug", params: { slug: u.slug } });
      });
      marker.bindPopup(popup, { maxWidth: 260 });
      marker.on("click", () => onSelectRef.current?.(u.slug));
      marker.on("keypress", (e: any) => {
        if (e.originalEvent?.key === "Enter") onSelectRef.current?.(u.slug);
      });
      group.addLayer(marker);
      markersRef.current.set(u.slug, marker);
    }

    const filtered = items.length > 0 && items.length < universities.length;
    if (filtered) {
      try {
        const bounds = group.getBounds();
        if (bounds.isValid()) map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 });
      } catch {
        // ignore
      }
    } else if (items.length === universities.length) {
      map.setView(ITALY_CENTER, ITALY_ZOOM);
    }
  }, [items, mapLoaded, navigate]);

  // Highlight the selected university and bring it into view.
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!mapLoaded || !L || !map) return;
    for (const [slug, marker] of markersRef.current) {
      const selected = slug === selectedSlug;
      marker.setIcon(
        L.divIcon({
          className: "leaflet-university-marker",
          html: pinHtml(selected),
          iconSize: selected ? [34, 34] : [26, 26],
          iconAnchor: selected ? [17, 34] : [13, 26],
          popupAnchor: [0, selected ? -34 : -26],
        }),
      );
      marker.setZIndexOffset(selected ? 1000 : 0);
      if (selected) {
        if (!marker.isPopupOpen()) marker.openPopup();
        const animate = !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        map.setView(marker.getLatLng(), Math.max(map.getZoom(), 9), { animate });
      }
    }
  }, [selectedSlug, mapLoaded, items]);

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]">
      <button
        type="button"
        onClick={() => mapRef.current?.setView(ITALY_CENTER, ITALY_ZOOM, { animate: true })}
        className="absolute left-3 top-3 z-[500] inline-flex min-h-10 items-center rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-xs font-bold text-[var(--foreground)] shadow-sm hover:bg-[var(--surface-subtle)]"
      >
        Show all of Italy
      </button>
      {mapFailed && (
        <p className="absolute inset-x-3 bottom-3 z-[500] rounded-xl bg-[var(--surface)] p-3 text-xs text-[var(--foreground)] shadow-sm">
          The map could not load. The list shows the same universities.
        </p>
      )}
      <div
        ref={containerRef}
        role="region"
        aria-label="Map of university locations"
        style={{ width: "100%", height: `${height}px`, touchAction: "pan-x pan-y" }}
        className="w-full"
      />
    </div>
  );
}
