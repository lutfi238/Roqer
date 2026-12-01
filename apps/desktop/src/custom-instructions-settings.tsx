import { useEffect, useId, useState } from "react";

import { MAX_PROJECT_INSTRUCTIONS_CHARS, normalizeProjectInstructions } from "../shared/project-instructions";
import { getDefaultAgentInstructions } from "./platform";
import { SettingsGroup } from "./settings-parts";

function normalizedDraft(text: string): string | null {
  return text.trim() === "" ? "" : normalizeProjectInstructions(text);
}

export function CustomInstructionsSettings({ value, onSave, onDirtyChange }: {
  value: string;
  onSave: (value: string) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState(value);
  const [applied, setApplied] = useState(false);
  const [defaults, setDefaults] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    void getDefaultAgentInstructions().then(
      (text) => { if (!cancelled) setDefaults(text); },
      () => { if (!cancelled) setDefaults(null); },
    );
    return () => { cancelled = true; };
  }, []);

  const length = draft.trim().length;
  const next = normalizedDraft(draft);
  const problem = length > MAX_PROJECT_INSTRUCTIONS_CHARS
    ? `Use at most ${MAX_PROJECT_INSTRUCTIONS_CHARS.toLocaleString()} characters.`
    : next === null ? "Remove unsupported control characters." : null;
  const dirty = next === null || next !== value;

  const edit = (text: string) => {
    setDraft(text);
    setApplied(false);
    onDirtyChange(normalizedDraft(text) !== value);
  };

  return <>
    <SettingsGroup title="Built-in Roqer instructions">
      <details className="custom-instructions-reference">
        <summary>View read-only instructions</summary>
        {defaults === undefined
          ? <p className="custom-message note" role="status">Loading built-in instructions…</p>
          : defaults === null
            ? <p className="custom-message error" role="status">Built-in instructions are unavailable in this window.</p>
            : <pre tabIndex={0} aria-label="Built-in Roqer instructions">{defaults}</pre>}
      </details>
    </SettingsGroup>
    <SettingsGroup title="Your instructions">
      <form className="custom-instructions-editor" onSubmit={(event) => {
        event.preventDefault();
        if (!dirty || next === null) return;
        onSave(next);
        setDraft(next);
        onDirtyChange(false);
        setApplied(true);
      }}>
        <label className="settings-field custom-instructions-field">
          <span>Instructions for Roqer</span>
          <textarea
            value={draft}
            onChange={(event) => edit(event.target.value)}
            aria-describedby={id}
            aria-invalid={problem !== null || undefined}
            rows={7}
            placeholder="Example: Use roblox_studio for place changes and image for decals. Use external MCP tools only when I name the server."
          />
        </label>
        <div className="custom-instructions-footer">
          <div className="custom-instructions-feedback">
            <span id={id} className={problem === null ? undefined : "custom-message error"}>
              {length.toLocaleString()} / {MAX_PROJECT_INSTRUCTIONS_CHARS.toLocaleString()} characters
            </span>
            {problem !== null && <p className="custom-message error" role="status">{problem}</p>}
            {applied && !dirty && <p className="custom-message ok" role="status">
              {value === "" ? "Custom instructions cleared." : "Applied to new runs."}
            </p>}
          </div>
          <div className="settings-actions">
            <button type="button" className="small-button" disabled={!dirty} onClick={() => edit(value)}>Cancel</button>
            <button type="submit" className="small-button primary" disabled={!dirty || next === null}>Save</button>
          </div>
        </div>
      </form>
    </SettingsGroup>
  </>;
}
