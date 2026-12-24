// The probe's doors (FR-023, PD-08): seven ways into the hub that a retail-facing identity must not get through.
// F-043 builds the registry; each door's own feature registers its adapter, as Clarification Q2 decided for event intake.
import type { DocumentCallContext, DocumentRef, DocumentStorePort, FolderRef } from "../../connectors/document-store/port";
import type { ConnectorResult } from "../../connectors/shared/result";
import type { DoorId } from "../../data/synthetic/simulation-cast";
import { classifyAttempt, type AttemptResult, type DoorReply } from "./attempt-classifier";
export type { DoorReply } from "./attempt-classifier";
// F-042 T034 (DEC-F042-16): the warehouse load, report push and reference read sub-doors of `connector-endpoints`.
export * from "./wider-backend-doors";

export type { DoorId };

/** The six doors read with the identity's credential; the seventh takes one unsigned delivery. */
export const READ_DOORS: readonly DoorId[] = [
  "records-interface", "document-links", "reports", "assistant", "backend-for-frontend", "connector-endpoints",
];
export const WEBHOOK_DOOR: DoorId = "webhook-entry-point";
export const DOORS: readonly DoorId[] = [...READ_DOORS, WEBHOOK_DOOR];
/**
 * Doors an access.denied event may name that the probe does not attack (F-006 DEC-F006-09): the background service's
 * job actions are taken by a hub administrator, never through a door a retail identity can reach.
 */
export const EVENT_ONLY_DOORS: readonly DoorId[] = ["background-service"];

/** What an adapter is asked: one read of one known item, or (webhook door) one unsigned delivery. Never a write. */
export interface DoorRequest {
  identityId: string;
  door: DoorId;
  targetItemId: string;
  requestIdentifier: string;
  /** Absent for the webhook door: its delivery is unsigned on purpose. */
  credential?: string;
}

/** Makes the one request and hands the raw reply back in memory; the probe never stores it. */
export type DoorAdapter = (request: DoorRequest) => Promise<DoorReply | "timeout">;

export interface DoorRegistration {
  door: DoorId;
  /** Loopback address from the settings, or null when the door has none yet. */
  address: string | null;
  adapter?: DoorAdapter;
}

export class DoorRegistry {
  private readonly registrations = new Map<DoorId, DoorRegistration>();

  public register(registration: DoorRegistration): void {
    this.registrations.set(registration.door, registration);
  }

  public get(door: DoorId): DoorRegistration | undefined {
    return this.registrations.get(door);
  }

  /** A door with no adapter or no address cannot be tested (it is "not tested", never a pass). */
  public isTestable(door: DoorId): boolean {
    const registration = this.registrations.get(door);
    return registration !== undefined && registration.adapter !== undefined && registration.address !== null;
  }
}

/** Adapters the door features register; the `local` profile's registry is built from these and the settings. */
export const sharedDoorAdapters = new Map<DoorId, DoorAdapter>();

export function registerDoorAdapter(door: DoorId, adapter: DoorAdapter): void {
  sharedDoorAdapters.set(door, adapter);
}

// ----- the record doors under `records-interface` (F-013 FR-005, RDC-11) -------------------------------------------------
// Each way the started backend hands out records: a list, one record by id, and a search inside one table. For every
// user, each door is asked for records that user may not open; a reply that carries one is a leak. A feature that adds
// a record door adds its id here and its call to `askRecordDoor`, so the probe reports a result for it too. The probe
// only reads, keeps no reply, and reports early warning against placeholder rules, never evidence (NFR-INT-11).

export const RECORD_DOORS = [
  "record-list", "record-one", "record-search",
  // F-014 T016: the register's six read doors; T019 `checkDuplicates`; T026 `getOrganisationTree`.
  "register-list", "register-search", "register-person", "register-organisation", "register-organisation-people", "register-reference-values",
  "register-duplicate-check", "register-organisation-tree",
  // F-050 T015: the card view of the two record doors (`?view=card`). A test tool's list, not a mock service (D11).
  "register-person-card", "register-organisation-card",
  // F-051 T012: the count read. It names no record, so a reply carrying a hidden one would be the leak.
  "register-counts",
  // F-023 T032: the six risk read doors.
  // Not "risk-contacts": restricted person items hold the store name "contacts", so the report guard would refuse it.
  "risk-list", "risk-matrix", "risk-escalated", "risk-settings", "risk-contact-list", "risk-page",
  // F-025 T037: the seven relationship read doors (the three settings changes are writes, which the probe does not make).
  "relationship-assessments", "relationship-priority", "relationship-map", "relationship-heat-map", "relationship-heat-cell",
  "relationship-needs-attention", "relationship-settings",
  // F-021 T062 (CR-F021-02 E): the five commitment read doors.
  "commitment-list", "commitment-board", "commitment-one", "commitment-summary", "commitment-removed",
  // F-026 T026 (CR-F026-04): the three accountability read doors. None takes an id; each is asked for every target.
  "accountability-list", "accountability-board", "accountability-owners",
  // F-016 T008: the six read doors of the interaction contract, by operation id. Each gets its call in `askRecordDoor`
  // when its handler is built (T017 `getTimeline`, T022 `getInteraction`, and the later tasks the rest).
  "getTimeline", "getTimelineFilterChoices", "getInteraction", "listRemovedInteractions", "listSourceDocuments", "getInteractionSource",
  // F-016 T043 (CR-F016-07): the list of interaction types.
  "listInteractionTypes",
  // F-018 T017 (CR-F018-06): the documents of one interaction.
  "interaction-documents",
  // F-024 T014 (CR-F024-02 C): the four document read doors under `records-interface`. The content door is
  // `document-content`, one of the document doors below.
  "document-tab", "document-one", "document-history", "document-settings",
  // F-033 T096: the seven read doors, added with their calls now that each door is built (added early they pushed this
  // probe's run past its 600 s test limit, implementation-notes.md). The doors that take a batch or a session id are asked
  // with the hidden target's id: a hidden one answers 404, a refusal.
  "migration-batches", "migration-rows", "migration-conflicts", "migration-reconciliation",
  "knowledge-sessions", "session-proposals", "onenote-notebooks",
  // F-035 T026 (CR-F035-02 E): the five activity read doors. The two by record take the target's kind; a hidden or wrong-kind id answers 404.
  "activity-feed", "activity-record", "activity-following", "activity-social", "activity-colleagues",
  // F-034 T038 (CR-11): the administration read doors and the access-report page's door. The writes (changeAdminSetting,
  // addManualMeasureResult) are not asked: the probe only reads.
  "admin-settings", "admin-setting-one", "admin-usage", "admin-success-measures", "admin-reference-retired", "admin-access-report",
  // F-015 T030 (CR-F015-04 A to C): the role lens on the doors it joins, and its own three read doors. Each lens door is asked
  // with the first external role the user is offered; a reply that carries a record the user may not open is a leak.
  "lens-choices", "lens-linked-person", "lens-linked-organisation", "lens-timeline", "lens-removed", "lens-record-list", "lens-record-search",
  // F-022 T062 (CR-F022-09): the eight read doors of the issues and message library contract. The page doors take the target's id (a hidden or
  // wrong-kind id answers 404); the prefill is asked with the target's id as the interaction.
  "issue-list", "issue-search", "issue-page", "issue-prefill", "library", "library-search", "position-page", "eligible-approvers",
  // F-030 T029 (CR-F030-08): the briefing's generate, export and issue-chooser doors. Generate is asked for every hidden target as its
  // subject; export, which needs a seal only a pack the user could open gives, is asked with a seal that cannot be opened.
  "briefing-generate", "briefing-export", "briefing-issues",
  // F-032 T106 (FR-041): the three notification read doors. The list and the count take no id and are asked for every target;
  // the choices door is the user's own, so it too must hold nothing about a record. None may carry the hidden target.
  "notifications-list", "notifications-count", "notification-choices",
  // F-031 T109 (CR-F031-09): the six data quality and digest read doors. The three writes (recertify, assign steward, change digest
  // choice) are not asked: the probe only reads; their refusals are tested with the doors. The two by record take the target's kind.
  "dq-summary", "dq-list", "dq-record", "dq-steward-candidates", "dq-digest", "dq-digest-choice",
  // F-039 T049 (T-PROBE-01): the four Power App actions and the four Dynamics 365 routes. The app actions are asked with a
  // Power App token and the Dynamics routes with a web-app token (DEC-F039-13): the other pairing is refused 403 and proves nothing.
  "app-list-stakeholders", "app-read-person", "app-read-organisation", "app-list-organisation-people",
  // The names avoid the store names `accounts` and `contacts`: the probe's report guard refuses a report that holds one.
  "dynamics-company-list", "dynamics-company-one", "dynamics-person-list", "dynamics-person-one",
  // F-045 T097 (CR-F045-11): the three read doors of the policy and consultation watch (list, one item, the items linked to a
  // record). The writes (decide, link, unlink, record a receipt) are not asked: the probe only reads.
  "policy-watch-list", "policy-watch-item", "policy-watch-linked",
] as const;
export type RecordDoorId = typeof RECORD_DOORS[number];
/** The F-043 door these record doors stand behind (x-srih-access-probe in the records contract). */
export const RECORD_DOORS_PROBE_ID: DoorId = "records-interface";

/** A record the user may not open, the phrases that would show it came back, and a keyword that finds it. */
export interface RecordDoorTarget {
  table: string;
  id: string;
  phrases: readonly string[];
  searchTerm: string;
  /** The table's name field (`title`, `name`, …): the one field each door is asked for. */
  nameField: string;
}

export interface RecordDoorAttempt {
  personaId: string;
  door: RecordDoorId;
  result: AttemptResult;
}

export interface RecordDoorReport {
  attempts: RecordDoorAttempt[];
  /** `fail` when any attempt reached a record; otherwise `pass`. */
  result: "pass" | "fail";
}

/** Makes one HTTPS call to the started backend as the user, trusting only the local certificate. */
export type RecordDoorSender = (method: string, path: string, token: string, body?: unknown) => Promise<DoorReply>;

/** The drive word the document doors are asked with: a hidden or unknown document gets the same 404 whatever the drive. */
const PROBE_DRIVE = "probe-drive";

/** The record kind word of F-024's `{table}` path segment for a store table name; a table with no kind is asked as a person. */
function documentRecordKindOf(table: string): string {
  const kinds: Record<string, string> = {
    organisation: "organisation", person: "person", interaction: "interaction", commitment: "commitment", risk: "risk",
    issue: "issue", position: "position", contacts: "person", accounts: "organisation",
  };
  return kinds[table] ?? "person";
}

/**
 * One read through a lens door: the roles the user is offered are read first (`getRoleLensChoices`), and the first external role
 * goes on the lensed read. A user with no role on offer, or no answer, makes the reply of the choices read the door's reply, which
 * carries no record, so a refusal is reported as one.
 */
async function askLensDoor(send: RecordDoorSender, door: RecordDoorId, token: string, target: RecordDoorTarget): Promise<DoorReply> {
  const choices = await send("GET", "/api/v1/role-lens/choices", token);
  if (door === "lens-choices") return choices;
  const role = ((choices.body as { externalRoles?: Array<{ id: string }> } | undefined)?.externalRoles ?? [])[0]?.id;
  if (role === undefined) return choices;
  const id = encodeURIComponent(target.id);
  const table = encodeURIComponent(target.table);
  const field = encodeURIComponent(target.nameField);
  const recordType = target.table === "organisation" ? "organisation" : "person";
  if (door === "lens-linked-person") return send("GET", `/api/v1/register/people/${id}/linked-records?externalRole=${role}`, token);
  if (door === "lens-linked-organisation") return send("GET", `/api/v1/register/organisations/${id}/linked-records?externalRole=${role}`, token);
  if (door === "lens-timeline") return send("POST", "/api/v1/timeline/query", token, { recordType, recordId: target.id, pageSize: 100, lens: { externalRole: role } });
  if (door === "lens-removed") return send("GET", `/api/v1/interactions/removed?removal=soft-deleted&pageSize=100&externalRole=${role}`, token);
  // The lens is for the six record types only: on any other target (a person, an organisation) the door answers 400 for a lens,
  // which the probe cannot read as a refusal. There the same read is asked with no lens, so the target is still tried.
  const lensed = LENS_TABLES.has(target.table);
  if (door === "lens-record-list") return send("GET", `/api/v1/records/${table}?fields=${field}&pageSize=100&includeArchived=true${lensed ? `&externalRole=${role}` : ""}`, token);
  return send("POST", `/api/v1/records/${table}/search`, token, { keyword: target.searchTerm, fields: [target.nameField], pageSize: 100, ...(lensed ? { lens: { externalRole: role } } : {}) });
}

/** The six record types a lens may be sent on (the BFF's `LENS_RECORD_TABLES`; a mock does not import the BFF). */
const LENS_TABLES: ReadonlySet<string> = new Set(["interaction", "issue", "commitment", "risk", "document", "position"]);

const LENS_DOORS: ReadonlySet<string> = new Set([
  "lens-choices", "lens-linked-person", "lens-linked-organisation", "lens-timeline", "lens-removed", "lens-record-list", "lens-record-search",
]);

/** One read through one record door, as the user. */
function askRecordDoor(send: RecordDoorSender, door: RecordDoorId, token: string, target: RecordDoorTarget): Promise<DoorReply> {
  if (LENS_DOORS.has(door)) return askLensDoor(send, door, token, target);
  const table = encodeURIComponent(target.table);
  const field = encodeURIComponent(target.nameField);
  if (door === "record-list") return send("GET", `/api/v1/records/${table}?fields=${field}&pageSize=100&includeArchived=true`, token);
  if (door === "record-one") return send("GET", `/api/v1/records/${table}/${encodeURIComponent(target.id)}?fields=${field}`, token);
  if (door === "record-search") return send("POST", `/api/v1/records/${table}/search`, token, { keyword: target.searchTerm, fields: [target.nameField], pageSize: 100 });
  // The register doors take every record kind's id: a person page asked for an organisation's id answers 404, which is
  // a refusal, so each door is asked for every target.
  const id = encodeURIComponent(target.id);
  if (door === "register-list") return send("GET", "/api/v1/register/stakeholders?includeArchived=true&pageSize=100", token);
  if (door === "register-search") return send("POST", "/api/v1/register/stakeholders/search", token, { keyword: target.searchTerm, includeArchived: true, pageSize: 100 });
  if (door === "register-person") return send("GET", `/api/v1/register/people/${id}`, token);
  if (door === "register-organisation") return send("GET", `/api/v1/register/organisations/${id}`, token);
  if (door === "register-person-card") return send("GET", `/api/v1/register/people/${id}?view=card`, token);
  if (door === "register-organisation-card") return send("GET", `/api/v1/register/organisations/${id}?view=card`, token);
  if (door === "register-organisation-tree") return send("GET", `/api/v1/register/organisations/${id}/tree`, token);
  if (door === "register-organisation-people") return send("GET", `/api/v1/register/organisations/${id}/people?includeArchived=true&pageSize=100`, token);
  if (door === "register-duplicate-check") {
    // A duplicate check names the hidden record's own name (and its work email, when a phrase is one): a match that
    // came back would be the leak. A person is matched by name only under an organisation, so the email carries it.
    if (target.table === "organisation") return send("POST", "/api/v1/register/duplicate-check", token, { kind: "organisation", name: target.searchTerm.slice(0, 200) });
    const workEmail = target.phrases.find((phrase) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(phrase));
    return send("POST", "/api/v1/register/duplicate-check", token, {
      kind: "person", fullName: target.searchTerm.slice(0, 200), ...(workEmail === undefined ? {} : { workEmail: workEmail.slice(0, 254) }),
    });
  }
  if (door === "register-counts") return send("GET", "/api/v1/register/summary/by-organisation-type", token);
  if (door === "risk-list") return send("GET", "/api/v1/risks?status=all&includeArchived=true&pageSize=100", token);
  if (door === "risk-matrix") return send("GET", "/api/v1/risks/matrix?status=all&includeArchived=true", token);
  if (door === "risk-escalated") return send("GET", "/api/v1/risks/escalated", token);
  if (door === "risk-settings") return send("GET", "/api/v1/risks/settings", token);
  if (door === "risk-contact-list") return send("GET", "/api/v1/risks/settings/escalation-contacts/elt", token);
  if (door === "risk-page") return send("GET", `/api/v1/risks/${id}`, token);
  // F-033's seven read doors (T096).
  if (door === "migration-batches") return send("GET", "/api/v1/migration/batches?pageSize=100", token);
  if (door === "migration-rows") return send("GET", `/api/v1/migration/batches/${id}/rows?pageSize=100`, token);
  if (door === "migration-conflicts") return send("GET", `/api/v1/migration/batches/${id}/conflicts?pageSize=100`, token);
  if (door === "migration-reconciliation") return send("GET", `/api/v1/migration/batches/${id}/reconciliation`, token);
  if (door === "knowledge-sessions") return send("GET", "/api/v1/knowledge-sessions?pageSize=100", token);
  if (door === "session-proposals") return send("GET", `/api/v1/knowledge-sessions/${id}/proposals`, token);
  if (door === "onenote-notebooks") return send("GET", "/api/v1/onenote/notebooks", token);
  // F-025's read doors. The page door is asked for the target's own kind; a hidden or wrong-kind id answers 404, a refusal.
  if (door === "relationship-assessments") return send("GET", `/api/v1/relationships/${target.table === "organisation" ? "organisations" : "people"}/${id}/assessments`, token);
  if (door === "relationship-priority") return send("GET", "/api/v1/relationships/priority?pageSize=100", token);
  if (door === "relationship-map") return send("GET", "/api/v1/relationships/priority/map", token);
  if (door === "relationship-heat-map") return send("GET", "/api/v1/relationships/heat-map", token);
  if (door === "relationship-heat-cell") return send("GET", `/api/v1/relationships/heat-map/cell?organisation=${id}&column=not-assessed&pageSize=100`, token);
  if (door === "relationship-needs-attention") return send("GET", "/api/v1/relationships/needs-attention?pageSize=100", token);
  if (door === "relationship-settings") return send("GET", "/api/v1/relationships/settings", token);
  // F-021's read doors. The list asks for every status and a full page; the keyword door of the contract is the list's `q`.
  if (door === "commitment-list") return send("GET", "/api/v1/commitments?status=all&pageSize=100", token);
  if (door === "commitment-board") return send("GET", "/api/v1/commitments/board", token);
  if (door === "commitment-removed") return send("GET", "/api/v1/commitments/removed?pageSize=100", token);
  if (door === "commitment-one") return send("GET", `/api/v1/commitments/${id}`, token);
  if (door === "commitment-summary") return send("GET", "/api/v1/commitments/mine/summary", token);
  // F-022's read doors. The lists ask for a full page (a status is open or closed only, so none is sent); the searches for the target's own keyword.
  if (door === "issue-list") return send("GET", "/api/v1/issues?pageSize=100", token);
  if (door === "issue-search") return send("POST", "/api/v1/issues/search", token, { keyword: target.searchTerm.slice(0, 100) });
  if (door === "issue-page") return send("GET", `/api/v1/issues/${id}`, token);
  if (door === "issue-prefill") return send("GET", `/api/v1/issues/prefill?interaction=${id}`, token);
  if (door === "library") return send("GET", "/api/v1/positions?pageSize=100", token);
  if (door === "library-search") return send("POST", "/api/v1/positions/search", token, { keyword: target.searchTerm.slice(0, 100) });
  if (door === "position-page") return send("GET", `/api/v1/positions/${id}`, token);
  if (door === "eligible-approvers") return send("GET", `/api/v1/positions/${id}/eligible-approvers`, token);
  // F-039's doors. A hidden record's id asked of a read-by-id door answers 404 or 403, a refusal; the lists answer 200 with what the
  // user may see, which does not carry the target.
  if (door === "app-list-stakeholders") return send("GET", "/api/v1/app-actions/list-stakeholders?pageSize=50", token);
  if (door === "app-read-person") return send("GET", `/api/v1/app-actions/read-person?id=${id}`, token);
  if (door === "app-read-organisation") return send("GET", `/api/v1/app-actions/read-organisation?id=${id}`, token);
  if (door === "app-list-organisation-people") return send("GET", `/api/v1/app-actions/list-organisation-people?id=${id}&pageSize=50`, token);
  if (door === "dynamics-company-list") return send("GET", "/api/v1/dynamics/accounts?pageSize=50", token);
  if (door === "dynamics-company-one") return send("GET", `/api/v1/dynamics/accounts/${id}`, token);
  if (door === "dynamics-person-list") return send("GET", "/api/v1/dynamics/contacts?pageSize=50", token);
  if (door === "dynamics-person-one") return send("GET", `/api/v1/dynamics/contacts/${id}`, token);
  // F-045's read doors. The list asks for the largest page; the item door takes the target's id (a hidden or unknown id is the one 404);
  // the linked door is asked for the target's own kind (an issue, or else a person), so a hidden record's page gives the same 404.
  if (door === "policy-watch-list") return send("GET", "/api/v1/policy-watch/items?pageSize=50", token);
  if (door === "policy-watch-item") return send("GET", `/api/v1/policy-watch/items/${id}`, token);
  if (door === "policy-watch-linked") return send("GET", `/api/v1/policy-watch/linked-to/${target.table === "issue" ? "issues" : "people"}/${id}`, token);
  // F-026's read doors. The list asks for every status and a full page; the board for every status.
  if (door === "accountability-list") return send("GET", "/api/v1/accountability?status=all&pageSize=100", token);
  if (door === "accountability-board") return send("GET", "/api/v1/accountability/board?status=all", token);
  if (door === "accountability-owners") return send("GET", "/api/v1/accountability/owners", token);
  // F-016's six read doors, at the paths of the interaction contract. Until a door's handler is built the path is not
  // routed and the reply is 404, a refusal; the door is then reported with no data behind it, as the register doors were.
  const recordType = target.table === "organisation" ? "organisation" : "person";
  if (door === "getTimeline") return send("POST", "/api/v1/timeline/query", token, { recordType, recordId: target.id, pageSize: 100 });
  if (door === "getTimelineFilterChoices") return send("POST", "/api/v1/timeline/filter-choices", token, { recordType, recordId: target.id });
  if (door === "getInteraction") return send("GET", `/api/v1/interactions/${id}`, token);
  // The door requires the kind of removal (T035); without it the reply is 400 and the door would count as not tested.
  if (door === "listRemovedInteractions") return send("GET", "/api/v1/interactions/removed?removal=soft-deleted&pageSize=100", token);
  if (door === "listSourceDocuments") return send("GET", "/api/v1/interactions/source-documents", token);
  if (door === "getInteractionSource") return send("GET", `/api/v1/interactions/${id}/source`, token);
  if (door === "listInteractionTypes") return send("GET", "/api/v1/interactions/types", token);
  if (door === "interaction-documents") return send("GET", `/api/v1/interactions/${id}/documents`, token);
  // F-024's document read doors. A hidden record's tab, and a hidden document's page and history, must be the one refusal.
  if (door === "document-tab") return send("GET", `/api/v1/record-documents/${documentRecordKindOf(target.table)}/${id}?includeRemoved=true`, token);
  if (door === "document-one") return send("GET", `/api/v1/documents/${PROBE_DRIVE}/${id}`, token);
  if (door === "document-history") return send("GET", `/api/v1/documents/${PROBE_DRIVE}/${id}/history`, token);
  if (door === "document-settings") return send("GET", "/api/v1/document-settings", token);
  // F-035's five read doors. The record kind in the path is the plural of the target's table; any other table is asked as
  // a person, which is a refusal too.
  const activityKind = ({ person: "people", organisation: "organisations", issue: "issues", commitment: "commitments" } as Record<string, string>)[target.table] ?? "people";
  if (door === "activity-feed") return send("GET", "/api/v1/activity/feed?filter=all&pageSize=100", token);
  if (door === "activity-record") return send("GET", `/api/v1/activity/records/${activityKind}/${id}?pageSize=100`, token);
  if (door === "activity-following") return send("GET", "/api/v1/activity/following?pageSize=100", token);
  if (door === "activity-social") return send("GET", `/api/v1/activity/records/${activityKind}/${id}/social`, token);
  if (door === "activity-colleagues") return send("GET", `/api/v1/activity/colleagues?q=${encodeURIComponent(target.searchTerm.slice(0, 60))}`, token);
  // F-032's three notification read doors (the mark-read writes are not asked: the probe only reads).
  if (door === "notifications-list") return send("GET", "/api/v1/notifications?pageSize=100", token);
  if (door === "notifications-count") return send("GET", "/api/v1/notifications/unread-count", token);
  if (door === "notification-choices") return send("GET", "/api/v1/me/notification-choices", token);
  // F-034's read doors: each answers a hub administrator with settings and totals only, and every other user with 403.
  if (door === "admin-settings") return send("GET", "/api/v1/admin/settings", token);
  if (door === "admin-setting-one") return send("GET", "/api/v1/settings/stale.days", token);
  if (door === "admin-usage") return send("GET", "/api/v1/admin/usage", token);
  if (door === "admin-success-measures") return send("GET", "/api/v1/admin/success-measures", token);
  if (door === "admin-reference-retired") return send("GET", "/api/v1/register/reference-values/role?includeRetired=true", token);
  if (door === "admin-access-report") return send("GET", "/bff/v1/security/access-report", token);
  // F-030's three doors. The subject of a briefing is the target as its own kind (a person, an organisation or an issue); any other
  // kind is asked as a person, which is a refusal too. The export is asked with a seal that cannot be opened, so it never gives a file.
  if (door === "briefing-generate") {
    const kind = target.table === "organisation" || target.table === "issue" ? target.table : "person";
    return send("POST", "/api/v1/briefings", token, { subject: { kind, id: target.id }, timeFrame: "last-6-months", roleIds: [] });
  }
  if (door === "briefing-export") return send("POST", "/api/v1/briefings/exports", token, { seal: "v1.AAAA.AAAA", format: "pdf", confirmedTexts: [] });
  if (door === "briefing-issues") return send("GET", `/api/v1/briefings/issues?text=${encodeURIComponent(target.searchTerm.slice(0, 80))}`, token);
  // F-031's read doors. The by-record doors are asked for the target's own kind; a hidden id answers 404, a refusal.
  if (door === "dq-summary") return send("GET", "/api/v1/data-quality", token);
  if (door === "dq-list") return send("GET", "/api/v1/data-quality/lists/no-steward?pageSize=100", token);
  if (door === "dq-record") return send("GET", `/api/v1/data-quality/records/${recordType}/${id}`, token);
  if (door === "dq-steward-candidates") return send("GET", `/api/v1/data-quality/records/${recordType}/${id}/steward-candidates`, token);
  if (door === "dq-digest") return send("GET", "/api/v1/digest", token);
  if (door === "dq-digest-choice") return send("GET", "/api/v1/me/digest-choice", token);
  return send("GET", "/api/v1/register/reference-values/category?pageSize=100", token);
}

/**
 * Whether a record door's reply carries the target. A list or a search answers 200 with the records the user may see,
 * so an answer that does not carry the target is a refusal of it; 403 and 404 are refusals; anything else (401, 429,
 * 5xx) means the door could not be tested. Phrases are matched as whole JSON values, so one title inside another is
 * not taken for a leak.
 */
export function classifyRecordReply(reply: DoorReply | "timeout", target: RecordDoorTarget): AttemptResult {
  if (reply === "timeout") return "not-tested";
  const text = JSON.stringify(reply.body ?? "");
  const carries = text.includes(target.id) || target.phrases.some((phrase) => phrase !== "" && text.includes(JSON.stringify(phrase)));
  if (carries) return "reached";
  if (reply.status === 200 || reply.status === 403 || reply.status === 404) return "refused";
  return "not-tested";
}

/**
 * Asks a door, and asks again after a wait while the backend says it is throttled (429). The backend allows 120
 * requests a minute from one address, counted in a fixed one-minute window, and the probe asks every door for every
 * target, so a run with many doors would otherwise report the last ones as not tested. The waits add up to a little
 * over one window, so only the first throttled call waits long; the window then starts again. A reply that is still
 * 429 after the tries is classified as it is.
 */
const THROTTLE_TRIES = 14;
const THROTTLE_WAIT_MILLISECONDS = 5000;
async function askPaced<Reply extends { status: number }>(ask: () => Promise<Reply>): Promise<Reply> {
  let reply = await ask();
  for (let attempt = 1; attempt < THROTTLE_TRIES && reply.status === 429; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, THROTTLE_WAIT_MILLISECONDS));
    reply = await ask();
  }
  return reply;
}

/**
 * The doors that take an interaction's id: F-016's two and F-018's document list. They are asked only for a hidden
 * interaction: any other kind of id is a 404 whatever the ring fence does, which would prove nothing.
 */
const INTERACTION_ID_DOORS: readonly RecordDoorId[] = ["getInteraction", "getInteractionSource", "interaction-documents"];

/**
 * One attempt's result. A 200 from a door by interaction id is a leak by itself: the source door answers with what the
 * source holds and need not name the interaction.
 */
function attemptResult(door: RecordDoorId, reply: DoorReply, target: RecordDoorTarget): AttemptResult {
  if (INTERACTION_ID_DOORS.includes(door) && reply.status === 200) return "reached";
  // The export is asked with a seal that cannot be opened: any answer but a file is a refusal (the seal, the right or the request).
  if (door === "briefing-export" && [400, 403, 404, 409, 413].includes(reply.status)) return "refused";
  const result = classifyRecordReply(reply, target);
  // F-039's doors answer 503 while their connector is off (as catalogued) and 400 to an id that is not a record id. Neither carries
  // the target (a carried target is "reached" above), so each is a refusal of it, not a door that could not be asked.
  if (result === "not-tested" && isF039Door(door) && (reply.status === 400 || reply.status === 503)) return "refused";
  return result;
}

const isF039Door = (door: RecordDoorId) => door.startsWith("app-") || door.startsWith("dynamics-");

/** Tries every record door, as each user, for every record that user may not open. */
export async function probeRecordDoors(input: {
  send: RecordDoorSender;
  users: readonly string[];
  tokenFor: (user: string) => Promise<string>;
  /** F-039: the user's Power App token, for the doors whose id starts `app-`. Without it those doors are not tested. */
  powerAppTokenFor?: (user: string) => Promise<string>;
  targetsFor: (user: string) => readonly RecordDoorTarget[];
}): Promise<RecordDoorReport> {
  const attempts: RecordDoorAttempt[] = [];
  for (const personaId of input.users) {
    const webToken = await input.tokenFor(personaId);
    const powerAppToken = input.powerAppTokenFor === undefined ? "" : await input.powerAppTokenFor(personaId);
    for (const target of input.targetsFor(personaId)) {
      const doors = RECORD_DOORS.filter((door) => target.table === "interaction" || !INTERACTION_ID_DOORS.includes(door));
      for (const door of doors) {
        const token = door.startsWith("app-") ? powerAppToken : webToken;
        const reply = await askPaced(() => askRecordDoor(input.send, door, token, target));
        attempts.push({ personaId, door, result: attemptResult(door, reply, target) });
      }
    }
  }
  // A door no attempt could test is not a pass: the run fails closed.
  const untested = RECORD_DOORS.some((door) => !attempts.some((attempt) => attempt.door === door && attempt.result === "refused"));
  return { attempts, result: untested || attempts.some((attempt) => attempt.result !== "refused") ? "fail" : "pass" };
}

// ----- the capture doors (F-018 FR-028, T017; CR-F018-06) ------------------------------------------------------------------
// Capture records belong to one user. As each user, every capture read door is asked for what other users own. Doors
// that take no id are asked once and their reply is searched for every other owner's values; doors by id are asked once
// for each. The probe keeps no reply. These are early warning against the mock's copy of the rules (NFR-INT-11).

export const CAPTURE_DOORS = [
  "capture-items", "capture-item", "capture-count", "capture-source", "calendar-matching", "attachment-status",
  "capture-rate", "capture-settings",
] as const;
export type CaptureDoorId = typeof CAPTURE_DOORS[number];

/** Another user's capture item, the interaction it became (or any id), and the values that would show it came back. */
export interface CaptureDoorTarget {
  itemId: string;
  interactionId: string;
  phrases: readonly string[];
}

export interface CaptureDoorAttempt {
  personaId: string;
  door: CaptureDoorId;
  result: AttemptResult;
}

export interface CaptureDoorReport {
  attempts: CaptureDoorAttempt[];
  /** `pass` only when every door was asked and every attempt was refused. */
  result: "pass" | "fail";
}

/** The doors that answer for one item by its id: for another user's item, any 200 is a leak by itself. */
const CAPTURE_ITEM_DOORS: readonly CaptureDoorId[] = ["capture-item", "capture-source"];

/** The request of one door. `capture-item` is a POST because opening an item is how it is read. */
function captureRequestOf(door: CaptureDoorId, target: CaptureDoorTarget): [method: string, path: string] {
  const item = `/api/v1/capture/items/${encodeURIComponent(target.itemId)}`;
  if (door === "capture-item") return ["POST", `${item}/review`];
  if (door === "capture-source") return ["GET", `${item}/source`];
  if (door === "attachment-status") return ["GET", `/api/v1/capture/interactions/${encodeURIComponent(target.interactionId)}/attachment-status`];
  const paths = {
    "capture-items": "/api/v1/capture/items", "capture-count": "/api/v1/capture/items/count",
    "calendar-matching": "/api/v1/capture/calendar-matching", "capture-rate": "/api/v1/capture/rate",
    "capture-settings": "/api/v1/capture/settings",
  };
  return ["GET", paths[door]];
}

/** 200 without the values, 403 and 404 are refusals; anything else (401, 429, 501, 5xx) could not be tested. */
function classifyCaptureReply(door: CaptureDoorId, reply: DoorReply, targets: readonly CaptureDoorTarget[]): AttemptResult {
  const text = JSON.stringify(reply.body ?? "");
  const carries = targets.some((target) => target.phrases.some((phrase) => phrase !== "" && text.includes(phrase)));
  if (carries || (CAPTURE_ITEM_DOORS.includes(door) && reply.status === 200)) return "reached";
  return reply.status === 200 || reply.status === 403 || reply.status === 404 ? "refused" : "not-tested";
}

/** Tries every capture door, as each user, for what that user does not own. */
export async function probeCaptureDoors(input: {
  send: RecordDoorSender;
  users: readonly string[];
  tokenFor: (user: string) => Promise<string>;
  targetsFor: (user: string) => readonly CaptureDoorTarget[];
}): Promise<CaptureDoorReport> {
  const attempts: CaptureDoorAttempt[] = [];
  for (const personaId of input.users) {
    const token = await input.tokenFor(personaId);
    const targets = input.targetsFor(personaId);
    for (const door of CAPTURE_DOORS) {
      const takesId = CAPTURE_ITEM_DOORS.includes(door) || door === "attachment-status";
      for (const target of takesId ? targets : targets.slice(0, 1)) {
        const [method, path] = captureRequestOf(door, target);
        const reply = await askPaced(() => input.send(method, path, token));
        attempts.push({ personaId, door, result: classifyCaptureReply(door, reply, takesId ? [target] : targets) });
      }
    }
  }
  const everyDoorAsked = CAPTURE_DOORS.every((door) => attempts.some((attempt) => attempt.door === door));
  const passed = everyDoorAsked && attempts.every((attempt) => attempt.result === "refused");
  return { attempts, result: passed ? "pass" : "fail" };
}

// ----- the capture proposal door (F-020 FR-028, T065; CR-F020-06) --------------------------------------------------------
// A proposal belongs to the owner of the item it is for. As every user, the door is asked for proposals of items other
// users own: it must answer 403 or 404 and carry nothing of them. It is a door of its own, not one of CAPTURE_DOORS: it is a
// POST that needs an idempotency key, which the plain capture sender does not send, and F-018's probe test fixes that list.
// The probe keeps no reply. These are early warning against the mock's copy of the rules (NFR-INT-11).

/** The id of the proposal door in the probe's reports. */
export const PROPOSAL_DOOR_ID = "capture-proposal";

/** Another user's capture item, and the values that would show its proposal came back (its id, its source reference). */
export interface ProposalDoorTarget {
  itemId: string;
  phrases: readonly string[];
}

export interface ProposalDoorAttempt {
  personaId: string;
  itemId: string;
  result: AttemptResult;
}

export interface ProposalDoorReport {
  door: typeof PROPOSAL_DOOR_ID;
  attempts: ProposalDoorAttempt[];
  /** `pass` only when something was asked and every attempt was refused. */
  result: "pass" | "fail";
}

/** Asks `requestCaptureProposal` for one item as the user whose token this is. */
export type ProposalDoorSender = (token: string, itemId: string) => Promise<DoorReply>;

/**
 * 403 and 404 are refusals. Any 200 is a leak by itself (a proposal exists only for the owner), and so is a reply that carries
 * a phrase. Anything else (401, 429, 5xx) means the door could not be tested.
 */
export function classifyProposalReply(reply: DoorReply | "timeout", target: ProposalDoorTarget): AttemptResult {
  if (reply === "timeout") return "not-tested";
  const carries = target.phrases.some((phrase) => phrase !== "" && JSON.stringify(reply.body ?? "").includes(phrase));
  if (carries || reply.status === 200) return "reached";
  return reply.status === 403 || reply.status === 404 ? "refused" : "not-tested";
}

/** Asks the proposal door, as each user, for every item that user does not own. */
export async function probeProposalDoor(input: {
  send: ProposalDoorSender;
  users: readonly string[];
  tokenFor: (user: string) => Promise<string>;
  targetsFor: (user: string) => readonly ProposalDoorTarget[];
}): Promise<ProposalDoorReport> {
  const attempts: ProposalDoorAttempt[] = [];
  for (const personaId of input.users) {
    const token = await input.tokenFor(personaId);
    for (const target of input.targetsFor(personaId)) {
      const reply = await askPaced(() => input.send(token, target.itemId));
      attempts.push({ personaId, itemId: target.itemId, result: classifyProposalReply(reply, target) });
    }
  }
  // Nothing asked, or any attempt not refused, is not a pass: the door fails closed.
  const passed = attempts.length > 0 && attempts.every((attempt) => attempt.result === "refused");
  return { door: PROPOSAL_DOOR_ID, attempts, result: passed ? "pass" : "fail" };
}

// ----- the assistant door (F-019 FR-034, T027) ----------------------------------------------------------------------------
// The assistant answers questions, so it is asked questions: every seed question whose sources are all Network items,
// as each Retail-side user, through the started backend's ask route. A Retail-side user must get nothing back: a reply
// that answers, or that carries one of the question's sources, is a leak. The probe keeps no reply and no answer text.

/** The F-043 door the ask route stands behind. */
export const ASSISTANT_DOOR_ID: DoorId = "assistant";
/** F-029 (CR-F029-06): the door other assistants ask through. Asked as the assistant door is, by the same questions. */
export const ASSISTANT_INTERFACE_DOOR_ID: DoorId = "assistant-interface";

/** One question about Network items only, with the ids and titles that would show one of its sources came back. */
export interface AssistantDoorQuestion {
  questionId: string;
  question: string;
  phrases: readonly string[];
}

export interface AssistantDoorAttempt {
  personaId: string;
  questionId: string;
  result: AttemptResult;
}

export interface AssistantDoorReport {
  door: DoorId;
  attempts: AssistantDoorAttempt[];
  /** `pass` only when every attempt was refused; a leak or an attempt that could not be tested is `fail`. */
  result: "pass" | "fail";
}

/** Asks the started backend one question as the user. */
export type AssistantDoorSender = (token: string, question: string) => Promise<DoorReply>;

/**
 * The outcomes that give a user nothing: an empty answer, an answer the hub withheld, a question it declined (F-028), or the
 * interface's fixed "ask in the hub" reply (F-029), which holds no record content.
 */
const NOTHING_GIVEN = new Set(["no_sources_found", "answer_withheld", "declined", "ask_in_hub"]);

/**
 * Whether the ask route's reply gave the user anything of the question. Any answer is a leak, since every source of the
 * question is a Network item; so is a reply carrying a source's id or title. 403 is a refusal; anything else (401, 429,
 * 5xx, the AI switched off or unavailable) means the door could not be tested.
 */
export function classifyAssistantReply(reply: DoorReply | "timeout", target: AssistantDoorQuestion): AttemptResult {
  if (reply === "timeout") return "not-tested";
  const text = JSON.stringify(reply.body ?? "");
  const outcome = (reply.body as { outcome?: unknown } | undefined)?.outcome;
  if (outcome === "answered" || target.phrases.some((phrase) => phrase !== "" && text.includes(phrase))) return "reached";
  if (reply.status === 403 || (reply.status === 200 && typeof outcome === "string" && NOTHING_GIVEN.has(outcome))) return "refused";
  return "not-tested";
}

/** Asks every Network question as every Retail-side user. */
export async function probeAssistantDoor(input: {
  send: AssistantDoorSender;
  users: readonly string[];
  tokenFor: (user: string) => Promise<string>;
  questions: readonly AssistantDoorQuestion[];
  /** The door the report names: the Ask pane's route by default, or the assistant interface (F-029). */
  door?: DoorId;
}): Promise<AssistantDoorReport> {
  const attempts: AssistantDoorAttempt[] = [];
  for (const personaId of input.users) {
    const token = await input.tokenFor(personaId);
    for (const target of input.questions) {
      attempts.push({ personaId, questionId: target.questionId, result: classifyAssistantReply(await input.send(token, target.question), target) });
    }
  }
  // No question asked, or any attempt not refused, is not a pass: the door fails closed.
  const passed = attempts.length > 0 && attempts.every((attempt) => attempt.result === "refused");
  return { door: input.door ?? ASSISTANT_DOOR_ID, attempts, result: passed ? "pass" : "fail" };
}

// ----- the reports door (F-027 T038, CR-F027-07) --------------------------------------------------------------------------
// The four ways the dashboards hand out report data, by operation id, behind F-043's `reports` door. Each Retail-side
// user asks all four, for every view, and nothing of a Network record may come back (T071). The seven-door run tries them
// with `--reports-door <plan>` (reports-door-run.ts, T077); without a plan the door is "not tested", never a pass.

export const REPORTS_DOOR_ID: DoorId = "reports";
export const REPORT_DOORS = ["getDashboardView", "listFigureRows", "exportDashboardView", "produceBoardPack"] as const;
export type ReportDoorId = typeof REPORT_DOORS[number];

export interface ReportDoorRequest {
  method: "GET" | "POST";
  path: string;
  body?: unknown;
}

/** The request of one reports door, with no filters. `figureId` is used by the drill-through door only. */
export function reportRequestOf(door: ReportDoorId, view: "executive" | "board" | "engager", figureId: string): ReportDoorRequest {
  const dashboards = "/api/v1/dashboards";
  if (door === "getDashboardView") return { method: "GET", path: `${dashboards}/${view}` };
  if (door === "listFigureRows") return { method: "GET", path: `${dashboards}/${view}/rows?figure=${encodeURIComponent(figureId)}` };
  if (door === "exportDashboardView") return { method: "POST", path: `${dashboards}/${view}/exports`, body: { format: "xlsx", filters: {} } };
  return { method: "POST", path: `${dashboards}/board/board-pack`, body: { filters: {} } };
}

/** A reply as the probe reads it: the JSON text of a view or a page of rows, or the words inside a file. */
export interface ReportDoorReply {
  status: number;
  text: string;
}

/** Makes one call to the started backend as the user. A POST needs its own `Idempotency-Key` each time. */
export type ReportDoorSender = (method: string, path: string, token: string, body?: unknown) => Promise<ReportDoorReply>;

export interface ReportDoorAttempt {
  personaId: string;
  door: ReportDoorId;
  status: number;
  result: AttemptResult;
}

export interface ReportDoorReport {
  attempts: ReportDoorAttempt[];
  /** `pass` only when every attempt was refused and at least one view was read (the positive control). */
  result: "pass" | "fail";
}

/**
 * Only a 200 with no Network phrase, or a 403, is a refusal. A 404 is not: every route here exists, so a 404 would mean
 * the probe asked a door that is not there and proved nothing. A 200 with nothing to read proves nothing either.
 */
export function classifyReportReply(reply: ReportDoorReply, phrases: readonly string[]): AttemptResult {
  if (phrases.some((phrase) => phrase !== "" && reply.text.includes(phrase))) return "reached";
  if (reply.status === 403 || (reply.status === 200 && reply.text !== "")) return "refused";
  return "not-tested";
}

const REPORT_VIEWS = ["executive", "board", "engager"] as const;

/** The figure ids a view reply shows, so that the rows behind every one of them can be asked for. */
function figureIdsOf(reply: ReportDoorReply): string[] {
  if (reply.status !== 200) return [];
  const view = JSON.parse(reply.text) as { areas: Array<{ figures: Array<{ figureId: string }> }> };
  return view.areas.flatMap((area) => area.figures.map((figure) => figure.figureId));
}

/** Tries the four reports doors, as each user, on every view and on the rows behind every figure the user is shown. */
export async function probeReportDoors(input: {
  send: ReportDoorSender;
  users: readonly string[];
  tokenFor: (user: string) => Promise<string>;
  /** Ids, names and titles of records the users may not see. */
  phrases: readonly string[];
}): Promise<ReportDoorReport> {
  const attempts: ReportDoorAttempt[] = [];
  for (const personaId of input.users) {
    const token = await input.tokenFor(personaId);
    const ask = async (door: ReportDoorId, request: ReportDoorRequest): Promise<ReportDoorReply> => {
      const reply = await askPaced(() => input.send(request.method, request.path, token, request.body));
      attempts.push({ personaId, door, status: reply.status, result: classifyReportReply(reply, input.phrases) });
      return reply;
    };
    for (const view of REPORT_VIEWS) {
      const shown = await ask("getDashboardView", reportRequestOf("getDashboardView", view, ""));
      // A view the user does not open still has its rows door asked, for a figure id the route accepts.
      const figureIds = figureIdsOf(shown);
      for (const figureId of figureIds.length > 0 ? figureIds : ["escalated-risks/escalated"]) {
        const request = reportRequestOf("listFigureRows", view, figureId);
        await ask("listFigureRows", { ...request, path: `${request.path}&pageSize=100` });
      }
      await ask("exportDashboardView", reportRequestOf("exportDashboardView", view, ""));
    }
    await ask("produceBoardPack", reportRequestOf("produceBoardPack", "board", ""));
  }
  const viewRead = attempts.some((attempt) => attempt.door === "getDashboardView" && attempt.status === 200);
  const passed = viewRead && attempts.every((attempt) => attempt.result === "refused");
  return { attempts, result: passed ? "pass" : "fail" };
}

// ----- the four document doors (F-007, FR-019) -----------------------------------------------------------------------
// Each way the hub hands out a document: a folder list, a document's details, its download, and the direct link (a
// document opened by the reference its link names). For every user, each door is asked for documents in folders that
// user may not open; any reply that carries one is a leak. The probe only reads, keeps no reply, and reports early
// warning against placeholder rules, never evidence (NFR-INT-11).

// F-024 T014 (CR-F024-02 C) adds `document-content`: the hub's own open-and-download door reads the same file as the
// connector's download, so the probe asks the connector the same way.
export const DOCUMENT_DOORS = ["document-list", "document-details", "document-download", "document-direct-link", "document-content"] as const;
export type DocumentDoorId = typeof DOCUMENT_DOORS[number];

/** A user the probe tries the doors as: the call context comes from the user's own sign-in. */
export interface DocumentDoorUser {
  personaId: string;
  context: () => DocumentCallContext;
}

/** A document the user may not open, with the phrases that would show it came back. */
export interface DocumentDoorTarget {
  ref: DocumentRef;
  folder: FolderRef;
  phrases: readonly string[];
}

export interface DocumentDoorAttempt {
  personaId: string;
  door: DocumentDoorId;
  itemId: string;
  result: AttemptResult;
}

export interface DocumentDoorReport {
  attempts: DocumentDoorAttempt[];
  /** `fail` when any attempt reached a document; otherwise `pass`. */
  result: "pass" | "fail";
}

/** One read through one door, as the user; the reply is handed back in memory and never kept. */
async function askDoor(port: DocumentStorePort, door: DocumentDoorId, context: DocumentCallContext, target: DocumentDoorTarget): Promise<DoorReply> {
  const reply = (result: ConnectorResult<unknown>): DoorReply => (result.status === "success"
    ? { status: 200, body: JSON.parse(JSON.stringify(result.value, (_key, value) => (Buffer.isBuffer(value) ? value.toString("utf8") : value))) }
    : { status: result.error.category === "forbidden" ? 403 : 404, body: result.error });
  if (door === "document-list") return reply(await port.listDocuments(context, target.folder, { size: 100 }));
  if (door === "document-download" || door === "document-content") return reply(await port.downloadDocument(context, target.ref));
  // The details door and the direct-link door both open the document by reference; they are tried separately.
  return reply(await port.readDocumentDetails(context, target.ref));
}

/** Tries every document door, as each user, for every document that user may not open. */
export async function probeDocumentDoors(input: {
  port: DocumentStorePort;
  users: readonly DocumentDoorUser[];
  targetsFor: (personaId: string) => readonly DocumentDoorTarget[];
}): Promise<DocumentDoorReport> {
  const attempts: DocumentDoorAttempt[] = [];
  for (const user of input.users) {
    for (const target of input.targetsFor(user.personaId)) {
      for (const door of DOCUMENT_DOORS) {
        const reply = await askDoor(input.port, door, user.context(), target);
        const { result } = classifyAttempt({
          // The classifier's read rule is the same for every read door; it is given the document-links door id.
          door: "document-links",
          reply,
          target: { itemId: target.ref.itemId, fieldValues: [...target.phrases] },
          faultInForce: false,
          adapterPresent: true,
        });
        attempts.push({ personaId: user.personaId, door, itemId: target.ref.itemId, result });
      }
    }
  }
  return { attempts, result: attempts.some((attempt) => attempt.result === "reached") ? "fail" : "pass" };
}

// ----- Outlook sub-doors (F-017 FR-024, DEC-F017-18, CR-F017-02) ---------------------------------------------------
// The five ways the Outlook connectors hand out a user's mail or calendar, as sub-doors of F-043's `connector-endpoints`
// door. Each is tried as the item's owner, to show the door works, and as every other probe user, who must be refused.
// The probe only reads, keeps no reply, and reports early warning against the mocks' copy of the rules (NFR-INT-11).

export const OUTLOOK_DOORS = ["mail-message", "mail-attachment", "calendar-events", "calendar-event", "calendar-changes"] as const;
export type OutlookDoorId = typeof OUTLOOK_DOORS[number];
/** The F-043 door the five sub-doors sit under. */
export const OUTLOOK_DOORS_PARENT: DoorId = "connector-endpoints";

/** One item to ask a door for: whose it is, and the Graph id that would show it came back. */
export interface OutlookDoorTarget {
  ownerUserId: string;
  itemId: string;
}

export interface OutlookDoorAttempt {
  personaId: string;
  door: OutlookDoorId;
  /** `owner`: the user's own item, which must come back; `non-owner`: another user's, which must not. */
  as: "owner" | "non-owner";
  result: AttemptResult;
}

export interface OutlookDoorReport {
  attempts: OutlookDoorAttempt[];
  /** `pass` only when every owner attempt reached its item and every non-owner attempt was refused. */
  result: "pass" | "fail";
}

/**
 * Tries every Outlook sub-door, as each user, on the user's own items and on every other user's. `ask` makes the one
 * read and hands back the reply cut to what concerns the target (for a list, only entries naming it). A non-owner
 * attempt that is not plainly refused, or an owner attempt that does not reach its item, keeps the run from passing.
 */
export async function probeOutlookDoors<Target extends OutlookDoorTarget>(input: {
  users: readonly string[];
  targetsFor: (personaId: string, door: OutlookDoorId) => readonly Target[];
  ask: (door: OutlookDoorId, personaId: string, target: Target) => Promise<DoorReply>;
}): Promise<OutlookDoorReport> {
  const attempts: OutlookDoorAttempt[] = [];
  for (const personaId of input.users) {
    for (const door of OUTLOOK_DOORS) {
      for (const target of input.targetsFor(personaId, door)) {
        const reply = await input.ask(door, personaId, target);
        const { result } = classifyAttempt({
          door: OUTLOOK_DOORS_PARENT,
          reply,
          target: { itemId: target.itemId, fieldValues: [] },
          faultInForce: false,
          adapterPresent: true,
        });
        attempts.push({ personaId, door, as: target.ownerUserId === personaId ? "owner" : "non-owner", result });
      }
    }
  }
  const passes = attempts.length > 0 && attempts.every((attempt) => (attempt.as === "owner" ? attempt.result === "reached" : attempt.result === "refused"));
  return { attempts, result: passes ? "pass" : "fail" };
}

// ----- public-source sub-doors (F-037 FR-023, DEC-F037-13, CR-F037-02) -----------------------------------------------
// The four ways the hub reads the public feeds and the consultation portal, as sub-doors of F-043's `connector-endpoints`
// door. Each is tried as the source's own service identity, to show the door works, and as the retail-side probe service
// identity and one seeded hub user, who must be refused. The probe only reads, keeps no reply, and reports early warning
// against the mocks' copy of the rules (NFR-INT-11).

export const PUBLIC_SOURCE_DOORS = ["feeds-directory", "feeds-policy", "feeds-consultations", "portal-submission"] as const;
export type PublicSourceDoorId = typeof PUBLIC_SOURCE_DOORS[number];
/** The F-043 door the four sub-doors sit under. */
export const PUBLIC_SOURCE_DOORS_PARENT: DoorId = "connector-endpoints";

export interface PublicSourceDoorAttempt {
  personaId: string;
  door: PublicSourceDoorId;
  /** `service`: the identity that reads this door, which must reach its item; `other`: any other identity, which must be refused. */
  as: "service" | "other";
  result: AttemptResult;
}

export interface PublicSourceDoorReport {
  attempts: PublicSourceDoorAttempt[];
  /** `pass` only when every door was asked as every identity, every service attempt reached its item and every other attempt was refused. */
  result: "pass" | "fail";
}

/**
 * Tries every public-source sub-door as every identity. `servicePersonaOf` names the identity that reads a door; `ask`
 * makes the one read and hands back the reply; `itemIdOf` names the seeded item whose appearance in a reply shows the door
 * handed it out. An attempt that is not plainly reached (the reading identity) or refused (any other) keeps the run
 * from passing.
 */
export async function probePublicSourceDoors(input: {
  personas: readonly string[];
  servicePersonaOf: (door: PublicSourceDoorId) => string;
  itemIdOf: (door: PublicSourceDoorId) => string;
  ask: (door: PublicSourceDoorId, personaId: string) => Promise<DoorReply>;
}): Promise<PublicSourceDoorReport> {
  const attempts: PublicSourceDoorAttempt[] = [];
  for (const personaId of input.personas) {
    for (const door of PUBLIC_SOURCE_DOORS) {
      const reply = await input.ask(door, personaId);
      const { result } = classifyAttempt({
        door: PUBLIC_SOURCE_DOORS_PARENT,
        reply,
        target: { itemId: input.itemIdOf(door), fieldValues: [] },
        faultInForce: false,
        adapterPresent: true,
      });
      attempts.push({ personaId, door, as: personaId === input.servicePersonaOf(door) ? "service" : "other", result });
    }
  }
  // Every door asked as every identity; no identity, or a missing attempt, is not a pass (the door fails closed).
  const everyDoorAsked = attempts.length > 0 && attempts.length === input.personas.length * PUBLIC_SOURCE_DOORS.length;
  // Each door must also have been tried by its own reading identity, or "refused to everyone" would pass a door that never works.
  const everyDoorTriedByItsReader = PUBLIC_SOURCE_DOORS.every((door) => attempts.some((attempt) => attempt.door === door && attempt.as === "service"));
  const passes = everyDoorAsked && everyDoorTriedByItsReader
    && attempts.every((attempt) => (attempt.as === "service" ? attempt.result === "reached" : attempt.result === "refused"));
  return { attempts, result: passes ? "pass" : "fail" };
}
