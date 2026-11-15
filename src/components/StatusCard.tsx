import type { Level, Reading, Status, Verdict } from "../types";

const ICON: Record<Status, string> = { GO: "✓", CAUTION: "!", STOP: "✕" };
const WORD: Record<Status, string> = { GO: "Go", CAUTION: "Caution", STOP: "Stop" };

function LevelBox({ level }: { level: Level }) {
  const windAt = level.windHeightFt && level.windHeightFt !== level.heightFt ? ` (at ${level.windHeightFt} ft)` : "";
  return (
    <div className="level">
      <strong>{level.heightFt} ft</strong>
      <span>{level.tempF}°F</span>
      <span>{level.windMph} mph from {level.windDirDeg}°{windAt}</span>
    </div>
  );
}

function sourceLabel(r: Reading): string {
  if (r.source === "simulated") return "Simulated scenario";
  const hour = new Date(r.time).toLocaleString([], { weekday: "short", hour: "numeric" });
  return `Forecast model, ${hour}`;
}

export function StatusCard({ reading, verdict }: { reading: Reading; verdict: Verdict }) {
  const missed = verdict.groundOnlyStatus !== verdict.status;
  return (
    <section>
      <p className={`source ${reading.source}`}>{sourceLabel(reading)}</p>

      <div className={`status ${verdict.status}`}>
        <span className="icon" aria-hidden="true">{ICON[verdict.status]}</span>
        <span>{WORD[verdict.status]}</span>
      </div>

      {verdict.reasons.length === 0 ? (
        <p>No drift-risk conditions detected at either height.</p>
      ) : (
        <ul className="reasons">
          {verdict.reasons.map((r) => <li key={r.rule + r.message}>{r.message}</li>)}
        </ul>
      )}

      <div className="levels">
        <LevelBox level={reading.upper} />
        <LevelBox level={reading.lower} />
      </div>

      <p className={missed ? "compare missed" : "compare"}>
        A single ground station would say:{" "}
        <span className={`pill ${verdict.groundOnlyStatus}`}>{verdict.groundOnlyStatus}</span>
        {missed && " — it cannot see what is happening above the trees."}
      </p>
    </section>
  );
}
