// The editor of a version's wording (F-022 FR-015, UI-04): "New version" starts a Draft, "Edit draft" changes the open one. Title, type and
// wording must be filled in; an empty one is named beside it and the first takes focus. A refusal that names a field is shown there, any
// other above the buttons, and what the user typed is never lost. A restart of a position that was never approved opens empty: nothing from
// the discarded Draft is filled in (DEC-F022-13).
import { useId, useRef, useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { ModalCard } from "../../shared/theme-components/ModalCard";
import { SelectField, TextArea, TextInput, type Choice } from "../../shared/theme-components/form-fields";
import { FormProblem } from "../register/register-form-parts";
import { MOST_TITLE, MOST_WORDING, versionChangeOf, versionFieldProblems, type VersionField, type VersionValues } from "./approval-input";
import { useLibraryClient } from "./library-session";
import { typeWordsOf } from "./LibraryPage";
import { APPROVAL_WORDS, libraryProblemMessage } from "./library-messages";
import type { PositionTypeCode, PositionView } from "./library-types";
import { useLibraryWrite } from "./useLibraryWrite";
import "../register/register.css";

const LABELS: Record<VersionField, string> = { title: "Title", positionType: "Type", wording: "Wording" };
const TYPE_CHOICES: readonly Choice[] = (["position-statement", "key-message", "template", "question-handling-note"] as const)
  .map((value) => ({ value, label: typeWordsOf(value) }));

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/** What the editor starts with: the open Draft's own content, else the approved version's, else nothing. */
export function startingValuesOf(position: PositionView, mode: "new" | "edit"): VersionValues {
  const draft = position.openDraft;
  if (mode === "edit" && draft !== undefined) return { title: draft.title, positionType: draft.positionType, wording: draft.wording };
  const approved = position.currentApproved;
  if (mode === "new" && approved != null) return { title: approved.title, positionType: position.positionType, wording: approved.wording };
  return { title: "", positionType: "", wording: "" };
}

export function VersionEditor({ position, mode, onSaved, onClose }: {
  position: PositionView; mode: "new" | "edit"; onSaved: (position: PositionView) => void; onClose: () => void;
}) {
  const library = useLibraryClient();
  const write = useLibraryWrite();
  const headingId = useId();
  const shown = startingValuesOf(position, mode);
  const [values, setValues] = useState<VersionValues>(shown);
  const [problems, setProblems] = useState<Partial<Record<VersionField, string>>>({});
  const controls = useRef<Partial<Record<VersionField, Control | null>>>({});
  const set = (name: VersionField, value: string) => setValues((current) => ({ ...current, [name]: value }));

  async function save() {
    const found = versionFieldProblems(values);
    setProblems(found);
    const first = (Object.keys(LABELS) as VersionField[]).find((name) => found[name] !== undefined);
    if (first !== undefined) { controls.current[first]?.focus(); return; }
    const content = { title: values.title.trim(), positionType: values.positionType as PositionTypeCode, wording: values.wording.trim() };
    if (mode === "new") {
      const started = await write.send(`new:${position.id}:${JSON.stringify(content)}`, (key) => library.startVersion(key, position.id, content));
      if (started !== undefined) onSaved(started);
      return;
    }
    const draft = position.openDraft!;
    const change = versionChangeOf(values, shown);
    if (change === undefined) { onClose(); return; }
    const saved = await write.send(`edit:${draft.id}:${JSON.stringify(change)}`, (key) => library.saveVersion(key, position.id, draft.id, draft.version, change));
    if (saved !== undefined) onSaved(saved);
  }

  const message = write.problem && libraryProblemMessage(write.problem);
  const refusedField = write.problem?.kind === "bad_request" && write.problem.field !== undefined && write.problem.field in LABELS ? write.problem.field as VersionField : undefined;
  const field = (name: VersionField) => ({
    label: LABELS[name], required: true, value: values[name], onChange: (value: string) => set(name, value),
    error: problems[name] ?? (refusedField === name ? message?.lines[0] : undefined),
    controlRef: (element: Control | null) => { controls.current[name] = element; },
  });
  return (
    <ModalCard labelledBy={headingId} testId="version-editor" onClose={onClose}>
      <p id={headingId} className="register-panel-title">{mode === "new" ? APPROVAL_WORDS.newVersion : APPROVAL_WORDS.edit}</p>
      <form className="form-stack" noValidate onSubmit={(event) => { event.preventDefault(); void save(); }}>
        <TextInput {...field("title")} />
        <SelectField {...field("positionType")} choices={TYPE_CHOICES} placeholder="Choose a type" />
        <TextArea {...field("wording")} maxLength={MOST_WORDING} />
        <p className="form-hint">The title can be up to {MOST_TITLE} characters.</p>
        {!write.saving && message && refusedField === undefined && <FormProblem message={message} />}
        <div className="register-buttons">
          <button type="submit" className="button-primary" disabled={write.saving}>{write.saving ? APPROVAL_WORDS.working : APPROVAL_WORDS.saveDraft}</button>
          <SecondaryButton label={APPROVAL_WORDS.cancel} onClick={onClose} disabled={write.saving} />
        </div>
      </form>
    </ModalCard>
  );
}
