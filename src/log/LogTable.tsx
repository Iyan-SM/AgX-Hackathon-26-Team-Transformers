import { Fragment, useState } from "react";
import type { Level, Status } from "../types";
import { downloadCsv, loadInfo, saveInfo, type LoggedEntry, type RecordInfo } from "./log";
import "./log.css";

type Filter = Status | "ALL";
const FILTERS: Filter[] = ["ALL", "STOP", "CAUTION", "GO"];
const LABEL: Record<Filter, string> = { ALL: "All", STOP: "Stop", CAUTION: "Caution", GO: "Go" };
const FIELDS: { key: keyof RecordInfo; label: string; placeholder: string }[] = [
  { key: "applicator", label: "Applicator", placeholder: "Name" },
  { key: "block", label: "Orchard block", placeholder: "e.g. Block 4 almonds" },
  { key: "product", label: "Product", placeholder: "Pesticide name" },
];

function levelText(l: Level): string {
  return `${l.heightFt} ft: ${l.tempF}°F, ${l.windMph} mph from ${l.windDirDeg}°`;
}

export function LogTable({ entries, onClear }: { entries: LoggedEntry[]; onClear: () => void }) {
  const [filter, setFilter] = useState<Filter>("ALL");
  const [openId, setOpenId] = useState<string | null>(null);
  const [info, setInfo] = useState<RecordInfo>(loadInfo);

  function editInfo(key: keyof RecordInfo, value: string) {
    const next = { ...info, [key]: value };
    setInfo(next);
    saveInfo(next);
  }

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

      <fieldset className="record-info">
        <legend>Added to each new reading</legend>
        {FIELDS.map((f) => (
          <label key={f.key}>
            {f.label}
            <input value={info[f.key]} placeholder={f.placeholder} onChange={(e) => editInfo(f.key, e.target.value)} />
          </label>
        ))}
      </fieldset>

      <div className="filters" role="group" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <button key={f} aria-pressed={filter === f} className={filter === f ? "active" : ""} onClick={() => setFilter(f)}>
            {LABEL[f]} ({count(f)})
          </button>
        ))}
      </div>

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
              {rows.map(({ entry: { reading: r, verdict: v, info: rec }, id }) => {
                const open = openId === id;
                const missed = v.groundOnlyStatus !== v.status;
                return (
                  <Fragment key={id}>
                    <tr className={open ? "open" : ""}>
                      <td>
                        <button className="row-toggle" aria-expanded={open} onClick={() => setOpenId(open ? null : id)}>
                          <span aria-hidden="true">{open ? "▾" : "▸"}</span> {new Date(r.time).toLocaleString()}
                        </button>
                      </td>
                      <td>{r.source === "forecast" ? "Forecast" : "Simulated"}</td>
                      <td><span className={`pill ${v.status}`}>{v.status}</span></td>
                      <td>
                        <span className={`pill ${v.groundOnlyStatus}`}>{v.groundOnlyStatus}</span>
                        {missed && <span className="missed-flag" title="A single ground station would have missed this"> missed</span>}
                      </td>
                      <td>{r.lower.tempF}° / {r.upper.tempF}°F</td>
                      <td>{r.lower.windMph} / {r.upper.windMph} mph</td>
                      <td>{rec?.block || "—"}</td>
                    </tr>
                    {open && (
                      <tr className="detail">
                        <td colSpan={7}>
                          {v.reasons.length ? (
                            <ul>{v.reasons.map((x) => <li key={x.rule}><strong>{x.severity}:</strong> {x.message}</li>)}</ul>
                          ) : (
                            <p>No drift-risk conditions detected.</p>
                          )}
                          <p>Upper {levelText(r.upper)}<br />Lower {levelText(r.lower)}</p>
                          <p>
                            Applicator: {rec?.applicator || "—"} · Product: {rec?.product || "—"}
                          </p>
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
