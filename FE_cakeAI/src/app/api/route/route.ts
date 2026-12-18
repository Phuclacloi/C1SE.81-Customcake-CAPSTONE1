import { NextResponse } from "next/server";

const BAKERY_ORIGIN = {
  lat: 16.0542353,
  lng: 108.2190725,
};

// In-memory route cache: key = `${destLat},${destLng}`
const routeCache = new Map<
  string,
  { distanceKm: number; durationMins: number; coordinates: [number, number][] }
>();

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const destLat = parseFloat(searchParams.get("lat") || "");
  const destLng = parseFloat(searchParams.get("lng") || "");

  if (isNaN(destLat) || isNaN(destLng)) {
    return NextResponse.json({ error: "Invalid coordinates" }, { status: 400 });
  }

  // Same location as Atelier Storefront (< 50m): return 0.0 km immediately instead of OSRM one-way loop
  if (
    Math.abs(destLat - BAKERY_ORIGIN.lat) < 0.00045 &&
    Math.abs(destLng - BAKERY_ORIGIN.lng) < 0.00045
  ) {
    return NextResponse.json({
      distanceKm: 0,
      durationMins: 0,
      coordinates: [[BAKERY_ORIGIN.lat, BAKERY_ORIGIN.lng]],
    });
  }

  const cacheKey = `${destLat.toFixed(4)},${destLng.toFixed(4)}`;
  if (routeCache.has(cacheKey)) {
    return NextResponse.json(routeCache.get(cacheKey));
  }

  try {
    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${BAKERY_ORIGIN.lng},${BAKERY_ORIGIN.lat};${destLng},${destLat}?overview=full&geometries=geojson`;
    const res = await fetch(osrmUrl, { next: { revalidate: 3600 } });
    if (res.ok) {
      const data = await res.json();
      if (data.routes && data.routes[0]) {
        const r = data.routes[0];
        const distanceKm = Math.round((r.distance / 1000) * 10) / 10;
        const durationMins = Math.round(r.duration / 60);
        // OSRM returns [lng, lat], convert to [lat, lng] for Leaflet
        const coordinates: [number, number][] = r.geometry.coordinates.map(
          (c: [number, number]) => [c[1], c[0]]
        );

        const result = { distanceKm, durationMins, coordinates };
        routeCache.set(cacheKey, result);
        return NextResponse.json(result);
      }
    }
  } catch (err) {
    console.error("OSRM Route API fetch error:", err);
  }

  // Fallback straight line
  const fallback = {
    distanceKm: 2.5,
    durationMins: 5,
    coordinates: [
      [BAKERY_ORIGIN.lat, BAKERY_ORIGIN.lng] as [number, number],
      [destLat, destLng] as [number, number],
    ],
  };
  return NextResponse.json(fallback);
}
