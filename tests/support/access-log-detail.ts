// The keys an access log entry's `detail` may hold (data-model section 8; pr feedback 1 items 4 and 9). A test reads
// every entry a suite wrote and checks each key against this list, so a builder that adds a key the data model does
// not name (such as the retired `repair=` or `count=`) fails a test.
import type { AccessBackend } from "./access-backend";

export const DETAIL_KEYS: readonly string[] = ["adminRole", "door", "requestId", "lateWrite", "mode", "action", "refusal",
  // F-027 CR-F027-03: the keys a report request writes.
  "view", "format", "leftOut", "filterRole", "filterTopic", "filterOrganisation", "filterOwner", "filterFrom", "filterTo"];

/** The keys of one `key=value;key=value` detail. An empty detail has none. */
export function detailKeysOf(detail: unknown): string[] {
  const text = typeof detail === "string" ? detail : "";
  return text === "" ? [] : text.split(";").map((pair) => pair.split("=")[0]);
}

/** Every entry of the run whose detail holds a key outside the list, as `id: keys`, for a readable failure. */
export function entriesWithUnlistedDetailKeys(world: AccessBackend): string[] {
  const entries = world.records.mock.readRows(world.records.run.runId, "srih_accesslogentries");
  return entries
    .map((entry) => ({ id: String(entry.srih_accesslogentryid), keys: detailKeysOf(entry.srih_detail) }))
    .filter((entry) => entry.keys.some((key) => !DETAIL_KEYS.includes(key)))
    .map((entry) => `${entry.id}: ${entry.keys.join(",")}`);
}

/** The number of entries the run holds, so a test can show it checked some. */
export function accessLogEntryCount(world: AccessBackend): number {
  return world.records.mock.readRows(world.records.run.runId, "srih_accesslogentries").length;
}
