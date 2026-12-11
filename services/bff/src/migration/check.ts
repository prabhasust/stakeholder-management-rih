// F-033 T042 (FR-004 to FR-008; data-model §1.4 and §1.5; ADR-F033-01, ADR-F033-02): the check step. One call checks up to 50 unchecked rows
// of a batch, in row order, and writes each result on its row, so the call is resumable and a checked row is never checked again.
// The result of a row is decided in the order of the data model's table: person has left, scope, required field, organisation,
// duplicate (a record the steward may open, or an earlier row of the same batch), then a history row's people.
// All reads are the steward's own. Nothing here changes a hub record: matching only reads.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { UserAccess } from "../../../../packages/access-model";
import type { RegisterReader } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";
import { normalised, type DuplicateCache } from "../register/duplicates";
import { conflictLinesOf, organisationCandidates, organisationsAndCache, personCandidates, withPeople, type StoredConflictLine } from "./matching";
import type { MappingTemplate } from "./migration-settings";

/** The most rows one call checks (contract `checkMigrationBatch`). */
export const ROWS_PER_CHECK = 50;

export type RejectReason = "person-has-left" | "outside-your-scope" | "required-field-missing" | "interaction-incomplete";
type ExceptionReason = "organisation-not-matched" | "duplicate-ambiguous";
type MatchResult = { kind: "new" | "matches-record" | "matches-row"; target?: string; targetName?: string; reason?: string };

/** What a check writes on a row. */
export interface Verdict {
  checkResult: "passed" | "exception";
  exceptionReason?: ExceptionReason;
  /** Set only when the check itself rejects the row; a passed row has no outcome until it is loaded. */
  outcome?: "rejected";
  reason?: RejectReason;
  matchResult?: MatchResult;
  conflicts?: StoredConflictLine[];
}

type Read<Value> = ReadResult<Value>;

const text = (value: unknown): string => (typeof value === "string" ? value : "");
export const dataOf = (row: StoredRecord): Record<string, string> => {
  try {
    const parsed: unknown = JSON.parse(text(row.rowData));
    return typeof parsed === "object" && parsed !== null ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
};
const rejected = (reason: RejectReason): Verdict => ({ checkResult: "exception", outcome: "rejected", reason });

/** What a step knows about the batch it checks. The two lookups into other batches are read once, the first time a row needs them. */
export interface CheckContext {
  reader: RegisterReader;
  user: UserAccess;
  template: MappingTemplate;
  batch: StoredRecord;
  /** Every row of the batch, in row order. Rows checked in this call are updated in place so a later row sees them. */
  rows: StoredRecord[];
  organisations: Map<string, string>;
  /** What the step read once so no row needs a search of its own (NFR-PERF-10). */
  cache: DuplicateCache;
  otherBatches?: { people: Map<string, StoredRecord>; spreadsheetByTarget: Map<string, Record<string, string>> };
}

/** The rows of the batch's scope in the other people and contacts batches: people by their ARIA id, and spreadsheet values by hub record. */
async function otherBatchesOf(context: CheckContext): Promise<Read<NonNullable<CheckContext["otherBatches"]>>> {
  if (context.otherBatches) return { ok: true, value: context.otherBatches };
  const people = new Map<string, StoredRecord>();
  const spreadsheetByTarget = new Map<string, Record<string, string>>();
  const batches = await context.reader.listAll("migration-batch", { fields: ["fileKind", "scope", "createdOn"] }, 10);
  if (!batches.ok) return batches;
  const sameScope = batches.value.rows
    .filter((batch) => batch.scope === context.batch.scope && (batch.fileKind === "people" || batch.fileKind === "contacts"))
    .sort((first, second) => text(first.createdOn).localeCompare(text(second.createdOn)));
  for (const batch of sameScope) {
    const read = await context.reader.listAll("migration-row", { where: { migrationBatch: batch.id }, fields: ["sourceKey", "rowData", "matchResult", "outcome", "checkResult"] }, 20);
    if (!read.ok) return read;
    for (const row of read.value.rows) {
      if (batch.fileKind === "people") people.set(text(row.sourceKey), row);
      else {
        const target = (JSON.parse(text(row.matchResult) || "{}") as MatchResult).target;
        if (target) spreadsheetByTarget.set(target, dataOf(row));
      }
    }
  }
  context.otherBatches = { people, spreadsheetByTarget };
  return { ok: true, value: context.otherBatches };
}

const missingRequired = (template: MappingTemplate, data: Record<string, string>): boolean =>
  template.columns.some((column) => column.required && (data[column.hubField] ?? "").trim() === "");

/** An earlier row of this batch that is the same person: the same work email, or the same name in the same organisation. */
function earlierRowOf(context: CheckContext, row: StoredRecord, data: Record<string, string>): { row: StoredRecord; reason: "same-work-email" | "same-name-and-organisation" } | undefined {
  const name = normalised(`${data.givenName ?? ""} ${data.familyName ?? ""}`);
  for (const earlier of context.rows) {
    if (Number(earlier.rowNumber) >= Number(row.rowNumber) || earlier.checkResult === "unchecked" || earlier.outcome === "rejected") continue;
    const before = dataOf(earlier);
    if (normalised(data.workEmail) !== "" && normalised(before.workEmail) === normalised(data.workEmail)) return { row: earlier, reason: "same-work-email" };
    if (name !== "" && normalised(`${before.givenName ?? ""} ${before.familyName ?? ""}`) === name && normalised(before.organisation) === normalised(data.organisation)) {
      return { row: earlier, reason: "same-name-and-organisation" };
    }
  }
  return undefined;
}

async function checkedPerson(context: CheckContext, row: StoredRecord, data: Record<string, string>): Promise<Read<Verdict>> {
  const organisationId = context.organisations.get(normalised(data.organisation));
  if (organisationId === undefined) return { ok: true, value: { checkResult: "exception", exceptionReason: "organisation-not-matched" } };
  const people = await withPeople(context.reader, context.cache);
  if (!people.ok) return people;
  const candidates = await personCandidates(context.reader, {
    givenName: data.givenName ?? "", familyName: data.familyName ?? "", workEmail: data.workEmail ?? "", organisationId,
  }, context.cache);
  if (!candidates.ok) return candidates;
  if (candidates.value.length > 1) return { ok: true, value: { checkResult: "exception", exceptionReason: "duplicate-ambiguous" } };
  if (candidates.value.length === 0) {
    const earlier = earlierRowOf(context, row, data);
    const matchResult: MatchResult = earlier ? { kind: "matches-row", target: earlier.row.id, reason: earlier.reason } : { kind: "new" };
    return { ok: true, value: { checkResult: "passed", matchResult } };
  }
  const [match] = candidates.value;
  // The people were read once for this step; a single read is made only when that read was cut short.
  const cached = context.cache.people?.find((person) => person.id === match.id);
  const hub = cached ? { ok: true as const, value: cached } : await context.reader.readOne("person", match.id, ["fullName", "positionTitle", "workEmail", "workPhone"]);
  if (!hub.ok) return hub;
  // A record found a moment ago that cannot be read now is treated as not there (fail closed).
  if (hub.value === undefined) return { ok: true, value: { checkResult: "passed", matchResult: { kind: "new" } } };
  const others = await otherBatchesOf(context);
  if (!others.ok) return others;
  const conflicts = conflictLinesOf(context.template.source, data, hub.value, others.value.spreadsheetByTarget.get(match.id));
  const matchResult: MatchResult = { kind: "matches-record", target: match.id, targetName: match.displayName, reason: match.reason };
  return { ok: true, value: { checkResult: "passed", matchResult, ...(conflicts.length > 0 ? { conflicts } : {}) } };
}

async function checkedOrganisation(context: CheckContext, data: Record<string, string>): Promise<Read<Verdict>> {
  const found = await organisationCandidates(context.reader, data.name ?? "", context.cache);
  if (!found.ok) return found;
  if (found.value.length === 0) return { ok: true, value: { checkResult: "passed", matchResult: { kind: "new" } } };
  const [match] = found.value;
  return { ok: true, value: { checkResult: "passed", matchResult: { kind: "matches-record", target: match.id, targetName: match.displayName, reason: match.reason } } };
}

/**
 * A history row is complete when each person it names is a row of the people batch that has not been rejected. ASSUMPTION: a person
 * still waiting for the steward's action counts as present, because the steward may accept them; the load step (T049) loads
 * the interaction only if that person is loaded. A row naming no person is incomplete.
 */
async function checkedHistory(context: CheckContext, data: Record<string, string>): Promise<Read<Verdict>> {
  const others = await otherBatchesOf(context);
  if (!others.ok) return others;
  const keys = (data.people ?? "").split(";").map((key) => key.trim()).filter((key) => key !== "");
  const complete = keys.length > 0 && keys.every((key) => {
    const person = others.value.people.get(key);
    return person !== undefined && person.outcome !== "rejected" && person.checkResult !== "unchecked";
  });
  return { ok: true, value: complete ? { checkResult: "passed", matchResult: { kind: "new" } } : rejected("interaction-incomplete") };
}

/** The result for one row, or the store failure that stopped it. */
export async function verdictOf(context: CheckContext, row: StoredRecord): Promise<Read<Verdict>> {
  const data = dataOf(row);
  const kind = context.template.fileKind;
  if (kind === "people" && normalised(data.personStatus) === "left") return { ok: true, value: rejected("person-has-left") };
  if (!context.user.scopes.includes(context.batch.scope as never)) return { ok: true, value: rejected("outside-your-scope") };
  if (missingRequired(context.template, data)) return { ok: true, value: rejected("required-field-missing") };
  if (kind === "organisations") return checkedOrganisation(context, data);
  if (kind === "history") return checkedHistory(context, data);
  return checkedPerson(context, row, data);
}

export interface Progress {
  status: "checking" | "checked";
  done: number;
  remaining: number;
}

/**
 * The stored fields of a verdict. A row is checked once, so a field with no value is left out; the store's `matchResult`
 * holds text only and cannot be set to null.
 */
export function fieldsOfVerdict(verdict: Verdict): Record<string, string | null> {
  return {
    status: "checked",
    checkResult: verdict.checkResult,
    exceptionReason: verdict.exceptionReason ?? null,
    outcome: verdict.outcome ?? null,
    reason: verdict.reason ?? null,
    ...(verdict.matchResult ? { matchResult: JSON.stringify(verdict.matchResult) } : {}),
    ...(verdict.conflicts ? { conflicts: JSON.stringify(verdict.conflicts) } : {}),
  };
}

/**
 * Checks the next rows of a batch and writes each result. Stops at the first store failure and returns it: rows already written stay
 * checked, and the next call carries on with the rest.
 */
export async function runCheckStep(context: Omit<CheckContext, "organisations" | "otherBatches" | "cache">): Promise<Read<Progress>> {
  const organisations = await organisationsAndCache(context.reader);
  if (!organisations.ok) return organisations;
  const full: CheckContext = { ...context, organisations: organisations.value.byName, cache: organisations.value.cache };
  const unchecked = full.rows.filter((row) => (row.checkResult ?? "unchecked") === "unchecked").slice(0, ROWS_PER_CHECK);
  for (const row of unchecked) {
    const verdict = await verdictOf(full, row);
    if (!verdict.ok) return verdict;
    const fields = fieldsOfVerdict(verdict.value);
    const written = await full.reader.request.store.updateRecord("migration-row", row.id, row.version, fields);
    if (written.status !== "success") return { ok: false, failure: written };
    Object.assign(row, { checkResult: verdict.value.checkResult, outcome: verdict.value.outcome ?? null, version: written.value.version });
  }
  const remaining = full.rows.filter((row) => (row.checkResult ?? "unchecked") === "unchecked").length;
  return { ok: true, value: { status: remaining === 0 ? "checked" : "checking", done: full.rows.length - remaining, remaining } };
}
