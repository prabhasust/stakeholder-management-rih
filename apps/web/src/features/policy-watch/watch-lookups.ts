// F-045 T065 (FR-008): what the accept and link dialogs look up, passed in so the dialogs do not depend on the register or issue screens
// directly. The real lookups (policy-watch-lookups.ts) use the hub's own search doors, which list only records the user may open.
export interface RoleChoice { id: string; name: string; active: boolean; side: "stakeholder" | "client" }
export interface FoundTarget { id: string; name: string; personType?: "external" | "internal" }

export interface WatchLookups {
  /** Every role, active or not; the dialog offers only the active Stakeholder-side ones. */
  roles: () => Promise<RoleChoice[]>;
  findPeople: (keyword: string) => Promise<FoundTarget[]>;
  findIssues: (keyword: string) => Promise<FoundTarget[]>;
}

/** Used when a screen is given no lookups (the read-only tests): nothing is found and no role is offered. */
export const NO_LOOKUPS: WatchLookups = { roles: async () => [], findPeople: async () => [], findIssues: async () => [] };

/** Only an active role of the side an external person takes (decision D2: the role belongs to the link). */
export const stakeholderRoles = (roles: readonly RoleChoice[]): RoleChoice[] => roles.filter((role) => role.active && role.side === "stakeholder");
