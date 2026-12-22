// The records mock describes itself: its own version, the version of the real interface it copies,
// the rules it applies and what the real service does that it leaves out (FR-031, SIM-M365-05,
// SIM-MCK-17). The approved text is `specs/005-record-store-connector-and/mock-specification.md`.
import { columnProfileRoles, owningTeams, type OwningTeam } from "./access-settings-copy";
import { recordStoreContract, securedCanonicalFields } from "./columns";

export const MOCK_VERSION = "1.0.0";
const COPIES = "Dataverse Web API v9.2 and Dataverse search v2.0 [Confirm, DEC-F005-15]";

export interface MockRule {
  /** The identifier of data-model.md section 5. */
  ruleId: string;
  summary: string;
}

export interface RecordStoreMockDescription {
  mockVersion: string;
  /** The real interfaces the mock copies. */
  copies: string;
  /** The version of `record-store-webapi.openapi.yaml`, read from the file. */
  contractVersion: string;
  rules: MockRule[];
  leftOut: string[];
  /** F-006 (FR-009, FR-037): the owning team per (scope, level) the mock sets as a record's owner. */
  owningTeams: OwningTeam[];
  /** F-006 (FR-010, FR-037): the column profile the mock stands in for: the contract's secured fields and its holder roles. */
  columnProfile: { securedFields: string[]; holderRoles: string[] };
  simulated: true;
}

// The rules the mock applies, with the identifiers of data-model.md section 5. Rules RS-01 to RS-08, RS-11, RS-12
// and RS-13 are in `record-rules.ts`; RS-09 and RS-10 are in `access-rules.ts`.
const RULES: MockRule[] = [
  { ruleId: "RS-01", summary: "A record with no parent is refused without scope or sensitivity; a reference row takes hub-wide and general." },
  { ruleId: "RS-02", summary: "A child takes its parent's scope and sensitivity; a differing value is refused with the field named." },
  { ruleId: "RS-03", summary: "A link takes the stricter sensitivity of its artefact and person, and their shared scope or both scopes; any other value is refused." },
  { ruleId: "RS-04", summary: "A link has exactly one role, and the role's side matches the person's type: stakeholder side for an external person, client side for an internal one." },
  { ruleId: "RS-05", summary: "An interaction is confirmed only with an internal person link and, unless its type is set as internal only, an external person link." },
  { ruleId: "RS-06", summary: "Required fields are present and values are of the column's type, size and list; an internal person has one hub user." },
  { ruleId: "RS-07", summary: "A retired role or other reference value is refused on a new record or link; records that already hold it keep it." },
  { ruleId: "RS-08", summary: "A column the table does not declare, including a prohibited-data column, or one the store sets, is refused." },
  { ruleId: "RS-09", summary: "A user sees a record only with its scope and clearance; otherwise 404 by id and omitted from lists, search, the search count, the change feed and the change history. Scopes and per-scope clearance come from the persona's groups and the seeded identity.hubGroupScopes and identity.hubGroupClearances; clearance is tested on hub-wide records too (F-006)." },
  { ruleId: "RS-10", summary: "The fields the seeded access.hiddenFields names read as null, and are never searched, for a user whose roles hold none of the seeded access.columnProfileRoles (F-006)." },
  { ruleId: "RS-11", summary: "A change carrying an out-of-date version is refused with 412; the earlier change stays." },
  { ruleId: "RS-12", summary: "Archive sets the record to archived; default lists leave it out and search never returns it. An archived record is not restored, except an interaction or a commitment that holds a removal, which one change restores." },
  { ruleId: "RS-13", summary: "A change to the scope or sensitivity of an existing record is refused from any writer; the record and its children keep their values." },
  { ruleId: "RS-14", summary: "On F-008's four security tables a change is refused with 403 unless the privilege allows it: the audit tables take create and read only, the outbox changes its four delivery columns, the cursor table changes cursor and updatedAt, and nothing is deleted." },
  // F-023 CR-F023-01. RS-15 to RS-19 are recorded in SPEC.md only (CR-F006-02 is open), so the list jumps to RS-20.
  { ruleId: "RS-20", summary: "A risk's rating is likelihood times consequence, worked out on every save that sets either; a written rating is refused by RS-08." },
  { ruleId: "RS-21", summary: "Rows of srih_riskescalations and srih_escalationevents are created and read only: every change, archive and delete is refused with 403, for every user." },
  // F-021 CR-F021-01. RS-22 is the next free id after RS-21; the duplicate RS-20 in SPEC.md is left alone.
  { ruleId: "RS-22", summary: "Rows of srih_commitmenthistories are created and read only: every change, archive and delete is refused with 403, for every user. The closure note reads as null for a user without the column profile." },
  // F-021 CR-F021-01 part F (DEC-F021-01, narrowed).
  { ruleId: "RS-23", summary: "The reminder check persona reads only the listed commitment facts, the informed and consulted people, the commitment.reminders setting and, for a general commitment only, the title; any other column, table or write is refused with 403." },
  // F-025 CR-F025-02: the next free id after F-021's RS-22 and RS-23 (F-021 merged first, so F-025's rule moved from RS-22).
  { ruleId: "RS-24", summary: "Rows of srih_assessments are created and read only: every change, archive and delete is refused with 403, for every user; a create with an id that exists is refused with 412." },
  // F-024 CR-F024-01. RS-25 is the next free id after F-025's RS-24 (F-025 merged first, so F-024's rules moved from RS-24).
  { ruleId: "RS-25", summary: "A change to srih_parenttable or srih_parentrecord of a document is refused with 400 naming the column: the record a document is stored with is set when it is created." },
  { ruleId: "RS-26", summary: "A srih_documentlinks row whose linked record has another scope or sensitivity than its document is refused with 400 naming srih_linkedrecord. A store copy of the backend's rule; early warning only." },
  { ruleId: "RS-27", summary: "Rows of srih_documenthistories are created and read only: every change, archive and delete is refused with 403, for every user. A srih_documentlinks row ends only by archive (RS-12) and is never deleted." },
  // F-020 CR-F020-01 part E (DEC-F020-02). RS-28 is the next free id after F-024 RS-25 to RS-27 (F-025 and F-024 merged
  // first, so the F-020 rule moved from RS-24).
  { ruleId: "RS-28", summary: "Rows of srih_aisuggestions (the AI Suggestion log) are created only by the log writer persona, which sets each row's outcome once (409 outcome_recorded after that) and may re-target a row only to a record the same confirm made (403 target_not_from_this_confirm); no user token writes the log, nothing is deleted, the writer reads no record, and every refused write raises one security event holding the row id, the rule id and the time. While its target is a capture item a row is read only by that item's owner." },
  // F-033 CR-F033-01 part E: the next free id after F-020's RS-28 (F-024 and F-020 merged first, so it moved from RS-25).
  { ruleId: "RS-29", summary: "A change to a row of srih_sessionproposals (the decision) is refused with 403 unless the caller is the participant the proposal's session names, whatever their role; a proposal takes its session's scope and level." },
  // F-035 CR-F035-01. RS-36 and RS-37 are the next free ids after F-034's RS-32 to RS-35 (F-033 holds RS-29 on the base,
  // F-015 RS-31 and F-034 RS-32 to RS-35; the F-035 rules were RS-25 and RS-26, then RS-29 and RS-30).
  { ruleId: "RS-36", summary: "Rows of srih_activities and srih_mentions are created and read only: every change, archive and delete is refused with 403, for every user. A row of srih_follows, srih_mentions or srih_notedmarks takes the scope and sensitivity of its record (RS-02)." },
  { ruleId: "RS-37", summary: "A row of srih_follows, srih_mentions or srih_notedmarks is seen only by the hub users its party columns name; for anyone else it is as missing (404, left out of lists, search and counts), before scope and level are judged. A create names the caller in its first party column or is answered as missing." },
  // F-031 CR-F031-02. RS-45 is held for F-031's no-user read (CR-F031-01 option B), which is not built, so this is RS-46.
  { ruleId: "RS-46", summary: "A write naming srih_confirmedon is refused with 400 unless it also sets srih_status to confirmed, and the value is never changed once set; a write naming srih_lastrecertifiedon on an organisation, a person or a position is refused with 400 unless it also names srih_nextreviewdate." },
  // F-034 CR-03, CR-04. The plan named these RS-20 to RS-23; those ids were taken, so F-034 uses the next free ones:
  // RS-32 to RS-35 since the base merge (RS-25 to RS-28 before it; F-024 and F-020 hold those, and F-033, F-035 and
  // F-015 take RS-29 to RS-31).
  { ruleId: "RS-32", summary: "Nothing is deleted from a reference table, by any caller: a delete is refused with 403 and the value is retired instead." },
  { ruleId: "RS-33", summary: "A code on an interaction (type, sentiment) or an assessment (sentiment, status rating) must name an active row of its reference table; a retired row is refused with the RS-07 wording. The row's internalOnly decides whether a type needs an external person (FS-DM-02)." },
  { ruleId: "RS-34", summary: "Rows of srih_measureresults are created and read only: every change, archive and delete is refused with 403, for every user." },
  { ruleId: "RS-35", summary: "No user token reads or writes srih_weeklyactivities; the backend service identity only creates a mark (If-None-Match: *, a repeat is 412) and may count them; no update and no delete." },
  // F-015 CR-F015-03 A and B. RS-31 is the next free id after F-020's RS-28 and the RS-29 and RS-30 that F-033 and F-035
  // take (it was RS-21, which F-023's and F-018's rules also carry).
  { ruleId: "RS-31", summary: "A role suggestion (srih_aisuggestions with srih_suggestedperson) takes the stricter access of its target record and that person, set by the store on create; a create with field roles and no person is refused, the person and the target never change, and once srih_action is set the action, user and time never change (400 naming the column). The scope change re-sets every suggestion whose target or person moves." },
  // F-022 CR-F022-03. The plan named these RS-20 to RS-26; those ids were taken, so the mock and the contract files use RS-38 to RS-44 (T003).
  { ruleId: "RS-38", summary: "An open position version (Draft, In review) and a never-approved position are seen only by their audience, which the store sets: the owner and authors, and the named approver while In review. A Discarded version is seen by nobody. Outside the audience a row is as missing (404, left out of lists, search, the change feed and the change history)." },
  { ruleId: "RS-39", summary: "Only the plain writes of data-model 2.1 and 2.2, and only the columns named there: a store-set column is refused naming the column (400), an edit of a version that is not a Draft is 409 version_locked, a write to a retired position is 409 retired, a caller with no update right is 403. A refused plain write leaves one refused access log entry." },
  { ruleId: "RS-40", summary: "The three bound actions srih_PositionOpenVersionState, srih_DiscardOpenDraft and srih_ChangePositionState: each judges the call, writes its changes and its own access log entry together or nothing (503 srih_accesslogentryid), refuses with 409 and one of the published reasons, and sets positionEvent itself." },
  { ruleId: "RS-41", summary: "While a position has an open version, a change to the position, a link to it, a new version and a scope change are accepted from that version's audience only; anyone else gets 409 change_in_progress." },
  { ruleId: "RS-42", summary: "A position has at most one open version (409 version_open), and a new version's number is the count of approved versions plus one (400 srih_versionnumber)." },
  { ruleId: "RS-43", summary: "A row of srih_issueinteractions is one for each issue and interaction pair, takes the shared scope and the stricter level of its two ends, is returned only to a caller who may open both, and is never changed or deleted (403)." },
  // F-032 CR-F032-01 (data-model sections 2 and 3). RS-47 to RS-51 are the next free ids after F-022's RS-38 to RS-44.
  { ruleId: "RS-47", summary: "A signed-in user creates a row of srih_notifications only in their own name (raisedBy), pending, for a record they may open and a hub user the record names; the store works out teamsAllowed and refuses one that is sent; nothing is deleted, by any caller or the job; a row past the retention setting is left out of lists and stays in the store." },
  { ruleId: "RS-48", summary: "A user reads only the notifications that name them as recipient and changes only readOn, once (a repeat keeps the first value); the notification job identity reads only rows in pending, sending, held-aside or outcome-unknown, and only the listed columns; any other reader or column is refused." },
  { ruleId: "RS-49", summary: "The notification job changes teamsState only by a conditional update with the row's version (412 when stale): pending to sending or not-sent, sending to sent, held-aside or outcome-unknown, held-aside or outcome-unknown to sending or discarded; sending needs teamsAllowed yes; any other move is 409 conflict." },
  { ruleId: "RS-50", summary: "The scope-change action sets teamsAllowed to no and copies the new scope and sensitivity onto every notification of the record whose state is pending, held-aside or outcome-unknown, in the same step; a sent row is unchanged and no write turns no back to yes." },
  { ruleId: "RS-51", summary: "A user creates, reads and changes only their own rows of srih_notificationchoices; a choice for risk-escalated is refused; the job identity reads only user, kind and teams, of the recipients of rows it is working on." },
  { ruleId: "RS-44", summary: "A row of srih_positionreturns (a return reason) is created only inside srih_ChangePositionState; no signed-in user lists, reads, creates, changes or deletes one (403)." },
  // F-045 CR-F045-02 (DEC-F045-20). The delta names these RS-W1 to RS-W6; the next free numbers are RS-52 to RS-57.
  { ruleId: "RS-52", summary: "RS-W1. The policy watch read identity (MOCK-RECORDS-POLICY-WATCH-PERSONA) reads srih_watchitems by (source id, source item id) or by id, creates and updates a watch item with the data-model 1.1 columns only, and reads, creates and updates srih_watchreadpositions. Every other table, column, filter, $expand or action is refused (403) before the store is read." },
  { ruleId: "RS-53", summary: "RS-W2. Only the policy watch read identity creates or updates a watch item or read position (a user is 403); scope, sensitivity, responsible person, source id and source item id never change after create (400); nobody archives or deletes a watch item (403)." },
  { ruleId: "RS-54", summary: "RS-W3. One watch item per (source id, source item id): a create that repeats the pair is 412, so the caller updates instead." },
  { ruleId: "RS-55", summary: "RS-W4. One row of srih_watchdecisions per (watch item, target kind, target): a repeat is 412 duplicate_decision. A decision is never changed or deleted (403), and the store sets who decided and when from the caller." },
  { ruleId: "RS-56", summary: "RS-W5. One active srih_watchitemissues row per pair (412); only its state changes, to archived, and the store sets removedBy and removedOn. A srih_watchreceipts row is unique on (watch item, receipt id) and only its status, time checked and who stored the status change. A changed fixed column is 400; pair rows and receipts take the stricter scope and level of the ends they span and are returned only to a caller who may open them (404 otherwise); nothing is deleted. A srih_links row whose artefact is a watch item may be archived." },
  { ruleId: "RS-57", summary: "RS-W6. Every request log entry carries the persona of the token that made the call, so a test can list every call the policy watch read made." },
];

// Copied from mock-specification.md section 6, so a reader of the running mock sees the same list.
const LEFT_OUT: string[] = [
  // F-013 CR-F013-01: `$orderby` is copied in one form only, `<column> asc|desc,<id column> asc`.
  // F-014 CR-F014-01: one JSON change set per `$batch`, and the In, Above and Under functions, are now copied.
  "Full OData: $expand, $apply, $orderby other than one column then the id ascending, batch other than one JSON change set, and functions other than contains, any(), In, Above and Under.",
  // F-006 data-model section 10: the role model is no longer left out; it is a copy, and the real roles are the evidence.
  "Role privileges are copied from `role-rights` as a table; the real store's security roles are the sandbox evidence.",
  "Business-unit hierarchy and record sharing.",
  "Real search ranking and fuzzy matching; results come in the order records were saved.",
  "The plug-in pipeline and the real placement of the record rules; the rules run in mock code only.",
  "Real service-protection limits and timings.",
  "The calculated column priorityScore; values stay as seeded.",
  "Audit retention and immutability.",
  "Change notifications.",
  "A change the caller abandoned during a slow reply: the mock does not apply it, and the real service may still commit it.",
  "Prohibited-data columns of the standard Contact table.",
];

/** Returns the mock's description. The contract version is read from the contract file. */
export function describeRecordStoreMock(): RecordStoreMockDescription {
  return {
    mockVersion: MOCK_VERSION,
    copies: COPIES,
    contractVersion: recordStoreContract().version,
    rules: RULES.map((rule) => ({ ...rule })),
    leftOut: [...LEFT_OUT],
    owningTeams: owningTeams(),
    columnProfile: { securedFields: securedCanonicalFields(), holderRoles: columnProfileRoles() },
    simulated: true,
  };
}
