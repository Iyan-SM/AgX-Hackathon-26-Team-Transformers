import { useState } from "react";
import type { LogEntry } from "../types";
import { getForecast, type Forecast } from "./openMeteo";

// Default: Davis, CA (UC Davis / UC ANR). Replace with the demo farm's location.
const DEFAULT = { lat: 38.5449, lon: -121.7405 };

const fmtTime = (iso: string) =>
  new Date(iso).toLocaleString([], { weekday: "short", hour: "numeric" });

export function ForecastPanel({ onLog }: { onLog: (entry: LogEntry) => void }) {
  const [lat, setLat] = useState(String(DEFAULT.lat));
  const [lon, setLon] = useState(String(DEFAULT.lon));
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function load(la: number, lo: number) {
    setLoading(true);
    setError("");
    try {
      setForecast(await getForecast(la, lo));
    } catch (e) {
      setForecast(null);
      setError(e instanceof Error ? e.message : "Could not load the forecast.");
    } finally {
      setLoading(false);
    }
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      setError("This browser cannot share its location. Enter it by hand.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(4));
        setLon(pos.coords.longitude.toFixed(4));
        load(pos.coords.latitude, pos.coords.longitude);
      },
      () => setError("Location permission denied. Enter it by hand."),
    );
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const la = Number(lat);
    const lo = Number(lon);
    if (!Number.isFinite(la) || !Number.isFinite(lo)) {
      setError("Enter latitude and longitude as numbers.");
      return;
    }
    load(la, lo);
  }

  const now = forecast?.hours[0];
  const next = forecast?.windows[0];
  const table = forecast?.hours.slice(0, 24) ?? [];

  return (
    <section className="forecast">
      <h2>Forecast and next safe window</h2>

      <form className="forecast-form" onSubmit={submit}>
        <label>Lat <input value={lat} onChange={(e) => setLat(e.target.value)} inputMode="decimal" /></label>
        <label>Lon <input value={lon} onChange={(e) => setLon(e.target.value)} inputMode="decimal" /></label>
        <button type="submit" disabled={loading}>{loading ? "Loading…" : "Get forecast"}</button>
        <button type="button" onClick={useMyLocation} disabled={loading}>Use my location</button>
      </form>

      {error && <p className="forecast-error">{error}</p>}

      {forecast && (
        <>
          <p className="window">
            {next ? (
              <>Next safe window: <strong>{fmtTime(next.start)} – {fmtTime(next.end)}</strong> ({next.hours} h).</>
            ) : (
              <>No safe window in the next {forecast.hours.length} hours.</>
            )}
          </p>

          {now && (
            <button onClick={() => onLog({ ...now, reading: { ...now.reading, time: new Date().toISOString() } })}>
              Check this hour (model data)
            </button>
          )}

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Hour</th><th>Status</th><th>Ground only</th>
                  <th>Temp {table[0]?.reading.lower.heightFt}/{table[0]?.reading.upper.heightFt} ft</th>
                  <th>Wind low/high</th><th>Triggered by</th>
                </tr>
              </thead>
              <tbody>
                {table.map(({ reading: r, verdict: v }) => (
                  <tr key={r.time}>
                    <td>{fmtTime(r.time)}</td>
                    <td><span className={`pill ${v.status}`}>{v.status}</span></td>
                    <td><span className={`pill ${v.groundOnlyStatus}`}>{v.groundOnlyStatus}</span></td>
                    <td>{r.lower.tempF}° / {r.upper.tempF}°F</td>
                    <td>{r.lower.windMph} / {r.upper.windMph} mph</td>
                    <td>{v.reasons.map((x) => x.rule).join(", ") || "none"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="forecast-note">
            Weather-model forecast from Open-Meteo: temperature at 2 m (7 ft) and 80 m (262 ft),
            wind at 10 m (33 ft) and 80 m. Inversions count only when the upper level is at least
            1°F warmer. Model data can miss conditions at your field, so confirm with an
            on-site reading before spraying.
          </p>
        </>
      )}
    </section>
  );
}
