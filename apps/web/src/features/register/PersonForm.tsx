// The create person form (F-014 UI-04; FR-006, FR-007, FR-008, FR-014, FR-027): opened from the header's quick create.
// - Given name, family name, organisation, position title, branch, work email and work phone; the team and the
//   sensitivity the new person is kept at. Family name, organisation, team and sensitivity are required (contract
//   PersonCreate). No role is asked for: a role belongs to a link, never to the person (D2).
// - The organisation picker lists only the organisations the user may open.
// - The primary owner is shown read-only: the signed-in user (FR-014).
// - Save checks the required fields, then for likely duplicates (useCreateRecord), then creates.
// ASSUMPTION (T019): the screen cannot know which team the user works in (MyAccess names none), so Team has no default
// and must be chosen; Sensitivity starts at General, the lowest level. The door refuses a team or level the user may
// not use.
import { useRef, useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { useNarrowScreen } from "../../shared/records/RecordPage";
import { navigate } from "../../shared/shell/routing";
import { ActionBar } from "../../shared/theme-components/ActionBar";
import { Card } from "../../shared/theme-components/Card";
import { SelectField, TextInput } from "../../shared/theme-components/form-fields";
import { FormSection } from "../../shared/theme-components/FormSection";
import { Page } from "../../shared/theme-components/Page";
import { DuplicateWarning } from "./DuplicateWarning";
import type { DuplicateCheckRequest, PersonCreate } from "./register-client";
import {
  FieldGrid, FormProblem, ReadOnlyOwner, requiredWords, SaveButton, SENSITIVITY_CHOICES, TEAM_CHOICES,
} from "./register-form-parts";
import { REGISTER_WORDS, registerSaveMessage } from "./register-messages";
import { recordPathOf, STAKEHOLDERS_PATH } from "./register-paths";
import { useRegisterUser } from "./register-session";
import { useCreateRecord } from "./useCreateRecord";
import { useOrganisationChoices } from "./useRegisterChoices";

type FieldName = "givenName" | "familyName" | "organisation" | "positionTitle" | "branch" | "workEmail" | "workPhone" | "team" | "sensitivity";

const LABELS: Record<FieldName, string> = {
  givenName: "Given name", familyName: "Family name", organisation: "Organisation", positionTitle: "Position title", branch: "Branch",
  workEmail: "Work email", workPhone: "Work phone", team: "Team", sensitivity: "Sensitivity",
};
const REQUIRED: readonly FieldName[] = ["familyName", "organisation", "team", "sensitivity"];
/** The contract's name for a field the door names in a refusal, where it differs from the form's. */
const FORM_FIELD_OF: Record<string, FieldName> = { scope: "team" };

const EMPTY: Record<FieldName, string> = {
  givenName: "", familyName: "", organisation: "", positionTitle: "", branch: "", workEmail: "", workPhone: "", team: "", sensitivity: "general",
};

/** The body the door takes: only the fields with a value, texts as typed (the door trims them). */
function personBodyOf(values: Record<FieldName, string>): PersonCreate {
  const optional = (field: FieldName) => (values[field].trim() === "" ? undefined : values[field]);
  return {
    personType: "external",
    familyName: values.familyName,
    organisation: values.organisation,
    scope: values.team as PersonCreate["scope"],
    sensitivity: values.sensitivity as PersonCreate["sensitivity"],
    givenName: optional("givenName"),
    positionTitle: optional("positionTitle"),
    branch: optional("branch"),
    workEmail: optional("workEmail"),
    workPhone: optional("workPhone"),
  };
}

/** What the duplicate check is asked: the full name under the organisation, and the work email. */
function duplicateCheckOf(values: Record<FieldName, string>): DuplicateCheckRequest {
  const fullName = [values.givenName.trim(), values.familyName.trim()].filter((part) => part !== "").join(" ");
  return {
    kind: "person", fullName: fullName.slice(0, 200), organisation: values.organisation,
    ...(values.workEmail.trim() === "" ? {} : { workEmail: values.workEmail.trim().slice(0, 254) }),
  };
}

/** F-018 (FR-044): the same form inside another screen's dialog, started with what that screen knows. */
export interface PersonFormInDialog {
  initial: { givenName: string; familyName: string; workEmail: string };
  onCreated: (person: { id: string; displayName: string }) => void;
  onCancel: () => void;
}

export function PersonForm({ inDialog }: { inDialog?: PersonFormInDialog }) {
  const user = useRegisterUser();
  const narrow = useNarrowScreen();
  const organisations = useOrganisationChoices();
  const [values, setValues] = useState<Record<FieldName, string>>({ ...EMPTY, ...inDialog?.initial });
  const fullName = [values.givenName.trim(), values.familyName.trim()].filter((part) => part !== "").join(" ");
  const create = useCreateRecord("person", inDialog && ((id) => inDialog.onCreated({ id, displayName: fullName })));
  const [requiredErrors, setRequiredErrors] = useState<Partial<Record<FieldName, string>>>({});
  const controls = useRef<Partial<Record<FieldName, HTMLInputElement | HTMLSelectElement | null>>>({});

  async function onSave() {
    const empty = REQUIRED.filter((field) => values[field].trim() === "");
    setRequiredErrors(Object.fromEntries(empty.map((field) => [field, requiredWords(LABELS[field])])));
    if (empty.length > 0) {
      // Focus goes to the first empty required field in the order shown.
      const first = (Object.keys(LABELS) as FieldName[]).find((field) => empty.includes(field));
      if (first) controls.current[first]?.focus();
      return;
    }
    await create.submit(personBodyOf(values), duplicateCheckOf(values));
  }

  // A refusal that names a field is shown beside it, in the register's words; any other in the alert.
  const failure = create.failure;
  const failedField = failure?.field === undefined ? undefined : FORM_FIELD_OF[failure.field] ?? (failure.field in LABELS ? failure.field as FieldName : undefined);
  const failureWords = failure === undefined ? undefined : registerSaveMessage(failure, "createPerson");
  const errorOf = (field: FieldName) => requiredErrors[field] ?? (failedField === field && failure?.kind === "bad_request" ? failureWords?.lines[0] : undefined);
  const field = (name: FieldName) => ({
    label: LABELS[name], required: REQUIRED.includes(name), error: errorOf(name), value: values[name],
    onChange: (value: string) => setValues((current) => ({ ...current, [name]: value })),
    controlRef: (element: HTMLInputElement | HTMLSelectElement | null) => { controls.current[name] = element; },
  });

  const cancel = inDialog?.onCancel ?? (() => navigate(STAKEHOLDERS_PATH));
  const form = (
      <div data-testid="person-form">
          <form
            data-testid="record-form" aria-label="New person" noValidate
            onSubmit={(event) => { event.preventDefault(); void onSave(); }}
            className="register-form"
          >
            <FormSection title="About the person">
              <FieldGrid narrow={narrow}>
                <TextInput {...field("givenName")} />
                <TextInput {...field("familyName")} />
                <SelectField
                  {...field("organisation")} placeholder={organisations.status === "loading" ? "Loading organisations" : "Choose an organisation"}
                  choices={organisations.status === "ready" ? organisations.choices : []} busy={organisations.status === "loading"}
                  hint={organisations.status === "failed" ? "The hub could not load the organisations. Try again later." : undefined}
                />
                <TextInput {...field("positionTitle")} />
                <TextInput {...field("branch")} />
                <TextInput {...field("workEmail")} type="email" />
                <TextInput {...field("workPhone")} type="tel" />
              </FieldGrid>
            </FormSection>
            <FormSection title="Who can see it and who looks after it">
              <FieldGrid narrow={narrow}>
                <SelectField {...field("team")} choices={TEAM_CHOICES} placeholder="Choose a team" />
                <SelectField {...field("sensitivity")} choices={SENSITIVITY_CHOICES} />
                <ReadOnlyOwner displayName={user.displayName} />
              </FieldGrid>
            </FormSection>
            {create.checkUnavailable && <p role="status">{REGISTER_WORDS.duplicateCheckUnavailable}</p>}
            {!create.busy && failure && failedField === undefined && failureWords && <FormProblem message={failureWords} />}
            <ActionBar
              secondary={<SecondaryButton label="Cancel" onClick={cancel} disabled={create.busy} />}
              primary={<SaveButton saving={create.busy} />}
            />
          </form>
        {create.matches !== undefined && (
          <DuplicateWarning
            matches={create.matches} saving={create.busy} onCancel={create.closeWarning}
            onOpenExisting={(match) => navigate(recordPathOf(match.kind, match.id))} onSaveAnyway={() => void create.saveAnyway()}
          />
        )}
      </div>
  );
  // A dialog is its own card; on its own page the form sits in one.
  return inDialog ? form : <Page><Card>{form}</Card></Page>;
}
