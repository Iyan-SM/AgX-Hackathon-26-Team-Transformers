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
    <details className="setup-panel">
      <summary>
        <div>
          <strong>Add record details <span>(optional)</span></strong>
          <small>Applicator, orchard block, and pesticide product</small>
        </div>
      </summary>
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
      <p className="setup-note">These details are saved locally with each new spray record.</p>
    </details>
  );
}
