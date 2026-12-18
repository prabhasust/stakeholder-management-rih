// F-023 T037 (FR-001 to FR-003, FR-005, FR-007, FR-021; contracts/risk-bff.openapi.yaml): creating and changing a
// risk. The shared steps are in risk-write-call.ts. The record store works out the rating; no door sends one.
import type { RecordFields } from "../../../../connectors/record-store/port";
import { decideAction, type UserAccess } from "../../../../packages/access-model";
import { withChangeLogged } from "../access/access-logging-steps";
import { factsOf, storeTableOf } from "../access/record-facts";
import { accessOfNamedUser } from "../register/owners";
import type { RegisterReader } from "../register/register-reads";
import { mayOwnRisk } from "../risks/risk-owner";
import { riskCategoriesOf } from "../risks/risk-reference";
import { newRiskOf, ownerChangeOf, riskChangeOf, type NewRisk } from "../risks/risk-write-input";
import { keyOf, once, problemOfWrite, readyReader, refusedAndLogged } from "./register-write-doors";
import { refused, refusedFor, unavailable, type RiskDoorCall, type RiskDoorOutcome, type RiskDoorServices } from "./risk-door-call";
import { changeStoredRisk, pageAfter, type StoredChange } from "./risk-write-call";

/** A named owner who may not own the risk is `owner_cannot_own`. The signed-in user is judged on this request's access. */
function ownerProblem(services: RiskDoorServices, reader: RegisterReader, user: UserAccess, owner: string, facts: RecordFields): RiskDoorOutcome | undefined {
  if (services.groupsOfNamedUser === undefined) return unavailable;
  const named = owner === user.hubUserId ? user : accessOfNamedUser(services.groupsOfNamedUser, reader.request.settings, owner);
  return mayOwnRisk(named, factsOf("risk", { ...facts, responsiblePerson: owner })) ? undefined : refusedFor("owner_cannot_own");
}

/** A chosen category must be a risk category that is still offered. */
async function categoryProblem(reader: RegisterReader, id: string): Promise<RiskDoorOutcome | undefined> {
  const categories = await riskCategoriesOf(reader);
  if (!categories.ok) return problemOfWrite(reader, categories.failure);
  const category = categories.value.find((candidate) => candidate.id === id);
  if (category === undefined) return refused("category");
  return category.retired ? refusedFor("retired_value", "category") : undefined;
}

/** One logged update of the risk with the version the user read; undefined when it was made. */
export async function updateRisk(reader: RegisterReader, operation: string, id: string, version: string, changes: RecordFields): Promise<RiskDoorOutcome | undefined> {
  const written = await withChangeLogged(reader.request, {
    operation, action: "edit", storeTable: storeTableOf("risk"), id, call: () => reader.request.store.updateRecord("risk", id, version, changes),
  });
  return written.status === "success" ? undefined : problemOfWrite(reader, written);
}

// "Could not confirm" is not kept as a key's reply (`once`), so the id of the risk a key made is kept under this name
// of its own: a retry reads that risk back and never makes a second one.
const MADE_BY_KEY = "createRisk made";

/** The risk this user's key has already made, if it made one. */
function riskMadeBy(services: RiskDoorServices, call: RiskDoorCall, key: string): string | undefined {
  const kept = services.replies!.kept.replayOf(call.claims.oid, MADE_BY_KEY, key);
  return kept?.kind === "ok" ? (kept.body as { id: string }).id : undefined;
}

async function writeNewRisk(services: RiskDoorServices, call: RiskDoorCall, reader: RegisterReader, risk: NewRisk, key: string): Promise<RiskDoorOutcome> {
  const { owner, ...fields } = risk;
  let id = "";
  const written = await withChangeLogged(reader.request, {
    operation: call.route.operation, action: "create", storeTable: storeTableOf("risk"), id: undefined,
    call: () => reader.request.store.createRecord("risk", { ...fields, responsiblePerson: owner, status: "open", escalated: false }),
    newIdOf: (result) => {
      id = result.id;
      services.replies!.kept.keep(call.claims.oid, MADE_BY_KEY, key, { kind: "ok", body: { id } });
      return id;
    },
  });
  return written.status === "success" ? pageAfter(services, call, id, 201) : problemOfWrite(reader, written);
}

/** POST /api/v1/risks */
export async function createRiskDoor(services: RiskDoorServices, call: RiskDoorCall): Promise<RiskDoorOutcome> {
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  const idempotency = keyOf(call);
  if ("refusal" in idempotency) return idempotency.refusal;
  const input = newRiskOf(call.body);
  if (!input.ok) return refused(input.field);
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfWrite(reader, storeFailure);
  const { owner, scope, sensitivity, category } = input.value;
  const proposed = { scope, sensitivity, responsiblePerson: owner };
  const decision = decideAction(user, "create", factsOf("risk", proposed));
  if (!decision.allowed) return refusedAndLogged(reader, call.route.operation, "create", "risk", decision);
  return once(services, call, idempotency.key, async () => {
    const made = riskMadeBy(services, call, idempotency.key);
    if (made !== undefined) return pageAfter(services, call, made, 201);
    return ownerProblem(services, reader, user, owner, proposed)
      ?? await categoryProblem(reader, category)
      ?? writeNewRisk(services, call, reader, input.value, idempotency.key);
  });
}

/** PATCH /api/v1/risks/{id} */
export async function updateRiskDoor(services: RiskDoorServices, call: RiskDoorCall): Promise<RiskDoorOutcome> {
  const input = riskChangeOf(call.body);
  if (!input.ok) return refused(input.field);
  return changeStoredRisk(services, call, "edit", async ({ reader, row, id }: StoredChange) => {
    if (row.state === "archived") return refusedFor("risk_archived");
    const { category } = input.value;
    // A risk keeps a category that has since been retired; only a new choice is checked.
    if (typeof category === "string" && category !== row.category) {
      const problem = await categoryProblem(reader, category);
      if (problem) return problem;
    }
    return await updateRisk(reader, call.route.operation, id, String(row.version), input.value) ?? pageAfter(services, call, id);
  });
}

/** PUT /api/v1/risks/{id}/owner: the "own" rights move with the responsible person in the same save. */
export async function changeRiskOwnerDoor(services: RiskDoorServices, call: RiskDoorCall): Promise<RiskDoorOutcome> {
  const input = ownerChangeOf(call.body);
  if (!input.ok) return refused(input.field);
  return changeStoredRisk(services, call, "edit", async ({ reader, row, id }: StoredChange) => {
    if (row.state === "archived") return refusedFor("risk_archived");
    const { owner } = input.value;
    const ownerRefusal = ownerProblem(services, reader, await reader.user(), owner, row);
    if (ownerRefusal) return ownerRefusal;
    return await updateRisk(reader, call.route.operation, id, String(row.version), { responsiblePerson: owner }) ?? pageAfter(services, call, id);
  });
}

/** POST /api/v1/risks/{id}/close: closing a closed risk changes nothing. */
export async function closeRiskDoor(services: RiskDoorServices, call: RiskDoorCall): Promise<RiskDoorOutcome> {
  return changeStoredRisk(services, call, "edit", async ({ reader, row, id }) => {
    if (row.state === "archived") return refusedFor("risk_archived");
    if (row.escalated === true) return refusedFor("escalated_cannot_close");
    if (row.status === "closed") return pageAfter(services, call, id);
    return await updateRisk(reader, call.route.operation, id, String(row.version), { status: "closed" }) ?? pageAfter(services, call, id);
  });
}

/** POST /api/v1/risks/{id}/archive: F-006 `delete`. Links and history are kept, and there is no restore. */
export async function archiveRiskDoor(services: RiskDoorServices, call: RiskDoorCall): Promise<RiskDoorOutcome> {
  return changeStoredRisk(services, call, "delete", async ({ reader, row, id }) => {
    if (row.state === "archived") return refusedFor("risk_archived");
    if (row.escalated === true) return refusedFor("escalated_cannot_archive");
    const written = await withChangeLogged(reader.request, {
      operation: call.route.operation, action: "delete", storeTable: storeTableOf("risk"), id,
      call: () => reader.request.store.archiveRecord("risk", id, String(row.version)),
    });
    return written.status === "success" ? pageAfter(services, call, id) : problemOfWrite(reader, written);
  });
}
