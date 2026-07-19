/**
 * Geocoding utilities for converting addresses to coordinates
 * through the backend API.
 */

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface GeocodingResult {
  coordinates: Coordinates | null;
  error?: string;
}

/**
 * Geocode an address using the backend API
 * @param street Street address
 * @param city City name
 * @param postalCode Postal code
 * @param district District
 * @returns Coordinates or error
 */
export async function geocodeAddress(
  street: string,
  city: string,
  postalCode: string,
  district: string
): Promise<GeocodingResult> {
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
      return {
        coordinates: null,
        error: `Geocoding service error: ${response.statusText}`,
      };
    }

    const data = await response.json();

    if (data.error) {
      return {
        coordinates: null,
        error: data.error,
      };
    }

    if (!data.coordinates) {
      return {
        coordinates: null,
        error: 'Address not found',
      };
    }

    return {
      coordinates: {
        lat: data.coordinates.lat,
        lng: data.coordinates.lng,
      },
    };
  } catch (error) {
    return {
      coordinates: null,
      error: `Geocoding failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

/**
 * Haversine formula to calculate distance between two coordinates
 * Returns distance in kilometers
 * @param coord1 First coordinates
 * @param coord2 Second coordinates
 * @returns Distance in kilometers
 */
export function calculateDistance(coord1: Coordinates, coord2: Coordinates): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = ((coord2.lat - coord1.lat) * Math.PI) / 180;
  const dLng = ((coord2.lng - coord1.lng) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((coord1.lat * Math.PI) / 180) *
      Math.cos((coord2.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Portugal bounding box
 */
export const PORTUGAL_BOUNDS = {
  north: 42.1543,
  south: 36.9617,
  east: -6.1891,
  west: -9.5224,
};

/**
 * Get center point of Portugal for default map view
 * @returns Center coordinates of Portugal
 */
export function getPortugalCenter(): Coordinates {
  return {
    lat: (PORTUGAL_BOUNDS.north + PORTUGAL_BOUNDS.south) / 2,
    lng: (PORTUGAL_BOUNDS.east + PORTUGAL_BOUNDS.west) / 2,
  };
}
