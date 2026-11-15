import { useEffect, useState } from "react";
import type { Reading } from "./types";
import { evaluate } from "./engine/evaluate";
import { SCENARIOS, type Scenario } from "./data/scenarios";
import { StatusCard } from "./components/StatusCard";
import { LocationForm } from "./components/LocationForm";
import { ForecastTable } from "./components/ForecastTable";
import { LogTable } from "./log/LogTable";
import { loadLog, saveLog, withRecordInfo, type LoggedEntry } from "./log/log";
import { getForecast, type Forecast } from "./log/openMeteo";

// Default: Davis, CA (UC Davis / UC ANR). Replace with the demo farm's location.
const DEFAULT_LOCATION = { lat: 38.5449, lon: -121.7405 };

export default function App() {
  const [entries, setEntries] = useState<LoggedEntry[]>(loadLog);
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  // A demo scenario the user picked; shown instead of the live forecast until cleared.
  const [scenario, setScenario] = useState<{ id: string; entry: LoggedEntry } | null>(null);

  const current = scenario?.entry ?? forecast?.hours[0] ?? null;
  const live = current?.reading.source === "forecast";

  function update(next: LoggedEntry[]) {
    setEntries(next);
    saveLog(next);
  }

  async function loadForecast(lat: number, lon: number) {
    setLoading(true);
    setError("");
    try {
      setForecast(await getForecast(lat, lon));
      setScenario(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load the forecast.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadForecast(DEFAULT_LOCATION.lat, DEFAULT_LOCATION.lon);
  }, []);

  function runScenario(s: Scenario) {
    const reading: Reading = { time: new Date().toISOString(), source: "simulated", ...s.reading };
    const entry = withRecordInfo({ reading, verdict: evaluate(reading) });
    setScenario({ id: s.id, entry });
    update([...entries, entry]);
  }

  // The forecast hour's time is when that hour starts; the log records when it was checked.
  function logCurrentForecast() {
    if (!current) return;
    update([...entries, withRecordInfo({ ...current, reading: { ...current.reading, time: new Date().toISOString() } })]);
  }

  return (
    <main className="app-shell">
      <header className="site-header">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">S/W</div>
          <div>
            <p className="eyebrow">ORCHARD DRIFT INTELLIGENCE</p>
            <h1>Spray or Wait?</h1>
          </div>
        </div>
        {current && (
          <span className={live ? "mode live" : "mode"}>{live ? "LIVE FORECAST" : "SIMULATED SENSORS"}</span>
        )}
      </header>

      <section className="intro" aria-labelledby="decision-heading">
        <p className="eyebrow">FIELD DECISION SUPPORT</p>
        <h2 id="decision-heading">See the air your ground station misses.</h2>
        <p>Compare conditions below and above the orchard canopy before you spray.</p>
      </section>

      <section className="scenario-panel" aria-labelledby="location-heading">
        <div>
          <p className="section-kicker">STEP 1</p>
          <h2 id="location-heading">Where are you spraying?</h2>
        </div>
        <LocationForm
          initial={DEFAULT_LOCATION}
          loading={loading}
          onSubmit={loadForecast}
          onError={setError}
        />
      </section>
      {error && <p className="error">{error}</p>}

      <section className="scenario-panel demo-panel" aria-labelledby="scenario-heading">
        <div>
          <p className="section-kicker">DEMO</p>
          <h2 id="scenario-heading">Simulated sensor readings (5 ft and 30 ft)</h2>
        </div>
        <div className="scenarios">
          {SCENARIOS.map((s) => (
            <button
              className={scenario?.id === s.id ? "scenario active" : "scenario"}
              key={s.id}
              onClick={() => runScenario(s)}
              aria-pressed={scenario?.id === s.id}
            >
              {s.label}
            </button>
          ))}
        </div>
      </section>

      {current ? (
        <>
          <StatusCard reading={current.reading} verdict={current.verdict} />
          <div className="actions">
            {scenario ? (
              <button onClick={() => setScenario(null)} disabled={!forecast}>Back to live forecast</button>
            ) : (
              <button onClick={logCurrentForecast}>Save to record</button>
            )}
          </div>
        </>
      ) : (
        <section className="empty-state">
          <span aria-hidden="true">↑</span>
          <p>{loading ? "Loading conditions…" : "Enter a location or pick a demo reading to see the spray recommendation."}</p>
        </section>
      )}

      {forecast && <ForecastTable forecast={forecast} />}

      <LogTable entries={entries} onClear={() => update([])} />

      <footer>
        Supports your decision; it does not replace the pesticide label, on-site checks, or regulations.
      </footer>
    </main>
  );
}
