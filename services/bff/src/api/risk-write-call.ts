// F-023 T037: the steps every changing risk door shares, in the order F-014's write doors take them:
//   1 check the headers and body, before the store is asked anything;
//   2 decide as the signed-in user with F-006 (a refusal is logged; a risk they may not open is 404);
//   3 serve once per Idempotency-Key, so a repeat is decided again and then given the kept reply;
//   4 check the version sent (If-Match), then the risk's own rules, then log and write;
//   5 read the risk again and answer its page.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { RISK_FIELDS, type RiskRecordView } from "../risks/risk-page";
import type { RegisterReader } from "../register/register-reads";
import { decideOnStored, keyOf, once, problem, readyReader, versionOf } from "./register-write-doors";
import { getRiskDoor } from "./risk-doors";
import { refused, unavailable, UUID, type RiskDoorCall, type RiskDoorOutcome, type RiskDoorServices } from "./risk-door-call";

/** The path id, and no query string: a change takes none. */
export function checkedTarget(call: RiskDoorCall): RiskDoorOutcome | undefined {
  if (call.route.id === undefined || !UUID.test(call.route.id)) return refused("id");
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  return undefined;
}

/** The risk's page as it now stands. A change that cannot be read back is "could not confirm", never "not saved". */
export async function riskAfterChange(services: RiskDoorServices, call: RiskDoorCall, id: string): Promise<{ view: RiskRecordView } | { refusal: RiskDoorOutcome }> {
  const read = await getRiskDoor(services, { ...call, route: { operation: call.route.operation, id }, query: new URLSearchParams(), body: undefined });
  return read.kind === "ok" ? { view: read.body as RiskRecordView } : { refusal: problem("outcome_unknown") };
}

export async function pageAfter(services: RiskDoorServices, call: RiskDoorCall, id: string, status?: 201): Promise<RiskDoorOutcome> {
  const after = await riskAfterChange(services, call, id);
  if ("refusal" in after) return after.refusal;
  return status === undefined ? { kind: "ok", body: after.view } : { kind: "ok", body: after.view, status };
}

/** What a change to one risk is given once it is decided: who is asking and the stored risk. */
export interface StoredChange {
  reader: RegisterReader;
  row: StoredRecord;
  id: string;
}

/**
 * A change to a stored risk that carries a version: steps 1 to 4 above around `change`. A stale version is 412 before
 * any rule of the risk is applied, so a late save is never told about a state the user has not seen.
 */
export async function changeStoredRisk(
  services: RiskDoorServices, call: RiskDoorCall, action: "edit" | "delete", change: (stored: StoredChange) => Promise<RiskDoorOutcome>,
  // A further access rule of one door, decided with the others: before a kept reply and before the version is looked at.
  alsoAllowed?: (stored: StoredChange) => Promise<RiskDoorOutcome | undefined>,
): Promise<RiskDoorOutcome> {
  const target = checkedTarget(call);
  if (target) return target;
  const idempotency = keyOf(call);
  if ("refusal" in idempotency) return idempotency.refusal;
  const version = versionOf(call);
  if (version === undefined) return refused("If-Match");
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const id = call.route.id as string;
  const stored = await decideOnStored(reader, call.route.operation, action, "risk", id, RISK_FIELDS);
  if ("refusal" in stored) return stored.refusal;
  const decided = { reader, row: stored.row, id };
  const refusal = await alsoAllowed?.(decided);
  if (refusal) return refusal;
  return once(services, call, idempotency.key, async () => (String(stored.row.version) === version ? change(decided) : problem("conflict")));
}
