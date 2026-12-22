// The linked-items section drawn on an issue page and a person page (F-045 CR-F045-04). It sits in its own file so the registrations can
// load it only when one of those pages is opened, which keeps the first load of the app inside F-010's budget.
import { LinkedWatchItems } from "./LinkedWatchItems";
import type { LinkedRecordKind } from "./policy-watch-client";
import { usePolicyWatchClient } from "./policy-watch-session";

/** Reads with the signed-in session's client. */
export default function LinkedSection({ recordKind, recordId }: { recordKind: LinkedRecordKind; recordId: string }) {
  return <LinkedWatchItems client={usePolicyWatchClient()} recordKind={recordKind} recordId={recordId} />;
}
