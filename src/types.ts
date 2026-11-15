// Shared contract between engine, UI and log. Tell the team before changing it.

export type Status = "GO" | "CAUTION" | "STOP";

export type Level = {
  heightFt: number; // height of the temperature reading (and the wind, unless windHeightFt is set)
  tempF: number;
  windMph: number;
  windDirDeg: number; // direction the wind comes from, 0-359
  windHeightFt?: number; // set when wind comes from a different height, e.g. model 10 m wind
};

// "forecast": Open-Meteo weather model. "manual": on-site readings entered by
// an applicator. "simulated": a clearly labeled demo scenario.
export type Source = "forecast" | "manual" | "simulated";

export type Reading = {
  time: string; // ISO timestamp
  source: Source;
  location?: { lat: number; lon: number; place?: string }; // place: approximate name, e.g. "Near Davis, California"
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
