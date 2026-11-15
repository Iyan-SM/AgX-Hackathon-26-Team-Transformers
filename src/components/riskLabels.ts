const LABELS: Record<string, string> = {
  inversion: "Temperature inversion",
  "wind-high": "Wind above limit",
  "wind-low": "Wind below guidance",
  "speed-shear": "Wind-speed change by height",
  "direction-shear": "Wind-direction change by height",
  "location-forecast-risk": "Location outlook risk",
};

export function riskLabel(rule: string): string {
  return LABELS[rule] ?? rule;
}
