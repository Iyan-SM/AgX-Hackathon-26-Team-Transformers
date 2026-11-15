import { useState } from "react";
import type { LogEntry, Reading } from "./types";
import { evaluate } from "./engine/evaluate";
import { SCENARIOS, type Scenario } from "./data/scenarios";
import { ApplicationSetup } from "./components/ApplicationSetup";
import { ManualReadingForm } from "./components/ManualReadingForm";
import { StatusCard } from "./components/StatusCard";
import { LocationForm } from "./components/LocationForm";
import { ForecastTable } from "./components/ForecastTable";
import { RiskMap } from "./components/RiskMap";
import { LogTable } from "./log/LogTable";
import { loadLog, saveLog, withRecordInfo, type LoggedEntry } from "./log/log";
import { getForecast, type Forecast } from "./log/openMeteo";

const DEMO_LOCATION = { lat: 33.453, lon: -112.0715 };
type View = "check" | "plan" | "records";

const VIEW_COPY: Record<View, { eyebrow: string; title: string; description: string }> = {
  check: {
    eyebrow: "CHECK CONDITIONS NOW",
    title: "See the air your ground station misses.",
    description: "Compare on-site readings below and above the orchard canopy before you spray.",
  },
  plan: {
    eyebrow: "PLAN AHEAD",
    title: "Find a better spray window.",
    description: "Use forecast-model data to plan when to return, then confirm with on-site readings.",
  },
  records: {
    eyebrow: "SPRAY RECORDS",
    title: "Keep every decision traceable.",
    description: "Review the readings, application details, and rules behind each recorded decision.",
  },
};

export default function App() {
  const [view, setView] = useState<View>("check");
  const [entries, setEntries] = useState<LoggedEntry[]>(loadLog);
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lon: number } | null>(null);
  const [fieldResult, setFieldResult] = useState<{ id?: string; entry: LogEntry } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [savedReadingTime, setSavedReadingTime] = useState<string | null>(null);

  const copy = VIEW_COPY[view];

  function update(next: LoggedEntry[]) {
    setEntries(next);
    saveLog(next);
  }

  async function loadForecast(lat: number, lon: number) {
    setSelectedLocation({ lat, lon });
    setLoading(true);
    setError("");
    try {
      setForecast(await getForecast(lat, lon));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load the forecast.");
    } finally {
      setLoading(false);
    }
  }

  function analyzeReading(reading: Reading, id?: string) {
    setFieldResult({ id, entry: { reading, verdict: evaluate(reading) } });
    setSaveMessage("");
    setSavedReadingTime(null);
  }

  function runScenario(scenario: Scenario) {
    analyzeReading(
      { time: new Date().toISOString(), source: "simulated", ...scenario.reading },
      scenario.id,
    );
  }

  function saveDecision() {
    if (!fieldResult) return;
    if (savedReadingTime === fieldResult.entry.reading.time) return;
    update([...entries, withRecordInfo(fieldResult.entry)]);
    setSavedReadingTime(fieldResult.entry.reading.time);
    setSaveMessage("Decision saved to the spray record.");
  }

  function navigate(next: View) {
    setView(next);
    setError("");
    setSaveMessage("");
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
        <span className="mode">DECISION SUPPORT</span>
      </header>

      <nav className="work-nav" aria-label="Main sections">
        <button className={view === "check" ? "active" : ""} aria-current={view === "check" ? "page" : undefined} onClick={() => navigate("check")}>Check now</button>
        <button className={view === "plan" ? "active" : ""} aria-current={view === "plan" ? "page" : undefined} onClick={() => navigate("plan")}>Plan ahead</button>
        <button className={view === "records" ? "active" : ""} aria-current={view === "records" ? "page" : undefined} onClick={() => navigate("records")}>Records <span>{entries.length}</span></button>
      </nav>

      <section className="intro" aria-labelledby="view-heading">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h2 id="view-heading">{copy.title}</h2>
        <p>{copy.description}</p>
      </section>

      {view === "check" && (
        <div className="view-stack">
          <ApplicationSetup />
          <section className="reading-panel" aria-label="Field reading entry">
            <ManualReadingForm onAnalyze={(reading) => analyzeReading(reading)} />
          </section>

          <details className="demo-box">
            <summary>Hackathon demo scenarios</summary>
            <div className="demo-content">
              <div>
                <p className="section-kicker">SIMULATED DATA</p>
                <h2>Show how two heights catch hidden risk</h2>
                <p>These scenarios are clearly separated from on-site readings and are provided for repeatable demonstrations.</p>
              </div>
              <div className="scenarios">
                {SCENARIOS.map((scenario) => (
                  <button
                    className={fieldResult?.id === scenario.id ? "scenario active" : "scenario"}
                    key={scenario.id}
                    onClick={() => runScenario(scenario)}
                    aria-pressed={fieldResult?.id === scenario.id}
                  >
                    {scenario.label}
                  </button>
                ))}
              </div>
            </div>
          </details>

          {fieldResult ? (
            <>
              <StatusCard reading={fieldResult.entry.reading} verdict={fieldResult.entry.verdict} />
              <div className="decision-actions">
                <button
                  className="primary-action"
                  onClick={saveDecision}
                  disabled={savedReadingTime === fieldResult.entry.reading.time}
                >
                  {savedReadingTime === fieldResult.entry.reading.time ? "Saved to record" : "Save decision to record"}
                </button>
                <button className="secondary-action" onClick={() => navigate("plan")}>Plan a better window</button>
              </div>
              <p className="save-message" aria-live="polite">{saveMessage}</p>
            </>
          ) : (
            <section className="empty-state">
              <span aria-hidden="true">↑</span>
              <p>Enter both sensor heights or choose a demo scenario to generate a recommendation.</p>
            </section>
          )}
        </div>
      )}

      {view === "plan" && (
        <div className="view-stack">
          <section className="location-panel" aria-labelledby="location-heading">
            <div className="panel-heading">
              <div>
                <p className="section-kicker">FORECAST LOCATION</p>
                <h2 id="location-heading">Choose where to plan</h2>
              </div>
              <p>Forecasts help identify a possible window; they do not replace an on-site check.</p>
            </div>
            <LocationForm initial={DEMO_LOCATION} selected={selectedLocation} loading={loading} onSubmit={loadForecast} onError={setError} />
          </section>
          <RiskMap onPick={loadForecast} marker={forecast?.location ?? null} />
          {error && <p className="form-error" role="alert">{error}</p>}
          {loading && <section className="empty-state"><p>Loading forecast-model conditions…</p></section>}
          {!loading && forecast && <ForecastTable forecast={forecast} />}
          {!loading && !forecast && (
            <section className="empty-state">
              <span aria-hidden="true">⌖</span>
              <p>Use your location or the Davis demonstration location to view upcoming conditions.</p>
            </section>
          )}
        </div>
      )}

      {view === "records" && <LogTable entries={entries} onClear={() => update([])} />}

      <footer>
        Decision support only. Always follow the pesticide label, regulations, and on-site observations; no tool can guarantee zero drift.
      </footer>
    </main>
  );
}
