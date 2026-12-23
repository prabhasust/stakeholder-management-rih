// The create and edit form of an issue (F-022 FR-001, FR-002, FR-008; UI-01a). An empty required field is named beside it and the
// first such field takes focus; a refusal that names a field is shown there; any other is said above the buttons; nothing the user
// typed is lost. Started from an interaction, the form opens with that meeting's people already chosen, each with their role.
import { useRef, useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { NotFoundRecord } from "../../shared/records/NotFoundRecord";
import { navigate } from "../../shared/shell/routing";
import { ActionBar } from "../../shared/theme-components/ActionBar";
import { Card } from "../../shared/theme-components/Card";
import { SelectField, TextArea, TextInput, type Choice } from "../../shared/theme-components/form-fields";
import { FormSection } from "../../shared/theme-components/FormSection";
import { Page } from "../../shared/theme-components/Page";
import { libraryProblemMessage, STATE_OF_PLAY_HINT } from "../message-library/library-messages";
import { useLibraryWrite } from "../message-library/useLibraryWrite";
import { ReadStateView } from "../register/ReadStateView";
import { FormProblem, SaveButton, SENSITIVITY_CHOICES, TEAM_CHOICES } from "../register/register-form-parts";
import { useRegisterRead } from "../register/useRegisterRead";
import { issuePathOf, ISSUES_PATH } from "./issue-paths";
import { issueTypeWords } from "./issue-words";
import type { IssueChange, IssueCreate, IssuePrefill, IssueView } from "./issues-types";
import { useIssuesClient } from "./issues-session";

type FieldName = "title" | "issueType" | "stateOfPlay" | "description" | "scope" | "sensitivity";
const LABELS: Record<FieldName, string> = {
  title: "Title", issueType: "Type", stateOfPlay: "State of play", description: "Description", scope: "Team", sensitivity: "Sensitivity",
};
/** `scope` is the contract's name; the screen says Team. */
const REQUIRED_ON_CREATE: FieldName[] = ["title", "issueType", "stateOfPlay", "sensitivity"];
const REQUIRED_ON_EDIT: FieldName[] = ["title", "stateOfPlay"];
const LIMITS: Partial<Record<FieldName, number>> = { title: 200, stateOfPlay: 4000, description: 4000 };
const TYPE_CHOICES: readonly Choice[] = (["issue", "opportunity", "sensitivity", "emerging-topic"] as const).map((value) => ({ value, label: issueTypeWords(value)! }));

type Values = Record<FieldName, string>;
const EMPTY: Values = { title: "", issueType: "", stateOfPlay: "", description: "", scope: "", sensitivity: "general" };

/** What is wrong with the values, by field, in plain words that name the field. */
export function issueFieldProblems(values: Values, editing: boolean): Partial<Record<FieldName, string>> {
  const found: Partial<Record<FieldName, string>> = {};
  for (const name of editing ? REQUIRED_ON_EDIT : REQUIRED_ON_CREATE) {
    if (values[name].trim() === "") found[name] = `Enter a ${LABELS[name].toLowerCase()}.`;
  }
  for (const [name, most] of Object.entries(LIMITS) as Array<[FieldName, number]>) {
    if (found[name] === undefined && values[name].length > most) found[name] = `The ${LABELS[name].toLowerCase()} can be up to ${most.toLocaleString("en-AU")} characters. Shorten it.`;
  }
  return found;
}

const formFieldOf = (field: string | undefined): FieldName | undefined => (field !== undefined && field in LABELS ? field as FieldName : undefined);

function valuesOf(issue: IssueView): Values {
  return {
    title: issue.title, issueType: issue.issueType, stateOfPlay: issue.stateOfPlay ?? "", description: issue.description ?? "", scope: "", sensitivity: issue.sensitivity,
  };
}

/** The change an edit sends: only the fields that differ from the page. Undefined when nothing changed. */
function changeOf(values: Values, issue: IssueView): IssueChange | undefined {
  const change: IssueChange = {};
  if (values.title.trim() !== issue.title) change.title = values.title.trim();
  if (values.issueType !== issue.issueType) change.issueType = values.issueType as IssueChange["issueType"];
  if (issue.stateOfPlay !== null && values.stateOfPlay.trim() !== issue.stateOfPlay) change.stateOfPlay = values.stateOfPlay.trim();
  if (values.description.trim() !== (issue.description ?? "")) change.description = values.description.trim() === "" ? null : values.description.trim();
  return Object.keys(change).length === 0 ? undefined : change;
}

function createBodyOf(values: Values, prefill: IssuePrefill | undefined): IssueCreate {
  return {
    title: values.title.trim(), issueType: values.issueType as IssueCreate["issueType"], stateOfPlay: values.stateOfPlay.trim(),
    ...(values.description.trim() === "" ? {} : { description: values.description.trim() }),
    sensitivity: values.sensitivity as IssueCreate["sensitivity"],
    ...(values.scope === "" ? {} : { scope: values.scope }),
    ...(prefill === undefined ? {} : {
      fromInteraction: prefill.interaction.id,
      links: prefill.people.map((entry) => ({ person: entry.person, role: entry.role.id })),
    }),
  } as IssueCreate;
}

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

function IssueFields({ issue, prefill }: { issue?: IssueView; prefill?: IssuePrefill }) {
  const editing = issue !== undefined;
  const client = useIssuesClient();
  const write = useLibraryWrite();
  const [values, setValues] = useState<Values>(issue ? valuesOf(issue) : EMPTY);
  const [problems, setProblems] = useState<Partial<Record<FieldName, string>>>({});
  const controls = useRef<Partial<Record<FieldName, Control | null>>>({});
  const set = (name: FieldName, value: string) => setValues((current) => ({ ...current, [name]: value }));
  const required = editing ? REQUIRED_ON_EDIT : REQUIRED_ON_CREATE;

  async function save() {
    const found = issueFieldProblems(values, editing);
    setProblems(found);
    const first = Object.keys(found)[0] as FieldName | undefined;
    if (first !== undefined) { controls.current[first]?.focus(); return; }
    if (issue === undefined) {
      const created = await write.send(JSON.stringify(values), (key) => client.createIssue(key, createBodyOf(values, prefill)));
      if (created !== undefined) navigate(issuePathOf(created.id));
      return;
    }
    const change = changeOf(values, issue);
    if (change === undefined) { navigate(issuePathOf(issue.id)); return; }
    const saved = await write.send(JSON.stringify(change), (key) => client.updateIssue(key, issue.id, issue.version, change));
    if (saved !== undefined) navigate(issuePathOf(issue.id));
  }

  const message = write.problem && libraryProblemMessage(write.problem);
  const refusedField = write.problem?.kind === "bad_request" ? formFieldOf(write.problem.field) : undefined;
  const errorOf = (name: FieldName) => problems[name] ?? (refusedField === name ? message?.lines[0] : undefined);
  const field = (name: FieldName) => ({
    label: LABELS[name], required: required.includes(name), error: errorOf(name), value: values[name], onChange: (value: string) => set(name, value),
    controlRef: (element: Control | null) => { controls.current[name] = element; },
  });
  return (
    <form className="form-stack" data-testid="issue-form" aria-label={editing ? "Edit issue" : "New issue"} noValidate onSubmit={(event) => { event.preventDefault(); void save(); }}>
      <FormSection title="About the issue">
        <TextInput {...field("title")} />
        <SelectField {...field("issueType")} choices={TYPE_CHOICES} placeholder="Choose a type" />
        <TextArea {...field("stateOfPlay")} hint={STATE_OF_PLAY_HINT} maxLength={LIMITS.stateOfPlay} />
        <TextArea {...field("description")} maxLength={LIMITS.description} />
      </FormSection>
      {!editing && (
        <FormSection title="Who can see it">
          <SelectField {...field("sensitivity")} choices={SENSITIVITY_CHOICES} />
          <SelectField {...field("scope")} choices={TEAM_CHOICES} placeholder="My team" />
        </FormSection>
      )}
      {prefill !== undefined && (
        <FormSection title={`People from ${prefill.interaction.title}`}>
          <ul className="line-list" data-testid="issue-prefill-people">
            {prefill.people.map((entry) => <li key={entry.person}>{entry.displayName} · {entry.role.name}</li>)}
          </ul>
        </FormSection>
      )}
      {!write.saving && message && refusedField === undefined && <FormProblem message={message} />}
      <ActionBar
        secondary={<SecondaryButton label="Cancel" onClick={() => navigate(issue ? issuePathOf(issue.id) : ISSUES_PATH)} disabled={write.saving} />}
        primary={<SaveButton saving={write.saving} />}
      />
    </form>
  );
}

/** `interaction` in the address names the meeting a new issue starts from. Only an id is read from it. */
function interactionOfAddress(): string | undefined {
  const value = new URLSearchParams(window.location.search).get("interaction");
  return value !== null && /^[0-9a-f-]{36}$/i.test(value) ? value : undefined;
}

export function IssueForm({ id }: { id?: string }) {
  const client = useIssuesClient();
  const interaction = id === undefined ? interactionOfAddress() : undefined;
  const { state, tryAgain } = useRegisterRead(`issue-form:${id ?? "new"}:${interaction ?? ""}`, async () => ({
    issue: id === undefined ? undefined : await client.getIssue(id),
    prefill: interaction === undefined ? undefined : await client.prefillIssueFromInteraction(interaction),
  }));
  if (state.status === "failed" && state.kind === "not_found") return <NotFoundRecord />;
  return (
    <Page>
      <ReadStateView state={state} tryAgain={tryAgain}>
        {({ issue, prefill }) => <Card><IssueFields issue={issue} prefill={prefill} /></Card>}
      </ReadStateView>
    </Page>
  );
}
