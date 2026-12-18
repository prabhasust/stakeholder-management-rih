// F-021 T043 (FR-011, BRU-10; contracts/commitment-bff.openapi.yaml removeCommitment, restoreCommitment, deleteCommitment):
//   POST   /api/v1/commitments/{id}/remove    soft delete (S&E Lead) or archive (Data Steward)
//   POST   /api/v1/commitments/{id}/restore   the right of the kind that removed it
//   DELETE /api/v1/commitments/{id}           always refused
// F-006 decides each right, and every repeat again before a kept reply is given. The change is logged before the store is asked.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { createFailureResult } from "../../../../connectors/shared/result";
import { decideAction, refusal } from "../../../../packages/access-model";
import { withChangeLogged } from "../access/access-logging-steps";
import { entriesFor } from "../activity/door-entries";
import { factsOf, storeTableOf } from "../access/record-facts";
import { COMMITMENT_FIELDS, isRemovedRow } from "../commitments/commitment-page";
import { removalFacts, removalRequestOf } from "../commitments/commitment-removal";
import type { RegisterReader } from "../register/register-reads";
import { refused, refusedFor, unavailable, type CommitmentDoorCall, type CommitmentDoorOutcome, type CommitmentDoorServices } from "./commitment-door-call";
import { checkedTarget, pageAfter } from "./commitment-write-call";
import { keyOf, once, problem, problemOfWrite, readyReader, refusedAndLogged, versionOf } from "./register-write-doors";

/** The commitment a removal, a restore or a delete is about, read as the user: one they may not open is the same 404 as a missing one. */
async function commitmentToChange(reader: RegisterReader, id: string): Promise<{ stored: StoredRecord } | { refusal: CommitmentDoorOutcome }> {
  await reader.user();
  const settingsFailure = reader.settingsStoreFailure();
  if (settingsFailure !== undefined) return { refusal: problemOfWrite(reader, settingsFailure) };
  const read = await reader.readOne("commitment", id, COMMITMENT_FIELDS);
  if (!read.ok) return { refusal: problemOfWrite(reader, read.failure) };
  return read.value === undefined ? { refusal: problem("not_found") } : { stored: read.value };
}

/** POST /commitments/{id}/remove */
export async function removeCommitmentDoor(services: CommitmentDoorServices, call: CommitmentDoorCall): Promise<CommitmentDoorOutcome> {
  const target = checkedTarget(call);
  if (target) return target;
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const version = versionOf(call);
  if (version === undefined) return refused("If-Match");
  const input = removalRequestOf(call.body);
  if ("field" in input) return refused(input.field);
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const id = call.route.id!.toLowerCase();

  const opened = await commitmentToChange(reader, id);
  if ("refusal" in opened) return opened.refusal;
  const { stored } = opened;
  const decision = decideAction(await reader.user(), "delete", removalFacts(stored, input.removal));
  if (!decision.allowed) return refusedAndLogged(reader, call.route.operation, "delete", "commitment", decision, id);

  return once(services, call, key.key, async () => {
    if (isRemovedRow(stored)) return refusedFor("already_removed", "state");
    if (String(stored.version) !== version) return problem("conflict");
    // F-035 (CR-F035-03 D): an archive is also an activity entry, saved with it as one change set. A soft delete writes none.
    const [entry] = await entriesFor(reader, [{ recordTable: "commitment", record: id, change: "archived", revision: version, removal: input.removal }], (services.now ?? (() => new Date()))());
    const changes = { state: "archived", removal: input.removal };
    const written = await withChangeLogged<unknown>(reader.request, {
      operation: call.route.operation, action: "delete", storeTable: storeTableOf("commitment"), id,
      call: () => entry === undefined
        ? reader.request.store.updateRecord("commitment", id, version, changes)
        : reader.applyChangeSet([{ action: "update", table: "commitment", id, version, changes }, entry]),
    });
    return written.status === "success" ? pageAfter(services, call, id) : problemOfWrite(reader, written);
  });
}

/** POST /commitments/{id}/restore: decided as the right of the kind that removed it, so a holder of that right now may restore it. */
export async function restoreCommitmentDoor(services: CommitmentDoorServices, call: CommitmentDoorCall): Promise<CommitmentDoorOutcome> {
  const target = checkedTarget(call);
  if (target) return target;
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const id = call.route.id!.toLowerCase();

  const opened = await commitmentToChange(reader, id);
  if ("refusal" in opened) return opened.refusal;
  const { stored } = opened;
  // The stored `removal` is in the facts, so F-006 asks for the right of the kind that removed it. A commitment that is not
  // removed has no kind to ask about: it is answered as such, after the decision of F-006's plain `delete` for the user.
  if (!isRemovedRow(stored)) {
    const user = await reader.user();
    const mayRemoveEither = (["soft-delete", "archive"] as const).some((removalKind) => decideAction(user, "delete", { ...factsOf("commitment", stored), removalKind }).allowed);
    if (!mayRemoveEither) return refusedAndLogged(reader, call.route.operation, "delete", "commitment", refusal("action_not_allowed"), id);
    return once(services, call, key.key, async () => refusedFor("not_removed", "state"));
  }
  const decision = decideAction(await reader.user(), "delete", factsOf("commitment", stored));
  if (!decision.allowed) return refusedAndLogged(reader, call.route.operation, "delete", "commitment", decision, id);

  return once(services, call, key.key, async () => {
    const written = await withChangeLogged(reader.request, {
      operation: call.route.operation, action: "delete", storeTable: storeTableOf("commitment"), id,
      call: () => reader.request.store.restoreRecord?.("commitment", id, versionOf(call) ?? String(stored.version))
        ?? Promise.resolve(createFailureResult({ operation: "restoreRecord", category: "unavailable", durationMilliseconds: 0, retryCount: 0 })),
    });
    return written.status === "success" ? pageAfter(services, call, id) : problemOfWrite(reader, written);
  });
}

/**
 * DELETE /commitments/{id}: always refused (BRU-10). No role may delete a commitment outright; removing one is `removeCommitment`.
 * One the user may not open is 404 first. The door changes nothing, but the refusal is logged like any other.
 */
export async function deleteCommitmentDoor(services: CommitmentDoorServices, call: CommitmentDoorCall): Promise<CommitmentDoorOutcome> {
  const target = checkedTarget(call);
  if (target) return target;
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const id = call.route.id!.toLowerCase();
  const opened = await commitmentToChange(reader, id);
  if ("refusal" in opened) return opened.refusal;
  // The reason (never_deleted) is for the log; F-006's nearest reason is that the action is not allowed to anyone.
  return refusedAndLogged(reader, call.route.operation, "delete", "commitment", refusal("action_not_allowed"), id);
}
