import { useId, useState, type ReactNode } from "react";
import { GLOSSARY } from "./glossary";
import "./explain.css";

// A small (i) button that opens a plain-language meaning for a term.
// useExplain returns the button and the panel separately, for layouts where
// the panel can't sit right after the button (e.g. next to a heading).
export function useExplain(key: string): { button: ReactNode; panel: ReactNode } {
  const id = useId();
  const [open, setOpen] = useState(false);
  const entry = GLOSSARY[key];
  if (!entry) return { button: null, panel: null };

  return {
    button: (
      <button
        type="button"
        className="explain-btn"
        aria-expanded={open}
        aria-controls={id}
        aria-label={`What does "${entry.term}" mean?`}
        onClick={() => setOpen((o) => !o)}
      >
        <span aria-hidden="true">i</span>
      </button>
    ),
    panel: open ? (
      <span id={id} className="explain-panel" role="note">
        <strong>{entry.term}.</strong> {entry.text}
      </span>
    ) : null,
  };
}

// Button and panel together, for inline use (e.g. at the end of a list item).
export function Explain({ term }: { term: string }) {
  const { button, panel } = useExplain(term);
  return <>{button}{panel}</>;
}
