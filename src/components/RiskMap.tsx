import { useEffect, useRef, useState } from "react";
import type { Reading, Status, Verdict } from "../types";
import { evaluate } from "../engine/evaluate";
import { MODEL_LIMITS } from "../log/openMeteo";
import { getGridForecast, type GridForecast } from "../log/regionForecast";
import { ARIZONA_BOUNDS as B, ARIZONA_OUTLINE } from "../data/arizona";

// Forecast grid spacing in degrees. Smaller = more detail but more API calls
// (see regionForecast.ts for Open-Meteo's limits).
const GRID_STEP = 0.3;
const HOURS = 24;

// Canvas drawn at a fixed internal size and scaled with CSS. Each pixel is
// interpolated from the grid and rated by the same rules as a field reading.
const W = 800;
const KX = Math.cos((((B.south + B.north) / 2) * Math.PI) / 180); // shrink longitude so the map isn't stretched
const PX_PER_DEG = W / ((B.east - B.west) * KX);
const H = Math.round((B.north - B.south) * PX_PER_DEG);
const toX = (lon: number) => (lon - B.west) * KX * PX_PER_DEG;
const toY = (lat: number) => (B.north - lat) * PX_PER_DEG;
const toLon = (x: number) => B.west + x / (KX * PX_PER_DEG);
const toLat = (y: number) => B.north - y / PX_PER_DEG;

const OUTLINE_PATH =
  ARIZONA_OUTLINE.map(([lon, lat], i) => `${i ? "L" : "M"}${toX(lon).toFixed(1)} ${toY(lat).toFixed(1)}`).join("") + "Z";

const CITIES: { name: string; lat: number; lon: number }[] = [
  { name: "Phoenix", lat: 33.4484, lon: -112.074 },
  { name: "Tucson", lat: 32.2226, lon: -110.9747 },
  { name: "Flagstaff", lat: 35.1983, lon: -111.6513 },
  { name: "Yuma", lat: 32.6927, lon: -114.6277 },
  { name: "Prescott", lat: 34.54, lon: -112.4685 },
  { name: "Kingman", lat: 35.1894, lon: -114.053 },
];

const STATUSES: Status[] = ["GO", "CAUTION", "STOP"];
const FILL_ALPHA = 0.82;
const COARSE_BLOCK = 8; // first quick pass, in pixels
const ROWS_PER_SLICE = 40; // full pass yields to the browser between slices

type Counts = Record<Status, number>;
type Rendered = { image: ImageData; counts: Counts };
type Hover = { lat: number; lon: number; reading: Reading; verdict: Verdict };

const azTime = (iso: string) =>
  new Date(iso).toLocaleString([], { weekday: "short", hour: "numeric", timeZone: "America/Phoenix" });

// Bilinear interpolation of the grid at one point; null where data is missing.
function sample(g: GridForecast, h: number, lon: number, lat: number): Reading | null {
  const cols = g.lons.length;
  const rows = g.lats.length;
  const fx = Math.min(Math.max((lon - g.lons[0]) / g.step, 0), cols - 1.000001);
  const fy = Math.min(Math.max((lat - g.lats[0]) / g.step, 0), rows - 1.000001);
  const c0 = Math.floor(fx);
  const r0 = Math.floor(fy);
  const tx = fx - c0;
  const ty = fy - r0;
  const idx = [r0 * cols + c0, r0 * cols + c0 + 1, (r0 + 1) * cols + c0, (r0 + 1) * cols + c0 + 1];
  const wts = [(1 - tx) * (1 - ty), tx * (1 - ty), (1 - tx) * ty, tx * ty];

  const lerp = (a: number[]) => a[idx[0]] * wts[0] + a[idx[1]] * wts[1] + a[idx[2]] * wts[2] + a[idx[3]] * wts[3];
  // Directions are averaged as vectors so 350° and 10° give 0°, not 180°.
  const dir = (a: number[]) => {
    let x = 0;
    let y = 0;
    for (let k = 0; k < 4; k++) {
      const rad = (a[idx[k]] * Math.PI) / 180;
      x += wts[k] * Math.cos(rad);
      y += wts[k] * Math.sin(rad);
    }
    return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  };

  const tLow = lerp(g.tLow[h]);
  const tHigh = lerp(g.tHigh[h]);
  const wLow = lerp(g.wLow[h]);
  const wHigh = lerp(g.wHigh[h]);
  const dLow = dir(g.dLow[h]);
  const dHigh = dir(g.dHigh[h]);
  if (![tLow, tHigh, wLow, wHigh, dLow, dHigh].every(Number.isFinite)) return null;

  return {
    time: g.times[h],
    source: "forecast",
    location: { lat, lon },
    lower: { heightFt: 7, tempF: tLow, windMph: wLow, windDirDeg: dLow, windHeightFt: 33 },
    upper: { heightFt: 262, tempF: tHigh, windMph: wHigh, windDirDeg: dHigh },
  };
}

function rounded(r: Reading): Reading {
  const r1 = (n: number) => Math.round(n * 10) / 10;
  const lvl = (l: Reading["lower"]) => ({ ...l, tempF: r1(l.tempF), windMph: r1(l.windMph), windDirDeg: Math.round(l.windDirDeg) });
  return { ...r, lower: lvl(r.lower), upper: lvl(r.upper) };
}

function readColors(): Record<Status, [number, number, number]> {
  const fallback: Record<Status, string> = { GO: "#197a3d", CAUTION: "#a95c00", STOP: "#b4261d" };
  const css = getComputedStyle(document.documentElement);
  const out = {} as Record<Status, [number, number, number]>;
  for (const s of STATUSES) {
    const hex = (css.getPropertyValue(`--${s.toLowerCase()}`).trim() || fallback[s]).replace("#", "");
    const n = parseInt(hex.length === 3 ? hex.split("").map((c) => c + c).join("") : hex, 16);
    out[s] = Number.isFinite(n) ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : [128, 128, 128];
  }
  return out;
}

// Alpha mask of the state outline (anti-aliased), computed once.
let maskCache: Uint8ClampedArray | null = null;
function stateMask(): Uint8ClampedArray {
  if (maskCache) return maskCache;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.fill(new Path2D(OUTLINE_PATH));
  const data = ctx.getImageData(0, 0, W, H).data;
  maskCache = new Uint8ClampedArray(W * H);
  for (let i = 0; i < W * H; i++) maskCache[i] = data[i * 4 + 3];
  return maskCache;
}

function paint(
  out: Uint8ClampedArray, mask: Uint8ClampedArray, colors: Record<Status, [number, number, number]>,
  x: number, y: number, status: Status,
) {
  const i = y * W + x;
  const a = mask[i];
  if (!a) return;
  const [r, g, b] = colors[status];
  out[i * 4] = r;
  out[i * 4 + 1] = g;
  out[i * 4 + 2] = b;
  out[i * 4 + 3] = a * FILL_ALPHA;
}

export function RiskMap({ onPick, marker }: {
  onPick: (lat: number, lon: number) => void;
  marker?: { lat: number; lon: number } | null;
}) {
  const [grid, setGrid] = useState<GridForecast | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hour, setHour] = useState(0);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [rendering, setRendering] = useState(false);
  const [hover, setHover] = useState<Hover | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cache = useRef(new Map<number, Rendered>());

  async function load() {
    setLoading(true);
    setError("");
    try {
      const g = await getGridForecast(B, GRID_STEP, HOURS);
      cache.current.clear();
      setGrid(g);
      setHour(0);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load the map data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  // Draw the selected hour: a quick blocky pass, then full resolution in slices.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!grid || !canvas) return;
    const ctx = canvas.getContext("2d")!;
    const done = cache.current.get(hour);
    if (done) {
      ctx.putImageData(done.image, 0, 0);
      setCounts(done.counts);
      setRendering(false);
      return;
    }

    let cancelled = false;
    const mask = stateMask();
    const colors = readColors();
    const status = (x: number, y: number): Status | null => {
      const r = sample(grid, hour, toLon(x + 0.5), toLat(y + 0.5));
      return r ? evaluate(r, MODEL_LIMITS).status : null;
    };

    const coarse = ctx.createImageData(W, H);
    for (let by = 0; by < H; by += COARSE_BLOCK) {
      for (let bx = 0; bx < W; bx += COARSE_BLOCK) {
        const s = status(bx + COARSE_BLOCK / 2, by + COARSE_BLOCK / 2);
        if (!s) continue;
        for (let y = by; y < Math.min(by + COARSE_BLOCK, H); y++) {
          for (let x = bx; x < Math.min(bx + COARSE_BLOCK, W); x++) paint(coarse.data, mask, colors, x, y, s);
        }
      }
    }
    ctx.putImageData(coarse, 0, 0);
    setRendering(true);

    const full = ctx.createImageData(W, H);
    const tally: Counts = { GO: 0, CAUTION: 0, STOP: 0 };
    let y0 = 0;
    const slice = () => {
      if (cancelled) return;
      const y1 = Math.min(y0 + ROWS_PER_SLICE, H);
      for (let y = y0; y < y1; y++) {
        for (let x = 0; x < W; x++) {
          if (!mask[y * W + x]) continue;
          const s = status(x, y);
          if (!s) continue;
          paint(full.data, mask, colors, x, y, s);
          if (mask[y * W + x] >= 128) tally[s]++;
        }
      }
      y0 = y1;
      if (y0 < H) {
        setTimeout(slice, 0);
      } else {
        cache.current.set(hour, { image: full, counts: tally });
        ctx.putImageData(full, 0, 0);
        setCounts(tally);
        setRendering(false);
      }
    };
    setTimeout(slice, 0);
    return () => {
      cancelled = true;
    };
  }, [grid, hour]);

  function pointAt(e: React.PointerEvent | React.MouseEvent): { lat: number; lon: number } | null {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    const y = ((e.clientY - rect.top) / rect.height) * H;
    if (x < 0 || y < 0 || x >= W || y >= H || stateMask()[Math.floor(y) * W + Math.floor(x)] < 128) return null;
    return { lat: toLat(y), lon: toLon(x) };
  }

  function inspect(e: React.PointerEvent | React.MouseEvent) {
    const p = grid && pointAt(e);
    const r = p && sample(grid, hour, p.lon, p.lat);
    setHover(p && r ? { ...p, reading: rounded(r), verdict: evaluate(r, MODEL_LIMITS) } : null);
    return p;
  }

  const total = counts ? counts.GO + counts.CAUTION + counts.STOP : 0;
  const pct = (s: Status) => (counts && total ? Math.round((counts[s] / total) * 100) : 0);
  const showMarker = marker && marker.lat >= B.south && marker.lat <= B.north && marker.lon >= B.west && marker.lon <= B.east;

  return (
    <section className="risk-map" aria-labelledby="risk-map-heading">
      <div className="panel-heading">
        <div>
          <p className="section-kicker">STATEWIDE VIEW</p>
          <h2 id="risk-map-heading">Arizona spray conditions</h2>
        </div>
        <p>Model forecast on a {GRID_STEP}° grid, smoothed between points. Tap a spot to use it as the orchard location.</p>
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error} <button type="button" className="link-button" onClick={load}>Retry</button>
        </p>
      )}
      {loading && <p className="map-status">Loading statewide forecast…</p>}

      {grid && (
        <>
          <div className="map-controls">
            <label htmlFor="map-hour">
              <span>Forecast hour</span>
              <strong>{azTime(grid.times[hour])} <small>Arizona time</small></strong>
            </label>
            <input
              id="map-hour"
              type="range"
              min={0}
              max={grid.times.length - 1}
              value={hour}
              onChange={(e) => setHour(Number(e.target.value))}
            />
          </div>

          <div
            className="map-frame"
            style={{ aspectRatio: `${W} / ${H}` }}
            onPointerMove={inspect}
            onPointerLeave={() => setHover(null)}
            onClick={(e) => {
              const p = inspect(e);
              if (p) onPick(Number(p.lat.toFixed(4)), Number(p.lon.toFixed(4)));
            }}
          >
            <canvas
              ref={canvasRef}
              width={W}
              height={H}
              role="img"
              aria-label={`Arizona spray risk for ${azTime(grid.times[hour])}: ${pct("GO")}% go, ${pct("CAUTION")}% caution, ${pct("STOP")}% stop.`}
            />
            <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
              <path className="map-outline" d={OUTLINE_PATH} />
              {CITIES.map((c) => (
                <g key={c.name} transform={`translate(${toX(c.lon).toFixed(1)} ${toY(c.lat).toFixed(1)})`}>
                  <circle r="5" className="map-city" />
                  <text x="9" y="5" className="map-label">{c.name}</text>
                </g>
              ))}
              {showMarker && (
                <circle className="map-marker" cx={toX(marker!.lon)} cy={toY(marker!.lat)} r="11" />
              )}
            </svg>
          </div>

          <div className="map-legend">
            {STATUSES.map((s) => (
              <span key={s}><i className={`swatch ${s}`} /> {s} <b>{counts ? `${pct(s)}%` : "…"}</b></span>
            ))}
            {rendering && <span className="map-status">Sharpening…</span>}
          </div>

          <div className="map-inspect" aria-live="polite">
            {hover ? (
              <>
                <p>
                  <span className={`pill ${hover.verdict.status}`}>{hover.verdict.status}</span>{" "}
                  {hover.lat.toFixed(2)}, {hover.lon.toFixed(2)} · {hover.reading.lower.tempF}° / {hover.reading.upper.tempF}°F ·{" "}
                  {hover.reading.lower.windMph} / {hover.reading.upper.windMph} mph
                </p>
                <p>{hover.verdict.reasons[0]?.message ?? "No drift-risk conditions at this point."}</p>
              </>
            ) : (
              <p>Point at the map to see conditions; tap to use that spot as the orchard location.</p>
            )}
          </div>

          <p className="note">
            Open-Meteo model data, fetched {new Date(grid.fetchedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })},
            cached for an hour. Temperature at 7 ft and 262 ft, wind at 33 ft and 262 ft. Regional
            models cannot see conditions inside a specific orchard; confirm on site.
          </p>
        </>
      )}
    </section>
  );
}
