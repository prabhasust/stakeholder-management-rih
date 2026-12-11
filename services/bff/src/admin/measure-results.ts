// F-034 T034 (FR-027, FR-028; contracts/admin-bff.openapi.yaml addManualMeasureResult; data-model sections 6 and 8):
//   POST /api/v1/admin/success-measures/{measure}/results   a manual result for the six-week question or the AI permission tests
// Steps, in this order, as the other changing doors do:
//   1 checks the measure in the path, the Idempotency-Key and the body against the contract, before the store is asked anything;
//   2 decides `create` on `srih_measureresult` (class `totals`) with F-006 as the signed-in user: only the hub administrator
//     may, so no role is named here; anyone else is 403, logged;
//   3 gives the kept reply of an earlier send with the same key;
//   4 chooses the new id first, then logs (the one entry names the new record and holds the new values) and writes, so no entry
//     means no result (FR-017); one `admin.action` follows a successful create (CR-02);
//   5 answers the result as stored. The store never changes or deletes it (RS-27), so a later result adds a row.
import { randomUUID } from "node:crypto";
import { decideAction } from "../../../../packages/access-model";
import { withChangeLogged } from "../access/access-logging-steps";
import { factsOf, storeTableOf } from "../access/record-facts";
import { keyOf, once, problem, problemOfWrite, readyReader, refused, refusedAndLogged, unavailable } from "../api/register-write-doors";
import { checkedQuery } from "../api/risk-door-call";
import type { AdminDoor, AdminDoorOutcome } from "./admin-door-call";
import { manualResultView, type StoredMeasureResult } from "./measure-rules";

const MANUAL_MEASURES: readonly string[] = ["six-week-question", "ai-trust-permission-tests"];
const MAX_CHECKED_BY = 200;
const MAX_NOTE = 1000;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
/** Tab, line feed and carriage return are allowed; every other control character is not (data-model section 1, text characters). */
const DISALLOWED_CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const DECLARED = ["met", "checkedOn", "checkedBy", "note"];

interface ResultInput { met: boolean; checkedOn: string; checkedBy: string; note: string }

/** Today in Canberra time (`Australia/Sydney`), as YYYY-MM-DD: the latest date a check may carry. */
const todayInCanberra = (now: Date): string => new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

/** A date text that names a real calendar day. */
const isRealDate = (text: string): boolean => DATE.test(text) && !Number.isNaN(Date.parse(`${text}T00:00:00Z`)) && new Date(`${text}T00:00:00Z`).toISOString().slice(0, 10) === text;

/** The body of a result (contract ManualResultCreate). The first field at fault is named. */
function inputOf(body: unknown, today: string): ResultInput | { field: string } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { field: "body" };
  const sent = body as Record<string, unknown>;
  for (const field of Object.keys(sent)) if (!DECLARED.includes(field)) return { field: field.slice(0, 60) };
  if (typeof sent.met !== "boolean") return { field: "met" };
  if (typeof sent.checkedOn !== "string" || !isRealDate(sent.checkedOn) || sent.checkedOn > today) return { field: "checkedOn" };
  const by = sent.checkedBy;
  if (typeof by !== "string" || by.trim().length < 1 || by.length > MAX_CHECKED_BY || DISALLOWED_CONTROL.test(by)) return { field: "checkedBy" };
  const note = sent.note ?? "";
  if (typeof note !== "string" || note.length > MAX_NOTE || DISALLOWED_CONTROL.test(note)) return { field: "note" };
  return { met: sent.met, checkedOn: sent.checkedOn, checkedBy: by.trim(), note };
}

/** The result as the store now holds it: read again after the write, by id. */
async function resultAfter(reader: NonNullable<Awaited<ReturnType<typeof readyReader>>>, id: string): Promise<AdminDoorOutcome> {
  const read = await reader.readOne("measure-result", id, ["measure", "met", "checkedOn", "checkedBy", "note", "createdOn"]);
  // Made, but not read back: "could not confirm", as the other changing doors say.
  if (!read.ok || read.value === undefined) return problem("outcome_unknown");
  const row = read.value;
  const stored: StoredMeasureResult = {
    id: row.id, measure: row.measure as StoredMeasureResult["measure"], met: row.met === true, checkedOn: String(row.checkedOn),
    checkedBy: String(row.checkedBy), ...(typeof row.note === "string" ? { note: row.note } : {}), createdOn: String(row.createdOn ?? ""),
  };
  return { kind: "ok", body: manualResultView(stored), status: 201 };
}

export const addManualMeasureResultDoor: AdminDoor = async (services, call) => {
  const { refusal: queryRefusal } = checkedQuery(call.query, []);
  if (queryRefusal) return queryRefusal;
  const measure = call.route.measure ?? "";
  if (!MANUAL_MEASURES.includes(measure)) return refused("measure");
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const input = inputOf(call.body, todayInCanberra((services.now ?? (() => new Date()))()));
  if ("field" in input) return refused(input.field);
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return problemOfWrite(reader, storeFailure);
  const decision = decideAction(user, "create", factsOf("measure-result", {}));
  if (!decision.allowed) return refusedAndLogged(reader, "addManualMeasureResult", "create", "measure-result", decision);
  return once(services, { claims: call.claims, route: { operation: "addManualMeasureResult", id: measure } }, key.key, async () => {
    const fields = { measure, ...input };
    // The door chooses the id first, so the one log entry names the new record (data-model section 8).
    const id = randomUUID();
    const written = await withChangeLogged(reader.request, {
      operation: "addManualMeasureResult", action: "create", storeTable: storeTableOf("measure-result"), id,
      call: () => reader.request.store.createRecord("measure-result", fields, id), newValue: JSON.stringify(fields),
    });
    return written.status === "success" ? resultAfter(reader, id) : problemOfWrite(reader, written);
  });
};
