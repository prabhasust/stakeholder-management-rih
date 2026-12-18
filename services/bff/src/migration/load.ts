// F-033 T049 (FR-009, FR-012, FR-013; data-model §1.5; contract `loadMigrationBatch`): the load step. One call loads up to 25 rows of a
// checked batch, in row order, as the steward. Each row is finished on its own (its record, then its outcome written on the row),
// so a call that stops part way leaves loaded rows loaded and the next call carries on with the rest.
// No duplicate is possible: a new record's id is made from the batch's source and the row's key, so writing it a second time (a
// repeat call after a failure, or the same file imported again) meets the record already there and ends the row `merged` with no change.
// A merge only fills a field the hub holds empty; it never changes the target's `verified` flag (A-05, A-09).
import { createHash } from "node:crypto";
import type { ChangeSetWrite, RecordFields, StoredRecord } from "../../../../connectors/record-store/port";
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import type { UserAccess } from "../../../../packages/access-model";
import type { SecurityEventOutbox, SensitivityLevel } from "../../../../packages/security-domain/src/ports";
import { interactionTypesOf } from "../interactions/interaction-types";
import { newInteractionWrites } from "../interactions/confirmed-write";
import { normalised } from "../register/duplicates";
import { newAssignment } from "../register/owners";
import type { RegisterReader } from "../register/register-reads";
import { rowsOfList } from "../register/reference-values";
import { referenceRowOf } from "../register/stakeholder-cards";
import type { ReadResult } from "../register/visible-organisation";
import { withMigrationChangeRecorded, type MigrationRecording } from "./audit";
import { dataOf } from "./check";
import { CONFLICT_FIELDS, organisationsByName } from "./matching";
import type { MappingTemplate } from "./migration-settings";

/** The most rows one load call finishes (contract `loadMigrationBatch`). */
export const ROWS_PER_LOAD = 25;

type Read<Value> = ReadResult<Value>;
type RowResult = { outcome: "loaded" | "merged"; loadedRecord: string } | { outcome: "rejected"; reason: "interaction-incomplete" };

export interface LoadContext {
  reader: RegisterReader;
  user: UserAccess;
  template: MappingTemplate;
  batch: StoredRecord;
  /** Every row of the batch, in row order. A row finished in this call is updated in place. */
  rows: StoredRecord[];
  now: Date;
  /** F-008's outbox, for the `record.change` event of each change (audit.ts). */
  securityEvents?: SecurityEventOutbox;
}

const recordingOf = (context: LoadContext): MigrationRecording => ({ reader: context.reader, securityEvents: context.securityEvents, now: context.now });

export interface LoadProgress {
  status: "loading" | "loaded";
  done: number;
  remaining: number;
}

const text = (value: unknown): string => (typeof value === "string" ? value : "");
const failed = (failure: ConnectorFailureResult): { ok: false; failure: ConnectorFailureResult } => ({ ok: false, failure });

/**
 * An id made from what the row is, so the same row always writes the same record: the batch's source, the row's key and the part.
 * Shaped as a version 8 (custom) uuid, as F-016's retry ids are.
 */
export function recordIdOf(source: unknown, sourceKey: unknown, part: string): string {
  const hex = createHash("sha256").update(`F-033 ${text(source)} ${text(sourceKey)} ${part}`).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

/**
 * The id of the person or organisation a row creates: from the source and the row's key only. The same file imported again therefore
 * meets the record the first import made, even when the check could not match it (a misspelt organisation the steward accepted again),
 * and the row ends `merged` with no change (FR-009).
 */
const newRecordIdOf = (context: LoadContext, row: StoredRecord, part: "person" | "organisation"): string =>
  recordIdOf(context.batch.source, row.sourceKey, part);

/**
 * The id of the owner assignment written with a new record, made from this batch too. The record and its assignment are one change set,
 * all or none, so if this batch's assignment exists the record is this batch's own earlier write (a call that stopped before it
 * could write the row's outcome), and if only the record exists it came from another batch.
 */
const assignmentIdOf = (context: LoadContext, row: StoredRecord): string => recordIdOf(context.batch.source, `${context.batch.id}/${text(row.sourceKey)}`, "assignment");

/** What an interaction's source link holds: the batch that wrote it. */
const batchMark = (batchId: string): string => `migration-batch:${batchId}`;

/** Whether a refused create means "a record with this id is already held" (the store says `duplicate` or `conflict`). */
const isAlreadyThere = (failure: ConnectorFailureResult): boolean => failure.error.category === "duplicate" || failure.error.category === "conflict";

/** What a load needs to look up once per call: the organisations by name, and the reference names. */
interface Lookups {
  organisations: Map<string, string>;
  organisationTypes: Map<string, string>;
  roles: Map<string, string>;
  interactionTypes: Map<string, string>;
  /** Hub record per people-row key, for the history batch: the people the steward's earlier batches loaded or merged. */
  peopleByKey: Map<string, string>;
}

async function lookupsOf(context: LoadContext): Promise<Read<Lookups>> {
  const { reader, batch, template } = context;
  const organisations = await organisationsByName(reader);
  if (!organisations.ok) return organisations;
  const lookups: Lookups = { organisations: organisations.value, organisationTypes: new Map(), roles: new Map(), interactionTypes: new Map(), peopleByKey: new Map() };
  if (template.fileKind === "organisations") {
    const categories = await reader.listAll("category", { fields: ["name", "parent", "active"] });
    if (!categories.ok) return categories;
    for (const row of rowsOfList("organisation-type", categories.value.rows.map(referenceRowOf))) {
      if (row.active && row.name) lookups.organisationTypes.set(normalised(row.name), row.id);
    }
  }
  if (template.fileKind === "history") {
    const roles = await reader.listAll("role", { fields: ["name", "active"] });
    if (!roles.ok) return roles;
    for (const row of roles.value.rows) if (row.active !== false && text(row.name) !== "") lookups.roles.set(normalised(row.name), row.id);
    for (const type of (await interactionTypesOf(reader)).values()) if (!type.retired) lookups.interactionTypes.set(normalised(type.name), type.code);
    const batches = await reader.listAll("migration-batch", { fields: ["fileKind", "scope"] }, 10);
    if (!batches.ok) return batches;
    for (const other of batches.value.rows.filter((row) => row.fileKind === "people" && row.scope === batch.scope)) {
      const rows = await reader.listAll("migration-row", { where: { migrationBatch: other.id }, fields: ["sourceKey", "outcome", "loadedRecord"] }, 20);
      if (!rows.ok) return rows;
      for (const row of rows.value.rows) if ((row.outcome === "loaded" || row.outcome === "merged") && text(row.loadedRecord) !== "") lookups.peopleByKey.set(text(row.sourceKey), text(row.loadedRecord));
    }
  }
  return { ok: true, value: lookups };
}

/**
 * Writes a new record and its primary-owner assignment as one change set. A record already held under this id is not an error:
 * `own` is this batch's earlier write (the row finishes as loaded), `held-by-other` is another batch's record (the row merges).
 */
async function createRecord(
  context: LoadContext, table: "person" | "organisation", id: string, assignmentId: string, fields: RecordFields,
): Promise<Read<"created" | "own" | "held-by-other">> {
  const { reader, user, batch, now } = context;
  const writes: ChangeSetWrite[] = [
    { action: "create", table, id, fields: { ...fields, scope: batch.scope as string, sensitivity: batch.sensitivity as string, responsiblePerson: user.hubUserId, source: batch.source as string } },
    newAssignment(table, id, user.hubUserId, "primary-owner", assignmentId, now),
  ];
  const written = await withMigrationChangeRecorded(recordingOf(context), {
    step: "load", action: "create", table, id, scope: String(batch.scope), sensitivity: batch.sensitivity as SensitivityLevel, call: () => reader.applyChangeSet(writes),
  });
  if (written.status === "success") return { ok: true, value: "created" };
  if (!isAlreadyThere(written)) return failed(written);
  // "Already exists": confirm it is there and the steward may open it, else this row cannot be finished (fail closed).
  const there = await reader.readOne(table, id, ["id"]);
  if (!there.ok) return there;
  if (there.value === undefined) return failed(written);
  const ownAssignment = await reader.readOne("relationship-assignment", assignmentId, ["id"]);
  if (!ownAssignment.ok) return ownAssignment;
  return { ok: true, value: ownAssignment.value === undefined ? "held-by-other" : "own" };
}

/** Fills the fields the hub holds empty, from the row; never changes a held value or the target's `verified` flag. */
async function mergeInto(context: LoadContext, table: "person" | "organisation", targetId: string, wanted: Record<string, string>): Promise<Read<boolean>> {
  const { reader } = context;
  const target = await reader.readOne(table, targetId, Object.keys(wanted));
  if (!target.ok) return target;
  if (target.value === undefined) return { ok: true, value: false };
  const fills: RecordFields = {};
  for (const [field, value] of Object.entries(wanted)) if (value.trim() !== "" && text(target.value[field]).trim() === "") fills[field] = value.trim();
  if (Object.keys(fills).length === 0) return { ok: true, value: true };
  const updated = await withMigrationChangeRecorded(recordingOf(context), {
    step: "merge", action: "edit", table, id: targetId, scope: String(target.value.scope ?? context.batch.scope), sensitivity: (target.value.sensitivity ?? context.batch.sensitivity) as SensitivityLevel,
    call: () => reader.request.store.updateRecord(table, targetId, target.value!.version, fills),
  });
  return updated.status === "success" ? { ok: true, value: true } : failed(updated);
}

/** The hub record a row merges into, when it merges: the steward's chosen target, or the match the check found. */
function mergeTargetOf(row: StoredRecord, rowTargets: ReadonlyMap<string, string>): string | undefined {
  if (row.stewardAction === "merge" && text(row.mergeTarget) !== "") return text(row.mergeTarget);
  try {
    const match = JSON.parse(text(row.matchResult) || "{}") as { kind?: string; target?: string };
    if (match.kind === "matches-record") return match.target;
    if (match.kind === "matches-row" && match.target) return rowTargets.get(match.target);
  } catch {
    // A match that does not parse is no match; the row is loaded as new.
  }
  return undefined;
}

async function loadedOrganisation(context: LoadContext, row: StoredRecord, lookups: Lookups, rowTargets: ReadonlyMap<string, string>): Promise<Read<RowResult>> {
  const data = dataOf(row);
  const target = mergeTargetOf(row, rowTargets);
  const parent = lookups.organisations.get(normalised(data.parentOrganisation));
  const type = lookups.organisationTypes.get(normalised(data.organisationType));
  const wanted = { ...(parent ? { parentOrganisation: parent } : {}), ...(type ? { organisationType: type } : {}) };
  if (target !== undefined) {
    const merged = await mergeInto(context, "organisation", target, wanted);
    if (!merged.ok) return merged;
    if (merged.value) return { ok: true, value: { outcome: "merged", loadedRecord: target } };
  }
  const id = newRecordIdOf(context, row, "organisation");
  const created = await createRecord(context, "organisation", id, assignmentIdOf(context, row), { name: data.name, ...wanted, verified: row.verified === true });
  return created.ok ? { ok: true, value: { outcome: created.value === "held-by-other" ? "merged" : "loaded", loadedRecord: id } } : created;
}

async function loadedPerson(context: LoadContext, row: StoredRecord, lookups: Lookups, rowTargets: ReadonlyMap<string, string>): Promise<Read<RowResult>> {
  const data = dataOf(row);
  const target = mergeTargetOf(row, rowTargets);
  if (target !== undefined) {
    const merged = await mergeInto(context, "person", target, Object.fromEntries(CONFLICT_FIELDS.map((field) => [field, data[field] ?? ""])));
    if (!merged.ok) return merged;
    if (merged.value) return { ok: true, value: { outcome: "merged", loadedRecord: target } };
  }
  const organisation = text(row.chosenOrganisation) || lookups.organisations.get(normalised(data.organisation));
  const id = newRecordIdOf(context, row, "person");
  const created = await createRecord(context, "person", id, assignmentIdOf(context, row), {
    givenName: data.givenName, familyName: data.familyName, personType: "external", personStatus: "active",
    ...(organisation ? { organisation } : {}),
    ...(data.workEmail ? { workEmail: data.workEmail } : {}), ...(data.workPhone ? { workPhone: data.workPhone } : {}), ...(data.positionTitle ? { positionTitle: data.positionTitle } : {}),
    verified: row.verified === true,
  });
  return created.ok ? { ok: true, value: { outcome: created.value === "held-by-other" ? "merged" : "loaded", loadedRecord: id } } : created;
}

/** The people keys a history row names, once each. */
export const peopleKeysOf = (row: StoredRecord): string[] => [...new Set((dataOf(row).people ?? "").split(";").map((key) => key.trim()).filter((key) => key !== ""))];

/** A history row becomes one confirmed interaction with a link for each person. A person who was not loaded makes the row incomplete (the check let it pass while the person waited for the steward). */
async function loadedInteraction(context: LoadContext, row: StoredRecord, lookups: Lookups): Promise<Read<RowResult>> {
  const { reader, user, batch } = context;
  const data = dataOf(row);
  const incomplete: Read<RowResult> = { ok: true, value: { outcome: "rejected", reason: "interaction-incomplete" } };
  const type = lookups.interactionTypes.get(normalised(data.interactionType));
  const role = lookups.roles.get(normalised(data.role));
  const people = peopleKeysOf(row).map((key) => lookups.peopleByKey.get(key));
  if (type === undefined || role === undefined || people.length === 0 || people.some((person) => person === undefined)) return incomplete;
  const interactionId = recordIdOf(batch.source, row.sourceKey, "interaction");
  const input = {
    interactionType: type, occurredAt: `${data.occurredAt.slice(0, 10)}T00:00:00.000Z`, subject: data.subject,
    texts: data.notes ? { notes: data.notes } : {}, people: people.map((person) => ({ person: person!, role })), topics: [],
    scope: batch.scope, sensitivity: batch.sensitivity,
  };
  const idOf = (part: string): string => (part === "interaction" ? interactionId : recordIdOf(batch.source, interactionId, part));
  // ASSUMPTION: a history row loads as a draft. A confirmed interaction needs a link on each side (F-016 FR-021), and the key's link counts
  // hold the stakeholders only, so the ARIA staff member is not linked; the owner confirms it later like any draft.
  // The row's own batch is kept in the source link, so a later call can tell its own earlier write from another batch's.
  const rowFields = { status: "draft", sourceType: "note", sourceLink: batchMark(batch.id) };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the input is the shape `interactionCreateOf` gives, built here from checked row data
  const writes = newInteractionWrites(input as any, user.hubUserId, rowFields, idOf);
  const written = await withMigrationChangeRecorded(recordingOf(context), {
    step: "load", action: "create", table: "interaction", id: interactionId, scope: String(batch.scope), sensitivity: batch.sensitivity as SensitivityLevel, call: () => reader.applyChangeSet(writes),
  });
  if (written.status === "success") return { ok: true, value: { outcome: "loaded", loadedRecord: interactionId } };
  if (!isAlreadyThere(written)) return failed(written);
  const there = await reader.readOne("interaction", interactionId, ["sourceLink"]);
  if (!there.ok) return there;
  if (there.value === undefined) return failed(written);
  // Written by this batch's earlier call: the row is finished as loaded. Written by another batch: the same file imported again, nothing to do.
  return { ok: true, value: { outcome: there.value.sourceLink === batchMark(batch.id) ? "loaded" : "merged", loadedRecord: interactionId } };
}

function loadedRow(context: LoadContext, row: StoredRecord, lookups: Lookups, rowTargets: ReadonlyMap<string, string>): Promise<Read<RowResult>> {
  switch (context.template.fileKind) {
    case "organisations": return loadedOrganisation(context, row, lookups, rowTargets);
    case "history": return loadedInteraction(context, row, lookups);
    default: return loadedPerson(context, row, lookups, rowTargets);
  }
}

/** A row a steward rejected is already settled by the act step; every other row without an outcome is for this step. */
const waiting = (row: StoredRecord): boolean => !text(row.outcome);

/** The rows of the batch that finished by being loaded or merged, by migration row id: a `matches-row` row merges into its earlier row's record. */
const loadedTargetsOf = (rows: readonly StoredRecord[]): Map<string, string> =>
  new Map(rows.filter((row) => (row.outcome === "loaded" || row.outcome === "merged") && text(row.loadedRecord) !== "").map((row) => [row.id, text(row.loadedRecord)]));

/**
 * Loads the next rows and writes each outcome on its row. Stops at the first store failure and returns it: rows finished stay
 * finished, and the next call carries on.
 */
export async function runLoadStep(context: LoadContext): Promise<Read<LoadProgress>> {
  const lookups = await lookupsOf(context);
  if (!lookups.ok) return lookups;
  const rowTargets = loadedTargetsOf(context.rows);
  for (const row of context.rows.filter(waiting).slice(0, ROWS_PER_LOAD)) {
    const result = await loadedRow(context, row, lookups.value, rowTargets);
    if (!result.ok) return result;
    const settled = result.value;
    const fields: RecordFields = {
      status: "loaded", outcome: settled.outcome,
      ...(settled.outcome === "rejected" ? { reason: settled.reason } : { loadedRecord: settled.loadedRecord }),
    };
    const written = await context.reader.request.store.updateRecord("migration-row", row.id, row.version, fields);
    if (written.status !== "success") return failed(written);
    Object.assign(row, { outcome: settled.outcome, version: written.value.version, ...(settled.outcome === "rejected" ? {} : { loadedRecord: settled.loadedRecord }) });
    if (settled.outcome !== "rejected") rowTargets.set(row.id, settled.loadedRecord);
  }
  const remaining = context.rows.filter(waiting).length;
  return { ok: true, value: { status: remaining === 0 ? "loaded" : "loading", done: context.rows.length - remaining, remaining } };
}
