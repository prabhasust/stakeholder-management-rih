// F-021 T030 (FR-001, FR-002, FR-005 to FR-009, FR-025; data-model.md section 5): the request bodies of the commitment
// write doors, checked against the contract's limits before the store is asked anything. The first property at fault is
// named. A property a body may not carry is refused by name (`additionalProperties: false`).
import type { RecordFields } from "../../../../connectors/record-store/port";

export type CommitmentInput<T> = { ok: true; value: T } | { ok: false; field: string };

export interface PersonLinkInput { person: string; role: string }
export interface NewCommitment {
  title: string; madeBy: "client" | "stakeholder"; description?: string; owner: string; dueDate: string; status: "open" | "in-progress";
  scope: "network" | "retail-facing" | "network-and-retail-facing"; sensitivity: "general" | "sensitive" | "restricted";
  sourceInteraction?: string | null; consulted?: string[]; informed?: string[]; people?: PersonLinkInput[];
}
export interface StatusChange { status: "open" | "in-progress" | "done" | "cancelled"; closureNote?: string }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MOST_TITLE = 200;
const MOST_TEXT = 4000;
/** The most people one list names (contract `UserIdList`), and the most links a new commitment carries. */
export const MOST_NAMED = 20;
export const MOST_LINKS = 40;

type Check = (value: unknown) => boolean;

const isText = (most: number): Check => (value) => typeof value === "string" && value.length <= most;
/** Text that must say something: a title of spaces only says nothing. */
const isFilledText = (most: number): Check => (value) => isText(most)(value) && (value as string).trim() !== "";
const isOneOf = (...allowed: string[]): Check => (value) => typeof value === "string" && allowed.includes(value);
const isId: Check = (value) => typeof value === "string" && UUID.test(value);

/** A date of the `YYYY-MM-DD` form that is a real day (2026-02-30 is not). */
export function isRealDate(value: unknown): boolean {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const moved = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(moved.getTime()) && moved.toISOString().slice(0, 10) === value;
}

const isIdList: Check = (value) => Array.isArray(value) && value.length <= MOST_NAMED && value.every(isId) && new Set(value.map((id: string) => id.toLowerCase())).size === value.length;
const isLinkList: Check = (value) => Array.isArray(value) && value.length <= MOST_LINKS && value.every((entry) => {
  if (typeof entry !== "object" || entry === null || Array.isArray(entry)) return false;
  const keys = Object.keys(entry);
  return keys.length === 2 && keys.includes("person") && keys.includes("role") && isId((entry as PersonLinkInput).person) && isId((entry as PersonLinkInput).role);
});

const EDITABLE: Record<string, Check> = {
  title: isFilledText(MOST_TITLE), madeBy: isOneOf("client", "stakeholder"), description: (value) => value === null || isText(MOST_TEXT)(value), dueDate: isRealDate,
};
const CREATE: Record<string, Check> = {
  ...EDITABLE, description: isText(MOST_TEXT), owner: isId, status: isOneOf("open", "in-progress"),
  scope: isOneOf("network", "retail-facing", "network-and-retail-facing"), sensitivity: isOneOf("general", "sensitive", "restricted"),
  sourceInteraction: (value) => value === null || isId(value), consulted: isIdList, informed: isIdList, people: isLinkList,
};
const CREATE_REQUIRED = ["title", "madeBy", "owner", "dueDate", "status", "scope", "sensitivity"];

/** A body that is an object holding only the checked properties, each valid, with every required one present. */
function checkedBody<T>(body: unknown, checks: Record<string, Check>, required: readonly string[]): CommitmentInput<T> {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { ok: false, field: "body" };
  const given = body as Record<string, unknown>;
  // A required property that is missing is named before one that is wrong, in the contract's order.
  const missing = required.find((name) => !(name in given) || given[name] === undefined || given[name] === "");
  if (missing !== undefined) return { ok: false, field: missing };
  for (const [name, value] of Object.entries(given)) {
    if (!(name in checks) || !checks[name](value)) return { ok: false, field: name.slice(0, 60) };
  }
  return { ok: true, value: given as T };
}

export const newCommitmentOf = (body: unknown) => checkedBody<NewCommitment>(body, CREATE, CREATE_REQUIRED);

export function commitmentChangeOf(body: unknown): CommitmentInput<RecordFields> {
  const checked = checkedBody<RecordFields>(body, EDITABLE, []);
  if (checked.ok && Object.keys(checked.value).length === 0) return { ok: false, field: "body" };
  return checked;
}

export const statusChangeOf = (body: unknown) =>
  checkedBody<StatusChange>(body, { status: isOneOf("open", "in-progress", "done", "cancelled"), closureNote: isText(MOST_TEXT) }, ["status"]);
export const ownerChangeOf = (body: unknown) => checkedBody<{ owner: string }>(body, { owner: isId }, ["owner"]);
export const namesChangeOf = (body: unknown) =>
  checkedBody<{ consulted: string[]; informed: string[] }>(body, { consulted: isIdList, informed: isIdList }, ["consulted", "informed"]);
export const personLinkOf = (body: unknown) => checkedBody<PersonLinkInput>(body, { person: isId, role: isId }, ["person", "role"]);
