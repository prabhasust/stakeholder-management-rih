# Research — F-014 Stakeholder register and organisation structure (Phase 0)

**Ready for review.** Each item: the question, what the code does today (**Observed** in this session, with the file),
the decision, why, and the options rejected. Statements are labelled **Source** (with ID), **Assumption** or
**Proposal**. No `NEEDS CLARIFICATION` is left: each unknown is either decided here or is a named open item with an
owner and a gate (plan "Decisions and waivers").

## R-01 Where the register's screens get their data

- **Today (Observed)**: F-013 serves three generic read doors (`GET /api/v1/records/{table}`, `GET …/{id}`,
  `POST …/search`, `services/bff/src/api/record-doors.ts`) over F-006's read operations. No business-record write
  door exists; the only write is the test-only proving door (`tests/stand-ins/framework-write-door.ts`, GAP-F013-01).
  F-006 has `createRecord`, `updateRecord`, `archiveRecord` in `services/bff/src/access/access-changes.ts` (role step,
  `decideAction`, `withChangeLogged`) with no route.
- **Need**: owner filter, role-seen filter, last contact, organisation roll-up (A-06), visible tree (FR-020), Roles
  seen (FR-016), duplicate check (FR-008), owner changes (FR-012). The generic doors return one table's rows and can
  do none of these.
- **Decision**: a register contract `contracts/register-bff.openapi.yaml` under `/api/v1/register/…`: thin handlers
  in `services/bff/src/api/register-doors.ts` over F-006's read and change operations, with the register rules in a
  domain folder `services/bff/src/register/` (BE-03: api → domain → ports). Every door follows F-013's record-door
  conventions RDC-01 to RDC-13 (reused, not copied) (ADR-F014-01).
- **Rejected**: extending the generic doors with joins (one door per screen is easier to read and to probe; the
  generic doors stay one-table); a separate service (BE-01: the backend-for-frontend already holds the access model).

## R-02 Exactly one primary owner, including two saves at the same moment (FR-012, Story 3 sc. 3)

- **Today (Observed)**: CON-08 writes one row per call; updates send `If-Match: version` and a 412 becomes
  `conflict` (`connectors/record-store/record-store-connector.ts:358`, `vendor-errors.ts:24`). There is no
  multi-row write. A relationship assignment has no `responsiblePerson` (`relationship-assignment.schema.json`).
- **Decision**: every primary-owner change is one **change set** (all or nothing) of three writes: (1) update the
  stakeholder's `responsiblePerson` to the new owner with `If-Match` on the stakeholder's version; (2) set `end` on
  the current primary assignment; (3) create the new primary assignment with `start`. The stakeholder's version is
  the one point every primary change passes through, so of two saves at the same moment the second gets 412
  (`conflict`) and nothing of it is written. Creating a stakeholder is one change set too: the record and its
  primary assignment. Dataverse offers this as an OData `$batch` change set (**Inferred** from vendor behaviour; to
  be confirmed by OI-F014-01). Needs an additive port operation `applyChangeSet`, contract and mock: **CR-F014-01
  part A** (ADR-F014-02).
- **FR-013 follows** with no new rule: F-006 `decideAction` treats `responsiblePerson === user.hubUserId` as "own"
  (`packages/access-model/decide-action.ts:61`), so writing the new owner into `responsiblePerson` moves the "own"
  rights in the same change set. Secondary assignments never touch `responsiblePerson` (FR-013).
- **Rejected**: three separate writes with a repair step (a failure between them leaves zero or two primaries); a
  lock record (a new table; the version already serialises).

## R-03 Who may change a primary owner (FR-012, G2 decision 4)

- **Today (Observed)**: `decideAction` returns allowed or refused, not which grant applied. `ROLE_RIGHTS` and
  `grantHeld` are exported (`packages/access-model/index.ts:14`). Engager edit is `own`; Relationship Owner edit is
  `owned-stakeholder`; S&E Lead and Data Steward edit is `any` business in scope (`role-rights.ts:30-104`).
- **Decision**: `mayChangePrimaryOwner(user, facts)` = `decideAction(user, "edit", facts).allowed` **and** the user
  holds a role whose `edit` grant on `business` has condition `any` (read from `ROLE_RIGHTS` with `grantHeld`). This
  reads F-006's one matrix; it defines no second rights table (P3). Secondary owners: `decideAction(user, "edit",
  stakeholderFacts)` only.
- **At create (DEC-F014-12, plan feedback 1)**: naming anyone but oneself as primary owner uses the same test on the
  proposed facts. A user without it (SRIH Engager, SRIH Relationship Owner) is refused `primary_owner_by_scope_only`.
  Without this, a Relationship Owner (create `any`) could create a stakeholder owned by someone else and then not be
  able to edit it (edit `owned-stakeholder`).
- **Confirm (FR-025, plan feedback 1 item 13)**: the same principle applies, so the confirm right is carried in
  F-006's matrix by **CR-F014-06 part A** (an `approve` grant with condition `unverified-stakeholder` for SRIH Data
  Steward), not by a role-name test in F-014.
- **Rejected**: a role-name list in F-014 (a second definition of rights, P3); a change to `decideAction`'s return
  type (a CR for something the exported matrix already answers).

## R-04 Internal people: scope, level and "read but not change" (FR-023, G2 decision 1)

- **Today (Observed)**: F-006's `Scope` already includes `hub-wide` (`packages/access-model/vocabulary.ts:17-20`).
  `visibility.ts:12`: a `hub-wide` record is visible to every role holder whose `hubWideClearance` (default
  `general`) meets its level. So a `hub-wide`, `general` record is readable by every user holding a business role.
  But edits on a hub-wide record follow the normal grants, so an S&E Lead or Data Steward could change one, and an
  internal person's own hub user would hold "own" edit rights on it (`responsiblePerson` = paired user).
- **Decision**: reuse `hub-wide` as "the hub-wide internal scope" (no new scope, so no F-006 scope CR). The "may not
  change" half is an access rule, so it belongs in F-006's one access model (P7): **CR-F014-04** adds a record fact
  `personType` and a rule in `decideAction`: `create`, `edit` and `delete` on a `contact` whose `personType` is
  `internal` are refused for every user role (`directory_owned`, receipt `action`). Only the directory-sync service
  identity (R-05) writes internal people. The register's domain also refuses with a plain message (FR-011).
- **Rejected**: a rule in F-014 only (a second access rule outside F-006, P7); a new scope value (G2 decision 1 says
  raise a CR only if no such scope exists; `hub-wide` exists).

## R-05 The directory sync's identity and where it runs (FR-023, Q1 decided A)

- **Today (Observed)**: CON-08 `run()` refuses anything not `signed-in`; `runAsService` takes only a
  `ServiceCallContext` and is documented for two operations, access-log append and count
  (`connectors/record-store/port.ts:21-43`). The records mock has one service persona, refused on every user route
  (`mocks/record-store/server.ts:276,329-331`). The F-009 directory pick-up runs in the backend, reads group members
  through CON-01 as the service and keeps memberships in memory (`services/bff/src/directory-access/directory-pickup.ts`).
  F-012's job runner refuses a job whose catalogue `acts_as` does not start with "service" (`job.ts:96`); SYS-006's
  starts with "signed-in user".
- **Decision**: a third, separately marked service use on CON-08, `writeInternalPerson` — an upsert keyed on
  `hubUser`, so the identity never needs to read — with its own call context (`DirectorySyncCallContext`) that the
  other service uses cannot make, and a mock persona `records-directory-sync` (simulated only) with mock rule
  **RS-18**: this persona may only create or update a `contact` with `personType = internal` (directory fields on
  update); any read, anything else, an archive or delete, or the persona presented with a user token, is refused
  (403, nothing changed). **CR-F014-01 part C.** The sync runs in the backend after each successful F-009
  pick-up and on demand (scenario trigger `internal-people-sync`), reading user details through CON-01 as the
  service (ADR-F014-03). Listed in the plan's Constitution Check under P6 and in SYS-006 `acts_as` (commit
  `8d1e204`).
- **Rejected**: an F-012 background job (needs a change to F-012's identity check for a use the catalogue lists under
  SYS-006, plus a second copy of the membership record); writing as a signed-in administrator (no user is present;
  P6).

## R-06 Directory fields: phone and unit (FR-023)

- **Today (Observed)**: CON-01 maps `id, displayName, givenName, surname, userPrincipalName, mail, jobTitle,
  accountEnabled` (`connectors/entra-directory/graph-mapping.ts:6`); the identity mock's `USER_FIELDS` has no phone
  (`mocks/identity/graph-routes.ts:13`). The approved scope `Directory.Read.All` (application,
  `governance/standards/graph-permission-register.yaml`) reads users' `businessPhones` and `department`.
- **Decision**: **CR-F014-02** on F-004: CON-01 adds `businessPhones` (first value → work phone) and `department`
  (→ unit) to its user mapping, the identity mock serves them, the identity seed carries them (fictional range,
  SYN-SAF-09). No new Graph scope. The register entry's `reason` and `requirement_ids` for `Directory.Read.All`
  name role and scope checks only; its owner adds this use (**OI-F014-02**, human-owned file).
- **Internal person fields (Proposal)**: `givenName`, `familyName`, `positionTitle` ← `jobTitle`, `workEmail` ←
  `mail`, `workPhone` ← `businessPhones[0]`, `branch` ← `department` (the unit, as free text; FS-REG-03 lists branch
  on the person), `organisation` empty (the client is not a stakeholder organisation; `ORG-EVO`
  `isStakeholderOrganisation: false`), `hubUser` and `responsiblePerson` ← account id, `scope` `hub-wide`,
  `sensitivity` `general`, `source` `directory`, `verified` `true`.

## R-07 Hidden levels in the hierarchy (FR-020, FR-008, G2 decision 2)

- **Problem**: to place a visible unit under its nearest visible ancestor, the hub must know the chain through an
  organisation the user may not open. Reading that organisation as the user is refused; reading it as a service
  identity is not a use P6 allows (only system-owned records and count-only queries).
- **Decision**: use the store's hierarchy queries, run **as the signed-in user**: "organisations above X" and
  "organisations under X". Dataverse evaluates the hierarchy and then trims the result to rows the user may read, so a
  visible ancestor above a hidden one is returned (**Inferred** from vendor documentation of the `Above`/`Under`
  operators; confirmed by OI-F014-01 before G5). From the visible ancestors of X, the nearest is the one with the
  most visible ancestors of its own; the visible top is the one with none. **CR-F014-01 part E** adds
  `listAbove(table, id)` and `listUnder(table, id)` to the port, contract and mock (the mock computes over its whole
  table, then applies its copy of the rules). The raw `parentOrganisation` and a person's raw `organisation`
  never leave the backend: `visible-organisation.ts` maps every organisation reference to the nearest visible one,
  or none (ADR-F014-04). F-013's generic doors return the same references today: **CR-F014-05 part A** routes them
  through the same function.
- **Ids sent in a request (plan feedback 1 item 2)**: a caller can send the id of an organisation they may not open
  (learnt elsewhere). Every organisation id taken from a request is first read as the user, and a hidden id is
  treated exactly like an unknown id: no hierarchy query or matching is run on it, and the reply is the unknown id's
  (data-model §4 `requestedOrganisation`; threats T-03, T-19).
- **Fallback (plan feedback 1 item 8)**: until OI-F014-01 confirms the trimming, the connector refuses the hierarchy
  queries outside simulated mode; every door that calls them answers 503 with the standard body: the tree and
  duplicate doors and, under plan feedback 2 item 3, the organisation page roll-up, `listOrganisationPeople` and the
  `listStakeholders` `organisation` filter (CR-F014-01; TS-24 non-simulated check).
- **Rejected**: a denormalised ancestor path on each organisation (a move must rewrite descendants the mover may not
  open); a service-identity structure read (not a P6 use; needs a constitution amendment).

## R-08 Reading many linked records at once (Roles seen, last contact, linked lists, filters)

- **Today (Observed)**: `ListQuery.where` is equality only (`port.ts:60-76`).
- **Decision**: **CR-F014-01 part F**: an optional `whereIn: { field, values }` (1 to 100 values) on `ListQuery`,
  Dataverse `Microsoft.Dynamics.CRM.In` (**Inferred**, OI-F014-01). Each artefact table is then read once per page
  through F-006's `listRecords` as the user (one access-log entry per request, F-006 rule), never record by record.
- **Rejected**: one read per artefact (one access-log entry per artefact and slow pages).

## R-09 Change history with earlier and new values (FR-012, FR-021, FR-025)

- **Today (Observed)**: the records mock audit keeps action, user and time, no field values (`mocks/record-store/store.ts:159-224`).
- **Decision**: **CR-F014-01 part B**: `readChangeHistory` returns, for the columns the table marks audited
  (`responsiblePerson`, `name`, `parentOrganisation`, `verified`, `state`), the earlier and new value, as Dataverse
  column auditing keeps them (**Inferred**, OI-F014-01). Class `security` (F-005 decision).
- **Who sees it (DEC-F014-13, plan feedback 1 item 3)**: `data-classification-privacy-standard.md` v2.4.0 shows class
  `security` in the UI to compliance reviewers only. Business users get FR-012's earlier owners from the ended
  assignments and FR-021's earlier name from `earlierName` and `nameChangedOn` (R-10). The source conflict and the
  other option are OI-F014-08 (compliance owner).
- **No history door in F-014 (plan feedback 2 item 1)**: the earlier revision added a compliance reviewer's history
  door (and CR-F014-06 part B). It left open whether scope and clearance apply to that read and whether it may carry
  record content, which merged F-006 (D5, Story 1 sc. 11, Story 4) does not allow. It is removed. FR-012's and
  FR-025's "audited" is proved at the connector level: a CON-08 history-values contract test reads
  `readChangeHistory` as the audit call context (TS-15, TS-25, TS-28). The compliance reviewer's history
  read is designed with F-006 by the feature named under OI-F014-08.
- **Enforced by design (plan feedback 3)**: with the door gone, "no door calls it" was the only control, and F-006's
  `access-reads.readChangeHistory` passes the store's history to any user who may open the record
  (`services/bff/src/access/access-reads.ts:140-145`, **Observed** by the plan review pass 3). So `changes` is filled
  only for a separate `AuditCallContext` (own private mark, the `DirectorySyncCallContext` pattern), never given to
  any user route; a user's call keeps today's `ChangeHistoryEntry` (action, user, time). The mock's copy is RS-19
  (`records-audit`). TS-44 proves business users and every persona get no `changes` (CR-F014-01 part B).
- **Rejected**: keeping the door with the compliance owner deciding scope, clearance and content (the reviewer's
  alternative): larger, and no F-014 screen needs it. Removing `changes` in F-006 unless the user's roles grant `view`
  on class `security` (the review's other option): changes F-006's behaviour and adds a user-facing path; plan
  feedback 3 chose the separate context.

## R-10 Organisations: verified and source (FR-024)

- **Today (Observed)**: `person` has `source` and `verified`; `organisation` has neither.
- **Decision**: **CR-F014-01 part D**: add optional `source` and `verified` to `organisation.schema.json`, the store
  contract and the mock (additive; a schema change, so ADR-F014-06). Under DEC-F014-13 the same part adds optional
  `earlierName` (class public) and `nameChangedOn` (class general), set by a rename (FR-021).

## R-11 Reference values: groups, roles and classifications (FR-026, A-07)

- **Today (Observed)**: `srih_stakeholdergroup`, `srih_role`, `srih_category` exist with `active` as the retire flag;
  mock RS-07 refuses a retired value on new records; F-006 gives `create`, `edit`, `delete` on `configuration` only to
  `hub_administrator` and `view` to every role holder. `organisation.organisationType` and `status` are free text
  (≤ 200). No organisation-type table.
- **Decision (Proposal, DEC-F014-05)**: organisation types and organisation statuses are `srih_category` rows under
  two parent categories, "Organisation type" and "Organisation status"; the organisation's text fields hold the
  category row id. This reuses the category table (A-07 says classifications are organisation type and category)
  and needs no schema change. The baseline names no organisation status values (FS 5.2 lists the field only):
  the pack seeds **Proposal** values "Active" and "Inactive", which the client changes as settings (P16).
- **Rejected**: new tables (schema change for a list the category table already holds).

## R-12 The shell cannot show a feature page yet

- **Today (Observed)**: `Shell.tsx:43-55` maps both `not_ready_yet` and `item_page` to `NotReadyYetPage`;
  `route-decision.ts:39` makes any sub-path such as `/stakeholders/<id>` `not_found`; `/stakeholders` and
  `/organisations` are catalogue items with `built: false` (`packages/navigation-catalogue/navigation-catalogue.ts:80-81`).
- **Decision**: **CR-F014-03** on F-010: a feature-page registry (`registerFeaturePage(itemId, render)`) that
  `pageFor` reads for `item_page`; an item may declare that it owns sub-paths (record pages); `stakeholders` and
  `organisations` become `built: true`. Additive.

## R-13 Search across the FS-REG-03 fields (FR-001)

- **Today (Observed)**: F-013 search on `person` covers `givenName`, `familyName`, `fullName`; on `organisation`,
  `name` (`services/bff/src/records/record-door-fields.ts:27-63`).
- **Decision**: **CR-F014-05 part B** adds `positionTitle`, `branch`, `workEmail`, `workPhone` to the person's
  searchable fields in that one list (RDC-06). "Organisation" is matched by searching organisation names and
  listing people whose organisation is a hit or a visible unit under one (R-07, R-08).

## R-14 Duplicate check (FR-008, FR-009)

- **Decision**: a read door `POST /api/v1/register/duplicate-check`, called by the form before a save. It reads, as
  the user, people with the same work email, and people with the same normalised full name (trim, lower case) whose
  visible top organisation (R-07) equals the new person's; organisations with the same normalised name. It returns
  links to matches the user may open only; the reply for "no visible match" is byte-for-byte the same whether or not
  a hidden match exists (same status, body, headers; timing is not padded, see threat T-04 and OI-F014-09). The
  organisation sent is read as the user first; a hidden one is treated as unknown, with no "same organisation"
  matching (R-07; T-19). The save door does not block (A-04).

## R-15 Pack version and generation (FR-029 to FR-033)

- **Today (Observed)**: pack 2.5.0 (`data/synthetic/config/pack.json:4`); F-013's additions follow the pattern
  `framework-items.ts` + `framework-answer-key.ts`, appended last so no earlier answer-key position moves; organisation
  reference file holds 12 organisations with units as strings; records seed (`data/synthetic/seeds/sys-006.json`)
  has **7 organisation rows** (7 distinct `accountid` values) and **8 person rows** (8 distinct `contactid` values),
  counted in the feedback run; no hierarchy, no assignments, no draft interaction, no retired value. Spec A-01 now
  says the same (SCH-23).
- **Decision (DEC-F014-06)**: pack **2.6.0** (additive minor). New `data/synthetic/register-items.ts` builds
  organisation and unit records with `parentOrganisation` from the reference file (units become records; new
  sections under branches come from `data/synthetic/config/register-plan.json`, names written under WVR-002 and
  screened), one person record per cast person, assignments, draft interaction, archived, unverified, Moved/Left,
  retired values, the hidden-organisation and hidden-ancestor duplicate cases. `register-answer-key.ts` writes
  `answer-key/register-answer-key.json` (schema `contracts/register-answer-key.schema.json`). Existing rows are
  untouched (FR-029). The identity seed changes (CR-F014-02), so a person records a new directory review
  (F-004 FR-033) before the start test passes (**OI-F014-03**).

## R-16 How a link is counted in Roles seen (spec edge case)

- **Decision (Proposal, DEC-F014-07)**: FR-016 counts **links**, as FS-REG-04 says: a person with two links in the
  same role on one interaction counts 2. The answer key records the count by this rule.

## Sources used

As `plan.md` "Sources used".
