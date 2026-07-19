import asyncio
import os
import time
from collections import OrderedDict
from typing import Annotated

import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, StringConstraints

router = APIRouter(prefix="/geocoding", tags=["geocoding"])

NOMINATIM_SEARCH_URL = "https://nominatim.openstreetmap.org/search"
NOMINATIM_TIMEOUT_SECONDS = 10.0
NOMINATIM_USER_AGENT = os.getenv(
    "NOMINATIM_USER_AGENT",
    "WannaPet/1.0 (+https://github.com/FEUP-LGP-2026/SC01)",
)
NOMINATIM_REFERER = os.getenv("NOMINATIM_REFERER")
MAX_CACHE_ENTRIES = 256
CACHE_TTL_SECONDS = 3600
MAX_BATCH_SIZE = 10
BATCH_REQUEST_DELAY_SECONDS = 0.2

AddressField = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)
]
PostalCodeField = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=20)
]

CacheEntry = tuple[float, float, float]
_http_client: httpx.AsyncClient | None = None
_http_client_lock = asyncio.Lock()


class AddressRequest(BaseModel):
    street: AddressField
    city: AddressField
    postal_code: PostalCodeField
    district: AddressField


class CoordinatesResponse(BaseModel):
    lat: float
    lng: float


class GeocodingResponse(BaseModel):
    coordinates: CoordinatesResponse | None = None
    error: str | None = None


# Simple in-memory cache for address lookups to avoid hitting Nominatim repeatedly
# Key: normalized query string, Value: (lat, lon, expires_at)
_address_cache: OrderedDict[str, CacheEntry] = OrderedDict()


def _build_nominatim_headers() -> dict[str, str]:
    headers = {"User-Agent": NOMINATIM_USER_AGENT}
    if NOMINATIM_REFERER:
        headers["Referer"] = NOMINATIM_REFERER
    return headers


async def _get_http_client() -> httpx.AsyncClient:
    global _http_client
    if _http_client is not None and not _http_client.is_closed:
        return _http_client

    async with _http_client_lock:
        if _http_client is None or _http_client.is_closed:
            _http_client = httpx.AsyncClient(
                headers=_build_nominatim_headers(),
                timeout=httpx.Timeout(NOMINATIM_TIMEOUT_SECONDS),
                limits=httpx.Limits(max_connections=20, max_keepalive_connections=10),
            )
    return _http_client


def _cache_get(cache: OrderedDict[str, CacheEntry], key: str) -> tuple[float, float] | None:
    entry = cache.get(key)
    if entry is None:
        return None

    lat, lon, expires_at = entry
    if expires_at <= time.monotonic():
        cache.pop(key, None)
        return None

    cache.move_to_end(key)
    return lat, lon


def _cache_set(cache: OrderedDict[str, CacheEntry], key: str, lat: float, lon: float) -> None:
    cache[key] = (lat, lon, time.monotonic() + CACHE_TTL_SECONDS)
    cache.move_to_end(key)
    while len(cache) > MAX_CACHE_ENTRIES:
        cache.popitem(last=False)


async def close_geocoding_http_client() -> None:
    global _http_client
    if _http_client is not None and not _http_client.is_closed:
        await _http_client.aclose()
    _http_client = None


@router.post("/geocode", response_model=GeocodingResponse)
async def geocode_address(address: AddressRequest) -> GeocodingResponse:
    """
    Geocode an address using Nominatim (OpenStreetMap).
    Returns latitude and longitude for the given address.
    """
    try:
        # Format address for Nominatim query
        address_query = (
            f"{address.street}, {address.postal_code} {address.city}, "
            f"{address.district}, Portugal"
        )

        key = address_query.lower()
        cached_coords = _cache_get(_address_cache, key)
        if cached_coords is not None:
            lat, lon = cached_coords
            return GeocodingResponse(coordinates=CoordinatesResponse(lat=lat, lng=lon))

        client = await _get_http_client()
        response = await client.get(
            NOMINATIM_SEARCH_URL,
            params={
                "format": "json",
                "q": address_query,
                "limit": 1,
            },
        )

        if response.status_code != 200:
            return GeocodingResponse(
                error=f"Geocoding service error: {response.status_code}"
            )

        results = response.json()

        if not results:
            return GeocodingResponse(error="Address not found")

        first_result = results[0]
        lat = float(first_result["lat"])
        lon = float(first_result["lon"])
        _cache_set(_address_cache, key, lat, lon)
        return GeocodingResponse(
            coordinates=CoordinatesResponse(
                lat=lat,
                lng=lon,
            )
        )

    except httpx.TimeoutException:
        return GeocodingResponse(error="Geocoding service timeout")
    except Exception as e:
        return GeocodingResponse(error=f"Geocoding failed: {str(e)}")


@router.post("/batch-geocode")
async def batch_geocode(addresses: list[AddressRequest]) -> list[GeocodingResponse]:
    """
    Geocode multiple addresses with bounded and throttled requests.
    """
    if len(addresses) > MAX_BATCH_SIZE:
        raise HTTPException(
            status_code=400,
            detail=f"Batch geocoding supports at most {MAX_BATCH_SIZE} addresses per request.",
        )

    results: list[GeocodingResponse] = []
    for idx, addr in enumerate(addresses):
        results.append(await geocode_address(addr))
        if idx < len(addresses) - 1:
            await asyncio.sleep(BATCH_REQUEST_DELAY_SECONDS)
    return results


# Simple in-memory cache for locality lookups to avoid hitting Nominatim repeatedly
# Key: normalized locality string, Value: (lat, lon, expires_at)
_locality_cache: OrderedDict[str, CacheEntry] = OrderedDict()

LocalityField = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)
]

class LocalityRequest(BaseModel):
    locality: LocalityField


@router.post("/locality", response_model=GeocodingResponse)
async def geocode_locality(req: LocalityRequest) -> GeocodingResponse:
    """
    Geocode a locality (freguesia/city/district) and return center coordinates.
    Uses a small in-memory cache keyed by the normalized query.
    """
    query = req.locality

    key = query.lower()
    cached_coords = _cache_get(_locality_cache, key)
    if cached_coords is not None:
        lat, lon = cached_coords
        return GeocodingResponse(coordinates=CoordinatesResponse(lat=lat, lng=lon))

    try:
        client = await _get_http_client()
        response = await client.get(
            NOMINATIM_SEARCH_URL,
            params={
                "format": "json",
                "q": f"{query}, Portugal",
                "addressdetails": 1,
                "limit": 5,
            },
        )

        if response.status_code != 200:
            return GeocodingResponse(error=f"Geocoding service error: {response.status_code}")

        results = response.json()
        if not results:
            return GeocodingResponse(error="Locality not found")

        first_token = query.split(",", 1)[0].strip().lower()

        def _matches_locality(result: dict) -> bool:
            address = result.get("address") or {}
            city = str(address.get("city", "")).strip().lower()
            town = str(address.get("town", "")).strip().lower()
            village = str(address.get("village", "")).strip().lower()
            return first_token in {city, town, village}

        preferred = next((r for r in results if _matches_locality(r)), None)
        first = preferred or results[0]

        lat = float(first["lat"])
        lon = float(first["lon"])

        _cache_set(_locality_cache, key, lat, lon)
        return GeocodingResponse(coordinates=CoordinatesResponse(lat=lat, lng=lon))

    except httpx.TimeoutException:
        return GeocodingResponse(error="Geocoding service timeout")
    except Exception as e:
        return GeocodingResponse(error=f"Geocoding failed: {str(e)}")
