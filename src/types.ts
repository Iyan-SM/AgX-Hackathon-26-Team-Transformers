// Shared contract between engine, UI and log. Tell the team before changing it.

export type Status = "GO" | "CAUTION" | "STOP";

export type Level = {
  heightFt: number;
  tempF: number;
  windMph: number;
  windDirDeg: number; // direction the wind comes from, 0-359
};

export type Reading = {
  time: string; // ISO timestamp
  lower: Level;
  upper: Level;
};

export type Reason = {
  rule: string; // short id, e.g. "inversion"
  severity: Status;
  message: string; // plain language, shown to the applicator
};

export type Verdict = {
  status: Status;
  reasons: Reason[];
  groundOnlyStatus: Status; // what a single ground-level station would say
};

export type LogEntry = { reading: Reading; verdict: Verdict };
