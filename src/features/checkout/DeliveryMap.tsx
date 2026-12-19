import { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { escapeHtml } from '@/lib/formatters';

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

  const [locationLabel, setLocationLabel] = useState('Cargando mapa...');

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
        const readable =
          parts.length > 0 ? parts.join(', ') : data.display_name || 'Punto marcado en el mapa';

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

  // Sincronizar cuando cambia el departamento seleccionado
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

  return (
    <div className="delivery-map-card">
      <div className="mb-2">
        <div className="fw-bold small">
          <i className="bi bi-pin-map-fill text-terracotta me-1" />
          Marca tu punto exacto en el mapa (toca o arrastra el pin)
        </div>
        <div className="small text-cocoa">
          Ubicación marcada: <strong>{locationLabel}</strong>
        </div>
      </div>
      <div ref={containerRef} className="delivery-map-canvas" />
    </div>
  );
}
