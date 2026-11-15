import type { LogEntry } from "../types";
import { downloadCsv } from "./log";

export function LogTable({ entries, onClear }: { entries: LogEntry[]; onClear: () => void }) {
  return (
    <section className="log">
      <div className="log-head">
        <h2>Record</h2>
        <button onClick={() => downloadCsv(entries)} disabled={!entries.length}>Download CSV</button>
        <button onClick={onClear} disabled={!entries.length}>Clear</button>
      </div>
      {entries.length === 0 ? (
        <p>No readings recorded yet.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Time</th><th>Source</th><th>Status</th><th>Temp low/high</th><th>Wind low/high</th><th>Triggered by</th>
              </tr>
            </thead>
            <tbody>
              {[...entries].reverse().map(({ reading: r, verdict: v }, i) => (
                <tr key={r.time + i}>
                  <td>{new Date(r.time).toLocaleString()}</td>
                  <td>{r.source === "forecast" ? "Forecast" : "Simulated"}</td>
                  <td><span className={`pill ${v.status}`}>{v.status}</span></td>
                  <td>{r.lower.tempF}° / {r.upper.tempF}°F</td>
                  <td>{r.lower.windMph} / {r.upper.windMph} mph</td>
                  <td>{v.reasons.map((x) => x.rule).join(", ") || "none"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
