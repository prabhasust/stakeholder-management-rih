// F-026 T026 (FR-017; ADR-F026-01; contracts/accountability-bff.openapi.yaml): what an accountability door is given and
// gives back. The services and outcomes are the register's (F-014), as F-021's and F-023's doors use, so every record
// door answers alike. Kept apart from the doors so the registry and the doors do not import each other.
import { createRegisterReader, type RegisterReader } from "../register/register-reads";
import type { RegisterDoorCall, RegisterDoorOutcome, RegisterDoorServices } from "./register-door-call";

export type AccountabilityOperation = "listAccountabilityItems" | "getAccountabilityBoard" | "listAccountabilityOwners";

export interface AccountabilityRoute {
  operation: AccountabilityOperation;
}

export type AccountabilityDoorServices = RegisterDoorServices;
export type AccountabilityDoorOutcome = RegisterDoorOutcome;
export type AccountabilityDoorCall = Omit<RegisterDoorCall, "route"> & { route: AccountabilityRoute };
export type AccountabilityDoor = (services: AccountabilityDoorServices, call: AccountabilityDoorCall) => Promise<AccountabilityDoorOutcome>;

/** The reader of one door call; undefined when the caller has no store token (the door then fails closed). */
export function readerOf(services: AccountabilityDoorServices, call: AccountabilityDoorCall): RegisterReader | undefined {
  return createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
}
