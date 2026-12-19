// The fixed navigation catalogue (FS §9.3) and the hub role names (FS §2.2), shared by the web app,
// the backend profile loader and the pack generator (F-010 FR-004, FR-006). Nothing here reads a setting:
// which roles see which item is the profile's `shell.navigation` (see allowed-items.ts).

/** The nine F-006 role identifiers, in the fixed order used wherever a list of roles is stored or shown. */
export const HUB_ROLE_IDS = [
  "engager",
  "relationship_owner",
  "se_lead",
  "approver",
  "data_steward",
  "executive",
  "hub_administrator",
  "compliance_reviewer",
  "support_admin",
] as const;

export type HubRoleId = (typeof HUB_ROLE_IDS)[number];

/** The FS §2.2 name for each identifier. Display only: roles are stored and sent as identifiers. */
export const HUB_ROLE_LABELS: Record<HubRoleId, string> = {
  engager: "SRIH Engager",
  relationship_owner: "SRIH Relationship Owner",
  se_lead: "SRIH S&E Lead",
  approver: "SRIH Approver",
  data_steward: "SRIH Data Steward",
  executive: "SRIH Executive",
  hub_administrator: "SRIH Hub Administrator",
  compliance_reviewer: "SRIH Compliance Reviewer",
  support_admin: "SRIH Support Admin (UST)",
};

export type NavigationGroupKey = "my-work" | "relationships" | "engagement" | "insight" | "care";

export type NavigationItemKey =
  | "home"
  | "capture-inbox"
  | "my-commitments"
  | "feed"
  | "stakeholders"
  | "organisations"
  | "priority-map"
  | "interactions"
  | "issues"
  | "positions"
  | "risks"
  | "accountability"
  | "dashboards"
  | "briefings"
  | "data-quality"
  | "admin"
  | "migration"
  | "knowledge-sessions"
  | "policy-watch"
  | "access-report";

export interface NavigationGroup {
  groupKey: NavigationGroupKey;
  title: string;
}

export interface NavigationCatalogueItem {
  groupKey: NavigationGroupKey;
  itemKey: NavigationItemKey;
  /** Also the page title. */
  title: string;
  path: string;
  /** False until a later feature builds the item's screen; the shell then shows the not-ready-yet page. */
  built: boolean;
}

export const NAVIGATION_GROUPS: readonly NavigationGroup[] = [
  { groupKey: "my-work", title: "My work" },
  { groupKey: "relationships", title: "Relationships" },
  { groupKey: "engagement", title: "Engagement" },
  { groupKey: "insight", title: "Insight" },
  { groupKey: "care", title: "Care" },
];

/** Every item, in the order shown. Home is built in F-010; Stakeholders and Organisations in F-014 (CR-F014-03). */
export const NAVIGATION_CATALOGUE: readonly NavigationCatalogueItem[] = [
  { groupKey: "my-work", itemKey: "home", title: "Home", path: "/", built: true },
  { groupKey: "my-work", itemKey: "capture-inbox", title: "Capture inbox", path: "/capture-inbox", built: true },
  { groupKey: "my-work", itemKey: "my-commitments", title: "Commitments", path: "/my-commitments", built: true },
  // F-035 CR-F035-05 A (DEC-F035-COORD-01): the activity feed sits under My work, after Commitments.
  { groupKey: "my-work", itemKey: "feed", title: "Activity feed", path: "/feed", built: true },
  { groupKey: "relationships", itemKey: "stakeholders", title: "Stakeholders", path: "/stakeholders", built: true },
  { groupKey: "relationships", itemKey: "organisations", title: "Organisations", path: "/organisations", built: true },
  { groupKey: "relationships", itemKey: "priority-map", title: "Priority map", path: "/priority-map", built: true },
  { groupKey: "engagement", itemKey: "interactions", title: "Interactions", path: "/interactions", built: true },
  { groupKey: "engagement", itemKey: "issues", title: "Issues", path: "/issues", built: true },
  { groupKey: "engagement", itemKey: "positions", title: "Positions", path: "/positions", built: true },
  { groupKey: "engagement", itemKey: "risks", title: "Risks", path: "/risks", built: true },
  { groupKey: "engagement", itemKey: "accountability", title: "Accountability", path: "/accountability", built: true },
  // F-033 (CR-F033-04 part A): the sessions list. A participant reaches their own session from a link, not from here.
  { groupKey: "engagement", itemKey: "knowledge-sessions", title: "Knowledge sessions", path: "/knowledge-sessions", built: true },
  // F-045 (CR-F045-09, DEC-F045-19): the policy watch list. Not built until T051 builds its screens.
  { groupKey: "engagement", itemKey: "policy-watch", title: "Policy watch", path: "/policy-watch", built: true },
  { groupKey: "insight", itemKey: "dashboards", title: "Dashboards", path: "/dashboards", built: true },
  { groupKey: "insight", itemKey: "briefings", title: "Briefings", path: "/briefings", built: false },
  // F-031 CR-F031-08 part A: the Data quality page (S17), for the data steward and the S&E lead.
  { groupKey: "care", itemKey: "data-quality", title: "Data quality", path: "/data-quality", built: true },
  // F-033 (CR-F033-04 part A): Migration review (S19), for the data steward.
  { groupKey: "care", itemKey: "migration", title: "Migration review", path: "/migration", built: true },
  // F-034 (CR-07): Admin is built; Access report is the compliance reviewer's page, offered to that role only.
  { groupKey: "care", itemKey: "admin", title: "Admin", path: "/admin", built: true },
  { groupKey: "care", itemKey: "access-report", title: "Access report", path: "/access-report", built: true },
];

/** F-018 (CR-F018-05): a page reached from the user menu, not from the navigation, so it is not a catalogue item. */
export const PROFILE_PAGE = { pageKey: "profile", title: "Your profile", path: "/profile" } as const;

/** The item keys in catalogue order. */
export const NAVIGATION_ITEM_KEYS: readonly NavigationItemKey[] = NAVIGATION_CATALOGUE.map((item) => item.itemKey);
