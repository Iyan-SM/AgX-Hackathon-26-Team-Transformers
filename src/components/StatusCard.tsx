import type { Level, Reading, Status, Verdict } from "../types";
import { Explain, useExplain } from "../glossary/Explain";

const ICON: Record<Status, string> = { GO: "✓", CAUTION: "!", STOP: "✕" };
const DECISION: Record<Status, string> = {
  GO: "GO — SPRAY NOW",
  CAUTION: "WAIT — DO NOT SPRAY YET",
  STOP: "STOP — DO NOT SPRAY",
};
const ACTION: Record<Status, string> = {
  GO: "The entered readings did not trigger a drift warning. Complete your normal label and field checks before starting.",
  CAUTION: "Conditions need attention. Recheck the readings and wait for an acceptable field result.",
  STOP: "The entered readings triggered a stop condition. Wait for conditions to change, then check again.",
};

function compassDirection(degrees: number): string {
  const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return directions[Math.round(degrees / 45) % directions.length];
}

function LevelBox({ level, source }: { level: Level; source: Reading["source"] }) {
  const windAt = level.windHeightFt && level.windHeightFt !== level.heightFt ? ` (at ${level.windHeightFt} ft)` : "";
  return (
    <div className="level">
      <div className="height-label">
        <span className="sensor-dot" aria-hidden="true" />
        <strong>{level.heightFt} ft</strong>
        <span>{source === "forecast" ? "model" : source === "manual" ? "field" : "demo"}</span>
      </div>
      <div className="measurements">
        <div><span>Temperature</span><strong>{level.tempF}°F</strong></div>
        <div><span>Wind</span><strong>{level.windMph} mph{windAt && <small>{windAt}</small>}</strong></div>
        <div><span>From</span><strong>{compassDirection(level.windDirDeg)} <small>({level.windDirDeg}°)</small></strong></div>
      </div>
    </div>
  );
}

function sourceLabel(r: Reading, locationIncluded: boolean): string {
  if (locationIncluded && r.source !== "forecast") return r.source === "simulated" ? "Combined demo · simulated readings + location model" : "Combined check · on-site readings + location model";
  if (r.source === "manual") return "On-site field reading";
  if (r.source === "simulated") return "Simulated sensor reading";
  const hour = new Date(r.time).toLocaleString([], { weekday: "short", hour: "numeric" });
  const where = r.location?.place ? ` · ${r.location.place}` : "";
  return `Forecast model, ${hour}${where}`;
}

export function StatusCard({ reading, verdict, locationIncluded = false }: { reading: Reading; verdict: Verdict; locationIncluded?: boolean }) {
  const missed = verdict.groundOnlyStatus !== verdict.status;
  const locationOnlyRisk = verdict.reasons.length > 0 && verdict.reasons.every((reason) => reason.rule === "location-forecast-risk");
  const singleStation = useExplain("single-station");
  return (
    <section className="decision" aria-live="polite">
      <p className={`source ${reading.source}`}>{sourceLabel(reading, locationIncluded)}</p>
      <div className={`status ${verdict.status}`}>
        <div className="status-symbol" aria-hidden="true">{ICON[verdict.status]}</div>
        <div>
          <p className="section-kicker">SPRAY DECISION</p>
          <h2>{DECISION[verdict.status]}</h2>
          <p>{locationIncluded && verdict.status === "GO" ? "The orchard readings and current location outlook did not trigger a drift warning. Complete normal label checks before starting." : locationOnlyRisk ? "Do not spray yet. Nearby model conditions show risk; wait and verify orchard conditions again." : ACTION[verdict.status]}</p>
        </div>
      </div>

      <div className="decision-body">
        <div className="reason-panel">
          <p className="section-kicker">WHY THIS DECISION</p>
          {verdict.reasons.length === 0 ? (
            <p className="clear-message">{locationIncluded ? "No drift-risk conditions were detected in the two-height readings or current location outlook." : "No drift-risk conditions were detected at either height."}</p>
          ) : (
            <ul className="reasons">
              {verdict.reasons.map((r) => <li key={r.rule + r.message}>{r.message}<Explain term={r.rule} /></li>)}
            </ul>
          )}
        </div>

        <div className="sensor-panel">
          <div className="sensor-panel-heading">
            <div>
              <p className="section-kicker">TWO-HEIGHT VIEW</p>
              <h3>Conditions through the canopy</h3>
            </div>
            <time dateTime={reading.time}>{reading.source === "forecast" ? "Forecast for" : "Read at"} {new Date(reading.time).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time>
          </div>
          <div className="levels">
            <LevelBox level={reading.upper} source={reading.source} />
            <div className="height-connector" aria-hidden="true"><span>above canopy</span></div>
            <LevelBox level={reading.lower} source={reading.source} />
          </div>
        </div>

        <aside className={missed ? "compare missed" : "compare"}>
          <div className="kicker-row"><p className="section-kicker">SINGLE-STATION CHECK</p>{singleStation.button}</div>
          {singleStation.panel}
          <p>A ground-only station would say <span className={`pill ${verdict.groundOnlyStatus}`}>{verdict.groundOnlyStatus}</span>.</p>
          <strong>{missed ? locationOnlyRisk ? "The location outlook added risk that a ground-only check would miss." : "Your two-height view caught a risk above the trees." : "The combined check agrees with the ground station."}</strong>
        </aside>
      </div>
    </section>
  );
}
