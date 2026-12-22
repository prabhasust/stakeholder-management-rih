// F-022 T044, T045 (FR-013, FR-015 to FR-017, FR-021, FR-022, FR-024, FR-034, FR-037, FR-038; ADR-F022-03, ADR-F022-04): the doors that move a
// position through its lifecycle: submit, approve, return, return to draft, discard, retire, name the approver, and the blind discard of a
// Draft an S&E Lead cannot see. Each is one store action as the signed-in user. The store judges it (the own-draft rule comes before any role
// rule, so every author is refused 409 own_draft whatever else they hold), writes every row it changes and its own access log entry together,
// or writes nothing. So these doors check only the request, send it once with the If-Match the user read, and map the store's answer:
// a refusal to 409 with its reason, a stale version to 412, a reply lost after the send to 503 outcome_unknown (never sent again), an access
// log that could not be written to 503 log_unavailable. A refusal is never retried.
import type { PositionStateRequest } from "../../../../connectors/record-store/port";
import { positionEventRows, type NotifyingChange } from "../notifications/position-events";
import { eligibleApproversOf } from "../positions/approver-eligibility";
import { commentOf, oneIdOf, submissionNumberOf } from "../positions/position-write-input";
import { decideAction, refusal } from "../../../../packages/access-model";
import { factsOf } from "../access/record-facts";
import { POSITION_FIELDS } from "../positions/position-views";
import {
  notFound, ok, refused, unavailable, UUID, type PositionDoorCall, type PositionDoorOutcome, type PositionDoorServices,
} from "./position-door-call";
import { getPositionDoor } from "./position-doors";
import { pageAfter } from "./position-write-doors";
import { keyOf, once, problemOfWrite, readyReader, refusedAndLogged, versionOf } from "./register-write-doors";

type Target = { id: string; versionId?: string } | PositionDoorOutcome;
const isOutcome = (value: Target): value is PositionDoorOutcome => "kind" in value;

/** The ids of the path and no query string, each checked against the contract before the store is asked anything. */
function targetOf(call: PositionDoorCall, withVersion: boolean): Target {
  const id = call.route.id ?? "";
  if (!UUID.test(id)) return refused("id");
  if (withVersion && !UUID.test(call.route.versionId ?? "")) return refused("versionId");
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  return { id: id.toLowerCase(), ...(withVersion ? { versionId: (call.route.versionId as string).toLowerCase() } : {}) };
}

/** What each change needs from the request, or the 400 that refuses it. `undefined` for a change that takes no body. */
type Request = (target: { id: string; versionId?: string }) => PositionStateRequest | { field: string };

/** A reply that is a body gains the count of people the event named who got no notification (F-032, CR-F032-04); any other reply is as it was. */
function withNotNotified(outcome: PositionDoorOutcome, notNotifiedCount: number): PositionDoorOutcome {
  return outcome.kind === "ok" ? ok({ ...(outcome.body as object), notNotifiedCount }, outcome.status) : outcome;
}

/** The steps every lifecycle door shares: check, send once, answer the position's page (or `onGone` when the caller can no longer see it). */
async function lifecycle(
  services: PositionDoorServices, call: PositionDoorCall, withVersion: boolean, request: Request, receiptWhenGone = false, notify?: NotifyingChange,
): Promise<PositionDoorOutcome> {
  const target = targetOf(call, withVersion);
  if (isOutcome(target)) return target;
  const idempotency = keyOf(call);
  if ("refusal" in idempotency) return idempotency.refusal;
  const asked = request(target);
  if ("field" in asked) return refused(asked.field);
  const ifMatch = versionOf(call);
  if (ifMatch === undefined) return refused("If-Match");
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  return once(services, call, idempotency.key, async () => {
    // The people this change tells are worked out first and sent inside the same store action, so a refused change tells nobody (ADR-F032-04).
    let notNotifiedCount = 0;
    let sent: PositionStateRequest = asked;
    if (notify !== undefined && "versionId" in asked) {
      const raised = await positionEventRows(reader, services, notify, target.id, asked.versionId, (services.now ?? (() => new Date()))());
      if (!raised.ok) return problemOfWrite(reader, raised.failure);
      notNotifiedCount = raised.value.notNotifiedCount;
      sent = { ...asked, notifications: raised.value.rows } as PositionStateRequest;
    }
    const changed = await reader.changePositionState(target.id, sent, ifMatch);
    if (changed.status === "failure") return problemOfWrite(reader, changed);
    const answer = (outcome: PositionDoorOutcome) => (notify === undefined ? outcome : withNotNotified(outcome, notNotifiedCount));
    if (!receiptWhenGone) return answer(await pageAfter(services, call, target.id));
    // A return ends a never-approved position's approver's sight of it: the reply then carries nothing about the position (ReturnReceipt).
    const read = await getPositionDoor(services, { ...call, route: { operation: "getPosition", id: target.id }, query: new URLSearchParams(), body: undefined });
    if (read.kind === "ok") return answer(read);
    return read.kind === "problem" && read.problem.kind === "not_found" ? answer(ok({ returned: true })) : { kind: "problem", problem: { kind: "outcome_unknown" } };
  });
}

/** POST .../versions/{versionId}/submit */
export const submitPositionVersionDoor = (services: PositionDoorServices, call: PositionDoorCall) =>
  lifecycle(services, call, true, (target) => ({ change: "submit", versionId: target.versionId as string }), false, "submit");

/** POST .../versions/{versionId}/discard */
export const discardPositionVersionDoor = (services: PositionDoorServices, call: PositionDoorCall) =>
  lifecycle(services, call, true, (target) => ({ change: "discard", versionId: target.versionId as string }));

/** POST .../versions/{versionId}/approve: the submission number the approver read, so a version submitted again is not approved unread. */
export function approvePositionVersionDoor(services: PositionDoorServices, call: PositionDoorCall): Promise<PositionDoorOutcome> {
  const submission = submissionNumberOf(call.body);
  return lifecycle(services, call, true, (target) => (submission.ok ? { change: "approve", versionId: target.versionId as string, submissionNumber: submission.value } : submission), false, "approve");
}

/** POST .../versions/{versionId}/return: the named approver, with a comment. */
export function returnPositionVersionDoor(services: PositionDoorServices, call: PositionDoorCall): Promise<PositionDoorOutcome> {
  const comment = commentOf(call.body);
  return lifecycle(services, call, true, (target) => (comment.ok ? { change: "return", versionId: target.versionId as string, comment: comment.value } : comment), true, "return");
}

/** POST .../versions/{versionId}/return-to-draft: the owner, only while the named approver cannot decide, with a reason. */
export function returnPositionVersionToDraftDoor(services: PositionDoorServices, call: PositionDoorCall): Promise<PositionDoorOutcome> {
  const comment = commentOf(call.body);
  return lifecycle(services, call, true, (target) => (comment.ok ? { change: "return-to-draft", versionId: target.versionId as string, comment: comment.value } : comment));
}

/** POST /api/v1/positions/{id}/retire: final; the store allows it only for an approved position with no open version. */
export const retirePositionDoor = (services: PositionDoorServices, call: PositionDoorCall) => lifecycle(services, call, false, () => ({ change: "retire" }));

/** PUT /api/v1/positions/{id}/approver: the owner names an eligible approver who is not themselves. */
export function namePositionApproverDoor(services: PositionDoorServices, call: PositionDoorCall): Promise<PositionDoorOutcome> {
  const approver = oneIdOf(call.body, "approver");
  return lifecycle(services, call, false, () => (approver.ok ? { change: "name-approver", approver: approver.value } : approver));
}

/** POST /api/v1/positions/{id}/discard-open-draft: an S&E Lead sets aside a Draft they cannot see. If-Match is the position's. */
export async function discardOpenDraftUnseenDoor(services: PositionDoorServices, call: PositionDoorCall): Promise<PositionDoorOutcome> {
  const target = targetOf(call, false);
  if (isOutcome(target)) return target;
  const idempotency = keyOf(call);
  if ("refusal" in idempotency) return idempotency.refusal;
  const ifMatch = versionOf(call);
  if (ifMatch === undefined) return refused("If-Match");
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  return once(services, call, idempotency.key, async () => {
    const discarded = await reader.discardOpenDraft(target.id, ifMatch);
    return discarded.status === "failure" ? problemOfWrite(reader, discarded) : pageAfter(services, call, target.id);
  });
}

/** GET /api/v1/positions/{id}/eligible-approvers: the owner only. A position the caller may not open is 404, as a missing one. */
export async function listEligibleApproversDoor(services: PositionDoorServices, call: PositionDoorCall): Promise<PositionDoorOutcome> {
  const target = targetOf(call, false);
  if (isOutcome(target)) return target;
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const user = await reader.user();
  const read = await reader.readOne("position", target.id, POSITION_FIELDS);
  if (!read.ok) return problemOfWrite(reader, read.failure);
  if (read.value === undefined) return notFound;
  const decision = decideAction(user, "edit", factsOf("position", read.value));
  if (!decision.allowed || read.value.responsiblePerson !== user.hubUserId) {
    return refusedAndLogged(reader, call.route.operation, "edit", "position", decision.allowed ? refusal("action_not_allowed") : decision, target.id);
  }
  if (services.groupsOfNamedUser === undefined || services.knownHubUsers === undefined) return unavailable;
  const approvers = await eligibleApproversOf(reader, services.groupsOfNamedUser, services.knownHubUsers(), read.value);
  return approvers.ok ? ok({ approvers: approvers.value }) : problemOfWrite(reader, approvers.failure);
}
