import type { LogEntry } from "../types";

// Extra spray-record details. Kept here (not in types.ts) so the log branch
// doesn't change the shared contract.
export type RecordInfo = { applicator: string; block: string; product: string };
export type LoggedEntry = LogEntry & { info?: RecordInfo; recordedAt?: string };

const LOG_KEY = "spray-or-wait-log";
const INFO_KEY = "spray-or-wait-record-info";
export const EMPTY_INFO: RecordInfo = { applicator: "", block: "", product: "" };

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage unavailable: everything still works for this page load
  }
}

export const loadLog = (): LoggedEntry[] =>
  // Entries saved before readings had a source were all simulated.
  read<LoggedEntry[]>(LOG_KEY, []).map((e) => ({ ...e, reading: { ...e.reading, source: e.reading.source ?? "simulated" } }));
export const saveLog = (entries: LoggedEntry[]): void => write(LOG_KEY, entries);
export const loadInfo = (): RecordInfo => ({ ...EMPTY_INFO, ...read<Partial<RecordInfo>>(INFO_KEY, {}) });
export const saveInfo = (info: RecordInfo): void => write(INFO_KEY, info);

// Stamps a new entry with the record details currently filled in.
export function withRecordInfo(entry: LogEntry): LoggedEntry {
  return { ...entry, info: loadInfo(), recordedAt: new Date().toISOString() };
}

function cell(value: string | number): string {
  const s = String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(entries: LoggedEntry[]): string {
  const header = [
    "recorded_at", "reading_time", "source", "lat", "lon", "place", "applicator", "block", "product",
    "status", "single_station_status",
    "lower_height_ft", "lower_temp_f", "lower_wind_mph", "lower_dir_deg",
    "upper_height_ft", "upper_temp_f", "upper_wind_mph", "upper_dir_deg",
    "triggers", "reasons",
  ].join(",");
  const rows = entries.map(({ reading: r, verdict: v, info, recordedAt }) =>
    [
      recordedAt ?? r.time, r.time, r.source, r.location?.lat ?? "", r.location?.lon ?? "", r.location?.place ?? "", info?.applicator ?? "", info?.block ?? "", info?.product ?? "",
      v.status, v.groundOnlyStatus,
      r.lower.heightFt, r.lower.tempF, r.lower.windMph, r.lower.windDirDeg,
      r.upper.heightFt, r.upper.tempF, r.upper.windMph, r.upper.windDirDeg,
      v.reasons.map((x) => x.rule).join("; "),
      v.reasons.map((x) => x.message).join(" | "),
    ].map(cell).join(","),
  );
  return [header, ...rows].join("\n");
}

export function downloadCsv(entries: LoggedEntry[]): void {
  // The BOM makes Excel read the file as UTF-8, so "°F" doesn't come out garbled.
  const url = URL.createObjectURL(new Blob(["﻿" + toCsv(entries)], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `spray-log-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
