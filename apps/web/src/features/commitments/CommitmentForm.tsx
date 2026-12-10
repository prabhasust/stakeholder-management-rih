// The create and edit form of a commitment (F-021 UI-02 S-4; FR-001, FR-002, FR-003, FR-034). It follows F-014's and F-023's
// forms: an empty required field, or text over its limit, is named beside the field and the first such field takes focus, a
// refusal that names a field is shown there, any other is said above the buttons, and nothing the user typed is lost.
import { useEffect, useRef, useState } from "react";
import { MaskedValue } from "../../shared/components/MaskedValue";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { NotFoundRecord } from "../../shared/records/NotFoundRecord";
import { useNarrowScreen } from "../../shared/records/RecordPage";
import { navigate } from "../../shared/shell/routing";
import { ActionBar } from "../../shared/theme-components/ActionBar";
import { Card } from "../../shared/theme-components/Card";
import { DateField, SelectField, TextArea, TextInput, type Choice } from "../../shared/theme-components/form-fields";
import { FormSection } from "../../shared/theme-components/FormSection";
import { Page } from "../../shared/theme-components/Page";
import { ReadStateView } from "../register/ReadStateView";
import { FieldGrid, FormProblem, SaveButton, SENSITIVITY_CHOICES, TEAM_CHOICES } from "../register/register-form-parts";
import { useRegisterUser } from "../register/register-session";
import { useRegisterRead } from "../register/useRegisterRead";
import type { CommitmentRecordView } from "./commitment-client";
import {
  changeBodyOf, COMMITMENT_FIELD_LABELS, createBodyOf, emptyCommitmentValues, fieldProblems, requiredCommitmentFields, valuesOfCommitment,
  type CommitmentFieldName, type CommitmentFormValues,
} from "./commitment-form-values";
import { clearStartingCommitment, startingCommitment } from "./commitment-hand-over";
import { commitmentSaveMessage } from "./commitment-messages";
import { commitmentPathOf, COMMITMENTS_PATH } from "./commitment-paths";
import { useCommitmentClient } from "./commitment-session";
import { CommitmentLinkedPeople, type LinkedEntry } from "./CommitmentLinkedPeople";
import { CommitmentNamesField, type NamedUser } from "./CommitmentNamesField";
import { CommitmentOwnerField } from "./CommitmentOwnerField";
import { useCommitmentWrite } from "./useCommitmentWrite";

/** What a field of this form can put focus on. */
type FieldControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const MADE_BY_CHOICES: readonly Choice[] = [{ value: "client", label: "Client" }, { value: "stakeholder", label: "Stakeholder" }];
const STATUS_CHOICES: readonly Choice[] = [{ value: "open", label: "Open" }, { value: "in-progress", label: "In progress" }];

/** A refusal names the body's field; the form's own name for `scope` is Team. */
const formFieldOf = (field: string | undefined): CommitmentFieldName | undefined => {
  if (field === "scope") return "team";
  return field !== undefined && field in COMMITMENT_FIELD_LABELS ? field as CommitmentFieldName : undefined;
};

/** The people the form was opened with, one entry for each role a person held. */
const entriesOfStart = (): LinkedEntry[] => (startingCommitment()?.people ?? []).map((person, index) => ({ ...person, key: `${person.personId}-${person.roleId}-${index}` }));

function CommitmentFields({ commitment }: { commitment?: CommitmentRecordView }) {
  const editing = commitment !== undefined;
  const narrow = useNarrowScreen();
  const signedIn = useRegisterUser();
  const write = useCommitmentWrite();
  // The owner starts as the signed-in user; the door says so if they may not own it.
  const [values, setValues] = useState<CommitmentFormValues>(commitment ? valuesOfCommitment(commitment) : { ...emptyCommitmentValues, owner: signedIn.id });
  const [ownerName, setOwnerName] = useState(commitment?.owner.displayName ?? signedIn.displayName);
  const [consulted, setConsulted] = useState<NamedUser[]>([]);
  const [informed, setInformed] = useState<NamedUser[]>([]);
  const [started] = useState(startingCommitment);
  const [linked, setLinked] = useState<LinkedEntry[]>(entriesOfStart);
  const [problems, setProblems] = useState<Partial<Record<CommitmentFieldName, string>>>({});
  const [roleProblem, setRoleProblem] = useState<string | undefined>(undefined);
  const controls = useRef<Partial<Record<CommitmentFieldName, FieldControl | null>>>({});
  // What the form was opened with is used once: leaving the form clears it, so a later "New commitment" starts empty.
  useEffect(() => clearStartingCommitment, []);
  const set = (name: CommitmentFieldName, value: string) => setValues((current) => ({ ...current, [name]: value }));

  async function save() {
    const found = fieldProblems(values, editing);
    setProblems(found);
    const withoutRole = linked.find((entry) => entry.roleId === "");
    setRoleProblem(withoutRole === undefined ? undefined : `Choose a role for ${withoutRole.displayName}, or remove them.`);
    const first = Object.keys(found)[0] as CommitmentFieldName | undefined;
    if (first !== undefined) {
      controls.current[first]?.focus();
      return;
    }
    if (withoutRole !== undefined) return;
    if (commitment === undefined) {
      const body = createBodyOf(values, {
        sourceInteraction: started?.sourceInteractionId, consulted: consulted.map((person) => person.id), informed: informed.map((person) => person.id),
        people: linked.map((entry) => ({ person: entry.personId, role: entry.roleId })),
      });
      const created = await write.send({ method: "POST", path: "", body }) as CommitmentRecordView | undefined;
      if (created) navigate(commitmentPathOf(created.id));
      return;
    }
    const change = changeBodyOf(values, commitment);
    if (change === undefined) {
      navigate(commitmentPathOf(commitment.id));
      return;
    }
    const saved = await write.send({ method: "PATCH", path: `/${commitment.id}`, body: change, ifMatch: commitment.version });
    if (saved !== undefined) navigate(commitmentPathOf(commitment.id));
  }

  const message = write.failure && commitmentSaveMessage(write.failure, editing ? "updateCommitment" : "createCommitment");
  const refusedField = write.failure?.kind === "bad_request" ? formFieldOf(write.failure.field) : undefined;
  const refusedList = write.failure?.kind === "bad_request" && (write.failure.field === "consulted" || write.failure.field === "informed") ? write.failure.field : undefined;
  const errorOf = (name: CommitmentFieldName) => problems[name] ?? (refusedField === name ? message?.lines[0] : undefined);
  const field = (name: CommitmentFieldName) => ({
    label: COMMITMENT_FIELD_LABELS[name], required: requiredCommitmentFields(editing).includes(name), error: errorOf(name), value: values[name],
    onChange: (value: string) => set(name, value),
    controlRef: (element: FieldControl | null) => { controls.current[name] = element; },
  });
  const descriptionMasked = commitment?.maskedFields.includes("description") === true;
  const sourceName = started?.sourceName ?? commitment?.source?.subject;

  return (
    <form data-testid="commitment-form" aria-label={editing ? "Edit commitment" : "New commitment"} noValidate
      onSubmit={(event) => { event.preventDefault(); void save(); }}>
      <FormSection title="About the commitment">
        <FieldGrid narrow={narrow}>
          <TextInput {...field("title")} />
          <SelectField {...field("madeBy")} choices={MADE_BY_CHOICES} placeholder="Choose who made it" />
          <DateField {...field("dueDate")} />
          {!editing && <SelectField {...field("status")} choices={STATUS_CHOICES} />}
        </FieldGrid>
        {descriptionMasked
          ? <div className="form-field"><span className="form-label">{COMMITMENT_FIELD_LABELS.description}</span><MaskedValue /></div>
          : <TextArea {...field("description")} />}
      </FormSection>
      <FormSection title={editing ? "Who looks after it" : "Who can see it and who looks after it"}>
        <FieldGrid narrow={narrow}>
          <CommitmentOwnerField name={ownerName} error={errorOf("owner")}
            onChoose={editing ? undefined : (hubUser, displayName) => { set("owner", hubUser); setOwnerName(displayName); }} />
          {!editing && <SelectField {...field("team")} choices={TEAM_CHOICES} placeholder="Choose a team" />}
          {!editing && <SelectField {...field("sensitivity")} choices={SENSITIVITY_CHOICES} />}
        </FieldGrid>
        {!editing && (
          <FieldGrid narrow={narrow}>
            <CommitmentNamesField label="Consulted" testId="commitment-consulted" names={consulted} onChange={setConsulted}
              error={refusedList === "consulted" ? message?.lines[0] : undefined} />
            <CommitmentNamesField label="Informed" testId="commitment-informed" names={informed} onChange={setInformed}
              error={refusedList === "informed" ? message?.lines[0] : undefined} />
          </FieldGrid>
        )}
      </FormSection>
      {!editing && <CommitmentLinkedPeople entries={linked} onChange={setLinked} error={roleProblem} />}
      {sourceName !== undefined && (
        <div className="form-field" data-testid="commitment-source">
          <span className="form-label">Source interaction</span>
          <span>{sourceName}</span>
        </div>
      )}
      {!write.saving && message && refusedField === undefined && refusedList === undefined && <FormProblem message={message} />}
      <ActionBar
        secondary={<SecondaryButton label="Cancel" onClick={() => navigate(commitment ? commitmentPathOf(commitment.id) : COMMITMENTS_PATH)} disabled={write.saving} />}
        primary={<SaveButton saving={write.saving} />}
      />
    </form>
  );
}

export function CommitmentForm({ id }: { id?: string }) {
  const client = useCommitmentClient();
  const { state, tryAgain } = useRegisterRead(`commitment-form:${id ?? "new"}`, async () => (id === undefined ? undefined : client.getCommitment(id)));
  if (state.status === "failed" && state.kind === "not_found") return <NotFoundRecord />;
  return (
    <Page>
      <ReadStateView state={state} tryAgain={tryAgain}>
        {(commitment) => <Card><CommitmentFields commitment={commitment} /></Card>}
      </ReadStateView>
    </Page>
  );
}
