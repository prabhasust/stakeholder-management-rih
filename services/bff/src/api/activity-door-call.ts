// F-035 T033 (FR-008, FR-026; contracts/activity-bff.openapi.yaml): what an activity door is given and gives back, and the small
// checks every activity door shares. Kept apart from the doors so the read and write doors do not import each other. The
// services, outcomes and kept replies are the register's (F-014), so every feature answers alike.
// The one 404: a record that is missing and one the caller may not open give the same reply (`notFound`), so a reply never
// says which it was. A door never builds its own problem for either.
import { createRegisterReader, type RegisterReader } from "../register/register-reads";
import type { RegisterDoorCall, RegisterDoorOutcome, RegisterDoorServices } from "./register-door-call";
import { problemOfActivityRefusal, type ActivityRefusal } from "./activity-problems";
import { checkedQuery, notFound, ok, problemOfRead, refused, unavailable, UUID } from "./risk-door-call";

export type ActivityOperation =
  | "listFeed" | "listFollowing" | "listColleagues" | "listRecordActivity" | "getRecordSocial"
  | "followRecord" | "stopFollowing" | "sendMention" | "markNoted" | "removeNotedMark";

export interface ActivityRoute {
  operation: ActivityOperation;
  /** The path values, as sent; each door checks its own against the contract's limits. */
  kind?: string;
  id?: string;
  itemKind?: string;
  itemId?: string;
}

export type ActivityDoorServices = RegisterDoorServices;
export type ActivityDoorOutcome = RegisterDoorOutcome;
export type ActivityDoorCall = Omit<RegisterDoorCall, "route"> & { route: ActivityRoute };
export type ActivityDoor = (services: ActivityDoorServices, call: ActivityDoorCall) => Promise<ActivityDoorOutcome>;

export { checkedQuery, notFound, ok, problemOfRead, refused, unavailable, UUID };

/** A refusal of data-model section 6 as a reply: the reason goes to the log, the reply names the problem and the field. */
export const refusedFor = (reason: ActivityRefusal): ActivityDoorOutcome => ({ kind: "problem", problem: problemOfActivityRefusal(reason) });

/** The reader of one door call; undefined when the caller has no store token (the door then fails closed). */
export function readerOf(services: ActivityDoorServices, call: ActivityDoorCall): RegisterReader | undefined {
  return createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
}

/** The record kinds a path names, and the canonical table of each (data-model.md section 7, "Name mapping"). */
export const RECORD_TABLE_OF_KIND = { people: "person", organisations: "organisation", issues: "issue", commitments: "commitment" } as const;
export type ActivityRecordKind = keyof typeof RECORD_TABLE_OF_KIND;
export type ActivityRecordTable = typeof RECORD_TABLE_OF_KIND[ActivityRecordKind];

/** The kinds a user may follow: a commitment is owned, never followed (FR-002). */
export const FOLLOWABLE_KINDS: readonly ActivityRecordKind[] = ["people", "organisations", "issues"];

/** The first problem with the two path values every record door takes: a known kind and a uuid, or a 400 naming the field. */
export function recordPathProblem(call: ActivityDoorCall, allowedKinds: readonly ActivityRecordKind[] = Object.keys(RECORD_TABLE_OF_KIND) as ActivityRecordKind[]): ActivityDoorOutcome | undefined {
  const { kind = "", id = "" } = call.route;
  if (!(allowedKinds as readonly string[]).includes(kind)) return refused("kind");
  if (!UUID.test(id)) return refused("id");
  return undefined;
}

/** The table the path's kind names. Call only after `recordPathProblem` returned nothing. */
export const tableOfKind = (kind: string | undefined): ActivityRecordTable => RECORD_TABLE_OF_KIND[kind as ActivityRecordKind];
