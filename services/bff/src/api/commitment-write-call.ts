// F-021 T030: the steps every changing commitment door shares, in the order F-014's write doors take them:
//   1 check the headers and body, before the store is asked anything;
//   2 decide as the signed-in user with F-006 (a refusal is logged; a commitment they may not open is 404);
//   3 serve once per Idempotency-Key, so a repeat is decided again and then given the kept reply;
//   4 check the version sent (If-Match), then the commitment's own rules, then log and write;
//   5 read the commitment again and answer its page.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { RegisterReader } from "../register/register-reads";
import { COMMITMENT_FIELDS } from "../commitments/commitment-page";
import { decideOnStored, keyOf, once, problem, readyReader, versionOf } from "./register-write-doors";
import { getCommitmentDoor } from "./commitment-doors";
import { refused, unavailable, UUID, type CommitmentDoorCall, type CommitmentDoorOutcome, type CommitmentDoorServices } from "./commitment-door-call";

/** The path id, and no query string: a change takes none. */
export function checkedTarget(call: CommitmentDoorCall): CommitmentDoorOutcome | undefined {
  if (call.route.id === undefined || !UUID.test(call.route.id)) return refused("id");
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  return undefined;
}

/** The commitment's page as it now stands. A change that cannot be read back is "could not confirm", never "not saved". */
export async function pageAfter(services: CommitmentDoorServices, call: CommitmentDoorCall, id: string, status?: 201): Promise<CommitmentDoorOutcome> {
  const read = await getCommitmentDoor(services, { ...call, route: { operation: call.route.operation, id }, query: new URLSearchParams(), body: undefined });
  if (read.kind !== "ok") return problem("outcome_unknown");
  return status === undefined ? { kind: "ok", body: read.body } : { kind: "ok", body: read.body, status };
}

/** What a change to one commitment is given once it is decided: who is asking and the stored commitment. */
export interface StoredChange {
  reader: RegisterReader;
  row: StoredRecord;
  id: string;
}

/**
 * A change to a stored commitment that carries a version: steps 1 to 4 above around `change`. A stale version is 412
 * before any rule of the commitment is applied, so a late save is never told about a state the user has not seen.
 */
export async function changeStoredCommitment(
  services: CommitmentDoorServices, call: CommitmentDoorCall, action: "edit" | "delete", change: (stored: StoredChange) => Promise<CommitmentDoorOutcome>,
  // A further access rule of one door, decided with the others: before a kept reply and before the version is looked at.
  alsoAllowed?: (stored: StoredChange) => Promise<CommitmentDoorOutcome | undefined>,
): Promise<CommitmentDoorOutcome> {
  const target = checkedTarget(call);
  if (target) return target;
  const idempotency = keyOf(call);
  if ("refusal" in idempotency) return idempotency.refusal;
  const version = versionOf(call);
  if (version === undefined) return refused("If-Match");
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const id = call.route.id as string;
  const stored = await decideOnStored(reader, call.route.operation, action, "commitment", id, COMMITMENT_FIELDS);
  if ("refusal" in stored) return stored.refusal;
  const decided = { reader, row: stored.row, id };
  const refusal = await alsoAllowed?.(decided);
  if (refusal) return refusal;
  return once(services, call, idempotency.key, async () => (String(stored.row.version) === version ? change(decided) : problem("conflict")));
}
