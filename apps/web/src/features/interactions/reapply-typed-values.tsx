// After a save conflict the interaction is read again, and what the user typed is put back on top of it (F-016 FR-017,
// FR-028). Three versions are compared, one part of the form at a time:
// - `before`: what the form was opened with;
// - `typed`:  what the form holds now;
// - `latest`: what the hub holds after someone else's change.
// A part the user changed keeps their value; every other part takes the hub's. The user is told which parts changed
// meanwhile, and which of those saving would now replace.
import { formatDate, formatTime } from "../../shared/format/date-time";
import type { InteractionView } from "./interaction-client";
import { idsText, peopleText, TEXT_FIELDS, TEXT_LABELS, type Values } from "./interaction-form-values";
import { RELOAD_WORDS } from "./interaction-messages";

interface FormPart {
  label: string;
  /** The part as one text, to tell whether two versions differ. */
  textOf: (values: Values) => string;
  /** `into` with this part taken from `from`. */
  copy: (from: Values, into: Values) => Values;
  /** Their value in words, for the parts that are short enough to quote. */
  theirWords?: (view: InteractionView) => string;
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
  { label: "People", textOf: (values) => peopleText(values.rows), copy: (from, into) => ({ ...into, rows: from.rows }) },
  { label: "Topics", textOf: (values) => idsText(values.topics), copy: (from, into) => ({ ...into, topics: from.topics }) },
  { label: "Source", textOf: (values) => JSON.stringify(values.source), copy: (from, into) => ({ ...into, source: from.source }) },
];

export interface Reapplied {
  /** What the form shows now. */
  values: Values;
  /** What to tell the user, one sentence or two on each line. */
  lines: string[];
}

/** @param view the interaction as just read; `latest` is that view as form values */
export function reapplyTypedValues({ before, typed, latest, view }: { before: Values; typed: Values; latest: Values; view: InteractionView }): Reapplied {
  let values = latest;
  const changedByThem: string[] = [];
  const replacedBySaving: string[] = [];
  for (const part of PARTS) {
    const changedByUser = part.textOf(typed) !== part.textOf(before);
    if (changedByUser) values = part.copy(typed, values);
    if (part.textOf(latest) === part.textOf(before)) continue;
    changedByThem.push(part.label);
    if (changedByUser && part.textOf(latest) !== part.textOf(typed)) replacedBySaving.push(RELOAD_WORDS.bothChanged(part.label, part.theirWords?.(view)));
  }
  const summary = changedByThem.length === 0 ? RELOAD_WORDS.nothingHere : RELOAD_WORDS.changed(changedByThem);
  return { values, lines: [summary, ...replacedBySaving, RELOAD_WORDS.kept] };
}
