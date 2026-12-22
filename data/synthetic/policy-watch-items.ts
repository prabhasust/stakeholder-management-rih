// Builds the pack items of F-045 from the plan (FR-019, FR-022; data-model section 9): new feed and portal items, made by the
// same builders as F-037's (so they fit its seed schema), and the new SYS-006 rows the plan already holds in full.
// Routing to a seed is added by the caller (seed-routing.json); nothing here names a seed.
import type { PolicyWatchPlan } from "./policy-watch-plan";
import { createPublicSourcesItems } from "./public-sources-items";
import type { PackItem } from "./types";

/** The feed and portal items first (72nnnn, 73nnnn, 74nnnn), then the records rows (people, issues, links), in plan order. */
export function createPolicyWatchItems(plan: PolicyWatchPlan): Array<Omit<PackItem, "seedTargets">> {
  const feed = createPublicSourcesItems({ items: plan.feed, dataStewardId: plan.dataStewardId });
  const rows = [...plan.rows, ...plan.settingRows].map(({ seedTargets: _unrouted, ...item }) => item);
  return [...feed, ...rows];
}
