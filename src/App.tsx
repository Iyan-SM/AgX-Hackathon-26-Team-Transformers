import { useEffect, useRef, useState } from "react";
import type { LogEntry, Reading } from "./types";
import { evaluate } from "./engine/evaluate";
import { combineWithForecast } from "./engine/combine";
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
import { locationText } from "./log/place";

const DEMO_LOCATION = { lat: 33.453, lon: -112.0715 }; // Phoenix, so it shows on the Arizona map
type View = "check" | "plan" | "records";

const VIEW_COPY: Record<View, { eyebrow: string; title: string; description: string }> = {
  check: {
    eyebrow: "COMBINED ORCHARD CHECK · SPRAY NOW OR WAIT",
    title: "One decision from field and forecast.",
    description: "Choose the orchard location, then enter readings from 5 ft and 30 ft. We combine both signals into one clear action.",
  },
  plan: {
    eyebrow: "PLAN AHEAD",
    title: "Find a better spray window.",
    description: "Use forecast-model data and the statewide map to plan when and where to spray, then confirm with on-site readings.",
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
  const [forecastInfluenced, setForecastInfluenced] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [savedReadingTime, setSavedReadingTime] = useState<string | null>(null);
  const decisionRef = useRef<HTMLDivElement>(null);

  const copy = VIEW_COPY[view];

  useEffect(() => {
    if (!fieldResult) return;
    requestAnimationFrame(() => {
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      decisionRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      decisionRef.current?.focus({ preventScroll: true });
    });
  }, [fieldResult]);

  function update(next: LoggedEntry[]) {
    setEntries(next);
    saveLog(next);
  }

  async function loadForecast(lat: number, lon: number) {
    setSelectedLocation({ lat, lon });
    setLoading(true);
    setError("");
    setForecast(null);
    setFieldResult(null);
    setForecastInfluenced(false);
    try {
      setForecast(await getForecast(lat, lon));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load the forecast.");
    } finally {
      setLoading(false);
    }
  }

  function analyzeReading(reading: Reading, id?: string) {
    const forecastHour = forecast?.hours[0];
    if (!forecast || !forecastHour) {
      setError("Choose a location and load its weather outlook before getting a decision.");
      return;
    }
    const locatedReading = { ...reading, location: forecast.location };
    const combined = combineWithForecast(evaluate(locatedReading), forecastHour);
    setFieldResult({ id, entry: { reading: locatedReading, verdict: combined.verdict } });
    setForecastInfluenced(combined.forecastInfluenced);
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
        <button className={view === "check" ? "active" : ""} aria-current={view === "check" ? "page" : undefined} onClick={() => navigate("check")}>Field check</button>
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
          <section className="location-panel" aria-labelledby="location-heading">
            <div className="panel-heading">
              <div>
                <p className="section-kicker">STEP 1 · REQUIRED</p>
                <h2 id="location-heading">Choose the orchard location</h2>
              </div>
              <p>The location outlook adds nearby model conditions and upcoming changes to the field decision.</p>
            </div>
            <LocationForm initial={DEMO_LOCATION} selected={selectedLocation} loading={loading} onSubmit={loadForecast} onError={setError} />
            {loading && <p className="location-status" role="status">Loading location outlook…</p>}
            {!loading && forecast && (
              <p className="location-status ready"><strong>Location ready</strong> · {locationText(forecast.location)} · Model updated {new Date(forecast.fetchedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</p>
            )}
          </section>
          {error && <p className="form-error" role="alert">{error}</p>}

          <section className="reading-panel" aria-label="Field reading entry">
            <ManualReadingForm locationReady={Boolean(forecast)} onAnalyze={(reading) => analyzeReading(reading)} />
          </section>

          <ApplicationSetup />

          <details className="demo-box">
            <summary>No sensors available? Use hackathon demo data</summary>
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
                    disabled={!forecast}
                  >
                    {scenario.label}
                  </button>
                ))}
              </div>
            </div>
          </details>

          {fieldResult && (
            <div className="decision-result" ref={decisionRef} tabIndex={-1} aria-label="Spray decision result">
              <StatusCard reading={fieldResult.entry.reading} verdict={fieldResult.entry.verdict} locationIncluded />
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
              {forecast && <ForecastTable forecast={forecast} influencedDecision={forecastInfluenced} />}
            </div>
          )}
        </div>
      )}

      {view === "plan" && (
        <div className="view-stack">
          <section className="location-panel" aria-labelledby="plan-location-heading">
            <div className="panel-heading">
              <div>
                <p className="section-kicker">FORECAST LOCATION</p>
                <h2 id="plan-location-heading">Choose where to plan</h2>
              </div>
              <p>Forecasts help identify a possible window; they do not replace an on-site check.</p>
            </div>
            <LocationForm initial={DEMO_LOCATION} selected={selectedLocation} loading={loading} onSubmit={loadForecast} onError={setError} />
          </section>
          <RiskMap onPick={loadForecast} marker={forecast?.location ?? selectedLocation} />
          {error && <p className="form-error" role="alert">{error}</p>}
          {loading && <section className="empty-state"><p>Loading forecast-model conditions…</p></section>}
          {!loading && forecast && <ForecastTable forecast={forecast} mode="plan" />}
          {!loading && !forecast && (
            <section className="empty-state">
              <span aria-hidden="true">⌖</span>
              <p>Use your location, the Phoenix demo location, or tap the map to view upcoming conditions.</p>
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
