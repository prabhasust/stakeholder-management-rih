// The capture summary entry (F-032 FR-006, FS-NOT-06, FS-CAP-06, T079): one line saying how many capture items are waiting for the
// caller, worked out when the list is read, as the caller, with F-018's own count. It is never stored, never scheduled and never
// sent to Teams, and it carries a number and a link and nothing of the items' content.
import { countNewItems } from "../capture/inbox-list";
import { mayUseCapture } from "../capture/capture-access";
import type { RegisterReader } from "../register/register-reads";
import type { Read } from "./list";

export interface CaptureSummaryItem {
  kind: "capture-waiting";
  waitingCount: number;
  capturePath: "/capture";
}

/** The entry, or null when the caller may not use capture or nothing waits for them. */
export async function captureSummaryOf(reader: RegisterReader): Promise<Read<CaptureSummaryItem | null>> {
  if (!mayUseCapture(await reader.user())) return { ok: true, value: null };
  const counted = await countNewItems(reader);
  if (counted.status === "failure") return { ok: false, failure: counted };
  const waitingCount = counted.value.newCount;
  return { ok: true, value: waitingCount < 1 ? null : { kind: "capture-waiting", waitingCount, capturePath: "/capture" } };
}
