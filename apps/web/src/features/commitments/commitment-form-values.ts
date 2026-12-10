// What the commitment form holds, which of it must be filled in, and the bodies it sends (F-021 FR-001, FR-002; contract
// CommitmentCreate and CommitmentChange). Create asks for the owner, team and sensitivity; edit does not (each has its own
// action or is fixed when the commitment is made).
import type { CommitmentChange, CommitmentCreate, CommitmentRecordView } from "./commitment-client";
import { requiredWords, tooLongWords } from "./commitment-messages";

export interface CommitmentFormValues {
  title: string;
  madeBy: string;
  description: string;
  dueDate: string;
  status: string;
  team: string;
  sensitivity: string;
  owner: string;
}

export type CommitmentFieldName = keyof CommitmentFormValues;

/** The words that name each field on the form. */
export const COMMITMENT_FIELD_LABELS: Record<CommitmentFieldName, string> = {
  title: "Title", madeBy: "Made by", description: "Description", dueDate: "Due date", status: "Status",
  team: "Team", sensitivity: "Sensitivity", owner: "Owner",
};

/** The name the messages use for a field (`commitment-messages.ts` says "due date", not "dueDate"). */
const MESSAGE_NAME: Record<CommitmentFieldName, string> = {
  title: "title", madeBy: "madeBy", description: "description", dueDate: "dueDate", status: "status", team: "team", sensitivity: "sensitivity", owner: "owner",
};

const REQUIRED_ON_EDIT: readonly CommitmentFieldName[] = ["title", "madeBy", "dueDate"];
const REQUIRED_ON_CREATE: readonly CommitmentFieldName[] = [...REQUIRED_ON_EDIT, "status", "team", "sensitivity", "owner"];

export const requiredCommitmentFields = (editing: boolean) => (editing ? REQUIRED_ON_EDIT : REQUIRED_ON_CREATE);

export const emptyCommitmentValues: CommitmentFormValues = {
  title: "", madeBy: "", description: "", dueDate: "", status: "open", team: "", sensitivity: "general", owner: "",
};

export function valuesOfCommitment(commitment: CommitmentRecordView): CommitmentFormValues {
  return {
    ...emptyCommitmentValues,
    title: commitment.title, madeBy: commitment.madeBy, description: commitment.description ?? "", dueDate: commitment.dueDate,
    status: commitment.status, sensitivity: commitment.sensitivity, owner: commitment.owner.id,
  };
}

/** The contract's length limits (CommitmentCreate and CommitmentChange). */
const MOST_CHARACTERS: Partial<Record<CommitmentFieldName, number>> = { title: 200, description: 4000 };

/** The field names in the order the form shows them. */
const FIELDS_IN_FORM_ORDER = Object.keys(COMMITMENT_FIELD_LABELS) as CommitmentFieldName[];

/**
 * The words beside each field that cannot be saved: a required one still empty, or text over its limit. Checked here rather
 * than cut short by the input, so nothing pasted is silently lost.
 */
export function fieldProblems(values: CommitmentFormValues, editing: boolean): Partial<Record<CommitmentFieldName, string>> {
  const problems: Partial<Record<CommitmentFieldName, string>> = {};
  for (const field of FIELDS_IN_FORM_ORDER) {
    const most = MOST_CHARACTERS[field];
    if (requiredCommitmentFields(editing).includes(field) && values[field].trim() === "") problems[field] = requiredWords(MESSAGE_NAME[field]);
    else if (most !== undefined && values[field].length > most) problems[field] = tooLongWords(MESSAGE_NAME[field], most);
  }
  return problems;
}

/** What the people list and the other lists add to a new commitment. */
export interface NewCommitmentExtras {
  sourceInteraction?: string;
  consulted: string[];
  informed: string[];
  people: Array<{ person: string; role: string }>;
}

export function createBodyOf(values: CommitmentFormValues, extras: NewCommitmentExtras): CommitmentCreate {
  return {
    title: values.title,
    madeBy: values.madeBy as CommitmentCreate["madeBy"],
    description: values.description === "" ? undefined : values.description,
    owner: values.owner,
    dueDate: values.dueDate,
    status: values.status as CommitmentCreate["status"],
    scope: values.team as CommitmentCreate["scope"],
    sensitivity: values.sensitivity as CommitmentCreate["sensitivity"],
    sourceInteraction: extras.sourceInteraction,
    consulted: extras.consulted,
    informed: extras.informed,
    people: extras.people,
  };
}

/**
 * Only what the user changed, so an edit never writes back a field they did not touch - a masked one least of all.
 * Undefined when nothing changed.
 */
export function changeBodyOf(values: CommitmentFormValues, commitment: CommitmentRecordView): CommitmentChange | undefined {
  const before = valuesOfCommitment(commitment);
  const change: CommitmentChange = {};
  if (values.title !== before.title) change.title = values.title;
  if (values.madeBy !== before.madeBy) change.madeBy = values.madeBy as CommitmentChange["madeBy"];
  if (values.dueDate !== before.dueDate) change.dueDate = values.dueDate;
  // An emptied description is sent as null: the contract's way to clear it.
  if (values.description !== before.description) change.description = values.description === "" ? null : values.description;
  return Object.keys(change).length === 0 ? undefined : change;
}
