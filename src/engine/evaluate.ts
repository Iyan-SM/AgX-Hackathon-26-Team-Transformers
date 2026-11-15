import type { Level, Reading, Reason, Status, Verdict } from "../types";

// 3 and 10 mph come from the challenge prompt. The shear limits are starting
// guesses: check them against the UC ANR references.
export const LIMITS = {
  minWindMph: 3,
  maxWindMph: 10,
  speedShearMph: 5,
  dirShearDeg: 45,
  inversionMinF: 0, // how much warmer the upper level must be to count as an inversion
};

export type Limits = typeof LIMITS;

const RANK: Record<Status, number> = { GO: 0, CAUTION: 1, STOP: 2 };

function worst(reasons: Reason[]): Status {
  return reasons.reduce<Status>(
    (acc, r) => (RANK[r.severity] > RANK[acc] ? r.severity : acc),
    "GO",
  );
}

const windFt = (l: Level) => l.windHeightFt ?? l.heightFt;

// Smallest angle between two compass directions (350 and 10 are 20 apart).
export function dirDiff(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

function windReasons(level: Level, where: string, limits: Limits): Reason[] {
  if (level.windMph > limits.maxWindMph) {
    return [{
      rule: "wind-high",
      severity: "STOP",
      message: `Wind ${where} is ${level.windMph} mph, above the ${limits.maxWindMph} mph limit. Spray will blow off target.`,
    }];
  }
  if (level.windMph < limits.minWindMph) {
    return [{
      rule: "wind-low",
      severity: "CAUTION",
      message: `Wind ${where} is only ${level.windMph} mph. Very calm air can mean spray hangs and drifts unpredictably.`,
    }];
  }
  return [];
}

export function evaluate(reading: Reading, limits: Limits = LIMITS): Verdict {
  const { lower, upper } = reading;
  const groundReasons = windReasons(lower, `at ${windFt(lower)} ft`, limits);
  const reasons: Reason[] = [...groundReasons, ...windReasons(upper, `at ${windFt(upper)} ft`, limits)];

  if (upper.tempF - lower.tempF > limits.inversionMinF) {
    const diff = (upper.tempF - lower.tempF).toFixed(1);
    reasons.push({
      rule: "inversion",
      severity: "STOP",
      message: `Temperature inversion: it is ${diff}°F warmer at ${upper.heightFt} ft than at ${lower.heightFt} ft. Spray will be trapped near the ground and can drift sideways a long way.`,
    });
  }

  const speedGap = Math.abs(upper.windMph - lower.windMph);
  if (speedGap >= limits.speedShearMph) {
    reasons.push({
      rule: "speed-shear",
      severity: "CAUTION",
      message: `Wind speed differs by ${speedGap.toFixed(1)} mph between ${windFt(lower)} ft and ${windFt(upper)} ft. Conditions above the trees are not what you feel on the ground.`,
    });
  }

  // Direction is meaningless when either wind is nearly still.
  const dirGap = dirDiff(upper.windDirDeg, lower.windDirDeg);
  if (lower.windMph >= 1 && upper.windMph >= 1 && dirGap >= limits.dirShearDeg) {
    reasons.push({
      rule: "direction-shear",
      severity: "CAUTION",
      message: `Wind direction differs by ${Math.round(dirGap)}° between heights. Spray that rises above the canopy will travel a different way.`,
    });
  }

  return {
    status: worst(reasons),
    reasons,
    groundOnlyStatus: worst(groundReasons),
  };
}
