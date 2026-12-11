// The addresses of the activity screens (F-035 contracts/activity-screens-ui.md UI-02). The feed is `/feed`; the Following list is
// `/feed/following`; one record's activity is `/feed/for/<kind>/<id>`, the address the reserved "Feed" quick link opens. Each address
// is decided here in one place.
export const FEED_PATH = "/feed";
export const FOLLOWING_PATH = "/feed/following";

export type ActivityPage = "feed" | "following";

/** The record kinds a record's activity address names, as the doors name them. */
export const ACTIVITY_RECORD_KINDS = ["people", "organisations", "issues", "commitments"] as const;
export type ActivityRecordKind = typeof ACTIVITY_RECORD_KINDS[number];

/** The address of one record's activity. */
export const recordActivityPath = (kind: ActivityRecordKind, id: string): string => `${FEED_PATH}/for/${kind}/${encodeURIComponent(id)}`;

const RECORD_ACTIVITY = /^\/feed\/for\/(people|organisations|issues|commitments)\/([0-9a-fA-F-]{36})$/;

/** Which screen an address shows, or undefined when the activity screens have none there (the shell's not found). */
export function activityPageOf(path: string): ActivityPage | undefined {
  if (path === FEED_PATH) return "feed";
  if (path === FOLLOWING_PATH) return "following";
  return undefined;
}

/** The record an activity address names, or undefined when it is not one (any other path under `/feed/for` is not found). */
export function recordActivityAddressOf(path: string): { kind: ActivityRecordKind; id: string } | undefined {
  const found = RECORD_ACTIVITY.exec(path);
  return found === null ? undefined : { kind: found[1] as ActivityRecordKind, id: found[2] };
}
