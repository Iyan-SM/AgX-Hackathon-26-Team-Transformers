import type { LogEntry, Reading } from "../types";
import { evaluate, LIMITS, type Limits } from "../engine/evaluate";
import { placeName } from "./place";

// Open-Meteo (open-meteo.com): free, no API key, worldwide, browser-friendly.
// Values are weather-model output (HRRR/GFS etc.), not field measurements.
const URL_BASE = "https://api.open-meteo.com/v1/forecast";
const M_TO_FT = 3.28084;

// Lower level: 2 m temperature with 10 m wind (the lowest wind height offered).
// Upper level: 80 m temperature and wind (the lowest height above 10 m offered).
const LOWER_FT = Math.round(2 * M_TO_FT); // 7
const LOWER_WIND_FT = Math.round(10 * M_TO_FT); // 33
const UPPER_FT = Math.round(80 * M_TO_FT); // 262

// Model temperatures carry some noise, so a tiny upper-vs-lower difference
// should not trigger STOP. Sensor readings keep the stricter default.
export const MODEL_LIMITS: Limits = { ...LIMITS, inversionMinF: 1 };

export type SafeWindow = { start: string; end: string; hours: number };
export type Forecast = {
  location: { lat: number; lon: number; place?: string };
  fetchedAt: string;
  hours: LogEntry[];
  windows: SafeWindow[];
};

export const VARS = [
  "temperature_2m", "temperature_80m",
  "wind_speed_10m", "wind_speed_80m",
  "wind_direction_10m", "wind_direction_80m",
];

const r1 = (n: number) => Math.round(n * 10) / 10;

export async function getForecast(lat: number, lon: number, hours = 48): Promise<Forecast> {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    hourly: VARS.join(","),
    temperature_unit: "fahrenheit",
    wind_speed_unit: "mph",
    timeformat: "unixtime",
    forecast_hours: String(hours),
  });

  // The place lookup runs alongside the weather request and never fails the forecast.
  const placePromise = placeName(lat, lon);

  let res: Response;
  try {
    res = await fetch(`${URL_BASE}?${params}`);
  } catch {
    throw new Error("Could not reach Open-Meteo. Check the internet connection.");
  }
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.hourly) {
    throw new Error(body?.reason ?? `Open-Meteo request failed (${res.status}).`);
  }

  const place = (await placePromise) ?? undefined;
  const location = { lat, lon, place };

  const h = body.hourly;
  const entries: LogEntry[] = (h.time as number[]).map((t, i) => {
    const reading: Reading = {
      time: new Date(t * 1000).toISOString(),
      source: "forecast",
      location,
      lower: {
        heightFt: LOWER_FT,
        tempF: r1(h.temperature_2m[i]),
        windMph: r1(h.wind_speed_10m[i]),
        windHeightFt: LOWER_WIND_FT,
        windDirDeg: Math.round(h.wind_direction_10m[i]),
      },
      upper: {
        heightFt: UPPER_FT,
        tempF: r1(h.temperature_80m[i]),
        windMph: r1(h.wind_speed_80m[i]),
        windDirDeg: Math.round(h.wind_direction_80m[i]),
      },
    };
    return { reading, verdict: evaluate(reading, MODEL_LIMITS) };
  }).filter((e: LogEntry) => [e.reading.lower, e.reading.upper].every(
    (l) => Number.isFinite(l.tempF) && Number.isFinite(l.windMph),
  ));

  return {
    location,
    fetchedAt: new Date().toISOString(),
    hours: entries,
    windows: findSafeWindows(entries),
  };
}

// Runs of consecutive GO hours.
export function findSafeWindows(hours: LogEntry[]): SafeWindow[] {
  const windows: SafeWindow[] = [];
  let run: LogEntry[] = [];
  const flush = () => {
    if (run.length) {
      const last = new Date(run[run.length - 1].reading.time);
      last.setHours(last.getHours() + 1);
      windows.push({ start: run[0].reading.time, end: last.toISOString(), hours: run.length });
    }
    run = [];
  };
  for (const e of hours) {
    if (e.verdict.status === "GO") run.push(e);
    else flush();
  }
  flush();
  return windows;
}
