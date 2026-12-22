// F-045 T091 (FR-013, FR-014, NFR-INT-04, CR-F045-05; data-model section 7): an administrator who puts a source that is not on the allowed list into a
// list setting is refused, and the refusal is logged: who (the caller), when (the log stamps it), which setting key, and the event word `sourceNotApproved`.
// The entry holds the key only, never the sources that were sent: they are what was refused, and a refused value can look like an address.
import { storeTableOf } from "../access/record-facts";
import { entryDetailOf } from "../access/refusal-log";
import { adminRoleOf, type AccessRequest } from "../access/access-request";

/** The event word the entry carries in its `door` detail, as every F-045 entry does (audit.ts). */
export const SOURCE_NOT_APPROVED = "sourceNotApproved";

/** Writes the refused entry; false when the log cannot take it, so the caller can tell the user the log is down. */
export async function logSourceNotApproved(request: AccessRequest, settingKey: string, rowId?: string): Promise<boolean> {
  const { caller, dependencies } = request;
  const written = await dependencies.accessLog.write({
    caller: { objectId: caller.objectId }, requestId: caller.requestId, action: "edit", outcome: "refused", receipt: "action",
    recordTable: storeTableOf("setting"), recordIds: rowId === undefined ? [] : [rowId], recordCount: 0, settingKey,
    detail: entryDetailOf(caller.requestId, adminRoleOf(request.user), SOURCE_NOT_APPROVED),
  });
  return written.written;
}
