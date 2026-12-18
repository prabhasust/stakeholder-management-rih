// F-023: what a risk door is given and gives back (contracts/risk-bff.openapi.yaml), and the small checks every risk
// door shares. Kept apart from risk-doors.ts so the read and write doors do not import each other. The services,
// outcomes and kept replies are the register's (F-014), so both features answer alike.
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import { createRegisterReader, type RegisterReader } from "../register/register-reads";
import type { RegisterDoorCall, RegisterDoorOutcome, RegisterDoorServices } from "./register-door-call";
import { problemOfStoreFailure } from "./register-problems";
import { problemOfRiskRefusal, type RiskRefusal } from "./risk-problems";

export type RiskOperation =
  | "listRisks" | "createRisk" | "getRiskMatrix" | "listEscalatedRisks" | "getRiskSettings" | "getEscalationContacts"
  | "changeEscalationContacts" | "changeRiskMatrix" | "getRisk" | "updateRisk" | "changeRiskOwner" | "closeRisk" | "archiveRisk"
  | "escalateRisk" | "clearRiskEscalation" | "addRiskPersonLink" | "endRiskPersonLink" | "addRiskRelation" | "endRiskRelation";

export interface RiskRoute {
  operation: RiskOperation;
  /** The path values, as sent; each door checks its own against the contract's limits. */
  id?: string;
  level?: string;
  linkId?: string;
  relationId?: string;
}

export type RiskDoorServices = RegisterDoorServices;
export type RiskDoorOutcome = RegisterDoorOutcome;
export type RiskDoorCall = Omit<RegisterDoorCall, "route"> & { route: RiskRoute };
export type RiskDoor = (services: RiskDoorServices, call: RiskDoorCall) => Promise<RiskDoorOutcome>;

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const ok = (body: unknown): RiskDoorOutcome => ({ kind: "ok", body });
export const refused = (field: string): RiskDoorOutcome => ({ kind: "problem", problem: { kind: "bad_request", field } });
export const unavailable: RiskDoorOutcome = { kind: "problem", problem: { kind: "unavailable" } };
export const notFound: RiskDoorOutcome = { kind: "problem", problem: { kind: "not_found" } };
export const refusedFor = (reason: RiskRefusal, field?: string): RiskDoorOutcome => ({ kind: "problem", problem: problemOfRiskRefusal(reason, field) });

/** The problem for a failed read: the settings read's store failure when there was one, else the read's own. */
export function problemOfRead(reader: RegisterReader, failure: ConnectorFailureResult, shape: "one" | "many"): RiskDoorOutcome {
  return { kind: "problem", problem: problemOfStoreFailure(reader.settingsStoreFailure() ?? failure, shape) };
}

/** Query parameters: only the named ones, each at most once. The first one outside names itself. */
export function checkedQuery(query: URLSearchParams, allowed: readonly string[]): { values: Record<string, string>; refusal?: RiskDoorOutcome } {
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
export function readerOf(services: RiskDoorServices, call: RiskDoorCall): RegisterReader | undefined {
  return createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
}
