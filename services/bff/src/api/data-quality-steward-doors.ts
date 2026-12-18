// F-031 T040 (FR-002, NFR-005, FS-ACC-03, FS-ACC-04, FR-029; contract `assignSteward`, `listStewardCandidates`):
//   PUT /api/v1/data-quality/records/{recordType}/{id}/steward               assignSteward
//   GET /api/v1/data-quality/records/{recordType}/{id}/steward-candidates    listStewardCandidates
// Both are for a user who holds `edit` on business with condition `any` AND F-006 `edit` on the record. The steps run in this order:
//   1 the path, headers and body are checked against the contract's limits (400 naming the first at fault);
//   2 the role step, before any record is read (403 for anyone else: no record, name or count);
//   3 F-006's decision on the record read as the user: a record they may not open is 404 (as a missing one); an internal person
//     is 403 (the directory owns it); an archived record is 403 with its fixed sentence;
//   4 a repeated Idempotency-Key is given the kept reply, only now that steps 2 and 3 decided again against current rights (P7);
//   5 the named user must be eligible (steward_not_eligible: one 400 body for every reason, so nothing about the record or the named
//     user is told);
//   6 the change is logged, then written with If-Match; the record is read back as the user and answered.
import { refusal } from "../../../../packages/access-model";
import type { TableName } from "../../../../packages/canonical-model/types";
import { factsOf } from "../access/record-facts";
import { writeSteward } from "../data-quality/assign-steward";
import { isArchivedRow, isStewardedType, QUALITY_FIELDS, STEWARDED_TABLES, type StewardedType } from "../data-quality/record-flags";
import { holdsRecertifyGrant, mayBeNamedSteward, stewardCandidates } from "../data-quality/steward-eligibility";
import {
  badRequest, isUuid, notFound, problemOf, readFailure, roleStepRefusal, unavailable, type DataQualityDoor, type DataQualityDoorCall, type DataQualityDoorOutcome,
} from "./data-quality-door-call";
import { readRecordDataQuality } from "./data-quality-record-doors";
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { RegisterReader } from "../register/register-reads";
import { decideOnStored, keyOf, once, problem, problemOfWrite, readyReader, refusedAndLogged, versionOf } from "./register-write-doors";

export interface Decided { type: StewardedType; table: TableName; id: string; reader: RegisterReader; row: StoredRecord }

/**
 * Steps 2 and 3: the role step, then F-006's `edit` on the stored record as the user, with archived records refused. `recertify` adds
 * the grant to recertify to the role step (a user without it is refused 403 before any record is read, as the one F-006 body).
 */
export async function decidedRecord(
  services: Parameters<DataQualityDoor>[0], call: DataQualityDoorCall, operation: "assignSteward" | "listStewardCandidates" | "recertifyRecord",
): Promise<Decided | DataQualityDoorOutcome> {
  const { recordType, id } = call.route;
  // A record type outside the four is "not a stewarded record": the same 404 as a missing one, and nothing is read.
  if (!isStewardedType(recordType)) return notFound;
  if (!isUuid(id)) return badRequest("id");
  const reader = await readyReader(services, call);
  if (reader === undefined) return unavailable;
  const table = STEWARDED_TABLES[recordType];
  const refused = await roleStepRefusal(reader, operation, table, id);
  if (refused) return refused;
  if (operation === "recertifyRecord" && !holdsRecertifyGrant(await reader.user())) {
    return refusedAndLogged(reader, operation, "approve", table, refusal("action_not_allowed"), id);
  }
  const decided = await decideOnStored(reader, operation, "edit", table, id, QUALITY_FIELDS[recordType]);
  if ("refusal" in decided) return decided.refusal;
  if (isArchivedRow(decided.row)) {
    const logged = await refusedAndLogged(reader, operation, "edit", table, refusal("action_not_allowed"), id);
    return logged.kind === "problem" && logged.problem.kind === "not_allowed" ? problemOf("archived_record") : logged;
  }
  return { type: recordType, table, id, reader, row: decided.row };
}

export const isDecided = (value: Decided | DataQualityDoorOutcome): value is Decided => "reader" in value;

/** The steward named in the body: a uuid, or undefined. The contract's StewardChange has this one property. */
function namedSteward(body: unknown): string | undefined {
  const { steward } = (body ?? {}) as { steward?: unknown };
  return typeof steward === "string" && isUuid(steward) ? steward : undefined;
}

export const assignStewardDoor: DataQualityDoor = async (services, call) => {
  if (!isStewardedType(call.route.recordType)) return notFound;
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const version = versionOf(call);
  if (version === undefined) return badRequest("If-Match");
  const steward = namedSteward(call.body);
  if (steward === undefined) return badRequest("steward");
  const decided = await decidedRecord(services, call, "assignSteward");
  if (!isDecided(decided)) return decided;
  const { type, table, id, reader, row } = decided;
  return once(services, call, key.key, async () => {
    if (services.groupsOfNamedUser === undefined) return unavailable;
    if (!mayBeNamedSteward(steward, services.groupsOfNamedUser, reader.request.settings, factsOf(table, row))) return problemOf("steward_not_eligible");
    const written = await writeSteward(reader, type, id, version, steward);
    if (written.status !== "success") return problemOfWrite(reader, written);
    const read = await readRecordDataQuality(services, reader, type, id);
    return "outcome" in read ? problem("outcome_unknown") : { kind: "ok", body: read.body };
  });
};

export const listStewardCandidatesDoor: DataQualityDoor = async (services, call) => {
  const decided = await decidedRecord(services, call, "listStewardCandidates");
  if (!isDecided(decided)) return decided;
  if (services.groupsOfNamedUser === undefined) return unavailable;
  const found = await stewardCandidates(decided.reader, services.groupsOfNamedUser, factsOf(decided.table, decided.row));
  return found.ok ? { kind: "ok", body: { candidates: found.value } } : readFailure(decided.reader, found.failure, "many");
};
