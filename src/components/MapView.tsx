import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { Activity } from '../types/trip';

interface MapViewProps {
  centerCoordinates: [number, number];
  activities: Activity[];
  selectedActivityId?: string | null;
  onSelectActivity?: (activityId: string) => void;
  height?: string;
  zoomLevel?: number;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// CARTO serves its API key warning as a successful PNG. Match the grey
// lettering along its diagonal and the plain background, not empty ocean tiles.
function isCartoWarning(tile: HTMLImageElement, context: CanvasRenderingContext2D): boolean {
  context.drawImage(tile, 0, 0, 256, 256);
  const pixels = context.getImageData(0, 0, 256, 256).data;
  const matches = (x: number, y: number, rgb: number[]) =>
    rgb.every((value, channel) => Math.abs(pixels[(y * 256 + x) * 4 + channel] - value) < 12);

  return matches(0, 0, [250, 250, 248]) && matches(255, 255, [250, 250, 248]) &&
    [[168, 64], [152, 88], [128, 104], [112, 120], [88, 144], [72, 160]]
      .every(([x, y]) => matches(x, y, [114, 122, 128]));
}

function addBasemap(map: L.Map) {
  const fallback = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  });

  const key = import.meta.env.VITE_CARTO_API_KEY;
  if (!key) {
    fallback.addTo(map);
    return;
  }

  const carto = L.tileLayer(
    `https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=${encodeURIComponent(key)}`,
    {
      crossOrigin: 'anonymous',
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, &copy; <a href="https://carto.com/attributions">CARTO</a>'
    }
  );
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const useFallback = () => {
    if (!map.hasLayer(carto)) return;
    carto.remove();
    fallback.addTo(map);
  };

  carto.on('tileerror', useFallback);
  carto.on('tileload', (event: L.TileEvent) => {
    if (context && isCartoWarning(event.tile as HTMLImageElement, context)) {
      useFallback();
    }
  });
  carto.addTo(map);
}

export const MapView: React.FC<MapViewProps> = ({
  centerCoordinates,
  activities,
  selectedActivityId,
  onSelectActivity,
  height = '100%',
  zoomLevel = 13
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersGroupRef = useRef<L.LayerGroup | null>(null);
  const polylineRef = useRef<L.Polyline | null>(null);

  // Initialize Map on mount
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    // Create Leaflet map
    const map = L.map(mapContainerRef.current, {
      center: centerCoordinates,
      zoom: zoomLevel,
      zoomControl: false
    });

    addBasemap(map);

    // Zoom control at bottom right
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    markersGroupRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    // Auto invalidate size on resize
    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    if (mapContainerRef.current) {
      resizeObserver.observe(mapContainerRef.current);
    }

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update Markers and Polyline when activities or center change
  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersGroup = markersGroupRef.current;
    if (!map || !markersGroup) return;

    markersGroup.clearLayers();
    if (polylineRef.current) {
      polylineRef.current.remove();
      polylineRef.current = null;
    }

    if (activities.length === 0) {
      map.setView(centerCoordinates, zoomLevel, { animate: true });
      return;
    }

    const latLngs: L.LatLngExpression[] = [];

    activities.forEach((act, index) => {
      const isSelected = act.id === selectedActivityId;
      const orderNum = index + 1;

      // Custom HTML Marker Pin
      const customIcon = L.divIcon({
        className: 'custom-map-marker',
        html: `
          <div style="
            background: ${isSelected ? '#e11d48' : '#ff6b4a'};
            color: #ffffff;
            width: 32px;
            height: 32px;
            border-radius: 50% 50% 50% 0;
            transform: rotate(-45deg);
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 800;
            font-size: 13px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.4);
            border: 2px solid #ffffff;
            cursor: pointer;
            transition: transform 0.2s ease;
          ">
            <span style="transform: rotate(45deg);">${orderNum}</span>
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 32],
        popupAnchor: [0, -32]
      });

      const marker = L.marker(act.coordinates, { icon: customIcon });

      const safePhotoUrl = act.photoUrl && /^(https?:|data:image\/)/i.test(act.photoUrl)
        ? escapeHtml(act.photoUrl)
        : '';
      const popupContent = `
        <div style="font-family: 'Plus Jakarta Sans', sans-serif; min-width: 180px; padding: 4px;">
          ${safePhotoUrl ? `<img src="${safePhotoUrl}" style="width:100%; height:80px; object-fit:cover; border-radius:6px; margin-bottom:6px;" />` : ''}
          <div style="font-weight:700; font-size:13px; color:#0f172a; margin-bottom:2px;">#${orderNum} ${escapeHtml(act.name || '')}</div>
          <div style="font-size:11px; color:#64748b; margin-bottom:4px;">${escapeHtml(act.locationName || '')}</div>
          <div style="display:flex; justify-content:space-between; font-size:11px; font-weight:600; color:#ff6b4a;">
            <span>⏱️ ${Number(act.durationMinutes) || 0} mins</span>
            <span style="text-transform:capitalize;">${escapeHtml(act.timeOfDay || '')}</span>
          </div>
        </div>
      `;

      marker.bindPopup(popupContent);
      marker.on('click', () => {
        if (onSelectActivity) onSelectActivity(act.id);
      });

      markersGroup.addLayer(marker);
      latLngs.push(act.coordinates);
    });

    // Draw route polyline connecting the day's stops
    if (latLngs.length > 1) {
      const polyline = L.polyline(latLngs, {
        color: '#ff6b4a',
        weight: 4,
        opacity: 0.85,
        dashArray: '8, 8',
        lineCap: 'round'
      }).addTo(map);
      polylineRef.current = polyline;
    }

    // Auto-fit bounds
    try {
      if (latLngs.length === 1) {
        map.setView(activities[0].coordinates, 14, { animate: true });
      } else if (latLngs.length > 1) {
        const bounds = L.latLngBounds(latLngs);
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15, animate: true });
      }
    } catch (e) {
      // safe fallback
    }
  }, [activities, selectedActivityId, centerCoordinates]);

  return (
    <div style={{ width: '100%', height, position: 'relative' }}>
      <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />
    </div>
  );
};
