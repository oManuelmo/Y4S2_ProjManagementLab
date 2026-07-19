import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './LocationMap.css';
import { type Coordinates, getPortugalCenter } from '../utils/mapUtils';

interface LocationMapProps {
  petCoordinates?: Coordinates;
  locality?: string;
  petName: string;
  breederName?: string;
  approximateArea?: boolean;
}

interface LeafletIconDefaultPrototype {
  _getIconUrl?: () => string;
}

delete (L.Icon.Default.prototype as LeafletIconDefaultPrototype)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const createIcon = (iconUrl: string) =>
  new L.Icon({
    iconUrl,
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
  });

const petIcon = createIcon(
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png'
);

const ZOOM_VALUE = 11;
const APPROXIMATE_AREA_RADIUS_METERS = 5000;

const LocationMap: React.FC<LocationMapProps> = ({ petCoordinates, locality, petName, breederName, approximateArea = false, }) => {
  const mapRef = useRef<L.Map | null>(null);
  const [localityCoords, setLocalityCoords] = useState<Coordinates | null>(null);
  const [isResolvingLocation, setIsResolvingLocation] = useState(false);
  const [tileError, setTileError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const coords = petCoordinates ?? localityCoords;

  // If we don't have precise coords but have a locality, fetch centroid once
  useEffect(() => {
    let cancelled = false;
    const fetchLocality = async () => {
      if (petCoordinates) {
        setLocalityCoords(null);
        setIsResolvingLocation(false);
        setError(null);
        setTileError(null);
        return;
      }

      const normalizedLocality = locality?.trim() ?? '';
      if (!normalizedLocality) {
        setLocalityCoords(null);
        setError(null);
        setTileError(null);
        setIsResolvingLocation(false);
        return;
      }

      setLocalityCoords(null);
      setIsResolvingLocation(true);
      setError(null);
      setTileError(null);

      try {
        const res = await fetch('/api/geocoding/locality', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ locality: normalizedLocality }),
        });

        if (!res.ok) {
          if (!cancelled) {
            setIsResolvingLocation(false);
            setError('Falha ao obter localização');
          }
          return;
        }
        const data = await res.json();

        if (cancelled) {
          return;
        }

        if (data?.coordinates) {
          setLocalityCoords({ lat: data.coordinates.lat, lng: data.coordinates.lng });
          setIsResolvingLocation(false);
        } else {
          console.warn('[LocationMap] locality lookup returned no coordinates', data);
          setIsResolvingLocation(false);
          setError(data?.error ?? 'Localidade não encontrada');
        }
      } catch {
        console.error('[LocationMap] locality lookup failed');
        if (!cancelled) {
          setIsResolvingLocation(false);
          setError('Erro ao aceder ao serviço de geocodificação');
        }
      }
    };

    fetchLocality();
    return () => { cancelled = true; };
  }, [locality, petCoordinates]);

  const center: [number, number] = coords ? [coords.lat, coords.lng] : [getPortugalCenter().lat, getPortugalCenter().lng];
  const zoomLevel = approximateArea ? 10 : ZOOM_VALUE;

  useEffect(() => {
    if (!mapRef.current || !coords) return;
    mapRef.current.setView([coords.lat, coords.lng], zoomLevel);
  }, [coords, zoomLevel]);

  const locationLabel = locality ?? 'Localização indisponível';

  if (isResolvingLocation && !coords) {
    return (
      <div className="location-map-wrapper">
        <div className="location-map-fallback" aria-live="polite">
          <div className="location-map-skeleton" />
          <p className="location-map-status">A localizar o pet...</p>
          <p className="location-map-copy">Estamos a obter a localização em {locationLabel}.</p>
        </div>
      </div>
    );
  }

  if (error && !coords) {
    return (
      <div className="location-map-wrapper">
        <div className="location-map-fallback" aria-live="polite">
          <p className="location-map-status">📍 {locationLabel}</p>
          <p className="location-map-copy">Localização indisponível.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="location-map-wrapper">
      <div className="location-map-shell">
        <MapContainer
          center={center}
          zoom={zoomLevel}
          scrollWheelZoom
          className="location-map"
          key={coords ? `${coords.lat}-${coords.lng}` : 'loading'}
          ref={mapRef}
        >
          <TileLayer
            attribution='&copy; OpenStreetMap contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            eventHandlers={{
              tileerror: () => {
                setTileError('Não foi possível carregar o mapa.');
              },
            }}
          />

          {/* Pet / locality marker */}
          {coords && !approximateArea && (
            <Marker position={[coords.lat, coords.lng]} icon={petIcon}>
              <Popup>
                <strong>{petName}</strong>
                {breederName && <p>{breederName}</p>}
              </Popup>
            </Marker>
          )}

          {coords && approximateArea && (
            <Circle
              center={[coords.lat, coords.lng]}
              radius={APPROXIMATE_AREA_RADIUS_METERS}
              pathOptions={{
                color: '#0a5f58',
                fillColor: '#0a5f58',
                fillOpacity: 0.18,
                weight: 2,
              }}
            />
          )}
        </MapContainer>

        {(tileError || error) && (
          <div className="location-map-overlay" aria-live="polite">
            <p className="location-map-status">{tileError ?? error}</p>
            <p className="location-map-copy">{locationLabel}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default LocationMap;
