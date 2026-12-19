import { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { escapeHtml } from '@/lib/formatters';
import { useToastStore } from '@/stores/useToastStore';

interface DeliveryMapProps {
  coords: { lat: number; lng: number };
  onCoordsChange: (coords: { lat: number; lng: number }) => void;
  onAddressResolved: (address: string) => void;
}

const bellaPinIcon = L.divIcon({
  className: 'bella-leaflet-pin',
  html: `<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;background:#B05739;border:3px solid #FAF4EA;box-shadow:0 4px 12px rgba(46,34,27,0.4);transform:rotate(-45deg);display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:50%;background:#E0AC40;"></div></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -28],
});

export function DeliveryMap({ coords, onCoordsChange, onAddressResolved }: DeliveryMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const showToast = useToastStore((s) => s.showToast);

  const [locationLabel, setLocationLabel] = useState('Cargando mapa...');
  const [locating, setLocating] = useState(false);

  const reverseGeocode = useCallback(
    async (lat: number, lng: number, shouldFillInput: boolean) => {
      setLocationLabel('Ubicando calle y avenida...');
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=es`
        );
        if (!res.ok) throw new Error('reverse failed');
        const data = (await res.json()) as {
          display_name?: string;
          address?: Record<string, string>;
        };
        const a = data.address ?? {};
        const cleanNum = a.house_number
          ? a.house_number.replace(/^[#\s,]+|[,.\s]+$/g, '')
          : '';
        const street = a.road ? (cleanNum ? `${a.road} #${cleanNum}` : a.road) : '';
        const zone = a.neighbourhood || a.suburb || a.quarter || '';
        const city = a.city || a.town || a.village || '';
        const parts = [street, zone, city].filter(Boolean);
        const readable = parts.length > 0 ? parts.join(', ') : data.display_name || 'Punto marcado en el mapa';

        setLocationLabel(readable);
        markerRef.current
          ?.setPopupContent(`<strong>Entrega aquí:</strong><br/>${escapeHtml(readable)}`)
          .openPopup();
        if (shouldFillInput) {
          onAddressResolved(readable);
        }
      } catch {
        setLocationLabel('Punto marcado en el mapa');
      }
    },
    [onAddressResolved]
  );

  // Inicializar mapa una sola vez
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, { zoomControl: true }).setView([coords.lat, coords.lng], 14);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);

    const marker = L.marker([coords.lat, coords.lng], {
      draggable: true,
      icon: bellaPinIcon,
    }).addTo(map);
    marker.bindPopup('Punto de entrega BellaSkin').openPopup();

    map.on('click', (e: L.LeafletMouseEvent) => {
      const next = { lat: e.latlng.lat, lng: e.latlng.lng };
      marker.setLatLng([next.lat, next.lng]);
      onCoordsChange(next);
      void reverseGeocode(next.lat, next.lng, true);
    });

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      const next = { lat: pos.lat, lng: pos.lng };
      onCoordsChange(next);
      void reverseGeocode(next.lat, next.lng, true);
    });

    mapRef.current = map;
    markerRef.current = marker;
    void reverseGeocode(coords.lat, coords.lng, false);

    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 160);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sincronizar cuando cambian las coordenadas desde el selector de departamento o GPS
  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    const current = markerRef.current.getLatLng();
    if (
      Math.abs(current.lat - coords.lat) > 0.0001 ||
      Math.abs(current.lng - coords.lng) > 0.0001
    ) {
      markerRef.current.setLatLng([coords.lat, coords.lng]);
      mapRef.current.setView([coords.lat, coords.lng], 15, { animate: true });
    }
  }, [coords]);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      showToast('Tu navegador no soporta geolocalización GPS.');
      return;
    }
    setLocating(true);
    showToast('Obteniendo tu ubicación GPS...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        onCoordsChange(next);
        void reverseGeocode(next.lat, next.lng, true);
        setLocating(false);
        showToast('Ubicación exacta marcada en el mapa.');
      },
      () => {
        setLocating(false);
        showToast('No se pudo obtener el GPS. Marca el punto manualmente en el mapa.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const mapsUrl = `https://www.google.com/maps?q=${coords.lat.toFixed(6)},${coords.lng.toFixed(6)}`;

  return (
    <div className="delivery-map-card">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
        <div>
          <div className="fw-bold small">
            <i className="bi bi-pin-map-fill text-terracotta me-1" />
            Marca tu punto exacto en el mapa
          </div>
          <div className="small text-cocoa">
            Ubicación marcada: <strong>{locationLabel}</strong>
          </div>
        </div>
        <div className="d-flex gap-2 delivery-map-actions">
          <button
            type="button"
            disabled={locating}
            onClick={handleUseGps}
            className="btn btn-sm btn-outline-terracotta"
          >
            <i className="bi bi-crosshair me-1" />
            {locating ? 'Ubicando...' : 'Usar mi ubicación GPS'}
          </button>
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-sm btn-outline-secondary rounded-pill"
          >
            <i className="bi bi-box-arrow-up-right me-1" />
            Google Maps
          </a>
        </div>
      </div>
      <div ref={containerRef} className="delivery-map-canvas" />
    </div>
  );
}
