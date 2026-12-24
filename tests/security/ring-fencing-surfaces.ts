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
  builtBy: "F-006" | "F-008" | "F-014" | "F-015" | "F-016" | "F-018" | "F-019" | "F-020" | "F-021" | "F-022" | "F-023" | "F-024" | "F-025" | "F-026" | "F-027" | "F-028" | "F-029" | "F-030" | "F-031" | "F-032" | "F-033" | "F-034" | "F-035" | "F-040" | "F-045" | "F-050" | "F-051";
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
  // F-028 (FR-012 to FR-014; CR-F028-05): the pane shows what the route returned and decides nothing itself.
  { id: "ask-pane", builtBy: "F-028", checkedBy: "tests/e2e/ask-pane-ring-fence.spec.ts",
    roleRule: "The pane shows only what the ask route returned for the signed-in user; the route decides who sees what, so the pane has no filter of its own, and every source link opens a record page that applies the user's access again" },
  // F-029 (FR-008; CR-F029-06): the door other assistants ask through. It asks F-019's checked path as the signed-in user.
  { id: "assistant-interface", builtBy: "F-029", checkedBy: "tests/security/assistant-interface-fence.test.ts",
    roleRule: "An approved assistant asks as the signed-in user; the answer is what F-019's checked path gives that user, sent only when its data class is general or sensitive; a Retail-side user is given nothing of a Network question, and an assistant never reads a record as itself" },
  // F-040 (FR-009, FR-021): the record rule on what may be put there is proved by tests/security/con-22-refusals.test.ts.
  { id: "messaging", builtBy: "F-040", checkedBy: "tests/security/con-22-mock-tokens.test.ts",
    roleRule: "No person reaches it: only CON-22's service identity does, and only hub-wide General or Sensitive records may be put on it" },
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
  { id: "register-counts", builtBy: "F-051", checkedBy: "tests/unit/register/count-by-organisation-type.test.ts",
    roleRule: "Counts by organisation type cover only people and organisations the user may open, name no record, and fail closed without the access log; a user with no register role is refused 403" },
];

/**
 * F-050's surfaces (FR-016, FR-017, FR-044; T013). Kept in their own list for the same reason as F-014's: F-006's pack
 * names its own surfaces exactly. Each is checked with one grant case and one refusal case per seeded user. F-051 adds the
 * quick-view drawer.
 */
export const DESIGN_SYSTEM_SURFACES: readonly RingFencingSurface[] = [
  { id: "register-card-view", builtBy: "F-050", checkedBy: "tests/security/design-system-ring-fence.test.ts",
    roleRule: "The card of a person or organisation the user may open, with a field the user may not see null and named; a record the user may not open, a missing one and an archived one are the same 404; a restricted read is logged once and fails closed" },
  { id: "trust-strip", builtBy: "F-050", checkedBy: "tests/security/design-system-ring-fence.test.ts",
    roleRule: "The trust object rides on a record view the user may open, shows who can see the record in words and never a ring-fence code, and is absent from any reply the user may not have" },
  { id: "preview-card", builtBy: "F-050", checkedBy: "tests/e2e/design-preview-card.spec.ts (T025, not yet built)",
    roleRule: "The hover card asks the card view as the signed-in user: a record the user may not open shows the not-found words, and a masked field shows Hidden with a lock" },
  { id: "style-guide-route", builtBy: "F-050", checkedBy: "tests/e2e/style-guide.spec.ts (T031, not yet built)",
    roleRule: "The style guide reads only the synthetic sample, and calls no record door in any mode" },
];

/**
 * F-023's risk surfaces (FR-019; CR-F023-02 part C), as `ring-fencing-residency.md` lists them. Kept in their own list
 * for the same reason as F-014's. The matrix surface is both the register's matrix and Home's "Open risks" card, which
 * reads the same door; the card's counts are also checked by `tests/system/risk-home-card.test.ts`.
 */
export const RISK_SURFACES: readonly RingFencingSurface[] = [
  { id: "risk-list", builtBy: "F-023", checkedBy: "tests/security/risk-ring-fence.test.ts",
    roleRule: "Only risks the user may open are listed, and the total counts those rows only" },
  { id: "risk-search", builtBy: "F-023", checkedBy: "tests/security/risk-ring-fence.test.ts",
    roleRule: "A keyword matches the titles of risks already read as the user; the keyword is never logged" },
  { id: "risk-matrix", builtBy: "F-023", checkedBy: "tests/security/risk-ring-fence.test.ts",
    roleRule: "Cell counts cover only risks the user may open; a user who sees none gets zeros" },
  { id: "risk-page", builtBy: "F-023", checkedBy: "tests/system/risk-read.test.ts",
    roleRule: "A risk the user may not open is the same 404 as a missing id; each list is filtered; a restricted read is logged" },
  { id: "risk-escalated-list", builtBy: "F-023", checkedBy: "tests/system/risk-escalation-once.test.ts",
    roleRule: "Only escalated risks the user may open are listed" },
  { id: "risk-role-filter", builtBy: "F-023", checkedBy: "tests/security/risk-ring-fence.test.ts",
    roleRule: "Links are read as the user, only for risks already visible, and a cut read says so" },
  { id: "risk-link-requests", builtBy: "F-023", checkedBy: "tests/system/risk-links.test.ts",
    roleRule: "Needs edit on the risk; a hidden person, issue or interaction gets the reply of an unknown one" },
  { id: "risk-link-ends", builtBy: "F-023", checkedBy: "tests/system/risk-links.test.ts",
    roleRule: "Needs edit on the risk; the link or relation must be on that risk, else the one 404" },
  { id: "risk-clearing-note", builtBy: "F-023", checkedBy: "tests/system/risk-read.test.ts",
    roleRule: "A clearing note is null whenever the risk's description is hidden from the user" },
  { id: "risk-escalation-event", builtBy: "F-023", checkedBy: "tests/security/risk-event-not-exposed.test.ts",
    roleRule: "Recipients are only users who may open the risk; no door returns an event" },
  { id: "risk-settings", builtBy: "F-023", checkedBy: "tests/system/risk-settings.test.ts",
    roleRule: "Every role holder reads the matrix and categories; only the hub administrator reads or changes contacts" },
  { id: "person-and-organisation-risks", builtBy: "F-023", checkedBy: "tests/e2e/risk-person-pages.spec.ts",
    roleRule: "The person and organisation pages list only risks the user may open, with no rating" },
];

/**
 * F-021's commitment surfaces (FR-017, FR-027, NFR-RF-01; ring-fencing-residency.md "Surfaces added"; CR-F021-02 D). In
 * their own list for the same reason as F-014's. A surface whose test a later task writes names the file that task creates
 * (`tests/security/commitment-ring-fence.test.ts` checks that every named file exists by the code gate).
 */
export const COMMITMENT_SURFACES: readonly RingFencingSurface[] = [
  { id: "commitment-list", builtBy: "F-021", checkedBy: "tests/system/commitment-list.test.ts",
    roleRule: "Only commitments the user may open are listed, and the total and group totals count those rows only; at most 1,000 are read; a filter value naming a hidden id gives an empty page" },
  { id: "commitment-search", builtBy: "F-021", checkedBy: "tests/system/commitment-list.test.ts",
    roleRule: "A keyword matches the titles of commitments already read as the user; the keyword is never logged" },
  { id: "commitment-role-filter", builtBy: "F-021", checkedBy: "tests/system/commitment-role-filter.test.ts",
    roleRule: "Links are read as the user, only for commitments already visible; a link the user may not open never makes a match; a cut read says so" },
  { id: "commitment-board", builtBy: "F-021", checkedBy: "tests/system/commitment-board.test.ts",
    roleRule: "As the list: four columns of at most 25 visible commitments, each column total counts visible commitments only" },
  { id: "commitment-page", builtBy: "F-021", checkedBy: "tests/system/commitment-page.test.ts",
    roleRule: "A commitment the user may not open is the same 404 as a missing id; each list on the page is filtered; a hidden field is null and named; a restricted read is logged first" },
  { id: "commitment-removed-list", builtBy: "F-021", checkedBy: "tests/system/commitment-board.test.ts",
    roleRule: "Only removal kinds the caller may restore, in scope; anyone else gets an empty page" },
  { id: "commitment-write-requests", builtBy: "F-021", checkedBy: "tests/system/commitment-create.test.ts",
    roleRule: "Each person, source, owner, consulted and informed id is read as the user first; a hidden one gets the reply of an unknown one" },
  { id: "commitment-link-ends", builtBy: "F-021", checkedBy: "tests/system/commitment-links.test.ts",
    roleRule: "Needs edit on the commitment; the link must be on that commitment, else the one 404" },
  { id: "commitment-home", builtBy: "F-021", checkedBy: "tests/system/commitment-home.test.ts",
    roleRule: "Counts the user's own open commitments that they may open; no view right gives mayOpenList false and zeros" },
  { id: "person-and-organisation-commitments", builtBy: "F-021", checkedBy: "tests/system/commitment-register-lists.test.ts",
    roleRule: "The person and organisation pages list only commitments the user may open; a removed one is left out" },
  { id: "commitment-timeline-entries", builtBy: "F-021", checkedBy: "tests/system/commitment-timeline-kind.test.ts",
    roleRule: "Read only through F-006 as the user; cancelled and removed commitments are not entries" },
  { id: "commitment-follow-up", builtBy: "F-021", checkedBy: "tests/system/commitment-from-interaction.test.ts",
    roleRule: "Offered only when the user may create a commitment; the hand-over holds only people the user may open" },
  { id: "commitment-reminder-answer", builtBy: "F-021", checkedBy: "tests/security/commitment-reminder-content.test.ts",
    roleRule: "Recipients are only users who may open the commitment; ids only; kind, days, title and due date only for a general commitment; returned by no backend-for-frontend door" },
  { id: "commitment-reminder-schedule", builtBy: "F-021", checkedBy: "tests/system/commitment-reminder-schedule.test.ts",
    roleRule: "A configuration setting: only the hub administrator changes it" },
];

/**
 * F-024's document surfaces (FR-022, NFR-RF-01; ring-fencing-residency.md; CR-F024-02 C). In their own list, as F-021's
 * are. `checkedBy` names the test that runs each one; the tests are written by the tasks named in `tasks.md`.
 */
export const DOCUMENT_SURFACES: readonly RingFencingSurface[] = [
  { id: "document-tab", builtBy: "F-024", checkedBy: "tests/system/document-tab.test.ts",
    roleRule: "Only documents the user may open are listed, and the total and filter values count those rows only; a document being moved, soft-deleted for them or of another level is not listed; a hidden record gives the one 404" },
  { id: "document-page", builtBy: "F-024", checkedBy: "tests/system/document-page.test.ts",
    roleRule: "A document the user may not open is the same 404 as a missing id; a hidden linked record or person is not shown, named or counted; Stored with reads Not shown when the parent is hidden" },
  { id: "document-history", builtBy: "F-024", checkedBy: "tests/system/document-page.test.ts",
    roleRule: "Read only after the document itself is read as the user; a row naming a hidden record or person is left out" },
  { id: "document-content", builtBy: "F-024", checkedBy: "tests/system/document-content.test.ts",
    roleRule: "Open and download return bytes only to a user who may open the document; a restricted read is logged before the first byte and an access log that is down gives 503 and no bytes" },
  { id: "document-edit-address", builtBy: "F-024", checkedBy: "tests/system/document-page.test.ts",
    roleRule: "Given only on a page the user may open, to a user who may change the document, for a file type that allows it, and only when the stored address passes the https and host checks" },
  { id: "document-settings", builtBy: "F-024", checkedBy: "tests/system/document-settings-read.test.ts",
    roleRule: "A configuration setting: only a user with configuration view reads it and only the hub administrator changes it" },
  { id: "document-incoming-links", builtBy: "F-024", checkedBy: "tests/system/document-incoming-links.test.ts",
    roleRule: "An assistant source, a View source link, a capture attachment row and a person or organisation documents section land on the page for a user who may open the document, and on the one 404 for any other" },
];

/**
 * F-026's accountability surfaces (FR-010, FR-012, NFR-RF-01; ring-fencing-residency.md "Surfaces where a record can be
 * seen"; CR-F026-04). Every number on them counts returned rows only, and a hidden filter value is dropped as an unknown
 * one is, never named.
 */
export const ACCOUNTABILITY_SURFACES: readonly RingFencingSurface[] = [
  { id: "accountability-list", builtBy: "F-026", checkedBy: "tests/security/accountability-ring-fence.test.ts",
    roleRule: "Issues, commitments and risks read as the user, each judged again with view; removed ones left out; the total counts the rows returned" },
  { id: "accountability-board", builtBy: "F-026", checkedBy: "tests/security/accountability-ring-fence.test.ts",
    roleRule: "As the list: four columns of at most 25 visible items, each column total counts visible items only" },
  { id: "accountability-board-table", builtBy: "F-026", checkedBy: "tests/security/accountability-ring-fence.test.ts",
    roleRule: "As the list, for one column, in board order" },
  { id: "accountability-owner-choices", builtBy: "F-026", checkedBy: "tests/security/accountability-ring-fence.test.ts",
    roleRule: "Hub users who own an item the user may open; no count" },
  { id: "accountability-stakeholder-filter", builtBy: "F-026", checkedBy: "tests/system/accountability-dropped-filters.test.ts",
    roleRule: "The person or organisation is read as the user; a hidden one is dropped as an unknown one is, never named" },
  { id: "accountability-role-filter", builtBy: "F-026", checkedBy: "tests/system/accountability-filters.test.ts",
    roleRule: "Links are read as the user; a link the user may not open never makes a match" },
];

/**
 * F-025's relationship surfaces (FR-019; CR-F025-01 part D), as `ring-fencing-residency.md` lists them. In their own list,
 * as F-014's are. Some of the tests named are written by later tasks; each surface's test is added to the app canary
 * sweep by T057 for the doors built by then.
 */
export const RELATIONSHIP_SURFACES: readonly RingFencingSurface[] = [
  { id: "relationship-assessments", builtBy: "F-025", checkedBy: "tests/system/relationship-page-reads.test.ts",
    roleRule: "The stakeholder is read as the user first (one 404 for hidden and missing); opinion values only for a column-profile holder; one access-log entry per read" },
  { id: "relationship-record", builtBy: "F-025", checkedBy: "tests/system/relationship-record.test.ts",
    roleRule: "Only a current primary or secondary owner holding the column profile records an assessment; no role edits or deletes one; one refusal body" },
  { id: "relationship-priority", builtBy: "F-025", checkedBy: "tests/system/relationship-priority.test.ts",
    roleRule: "Rows, positions, total and filters are worked out over stakeholders and assessments read as the user, for holders only" },
  { id: "relationship-map", builtBy: "F-025", checkedBy: "tests/system/relationship-map.test.ts",
    roleRule: "Points, counts and members cover only stakeholders the user may open, for holders only" },
  { id: "relationship-heat-map", builtBy: "F-025", checkedBy: "tests/system/relationship-heat-map.test.ts",
    roleRule: "Counts cover only people the user may open, in organisations the user may open" },
  { id: "relationship-heat-cell", builtBy: "F-025", checkedBy: "tests/system/relationship-heat-map.test.ts",
    roleRule: "As the heat map; a hidden organisation gives an empty list" },
  { id: "relationship-needs-attention", builtBy: "F-025", checkedBy: "tests/system/relationship-needs-attention.test.ts",
    roleRule: "Worked out over stakeholders, links and interactions read as the user; a status reason only for a holder" },
  { id: "relationship-settings", builtBy: "F-025", checkedBy: "tests/system/relationship-settings.test.ts",
    roleRule: "Configuration: every role holder reads; only the hub administrator changes" },
  { id: "register-relationship-status", builtBy: "F-025", checkedBy: "tests/system/relationship-stakeholder-list.test.ts",
    roleRule: "F-014's list rule unchanged; the status only for a holder; the status filter is 400 for anyone else" },
];

/**
 * F-027's report surfaces S1 to S6 (FR-016, NFR-RF-01; ring-fencing-residency.md; T038). In their own list, as F-014's
 * are. The export, board pack and personal view tests are written by later tasks.
 */
export const REPORT_SURFACES: readonly RingFencingSurface[] = [
  { id: "report-view", builtBy: "F-027", checkedBy: "tests/security/reports-ring-fence.test.ts",
    roleRule: "Only the views of the user's roles, else a logged 403; figures count only rows the reporting service gave the viewer and a live read as the viewer still allows" },
  { id: "report-drill-through", builtBy: "F-027", checkedBy: "tests/system/reports-drill.test.ts",
    roleRule: "The same rows as the view, checked again for each request; a hidden or unknown organisation is the same empty page" },
  { id: "report-filter-choices", builtBy: "F-027", checkedBy: "tests/security/reports-filter-choices.test.ts",
    roleRule: "Only values on rows the viewer may be shown, with names read as the viewer" },
  { id: "report-export-file", builtBy: "F-027", checkedBy: "tests/security/reports-export-ring-fence.test.ts",
    roleRule: "Only a holder of the export right who opens the view; the file holds what the view shows, is logged and goes to the caller only" },
  { id: "report-board-pack", builtBy: "F-027", checkedBy: "tests/system/reports-board-pack.test.ts",
    roleRule: "Only a holder of the export right who opens the Board view; the same content and logging as an export" },
  { id: "report-personal-view", builtBy: "F-027", checkedBy: "tests/security/reports-personal-view-owner.test.ts (T053, not yet built)",
    roleRule: "The owner only; saved record values are opened again as the owner and the list's own door decides the rows" },
];

/**
 * F-033's surfaces (FR-005, FR-030; CR-F033-02 part F), as `ring-fencing-residency.md` lists them. In their own list, as
 * F-014's are. The tests named are written by the story tasks that build each door (T036, T043, T044, T058, T069, T078).
 */
export const MIGRATION_SURFACES: readonly RingFencingSurface[] = [
  { id: "migration-review", builtBy: "F-033", checkedBy: "tests/system/migration-review-scope.test.ts",
    roleRule: "The data steward reads batches of a scope they hold only; a batch of another scope is the missing-record reply (404)" },
  { id: "migration-rows", builtBy: "F-033", checkedBy: "tests/system/migration-review-scope.test.ts",
    roleRule: "Rows of a batch in the steward's scope only; row data is restricted and shown with the column profile; a hidden batch gives 404" },
  { id: "migration-conflict-report", builtBy: "F-033", checkedBy: "tests/system/migration-match-results.test.ts",
    roleRule: "Match results and conflicts are worked out over records the steward may open; no hidden id, name or count appears" },
  { id: "migration-reconciliation", builtBy: "F-033", checkedBy: "tests/system/migration-reconciliation.test.ts",
    roleRule: "Counts per batch only, for a batch in the steward's scope" },
  { id: "knowledge-sessions", builtBy: "F-033", checkedBy: "tests/system/knowledge-session-scope.test.ts",
    roleRule: "Sessions in the facilitator's own scope; the data steward and S&E lead create; a session of another scope is a 404" },
  { id: "session-proposals", builtBy: "F-033", checkedBy: "tests/system/session-proposal-decision.test.ts",
    roleRule: "Proposals carry the session's scope; only the session's participant decides one; a proposal is read as the user first" },
  { id: "excel-export", builtBy: "F-033", checkedBy: "tests/system/export-rights.test.ts",
    roleRule: "The export right of F-006 on the list's class; the list's scoped query; general and general-personal columns; no sensitive, restricted or retail-facing row" },
  { id: "workbook-refresh", builtBy: "F-033", checkedBy: "tests/system/export-refresh.test.ts",
    roleRule: "The user's own workbook only; the same query and columns as the export, decided again at refresh" },
  { id: "onenote-import", builtBy: "F-033", checkedBy: "tests/system/onenote-import-scope.test.ts",
    roleRule: "The importer's own notebooks and pages only; a capture item takes the importer's scope and chosen sensitivity" },
];

/**
 * F-035's activity surfaces (FR-008, NFR-RF-01; ring-fencing-residency.md "Surfaces added"; CR-F035-02 part C). In their
 * own list, as F-025's are. The tests named are written by later F-035 tasks (T027, T035, T044, T052, T057, T062, T066).
 */
export const ACTIVITY_SURFACES: readonly RingFencingSurface[] = [
  { id: "activity-feed", builtBy: "F-035", checkedBy: "tests/system/activity-feed.test.ts",
    roleRule: "The record set and every record an item names are read as the user; an item whose record or related record the user may not open is left out; no counts" },
  { id: "activity-record", builtBy: "F-035", checkedBy: "tests/system/activity-record.test.ts",
    roleRule: "The record is read as the user first (one 404 for hidden and missing); related records are read as the user" },
  { id: "activity-following", builtBy: "F-035", checkedBy: "tests/system/activity-follow.test.ts",
    roleRule: "Follows are party-only; each is listed only while the user may open its record now" },
  { id: "activity-social", builtBy: "F-035", checkedBy: "tests/system/activity-follow.test.ts",
    roleRule: "The record is read as the user first (one 404 for hidden and missing)" },
  { id: "activity-colleagues", builtBy: "F-035", checkedBy: "tests/system/activity-mention.test.ts",
    roleRule: "Active internal hub users only, never the caller and never a stakeholder record" },
  { id: "activity-mention", builtBy: "F-035", checkedBy: "tests/system/activity-mention.test.ts",
    roleRule: "The record is read as the caller; each colleague's access is checked; a colleague who may not open it is reported as not sent, without a reason" },
  { id: "activity-noted", builtBy: "F-035", checkedBy: "tests/system/activity-noted.test.ts",
    roleRule: "The item's records are read as the caller; marks are party-only; 'Noted by' lists only noters who may still open the record" },
];

/**
 * F-016's interaction surfaces (FR-011, NFR-RF-01; ring-fencing-residency.md "Surfaces added"; T008). In their own list,
 * as F-014's are, so F-006's pack stays as F-006 built it.
 */
export const INTERACTION_SURFACES: readonly RingFencingSurface[] = [
  { id: "interaction-timeline", builtBy: "F-016", checkedBy: "tests/system/interaction-timeline.test.ts",
    roleRule: "A person's or organisation's timeline holds only interactions, links and people the user may open; another user's draft and a removed interaction never appear; no count, gap or name of anything hidden" },
  { id: "interaction-filter-choices", builtBy: "F-016", checkedBy: "tests/system/interaction-filters.test.ts",
    roleRule: "Choices come only from entries the user may open; the role and person filters never match through a hidden link; a hidden or unknown person is the same 400" },
  { id: "interaction-page", builtBy: "F-016", checkedBy: "tests/system/interaction-record-page.test.ts",
    roleRule: "One 404 for a missing, hidden, removed or another user's draft interaction; notes and stakeholder views are null without the column profile; every read is logged" },
  { id: "interaction-people-search", builtBy: "F-016", checkedBy: "tests/system/interaction-links.test.ts",
    roleRule: "People are found and linked only when the user may open them; a hidden person is the same 400 as an unknown id and nothing is written" },
  { id: "interaction-view-source", builtBy: "F-016", checkedBy: "tests/system/interaction-source.test.ts",
    roleRule: "The interaction is read as the user first; the source is opened as the user from their own mailbox or a folder they may open; another user's source gives the one not-yours answer" },
  { id: "interaction-source-documents", builtBy: "F-016", checkedBy: "tests/system/interaction-source-choice.test.ts",
    roleRule: "The form offers only documents in folders the user may open; a user with no role is refused" },
  { id: "interaction-restore-list", builtBy: "F-016", checkedBy: "tests/security/interaction-restore-list.test.ts",
    roleRule: "Only the holder of the removal kind's right sees removed interactions of that kind, in scope and level; drafts only for their owner; every other role gets nothing" },
  { id: "interaction-type-list", builtBy: "F-016", checkedBy: "tests/system/interaction-type-list.test.ts",
    roleRule: "Every role holder gets the active types; only a user who may change configuration gets the stored list and its version; a user with no role is refused; no hub record is read" },
];

/**
 * F-018's capture surfaces (FR-028, NFR-RF-01; ring-fencing-residency.md "Surfaces added"; T017). In their own list, as
 * F-014's are. Some of the tests named are written by later tasks; `capture-ring-fence.test.ts` fails until all exist.
 */
export const CAPTURE_SURFACES: readonly RingFencingSurface[] = [
  { id: "capture-inbox", builtBy: "F-018", checkedBy: "tests/system/capture-inbox.test.ts",
    roleRule: "Only a user who may use capture, and only their own new items; restricted or ring-fenced reads are logged and fail closed" },
  { id: "capture-review", builtBy: "F-018", checkedBy: "tests/system/capture-people-matching.test.ts",
    roleRule: "The owner only; people are matched only to ones the user may open; note text only with the column profile" },
  { id: "capture-source", builtBy: "F-018", checkedBy: "tests/system/capture-source.test.ts",
    roleRule: "The owner only, read from their own mailbox or calendar and never kept; no read while opted out for a matched item" },
  { id: "capture-count", builtBy: "F-018", checkedBy: "tests/system/capture-inbox.test.ts",
    roleRule: "Counts the user's own new items and nobody else's" },
  { id: "capture-header-control", builtBy: "F-018", checkedBy: "tests/e2e/capture-inbox.spec.ts",
    roleRule: "Shows the count door's own count, and is absent for a user who may not use capture" },
  { id: "capture-home-card", builtBy: "F-018", checkedBy: "tests/e2e/capture-inbox.spec.ts",
    roleRule: "Shows the count door's own count and a link, and is absent for a user who may not use capture" },
  { id: "capture-timeline-save-place", builtBy: "F-018", checkedBy: "tests/e2e/capture-inbox.spec.ts",
    roleRule: "Help words and a link only; it reads and shows no record" },
  { id: "capture-already-recorded", builtBy: "F-018", checkedBy: "tests/integration/capture-already-recorded.test.ts",
    roleRule: "The interaction is read as the user; one they may not open shows nothing, neither its id nor its owner" },
  { id: "capture-attachment-status", builtBy: "F-018", checkedBy: "tests/integration/capture-waiting-attachments.test.ts",
    roleRule: "The interaction must be readable first; only the user's own waiting files, so others get an empty list" },
  { id: "interaction-documents", builtBy: "F-018", checkedBy: "tests/integration/capture-attachments.test.ts",
    roleRule: "A hidden, missing or removed interaction is the one 404; each document is checked as the user, hidden ones absent and not counted" },
  { id: "capture-rate", builtBy: "F-018", checkedBy: "tests/system/capture-rate.test.ts",
    roleRule: "The user's own counts and rate only; there is no door for another user or a team" },
  { id: "capture-opt-in", builtBy: "F-018", checkedBy: "tests/system/capture-opt-in.test.ts",
    roleRule: "The user's own decision only; its rows are never edited, and none is written while matching is not switched on" },
  { id: "capture-tick-settings", builtBy: "F-018", checkedBy: "tests/e2e/capture-session-tick.spec.ts",
    roleRule: "Only a user who may use capture; gives the interval and whether matching is available, and no record" },
  { id: "capture-matching-run", builtBy: "F-018", checkedBy: "tests/security/capture-owner-only.test.ts",
    roleRule: "Reads the user's own calendar after reading their decision again, and returns counts only" },
  { id: "capture-outlook-add-in-pane", builtBy: "F-018", checkedBy: "tests/security/capture-other-reference.test.ts",
    roleRule: "Saves only from the user's own mailbox and returns an outcome line; another user's reference is the not-found reply" },
  { id: "capture-teams-tab", builtBy: "F-018", checkedBy: "tests/e2e/capture-teams-sign-in.spec.ts",
    roleRule: "The web app and its doors as in a browser; nothing is shown without the hub's own sign-in" },
  { id: "capture-scenario-user-actions", builtBy: "F-018", checkedBy: "tests/unit/capture-user-actions.test.ts",
    roleRule: "Test only: each action runs as the named user through the same doors" },
  { id: "capture-support-alerts", builtBy: "F-018", checkedBy: "tests/integration/capture-waiting-attachments.test.ts",
    roleRule: "A flow, a reason and a time inside the managed service; no content, name or address" },
  { id: "capture-logs-and-diagnostics", builtBy: "F-018", checkedBy: "tests/security/capture-note-text.test.ts",
    roleRule: "Request ids and outcomes only; no content and no note text" },
];

/**
 * F-020's AI capture surfaces (FR-028, NFR-RF-01; ring-fencing-residency.md section 1; CR-F020-06; T065). In their own list,
 * as F-014's and F-018's are. Each is run by `tests/security/ai-capture-ring-fence.test.ts` (the probe and the canary sweep).
 */
export const AI_CAPTURE_SURFACES: readonly RingFencingSurface[] = [
  { id: "ai-proposal", builtBy: "F-020", checkedBy: "tests/security/ai-capture-ring-fence.test.ts",
    roleRule: "The item's owner only, with a capture role; every proposed person, organisation, topic and owner is checked as the user and dropped without a trace when they may not open it; sentiment only with the column profile" },
  { id: "ai-suggestion-log", builtBy: "F-020", checkedBy: "tests/security/ai-capture-no-leak.test.ts",
    roleRule: "No reading screen; the store reads rows as the user, so while the item is open they are its owner's alone; only the log writer writes, and a sentiment read is logged" },
  { id: "draft-commitments", builtBy: "F-020", checkedBy: "tests/security/ai-capture-checks-access.test.ts",
    roleRule: "Only for a user with the capture role and the right to create commitments; an owner is proposed only if the user may open that person; until confirm the draft is as private as the item" },
];

/**
 * F-034's administration surfaces (FR-032, NFR-RF-01, NFR-RF-04; CR-11). In their own list, as F-014's are. Each is checked
 * by the door-outcome matrix (every seeded user against every door) and the reply sweep (no business record in a reply).
 */
export const ADMIN_SURFACES: readonly RingFencingSurface[] = [
  { id: "admin-reference-lists", builtBy: "F-034", checkedBy: "tests/security/admin-retired-values.test.ts",
    roleRule: "Every role holder reads the active values; retired values, add, change and reorder need configuration edit, which only the hub administrator holds; a refusal is logged with access.denied" },
  { id: "admin-settings", builtBy: "F-034", checkedBy: "tests/security/admin-door-outcomes.test.ts",
    roleRule: "Only the hub administrator lists or changes settings; an access setting is refused for every caller and is never in a reply; a read-only setting is refused" },
  { id: "admin-usage", builtBy: "F-034", checkedBy: "tests/security/admin-usage-marks.test.ts",
    roleRule: "Only the hub administrator reads usage; figures are whole-hub counts and name no user" },
  { id: "admin-success-measures", builtBy: "F-034", checkedBy: "tests/security/admin-reply-sweep.test.ts",
    roleRule: "Only the hub administrator reads the measures or adds a manual result; figures are whole-hub counts and name no record" },
  { id: "access-report-page", builtBy: "F-034", checkedBy: "tests/integration/admin-access-report.test.ts",
    roleRule: "The page shows what F-008's door returns for the signed-in user; a user without the right is refused by the door, and the page is not offered to them" },
];

/**
 * F-032's notification surfaces (FR-009 to FR-011, FR-041, NFR-RF-01, NFR-RF-04; ring-fencing-residency.md). In their own list, as
 * F-035's are, so earlier lists stay as their features built them. `tests/security/notifications-ring-fence.test.ts` runs the pack:
 * for seeded users in each placeholder scope it checks that both surfaces tell nobody about a record they may not open.
 */
export const NOTIFICATION_SURFACES: readonly RingFencingSurface[] = [
  { id: "notifications-list", builtBy: "F-032", checkedBy: "tests/security/notifications-ring-fence.test.ts",
    roleRule: "Only the signed-in user's own entries; each entry's record is read as the user again at read time, and one the user may not open is left out of the list and the count" },
  { id: "notifications-count", builtBy: "F-032", checkedBy: "tests/security/notifications-ring-fence.test.ts",
    roleRule: "The unread count is worked out over the same entries the list shows, never over a stored number" },
  { id: "notification-choices", builtBy: "F-032", checkedBy: "tests/system/notifications-choices.test.ts",
    roleRule: "Party-only: the choices row belongs to one user; no other user, an administrator included, reads or changes it" },
  { id: "teams-message", builtBy: "F-032", checkedBy: "tests/security/notifications-ring-fence.test.ts",
    roleRule: "One content-free message to a hub user, only while the hub's own answer is Teams allowed (not restricted, not a ring-fenced scope); a reclassification before the send stops it" },
  { id: "teams-mock-log", builtBy: "F-032", checkedBy: "tests/security/notifications-access.test.ts",
    roleRule: "The Teams mock's request log holds hub-user recipients and the fixed kind words only; the mock shows a message only to its recipient" },
];

/**
 * F-031's data quality and digest surfaces (FR-024, NFR-RF-01, NFR-RF-04; CR-F031-09; ring-fencing-residency.md). Four are listed, as tasks T108 and
 * T109 say. The digest notice is BLOCKED by DEC-F031-01 option A and has no row. The steward candidates door is asked by the probe (dq-steward-candidates)
 * and checked with the steward tests; the assessment lists it as a fifth surface, which the tasks do not (reported in implementation-notes.md).
 */
export const DATA_QUALITY_SURFACES: readonly RingFencingSurface[] = [
  { id: "data-quality-page", builtBy: "F-031", checkedBy: "tests/security/data-quality-page-roles.test.ts",
    roleRule: "Only holders of edit on any scope open the page; every table is read as the user, each row needs view, and counts and measures cover only returned rows; the hub administrator sees nothing" },
  { id: "record-flags", builtBy: "F-031", checkedBy: "tests/security/data-quality-stale-hidden-contact.test.ts",
    roleRule: "Steward, review date and stale reasons are shown to anyone who may open the record; the flag is worked out per viewer and never reveals a hidden contact" },
  { id: "profile-digest-choice", builtBy: "F-031", checkedBy: "tests/security/digest-roles.test.ts",
    roleRule: "A user reads and changes only their own channel and day (an owner-only row, RS-21); a user without a business role is refused" },
  { id: "digest-page", builtBy: "F-031", checkedBy: "tests/security/digest-access.test.ts",
    roleRule: "The digest is built as the user from rows they may open, each row needs view, and a restricted read is logged; nothing outside the user's ring fence appears" },
];

/** What happens to a surface built after this list (FR-036). */
export const LATER_SURFACES_RULE =
  "Each later surface (AI context, documents, reports; the activity feed is in ACTIVITY_SURFACES, F-035, and notifications are in NOTIFICATION_SURFACES, F-032) is added to this list by the feature that builds it, with its role rule and its test, before that feature's code gate.";

interface SeededUser { hubUserId: string; scopes: string[] }

/** The seeded users per team scope who hold that scope alone, read from the generated pack (FR-019). */
/**
 * F-015's role lens surfaces (FR-009, FR-010, NFR-RF-01; ring-fencing-residency.md "Surfaces"; CR-F015-04 A to C). In their
 * own list, as F-014's and F-016's are, so F-006's pack stays as F-006 built it. A row whose test a later task writes names the
 * file with "(T0nn, not yet built)"; the row is then changed when that task is done (T047 checks none is left).
 */
export const ROLE_LENS_SURFACES: readonly RingFencingSurface[] = [
  { id: "lens-linked-records", builtBy: "F-015", checkedBy: "tests/system/role-lens-linked-records.test.ts",
    roleRule: "Linked commitments, issues, risks and documents of a person or organisation, by role: links and records read as the user, a link as strict as both its ends, counts after the lens over rows the user may open" },
  { id: "lens-timeline", builtBy: "F-015", checkedBy: "tests/system/role-lens-timeline.test.ts",
    roleRule: "The timeline with a lens holds only interactions, links and people the user may open; another user's draft never appears; the lens is applied before paging" },
  { id: "lens-removed-list", builtBy: "F-015", checkedBy: "tests/system/role-lens-lists.test.ts",
    roleRule: "Removed interactions by role, for the holder of the removal kind's right only, in scope and level" },
  { id: "lens-record-lists", builtBy: "F-015", checkedBy: "tests/system/role-lens-lists.test.ts",
    roleRule: "Issues and commitments by role through the shared record list and search: rows the user may open, counted after the lens" },
  { id: "lens-choices", builtBy: "F-015", checkedBy: "tests/system/role-lens-choices.test.ts",
    roleRule: "Role names are reference data; a retired role is offered only when a link the user may open holds it" },
  { id: "lens-answer-key-sweep", builtBy: "F-015", checkedBy: "tests/system/role-lens-answer-key.test.ts",
    roleRule: "Every answer-key surface for every seeded user lists the key's records, none of its canaries, and a subset of All contexts" },
  { id: "role-suggestions", builtBy: "F-015", checkedBy: "tests/security/rs21-suggestion-access.test.ts",
    roleRule: "A suggested person and role is read only by the draft's owner, only when the person may be opened, and is hidden again when the person or draft moves out of reach (RS-31)" },
  { id: "confirm-refusal", builtBy: "F-015", checkedBy: "tests/system/role-lens-confirm.test.ts",
    roleRule: "One sentence that names, counts and identifies nobody hidden; one yes or no from the store; an access log entry per question" },
];

/**
 * F-022's issue and message library surfaces (FR-007; ring-fencing-residency.md section 1; CR-F022-09). In their own list, as F-014's, F-015's and
 * F-021's are, so earlier lists stay as their features built them. `tests/security/f022-ring-fence.test.ts` checks the list and the sweep.
 */
export const MESSAGE_LIBRARY_SURFACES: readonly RingFencingSurface[] = [
  { id: "issue-list", builtBy: "F-022", checkedBy: "tests/system/f022-issue-reads.test.ts",
    roleRule: "F-006 read as the user: only issues the user may open are listed and counted; a filter value or role filter naming a hidden record gives an empty page" },
  { id: "issue-search", builtBy: "F-022", checkedBy: "tests/system/f022-issue-reads.test.ts",
    roleRule: "A keyword matches the titles of issues already read as the user; the keyword is never logged" },
  { id: "issue-page", builtBy: "F-022", checkedBy: "tests/system/f022-issue-reads.test.ts",
    roleRule: "An issue the user may not open is the same 404 as a missing id; each linked record is read as the user and a hidden one is not listed, named or counted" },
  { id: "issue-prefill", builtBy: "F-022", checkedBy: "tests/system/f022-issue-reads.test.ts",
    roleRule: "The people and roles of an interaction the user may open, each person read as the user" },
  { id: "library", builtBy: "F-022", checkedBy: "tests/system/f022-library-reads.test.ts",
    roleRule: "F-006 plus the audience rule: a Draft, In review or Discarded version, or a never-approved position, is listed only to its audience" },
  { id: "library-search", builtBy: "F-022", checkedBy: "tests/system/f022-library-reads.test.ts",
    roleRule: "A keyword matches titles and wording the user may read, and never that of a version outside their audience; the keyword is never logged" },
  { id: "position-page", builtBy: "F-022", checkedBy: "tests/security/f022-draft-privacy.test.ts",
    roleRule: "A position the user may not open is the same 404 as a missing id; the open version is shown only to its audience; linked people are read as the user" },
  { id: "eligible-approvers", builtBy: "F-022", checkedBy: "tests/system/f022-decisions.test.ts",
    roleRule: "Only the position's owner is told which users may approve; names of eligible users only" },
  { id: "record-page-state-of-play", builtBy: "F-022", checkedBy: "tests/system/f022-record-pages.test.ts",
    roleRule: "The state of play of an issue on a person or organisation page is read as the user (scope, clearance, role) and is not masked" },
  { id: "issue-interaction-rows", builtBy: "F-022", checkedBy: "tests/security/f022-issue-relation.test.ts",
    roleRule: "An issue-interaction relation is seen only with both ends, at the stricter level (RS-25)" },
  { id: "return-reason-records", builtBy: "F-022", checkedBy: "tests/security/f022-return-records.test.ts",
    roleRule: "The text of a return reaches no signed-in read (RS-26)" },
  { id: "discard-possible-reply", builtBy: "F-022", checkedBy: "tests/system/f022-blocked-and-discard.test.ts",
    roleRule: "The blocked reply says only that a change is in progress, and offers the blind discard to an S&E Lead with scope and clearance only" },
  { id: "wording-to-use", builtBy: "F-022", checkedBy: "tests/unit/f022-wording-to-use.test.ts",
    roleRule: "A function for later features, not a route: the current approved version, read as the user" },
];

/**
 * F-030's surfaces (CR-F030-08, FR-014, FR-015, FR-017): the briefing pack's page and generate door, its Word and PDF export, and the meetings
 * chooser. Its own list, as F-015's is, so the earlier lists stay as their features built them.
 */
export const BRIEFING_SURFACES: readonly RingFencingSurface[] = [
  { id: "briefing-page", builtBy: "F-030", checkedBy: "tests/security/briefing-fence.test.ts",
    roleRule: "A pack holds only records the user may open, read as the user: nothing outside the user's team scope or above their level is in a line, a count or a citation; the administrator roles are refused; a subject the user may not open answers as one that does not exist" },
  { id: "briefing-export", builtBy: "F-030", checkedBy: "tests/security/briefing-export.test.ts",
    roleRule: "A file is made only from a pack the service finds Reviewed, rebuilt from records read as the user, and only when the user may export every record the pack draws on; one export entry is written before the file; nothing is kept" },
  { id: "briefing-meetings", builtBy: "F-030", checkedBy: "tests/integration/briefing-meetings.test.ts (T026, not yet built)",
    roleRule: "Only the caller's own upcoming meetings, only behind F-018's calendar switch and the caller's opt-in, never another user's event; invitees who match no verified person the user may open are left out" },
];

/**
 * F-045's policy and consultation watch surfaces (FR-005, ring-fencing-residency.md section 1; CR-F045-11). In their own list, as F-022's are, so
 * earlier lists stay as their features built them. `tests/security/policy-watch-ring-fence.test.ts` runs every door as every seeded user and
 * `tests/security/policy-watch-probe.test.ts` runs the three read doors through `npm run probe`.
 */
export const POLICY_WATCH_SURFACES: readonly RingFencingSurface[] = [
  { id: "policy-watch-list", builtBy: "F-045", checkedBy: "tests/security/policy-watch-ring-fence.test.ts",
    roleRule: "F-006 read as the user: only watch items the user may open are listed and counted; organisation filter values come from those items only; a user with no hub role is refused" },
  { id: "policy-watch-item", builtBy: "F-045", checkedBy: "tests/security/policy-watch-ring-fence.test.ts",
    roleRule: "An item the user may not open is the same 404 as a missing id; each suggestion, link and receipt is shown only when the user may open its target" },
  { id: "policy-watch-linked", builtBy: "F-045", checkedBy: "tests/security/policy-watch-ring-fence.test.ts",
    roleRule: "The watch items linked to an issue or a person, only when the user may open the issue or person and each item; a hidden record is the same 404 as a missing one" },
  { id: "policy-watch-access-log", builtBy: "F-045", checkedBy: "tests/integration/policy-watch/audit-idempotency.test.ts",
    roleRule: "Who, when and which record; no title, no receipt id, no content; read by F-006 audit readers only" },
];

export function seededUsersPerScope(): Record<TeamScope, string[]> {
  const users = (JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededUser[] }).seededHubUsers;
  const holding = (scope: TeamScope) => users.filter((user) => user.scopes.length === 1 && user.scopes[0] === scope).map((user) => user.hubUserId);
  return { network: holding("network"), "retail-facing": holding("retail-facing") };
}
