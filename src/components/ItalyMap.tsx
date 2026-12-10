import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import type { University } from "@/data/universities";
import { getUniversityImage } from "@/data/university-images";
import { parseFee } from "@/lib/deadlines";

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

export function ItalyMap({ items, height = 620 }: { items: University[]; height?: number }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markerGroupRef = useRef<any>(null);
  const leafletRef = useRef<any>(null);
  const navigate = useNavigate();
  const [mapLoaded, setMapLoaded] = useState(false);

  // 1. Initialize Map once
  useEffect(() => {
    ensureLeafletCss();
    let unmounted = false;

    import("leaflet")
      .then((L) => {
        if (unmounted || !containerRef.current) return;
        leafletRef.current = L;

        // Clean up previous instance if any
        if (mapRef.current) {
          try {
            mapRef.current.remove();
          } catch {
            // ignore
          }
          mapRef.current = null;
        }

        if ((containerRef.current as any)._leaflet_id) {
          delete (containerRef.current as any)._leaflet_id;
        }

        const map = L.map(containerRef.current, {
          center: [42.5, 12.5],
          zoom: 6,
          minZoom: 5,
          maxZoom: 18,
          scrollWheelZoom: true, // Smooth mouse wheel zoom enabled!
          touchZoom: true,       // 2-finger pinch-to-zoom enabled!
          doubleClickZoom: true,
          boxZoom: true,
          zoomControl: false,    // Custom zoom controls below for modern styling
        });
        mapRef.current = map;

        // Add standard zoom control with custom placement
        L.control.zoom({ position: "topright" }).addTo(map);

        // Standard OpenStreetMap tiles (100% free, no API key required, zero watermarks)
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
          subdomains: ["a", "b", "c"],
          maxZoom: 19,
        }).addTo(map);

        const markerGroup = L.featureGroup().addTo(map);
        markerGroupRef.current = markerGroup;

        setMapLoaded(true);
        renderMarkers();
      })
      .catch((err) => {
        console.error("Failed to load Leaflet map:", err);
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

  // 2. Render / update markers when items change
  const renderMarkers = () => {
    const L = leafletRef.current;
    const map = mapRef.current;
    const markerGroup = markerGroupRef.current;
    if (!L || !map || !markerGroup) return;

    markerGroup.clearLayers();

    const customIcon = L.divIcon({
      className: "leaflet-university-marker",
      html: `
        <div style="
          position: relative;
          width: 28px;
          height: 28px;
          background: #b5532f;
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          border: 2px solid #ffffff;
          box-shadow: 0 3px 8px rgba(0,0,0,0.3);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        ">
          <div style="
            width: 8px;
            height: 8px;
            background: #ffffff;
            border-radius: 50%;
          "></div>
        </div>
      `,
      iconSize: [28, 28],
      iconAnchor: [14, 28],
      popupAnchor: [0, -28],
    });

    items.forEach((u) => {
      if (typeof u.lat !== "number" || typeof u.lng !== "number") return;
      const marker = L.marker([u.lat, u.lng], { icon: customIcon, title: u.name });
      const imgMeta = getUniversityImage(u.slug);
      const { isFree, label: feeLabel } = parseFee(u.fee);
      const totalProgs = (u.bachelors?.length || 0) + (u.masters?.length || 0);

      const popupDiv = document.createElement("div");
      popupDiv.style.cssText = "font-family: 'Manrope', system-ui, sans-serif; padding: 2px; min-width: 220px; max-width: 260px;";

      popupDiv.innerHTML = `
        <div style="position: relative; border-radius: 10px; overflow: hidden; margin-bottom: 8px; background: #eee; height: 90px;">
          <img src="${escapeHtml(imgMeta.campusImage)}" alt="${escapeHtml(imgMeta.alt)}" style="width: 100%; height: 100%; object-fit: cover; display: block;" onerror="this.src='https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=600&q=80'" />
          <div style="position: absolute; top: 6px; right: 6px; background: ${isFree ? "rgba(46,125,50,0.92)" : "rgba(255,255,255,0.92)"}; color: ${isFree ? "#fff" : "#1c1917"}; padding: 2px 7px; border-radius: 9999px; font-size: 10px; font-weight: 700; box-shadow: 0 1px 3px rgba(0,0,0,0.2);">
            ${escapeHtml(feeLabel)}
          </div>
        </div>
        <p style="margin: 0 0 2px 0; font-size: 10px; font-weight: 700; color: #b5532f; text-transform: uppercase; letter-spacing: 0.5px;">
          📍 ${escapeHtml(u.city)} · ${escapeHtml(u.region)} (Italy)
        </p>
        <strong style="display: block; font-size: 13px; color: #1c1917; line-height: 1.3; font-weight: 800; margin-bottom: 4px;">${escapeHtml(u.name)}</strong>
        <p style="margin: 0 0 6px 0; font-size: 11px; color: #555;">
          🎓 <strong>${totalProgs}</strong> English Programmes
        </p>
        <p style="margin: 0 0 8px 0; font-size: 10px; color: #2e7d32; font-weight: 600;">
          ✓ DSU Scholarship Eligible (€0 Tuition)
        </p>
        <button id="map-btn-${escapeHtml(u.slug)}" style="
          display: block;
          width: 100%;
          text-align: center;
          background-color: #b5532f;
          color: #ffffff;
          font-weight: 700;
          font-size: 11px;
          padding: 7px 14px;
          border-radius: 9999px;
          border: none;
          cursor: pointer;
          font-family: inherit;
          box-shadow: 0 1px 3px rgba(0,0,0,0.15);
        ">View University Guide →</button>
      `;

      popupDiv.querySelector(`#map-btn-${u.slug}`)?.addEventListener("click", () => {
        navigate({ to: "/blog/$slug", params: { slug: u.slug } });
      });

      marker.bindPopup(popupDiv, { maxWidth: 270 });
      markerGroup.addLayer(marker);
    });

    // Auto-fit bounds if we have markers
    if (items.length > 0 && items.length < 47) {
      try {
        const bounds = markerGroup.getBounds();
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 });
        }
      } catch {
        // ignore
      }
    }
  };

  useEffect(() => {
    if (mapLoaded) {
      renderMarkers();
    }
  }, [items, mapLoaded]);

  function handleResetView() {
    if (mapRef.current) {
      mapRef.current.setView([42.5, 12.5], 6, { animate: true });
    }
  }

  function handleZoomIn() {
    if (mapRef.current) mapRef.current.zoomIn();
  }

  function handleZoomOut() {
    if (mapRef.current) mapRef.current.zoomOut();
  }

  return (
    <div className="relative w-full overflow-hidden rounded-3xl border border-border/60 bg-muted/20 shadow-soft">
      {/* Floating English Interactive Controls */}
      <div className="absolute top-4 left-4 z-[500] flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleResetView}
          className="rounded-full border bg-card/95 backdrop-blur px-3.5 py-1.5 text-xs font-bold text-foreground shadow-sm hover:bg-muted transition"
        >
          📍 Reset Italy View
        </button>
        <span className="hidden sm:inline-block rounded-full bg-card/90 backdrop-blur px-3 py-1 text-[11px] font-medium text-muted-foreground shadow-sm">
          💡 Zoom with mouse wheel or pinch with 2 fingers
        </span>
      </div>

      <div
        ref={containerRef}
        style={{
          width: "100%",
          height: `${height}px`,
          touchAction: "pan-x pan-y", // Enables smooth touch gestures & 2-finger zoom without blocking page
        }}
        className="w-full"
      />
    </div>
  );
}
