import { useState } from "react";
import type { LogEntry } from "./types";
import { evaluate } from "./engine/evaluate";
import { SCENARIOS, type Scenario } from "./data/scenarios";
import { StatusCard } from "./components/StatusCard";
import { LogTable } from "./log/LogTable";
import { ForecastPanel } from "./log/ForecastPanel";
import { loadLog, saveLog } from "./log/log";

export default function App() {
  const [entries, setEntries] = useState<LogEntry[]>(loadLog);
  const current = entries[entries.length - 1];

  function update(next: LogEntry[]) {
    setEntries(next);
    saveLog(next);
  }

  function takeReading(s: Scenario) {
    const reading = { time: new Date().toISOString(), ...s.reading };
    update([...entries, { reading, verdict: evaluate(reading) }]);
  }

  return (
    <main>
      <h1>Spray or Wait?</h1>

      <div className="scenarios">
        {SCENARIOS.map((s) => (
          <button key={s.id} onClick={() => takeReading(s)}>{s.label}</button>
        ))}
      </div>

      {current ? (
        <StatusCard reading={current.reading} verdict={current.verdict} />
      ) : (
        <p>Pick a simulated condition to take a reading.</p>
      )}

      <LogTable entries={entries} onClear={() => update([])} />

      <ForecastPanel onLog={(entry) => update([...entries, entry])} />

      <footer>
        Supports your decision. Always follow the pesticide label, on-site checks and regulations.
      </footer>
    </main>
  );
}
