import type { Status } from "../types";
import { riskLabel } from "../components/riskLabels";
import type { LoggedEntry } from "./log";

type Period = { label: string; start: number; end: number };
type Counts = Record<Status, number> & { total: number };

const PERIODS: Period[] = [
  { label: "12 AM–6 AM", start: 0, end: 6 },
  { label: "6 AM–12 PM", start: 6, end: 12 },
  { label: "12 PM–6 PM", start: 12, end: 18 },
  { label: "6 PM–12 AM", start: 18, end: 24 },
];

const EMPTY = (): Counts => ({ GO: 0, CAUTION: 0, STOP: 0, total: 0 });
const outcomeLabel: Record<Status, string> = { GO: "GO", CAUTION: "WAIT", STOP: "STOP" };

function periodFor(hour: number): Period {
  return PERIODS.find((period) => hour >= period.start && hour < period.end) ?? PERIODS[0];
}

function byPeriod(entries: LoggedEntry[]): Map<string, Counts> {
  const results = new Map(PERIODS.map((period) => [period.label, EMPTY()]));
  for (const entry of entries) {
    const hour = new Date(entry.reading.time).getHours();
    const counts = results.get(periodFor(hour).label)!;
    counts[entry.verdict.status] += 1;
    counts.total += 1;
  }
  return results;
}

function mostFrequentRisk(entries: LoggedEntry[]): { label: string; count: number } | null {
  const counts = new Map<string, number>();
  for (const entry of entries) {
    for (const reason of entry.verdict.reasons) {
      counts.set(reason.rule, (counts.get(reason.rule) ?? 0) + 1);
    }
  }
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  return top ? { label: riskLabel(top[0]), count: top[1] } : null;
}

export function RecordInsights({ entries }: { entries: LoggedEntry[] }) {
  const periods = byPeriod(entries);
  const measured = [...periods.entries()].filter(([, counts]) => counts.total >= 2);
  const bestCandidate = [...measured].sort(([, a], [, b]) => (b.GO / b.total) - (a.GO / a.total) || b.total - a.total)[0];
  const best = bestCandidate && bestCandidate[1].GO / bestCandidate[1].total >= 0.5 ? bestCandidate : null;
  const risk = mostFrequentRisk(entries);

  return (
    <section className="record-insights" aria-labelledby="insights-heading">
      <div className="insights-heading">
        <div>
          <p className="section-kicker">YOUR RECORD PATTERNS</p>
          <h2 id="insights-heading">When your checks have looked safest</h2>
        </div>
        <p>Based on saved check times on this device. Use this to plan a recheck, not to replace fresh field readings.</p>
      </div>

      {entries.length < 3 ? (
        <p className="insights-empty">Save at least 3 checks across different times of day to begin identifying useful patterns.</p>
      ) : (
        <>
          <div className="insight-summary">
            <div>
              <span>Best documented period</span>
              <strong>{best ? best[0] : "No consistent GO pattern yet"}</strong>
              <small>{best ? `${best[1].GO} of ${best[1].total} saved checks were GO` : "Save more checks across times of day before relying on a trend"}</small>
            </div>
            <div>
              <span>Most frequent risk</span>
              <strong>{risk?.label ?? "None recorded"}</strong>
              <small>{risk ? `Appeared in ${risk.count} saved check${risk.count === 1 ? "" : "s"}` : "No risk triggers in saved checks"}</small>
            </div>
          </div>

          <div className="pattern-chart" role="img" aria-label="Saved spray-decision outcomes grouped by time of day">
            {PERIODS.map((period) => {
              const counts = periods.get(period.label)!;
              return (
                <div className="pattern-row" key={period.label}>
                  <span className="pattern-label">{period.label}</span>
                  {counts.total ? (
                    <div className="pattern-bar" aria-label={`${period.label}: ${counts.GO} go, ${counts.CAUTION} wait, ${counts.STOP} stop`}>
                      {(["GO", "CAUTION", "STOP"] as Status[]).map((status) => counts[status] > 0 && (
                        <span key={status} className={status} style={{ width: `${(counts[status] / counts.total) * 100}%` }}>
                          {counts[status] / counts.total >= 0.25 && outcomeLabel[status]}
                        </span>
                      ))}
                    </div>
                  ) : <span className="pattern-none">No saved checks</span>}
                  {counts.total > 0 && <span className="pattern-total">{counts.total} check{counts.total === 1 ? "" : "s"}</span>}
                </div>
              );
            })}
          </div>

          <p className="pattern-legend"><span className="GO" /> GO <span className="CAUTION" /> WAIT <span className="STOP" /> STOP</p>
        </>
      )}
    </section>
  );
}
