// Plain-language meanings for the terms the app uses. Keys match the rule ids
// from engine/evaluate.ts and engine/combine.ts, plus a few UI terms.
export type GlossaryEntry = { term: string; text: string };

export const GLOSSARY: Record<string, GlossaryEntry> = {
  inversion: {
    term: "Temperature inversion",
    text: "Normally air gets cooler as you go up. In an inversion, warm air sits on top like a lid, so spray can't rise and mix away. It hangs low and can drift sideways a long way.",
  },
  "speed-shear": {
    term: "Wind shear (speed)",
    text: "The wind is much faster or slower above the trees than near the ground. What you feel at ground level isn't what the spray meets once it rises.",
  },
  "direction-shear": {
    term: "Wind shear (direction)",
    text: "The wind blows a different way above the trees, so spray that rises can be carried somewhere you didn't expect, like a neighbor's field.",
  },
  "wind-high": {
    term: "Wind above limit",
    text: "Above about 10 mph, droplets get blown past the target. Your pesticide label may set a different limit, and the label always wins.",
  },
  "wind-low": {
    term: "Wind below guidance",
    text: "Below about 3 mph the air often isn't mixing, a common sign of an inversion, so fine droplets can hang and drift unpredictably. Check the label's limits.",
  },
  "location-forecast-risk": {
    term: "Location outlook",
    text: "A weather-model forecast for this area, not your orchard sensors. It can never make a risky field reading look safe, but it can add a reason to wait.",
  },
  "single-station": {
    term: "Single-station check",
    text: "What a normal weather station measuring only near the ground would conclude. When it says GO but this tool says STOP, the risk is hiding above the trees.",
  },
};
