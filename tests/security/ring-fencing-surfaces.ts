// The ring-fencing pack's surface list (T097; FR-027, FR-036, FS-ACC-10, NFR-RF-01, NFR-RF-04): every place a record
// or an access fact can be seen today, each with the role rule that guards it and the test that runs it. The role
// rules are data-model §3 to §5 and F-008's merged code; F-008's end-early rule is read from
// `packages/security-domain/src/elevation/end-early.ts` ("only the requester"), not assumed.
import { readFileSync } from "node:fs";

export type TeamScope = "network" | "retail-facing";

export interface RingFencingSurface {
  id: string;
  /** Who may use the surface and what they get; a refusal is logged with a receipt unless the rule says otherwise. */
  roleRule: string;
  /** The feature that built the surface. */
  builtBy: "F-006" | "F-008" | "F-019";
  /** The test that runs it. */
  checkedBy: string;
}

export const RING_FENCING_SURFACES: readonly RingFencingSurface[] = [
  { id: "read", builtBy: "F-006", checkedBy: "tests/security/access-visibility-routes.test.ts",
    roleRule: "A role with view on the business class, in scope and cleared to the level; anyone else gets the missing-record reply" },
  { id: "list", builtBy: "F-006", checkedBy: "tests/security/access-counts.test.ts",
    roleRule: "Only records the user may see are listed; totals, pages and cursors count visible records only" },
  { id: "search", builtBy: "F-006", checkedBy: "tests/security/access-hidden-fields.test.ts",
    roleRule: "Only visible records match, and a word found only in a hidden field finds nothing without the column profile" },
  { id: "direct-identifier", builtBy: "F-006", checkedBy: "tests/security/access-visibility-routes.test.ts",
    roleRule: "Opening a hidden record by id gives the same reply as an id that does not exist (AM-04)" },
  { id: "change-feed", builtBy: "F-006", checkedBy: "tests/security/access-canary-sweep.test.ts",
    roleRule: "Changes since a point list visible records only, with hidden fields null" },
  { id: "export", builtBy: "F-006", checkedBy: "tests/security/access-role-matrix.test.ts",
    roleRule: "Export needs the export right on the class; visible rows only, hidden fields null; every export is logged" },
  { id: "allowed-areas", builtBy: "F-006", checkedBy: "tests/integration/access-me-route.test.ts",
    roleRule: "GET /api/v1/me/access lists an area only when the user's roles hold view on its class; no role is refused 403" },
  { id: "access-log", builtBy: "F-006", checkedBy: "tests/integration/records-mock-access-log.test.ts",
    roleRule: "Only compliance_reviewer reads entries; only the backend service identity writes them; nobody changes or deletes one" },
  { id: "access-report-export", builtBy: "F-006", checkedBy: "tests/integration/access-report-export.test.ts (T084, not yet built)",
    roleRule: "POST /api/v1/access-log/exports for compliance_reviewer only, every page logged and sent as record.export" },
  { id: "settings", builtBy: "F-006", checkedBy: "tests/integration/access-settings-routes.test.ts",
    roleRule: "Read and change only by hub_administrator (the repair group while settings are unusable), never a self-grant" },
  { id: "impact-preview", builtBy: "F-006", checkedBy: "tests/integration/access-impact-route.test.ts",
    roleRule: "hub_administrator only; four totals and no id, name or breakdown; user totals null outside simulation" },
  { id: "held-document-moves", builtBy: "F-006", checkedBy: "tests/integration/access-scope-change.test.ts (T068, not yet built)",
    roleRule: "While a Document's move is held it is visible only to users who see both its old and its new scope" },
  { id: "background-job-actions", builtBy: "F-006", checkedBy: "tests/unit/background-access-decision.test.ts",
    roleRule: "Manual trigger, send-back and discard are edit on configuration: hub_administrator only, decided from token groups" },
  { id: "f008-elevation", builtBy: "F-008", checkedBy: "tests/contract/elevation-api-contract.test.ts",
    roleRule: "A privileged read is refused without an approved, active elevation; support_admin requests one" },
  { id: "f008-access-report", builtBy: "F-008", checkedBy: "tests/contract/elevation-api-contract.test.ts",
    roleRule: "The elevation access report is for compliance_reviewer only; anyone else is refused and logged" },
  { id: "f008-end-early", builtBy: "F-008", checkedBy: "tests/security/access-ring-fencing-pack.test.ts",
    roleRule: "Only the requester ends their own elevation; any other caller, whatever role, gets the not-found reply, logged" },
  // F-019 (FR-004, FR-034): the AI context surface, added by the feature that builds it (LATER_SURFACES_RULE).
  { id: "assistant", builtBy: "F-019", checkedBy: "tests/integration/assistant-source-check.test.ts",
    roleRule: "Any hub role may ask; every cited source is read again as the user through the same read paths, and any source the user may not open withholds the whole answer, logged and alerted" },
];

/** What happens to a surface built after this list (FR-036). */
export const LATER_SURFACES_RULE =
  "Each later surface (AI context, documents, reports, the activity feed, notifications) is added to this list by the feature that builds it, with its role rule and its test, before that feature's code gate.";

interface SeededUser { hubUserId: string; scopes: string[] }

/** The seeded users per team scope who hold that scope alone, read from the generated pack (FR-019). */
export function seededUsersPerScope(): Record<TeamScope, string[]> {
  const users = (JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededUser[] }).seededHubUsers;
  const holding = (scope: TeamScope) => users.filter((user) => user.scopes.length === 1 && user.scopes[0] === scope).map((user) => user.hubUserId);
  return { network: holding("network"), "retail-facing": holding("retail-facing") };
}
