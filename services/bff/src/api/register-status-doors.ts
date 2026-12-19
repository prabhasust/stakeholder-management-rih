// F-014 T029 and T033 (FR-022, FR-024, FR-025, UI-06; contracts/register-bff.openapi.yaml): the status doors.
//   POST /api/v1/register/{kind}/{id}/archive   archiveStakeholder
//   POST /api/v1/register/{kind}/{id}/confirm   confirmStakeholder (its own steps are on the door, below)
//
// Archiving does the same steps as the other changing doors (register-write-doors.ts), in this order:
//   1 checks the path, the Idempotency-Key and the If-Match version, before the store is asked anything;
//   2 decides with F-006 as the signed-in user: `delete` is archive. A record the user may not open is 404; a user who
//     may open it and not archive it, an internal person, and a record that is already archived are 403 `not_allowed`;
//   3 gives the kept reply of an earlier send with the same key;
//   4 refuses a record that is already archived (403 `not_allowed`, logged);
//   5 logs and writes through F-006 (`withChangeLogged`): one archive of the record. Its links and owners are not
//     touched, and neither are the units and people of an organisation (the record's state is all that changes);
//   6 answers the contract's WriteResult (id and new version); the page reads the record again.
import type { ChangeSetResult } from "../../../../connectors/record-store/port";
import { decideAction, refusal } from "../../../../packages/access-model";
import { withChangeLogged } from "../access/access-logging-steps";
import { entriesFor } from "../activity/door-entries";
import { factsOf, storeTableOf } from "../access/record-facts";
import type { RegisterDoorCall, RegisterDoorOutcome, RegisterDoorServices } from "./register-door-call";
import {
  clock, decideOnStored, keyOf, once, problemOfWrite, readyReader, refused, refusedAndLogged, unavailable, versionOf, type StakeholderTable,
} from "./register-write-doors";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The store table a path's `{kind}` names (contract Kind: people or organisations). */
function tableOfKind(kind: string | undefined): StakeholderTable | undefined {
  if (kind === "people") return "person";
  if (kind === "organisations") return "organisation";
  return undefined;
}

/** POST /{kind}/{id}/archive: no body. The stakeholder is archived on the version the page read (If-Match). */
export async function archiveStakeholderDoor(services: RegisterDoorServices, call: RegisterDoorCall): Promise<RegisterDoorOutcome> {
  const id = call.route.id;
  if (id === undefined || !UUID.test(id)) return refused("id");
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  const table = tableOfKind(call.route.kind);
  if (table === undefined) return refused("kind");
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const version = versionOf(call);
  if (version === undefined) return refused("If-Match");
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const decided = await decideOnStored(reader, "archiveStakeholder", "delete", table, id, ["state"]);
  if ("refusal" in decided) return decided.refusal;
  return once(services, call, key.key, async () => {
    // F-006 allows `delete` on what it is shown; an archived record is not archived again (403, logged as a refusal).
    // Checked after the kept reply, so a repeat of the send that archived it gets that reply, not this refusal.
    if (decided.row.state === "archived") {
      return refusedAndLogged(reader, "archiveStakeholder", "delete", table, refusal("action_not_allowed"), id);
    }
    // F-035 (CR-F035-03 A): the archive and its activity entry are one change set. An archive is the update of `state`
    // that `archiveRecord` sends, so the change set carries the same write.
    const [entry] = await entriesFor(reader, [{ recordTable: table, record: id, change: "archived", revision: version }], clock(services));
    const written = await withChangeLogged<{ version: string } | ChangeSetResult>(reader.request, {
      operation: "archiveStakeholder", action: "delete", storeTable: storeTableOf(table), id,
      call: () => entry === undefined
        ? reader.request.store.archiveRecord(table, id, version)
        : reader.applyChangeSet([{ action: "update", table, id, version, changes: { state: "archived" } }, entry]),
    });
    if (written.status !== "success") return problemOfWrite(reader, written);
    // The contract's WriteResult: the record and its new version. The page reads the rest again.
    const stakeholderVersion = "written" in written.value ? written.value.written.find((write) => write.id === id)?.version : written.value.version;
    return { kind: "ok", body: { id, version: stakeholderVersion ?? "" } };
  });
}

/**
 * POST /{kind}/{id}/confirm: no body. Clears the unverified flag in one write on the version the page read (If-Match).
 * Decided by F-006 only, never by a role name here (FR-025): the user must be allowed `edit` on the record (404 if they
 * may not open it), and `approve`, which a grant on an unverified stakeholder gives (CR-F014-06). A record that is
 * already verified is not approvable, so it is refused the same way. `approve` is asked after the kept reply, so a repeat
 * of the send that confirmed it gets that reply, not this refusal. Who confirmed and when are in the store's change
 * history, with `verified` earlier false and new true; nothing is written here for them.
 */
export async function confirmStakeholderDoor(services: RegisterDoorServices, call: RegisterDoorCall): Promise<RegisterDoorOutcome> {
  const id = call.route.id;
  if (id === undefined || !UUID.test(id)) return refused("id");
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  const table = tableOfKind(call.route.kind);
  if (table === undefined) return refused("kind");
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const version = versionOf(call);
  if (version === undefined) return refused("If-Match");
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const decided = await decideOnStored(reader, "confirmStakeholder", "edit", table, id, []);
  if ("refusal" in decided) return decided.refusal;
  return once(services, call, key.key, async () => {
    // F-031 CR-F031-03 gave the data steward `approve` on a verified record too (to recertify it), so the grant alone no longer
    // says "already confirmed": this door refuses a record that is not unverified itself, as it did before (F-014 FR-025).
    const facts = factsOf(table, decided.row);
    const approval = facts.verified === false ? decideAction(await reader.user(), "approve", facts) : refusal("action_not_allowed");
    if (!approval.allowed) return refusedAndLogged(reader, "confirmStakeholder", "approve", table, approval, id);
    const written = await withChangeLogged(reader.request, {
      operation: "confirmStakeholder", action: "approve", storeTable: storeTableOf(table), id,
      call: () => reader.request.store.updateRecord(table, id, version, { verified: true }),
    });
    if (written.status !== "success") return problemOfWrite(reader, written);
    return { kind: "ok", body: { id, version: written.value.version } };
  });
}
