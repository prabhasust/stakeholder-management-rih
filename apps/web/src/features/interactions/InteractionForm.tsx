// The interaction form, to log a new interaction or change one (F-016 UI-02; FR-013 to FR-017, FR-019, FR-025, FR-028):
// - New: opened from the header's quick create or from a record page's "Log interaction"; from a person's page the person
//   is added to it (`usePreLinkedPerson`). Save makes a Draft owned by the signed-in user (the door decides, never this form).
// - Edit (`editId`): what is held is shown; only what changed is sent, on the version the page read (If-Match). After a
//   conflict, "Reload" reads it again and keeps what the user typed (`reapply-typed-values.ts`).
// - A new interaction offers only the teams the user may create in and the chosen team's levels, and no box for a text
//   field hidden from them (CR-F016-08). A user who may create nowhere is told so instead of being shown the form.
// - Type, Date and time, Subject, Team and (once taken off by a change of team) Sensitivity are required; each says so in words and focus goes to the first one at fault.
//   A refusal from the hub that names a field is announced beside it and focus goes there too.
// - Date and time is Canberra time, shown and read, whatever the browser's own time zone (FR-028).
// - Summary, Notes, Decisions, Outcomes and Stakeholder views are five boxes. A box the user may not read is shown as
//   "Hidden" and cannot be changed (the text never reached the screen). Next to Notes and Stakeholder views is the
//   professional-and-factual reminder (BRU-14).
// - One save is one user action with one Idempotency-Key, reused by its retries (F-013 FR-024).
// - What each box holds and what is sent for it is in `interaction-form-values.ts`.
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { LoadingState } from "../../shared/components/LoadingState";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { NotFoundRecord } from "../../shared/records/NotFoundRecord";
import { problemMessage, type ProblemKind } from "../../shared/records/problem-messages";
import { useNarrowScreen } from "../../shared/records/RecordPage";
import { useSave } from "../../shared/records/useSave";
import { goBackOr, navigate } from "../../shared/shell/routing";
import { ActionBar } from "../../shared/theme-components/ActionBar";
import { FormField, SelectField, TextInput, type Choice } from "../../shared/theme-components/form-fields";
import { FormSection } from "../../shared/theme-components/FormSection";
import "../../shared/theme-components/theme-components.css";
import { FieldGrid, FormProblem, SaveButton } from "../register/register-form-parts";
import "./interactions.css";
import { useReferenceChoices } from "../register/useRegisterChoices";
import type { ReferenceList } from "../register/register-client";
import {
  changeOf, createOf, EMPTY_VALUES, heldTopicsOf, levelChoicesOf, teamChoicesOf, TEXT_FIELDS, TEXT_LABELS, withTeam,
  type TextFieldName, type Values,
} from "./interaction-form-values";
import { MAX_SUBJECT_LENGTH } from "./interaction-client";
import {
  FORM_WORDS, RELOAD_WORDS, SOURCE_FORM_WORDS, UNKNOWN_OUTCOME_RELOAD_WORDS, fieldProblemWords, interactionSaveMessage, knownRefusalOf, neededWords,
} from "./interaction-messages";
import { useInteractionClient } from "./interaction-session";
import { LoadStatus } from "./LoadStatus";
import { PeopleGrid, type PersonRow } from "./PeopleGrid";
import { SourceChooser } from "./SourceChooser";
import { TopicChooser } from "./TopicChooser";
import { useEditedInteraction } from "./useEditedInteraction";
import { usePreLinkedPerson } from "./usePreLinkedPerson";
import { useRoleSuggestions } from "./useRoleSuggestions";
import { W18_SUGGESTIONS_FAILED, W21_MORE_SUGGESTED } from "../../shared/role-lens/role-lens-words";
import { useTypeChoices } from "./useTypeChoices";

const INTERACTIONS_PATH = "/interactions";

/** The two boxes that hold opinion, and so carry the reminder. */
const OPINION_FIELDS: readonly TextFieldName[] = ["notes", "stakeholderViews"];

type RequiredName = "type" | "occurredAt" | "subject" | "team" | "sensitivity";
const REQUIRED_LABELS: Record<RequiredName, string> = {
  type: "Type", occurredAt: "Date and time", subject: "Subject", team: "Team", sensitivity: "Sensitivity",
};
/** The order the fields are shown in, so focus goes to the first one at fault. */
const REQUIRED_ORDER: readonly RequiredName[] = ["type", "occurredAt", "subject", "team", "sensitivity"];
type FormFieldName = RequiredName | "people" | "source";
/** The names the door gives a field in a refusal, as the form names them. */
const FORM_FIELD_OF: Record<string, FormFieldName> = {
  type: "type", occurredAt: "occurredAt", subject: "subject", scope: "team", people: "people", sensitivity: "sensitivity", source: "source",
};

/** What the form itself finds wrong before anything is sent, in the order of the fields. */
function formProblemsOf(values: Values, editing: boolean): [RequiredName, string][] {
  return REQUIRED_ORDER.flatMap((name): [RequiredName, string][] => {
    // Team and sensitivity are set once, when the interaction is made.
    if (editing && (name === "team" || name === "sensitivity")) return [];
    if (values[name].trim() === "") return [[name, neededWords(REQUIRED_LABELS[name])]];
    if (name === "subject" && values.subject.trim().length > MAX_SUBJECT_LENGTH) return [[name, FORM_WORDS.subjectTooLong(MAX_SUBJECT_LENGTH)]];
    return [];
  });
}

/** The values with the person added at the top, unless the user has already added them. */
function withPerson(values: Values, row: PersonRow): Values {
  if (values.rows.some((held) => held.personId === row.personId)) return values;
  return { ...values, rows: [row, ...values.rows] };
}

/** The active values of a reference list, with a way to read them again. */
function useRetryableChoices(list: ReferenceList) {
  const [attempt, setAttempt] = useState(0);
  const state = useReferenceChoices(list, attempt);
  return { state, tryAgain: () => setAttempt((count) => count + 1) };
}

/** A text box: its own label, error and hint, and "Hidden" when the user may not read it. */
function TextAreaField({ label, value, onChange, hint, hidden }: { label: string; value: string; onChange: (value: string) => void; hint?: string; hidden: boolean }) {
  return (
    <FormField
      label={label} hint={hidden ? FORM_WORDS.hidden : hint}
      control={(control) => (
        <textarea
          {...control} className="form-control form-text-area" rows={4} maxLength={4000} value={hidden ? "" : value} disabled={hidden}
          onChange={(event: ChangeEvent<HTMLTextAreaElement>) => onChange(event.target.value)}
        />
      )}
    />
  );
}

/** Shown in place of the new form to a user who may not create an interaction anywhere. */
function CannotLog() {
  return (
    <div>
      <p role="alert">{FORM_WORDS.cannotLog}</p>
      <SecondaryButton label="Go back" onClick={() => goBackOr(INTERACTIONS_PATH)} />
    </div>
  );
}

/** The edit form could not read the interaction at all. */
function CouldNotOpen({ kind, tryAgain }: { kind: ProblemKind; tryAgain: () => void }) {
  if (kind === "not_found") return <NotFoundRecord />;
  if (kind === "not_allowed") return <ErrorState message={problemMessage(kind, "read").lines.join(" ")} />;
  return <ErrorState message={FORM_WORDS.openFailed} onTryAgain={tryAgain} />;
}

export function InteractionForm({ editId }: { editId?: string }) {
  const client = useInteractionClient();
  const narrow = useNarrowScreen();
  const types = useTypeChoices();
  const roles = useRetryableChoices("role");
  const topics = useRetryableChoices("topic");
  const { state, save, clear } = useSave();
  const editing = editId !== undefined;
  const [values, setValues] = useState<Values>(EMPTY_VALUES);
  const edited = useEditedInteraction(editId, setValues);
  const preLinked = usePreLinkedPerson(!editing, (row) => setValues((current) => withPerson(current, row)));
  const [formProblems, setFormProblems] = useState<Partial<Record<RequiredName, string>>>({});
  const [sourceNeeded, setSourceNeeded] = useState(false);
  const [rolesChecked, setRolesChecked] = useState(false);
  const [changedMeanwhile, setChangedMeanwhile] = useState<readonly string[]>([]);
  // F-015 FR-014: the suggestions shown to the owner of a draft become rows; a removed one is sent as rejected with the save.
  const [removedSuggestions, setRemovedSuggestions] = useState<readonly string[]>([]);
  const suggestions = useRoleSuggestions(editId, edited.held?.view.status === "draft", (rows) => setValues((current) => ({
    ...current, rows: [...current.rows, ...rows.filter((row) => !current.rows.some((held) => held.suggestionId === row.suggestionId))],
  })));
  const controls = useRef<Partial<Record<FormFieldName, HTMLInputElement | HTMLSelectElement | null>>>({});
  const notice = useRef<HTMLDivElement>(null);
  // The values as they are now, for a reply that arrives after the user has typed more.
  const latestTyped = useRef(values);
  latestTyped.current = values;

  const failed = state.results.find((entry) => entry.result.state === "failed")?.result;
  const failure = failed?.state === "failed" ? { kind: failed.kind, field: failed.field, detail: failed.detail } : undefined;
  const failedField = failure?.kind === "bad_request" && failure.field !== undefined ? FORM_FIELD_OF[failure.field] : undefined;

  // A refusal that names a field moves focus to it (WCAG 2.4.3).
  useEffect(() => {
    if (failedField !== undefined) controls.current[failedField]?.focus();
  }, [state.results]);

  // "Reload" goes away once it has worked, so focus moves to what it found.
  useEffect(() => {
    if (changedMeanwhile.length > 0) notice.current?.focus();
  }, [changedMeanwhile]);

  if (editing && edited.held === undefined) {
    return edited.failure === undefined ? <LoadingState /> : <CouldNotOpen kind={edited.failure} tryAgain={edited.openAgain} />;
  }
  if (!editing && types.creationChoices?.length === 0) return <CannotLog />;
  const held = edited.held;
  const creationChoices = types.creationChoices ?? [];

  const masked: readonly string[] = held?.view.maskedFields ?? [];
  // An edit shows a hidden box as "Hidden". A new interaction has no box for it, and none at all until that is known.
  const hidden: readonly string[] = types.hiddenFields ?? [];
  const offeredTexts = editing ? TEXT_FIELDS : TEXT_FIELDS.filter((name) => types.hiddenFields !== undefined && !hidden.includes(name));
  const typeChoices: readonly Choice[] = held !== undefined && !types.choices.some((choice) => choice.value === held.view.type.code)
    ? [...types.choices, { value: held.view.type.code, label: `${held.view.type.name}${held.view.type.retired ? " (retired)" : ""}` }]
    : types.choices;

  /** Who is on a row with no role, each once. */
  // A suggested row the person has not confirmed, changed or removed has no role of its own yet (F-015 W-19).
  const needingRole = [...new Set(values.rows.filter((row) => row.roleId === "" || row.undecided === true).map((row) => row.displayName))];
  // A draft's suggestions that could not be loaded stop the save: it would be refused (W-18).
  const suggestionsBlock = suggestions.state.status === "failed" || suggestions.state.status === "loading";

  async function onSave() {
    // The person the form was opened for is still on the way: saving now would leave them out.
    if (preLinked.status === "loading") return;
    if (suggestionsBlock) return;
    setRolesChecked(true);
    setChangedMeanwhile([]);
    const problems = formProblemsOf(values, editing);
    setFormProblems(Object.fromEntries(problems));
    if (problems.length > 0) {
      controls.current[problems[0][0]]?.focus();
      return;
    }
    // A kind chosen with nothing pasted or picked names no item; an existing source left as it is needs nothing.
    const { kind, reference } = values.source;
    const keepsSource = held !== undefined && kind === held.before.source.kind;
    const namesNothing = (kind === "email" || kind === "document") && reference.trim() === "" && !keepsSource;
    setSourceNeeded(namesNothing);
    if (namesNothing || needingRole.length > 0) return;
    let savedId: string | undefined;
    if (editId !== undefined && held !== undefined) {
      const change = changeOf(held.before, values, masked, removedSuggestions);
      // Nothing changed: there is nothing to save, so the page opens as it is.
      if (Object.keys(change).length === 0) return navigate(`${INTERACTIONS_PATH}/${editId}`);
      await save([{
        id: "change", label: "Interaction", value: JSON.stringify(change),
        send: async (key) => { savedId = (await client.sendWrite({ idempotencyKey: key }, { method: "PATCH", id: editId, ifMatch: held.view.version, body: change })).id; },
      }]);
    } else {
      const body = createOf(values, hidden);
      await save([{
        id: "create", label: "Interaction", value: JSON.stringify(body),
        send: async (key) => { savedId = (await client.sendWrite({ idempotencyKey: key }, { method: "POST", body })).id; },
      }]);
    }
    if (savedId !== undefined) navigate(`${INTERACTIONS_PATH}/${savedId}`);
  }

  async function reload() {
    const words = failure?.kind === "outcome_unknown" ? UNKNOWN_OUTCOME_RELOAD_WORDS : RELOAD_WORDS;
    const reapplied = await edited.readAgain(() => latestTyped.current, words);
    if (reapplied === undefined) return;
    setValues(reapplied.values);
    setChangedMeanwhile(reapplied.lines);
    // The conflict message was about the version that has just been replaced.
    clear();
  }

  const failureWords = failure === undefined ? undefined : interactionSaveMessage(failure);
  /** True when the hub, not the form, is what refused this field: it is then announced. */
  const isRefused = (field: FormFieldName) => failedField === field && formProblems[field as RequiredName] === undefined;
  const errorBeside = (field: FormFieldName) => {
    if (formProblems[field as RequiredName] !== undefined) return formProblems[field as RequiredName];
    if (failedField !== field || failure?.field === undefined) return undefined;
    // A reason the screen knows is shown as the hub gave it (FR-019, FR-021).
    return knownRefusalOf(failure.detail) ?? fieldProblemWords(failure.field);
  };

  const set = (name: "type" | "occurredAt" | "subject" | "sensitivity") => (value: string) => setValues((current) => ({ ...current, [name]: value }));
  const setTeam = (team: string) => setValues((current) => withTeam(current, team, creationChoices));
  const control = (name: FormFieldName) => (element: HTMLInputElement | HTMLSelectElement | null) => { controls.current[name] = element; };
  const setText = (name: TextFieldName) => (value: string) => setValues((current) => ({ ...current, texts: { ...current.texts, [name]: value } }));
  const fault = (field: FormFieldName) => ({ error: errorBeside(field), announceError: isRefused(field), controlRef: control(field) });

  return (
    <div data-testid="interaction-form">
      <form
        aria-label={editing ? "Change interaction" : "Log an interaction"} noValidate
        onSubmit={(event) => { event.preventDefault(); void onSave(); }}
        className="theme-card interaction-form"
      >
        {editing && (
          <div ref={notice} role="status" tabIndex={-1} data-testid="changed-meanwhile">
            {changedMeanwhile.map((line) => <p key={line}>{line}</p>)}
          </div>
        )}
        <FormSection title="About the interaction">
          <FieldGrid narrow={narrow}>
            <SelectField label="Type" required value={values.type} onChange={set("type")} choices={typeChoices} placeholder="Choose a type" {...fault("type")} />
            <TextInput label="Date and time" required type="datetime-local" value={values.occurredAt} onChange={set("occurredAt")} {...fault("occurredAt")} />
            <TextInput label="Subject" required value={values.subject} onChange={set("subject")} {...fault("subject")} />
            {!editing && <SelectField label="Team" required value={values.team} onChange={setTeam} choices={teamChoicesOf(creationChoices)} placeholder="Choose a team" {...fault("team")} />}
            {!editing && (
              <SelectField
                label="Sensitivity" value={values.sensitivity} onChange={set("sensitivity")} choices={levelChoicesOf(creationChoices, values.team)}
                placeholder={values.team === "" ? FORM_WORDS.teamFirst : "Choose a sensitivity"} {...fault("sensitivity")}
              />
            )}
          </FieldGrid>
        </FormSection>
        <LoadStatus
          isLoading={types.isLoading} isFailed={types.failed} loadingWords={editing ? FORM_WORDS.typesLoading : FORM_WORDS.newChoicesLoading}
          failedWords={editing ? FORM_WORDS.typesFailed : FORM_WORDS.newChoicesFailed} retryLabel="Try again" onTryAgain={types.tryAgain}
        />
        <LoadStatus
          isLoading={preLinked.status === "loading"} isFailed={preLinked.status === "failed"} loadingWords={FORM_WORDS.preLinkLoading}
          failedWords={FORM_WORDS.preLinkFailed} retryLabel="Try adding them again" onTryAgain={preLinked.tryAgain}
        />
        <LoadStatus
          isLoading={roles.state.status === "loading"} isFailed={roles.state.status === "failed"} loadingWords={FORM_WORDS.rolesLoading}
          failedWords={FORM_WORDS.rolesFailed} retryLabel="Try the roles again" onTryAgain={roles.tryAgain}
        />
        <LoadStatus
          isLoading={false} isFailed={suggestions.state.status === "failed"} failedWords={W18_SUGGESTIONS_FAILED}
          retryLabel="Try again" onTryAgain={suggestions.tryAgain}
        />
        <PeopleGrid
          rows={values.rows} onChange={(rows) => setValues((current) => ({ ...current, rows }))}
          onSuggestionRemoved={(id) => setRemovedSuggestions((current) => [...current, id])}
          roles={roles.state.status === "ready" ? roles.state.choices : undefined}
          error={rolesChecked && needingRole.length > 0 ? FORM_WORDS.roleNeeded(needingRole) : errorBeside("people")}
        />
        {suggestions.state.status === "ready" && suggestions.state.more && <p role="status" data-testid="more-suggested">{W21_MORE_SUGGESTED}</p>}
        {offeredTexts.length > 0 && (
          <FormSection title="What happened">
            <FieldGrid narrow={narrow}>
              {offeredTexts.map((name) => (
                <TextAreaField
                  key={name} label={TEXT_LABELS[name]} value={values.texts[name]} onChange={setText(name)} hidden={masked.includes(name)}
                  hint={OPINION_FIELDS.includes(name) ? FORM_WORDS.reminder : undefined}
                />
              ))}
            </FieldGrid>
          </FormSection>
        )}
        <LoadStatus
          isLoading={topics.state.status === "loading"} isFailed={topics.state.status === "failed"} loadingWords={FORM_WORDS.topicsLoading}
          failedWords={FORM_WORDS.topicsFailed} retryLabel="Try the topics again" onTryAgain={topics.tryAgain}
        />
        <TopicChooser
          active={topics.state.status === "ready" ? topics.state.choices : []} held={held === undefined ? [] : heldTopicsOf(held.view)}
          selected={values.topics} onChange={(selected) => setValues((current) => ({ ...current, topics: selected }))}
        />
        <SourceChooser
          value={values.source} keptKind={held?.before.source.kind}
          onChange={(source) => { setSourceNeeded(false); setValues((current) => ({ ...current, source })); }}
          {...fault("source")} error={sourceNeeded ? SOURCE_FORM_WORDS.needed : errorBeside("source")}
        />
        {!state.saving && failure && failedField === undefined && failureWords && (
          <div>
            <FormProblem message={failureWords} />
            {edited.failure !== undefined && <p role="alert">{FORM_WORDS.openFailed}</p>}
            {editing && failureWords.action === "reload" && <SecondaryButton label="Reload" onClick={() => void reload()} disabled={edited.isReading} />}
          </div>
        )}
        <ActionBar
          secondary={<SecondaryButton label="Cancel" onClick={() => (editing ? navigate(`${INTERACTIONS_PATH}/${editId}`) : goBackOr(INTERACTIONS_PATH))} disabled={state.saving} />}
          primary={<SaveButton saving={state.saving} disabled={suggestions.state.status === "failed"} />}
        />
      </form>
    </div>
  );
}
