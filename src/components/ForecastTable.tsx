import type { Forecast } from "../log/openMeteo";

const fmtTime = (iso: string) =>
  new Date(iso).toLocaleString([], { weekday: "short", hour: "numeric" });

export function ForecastTable({ forecast }: { forecast: Forecast }) {
  const next = forecast.windows[0];
  const rows = forecast.hours.slice(0, 24);
  const first = rows[0]?.reading;

  return (
    <section className="forecast">
      <h2>Next 24 hours</h2>

      <p className="window">
        {next ? (
          <>Next safe window: <strong>{fmtTime(next.start)} – {fmtTime(next.end)}</strong> ({next.hours} h).</>
        ) : (
          <>No safe window in the next {forecast.hours.length} hours.</>
        )}
      </p>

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
            {rows.map(({ reading: r, verdict: v }) => (
              <tr key={r.time}>
                <td>{fmtTime(r.time)}</td>
                <td><span className={`pill ${v.status}`}>{v.status}</span></td>
                <td><span className={`pill ${v.groundOnlyStatus}`}>{v.groundOnlyStatus}</span></td>
                <td>{r.lower.tempF}° / {r.upper.tempF}°F</td>
                <td>{r.lower.windMph} / {r.upper.windMph} mph</td>
                <td>{v.reasons.map((x) => x.rule).join(", ") || "none"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="forecast-note">
        Weather-model forecast from Open-Meteo: temperature at 2 m (7 ft) and 80 m (262 ft),
        wind at 10 m (33 ft) and 80 m. Inversions count only when the upper level is at least
        1°F warmer. Model data can miss conditions at your field, so confirm with an
        on-site reading before spraying.
      </p>
    </section>
  );
}
