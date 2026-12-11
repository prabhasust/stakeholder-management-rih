// F-034 T020 (CR-06 item 6, FR-002; contracts/register-bff.openapi.yaml reorderReferenceValues):
//   POST /api/v1/register/reference-values/{list}/order
// The hub administrator sends the whole list in its new order. The door writes `order` 1 upwards on every value whose
// place changes: none, no write; one, a plain update; two or more, one change set (all or none). One log entry per
// changed value holds its old and new order (data-model section 8), all written before the store is called.
// A stale version of a value that changes is 412 and no order changes. Only the lists with a set order take it.
import { decideAction } from "../../../../packages/access-model";
import type { ChangeSetWrite } from "../../../../connectors/record-store/port";
import { withChangeLogged, withChangesLogged, type EntryToLog } from "../access/access-logging-steps";
import { factsOf, storeTableOf } from "../access/record-facts";
import { reorderOf, isRefused } from "../register/reference-value-rules";
import { tableOfList, valuesOfList } from "../register/reference-values";
import { listOf, logTextOf, rowsOfListRead } from "./register-reference-doors";
import type { RegisterDoorCall, RegisterDoorOutcome, RegisterDoorServices } from "./register-door-call";
import { keyOf, once, problemOfWrite, readyReader, refused, refusedAndLogged, unavailable } from "./register-write-doors";

/** The most values the reply carries: one page of the list (the list door gives the rest). */
const REPLY_PAGE_SIZE = 100;

export async function reorderReferenceValuesDoor(services: RegisterDoorServices, call: RegisterDoorCall): Promise<RegisterDoorOutcome> {
  const checked = listOf(call);
  if ("refusal" in checked) return checked.refusal;
  const { list } = checked;
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const table = tableOfList(list);
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfWrite(reader, storeFailure);
  const decision = decideAction(user, "edit", factsOf(table, {}));
  if (!decision.allowed) return refusedAndLogged(reader, "reorderReferenceValues", "edit", table, decision);
  return once(services, call, key.key, async () => {
    const read = await rowsOfListRead(reader, list);
    if ("refusal" in read) return read.refusal;
    const plan = reorderOf(list, call.body, read.rows);
    if (isRefused(plan)) return refused(plan.field);
    const storeTable = storeTableOf(table);
    const entries: EntryToLog[] = plan.writes.map((write) => ({
      action: "edit", storeTable, id: write.id,
      oldValue: logTextOf({ order: write.before ?? null }), newValue: logTextOf({ order: write.order }),
    }));
    const writes: ChangeSetWrite[] = plan.writes.map((write) => ({ action: "update", table, id: write.id, version: write.version, changes: { order: write.order } }));
    if (writes.length === 1) {
      const [write] = plan.writes;
      const single = await withChangeLogged(reader.request, {
        operation: "reorderReferenceValues", action: "edit", storeTable, id: write.id, oldValue: entries[0].oldValue, newValue: entries[0].newValue,
        call: () => reader.request.store.updateRecord(table, write.id, write.version, { order: write.order }),
      });
      if (single.status !== "success") return problemOfWrite(reader, single);
    } else if (writes.length > 1) {
      const set = await withChangesLogged(reader.request, { operation: "reorderReferenceValues", entries, call: () => reader.applyChangeSet(writes) });
      if (set.status !== "success") return problemOfWrite(reader, set);
    }
    // The first page of the list as it stands now, retired values included, as the administrator's list read gives it.
    const after = await rowsOfListRead(reader, list);
    if ("refusal" in after) return { kind: "problem", problem: { kind: "outcome_unknown" } };
    const values = valuesOfList(list, after.rows, true);
    return { kind: "ok", body: { values: values.slice(0, REPLY_PAGE_SIZE), pageSize: REPLY_PAGE_SIZE } };
  });
}
