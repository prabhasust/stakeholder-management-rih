// The form that enters a manual measure result (F-034 FR-027; admin-area-ui.md section 5; form pattern design-system.md 12.4):
// Met or Not met, the date of the check (not after today), who checked (1 to 200 characters) and a note (0 to 1,000). It checks
// the fields in the browser first, then saves as one user action through `useSave`: one Idempotency-Key, what was typed kept
// when the save fails. The section reads the measures again after a saved result, so "Saved" is only ever shown after a 2xx.
import { useId, useState } from "react";
import { SecondaryButton } from "../../../shared/components/SecondaryButton";
import { problemMessage } from "../../../shared/records/problem-messages";
import { useSave } from "../../../shared/records/useSave";
import { DateField, TextArea, TextInput } from "../../../shared/theme-components/form-fields";
import { ModalCard } from "../../../shared/theme-components/ModalCard";
import { MEASURE_WORDS } from "../admin-messages";
import type { ManualMeasureId } from "../api/admin-client";
import { useAdminClient } from "../api/admin-session";
import "../admin.css";

const MAX_CHECKED_BY = 200;
const MAX_NOTE = 1000;

interface FormProps {
  measure: ManualMeasureId;
  /** What the form is for, in words: "Six-week question" or "Permission tests". */
  title: string;
  onClose: () => void;
  onSaved: () => void;
}

/** Today as the browser's calendar date, `YYYY-MM-DD`. The hub checks the date again in Canberra time. */
const todayText = (): string => new Date().toISOString().slice(0, 10);

/** The fields of this form that a refusal from the hub can name (the request body's names). */
const FORM_FIELDS = ["checkedOn", "checkedBy", "note"] as const;
type FormField = (typeof FORM_FIELDS)[number];

/** Whether the field a refusal names is one this form shows, so it can be marked. */
const isFormField = (field: string | undefined): field is FormField => FORM_FIELDS.some((name) => name === field);

export function ManualResultForm({ measure, title, onClose, onSaved }: FormProps) {
  const client = useAdminClient();
  const { state, save } = useSave();
  const headingId = useId();
  const [met, setMet] = useState(true);
  const [checkedOn, setCheckedOn] = useState(todayText());
  const [checkedBy, setCheckedBy] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<{ checkedOn?: string; checkedBy?: string; note?: string }>({});
  const [refusal, setRefusal] = useState<string[] | undefined>(undefined);

  /** The first words at fault for each field, or none. */
  function problemsOf(): typeof errors {
    return {
      checkedOn: checkedOn === "" ? MEASURE_WORDS.enterDate : checkedOn > todayText() ? MEASURE_WORDS.dateAfterToday : undefined,
      checkedBy: checkedBy.trim() === "" || checkedBy.length > MAX_CHECKED_BY ? MEASURE_WORDS.enterWho : undefined,
      note: note.length > MAX_NOTE ? MEASURE_WORDS.noteLength : undefined,
    };
  }

  async function submit() {
    if (state.saving) return;
    const problems = problemsOf();
    setErrors(problems);
    setRefusal(undefined);
    if (Object.values(problems).some((words) => words !== undefined)) return;
    const body = { met, checkedOn, checkedBy: checkedBy.trim(), ...(note === "" ? {} : { note }) };
    const results = await save([{
      // The same id and value after a failure reuse the call's key, so a result the hub could not confirm is never entered twice.
      id: `result-${measure}`, label: `Enter result: ${title}`, value: JSON.stringify(body),
      send: async (idempotencyKey) => { await client.addManualMeasureResult(measure, body, idempotencyKey); },
    }]);
    const failed = results?.find((entry) => entry.result.state === "failed")?.result;
    if (failed?.state === "failed") {
      const lines = problemMessage(failed.kind, "save").lines;
      setRefusal(lines);
      // NFR-UX-10: the words say "Check the marked field", so a refusal that names one of this form's fields marks it.
      if (isFormField(failed.field)) setErrors({ [failed.field]: lines[0] });
    } else if (results !== undefined) {
      onSaved();
    }
  }

  return (
    <ModalCard labelledBy={headingId} testId="manual-result-form" onClose={onClose}>
      <h4 id={headingId}>{`Enter result: ${title}`}</h4>
      <form noValidate className="form-stack" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
        <fieldset className="form-choices">
          <legend>Result</legend>
          <label className="form-choice"><input type="radio" name={`met-${measure}`} checked={met} onChange={() => setMet(true)} />Met</label>
          <label className="form-choice"><input type="radio" name={`met-${measure}`} checked={!met} onChange={() => setMet(false)} />Not met</label>
        </fieldset>
        <DateField label="Date of the check" value={checkedOn} onChange={setCheckedOn} error={errors.checkedOn} />
        <TextInput label="Who checked" value={checkedBy} onChange={setCheckedBy} error={errors.checkedBy} />
        <TextArea label="Note" value={note} onChange={setNote} error={errors.note} maxLength={MAX_NOTE} />
        {refusal && (
          <div role="alert">
            {refusal.map((line) => <p key={line}>{line}</p>)}
          </div>
        )}
        <div className="admin-buttons">
          <button type="submit" className="button-primary" disabled={state.saving}>{state.saving ? "Saving" : "Save result"}</button>
          <SecondaryButton label="Cancel" onClick={onClose} disabled={state.saving} />
        </div>
      </form>
    </ModalCard>
  );
}
