// The form to add a value, rename it or edit its details (F-034 FR-002, FR-003, FR-004; admin-area-ui.md section 2; form
// pattern design-system.md 12.4). It checks the fields in the browser first, then saves as one user action through F-013's
// `useSave`: one Idempotency-Key, `If-Match` from the version read, the typed input kept when the save fails, and "Saved" only
// after a 2xx (the section says it). A refusal from the hub shows its words here, beside the field when it names one.
import { useId, useState } from "react";
import { SecondaryButton } from "../../../shared/components/SecondaryButton";
import { useSave } from "../../../shared/records/useSave";
import { SelectField, TextArea, TextInput } from "../../../shared/theme-components/form-fields";
import { ModalCard } from "../../../shared/theme-components/ModalCard";
import type { AdminReferenceList, ReferenceValue, ReferenceValueChange, ReferenceValueCreate } from "../api/admin-client";
import { useAdminClient } from "../api/admin-session";
import { referenceSaveMessage, REFERENCE_LIST_LABELS, type ReferenceSaveMessage } from "../admin-messages";
import "../admin.css";
import { descriptionProblem, LIST_SHAPES, nameProblem } from "./reference-list-rules";

export type FormMode = "add" | "rename" | "details";

interface FormProps {
  mode: FormMode;
  list: AdminReferenceList;
  /** The value being renamed or edited; none when adding. */
  existing?: ReferenceValue;
  /** Every value of the list as read (retired included): for the duplicate-name check and the parent choices. */
  values: readonly ReferenceValue[];
  onClose: () => void;
  /** The change was saved: the section reads the list again and says so. */
  onSaved: () => void;
}

const RELEASES = ["F", "MVP", "R2", "R3"] as const;
const SIDES = [{ value: "stakeholder", label: "Stakeholder" }, { value: "client", label: "Client" }];
const TITLES: Record<FormMode, string> = { add: "Add value", rename: "Rename value", details: "Edit details" };

/** The properties of `after` that differ from `before`, as a change body. A parent set to none is sent as null. */
function changesOf(before: ReferenceValue, after: { description: string; parent: string; liveFromRelease: string; internalOnly: boolean }): ReferenceValueChange {
  const change: ReferenceValueChange = {};
  if (after.description !== (before.description ?? "")) change.description = after.description;
  if (after.parent !== (before.parent ?? "")) change.parent = after.parent === "" ? null : after.parent;
  if (after.liveFromRelease !== "" && after.liveFromRelease !== before.liveFromRelease) change.liveFromRelease = after.liveFromRelease as ReferenceValueChange["liveFromRelease"];
  if (after.internalOnly !== (before.internalOnly ?? false)) change.internalOnly = after.internalOnly;
  return change;
}

export function ReferenceValueForm({ mode, list, existing, values, onClose, onSaved }: FormProps) {
  const client = useAdminClient();
  const { state, save } = useSave();
  const headingId = useId();
  const shape = LIST_SHAPES[list];
  const [name, setName] = useState(existing?.name ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [side, setSide] = useState<string>(existing?.side ?? "stakeholder");
  const [parent, setParent] = useState(existing?.parent ?? "");
  const [liveFromRelease, setLiveFromRelease] = useState(existing?.liveFromRelease ?? "");
  const [internalOnly, setInternalOnly] = useState(existing?.internalOnly ?? false);
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; description?: string; parent?: string }>({});
  const [refusal, setRefusal] = useState<ReferenceSaveMessage | undefined>(undefined);

  const showName = mode !== "details";
  const showDetails = mode !== "rename";
  const otherValues = values.filter((value) => value.id !== existing?.id);
  const parentChoices = otherValues.map((value) => ({ value: value.id, label: value.active ? value.name : `${value.name} (Retired)` }));

  /** What to send, or undefined when nothing changed. */
  function bodyToSend(): ReferenceValueCreate | ReferenceValueChange | undefined {
    if (mode === "add") {
      return {
        name: name.trim(),
        ...(shape.side ? { side: side as "stakeholder" | "client" } : {}),
        ...(shape.description && description !== "" ? { description } : {}),
        ...(shape.parent && parent !== "" ? { parent } : {}),
        ...(shape.liveFromRelease && liveFromRelease !== "" ? { liveFromRelease: liveFromRelease as ReferenceValueCreate["liveFromRelease"] } : {}),
        ...(shape.internalOnly ? { internalOnly } : {}),
      };
    }
    if (mode === "rename") return name.trim() === existing!.name ? undefined : { name: name.trim() };
    const change = changesOf(existing!, { description, parent, liveFromRelease, internalOnly });
    return Object.keys(change).length === 0 ? undefined : change;
  }

  async function submit() {
    if (state.saving) return;
    const errors = {
      name: showName ? nameProblem(name, list, otherValues) : undefined,
      description: showDetails && shape.description ? descriptionProblem(description) : undefined,
    };
    setFieldErrors(errors);
    setRefusal(undefined);
    if (errors.name !== undefined || errors.description !== undefined) return;
    const body = bodyToSend();
    if (body === undefined) { onClose(); return; }
    const results = await save([{
      // The same id and value after a failure reuse the call's key, so a change the hub could not confirm is never applied twice.
      id: mode === "add" ? `add-${list}` : `change-${existing!.id}`,
      label: TITLES[mode],
      value: JSON.stringify(body),
      send: async (idempotencyKey) => {
        if (mode === "add") await client.addReferenceValue(list, body as ReferenceValueCreate, idempotencyKey);
        else await client.changeReferenceValue(list, existing!.id, body as ReferenceValueChange, existing!.version, idempotencyKey);
      },
    }]);
    const failed = results?.find((entry) => entry.result.state === "failed")?.result;
    if (failed?.state === "failed") {
      const message = referenceSaveMessage({ kind: failed.kind, field: failed.field }, { side: existing?.side });
      setRefusal(message);
      if (message.field !== undefined) setFieldErrors({ [message.field]: message.lines[0] });
    } else if (results !== undefined) {
      onSaved();
    }
  }

  return (
    <ModalCard labelledBy={headingId} testId="reference-value-form" onClose={onClose}>
      <h4 id={headingId}>{TITLES[mode]}: {REFERENCE_LIST_LABELS[list]}</h4>
      <form noValidate className="form-stack" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
        {showName && <TextInput label="Name" required value={name} onChange={setName} error={fieldErrors.name} announceError={refusal?.field === "name"} />}
        {showDetails && shape.side && mode === "add" && <SelectField label="Side" value={side} onChange={setSide} choices={SIDES} />}
        {showDetails && shape.description && <TextArea label="Description" value={description} onChange={setDescription} error={fieldErrors.description} />}
        {showDetails && shape.parent && (
          <SelectField label="Parent" value={parent} onChange={setParent} choices={parentChoices} placeholder="No parent"
            error={fieldErrors.parent} announceError={refusal?.field === "parent"} />
        )}
        {showDetails && shape.liveFromRelease && (
          <SelectField label="Live from release" value={liveFromRelease} onChange={setLiveFromRelease} placeholder="Not set"
            choices={RELEASES.map((release) => ({ value: release, label: release }))} />
        )}
        {showDetails && shape.internalOnly && (
          <label className="form-choice">
            <input type="checkbox" checked={internalOnly} onChange={(event) => setInternalOnly(event.target.checked)} /> Internal only
          </label>
        )}
        {refusal && (
          <div role="alert" data-testid="reference-problem">
            {refusal.lines.map((line) => <p key={line}>{line}</p>)}
          </div>
        )}
        <div className="admin-buttons">
          <button type="submit" className="button-primary" disabled={state.saving}>{state.saving ? "Saving" : "Save"}</button>
          <SecondaryButton label="Cancel" onClick={onClose} disabled={state.saving} />
        </div>
      </form>
    </ModalCard>
  );
}
