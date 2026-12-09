// F-025: what a relationship door is given and gives back (contracts/relationship-bff.openapi.yaml), and the small
// checks every relationship door shares. Kept apart from the doors so the read, write and settings doors do not import
// each other. The services, outcomes and kept replies are the register's (F-014), so every feature answers alike.
import { createRegisterReader, type RegisterReader } from "../register/register-reads";
import type { RegisterDoorCall, RegisterDoorOutcome, RegisterDoorServices } from "./register-door-call";
import { problemOfRelationshipRefusal, type RelationshipRefusal } from "./relationship-problems";
import { checkedQuery, notFound, ok, problemOfRead, refused, unavailable, UUID } from "./risk-door-call";

export type RelationshipOperation =
  | "getStakeholderAssessments" | "recordAssessment" | "refuseAssessmentChange" | "refuseAssessmentDelete" | "listPriority"
  | "getPriorityMap" | "getHeatMap" | "listHeatMapCell" | "listNeedsAttention" | "getRelationshipSettings"
  | "changePriorityWeights" | "changeAttentionStatuses" | "changeStaleDays";

export interface RelationshipRoute {
  operation: RelationshipOperation;
  /** The path values, as sent; each door checks its own against the contract's limits. */
  kind?: string;
  id?: string;
  assessmentId?: string;
}

export type RelationshipDoorServices = RegisterDoorServices;
export type RelationshipDoorOutcome = RegisterDoorOutcome;
export type RelationshipDoorCall = Omit<RegisterDoorCall, "route"> & { route: RelationshipRoute };
export type RelationshipDoor = (services: RelationshipDoorServices, call: RelationshipDoorCall) => Promise<RelationshipDoorOutcome>;

export { checkedQuery, notFound, ok, problemOfRead, refused, unavailable, UUID };

/** A refusal of data-model section 5 as a reply: the reason goes to the log, the reply names the problem and the field. */
export const refusedFor = (reason: RelationshipRefusal, field?: string): RelationshipDoorOutcome => ({ kind: "problem", problem: problemOfRelationshipRefusal(reason, field) });

/** The reader of one door call; undefined when the caller has no store token (the door then fails closed). */
export function readerOf(services: RelationshipDoorServices, call: RelationshipDoorCall): RegisterReader | undefined {
  return createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
}
