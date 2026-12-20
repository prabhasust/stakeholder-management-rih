// One table between the connector error categories and the HTTP codes the hub answers a Power App with (FR-010). The BFF's
// `400 bad_request` is the HTTP form of the category `bad_data`; the other categories keep their own codes
// (connector specification CON-20, section 7).
import type { SharedErrorCategory } from "../shared/types";

const TABLE: ReadonlyArray<readonly [SharedErrorCategory, number]> = [
  ["bad_data", 400],
  ["unauthorised", 401],
  ["forbidden", 403],
  ["not_found", 404],
  ["conflict", 409],
  ["duplicate", 409],
  ["throttled", 429],
  ["unavailable", 503],
  ["timeout", 504],
];

export function statusOfCategory(category: SharedErrorCategory): number {
  return TABLE.find(([name]) => name === category)?.[1] ?? 503;
}

/** The category of an HTTP status. A status the table does not know is `unavailable`: the call did not succeed. */
export function categoryOfStatus(status: number): SharedErrorCategory {
  return TABLE.find(([, code]) => code === status)?.[0] ?? "unavailable";
}
