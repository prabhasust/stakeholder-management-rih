# Research — F-023 Risk and escalation register (Phase 0)

**Status**: Ready for review. Every unknown in the Technical Context and every assumption the spec handed to the plan
(A-03, A-04, A-05, A-07) is decided below as a **Proposal** for G3. Facts read from the merged code in this session are
marked **Observed** with the file; reasoning is marked **Inferred**.

## R-01 — Doors: one risk contract over F-006, following F-013 and F-014 conventions

- **Decision**: one contract, `contracts/risk-bff.openapi.yaml`, with 19 operations under `/api/v1/risks` (6 read,
  13 write) in the backend-for-frontend. Every door runs F-006's read or change sequence (`access-reads.ts`,
  `access-changes.ts`) as the signed-in user, then the risk rules of `data-model.md` §5. Conventions reused unchanged:
  F-013's record-door conventions (RDC-01 to RDC-13), `Cursor`, `PageSize`, F-014's `IfMatch` parameter, F-006's
  `Problem` and problem kinds, `X-Request-Id`, `Idempotency-Key`. (ADR-F023-01)
- **Rationale**: the same shape F-014 used and the reviewers passed; one access path (P7); no new framework (P3).
- **Alternatives**: F-013's generic record doors. They are read-only (F-013 door inventory "no writes", **Observed**
  in F-014 plan) and cannot work out a band, a matrix count over visible risks, or the escalation rules.

## R-02 — Rating: worked out by the record store, never typed (FR-003)

- **Decision**: the rating stays the read-only column `rating` of `risk.schema.json` (**Observed**: `"readOnly": true`,
  title "rating is calculated by F-023"). In Dataverse it is a calculated column `likelihood × consequence`; the records
  mock computes it on every create and update that carries either value (new mock rule **RS-20**, CR-F023-01 part B).
  A write that names `srih_rating` is already refused by the existing read-only rule RS-08.
  No contract input has a `rating` property (`additionalProperties: false`), so nobody can type one. The backend never
  writes it. The 18 placeholder risks (36 seed rows) already hold `rating: 9` for likelihood 3 and consequence 3 (**Observed**,
  `data/synthetic/hub-records.ts:335`), which RS-20 would also give.
- **Rationale**: one definition of the rating, in the system of record (P3, P20); it cannot drift between a screen, a
  report (F-027) and search (F-028).
- **Alternatives**: the backend writes `rating` at each save: it would write a read-only column (a CR anyway) and every
  other writer (import, F-033) would have to repeat the rule. Rejected.
- **Open**: that Dataverse calculated columns recalculate inside a `$batch` change set is confirmed in sandbox by a
  person (OI-F023-01).

## R-03 — Rating band and colour level: one setting, decided in one module (FR-004, A-07)

- **Decision**: setting key `risks.matrix` (key pattern `^[a-z][a-zA-Z0-9.]*$`, **Observed** in `setting.schema.json`)
  whose `value` is JSON text in the shape `contracts/risk-settings.schema.json#/$defs/RiskMatrix`: a list of bands
  (`id`, `name` ≤ 50 characters, `colourLevel` = `green` | `amber` | `red`), at most 10 bands, and 25 cells, each
  `{likelihood, consequence, band}` with `band` a band id or `null` (no band set). The band and colour of a risk are
  worked out in one module, `services/bff/src/risks/rating-bands.ts`, from the cell of its likelihood and consequence;
  no code compares a rating number or a band name.
- **A-07 answered — it fits, no change request**: the largest value the schema allows is 10 bands × at most 130
  characters (id ≤ 40, name ≤ 50, `colourLevel`, keys and quotes) plus 25 cells × at most 80 characters plus brackets,
  about 3,350 characters, under the 4,000-character `value` limit (**Inferred** from the limits; `maxLength: 4000`
  **Observed**). TS-06 serialises that largest value and checks it is under 4,000 characters.
- **Colours**: `green` → `color.status.good`, `amber` → `color.status.cooling`, `red` → `color.status.risk`; a cell with
  no band → the neutral card colour token. The token mapping lives in one web file,
  `apps/web/src/features/risks/band-colours.ts` (FR-030: amber is `color.status.cooling`, never slate).
- **Who may change it**: the setting table is class `configuration`; only `hub_administrator` holds `edit` on it
  (**Observed**, `packages/access-model/role-rights.ts`). The door `changeRiskMatrix` decides with F-006 `decideAction`
  on the setting row, as F-014's reference-value doors do.
- **Alternatives**: a band table (schema change; FS 5.2 names `srih_setting`); colour by rating threshold (forbidden by
  FR-004).

## R-04 — "Escalated to" is a level, not a person (A-03)

- **Finding (Observed)**: `escalatedTo` is `format: uuid`, class `general-personal`, and is listed in the connector's
  `USER_LOOKUPS` (`connectors/record-store/mapping.ts:44`), so in Dataverse it binds to a user. It cannot hold "ELT" or
  "Board".
- **Decision**: change `escalatedTo` to `type: string, enum: ["elt", "board"]`, class `general`, removed from
  `USER_LOOKUPS`; add `escalatedBy` (`uuid`, user lookup, class `general-personal`) so the risk itself carries the
  current who, when and level (FS 5.2 "escalation flag, escalated to, escalated on"; FR-010). Schema change: ADR-F023-02
  and CR-F023-01 part A on F-005. No data migration: no seeded or stored risk is escalated (**Observed**: every risk row
  in `hub-records.ts` has `srih_escalated: false`).
- **Alternatives**: a category row id in `escalatedTo` (Dataverse would refuse a non-user id in a user lookup);
  keep the column and add `escalationLevel` (two columns for one fact, one of them unused).

## R-05 — Who flagged, who cleared and the clearing note: an escalation history table (A-04)

- **Decision**: new table `srih_riskescalation` (canonical name `risk-escalation`), one row per set or clear, scope rule
  `child-of` the risk (RS-02: it takes the risk's scope and sensitivity). Fields in `data-model.md` §1.3. Rows are
  written only inside the escalate or clear change set and are never changed or archived by anyone (new mock rule
  **RS-21**; the real store's security role gives create and read only, confirmed by a person, OI-F023-02). Every user who
  may open the risk sees its history; the note is class `sensitive`. F-006 hides fields by their own name, so hiding
  `risk.description` would not hide `riskEscalation.note`: the backend therefore masks the note whenever
  `risk.description` is hidden from the user (`risk-page.ts`). In sandbox the real store's column security on the note
  column must mirror the one on the description (OI-F023-10). ADR-F023-03, CR-F023-01 part C.
- **Rationale**: the store's change history is class `security` and no business door returns it (F-014
  DEC-F014-13), so it cannot be the place users read who flagged and who cleared.
- **Alternatives**: fields on the risk only (keeps the current state, loses the history FR-011 needs); the change
  history (class `security`, refused).

## R-06 — The escalation event for F-032: an append-only event table (FR-013, FR-014; Q1)

- **Finding (Observed)**: no business notification table exists; the only outbox, `srih_securityeventoutbox`, is class
  `security` with scope rule `security` and must not carry business content.
- **Decision**: new table `srih_escalationevent` (`escalation-event`), scope rule `child-of` the risk, written as the
  signed-in user in the same change set that sets the flag, so the event exists exactly when the flag does. Fields:
  `risk`, `riskTitle`, `riskRating`, `level`, `flaggedBy`, `flaggedOn`, `recipients` (JSON text, the contacts who may
  open the risk), `notNotifiedCount`. Nothing else: no description, no actions (FR-013; SYS-003 is class `general`). The
  row's id is made by the backend from the risk id and the risk version it read (UUID v5,
  `services/bff/src/risks/escalation-ids.ts`), so a repeat of the same save can never write a second event even after a
  backend restart (the connector's create sends `If-None-Match: *`, **Observed** `record-store-connector.ts:308-311`).
  Create and read only (RS-21). F-032 reads it under its own design and re-decides each recipient against the risk at
  delivery (`contracts/escalation-event.md`). ADR-F023-04, CR-F023-01 part C.
- **Alternatives**: the security outbox (wrong class and owner); an in-memory queue (lost on restart, and P20: no
  business record outside Dataverse); computing recipients at delivery only (FR-013 asks the event to name them).

## R-07 — Who may escalate: the owner, or an F-006 grant held by S&E Lead (FR-010, FR-011)

- **Decision**: escalate and clear are allowed when F-006 allows `edit` on the risk **and** either the risk is the
  user's own (`responsiblePerson === user.hubUserId`, the same "own" test as `decide-action.ts:76`, **Observed**) or the
  user holds a new F-006 grant: `approve` with condition `risk-escalation`, given to `se_lead` only (CR-F023-02 on F-006,
  the same pattern as F-014's CR-F014-06 part A). No F-023 code tests a role name.
- **Rationale**: one rights definition (P3). The mock's `role-rights-copy.ts` judges `view` only, so the grant has no
  row there; it gains the three new tables' class (CR-F023-01).
- **Links and relations**: adding and ending are decided by F-006 `edit` on the risk alone, read as the user, then
  written inside the logged change step as F-014's change sets are. F-006's `create` on a link would refuse an Engager
  owner (a link has no responsible person), and its `delete` would leave ending to S&E Lead and Data Steward only. No
  new grant. The real store's roles must allow the same (OI-F023-11).
- **Alternatives**: a role-name check in F-023 (a second rights definition); any user with `edit` (FR-010 refuses
  Data Steward unless owner).

## R-08 — Who may be an owner (FR-007): a named user who may open the risk and may edit it as its owner

- **Decision**: the named user's access is built with F-014's `accessOfNamedUser(groupsOf, settings, hubUserId)` and
  checked with `decideAction(named, "edit", factsWith(responsiblePerson = named))` and `mayOpen(named, facts)`
  (`register/owners.ts:30`, `:36`, **Observed**). Executive and Approver hold no `edit` on risks and are refused.
- **Finding (Observed)**: `relationship_owner` holds `edit` only with condition `owned-stakeholder` (people and
  organisations), so a user holding **only** SRIH Relationship Owner has no update right on risks and is refused as
  owner by FR-007 as written. The seeded `engager` persona holds `engager` and `relationship_owner` together.
- **Decision (DEC-F023-03, Proposal)**: `RSK-OWN-RELOWNER` is owned by the seeded user who holds SRIH Relationship Owner
  together with SRIH Engager; a user holding only SRIH Relationship Owner (the `regulatory-manager` persona) is an
  answer-key "refused as owner" input, as FR-007 says. No access-model change.

## R-09 — Risk to issue and risk to interaction (A-05, FR-016)

- **Decision**: new table `srih_riskrelation` (`risk-relation`), scope rule `child-of` the risk, fields `risk`,
  `relatedTable` (`srih_issue` | `srih_interaction`), `relatedRecord` (uuid). Ending a relation archives the row
  (F-005 has no delete, RS-12). The related record is read as the user before a relation is made (hidden = unknown, one
  400 body) and every time it is shown; a relation whose record the user may not open is not shown, named or counted.
  ADR-F023-05, CR-F023-01 part D.
- **Alternatives**: Dataverse many-to-many relationships through `associate` (the port has no disassociate and no
  "list associated" operation, so three port changes instead of one table); a person link with no person (breaks
  `link.schema.json`'s required `person` and decision D2).

## R-10 — Categories, status, soft delete and archive

- **Categories**: rows of `srih_category` under a top-level row "Risk category", the pattern of ADR-F014-05
  (**Observed** `category.schema.json`: `name`, `parent`, `active`), read by `getRiskSettings`. Retired =
  `active: false`: shown, not offered, refused on a new choice (RS-07, existing). F-014's `rowsOfList("category")`
  takes every category outside its two organisation parents (**Observed** `reference-values.ts`), so it must also leave
  out "Risk category" and its rows (CR-F023-05). F-023 adds no reference list; F-034 builds the way to add and retire
  them.
- **Status**: stored `open` | `closed` in the existing `status` text column (**Observed**: placeholder rows hold
  `"open"`), shown as "Open" and "Closed". No reopen door: the spec names no reopen (FR-006).
- **Soft delete and archive (DEC-F023-04, Proposal)**: F-005 has one end state, `state = archived`, and no delete or
  restore (**Observed** port line 2). Both SRIH S&E Lead's soft delete and SRIH Data Steward's archive call the one door
  `archiveRisk`, decided by F-006 `delete`, which both roles hold (**Observed**); the screen word is "Archived" for both.
  `RSK-SOFTDEL` is archived by the S&E Lead persona and `RSK-ARCHIVED` by the Data Steward persona.

## R-11 — Lists, matrix counts and order (FR-019, FR-020)

- **Decision**: the register and the matrix read the matching risks **as the user** with `listRecords` (fields only
  those the views need), at most 10 pages of 100 (1,000 risks), and work out order, cell counts and pages in the
  backend. Beyond 1,000 risks matching the store filters the reply says `complete: false` and the screen says so; the
  load data set (250 risks, SIM 6.4) is inside the cap; larger is F-036. Order: escalated first, newest escalation
  first; then rating high to low; then title (FR-020 "escalated first", accepted). Pages use F-013's signed `Cursor`
  holding the offset into that order (re-read per page).
- **Role filter (FR-017)**: links are read as the user with `where: {role}` and `whereIn: artefact` over the visible
  risk ids, 100 ids a call, at most 2 pages (200 links) for each batch. A link the user may not open never makes a risk
  match. If any batch is cut off, `complete: false`. `risk-lists.ts` reads batch by batch with `listAll`, which reports
  the cut (F-014's `listIn` drops that flag, **Observed** `register-reads.ts`). Listing every link of a role instead
  would lose risks once other records hold 1,000 such links (SIM 6.4). The store's `hasRole` is not used because the
  plan cannot show it applies link visibility.
- **Keyword**: matched in `risk-lists.ts` against the titles of the risks already read (NFR-DAT-10, FR-020). Not
  `searchRecords`: for a risk it also searches description and actions (**Observed** `mocks/record-store/search.ts`),
  and F-006's search reads each hit and drops the cursor when one is hidden, so totals and cell counts would be wrong.
- **Alternatives**: store aggregates for counts (no aggregate operation on the port; the service count-only identity
  is forbidden for user-facing counts, P6).

## R-12 — Escalation contacts (FR-014, FR-023; Q2)

- **Decision**: two settings, `risks.escalationContacts.elt` and `risks.escalationContacts.board`, each a JSON list of
  at most 50 hub user ids (50 × 39 characters < 4,000). A changed list applies to the next escalation (read at every
  escalation, no cache). Recipients = contacts for whom `mayOpen(accessOfNamedUser(contact), riskFacts)`; the rest are
  counted in `notNotifiedCount`, never named. A contact who is no longer a hub user counts as not notified.

## R-13 — The Home "Open risks" card and the F-051 theme (FR-030, FR-031; G2 note 1)

- **Finding (Observed)**: `git merge-base --is-ancestor sdd/F-051 HEAD` fails: F-051 is not on the base at plan stage.
- **Decision (plan feedback 1; the owner accepted F-051's design foundation on 7 Dec 2026)**: the coordinator merges
  the base, with F-051, into this branch **before F-023's tasks are approved**. Every F-023 screen composes the shared
  parts of `design/design-system.md` (§8 components, §13 rules, §9 list pattern for the register, §12.1 record-page
  pattern for a risk's page) and restyles none of them. F-023 registers Home's "Open risks" card (§10), which reads
  `getRiskMatrix?status=open`. A browser review at 1440 × 900 and 390 × 844 comes before G5. Until the merge the plan
  names these parts and invents no local styling. The design document was not read at plan stage: it is not in this
  checkout.

## R-14 — Synthetic pack (FR-026 to FR-029)

- **Decision**: a new generator module `data/synthetic/risk-items.ts` and `data/synthetic/risk-answer-key.ts`, with
  `data/synthetic/config/risk-plan.json` (titles, descriptions, actions, clearing notes and band names written under
  WVR-002, screened and logged in the writing audit), following F-014's `register-items.ts` pattern. Pack version: **the
  next free minor version at this feature's rebase** (F-051 takes 2.11.0 and F-016 takes 2.12.0; DEC-F023-07). Every
  seed is re-derived. The 18 placeholder risks (36 seed rows) are not changed (FR-026, SCH-01).

## Technology choices

No new package, service or runtime. Best-practice notes for reused tools: Vitest for unit, contract, system and security
suites; Playwright with axe for e2e and accessibility (F-013's helpers); openapi-typescript for web types. Versions are in
`plan.md` Technical Context.

## Sources used

As `plan.md` "Sources used".
