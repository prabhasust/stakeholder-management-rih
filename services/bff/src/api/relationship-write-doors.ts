// F-025 T044, T045 (FR-001 to FR-006, FR-022; contracts/relationship-bff.openapi.yaml): recording an assessment, and
// the two doors that always refuse to change or delete one. An assessment is added, never changed (FR-004). The checks run
// in a fixed order so a refusal never says more than it should: the stakeholder (a hidden one is a 404), then F-006's
// `create` decision with the stakeholder's current owners and the column profile (one 403 for every reason), then the
// typed fields (400, naming the field), and only then the kept reply or the save. `assessedBy` and `assessedOn` are set
// here, never taken from the caller.
import { createHash } from "node:crypto";
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction, refusal } from "../../../../packages/access-model";
import { withChangeLogged } from "../access/access-logging-steps";
import { factsOf, storeTableOf, withStakeholderOwners } from "../access/record-facts";
import { assignmentsOf } from "../register/register-facts";
import { holdsAssessmentProfile, assessmentIdOf, checkedAssessmentInput } from "../relationships/assessment-rules";
import { assessmentsViewOf, stakeholderPageFields } from "../relationships/assessment-view";
import { keyOf, once, problem, problemOfWrite, readyReader, refusedAndLogged } from "./register-write-doors";
import {
  notFound, problemOfRead, refused, refusedFor, unavailable, UUID,
  type RelationshipDoorCall, type RelationshipDoorOutcome, type RelationshipDoorServices,
} from "./relationship-door-call";

const KINDS = { people: "person", organisations: "organisation" } as const;
const now = (services: RelationshipDoorServices): Date => services.now?.() ?? new Date();
// The hash of the body a key was first used with is kept under this name beside the key's reply, so the same key with a
// different body is found out (the register's kept-reply rule decides only a repeat of the same request).
const BODY_OF_KEY = "recordAssessment body";

/** The stakeholder, read as the user: its table and row, or the one 404 for missing and hidden alike. */
async function stakeholderOf(
  _services: RelationshipDoorServices, call: RelationshipDoorCall, reader: NonNullable<Awaited<ReturnType<typeof readyReader>>>,
): Promise<{ refusal: RelationshipDoorOutcome } | { table: "person" | "organisation"; row: StoredRecord }> {
  const { kind, id = "" } = call.route;
  const table = KINDS[kind as keyof typeof KINDS];
  const row = await reader.readOne(table, id, stakeholderPageFields(table));
  if (!row.ok) return { refusal: problemOfRead(reader, row.failure, "one") };
  if (row.value === undefined) return { refusal: notFound };
  return { table, row: row.value };
}

/** The path values every door here checks first: a known kind and a uuid. */
function pathProblem(call: RelationshipDoorCall): RelationshipDoorOutcome | undefined {
  const { kind, id = "" } = call.route;
  if (kind !== "people" && kind !== "organisations") return refused("kind");
  if (!UUID.test(id)) return refused("id");
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  return undefined;
}

/** POST /api/v1/relationships/{kind}/{id}/assessments */
export async function recordAssessmentDoor(services: RelationshipDoorServices, call: RelationshipDoorCall): Promise<RelationshipDoorOutcome> {
  const bad = pathProblem(call);
  if (bad) return bad;
  const idempotency = keyOf(call);
  if ("refusal" in idempotency) return idempotency.refusal;
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfWrite(reader, storeFailure);
  const found = await stakeholderOf(services, call, reader);
  if ("refusal" in found) return found.refusal;
  const { table, row } = found;

  // F-006 `create`, with the stakeholder's current owners read as the user (CR-F025-01); the column profile is checked
  // beside it, and both give the same refusal so the reply never says which rule held.
  const assignments = await assignmentsOf(reader, [row.id]);
  if (!assignments.ok) return problemOfRead(reader, assignments.failure, "one");
  const facts = withStakeholderOwners(factsOf("assessment", { scope: row.scope, sensitivity: row.sensitivity }), assignments.value.get(row.id) ?? [], now(services));
  const decision = decideAction(user, "create", facts);
  if (!decision.allowed) return refusedAndLogged(reader, call.route.operation, "create", "assessment", decision);
  if (!holdsAssessmentProfile(user)) return refusedAndLogged(reader, call.route.operation, "create", "assessment", refusal("action_not_allowed"));

  const input = checkedAssessmentInput(call.body);
  if (!input.ok) return refusedFor(input.reason, input.field);
  if (row.state === "archived") return refusedFor("stakeholder_archived");

  const stakeholderId = row.id;
  const assessmentId = assessmentIdOf(stakeholderId, user.hubUserId, idempotency.key);
  const bodyHash = createHash("sha256").update(JSON.stringify(input.value)).digest("hex");
  const bodyRoute = `${BODY_OF_KEY} ${stakeholderId}`;
  const earlier = services.replies!.kept.replayOf(call.claims.oid, bodyRoute, idempotency.key);
  if (earlier?.kind === "ok" && (earlier.body as { hash: string }).hash !== bodyHash) return { kind: "problem", problem: { kind: "conflict", field: "Idempotency-Key" } };

  const pageAfter = async (): Promise<RelationshipDoorOutcome> => {
    const reread = await reader.readOne(table, stakeholderId, stakeholderPageFields(table));
    if (!reread.ok || reread.value === undefined) return problem("outcome_unknown");
    const view = await assessmentsViewOf(reader, table, reread.value, now(services));
    return view.ok ? { kind: "ok", body: view.value, status: 201 } : problem("outcome_unknown");
  };

  return once(services, { claims: call.claims, route: { operation: call.route.operation, id: stakeholderId } }, idempotency.key, async () => {
    // The same request after the kept replies were lost: the assessment this key made is there under its own id.
    const already = await reader.readOne("assessment", assessmentId, ["stakeholder"]);
    if (already.ok && already.value !== undefined) return pageAfter();
    const fields = {
      stakeholder: `${table}:${stakeholderId}`, statusRating: input.value.relationshipStatus, sentiment: input.value.sentiment,
      power: input.value.power, proximity: input.value.proximity, interest: input.value.interest, urgency: input.value.urgency,
      comment: input.value.comment, assessedBy: user.hubUserId, assessedOn: now(services).toISOString(),
    };
    const written = await withChangeLogged(reader.request, {
      operation: call.route.operation, action: "create", storeTable: storeTableOf("assessment"), id: undefined,
      newIdOf: () => assessmentId, call: () => reader.request.store.createRecord("assessment", fields, assessmentId),
    });
    if (written.status !== "success") return problemOfWrite(reader, written);
    services.replies!.kept.keep(call.claims.oid, bodyRoute, idempotency.key, { kind: "ok", body: { hash: bodyHash } });
    return pageAfter();
  });
}

/** The two refusal doors: found first (a hidden stakeholder is a 404), then refused and logged, whatever the key or the id. */
async function refuseKept(services: RelationshipDoorServices, call: RelationshipDoorCall, action: "edit" | "delete"): Promise<RelationshipDoorOutcome> {
  const bad = pathProblem(call);
  if (bad) return bad;
  if (!UUID.test(call.route.assessmentId ?? "")) return refused("assessmentId");
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfWrite(reader, storeFailure);
  const found = await stakeholderOf(services, call, reader);
  if ("refusal" in found) return found.refusal;
  // F-006 refuses `edit` and `delete` of an assessment for everyone (AM-17); the refusal is logged as any other.
  const decision = decideAction(user, action, factsOf("assessment", { scope: found.row.scope, sensitivity: found.row.sensitivity }));
  return refusedAndLogged(reader, call.route.operation, action, "assessment", decision.allowed ? refusal("action_not_allowed") : decision);
}

/** PATCH /api/v1/relationships/{kind}/{id}/assessments/{assessmentId} */
export const refuseAssessmentChangeDoor = (services: RelationshipDoorServices, call: RelationshipDoorCall) => refuseKept(services, call, "edit");
/** DELETE /api/v1/relationships/{kind}/{id}/assessments/{assessmentId} */
export const refuseAssessmentDeleteDoor = (services: RelationshipDoorServices, call: RelationshipDoorCall) => refuseKept(services, call, "delete");
