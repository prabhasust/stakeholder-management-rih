// What the interaction form holds, and how it maps to and from the doors (F-016 UI-02; FR-013 to FR-017, FR-019).
// Plain data and plain functions: no React here.
import { canberraBoxValueOf, instantOfCanberraBoxValue } from "../../shared/format/date-time";
import type { Choice } from "../../shared/theme-components/form-fields";
import { SENSITIVITY_CHOICES, TEAM_CHOICES } from "../register/register-form-parts";
import type { InteractionChange, InteractionCreate, InteractionTypeList, InteractionView } from "./interaction-client";
// A `.tsx` file although it draws nothing: the row, source and topic types it uses are declared beside their screens.
import type { PersonRow } from "./PeopleGrid";
import type { SourceChoice } from "./SourceChooser";
import type { HeldTopic } from "./TopicChooser";

/** The teams and levels the signed-in user may create at (CR-F016-08). */
export type CreationChoices = InteractionTypeList["creationChoices"];

export const TEXT_FIELDS =["summary", "notes", "decisions", "outcomes", "stakeholderViews"] as const;
export type TextFieldName = typeof TEXT_FIELDS[number];
export const TEXT_LABELS: Record<TextFieldName, string> = {
  summary: "Summary", notes: "Notes", decisions: "Decisions", outcomes: "Outcomes", stakeholderViews: "Stakeholder views",
};

/** Everything the form's boxes hold. */
export interface Values {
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

export const EMPTY_VALUES: Values = {
  type: "", occurredAt: "", subject: "", team: "", sensitivity: "general",
  texts: { summary: "", notes: "", decisions: "", outcomes: "", stakeholderViews: "" }, rows: [], source: { kind: "none", reference: "" }, topics: [],
};

/** The topics an interaction holds. A reference the door could not resolve is null and is not listed. */
export function heldTopicsOf(view: InteractionView): HeldTopic[] {
  return view.topics.flatMap((topic) => (topic === null ? [] : [topic]));
}

/** The people of an interaction as the form's rows: one for each person and role. */
function rowsOf(view: InteractionView): PersonRow[] {
  const withRole: PersonRow[] = view.people.flatMap((person) => person.links.map((link) => ({
    key: link.linkId, personId: person.id, displayName: person.displayName, personType: person.personType ?? "external", roleId: link.roleId,
    heldRoleName: person.roles.find((role) => role?.id === link.roleId)?.name,
  })));
  // A draft's person with no role yet is a row too, so the role can be added and a save cannot lose them.
  const withoutRole: PersonRow[] = (view.peopleWithoutRole ?? []).map((person) => ({
    key: `no-role-${person.id}`, personId: person.id, displayName: person.displayName, personType: person.personType, roleId: "",
  }));
  return [...withRole, ...withoutRole];
}

/** The values of an interaction the page read. A hidden box starts empty and stays out of every change. */
export function valuesOf(view: InteractionView): Values {
  const texts = { ...EMPTY_VALUES.texts };
  for (const name of TEXT_FIELDS) texts[name] = view.fields[name] ?? "";
  return {
    type: view.type.code, occurredAt: canberraBoxValueOf(view.occurredAt), subject: view.subject, team: "", sensitivity: view.sensitivity, texts,
    rows: rowsOf(view), source: { kind: view.source?.sourceType ?? "none", reference: "" }, topics: heldTopicsOf(view).map((topic) => topic.id),
  };
}

/** The source to send for a choice that names one item, or nothing. */
function newSourceOf(choice: SourceChoice): Pick<InteractionCreate, "source"> {
  if (choice.reference.trim() === "" || choice.kind === "none" || choice.kind === "calendar-event") return {};
  return { source: { sourceType: choice.kind, reference: choice.reference.trim() } };
}

/**
 * The source as the doors take it: a new one only when a reference was given, `null` to take one away, and nothing when it
 * is as it was. A source the interaction already has is never sent back.
 */
function sourceChangeOf(before: SourceChoice, after: SourceChoice): Pick<InteractionChange, "source"> {
  if (after.kind === "none") return before.kind === "none" ? {} : { source: null };
  return newSourceOf(after);
}

/** The rows as one text, the same for the same people and roles in any order. */
export const peopleText = (rows: readonly PersonRow[]) => JSON.stringify(rows.map((row) => `${row.personId} ${row.roleId}`).sort());
/** Ids as one text, the same in any order. */
export const idsText = (ids: readonly string[]) => JSON.stringify([...ids].sort());

/** The people as the doors take them. The form does not save while a row has no role. */
// A row that came from a shown suggestion says which one (F-015 FR-014); the form never sends a role source, the backend works it out.
const peopleOf = (rows: readonly PersonRow[]) => rows.map((row) => ({
  person: row.personId, role: row.roleId, ...(row.suggestionId === undefined ? {} : { suggestion: row.suggestionId }),
}));

/**
 * What changed since the page was read, as the change door takes it: only the properties that differ. So a date and time
 * the user did not touch is never sent, and a text field hidden from the user (`masked`) is never named.
 */
export function changeOf(before: Values, after: Values, masked: readonly string[], rejectedSuggestions: readonly string[] = []): InteractionChange {
  const fields: Record<string, string> = {};
  for (const name of TEXT_FIELDS) if (!masked.includes(name) && after.texts[name] !== before.texts[name]) fields[name] = after.texts[name];
  return {
    ...(after.type !== before.type ? { type: after.type } : {}),
    ...(after.occurredAt !== before.occurredAt ? { occurredAt: instantOfCanberraBoxValue(after.occurredAt) } : {}),
    ...(after.subject !== before.subject ? { subject: after.subject.trim() } : {}),
    ...(Object.keys(fields).length > 0 ? { fields } : {}),
    ...(peopleText(before.rows) === peopleText(after.rows) ? {} : { people: peopleOf(after.rows) }),
    // The shown suggestions the user removed, recorded as rejected with the same save (F-015 FR-014).
    ...(rejectedSuggestions.length === 0 ? {} : { rejectedSuggestions: [...rejectedSuggestions] }),
    // The whole new list, as the door takes it; nothing when the topics are as they were.
    ...(idsText(before.topics) === idsText(after.topics) ? {} : { topics: after.topics }),
    ...sourceChangeOf(before.source, after.source),
  };
}

/** The teams the user may create in, in the hub's words and order. */
export function teamChoicesOf(creationChoices: CreationChoices): Choice[] {
  return TEAM_CHOICES.filter((team) => creationChoices.some((allowed) => allowed.team === team.value));
}

/** The levels the user may create at in one team, lowest first; none until a team is chosen. */
export function levelChoicesOf(creationChoices: CreationChoices, team: string): Choice[] {
  const levels: readonly string[] = creationChoices.find((allowed) => allowed.team === team)?.sensitivities ?? [];
  return SENSITIVITY_CHOICES.filter((level) => levels.includes(level.value));
}

/**
 * The values with the team chosen. A level that team does not allow is taken off, not swapped for another one: the user
 * chooses again, so an interaction is never saved as less sensitive than they meant without their knowing.
 */
export function withTeam(values: Values, team: string, creationChoices: CreationChoices): Values {
  const isAllowed = team === "" || levelChoicesOf(creationChoices, team).some((level) => level.value === values.sensitivity);
  return { ...values, team, sensitivity: isAllowed ? values.sensitivity : "" };
}

/** A new interaction as the create door takes it: empty text boxes, and any hidden from the user, are left out. */
export function createOf(values: Values, hidden: readonly string[]): InteractionCreate {
  const sent = TEXT_FIELDS.filter((name) => !hidden.includes(name) && values.texts[name].trim() !== "");
  const fields = Object.fromEntries(sent.map((name) => [name, values.texts[name]]));
  return {
    type: values.type, occurredAt: instantOfCanberraBoxValue(values.occurredAt), subject: values.subject.trim(),
    people: peopleOf(values.rows),
    scope: values.team as InteractionCreate["scope"], sensitivity: values.sensitivity as InteractionCreate["sensitivity"],
    ...(Object.keys(fields).length > 0 ? { fields } : {}),
    ...(values.topics.length > 0 ? { topics: values.topics } : {}),
    ...newSourceOf(values.source),
  };
}
