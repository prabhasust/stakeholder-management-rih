// F-031 (FR-010, FR-021; contracts/data-quality-bff.openapi.yaml): what a data quality door is given and gives back, and the steps
// the doors share. Kept apart from data-quality-doors.ts (the routes and the list of built doors) so the door files and that file do
// not import each other (dependency-cruiser refuses an import cycle). The doors follow F-014's changing doors step by step:
//   1 checks the path, headers and body against the contract's limits (400 naming the first at fault), before the store is asked;
//   2 decides the role step (`edit` with condition `any`) before any record is read, then F-006's decision on the record as the user;
//   3 gives the kept reply of an earlier send with the same key, only after step 2 decided again (P7);
//   4 logs and writes through F-006, as the user; 5 reads the record back as the user and answers it.
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import { refusal } from "../../../../packages/access-model";
import type { TableName } from "../../../../packages/canonical-model/types";
import { createRegisterReader, type RegisterReader } from "../register/register-reads";
import { refusedAndLogged } from "./register-write-doors";
import type { RegisterDoorCall, RegisterDoorOutcome, RegisterDoorServices } from "./register-door-call";
import { problemOfDataQualityRefusal, type DataQualityRefusal } from "./data-quality-problems";
import { problemOfStoreFailure } from "./register-problems";
import { mayEditAny } from "../data-quality/steward-eligibility";

export type DataQualityOperation =
  | "getDataQualitySummary" | "listDataQualityItems" | "getRecordDataQuality" | "recertifyRecord" | "assignSteward"
  | "listStewardCandidates" | "getWeeklyDigest" | "getDigestChoice" | "changeDigestChoice";

export interface DataQualityRoute {
  operation: DataQualityOperation;
  /** The path values, as sent; each door checks its own against the contract's limits. */
  list?: string;
  recordType?: string;
  id?: string;
}

export type DataQualityDoorServices = RegisterDoorServices;
export type DataQualityDoorOutcome = RegisterDoorOutcome;
export type DataQualityDoorCall = Omit<RegisterDoorCall, "route"> & { route: DataQualityRoute };
export type DataQualityDoor = (services: DataQualityDoorServices, call: DataQualityDoorCall) => Promise<DataQualityDoorOutcome>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: string | undefined): value is string => value !== undefined && UUID.test(value);

export const badRequest = (field: string): DataQualityDoorOutcome => ({ kind: "problem", problem: { kind: "bad_request", field } });
export const problemOf = (reason: DataQualityRefusal): DataQualityDoorOutcome => ({ kind: "problem", problem: problemOfDataQualityRefusal(reason) });
export const notFound: DataQualityDoorOutcome = { kind: "problem", problem: { kind: "not_found" } };
export const unavailable: DataQualityDoorOutcome = { kind: "problem", problem: { kind: "unavailable" } };

/** The reader of a read door: undefined when the caller has no store token (the door then fails closed, 503). */
export const readerOf = (services: DataQualityDoorServices, call: DataQualityDoorCall): RegisterReader | undefined =>
  createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);

/** The reply for a failed store read: as F-013's read doors give it, a failed settings read told as the store failure it was. */
export function readFailure(reader: RegisterReader, failure: ConnectorFailureResult, shape: "one" | "many" = "one"): DataQualityDoorOutcome {
  return { kind: "problem", problem: problemOfStoreFailure(reader.settingsStoreFailure() ?? failure, shape) };
}

/**
 * The role step of the five doors for stewards and leads (data-model section 10): the user holds `edit` on business with condition
 * `any`. Anyone else is refused 403 before any record is read, with F-006's one body and nothing about a record, name or count; the
 * refusal is logged with a receipt as F-006 does. `table` names the kind of record the log entry is about.
 */
export async function roleStepRefusal(reader: RegisterReader, operation: DataQualityOperation, table: TableName, id?: string): Promise<DataQualityDoorOutcome | undefined> {
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return readFailure(reader, storeFailure);
  if (mayEditAny(user)) return undefined;
  return refusedAndLogged(reader, operation, "edit", table, refusal("action_not_allowed"), id);
}
