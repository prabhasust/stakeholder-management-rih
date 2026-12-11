// Dismissing an item (FR-017, FS-CAP-04; IT-10). One update empties its values and keeps only what stops the same
// email or meeting being offered again: source type, reference, user, time, scope and level. Nothing is created.
//
// As with confirm, the item is read as the user before the kept reply of an earlier send is looked at, and its state and
// version are checked once for each Idempotency-Key.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { ITEM_CLOSED } from "../api/capture-refusals";
import { noteSent, wasSent, type Send } from "../api/interaction-retries";
import type { RegisterDoorOutcome, RegisterDoorServices } from "../api/register-door-call";
import { problem, problemOfWrite, unavailable } from "../api/register-write-doors";
import type { RegisterReader } from "../register/register-reads";
import { closeOpenRows } from "./ai/ai-suggestion-log";
import { isCurrentVersion } from "./ai/proposal-state";
import type { CaptureAccess } from "./capture-access";
import { withCaptureChangeRecorded, type CaptureRecording } from "./capture-logging";
import { emptiedValuesOf } from "./inbox-items";
import { readItemToChange } from "./item-to-change";

export const readItemToDismiss = (reader: RegisterReader, itemId: string) =>
  readItemToChange(reader, "dismissCaptureItem", itemId, ["status", "scope", "sensitivity", "sourceType", "aiProposal"]);

/**
 * F-020 (CR-F020-03 c, FR-014, FR-016): every row of the item's proposal is recorded `rejected` and emptied, by the log writer,
 * before the item is emptied. If the rows cannot be closed the item is left as it was, so a dismissal never leaves a row
 * with a value and no item to say it was dismissed. An item with no proposal has no rows, and the writer is not asked.
 */
async function closeLogRows(reader: RegisterReader, services: RegisterDoorServices, itemId: string): Promise<RegisterDoorOutcome | undefined> {
  const closed = await closeOpenRows(reader, services.access, itemId);
  if (closed === "no_writer") return unavailable;
  return closed === undefined ? undefined : problemOfWrite(reader, closed);
}

export async function dismissCapture(
  recording: CaptureRecording, item: StoredRecord,
  { version, send, services }: { version: string; send: Send; services: RegisterDoorServices },
): Promise<RegisterDoorOutcome> {
  const { reader } = recording;
  const dismissed = (newVersion: string): RegisterDoorOutcome => ({ kind: "ok", body: { id: item.id, version: newVersion } });
  if (item.status !== "new") {
    // The answer to a send whose dismiss happened but whose reply was lost.
    return item.status === "dismissed" && wasSent(services, send) ? dismissed(item.version) : ITEM_CLOSED;
  }
  // F-020: the version before a proposal request's claim is still the item's; the write below uses the item's own current version.
  if (!isCurrentVersion(item, version)) return problem("conflict");

  const notClosed = await closeLogRows(reader, services, item.id);
  if (notClosed) return notClosed;
  noteSent(services, send);
  const written = await withCaptureChangeRecorded(recording, {
    step: "dismissed", action: "edit", itemId: item.id, scope: String(item.scope),
    sensitivity: item.sensitivity as CaptureAccess["sensitivity"],
    call: () => reader.request.store.updateRecord("capture-item", item.id, item.version, { status: "dismissed", ...emptiedValuesOf(item.sourceType) }),
  });
  return written.status === "failure" ? problemOfWrite(reader, written) : dismissed(written.value.version);
}
