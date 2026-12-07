// After a save conflict, or a save whose outcome is not known, the interaction is read again and what the user typed is
// put back on top of it (F-016 FR-017, FR-028). Three versions are compared, one part of the form at a time:
// - `before`: what the form was opened with;
// - `typed`:  what the form holds now;
// - `latest`: what the hub holds now.
// A part the user changed keeps their value; every other part takes the hub's. The user is told which parts changed
// meanwhile, and which of those saving would now replace. The caller chooses the words, because after an unknown
// outcome the change may be the user's own.
import { formatDate, formatTime } from "../../shared/format/date-time";
import type { InteractionView } from "./interaction-client";
import { heldTopicsOf, idsText, peopleText, TEXT_FIELDS, TEXT_LABELS, type Values } from "./interaction-form-values";
import { FORM_WORDS, type ReloadWords } from "./interaction-messages";

interface FormPart {
  label: string;
  /** The part as one text, to tell whether two versions differ. */
  textOf: (values: Values) => string;
  /** `into` with this part taken from `from`. */
  copy: (from: Values, into: Values) => Values;
  /**
   * Their value in words. Left out for the source only: the view gives just its type, so another email or document of
   * the same type cannot be told from the one the form was opened with.
   */
  theirWords?: (view: InteractionView) => string;
}

/** Their people, each with their roles, so a change of role alone can be seen. */
function peopleWords(view: InteractionView): string {
  const withRole = view.people.map((person) => {
    const roles = person.roles.flatMap((role) => (role === null ? [] : [role.name]));
    return roles.length === 0 ? person.displayName : `${person.displayName} (${roles.join(" and ")})`;
  });
  const withoutRole = (view.peopleWithoutRole ?? []).map((person) => `${person.displayName} (${FORM_WORDS.noRoleYet.toLowerCase()})`);
  return [...withRole, ...withoutRole].join(", ");
}

const PARTS: readonly FormPart[] = [
  {
    label: "Type", textOf: (values) => values.type, copy: (from, into) => ({ ...into, type: from.type }),
    theirWords: (view) => view.type.name,
  },
  {
    label: "Date and time", textOf: (values) => values.occurredAt, copy: (from, into) => ({ ...into, occurredAt: from.occurredAt }),
    theirWords: (view) => `${formatDate(view.occurredAt)}, ${formatTime(view.occurredAt)}`,
  },
  {
    label: "Subject", textOf: (values) => values.subject, copy: (from, into) => ({ ...into, subject: from.subject }),
    theirWords: (view) => view.subject,
  },
  ...TEXT_FIELDS.map((name): FormPart => ({
    label: TEXT_LABELS[name], textOf: (values) => values.texts[name],
    copy: (from, into) => ({ ...into, texts: { ...into.texts, [name]: from.texts[name] } }),
    theirWords: (view) => view.fields[name] ?? "",
  })),
  { label: "People", textOf: (values) => peopleText(values.rows), copy: (from, into) => ({ ...into, rows: from.rows }), theirWords: peopleWords },
  {
    label: "Topics", textOf: (values) => idsText(values.topics), copy: (from, into) => ({ ...into, topics: from.topics }),
    theirWords: (view) => heldTopicsOf(view).map((topic) => topic.name).join(", "),
  },
  { label: "Source", textOf: (values) => JSON.stringify(values.source), copy: (from, into) => ({ ...into, source: from.source }) },
];

export interface Reapplied {
  /** What the form shows now. */
  values: Values;
  /** What to tell the user, one sentence or two on each line. */
  lines: string[];
}

/** @param view the interaction as just read; `latest` is that view as form values */
export function reapplyTypedValues({ before, typed, latest, view, words }: {
  before: Values; typed: Values; latest: Values; view: InteractionView; words: ReloadWords;
}): Reapplied {
  let values = latest;
  const changedByThem: string[] = [];
  const replacedBySaving: string[] = [];
  let sourceMayHaveChanged = false;
  for (const part of PARTS) {
    const changedByUser = part.textOf(typed) !== part.textOf(before);
    const changedHere = part.textOf(latest) !== part.textOf(before);
    if (changedHere) changedByThem.push(part.label);
    if (!changedByUser) continue;
    values = part.copy(typed, values);
    if (part.theirWords === undefined) {
      // Theirs may differ without it showing, so the user is always told that saving replaces what is held.
      sourceMayHaveChanged = true;
      replacedBySaving.push(words.sourceReplaced);
    } else if (changedHere && part.textOf(latest) !== part.textOf(typed)) {
      replacedBySaving.push(words.bothChanged(part.label, part.theirWords(view)));
    }
  }
  // "Nothing was changed" is not said when a changed source could not be seen.
  const nothingSeen = sourceMayHaveChanged ? [] : [words.nothingHere];
  const summary = changedByThem.length === 0 ? nothingSeen : [words.changed(changedByThem)];
  return { values, lines: [...summary, ...replacedBySaving, words.kept] };
}
