// Approximate place name for coordinates, via BigDataCloud's free client-side
// reverse geocoder (no API key; meant to be called from the browser).
// Returns e.g. "Near Davis, California", or null if the lookup fails, so callers
// can fall back to showing coordinates.
const URL_BASE = "https://api.bigdatacloud.net/data/reverse-geocode-client";

export async function placeName(lat: number, lon: number): Promise<string | null> {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    localityLanguage: "en",
  });
  try {
    const res = await fetch(`${URL_BASE}?${params}`);
    if (!res.ok) return null;
    const d = await res.json();
    const town = d.city || d.locality; // rural points often have no city
    const parts = [town, d.principalSubdivision || d.countryName].filter(Boolean);
    return parts.length ? `Near ${parts.join(", ")}` : null;
  } catch {
    return null;
  }
}

// What to show for a location: the place name if we have one, else coordinates.
export function locationText(loc: { lat: number; lon: number; place?: string }): string {
  return loc.place ?? `${loc.lat.toFixed(4)}, ${loc.lon.toFixed(4)}`;
}
