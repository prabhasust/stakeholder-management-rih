// F-022: what a position door is given and gives back (contracts/issues-positions-bff.openapi.yaml). As for the issue doors
// (issue-door-call.ts), the services, outcomes and kept replies are the register's (F-014), so every record door answers alike, and the
// helpers of the issue doors are reused. Kept apart from the doors so the read and write doors share it without importing each other.
import { createRegisterReader, type RegisterReader } from "../register/register-reads";
import type { RegisterDoorCall, RegisterDoorOutcome, RegisterDoorServices } from "./register-door-call";

export type PositionOperation =
  | "listPositions" | "createPosition" | "searchPositions" | "getPosition" | "updatePosition" | "linkPersonToPosition"
  | "namePositionApprover" | "listEligibleApprovers" | "changePositionOwner" | "retirePosition" | "discardOpenDraftUnseen"
  | "createPositionVersion" | "updatePositionVersion" | "submitPositionVersion" | "approvePositionVersion" | "returnPositionVersion"
  | "returnPositionVersionToDraft" | "discardPositionVersion";

export interface PositionRoute {
  operation: PositionOperation;
  /** The path values, as sent; each door checks its own against the contract's limits. */
  id?: string;
  versionId?: string;
}

export type PositionDoorServices = RegisterDoorServices;
export type PositionDoorOutcome = RegisterDoorOutcome;
export type PositionDoorCall = Omit<RegisterDoorCall, "route"> & { route: PositionRoute };
export type PositionDoor = (services: PositionDoorServices, call: PositionDoorCall) => Promise<PositionDoorOutcome>;

export { checkedQuery, notFound, ok, problemOfRead, refused, refusedFor, targetNotFound, unavailable, UUID } from "./issue-door-call";

/** A business rule refused the change, with the reason the contract names (data-model section 6). `discardPossible` only with `change_in_progress`. */
export const refusedWith = (reason: string, discardPossible = false): PositionDoorOutcome => ({
  kind: "problem", problem: { kind: "refused", reason, ...(discardPossible ? { discardPossible: true as const } : {}) },
});

/** The reader of one door call; undefined when the caller has no store token (the door then fails closed). */
export function readerOf(services: PositionDoorServices, call: PositionDoorCall): RegisterReader | undefined {
  return createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
}
