import { Fragment, useState } from "react";
import type { Level, Source, Status } from "../types";
import { riskLabel } from "../components/riskLabels";
import { Explain } from "../glossary/Explain";
import { downloadCsv, type LoggedEntry } from "./log";
import { locationText } from "./place";
import { RecordInsights } from "./RecordInsights";
import "./log.css";

type Filter = Status | "ALL";
const FILTERS: Filter[] = ["ALL", "STOP", "CAUTION", "GO"];
const LABEL: Record<Filter, string> = { ALL: "All", STOP: "Stop", CAUTION: "Caution", GO: "Go" };
const SOURCE_LABEL: Record<Source, string> = { manual: "Field", simulated: "Demo", forecast: "Forecast" };

function sourceLabel(source: Source, hasLocation: boolean): string {
  if (!hasLocation || source === "forecast") return SOURCE_LABEL[source];
  return `${SOURCE_LABEL[source]} + location`;
}

function levelText(l: Level): string {
  const windAt = l.windHeightFt && l.windHeightFt !== l.heightFt ? ` at ${l.windHeightFt} ft` : "";
  return `${l.heightFt} ft: ${l.tempF}°F, ${l.windMph} mph${windAt} from ${l.windDirDeg}°`;
}

export function LogTable({ entries, onClear }: { entries: LoggedEntry[]; onClear: () => void }) {
  const [filter, setFilter] = useState<Filter>("ALL");
  const [openId, setOpenId] = useState<string | null>(null);
  function clearAll() {
    if (confirm(`Delete all ${entries.length} records? This can't be undone. Download the CSV first if you need it.`)) {
      onClear();
    }
  }

  const count = (f: Filter) => (f === "ALL" ? entries.length : entries.filter((e) => e.verdict.status === f).length);
  const rows = entries
    .map((entry, i) => ({ entry, id: `${entry.reading.time}-${i}` }))
    .reverse()
    .filter(({ entry }) => filter === "ALL" || entry.verdict.status === filter);

  return (
    <section className="log">
      <div className="log-head">
        <h2>Spray record</h2>
        <button onClick={() => downloadCsv(entries)} disabled={!entries.length}>Download CSV</button>
        <button onClick={clearAll} disabled={!entries.length}>Clear</button>
      </div>

      <div className="filters" role="group" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <button key={f} aria-pressed={filter === f} className={filter === f ? "active" : ""} onClick={() => setFilter(f)}>
            {LABEL[f]} ({count(f)})
          </button>
        ))}
      </div>

      <RecordInsights entries={entries} />

      {rows.length === 0 ? (
        <p>{entries.length ? "No readings match this filter." : "No readings recorded yet."}</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Time</th><th>Source</th><th>Status</th><th>Single station</th><th>Temp low/high</th><th>Wind low/high</th><th>Block</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ entry: { reading: r, verdict: v, info: rec, recordedAt }, id }) => {
                const open = openId === id;
                const missed = v.groundOnlyStatus !== v.status;
                return (
                  <Fragment key={id}>
                    <tr className={open ? "record-row open" : "record-row"}>
                      <td data-label="Recorded">
                        <button className="row-toggle" aria-expanded={open} onClick={() => setOpenId(open ? null : id)}>
                          <span aria-hidden="true">{open ? "▾" : "▸"}</span> {new Date(recordedAt ?? r.time).toLocaleString()}
                        </button>
                      </td>
                      <td data-label="Source">{sourceLabel(r.source, Boolean(r.location))}</td>
                      <td data-label="Status"><span className={`pill ${v.status}`}>{v.status}</span></td>
                      <td data-label="Ground only">
                        <span className={`pill ${v.groundOnlyStatus}`}>{v.groundOnlyStatus}</span>
                        {missed && <span className="missed-flag" title="A single ground station would have missed this"> missed</span>}
                      </td>
                      <td data-label="Temperature">{r.lower.tempF}° / {r.upper.tempF}°F</td>
                      <td data-label="Wind">{r.lower.windMph} / {r.upper.windMph} mph</td>
                      <td data-label="Block">{rec?.block || "—"}</td>
                    </tr>
                    {open && (
                      <tr className="detail">
                        <td colSpan={7}>
                          {v.reasons.length ? (
                            <ul>{v.reasons.map((x) => {
                              // Some messages already start with the label ("Temperature inversion: ..."); don't say it twice.
                              const label = riskLabel(x.rule);
                              const text = x.message.startsWith(label) ? x.message.slice(label.length).replace(/^[:\s]+/, "") : x.message;
                              return <li key={x.rule}><strong>{label}:</strong> {text}<Explain term={x.rule} /></li>;
                            })}</ul>
                          ) : (
                            <p>No drift-risk conditions detected.</p>
                          )}
                          <p>Upper {levelText(r.upper)}<br />Lower {levelText(r.lower)}</p>
                          <p>
                            Applicator: {rec?.applicator || "—"} · Product: {rec?.product || "—"}
                          </p>
                          {r.location && <p>Location used: {r.location.lat.toFixed(4)}, {r.location.lon.toFixed(4)}</p>}
                          {r.source === "forecast" && <p>Forecast hour: {new Date(r.time).toLocaleString()}</p>}
                          {r.location && <p>Location: {locationText(r.location)}</p>}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
