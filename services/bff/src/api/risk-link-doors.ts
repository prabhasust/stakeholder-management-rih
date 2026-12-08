// F-023 T076 (FR-015, FR-016; contracts/risk-bff.openapi.yaml): adding and ending a risk's person links and its
// relations. Each is decided by F-006 `edit` on the risk alone, then written inside the logged change step. Ending
// archives the entry; nothing is deleted.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { TableName } from "../../../../packages/canonical-model/types";
import { withChangeLogged } from "../access/access-logging-steps";
import { storeTableOf } from "../access/record-facts";
import type { RegisterReader } from "../register/register-reads";
import { RISK_FIELDS } from "../risks/risk-page";
import { newPersonLink, newRelation, type RelationCheck } from "../risks/risk-relations";
import { personLinkOf, relationOf } from "../risks/risk-write-input";
import { clock, decideOnStored, keyOf, once, problem, problemOfWrite, readyReader, versionOf } from "./register-write-doors";
import { refused, refusedFor, unavailable, UUID, type RiskDoorCall, type RiskDoorOutcome, type RiskDoorServices } from "./risk-door-call";
import { checkedTarget, pageAfter } from "./risk-write-call";

/** The checks every one of the four doors shares: the risk, the key, the user's right on the risk, and not archived. */
async function onRisk(
  services: RiskDoorServices, call: RiskDoorCall, change: (reader: RegisterReader, riskId: string) => Promise<RiskDoorOutcome>,
): Promise<RiskDoorOutcome> {
  const target = checkedTarget(call);
  if (target) return target;
  const idempotency = keyOf(call);
  if ("refusal" in idempotency) return idempotency.refusal;
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const riskId = call.route.id as string;
  const risk = await decideOnStored(reader, call.route.operation, "edit", "risk", riskId, RISK_FIELDS);
  if ("refusal" in risk) return risk.refusal;
  return once(services, call, idempotency.key, async () => (risk.row.state === "archived" ? refusedFor("risk_archived") : change(reader, riskId)));
}

/** The entry is written, logged as a change to the risk, and the page answered. */
async function add(
  services: RiskDoorServices, call: RiskDoorCall, reader: RegisterReader, riskId: string, table: TableName, check: RelationCheck,
): Promise<RiskDoorOutcome> {
  if ("failure" in check) return problemOfWrite(reader, check.failure);
  if ("refusal" in check) return refusedFor(check.refusal, check.field);
  const written = await withChangeLogged(reader.request, {
    operation: call.route.operation, action: "edit", storeTable: storeTableOf("risk"), id: riskId,
    call: () => reader.request.store.createRecord(table, check.fields),
  });
  return written.status === "success" ? pageAfter(services, call, riskId, 201) : problemOfWrite(reader, written);
}

/**
 * A relation is stored under the risk's own access, so the issue or interaction at its other end is checked here.
 * Undefined when the user may open it. A person link needs no such step: the store already hides it with its person.
 */
async function hiddenRecordProblem(reader: RegisterReader, relation: StoredRecord): Promise<RiskDoorOutcome | undefined> {
  const table = relation.relatedTable === "srih_interaction" ? "interaction" : "issue";
  const record = await reader.readOne(table, String(relation.relatedRecord), []);
  if (!record.ok) return problemOfWrite(reader, record.failure);
  return record.value === undefined ? refusedFor("not_on_this_risk") : undefined;
}

/**
 * Ends one entry. It must be this risk's, still active and visible to the user; anything else is the one 404, so
 * nothing is learned about another record. The version sent is the entry's own.
 */
async function end(
  services: RiskDoorServices, call: RiskDoorCall, table: "link" | "risk-relation", riskField: "artefact" | "risk", entryId: string | undefined,
): Promise<RiskDoorOutcome> {
  if (entryId === undefined || !UUID.test(entryId)) return refused(table === "link" ? "linkId" : "relationId");
  const version = versionOf(call);
  if (version === undefined) return refused("If-Match");
  return onRisk(services, call, async (reader, riskId) => {
    const fields = table === "link" ? [riskField] : [riskField, "relatedTable", "relatedRecord"];
    const found = await reader.listAll(table, { where: { [riskField]: riskId }, fields });
    if (!found.ok) return problemOfWrite(reader, found.failure);
    const entry = found.value.rows.find((row) => row.id === entryId);
    if (entry === undefined) return refusedFor("not_on_this_risk");
    // Checked before the version, so a wrong version says nothing about a record the user cannot open.
    const hidden = table === "risk-relation" ? await hiddenRecordProblem(reader, entry) : undefined;
    if (hidden) return hidden;
    if (String(entry.version) !== version) return problem("conflict");
    const written = await withChangeLogged(reader.request, {
      operation: call.route.operation, action: "edit", storeTable: storeTableOf("risk"), id: riskId,
      call: () => reader.request.store.archiveRecord(table, entryId, version),
    });
    return written.status === "success" ? pageAfter(services, call, riskId) : problemOfWrite(reader, written);
  });
}

export async function addRiskPersonLinkDoor(services: RiskDoorServices, call: RiskDoorCall): Promise<RiskDoorOutcome> {
  const input = personLinkOf(call.body);
  if (!input.ok) return refused(input.field);
  const { person, role } = input.value;
  const today = clock(services).toISOString().slice(0, 10);
  return onRisk(services, call, async (reader, riskId) =>
    add(services, call, reader, riskId, "link", await newPersonLink(reader, riskId, person, role, today)));
}

export const endRiskPersonLinkDoor = (services: RiskDoorServices, call: RiskDoorCall) =>
  end(services, call, "link", "artefact", call.route.linkId);

export async function addRiskRelationDoor(services: RiskDoorServices, call: RiskDoorCall): Promise<RiskDoorOutcome> {
  const input = relationOf(call.body);
  if (!input.ok) return refused(input.field);
  const { table, record } = input.value;
  return onRisk(services, call, async (reader, riskId) =>
    add(services, call, reader, riskId, "risk-relation", await newRelation(reader, riskId, table, record)));
}

export const endRiskRelationDoor = (services: RiskDoorServices, call: RiskDoorCall) =>
  end(services, call, "risk-relation", "risk", call.route.relationId);
