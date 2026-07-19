import { useState, useEffect } from 'react';
import { type Coordinates } from '../utils/mapUtils';

interface UseGeocodingResult {
  coordinates: Coordinates | null;
  loading: boolean;
  error: string | null;
}

/**
 * Custom hook to geocode an address using the backend API
 */
export function useGeocoding(
  street: string,
  city: string,
  postalCode: string,
  district: string,
  enabled: boolean = true
): UseGeocodingResult {
  const isGeocodingEnabled = Boolean(enabled && street && city && postalCode && district);
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isGeocodingEnabled) {
      return;
    }

    const geocode = async () => {
      setLoading(true);
      setCoordinates(null);
      setError(null);

      try {
        const response = await fetch('/api/geocoding/geocode', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            street,
            city,
            postal_code: postalCode,
            district,
          }),
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();

        if (data.error) {
          setError(data.error);
          setCoordinates(null);
        } else if (data.coordinates) {
          setCoordinates(data.coordinates);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to geocode address');
        setCoordinates(null);
      } finally {
        setLoading(false);
      }
    };

    // Add a small delay to avoid too many requests while typing
    const timer = setTimeout(geocode, 300);

    return () => clearTimeout(timer);
  }, [street, city, postalCode, district, isGeocodingEnabled]);

  if (!isGeocodingEnabled) {
    return { coordinates: null, loading: false, error: null };
  }

  return { coordinates, loading, error };
}
