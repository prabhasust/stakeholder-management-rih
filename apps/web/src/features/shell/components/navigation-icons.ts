// Which icon each navigation item shows (F-051 FR-034). The Record type makes the type check fail if an item has none.
import type { NavigationItemKey } from "../../../../../../packages/navigation-catalogue";
import type { IconName } from "../../../shared/components/icon-name";

export const NAVIGATION_ICONS: Record<NavigationItemKey, IconName> = {
  home: "home",
  "capture-inbox": "inbox",
  "my-commitments": "commitments",
  // ASSUMPTION: the existing "list" icon stands for the feed; a new icon would be a design-system change (not in T043).
  feed: "list",
  stakeholders: "people",
  organisations: "organisations",
  "priority-map": "map",
  interactions: "interactions",
  issues: "issues",
  positions: "positions",
  risks: "risks",
  accountability: "accountability",
  dashboards: "dashboards",
  briefings: "briefings",
  "data-quality": "data-quality",
  admin: "admin",
  migration: "migration",
  "knowledge-sessions": "knowledge",
  // ASSUMPTION (F-045 T049): the existing "source" icon stands for the policy watch, which reads public sources; a new drawing would be a design-system change.
  "policy-watch": "source",
  // The shared lock: the report is about who opened what, and no new drawing is needed (F-034 CR-07).
  "access-report": "lock",
};
