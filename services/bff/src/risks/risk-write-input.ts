// F-023 T037 (FR-001, FR-003): the request bodies of the risk write doors checked against the contract's limits. The
// first property at fault is named. `rating`, `status` and any other property a body may not carry are refused.
import type { RecordFields } from "../../../../connectors/record-store/port";
import type { EscalationLevel } from "../../../../packages/canonical-model/types";

export type RiskInput<T> = { ok: true; value: T } | { ok: false; field: string };

export interface NewRisk {
  title: string; category: string; description?: string; actions?: string; likelihood: number; consequence: number;
  owner: string; scope: "network" | "retail-facing"; sensitivity: "general" | "sensitive" | "restricted";
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MOST_TITLE = 200;
const MOST_TEXT = 4000;
const MOST_NOTE = 2000;

type Check = (value: unknown) => boolean;

const isText = (most: number): Check => (value) => typeof value === "string" && value.length <= most;
/** Text that must say something: a title or a note of spaces only says nothing. */
const isFilledText = (most: number): Check => (value) => isText(most)(value) && (value as string).trim() !== "";
const isOneOf = (...allowed: string[]): Check => (value) => typeof value === "string" && allowed.includes(value);
const isId: Check = (value) => typeof value === "string" && UUID.test(value);
const isScale: Check = (value) => Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 5;

const EDITABLE: Record<string, Check> = {
  title: isFilledText(MOST_TITLE), category: isId, description: isText(MOST_TEXT), actions: isText(MOST_TEXT),
  likelihood: isScale, consequence: isScale,
};
const CREATE: Record<string, Check> = {
  ...EDITABLE, owner: isId, scope: isOneOf("network", "retail-facing"), sensitivity: isOneOf("general", "sensitive", "restricted"),
};
const CREATE_REQUIRED = ["title", "category", "likelihood", "consequence", "owner", "scope", "sensitivity"];

/** A body that is an object holding only the checked properties, each valid, with every required one present. */
function checkedBody<T>(body: unknown, checks: Record<string, Check>, required: readonly string[]): RiskInput<T> {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { ok: false, field: "body" };
  const given = body as Record<string, unknown>;
  for (const [name, value] of Object.entries(given)) {
    if (!(name in checks) || !checks[name](value)) return { ok: false, field: name.slice(0, 60) };
  }
  const missing = required.find((name) => !(name in given));
  return missing === undefined ? { ok: true, value: given as T } : { ok: false, field: missing };
}

export const newRiskOf = (body: unknown) => checkedBody<NewRisk>(body, CREATE, CREATE_REQUIRED);

export function riskChangeOf(body: unknown): RiskInput<RecordFields> {
  const checked = checkedBody<RecordFields>(body, EDITABLE, []);
  if (checked.ok && Object.keys(checked.value).length === 0) return { ok: false, field: "body" };
  return checked;
}

export const ownerChangeOf = (body: unknown) => checkedBody<{ owner: string }>(body, { owner: isId }, ["owner"]);
export const escalationOf = (body: unknown) => checkedBody<{ level: EscalationLevel }>(body, { level: isOneOf("elt", "board") }, ["level"]);
export const clearingOf = (body: unknown) => checkedBody<{ note: string }>(body, { note: isFilledText(MOST_NOTE) }, ["note"]);
export const personLinkOf = (body: unknown) => checkedBody<{ person: string; role: string }>(body, { person: isId, role: isId }, ["person", "role"]);
export const relationOf = (body: unknown) =>
  checkedBody<{ table: "issue" | "interaction"; record: string }>(body, { table: isOneOf("issue", "interaction"), record: isId }, ["table", "record"]);
export const contactListOf = (body: unknown) =>
  checkedBody<{ contacts: string[] }>(body, {
    contacts: (value) => Array.isArray(value) && value.length <= 50 && value.every(isId) && new Set(value).size === value.length,
  }, ["contacts"]);
