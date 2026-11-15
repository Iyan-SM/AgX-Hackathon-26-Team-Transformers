import type { Forecast } from "../log/openMeteo";
import { riskLabel } from "./riskLabels";
import { locationText } from "../log/place";

const fmtHour = (iso: string) =>
  new Date(iso).toLocaleString([], { weekday: "short", hour: "numeric" });

const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export function ForecastTable({ forecast }: { forecast: Forecast }) {
  const next = forecast.windows[0];
  const rows = forecast.hours.slice(0, 24);
  const timeline = rows.slice(0, 12);
  const first = rows[0]?.reading;

  return (
    <section className="forecast" aria-labelledby="forecast-heading">
      <div className="forecast-heading">
        <div>
          <p className="section-kicker">MODEL-BASED PLANNING</p>
          <h2 id="forecast-heading">Upcoming conditions</h2>
        </div>
        <p title={`${forecast.location.lat.toFixed(4)}, ${forecast.location.lon.toFixed(4)}`}>
          Updated {fmtDateTime(forecast.fetchedAt)} · {locationText(forecast.location)}
        </p>
      </div>

      <div className={next ? "safe-window" : "safe-window unavailable"}>
        <span className="safe-window-label">NEXT POSSIBLE GO WINDOW</span>
        {next ? (
          <strong>{fmtHour(next.start)} – {fmtHour(next.end)} <small>{next.hours} hour{next.hours === 1 ? "" : "s"}</small></strong>
        ) : (
          <strong>No GO window in the next {forecast.hours.length} hours</strong>
        )}
        <p>Confirm conditions with on-site readings before spraying.</p>
      </div>

      <div className="timeline" aria-label="Next 12 forecast hours">
        {timeline.map(({ reading, verdict }) => (
          <div className={`timeline-hour ${verdict.status}`} key={reading.time}>
            <span>{new Date(reading.time).toLocaleTimeString([], { hour: "numeric" })}</span>
            <strong>{verdict.status}</strong>
          </div>
        ))}
      </div>

      <details className="forecast-details">
        <summary>View 24-hour model details</summary>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Hour</th><th>Status</th><th>Ground only</th>
                <th>Temp {first?.lower.heightFt}/{first?.upper.heightFt} ft</th>
                <th>Wind low/high</th><th>Triggered by</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ reading, verdict }) => (
                <tr key={reading.time}>
                  <td>{fmtHour(reading.time)}</td>
                  <td><span className={`pill ${verdict.status}`}>{verdict.status}</span></td>
                  <td><span className={`pill ${verdict.groundOnlyStatus}`}>{verdict.groundOnlyStatus}</span></td>
                  <td>{reading.lower.tempF}° / {reading.upper.tempF}°F</td>
                  <td>{reading.lower.windMph} / {reading.upper.windMph} mph</td>
                  <td>{verdict.reasons.map((reason) => riskLabel(reason.rule)).join(", ") || "None"}</td>
                </tr>
              ))}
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
