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
  builtBy: "F-006" | "F-008" | "F-014" | "F-016";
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
];

/**
 * F-014's register surfaces (FR-002, NFR-RF-01; T016). They are kept in their own list so F-006's pack, which names
 * its own surfaces exactly and runs a mover check for each, stays as F-006 built it (ASSUMPTION, recorded in F-014's
 * implementation-notes). `checkDuplicates` joined at T019; `getOrganisationTree` at T026.
 */
export const REGISTER_SURFACES: readonly RingFencingSurface[] = [
  { id: "register-list", builtBy: "F-014", checkedBy: "tests/security/register-ring-fence.test.ts",
    roleRule: "Only people and organisations the user may open are listed; every card value, filter value and last contact is worked out over visible records; a hidden organisation filter gives the unknown id's empty page" },
  { id: "register-search", builtBy: "F-014", checkedBy: "tests/security/register-ring-fence.test.ts",
    roleRule: "Only hits the user may open are returned and counted, on this page only; a page that dropped a hidden hit has no next cursor" },
  { id: "register-person-page", builtBy: "F-014", checkedBy: "tests/system/register-person-page.test.ts",
    roleRule: "A person the user may not open is the same 404 as a missing id; Roles seen and linked lists count visible, confirmed links only" },
  { id: "register-organisation-page", builtBy: "F-014", checkedBy: "tests/system/register-organisation-page.test.ts",
    roleRule: "An organisation the user may not open is the same 404 as a missing id; the roll-up covers visible people of visible units only" },
  { id: "register-organisation-people", builtBy: "F-014", checkedBy: "tests/security/register-ring-fence.test.ts",
    roleRule: "The people of an organisation and its visible units the user may open; a hidden organisation gives the missing id's reply" },
  { id: "register-reference-values", builtBy: "F-014", checkedBy: "tests/system/register-reference-values-read.test.ts",
    roleRule: "Every role holder reads the reference lists (configuration view); retired values only when asked for, marked retired" },
  { id: "register-duplicate-check", builtBy: "F-014", checkedBy: "tests/system/register-duplicates.test.ts",
    roleRule: "Only likely duplicates the user may open are returned; a hidden-only match gives the no-match reply; a hidden organisation is treated as an unknown id" },
  { id: "register-organisation-tree", builtBy: "F-014", checkedBy: "tests/system/register-tree.test.ts",
    roleRule: "An organisation the user may not open is the same 404 as a missing id; the ancestors and units shown are ones the user may open, a hidden level is skipped, and no level number or count of hidden nodes is given" },
];

/**
 * F-016's interaction surfaces (FR-011, NFR-RF-01; ring-fencing-residency.md "Surfaces added"; T008). In their own list,
 * as F-014's are, so F-006's pack stays as F-006 built it. Each `checkedBy` is a test a later F-016 task writes, so it
 * says which task has yet to build it; T040 confirms none is left saying so.
 */
export const INTERACTION_SURFACES: readonly RingFencingSurface[] = [
  { id: "interaction-timeline", builtBy: "F-016", checkedBy: "tests/system/interaction-timeline.test.ts (T016, not yet built)",
    roleRule: "A person's or organisation's timeline holds only interactions, links and people the user may open; another user's draft and a removed interaction never appear; no count, gap or name of anything hidden" },
  { id: "interaction-filter-choices", builtBy: "F-016", checkedBy: "tests/system/interaction-filters.test.ts (T026, not yet built)",
    roleRule: "Choices come only from entries the user may open; the role and person filters never match through a hidden link; a hidden or unknown person is the same 400" },
  { id: "interaction-page", builtBy: "F-016", checkedBy: "tests/system/interaction-record-page.test.ts (T021, not yet built)",
    roleRule: "One 404 for a missing, hidden, removed or another user's draft interaction; notes and stakeholder views are null without the column profile; every read is logged" },
  { id: "interaction-people-search", builtBy: "F-016", checkedBy: "tests/system/interaction-links.test.ts (T021, not yet built)",
    roleRule: "People are found and linked only when the user may open them; a hidden person is the same 400 as an unknown id and nothing is written" },
  { id: "interaction-view-source", builtBy: "F-016", checkedBy: "tests/system/interaction-source.test.ts (T028, not yet built)",
    roleRule: "The interaction is read as the user first; the source is opened as the user from their own mailbox or a folder they may open; another user's source gives the one not-yours answer" },
  { id: "interaction-restore-list", builtBy: "F-016", checkedBy: "tests/security/interaction-restore-list.test.ts (T034, not yet built)",
    roleRule: "Only the holder of the removal kind's right sees removed interactions of that kind, in scope and level; drafts only for their owner; every other role gets nothing" },
  { id: "interaction-type-list", builtBy: "F-016", checkedBy: "tests/system/interaction-type-list.test.ts",
    roleRule: "Every role holder gets the active types; only a user who may change configuration gets the stored list and its version; a user with no role is refused; no hub record is read" },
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
