import { useState } from "react";
import type { LogEntry } from "./types";
import { evaluate } from "./engine/evaluate";
import { SCENARIOS, type Scenario } from "./data/scenarios";
import { StatusCard } from "./components/StatusCard";
import { LogTable } from "./log/LogTable";
import { ForecastPanel } from "./log/ForecastPanel";
import { loadLog, saveLog, withRecordInfo } from "./log/log";

export default function App() {
  const [entries, setEntries] = useState<LogEntry[]>(loadLog);
  const [activeScenario, setActiveScenario] = useState<string | null>(null);
  const current = entries[entries.length - 1];

  function update(next: LogEntry[]) {
    setEntries(next);
    saveLog(next);
  }

  function takeReading(s: Scenario) {
    const reading = { time: new Date().toISOString(), ...s.reading };
    setActiveScenario(s.id);
    update([...entries, withRecordInfo({ reading, verdict: evaluate(reading) })]);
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
        <span className="mode">SIMULATED SENSORS</span>
      </header>

      <section className="intro" aria-labelledby="decision-heading">
        <p className="eyebrow">FIELD DECISION SUPPORT</p>
        <h2 id="decision-heading">See the air your ground station misses.</h2>
        <p>Compare conditions below and above the orchard canopy before you spray.</p>
      </section>

      <section className="scenario-panel" aria-labelledby="scenario-heading">
        <div>
          <p className="section-kicker">STEP 1</p>
          <h2 id="scenario-heading">Take a field reading</h2>
        </div>
        <div className="scenarios">
          {SCENARIOS.map((s) => (
            <button
              className={activeScenario === s.id ? "scenario active" : "scenario"}
              key={s.id}
              onClick={() => takeReading(s)}
              aria-pressed={activeScenario === s.id}
            >
              {s.label}
            </button>
          ))}
        </div>
      </section>

      {current ? (
        <StatusCard reading={current.reading} verdict={current.verdict} />
      ) : (
        <section className="empty-state">
          <span aria-hidden="true">↑</span>
          <p>Choose a field condition to see the spray recommendation.</p>
        </section>
      )}

      <LogTable entries={entries} onClear={() => update([])} />

      <ForecastPanel onLog={(entry) => update([...entries, entry])} />

      <footer>
        Supports your decision; it does not replace the pesticide label, on-site checks, or regulations.
      </footer>
    </main>
  );
}
