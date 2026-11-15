import { useState } from "react";
import { loadInfo, saveInfo, type RecordInfo } from "../log/log";

const FIELDS: { key: keyof RecordInfo; label: string; placeholder: string }[] = [
  { key: "applicator", label: "Applicator", placeholder: "Name" },
  { key: "block", label: "Orchard block", placeholder: "Example: Block 4 almonds" },
  { key: "product", label: "Product", placeholder: "Pesticide product" },
];

export function ApplicationSetup() {
  const [info, setInfo] = useState<RecordInfo>(loadInfo);

  function edit(key: keyof RecordInfo, value: string) {
    const next = { ...info, [key]: value };
    setInfo(next);
    saveInfo(next);
  }

  return (
    <section className="setup-panel" aria-labelledby="setup-heading">
      <div className="panel-heading">
        <div>
          <p className="section-kicker">STEP 1</p>
          <h2 id="setup-heading">Identify this application</h2>
        </div>
        <p>Optional, but recommended for a complete spray record.</p>
      </div>
      <div className="setup-fields">
        {FIELDS.map((field) => (
          <label key={field.key}>
            {field.label}
            <input
              value={info[field.key]}
              placeholder={field.placeholder}
              onChange={(event) => edit(field.key, event.target.value)}
            />
          </label>
        ))}
      </div>
    </section>
  );
}
