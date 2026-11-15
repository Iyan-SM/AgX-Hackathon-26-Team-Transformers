import type { Reading } from "../types";

export type Scenario = { id: string; label: string; reading: Omit<Reading, "time" | "source"> };

// Simulated readings. "hidden-inversion" is the demo: ground looks fine, tool says stop.
export const SCENARIOS: Scenario[] = [
  {
    id: "good",
    label: "Good afternoon",
    reading: {
      lower: { heightFt: 5, tempF: 78, windMph: 5, windDirDeg: 300 },
      upper: { heightFt: 30, tempF: 76, windMph: 7, windDirDeg: 310 },
    },
  },
  {
    id: "hidden-inversion",
    label: "Hidden inversion (dawn)",
    reading: {
      lower: { heightFt: 5, tempF: 52, windMph: 4, windDirDeg: 310 },
      upper: { heightFt: 30, tempF: 57, windMph: 6, windDirDeg: 320 },
    },
  },
  {
    id: "wind-shear",
    label: "Wind shear above canopy",
    reading: {
      lower: { heightFt: 5, tempF: 70, windMph: 4, windDirDeg: 290 },
      upper: { heightFt: 30, tempF: 68, windMph: 9.5, windDirDeg: 20 },
    },
  },
  {
    id: "windy",
    label: "Too windy",
    reading: {
      lower: { heightFt: 5, tempF: 82, windMph: 12, windDirDeg: 270 },
      upper: { heightFt: 30, tempF: 80, windMph: 15, windDirDeg: 275 },
    },
  },
];
