import type { LogEntry } from "../types";

const KEY = "spray-or-wait-log";

export function loadLog(): LogEntry[] {
  try {
    const raw: LogEntry[] = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    // Entries saved before readings had a source were all simulated.
    return raw.map((e) => ({ ...e, reading: { ...e.reading, source: e.reading.source ?? "simulated" } }));
  } catch {
    return [];
  }
}

export function saveLog(entries: LogEntry[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries));
  } catch {
    // storage unavailable: the log still works for this page load
  }
}

export function toCsv(entries: LogEntry[]): string {
  const header =
    "time,source,lat,lon,status,ground_only_status,lower_temp_f,upper_temp_f,lower_wind_mph,upper_wind_mph,lower_dir_deg,upper_dir_deg,triggers";
  const rows = entries.map(({ reading: r, verdict: v }) =>
    [
      r.time, r.source, r.location?.lat ?? "", r.location?.lon ?? "", v.status, v.groundOnlyStatus,
      r.lower.tempF, r.upper.tempF, r.lower.windMph, r.upper.windMph,
      r.lower.windDirDeg, r.upper.windDirDeg,
      `"${v.reasons.map((x) => x.rule).join("; ")}"`,
    ].join(","),
  );
  return [header, ...rows].join("\n");
}

export function downloadCsv(entries: LogEntry[]): void {
  const url = URL.createObjectURL(new Blob([toCsv(entries)], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "spray-log.csv";
  a.click();
  URL.revokeObjectURL(url);
}
