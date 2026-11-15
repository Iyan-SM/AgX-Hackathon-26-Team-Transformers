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
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  min?: number;
  max?: number;
  step: number;
  suffix: string;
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
          required
          onChange={(event) => onChange(event.target.value)}
        />
        <span>{suffix}</span>
      </span>
    </label>
  );
}

export function ManualReadingForm({ onAnalyze }: { onAnalyze: (reading: Reading) => void }) {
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
          <p className="section-kicker">STEP 2</p>
          <h2>Enter field readings</h2>
        </div>
        <p>Use readings taken at the same time at approximately 5 ft and 30 ft.</p>
      </div>

      <div className="reading-levels">
        <fieldset>
          <legend><strong>5 ft</strong> · lower sensor</legend>
          <NumericField id="lower-temp" label="Temperature" value={values.lowerTemp} onChange={(value) => edit("lowerTemp", value)} step={0.1} suffix="°F" />
          <NumericField id="lower-wind" label="Wind speed" value={values.lowerWind} onChange={(value) => edit("lowerWind", value)} min={0} step={0.1} suffix="mph" />
          <NumericField id="lower-dir" label="Wind from" value={values.lowerDir} onChange={(value) => edit("lowerDir", value)} min={0} max={360} step={1} suffix="°" />
        </fieldset>
        <fieldset>
          <legend><strong>30 ft</strong> · upper sensor</legend>
          <NumericField id="upper-temp" label="Temperature" value={values.upperTemp} onChange={(value) => edit("upperTemp", value)} step={0.1} suffix="°F" />
          <NumericField id="upper-wind" label="Wind speed" value={values.upperWind} onChange={(value) => edit("upperWind", value)} min={0} step={0.1} suffix="mph" />
          <NumericField id="upper-dir" label="Wind from" value={values.upperDir} onChange={(value) => edit("upperDir", value)} min={0} max={360} step={1} suffix="°" />
        </fieldset>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="primary-action" type="submit">Analyze field conditions</button>
    </form>
  );
}
