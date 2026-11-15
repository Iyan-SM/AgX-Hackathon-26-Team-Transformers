import { useEffect, useState } from "react";
import type { LogEntry, Reading } from "./types";
import { evaluate } from "./engine/evaluate";
import { SCENARIOS, type Scenario } from "./data/scenarios";
import { StatusCard } from "./components/StatusCard";
import { LocationForm } from "./components/LocationForm";
import { ForecastTable } from "./components/ForecastTable";
import { LogTable } from "./log/LogTable";
import { loadLog, saveLog } from "./log/log";
import { getForecast, type Forecast } from "./log/openMeteo";

// Default: Davis, CA (UC Davis / UC ANR). Replace with the demo farm's location.
const DEFAULT_LOCATION = { lat: 38.5449, lon: -121.7405 };

export default function App() {
  const [entries, setEntries] = useState<LogEntry[]>(loadLog);
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  // A demo scenario the user picked; shown instead of the live forecast until cleared.
  const [scenario, setScenario] = useState<LogEntry | null>(null);

  const current = scenario ?? forecast?.hours[0] ?? null;

  function update(next: LogEntry[]) {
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
    const entry = { reading, verdict: evaluate(reading) };
    setScenario(entry);
    update([...entries, entry]);
  }

  // The forecast hour's time is when that hour starts; the log records when it was checked.
  function logCurrentForecast() {
    if (!current) return;
    update([...entries, { ...current, reading: { ...current.reading, time: new Date().toISOString() } }]);
  }

  return (
    <main>
      <h1>Spray or Wait?</h1>

      <LocationForm
        initial={DEFAULT_LOCATION}
        loading={loading}
        onSubmit={loadForecast}
        onError={setError}
      />
      {error && <p className="error">{error}</p>}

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
        <p>{loading ? "Loading conditions…" : "Enter a location to get conditions."}</p>
      )}

      {forecast && <ForecastTable forecast={forecast} />}

      <details className="scenarios">
        <summary>Demo scenarios (simulated sensor readings at 5 ft and 30 ft)</summary>
        <div className="scenario-buttons">
          {SCENARIOS.map((s) => (
            <button key={s.id} onClick={() => runScenario(s)}>{s.label}</button>
          ))}
        </div>
      </details>

      <LogTable entries={entries} onClear={() => update([])} />

      <footer>
        Supports your decision. Always follow the pesticide label, on-site checks and regulations.
      </footer>
    </main>
  );
}
