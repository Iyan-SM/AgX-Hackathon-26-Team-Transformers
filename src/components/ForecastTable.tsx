import type { Forecast } from "../log/openMeteo";
import { getLocationSignal } from "../engine/combine";
import { riskLabel } from "./riskLabels";
import { locationText } from "../log/place";
import { WindowReminder } from "../notify/WindowReminder";

const fmtHour = (iso: string) =>
  new Date(iso).toLocaleString([], { weekday: "short", hour: "numeric" });

const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

type Props = {
  forecast: Forecast;
  // "decision": shown under a field decision. "plan": the Plan ahead tab, no decision yet.
  mode?: "decision" | "plan";
  influencedDecision?: boolean;
};

export function ForecastTable({ forecast, mode = "decision", influencedDecision = false }: Props) {
  const planning = mode === "plan";
  const next = forecast.windows[0];
  const rows = forecast.hours.slice(0, 24);
  const timeline = rows.slice(0, 12);
  const first = rows[0]?.reading;
  const currentSignal = rows[0] ? getLocationSignal(rows[0]) : null;
  const currentRisk = currentSignal?.status !== "GO";

  return (
    <section className="forecast" aria-labelledby="forecast-heading">
      {!planning && <div className={currentRisk ? "forecast-signal risk" : "forecast-signal clear"} role="note">
        <div>
          <p className="section-kicker">LOCATION INPUT</p>
          <strong>{currentRisk ? "Model risk detected" : "Model outlook clear"}</strong>
          <span>{influencedDecision ? "This location signal changed the field result from GO to WAIT." : currentRisk ? "This supports a cautious decision; field measurements still control." : "No additional model risk was added to the field decision."}</span>
        </div>
      </div>}

      <div className="forecast-heading">
        <div>
          <p className="section-kicker">{planning ? "MODEL-BASED PLANNING" : "MODEL-BASED SUPPORT"}</p>
          <h2 id="forecast-heading">{planning ? "Upcoming conditions" : "Location outlook used in this decision"}</h2>
        </div>
        <p title={`${forecast.location.lat.toFixed(4)}, ${forecast.location.lon.toFixed(4)}`}>
          Updated {fmtDateTime(forecast.fetchedAt)} · {locationText(forecast.location)}
        </p>
      </div>

      <div className={next ? "safe-window" : "safe-window unavailable"}>
        <span className="safe-window-label">NEXT POSSIBLE FIELD-CHECK WINDOW</span>
        {next ? (
          <strong>{fmtHour(next.start)} – {fmtHour(next.end)} <small>{next.hours} hour{next.hours === 1 ? "" : "s"}</small></strong>
        ) : (
          <strong>No possible window in the next {forecast.hours.length} hours</strong>
        )}
        <p>Return at this time and use on-site 5 ft and 30 ft readings before spraying.</p>
        {next && <WindowReminder window={next} place={locationText(forecast.location)} />}
      </div>

      <div className="timeline" aria-label="Next 12 forecast hours">
        {timeline.map((hour) => {
          const signal = getLocationSignal(hour);
          return <div className={`timeline-hour ${signal.status === "GO" ? "GO" : "CAUTION"}`} key={hour.reading.time}>
            <span>{new Date(hour.reading.time).toLocaleTimeString([], { hour: "numeric" })}</span>
            <strong>{signal.status === "GO" ? "CLEAR" : "RISK"}</strong>
          </div>;
        })}
      </div>

      <details className="forecast-details">
        <summary>View 24-hour model details</summary>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Hour</th><th>Model signal</th><th>Lower level</th>
                <th>Temp {first?.lower.heightFt}/{first?.upper.heightFt} ft</th>
                <th>Wind low/high</th><th>Triggered by</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((hour) => {
                const { reading, verdict } = hour;
                const signal = getLocationSignal(hour);
                return <tr key={reading.time}>
                    <td>{fmtHour(reading.time)}</td>
                    <td><span className={`pill ${signal.status === "GO" ? "GO" : "CAUTION"}`}>{signal.status === "GO" ? "CLEAR" : "RISK"}</span></td>
                    <td><span className={`pill ${verdict.groundOnlyStatus === "GO" ? "GO" : "CAUTION"}`}>{verdict.groundOnlyStatus === "GO" ? "CLEAR" : "RISK"}</span></td>
                    <td>{reading.lower.tempF}° / {reading.upper.tempF}°F</td>
                    <td>{reading.lower.windMph} / {reading.upper.windMph} mph</td>
                    <td>{verdict.reasons.map((reason) => riskLabel(reason.rule)).join(", ") || "None"}</td>
                  </tr>;
              })}
            </tbody>
          </table>
        </div>
      </details>

      <p className="model-note">
        Planning estimate from Open-Meteo—not an on-site safety reading. It compares temperature at approximately 7 ft and 262 ft, with wind at approximately 33 ft and 262 ft. Orchard conditions may differ.
      </p>
    </section>
  );
}
