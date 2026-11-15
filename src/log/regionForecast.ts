import { VARS } from "./openMeteo";

// Forecast for a regular lat/lon grid covering a region, from Open-Meteo's
// multi-location API. Used by the risk map.
//
// Resolution vs. limits: Open-Meteo's free tier counts each grid point as one
// API call (600/minute, 5,000/hour, 10,000/day). A 0.3° grid (~33 km) over
// Arizona is ~420 points per load, so results are cached for an hour. The map
// interpolates between points to draw a smooth, high-resolution image.
const URL_BASE = "https://api.open-meteo.com/v1/forecast";
const CHUNK = 100; // locations per request, keeps URLs well under length limits
const CACHE_MS = 60 * 60 * 1000;

export type Bounds = { west: number; east: number; south: number; north: number };

export type GridForecast = {
  fetchedAt: string;
  step: number;
  lats: number[]; // south to north
  lons: number[]; // west to east
  times: string[]; // ISO, one per forecast hour
  // Each field is [hour][row * lons.length + col]; missing values are NaN.
  tLow: number[][];
  tHigh: number[][];
  wLow: number[][];
  wHigh: number[][];
  dLow: number[][];
  dHigh: number[][];
};

type Field = "tLow" | "tHigh" | "wLow" | "wHigh" | "dLow" | "dHigh";
// Same order as VARS in openMeteo.ts.
const FIELD_FOR_VAR: Record<string, Field> = {
  temperature_2m: "tLow",
  temperature_80m: "tHigh",
  wind_speed_10m: "wLow",
  wind_speed_80m: "wHigh",
  wind_direction_10m: "dLow",
  wind_direction_80m: "dHigh",
};

function axis(from: number, to: number, step: number): number[] {
  const n = Math.ceil((to - from) / step) + 1;
  return Array.from({ length: n }, (_, i) => Math.round((from + i * step) * 1000) / 1000);
}

function cacheKey(b: Bounds, step: number, hours: number) {
  return `spray-or-wait-grid:${b.west},${b.east},${b.south},${b.north}:${step}:${hours}`;
}

function readCache(key: string): GridForecast | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const g = JSON.parse(raw) as GridForecast;
    if (Date.now() - new Date(g.fetchedAt).getTime() > CACHE_MS) return null;
    // JSON turns NaN into null; restore it.
    for (const f of Object.values(FIELD_FOR_VAR)) {
      g[f] = g[f].map((hour) => hour.map((v) => (v === null ? NaN : v)));
    }
    return g;
  } catch {
    return null;
  }
}

function writeCache(key: string, g: GridForecast) {
  try {
    localStorage.setItem(key, JSON.stringify(g));
  } catch {
    // storage full or unavailable: the map still works, it just refetches next time
  }
}

async function fetchChunk(points: { lat: number; lon: number }[], hours: number): Promise<any[]> {
  const params = new URLSearchParams({
    latitude: points.map((p) => p.lat).join(","),
    longitude: points.map((p) => p.lon).join(","),
    hourly: VARS.join(","),
    temperature_unit: "fahrenheit",
    wind_speed_unit: "mph",
    timeformat: "unixtime",
    forecast_hours: String(hours),
  });
  let res: Response;
  try {
    res = await fetch(`${URL_BASE}?${params}`);
  } catch {
    throw new Error("Could not reach Open-Meteo. Check the internet connection.");
  }
  if (res.status === 429) {
    throw new Error("Open-Meteo's free rate limit was reached. Wait a minute and try again.");
  }
  const body = await res.json().catch(() => null);
  if (!res.ok || !body) {
    throw new Error(body?.reason ?? `Open-Meteo request failed (${res.status}).`);
  }
  return Array.isArray(body) ? body : [body]; // a single location comes back as one object
}

// Requests in progress, so two callers (e.g. React StrictMode) share one fetch.
const pending = new Map<string, Promise<GridForecast>>();

export function getGridForecast(bounds: Bounds, step: number, hours = 24): Promise<GridForecast> {
  const key = cacheKey(bounds, step, hours);
  const cached = readCache(key);
  if (cached) return Promise.resolve(cached);
  let p = pending.get(key);
  if (!p) {
    p = fetchGrid(bounds, step, hours, key).finally(() => pending.delete(key));
    pending.set(key, p);
  }
  return p;
}

async function fetchGrid(bounds: Bounds, step: number, hours: number, key: string): Promise<GridForecast> {

  const lats = axis(bounds.south, bounds.north, step);
  const lons = axis(bounds.west, bounds.east, step);
  const points = lats.flatMap((lat) => lons.map((lon) => ({ lat, lon }))); // row-major, south first

  const chunks: { lat: number; lon: number }[][] = [];
  for (let i = 0; i < points.length; i += CHUNK) chunks.push(points.slice(i, i + CHUNK));
  const results = (await Promise.all(chunks.map((c) => fetchChunk(c, hours)))).flat();
  if (results.length !== points.length) throw new Error("Open-Meteo returned an incomplete grid.");

  const times = (results[0].hourly.time as number[]).map((t) => new Date(t * 1000).toISOString());
  const grid: GridForecast = {
    fetchedAt: new Date().toISOString(),
    step, lats, lons, times,
    tLow: [], tHigh: [], wLow: [], wHigh: [], dLow: [], dHigh: [],
  };
  for (const v of VARS) {
    const field = FIELD_FOR_VAR[v];
    grid[field] = times.map((_, h) =>
      results.map((r) => {
        const x = r.hourly?.[v]?.[h];
        return typeof x === "number" ? x : NaN;
      }),
    );
  }

  writeCache(key, grid);
  return grid;
}
