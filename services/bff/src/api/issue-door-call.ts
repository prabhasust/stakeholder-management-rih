// F-022: what an issue door is given and gives back (contracts/issues-positions-bff.openapi.yaml). Kept apart from the doors so the
// read doors and the write doors share it without importing each other. The services, outcomes and kept replies are the register's
// (F-014), so every record door answers alike.
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import { createRegisterReader, type RegisterReader } from "../register/register-reads";
import type { RegisterDoorCall, RegisterDoorOutcome, RegisterDoorServices } from "./register-door-call";
import { problemOfStoreFailure } from "./register-problems";

export type IssueOperation = "listIssues" | "createIssue" | "searchIssues" | "prefillIssueFromInteraction" | "getIssue" | "updateIssue" | "linkToIssue";

export interface IssueRoute {
  operation: IssueOperation;
  /** The path value, as sent; each door checks it against the contract's limits. */
  id?: string;
}

export type IssueDoorServices = RegisterDoorServices;
export type IssueDoorOutcome = RegisterDoorOutcome;
export type IssueDoorCall = Omit<RegisterDoorCall, "route"> & { route: IssueRoute };
export type IssueDoor = (services: IssueDoorServices, call: IssueDoorCall) => Promise<IssueDoorOutcome>;

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The reasons a business rule refuses an issue change (data-model section 6); each has its own text on the screen. */
export type IssueRefusal = "role_side_mismatch" | "new_version_needed" | "version_locked" | "retired" | "change_in_progress";

export const ok = (body: unknown, status?: 201): IssueDoorOutcome => (status === undefined ? { kind: "ok", body } : { kind: "ok", body, status });
export const refused = (field: string): IssueDoorOutcome => ({ kind: "problem", problem: { kind: "bad_request", field } });
export const unavailable: IssueDoorOutcome = { kind: "problem", problem: { kind: "unavailable" } };
export const notFound: IssueDoorOutcome = { kind: "problem", problem: { kind: "not_found" } };
/** A hidden target and a missing one are the same 400, so the reply gives nothing away (FS-ACC-04). */
export const targetNotFound = (field: string): IssueDoorOutcome => refused(field);
export const refusedFor = (reason: IssueRefusal, discardPossible = false): IssueDoorOutcome => ({
  kind: "problem", problem: { kind: "refused", reason, ...(discardPossible ? { discardPossible: true as const } : {}) },
});

/** The problem for a failed read: the settings read's store failure when there was one, else the read's own. */
export function problemOfRead(reader: RegisterReader, failure: ConnectorFailureResult, shape: "one" | "many"): IssueDoorOutcome {
  return { kind: "problem", problem: problemOfStoreFailure(reader.settingsStoreFailure() ?? failure, shape) };
}

/** Query parameters: only the named ones, each at most once. The first one outside names itself. */
export function checkedQuery(query: URLSearchParams, allowed: readonly string[]): { values: Record<string, string>; refusal?: IssueDoorOutcome } {
  const values: Record<string, string> = {};
  for (const name of new Set(query.keys())) {
    if (!allowed.includes(name)) return { values, refusal: refused(name.slice(0, 60)) };
    const all = query.getAll(name);
    if (all.length > 1) return { values, refusal: refused(name) };
    values[name] = all[0];
  }
  return { values };
}

/** The reader of one door call; undefined when the caller has no store token (the door then fails closed). */
export function readerOf(services: IssueDoorServices, call: IssueDoorCall): RegisterReader | undefined {
  return createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
}
