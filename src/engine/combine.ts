import type { LogEntry, Reason, Verdict } from "../types";

const MODEL_RISK: Record<string, string> = {
  "wind-high": "strong model wind",
  "wind-low": "very calm model wind",
};

export type CombinedResult = {
  verdict: Verdict;
  forecastInfluenced: boolean;
  forecastStatus: Verdict["status"];
};

export function getLocationSignal(forecastHour: LogEntry): { status: Verdict["status"]; risks: string[] } {
  const lowerWindHeight = forecastHour.reading.lower.windHeightFt ?? forecastHour.reading.lower.heightFt;
  const lowerWindReasons = forecastHour.verdict.reasons.filter(
    (reason) => (reason.rule === "wind-high" || reason.rule === "wind-low") && reason.message.includes(`at ${lowerWindHeight} ft`),
  );
  return {
    status: forecastHour.verdict.groundOnlyStatus,
    risks: [...new Set(lowerWindReasons.map((reason) => MODEL_RISK[reason.rule] ?? "model-based wind risk"))],
  };
}

// Forecast model heights do not match orchard sensor heights, so forecast risk
// is a conservative WAIT signal. It can never turn a field WAIT/STOP into GO.
export function combineWithForecast(fieldVerdict: Verdict, forecastHour: LogEntry): CombinedResult {
  const signal = getLocationSignal(forecastHour);
  const forecastStatus = signal.status;
  if (forecastStatus === "GO") {
    return { verdict: fieldVerdict, forecastInfluenced: false, forecastStatus };
  }

  const locationReason: Reason = {
    rule: "location-forecast-risk",
    severity: "CAUTION",
    message: `The location outlook shows ${signal.risks.join(" and ")} near canopy height during this hour. Treat this as a reason to wait and verify orchard conditions.`,
  };
  const forecastInfluenced = fieldVerdict.status === "GO";

  return {
    verdict: {
      ...fieldVerdict,
      status: forecastInfluenced ? "CAUTION" : fieldVerdict.status,
      reasons: [...fieldVerdict.reasons, locationReason],
    },
    forecastInfluenced,
    forecastStatus,
  };
}
