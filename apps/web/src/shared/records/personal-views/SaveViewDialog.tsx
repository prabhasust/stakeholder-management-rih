// F-027 FR-021 (contracts/dashboards-ui.md section 5; design-system.md 12.4): the dialog that names a view and chooses
// its chart. It saves the current filters as a new view, or renames the chosen one.
import { useState, type FormEvent } from "react";
import { SecondaryButton } from "../../components/SecondaryButton";
import { SelectField, TextInput } from "../../theme-components/form-fields";
import { ModalCard } from "../../theme-components/ModalCard";
import { problemMessage } from "../problem-messages";
import { RecordsProblem } from "../records-client";
import { problemKindOf, type ChartColumn } from "./usePersonalViews";

const MOST_NAME_CHARACTERS = 80;
const NO_NAME_WORDS = "Enter a name.";
const LONG_NAME_WORDS = `Use ${MOST_NAME_CHARACTERS} characters or fewer.`;
const NAME_TAKEN_WORDS = "You already have a view with this name on this list.";
const HEADING_ID = "save-view-heading";

interface SaveViewDialogProps {
  title: string;
  initialName?: string;
  initialColumn?: string | null;
  chartColumns: readonly ChartColumn[];
  onSave: (name: string, chartColumn: string | null) => Promise<void>;
  onClose: () => void;
}

const isNameTaken = (problem: unknown) => problem instanceof RecordsProblem && problem.kind === "conflict" && problem.field === "name";

export function SaveViewDialog({ title, initialName = "", initialColumn = null, chartColumns, onSave, onClose }: SaveViewDialogProps) {
  const [name, setName] = useState(initialName);
  const [chartColumn, setChartColumn] = useState(initialColumn ?? "");
  const [nameError, setNameError] = useState<string>();
  const [failureLines, setFailureLines] = useState<string[]>();
  const [isSaving, setSaving] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const typed = name.trim();
    setFailureLines(undefined);
    setNameError(typed === "" ? NO_NAME_WORDS : typed.length > MOST_NAME_CHARACTERS ? LONG_NAME_WORDS : undefined);
    if (typed === "" || typed.length > MOST_NAME_CHARACTERS || isSaving) return;
    setSaving(true);
    try {
      await onSave(typed, chartColumn === "" ? null : chartColumn);
      onClose();
    } catch (problem) {
      setSaving(false);
      if (isNameTaken(problem)) setNameError(NAME_TAKEN_WORDS);
      else setFailureLines(problemMessage(problemKindOf(problem), "save").lines);
    }
  }

  return (
    <ModalCard labelledBy={HEADING_ID} testId="save-view-dialog" onClose={onClose}>
      <h2 id={HEADING_ID}>{title}</h2>
      <form className="view-dialog-form" onSubmit={submit} noValidate>
        <TextInput label="Name" required value={name} onChange={setName} error={nameError} announceError />
        <SelectField label="Chart" value={chartColumn} onChange={setChartColumn} placeholder="None"
          choices={chartColumns.map((column) => ({ value: column.field, label: column.label }))} />
        {failureLines && <div role="alert">{failureLines.map((line) => <p key={line}>{line}</p>)}</div>}
        <div className="view-dialog-buttons">
          <SecondaryButton label="Cancel" onClick={onClose} />
          <button type="submit" className="button-primary" disabled={isSaving}>{isSaving ? "Saving" : "Save"}</button>
        </div>
      </form>
    </ModalCard>
  );
}
