// The read that confirm and dismiss make before they change an item (FR-041, FR-045). Nothing of the item is sent back
// to the caller, so it adds no "read" to the access log: the change itself is logged, and so is every refusal.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { RegisterDoorOutcome } from "../api/register-door-call";
import { problemOfWrite } from "../api/register-write-doors";
import type { RegisterReader } from "../register/register-reads";
import { asOneCaptureRead } from "./capture-logging";
import { ownItem } from "./capture-records";

/** The user's own item. Another user's item and a made-up id are the same 404. */
export async function readItemToChange(
  reader: RegisterReader, operation: string, itemId: string, fields: string[],
): Promise<{ item: StoredRecord } | { refusal: RegisterDoorOutcome }> {
  const found = await asOneCaptureRead(reader, operation, () => ownItem(reader.request, itemId, fields), () => false);
  return found.status === "failure" ? { refusal: problemOfWrite(reader, found) } : { item: found.value };
}
