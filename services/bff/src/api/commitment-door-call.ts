// F-021: what a commitment door is given and gives back (contracts/commitment-bff.openapi.yaml). Kept apart from the
// doors, so the read and write doors share it without importing each other. The services, outcomes and kept replies are
// the register's (F-014), so every record door answers alike.
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import { createRegisterReader, type RegisterReader } from "../register/register-reads";
import type { RegisterDoorCall, RegisterDoorOutcome, RegisterDoorServices } from "./register-door-call";
import { problemOfStoreFailure } from "./register-problems";
import { problemOfCommitmentRefusal, type CommitmentRefusal } from "./commitment-problems";

export type CommitmentOperation =
  | "listCommitments" | "createCommitment" | "getCommitmentBoard" | "getMyCommitmentsSummary" | "listRemovedCommitments"
  | "getCommitment" | "updateCommitment" | "deleteCommitment" | "changeCommitmentStatus" | "changeCommitmentOwner"
  | "changeConsultedAndInformed" | "addCommitmentPersonLink" | "endCommitmentPersonLink" | "removeCommitment" | "restoreCommitment";

export interface CommitmentRoute {
  operation: CommitmentOperation;
  /** The path values, as sent; each door checks its own against the contract's limits. */
  id?: string;
  linkId?: string;
}

export type CommitmentDoorServices = RegisterDoorServices;
export type CommitmentDoorOutcome = RegisterDoorOutcome;
export type CommitmentDoorCall = Omit<RegisterDoorCall, "route"> & { route: CommitmentRoute };
export type CommitmentDoor = (services: CommitmentDoorServices, call: CommitmentDoorCall) => Promise<CommitmentDoorOutcome>;

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const ok = (body: unknown): CommitmentDoorOutcome => ({ kind: "ok", body });
export const refused = (field: string): CommitmentDoorOutcome => ({ kind: "problem", problem: { kind: "bad_request", field } });
export const unavailable: CommitmentDoorOutcome = { kind: "problem", problem: { kind: "unavailable" } };
export const notFound: CommitmentDoorOutcome = { kind: "problem", problem: { kind: "not_found" } };
export const refusedFor = (reason: CommitmentRefusal, field?: string): CommitmentDoorOutcome => ({
  kind: "problem", problem: problemOfCommitmentRefusal(reason, field),
});

/** The problem for a failed read: the settings read's store failure when there was one, else the read's own. */
export function problemOfRead(reader: RegisterReader, failure: ConnectorFailureResult, shape: "one" | "many"): CommitmentDoorOutcome {
  return { kind: "problem", problem: problemOfStoreFailure(reader.settingsStoreFailure() ?? failure, shape) };
}

/** Query parameters: only the named ones, each at most once. The first one outside names itself. */
export function checkedQuery(query: URLSearchParams, allowed: readonly string[]): { values: Record<string, string>; refusal?: CommitmentDoorOutcome } {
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
export function readerOf(services: CommitmentDoorServices, call: CommitmentDoorCall): RegisterReader | undefined {
  return createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
}
