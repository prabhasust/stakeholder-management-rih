// The interaction form, to log a new interaction or change one (F-016 UI-02; FR-013 to FR-016, FR-019, FR-025, FR-028):
// - New: opened from the header's quick create or from a person's timeline ("Log an interaction"), where the person is
//   already on it (`?person=<id>`). Save makes a Draft owned by the signed-in user (the door decides, never this form).
// - Edit (`editId`): what is held is shown; only what changed is sent, on the version the page read (If-Match).
// - Type, Date and time, Subject and Team are required; each says so in words and focus goes to the first one empty.
// - Date and time is Canberra time, shown and read, whatever the browser's own time zone (FR-028).
// - Summary, Notes, Decisions, Outcomes and Stakeholder views are five boxes. A box the user may not read is shown as
//   "Hidden" and cannot be changed (the text never reached the screen). Next to Notes and Stakeholder views is the
//   professional-and-factual reminder (BRU-14).
// - One save is one user action with one Idempotency-Key, reused by its retries (F-013 FR-024).
// - Source (T029): No source, an Email pasted as a link or id, or a Document chosen from the documents the user may open.
// - Topics (T033): the active topics of the `topic` list as check boxes; a retired one the interaction holds stays ticked.
// - Type (T043): the active types the door lists and, when editing, the type the interaction holds (marked retired when
//   it is).
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { LoadingState } from "../../shared/components/LoadingState";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { canberraBoxValueOf, instantOfCanberraBoxValue } from "../../shared/format/date-time";
import { useNarrowScreen } from "../../shared/records/RecordPage";
import { useSave } from "../../shared/records/useSave";
import { goBackOr, navigate } from "../../shared/shell/routing";
import {
  FieldFrame, FieldGrid, FormProblem, SaveButton, SelectField, SENSITIVITY_CHOICES, TEAM_CHOICES, TextField, type Choice,
} from "../register/register-form-parts";
import { useRegisterClient } from "../register/register-session";
import { useReferenceChoices } from "../register/useRegisterChoices";
import type { InteractionChange, InteractionCreate, InteractionView } from "./interaction-client";
import { FORM_WORDS, SOURCE_FORM_WORDS, confirmRuleWordsOf, fieldProblemWords,interactionSaveMessage, neededWords, timelineProblemMessage } from "./interaction-messages";
import { useInteractionClient } from "./interaction-session";
import { PeopleGrid, type PersonRow } from "./PeopleGrid";
import { SourceChooser, type SourceChoice } from "./SourceChooser";
import { TopicChooser, type HeldTopic } from "./TopicChooser";
import { useTypeChoices } from "./useTypeChoices";

const INTERACTIONS_PATH = "/interactions";

const TEXT_FIELDS = ["summary", "notes", "decisions", "outcomes", "stakeholderViews"] as const;
type TextFieldName = typeof TEXT_FIELDS[number];
const TEXT_LABELS: Record<TextFieldName, string> = {
  summary: "Summary", notes: "Notes", decisions: "Decisions", outcomes: "Outcomes", stakeholderViews: "Stakeholder views",
};
/** The two boxes that hold opinion, and so carry the reminder. */
const OPINION_FIELDS: readonly TextFieldName[] = ["notes", "stakeholderViews"];

type RequiredName = "type" | "occurredAt" | "subject" | "team";
const REQUIRED_LABELS: Record<RequiredName, string> = { type: "Type", occurredAt: "Date and time", subject: "Subject", team: "Team" };
/** The order the fields are shown in, so focus goes to the first one at fault. */
const REQUIRED_ORDER: readonly RequiredName[] = ["type", "occurredAt", "subject", "team"];
/** The names the door gives a field in a refusal, as the form names them. */
const FORM_FIELD_OF: Record<string, RequiredName | "people" | "sensitivity" | "source"> = {
  type: "type", occurredAt: "occurredAt", subject: "subject", scope: "team", people: "people", sensitivity: "sensitivity", source: "source",
};

interface Values {
  type: string;
  occurredAt: string;
  subject: string;
  team: string;
  sensitivity: string;
  texts: Record<TextFieldName, string>;
  rows: PersonRow[];
  /** The source chosen. An interaction that already has one starts with its kind and no reference (it is never sent back). */
  source: SourceChoice;
  /** The ids of the topics ticked. */
  topics: string[];
}

const EMPTY: Values = {
  type: "", occurredAt: "", subject: "", team: "", sensitivity: "general",
  texts: { summary: "", notes: "", decisions: "", outcomes: "", stakeholderViews: "" }, rows: [], source: { kind: "none", reference: "" }, topics: [],
};

/** The values of an interaction the page read. A hidden box starts empty and stays out of every change. */
function valuesOf(view: InteractionView): Values {
  const texts = { ...EMPTY.texts };
  for (const name of TEXT_FIELDS) texts[name] = view.fields[name] ?? "";
  const withRole: PersonRow[] = view.people.flatMap((person) => person.links.map((link) => ({
    key: link.linkId, personId: person.id, displayName: person.displayName, personType: person.personType ?? "external", roleId: link.roleId,
    heldRoleName: person.roles.find((role) => role?.id === link.roleId)?.name,
  })));
  // A draft's person with no role yet is a row too, so the role can be added and a save cannot lose them.
  const withoutRole: PersonRow[] = (view.peopleWithoutRole ?? []).map((person) => ({
    key: `no-role-${person.id}`, personId: person.id, displayName: person.displayName, personType: person.personType, roleId: "",
  }));
  const rows = [...withRole, ...withoutRole];
  const source: SourceChoice = { kind: view.source?.sourceType ?? "none", reference: "" };
  const topics = heldTopicsOf(view).map((topic) => topic.id);
  return { type: view.type.code, occurredAt: canberraBoxValueOf(view.occurredAt), subject: view.subject, team: "", sensitivity: view.sensitivity, texts, rows, source, topics };
}

/** The topics an interaction holds. A reference the door could not resolve is null and is not listed. */
function heldTopicsOf(view: InteractionView): HeldTopic[] {
  return view.topics.flatMap((topic) => (topic === null ? [] : [topic]));
}

const sameIds = (first: readonly string[], second: readonly string[]) => JSON.stringify([...first].sort()) === JSON.stringify([...second].sort());

/**
 * The source as the doors take it: a new one only when a reference was given, `null` to take one away, and nothing when it
 * is as it was. A source the interaction already has is never sent back.
 */
function sourceChangeOf(before: SourceChoice, after: SourceChoice): Pick<InteractionChange, "source"> {
  if (after.kind === "none") return before.kind === "none" ? {} : { source: null };
  return newSourceOf(after);
}

/** The source to send for a choice that names one item, or nothing. */
function newSourceOf(choice: SourceChoice): Pick<InteractionCreate, "source"> {
  if (choice.reference.trim() === "" || choice.kind === "none" || choice.kind === "calendar-event") return {};
  return { source: { sourceType: choice.kind, reference: choice.reference.trim() } };
}

const pairsOf = (rows: readonly PersonRow[]) => rows.map((row) => `${row.personId} ${row.roleId}`).sort();
/** The people as the doors take them. The form does not save while a row has no role. */
const peopleOf = (rows: readonly PersonRow[]) => rows.map((row) => ({ person: row.personId, role: row.roleId }));

/** What changed since the page was read, as the change door takes it: only the properties that differ. */
function changeOf(before: Values, after: Values, masked: readonly string[]): InteractionChange {
  const fields: Record<string, string> = {};
  for (const name of TEXT_FIELDS) if (!masked.includes(name) && after.texts[name] !== before.texts[name]) fields[name] = after.texts[name];
  const peopleChanged = JSON.stringify(pairsOf(before.rows)) !== JSON.stringify(pairsOf(after.rows));
  return {
    ...(after.type !== before.type ? { type: after.type } : {}),
    ...(after.occurredAt !== before.occurredAt ? { occurredAt: instantOfCanberraBoxValue(after.occurredAt) } : {}),
    ...(after.subject !== before.subject ? { subject: after.subject.trim() } : {}),
    ...(Object.keys(fields).length > 0 ? { fields } : {}),
    ...(peopleChanged ? { people: peopleOf(after.rows) } : {}),
    // The whole new list, as the door takes it; nothing when the topics are as they were.
    ...(sameIds(before.topics, after.topics) ? {} : { topics: after.topics }),
    ...sourceChangeOf(before.source, after.source),
  };
}

function createOf(values: Values): InteractionCreate {
  const fields = Object.fromEntries(TEXT_FIELDS.filter((name) => values.texts[name].trim() !== "").map((name) => [name, values.texts[name]]));
  return {
    type: values.type, occurredAt: instantOfCanberraBoxValue(values.occurredAt), subject: values.subject.trim(),
    people: peopleOf(values.rows),
    scope: values.team as InteractionCreate["scope"], sensitivity: values.sensitivity as InteractionCreate["sensitivity"],
    ...(Object.keys(fields).length > 0 ? { fields } : {}),
    ...(values.topics.length > 0 ? { topics: values.topics } : {}),
    ...newSourceOf(values.source),
  };
}

/** A text box: its own label, error and hint, and "Hidden" when the user may not read it. */
function TextAreaField({ label, value, onChange, hint, hidden }: { label: string; value: string; onChange: (value: string) => void; hint?: string; hidden: boolean }) {
  return (
    <FieldFrame
      label={label} hint={hidden ? FORM_WORDS.hidden : hint}
      control={({ id, describedBy }) => (
        <textarea
          id={id} rows={4} maxLength={4000} value={hidden ? "" : value} disabled={hidden} aria-describedby={describedBy}
          onChange={(event: ChangeEvent<HTMLTextAreaElement>) => onChange(event.target.value)}
        />
      )}
    />
  );
}

/** The person named in `?person=<id>`, read as the user, as the first row of a new interaction. */
function usePreLinkedPerson(enabled: boolean): PersonRow | undefined {
  const register = useRegisterClient();
  const [row, setRow] = useState<PersonRow | undefined>(undefined);
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("person");
    if (!enabled || id === null) return;
    let current = true;
    register.getPersonRecord(id).then((record) => {
      if (current) setRow({ key: crypto.randomUUID(), personId: record.id, displayName: record.displayName ?? "", personType: record.details.personType, roleId: "" });
    }).catch(() => undefined); // a person who cannot be read is simply not added: the user searches for them
    return () => { current = false; };
  }, [enabled, register]);
  return row;
}

export function InteractionForm({ editId }: { editId?: string }) {
  const client = useInteractionClient();
  const narrow = useNarrowScreen();
  const types = useTypeChoices();
  const roles = useReferenceChoices("role");
  const topicChoices = useReferenceChoices("topic");
  const { state, save } = useSave();
  const editing = editId !== undefined;
  const [loaded, setLoaded] = useState<{ view: InteractionView; before: Values } | undefined>(undefined);
  const [loadFailure, setLoadFailure] = useState<unknown>(undefined);
  const [reloads, setReloads] = useState(0);
  const [values, setValues] = useState<Values>(EMPTY);
  const [needed, setNeeded] = useState<Partial<Record<RequiredName, string>>>({});
  const [sourceNeeded, setSourceNeeded] = useState(false);
  const [rolesChecked, setRolesChecked] = useState(false);
  const controls = useRef<Partial<Record<RequiredName, HTMLInputElement | HTMLSelectElement | null>>>({});
  const preLinked = usePreLinkedPerson(!editing);

  useEffect(() => {
    if (!editing) return;
    let current = true;
    setLoaded(undefined);
    client.getInteraction(editId).then((view) => {
      if (!current) return;
      const before = valuesOf(view);
      setLoaded({ view, before });
      setValues(before);
    }).catch((failure: unknown) => { if (current) setLoadFailure(failure); });
    return () => { current = false; };
  }, [client, editId, editing, reloads]);

  // The person the timeline was opened on joins the form once they are read, unless the user has added people already.
  useEffect(() => {
    if (preLinked !== undefined) setValues((current) => (current.rows.length === 0 ? { ...current, rows: [preLinked] } : current));
  }, [preLinked]);

  if (editing && loadFailure !== undefined) return <p role="alert">{timelineProblemMessage(loadFailure)}</p>;
  if (editing && loaded === undefined) return <LoadingState />;

  const masked: readonly string[] = loaded?.view.maskedFields ?? [];
  const typeChoices: readonly Choice[] = loaded !== undefined && !types.choices.some((choice) => choice.value === loaded.view.type.code)
    ? [...types.choices, { value: loaded.view.type.code, label: `${loaded.view.type.name}${loaded.view.type.retired ? " (retired)" : ""}` }]
    : types.choices;

  /** Who is on a row with no role, each once. */
  const needingRole = [...new Set(values.rows.filter((row) => row.roleId === "").map((row) => row.displayName))];

  async function onSave() {
    setRolesChecked(true);
    const required = REQUIRED_ORDER.filter((name) => (editing ? name !== "team" : true) && values[name].trim() === "");
    setNeeded(Object.fromEntries(required.map((name) => [name, neededWords(REQUIRED_LABELS[name])])));
    if (required.length > 0) {
      controls.current[required[0]]?.focus();
      return;
    }
    // A kind chosen with nothing pasted or picked names no item; an existing source left as it is needs nothing.
    const { kind, reference } = values.source;
    const keepsSource = editing && loaded !== undefined && kind === loaded.before.source.kind;
    const namesNothing = (kind === "email" || kind === "document") && reference.trim() === "" && !keepsSource;
    setSourceNeeded(namesNothing);
    if (namesNothing || needingRole.length > 0) return;
    let savedId: string | undefined;
    if (editing && loaded !== undefined) {
      const change = changeOf(loaded.before, values, masked);
      // Nothing changed: there is nothing to save, so the page opens as it is.
      if (Object.keys(change).length === 0) return navigate(`${INTERACTIONS_PATH}/${editId}`);
      await save([{
        id: "change", label: "Interaction", value: JSON.stringify(change),
        send: async (key) => { savedId = (await client.sendWrite({ idempotencyKey: key }, { method: "PATCH", id: editId, ifMatch: loaded.view.version, body: change })).id; },
      }]);
    } else {
      const body = createOf(values);
      await save([{
        id: "create", label: "Interaction", value: JSON.stringify(body),
        send: async (key) => { savedId = (await client.sendWrite({ idempotencyKey: key }, { method: "POST", body })).id; },
      }]);
    }
    if (savedId !== undefined) navigate(`${INTERACTIONS_PATH}/${savedId}`);
  }

  const failed = state.results.find((entry) => entry.result.state === "failed")?.result;
  const failure = failed?.state === "failed" ? { kind: failed.kind, field: failed.field, detail: failed.detail } : undefined;
  const failedField = failure?.kind === "bad_request" && failure.field !== undefined ? FORM_FIELD_OF[failure.field] : undefined;
  const failureWords = failure === undefined ? undefined : interactionSaveMessage(failure);
  const errorBeside = (field: RequiredName | "people" | "sensitivity" | "source") => {
    if (needed[field as RequiredName] !== undefined) return needed[field as RequiredName];
    if (failedField !== field || failure?.field === undefined) return undefined;
    // A change that would break the confirm rule of a confirmed interaction names the rule (FR-019, FR-021).
    return confirmRuleWordsOf(failure.detail) ?? fieldProblemWords(failure.field);
  };

  const set = (name: "type" | "occurredAt" | "subject" | "team" | "sensitivity") => (value: string) => setValues((current) => ({ ...current, [name]: value }));
  const control = (name: RequiredName) => (element: HTMLInputElement | HTMLSelectElement | null) => { controls.current[name] = element; };
  const setText = (name: TextFieldName) => (value: string) => setValues((current) => ({ ...current, texts: { ...current.texts, [name]: value } }));

  return (
    <div data-testid="interaction-form">
      <form
        aria-label={editing ? "Change interaction" : "Log an interaction"} noValidate
        onSubmit={(event) => { event.preventDefault(); void onSave(); }}
        style={{ margin: "var(--space-2) 0", display: "flex", flexDirection: "column", gap: "var(--space-1)" }}
      >
        <FieldGrid narrow={narrow}>
          <SelectField label="Type" required value={values.type} onChange={set("type")} choices={typeChoices} placeholder="Choose a type" error={errorBeside("type")} controlRef={control("type")} />
          <TextField label="Date and time" required type="datetime-local" value={values.occurredAt} onChange={set("occurredAt")} error={errorBeside("occurredAt")} controlRef={control("occurredAt")} />
          <TextField label="Subject" required value={values.subject} onChange={set("subject")} error={errorBeside("subject")} controlRef={control("subject")} />
          {!editing && <SelectField label="Team" required value={values.team} onChange={set("team")} choices={TEAM_CHOICES} placeholder="Choose a team" error={errorBeside("team")} controlRef={control("team")} />}
          {!editing && <SelectField label="Sensitivity" value={values.sensitivity} onChange={set("sensitivity")} choices={SENSITIVITY_CHOICES} error={errorBeside("sensitivity")} />}
        </FieldGrid>
        {types.failed && (
          <div role="alert">
            <p>{FORM_WORDS.typesFailed}</p>
            <SecondaryButton label="Try again" onClick={types.tryAgain} />
          </div>
        )}
        <PeopleGrid
          rows={values.rows} onChange={(rows) => setValues((current) => ({ ...current, rows }))}
          roles={roles.status === "ready" ? roles.choices : []}
          error={rolesChecked && needingRole.length > 0 ? FORM_WORDS.roleNeeded(needingRole) : errorBeside("people")}
        />
        <FieldGrid narrow={narrow}>
          {TEXT_FIELDS.map((name) => (
            <TextAreaField
              key={name} label={TEXT_LABELS[name]} value={values.texts[name]} onChange={setText(name)} hidden={masked.includes(name)}
              hint={OPINION_FIELDS.includes(name) ? FORM_WORDS.reminder : undefined}
            />
          ))}
        </FieldGrid>
        <TopicChooser
          active={topicChoices.status === "ready" ? topicChoices.choices : []} held={loaded === undefined ? [] : heldTopicsOf(loaded.view)}
          selected={values.topics} onChange={(topics) => setValues((current) => ({ ...current, topics }))}
        />
        <SourceChooser
          value={values.source} keptKind={loaded?.before.source.kind}
          onChange={(source) => { setSourceNeeded(false); setValues((current) => ({ ...current, source })); }}
          error={sourceNeeded ? SOURCE_FORM_WORDS.needed : errorBeside("source")}
        />
        {!state.saving && failure && failedField === undefined && failureWords && (
          <div>
            <FormProblem message={failureWords} />
            {failureWords.action === "reload" && <SecondaryButton label="Reload" onClick={() => setReloads((count) => count + 1)} />}
          </div>
        )}
        <div style={{ display: "flex", gap: "var(--space-1)" }}>
          <SaveButton saving={state.saving} />
          <SecondaryButton label="Cancel" onClick={() => (editing ? navigate(`${INTERACTIONS_PATH}/${editId}`) : goBackOr(INTERACTIONS_PATH))} disabled={state.saving} />
        </div>
      </form>
    </div>
  );
}
