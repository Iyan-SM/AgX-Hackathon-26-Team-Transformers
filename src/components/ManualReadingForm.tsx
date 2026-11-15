import { useState } from "react";
import type { Reading } from "../types";

type FieldKey = "lowerTemp" | "lowerWind" | "lowerDir" | "upperTemp" | "upperWind" | "upperDir";
type Values = Record<FieldKey, string>;

const EMPTY: Values = {
  lowerTemp: "",
  lowerWind: "",
  lowerDir: "",
  upperTemp: "",
  upperWind: "",
  upperDir: "",
};

function NumericField({
  id,
  label,
  value,
  onChange,
  min,
  max,
  step,
  suffix,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  min?: number;
  max?: number;
  step: number;
  suffix: string;
  placeholder: string;
}) {
  return (
    <label htmlFor={id}>
      {label}
      <span className="input-with-unit">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          value={value}
          min={min}
          max={max}
          step={step}
          placeholder={placeholder}
          required
          onChange={(event) => onChange(event.target.value)}
        />
        <span>{suffix}</span>
      </span>
    </label>
  );
}

export function ManualReadingForm({ onAnalyze, locationReady }: { onAnalyze: (reading: Reading) => void; locationReady: boolean }) {
  const [values, setValues] = useState<Values>(EMPTY);
  const [error, setError] = useState("");

  function edit(key: FieldKey, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, Number(value)])) as Record<FieldKey, number>;
    if (Object.values(parsed).some((value) => !Number.isFinite(value))) {
      setError("Enter all six field readings before analyzing conditions.");
      return;
    }
    if (parsed.lowerWind < 0 || parsed.upperWind < 0) {
      setError("Wind speed cannot be negative.");
      return;
    }
    if ([parsed.lowerDir, parsed.upperDir].some((value) => value < 0 || value > 360)) {
      setError("Wind direction must be between 0° and 360°.");
      return;
    }
    setError("");
    onAnalyze({
      time: new Date().toISOString(),
      source: "manual",
      lower: {
        heightFt: 5,
        tempF: parsed.lowerTemp,
        windMph: parsed.lowerWind,
        windDirDeg: parsed.lowerDir,
      },
      upper: {
        heightFt: 30,
        tempF: parsed.upperTemp,
        windMph: parsed.upperWind,
        windDirDeg: parsed.upperDir,
      },
    });
  }

  return (
    <form className="reading-form" onSubmit={submit}>
      <div className="panel-heading">
        <div>
          <p className="section-kicker">STEP 2 · REQUIRED</p>
          <h2>Enter two-height readings</h2>
        </div>
        <p>Use measurements taken at the same time. Do not mix readings from different times.</p>
      </div>

      <div className="reading-levels">
        <fieldset>
          <legend><strong>5 ft</strong> · near the crop</legend>
          <NumericField id="lower-temp" label="Temperature" value={values.lowerTemp} onChange={(value) => edit("lowerTemp", value)} step={0.1} suffix="°F" placeholder="72.5" />
          <NumericField id="lower-wind" label="Wind speed" value={values.lowerWind} onChange={(value) => edit("lowerWind", value)} min={0} step={0.1} suffix="mph" placeholder="5.0" />
          <NumericField id="lower-dir" label="Wind from" value={values.lowerDir} onChange={(value) => edit("lowerDir", value)} min={0} max={360} step={1} suffix="°" placeholder="270" />
        </fieldset>
        <fieldset>
          <legend><strong>30 ft</strong> · above the canopy</legend>
          <NumericField id="upper-temp" label="Temperature" value={values.upperTemp} onChange={(value) => edit("upperTemp", value)} step={0.1} suffix="°F" placeholder="71.0" />
          <NumericField id="upper-wind" label="Wind speed" value={values.upperWind} onChange={(value) => edit("upperWind", value)} min={0} step={0.1} suffix="mph" placeholder="6.0" />
          <NumericField id="upper-dir" label="Wind from" value={values.upperDir} onChange={(value) => edit("upperDir", value)} min={0} max={360} step={1} suffix="°" placeholder="280" />
        </fieldset>
      </div>

      <p className="direction-help"><strong>Wind direction:</strong> 0° North · 90° East · 180° South · 270° West</p>

      {error && <p className="form-error" role="alert">{error}</p>}
      {!locationReady && <p className="step-blocker">Choose a location in Step 1 before getting the combined decision.</p>}
      <button className="primary-action" type="submit" disabled={!locationReady}>Get combined spray decision</button>
    </form>
  );
}
