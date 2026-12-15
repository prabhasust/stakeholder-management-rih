// The create organisation form (F-014 UI-04; FR-006, FR-007, FR-008, FR-014, FR-026, FR-027): opened from the header's
// quick create. Name, stakeholder group, organisation type and organisation status are required, with the team and
// sensitivity (contract OrganisationCreate); the parent organisation is optional and lists only organisations the user
// may open. The three reference lists offer active values only (a retired value is not offered for a new choice).
// The primary owner is shown read-only: the signed-in user. Save checks the required fields, then for an organisation
// of the same name (useCreateRecord), then creates. Team has no default, as on the person form (ASSUMPTION, T019).
import { useRef, useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { useNarrowScreen } from "../../shared/records/RecordPage";
import { navigate } from "../../shared/shell/routing";
import { ActionBar } from "../../shared/theme-components/ActionBar";
import { Card } from "../../shared/theme-components/Card";
import { SelectField, TextInput, type Choice } from "../../shared/theme-components/form-fields";
import { FormSection } from "../../shared/theme-components/FormSection";
import { Page } from "../../shared/theme-components/Page";
import { DuplicateWarning } from "./DuplicateWarning";
import type { OrganisationCreate } from "./register-client";
import {
  FieldGrid, FormProblem, ReadOnlyOwner, requiredWords, SaveButton, SENSITIVITY_CHOICES, TEAM_CHOICES,
} from "./register-form-parts";
import { REGISTER_WORDS, registerSaveMessage } from "./register-messages";
import { ORGANISATIONS_PATH, recordPathOf } from "./register-paths";
import { useRegisterUser } from "./register-session";
import { useCreateRecord } from "./useCreateRecord";
import { useOrganisationChoices, useReferenceChoices, type ChoicesState } from "./useRegisterChoices";

type FieldName = "name" | "group" | "organisationType" | "organisationStatus" | "parentOrganisation" | "team" | "sensitivity";

const LABELS: Record<FieldName, string> = {
  name: "Name", group: "Stakeholder group", organisationType: "Organisation type", organisationStatus: "Organisation status",
  parentOrganisation: "Parent organisation", team: "Team", sensitivity: "Sensitivity",
};
const REQUIRED: readonly FieldName[] = ["name", "group", "organisationType", "organisationStatus", "team", "sensitivity"];
const FORM_FIELD_OF: Record<string, FieldName> = { scope: "team" };

const EMPTY: Record<FieldName, string> = {
  name: "", group: "", organisationType: "", organisationStatus: "", parentOrganisation: "", team: "", sensitivity: "general",
};

function organisationBodyOf(values: Record<FieldName, string>): OrganisationCreate {
  return {
    name: values.name,
    group: values.group,
    organisationType: values.organisationType,
    organisationStatus: values.organisationStatus,
    scope: values.team as OrganisationCreate["scope"],
    sensitivity: values.sensitivity as OrganisationCreate["sensitivity"],
    parentOrganisation: values.parentOrganisation === "" ? undefined : values.parentOrganisation,
  };
}

/** The choices of a list as the select shows them, with words while loading or when the list could not be read. */
function listProps(state: ChoicesState, what: string): { choices: Choice[]; placeholder: string; busy: boolean; hint?: string } {
  return {
    choices: state.status === "ready" ? state.choices : [],
    placeholder: state.status === "loading" ? `Loading ${what}` : `Choose ${what}`,
    busy: state.status === "loading",
    hint: state.status === "failed" ? `The hub could not load the ${what}s. Try again later.` : undefined,
  };
}

export function OrganisationForm() {
  const user = useRegisterUser();
  const narrow = useNarrowScreen();
  const organisations = useOrganisationChoices();
  const groups = useReferenceChoices("stakeholder-group");
  const types = useReferenceChoices("organisation-type");
  const statuses = useReferenceChoices("organisation-status");
  const create = useCreateRecord("organisation");
  const [values, setValues] = useState<Record<FieldName, string>>(EMPTY);
  const [requiredErrors, setRequiredErrors] = useState<Partial<Record<FieldName, string>>>({});
  const controls = useRef<Partial<Record<FieldName, HTMLInputElement | HTMLSelectElement | null>>>({});

  async function onSave() {
    const empty = REQUIRED.filter((field) => values[field].trim() === "");
    setRequiredErrors(Object.fromEntries(empty.map((field) => [field, requiredWords(LABELS[field])])));
    if (empty.length > 0) {
      const first = (Object.keys(LABELS) as FieldName[]).find((field) => empty.includes(field));
      if (first) controls.current[first]?.focus();
      return;
    }
    await create.submit(organisationBodyOf(values), { kind: "organisation", name: values.name.trim().slice(0, 200) });
  }

  const failure = create.failure;
  const failedField = failure?.field === undefined ? undefined : FORM_FIELD_OF[failure.field] ?? (failure.field in LABELS ? failure.field as FieldName : undefined);
  const failureWords = failure === undefined ? undefined : registerSaveMessage(failure, "createOrganisation");
  const errorOf = (field: FieldName) => requiredErrors[field] ?? (failedField === field && failure?.kind === "bad_request" ? failureWords?.lines[0] : undefined);
  const field = (name: FieldName) => ({
    label: LABELS[name], required: REQUIRED.includes(name), error: errorOf(name), value: values[name],
    onChange: (value: string) => setValues((current) => ({ ...current, [name]: value })),
    controlRef: (element: HTMLInputElement | HTMLSelectElement | null) => { controls.current[name] = element; },
  });

  return (
    <Page>
      <div data-testid="organisation-form">
        <Card>
          <form
            data-testid="record-form" aria-label="New organisation" noValidate
            onSubmit={(event) => { event.preventDefault(); void onSave(); }}
            className="register-form"
          >
            <FormSection title="About the organisation">
              <FieldGrid narrow={narrow}>
                <TextInput {...field("name")} />
                <SelectField {...field("group")} {...listProps(groups, "a stakeholder group")} />
                <SelectField {...field("organisationType")} {...listProps(types, "an organisation type")} />
                <SelectField {...field("organisationStatus")} {...listProps(statuses, "an organisation status")} />
                <SelectField {...field("parentOrganisation")} {...listProps(organisations, "a parent organisation")} />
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
              secondary={<SecondaryButton label="Cancel" onClick={() => navigate(ORGANISATIONS_PATH)} disabled={create.busy} />}
              primary={<SaveButton saving={create.busy} />}
            />
          </form>
        </Card>
        {create.matches !== undefined && (
          <DuplicateWarning
            matches={create.matches} saving={create.busy} onCancel={create.closeWarning}
            onOpenExisting={(match) => navigate(recordPathOf(match.kind, match.id))} onSaveAnyway={() => void create.saveAnyway()}
          />
        )}
      </div>
    </Page>
  );
}
