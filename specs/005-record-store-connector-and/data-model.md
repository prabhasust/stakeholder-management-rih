# Data Model: Record Store Connector and Data Model (F-005)

**Status**: Ready for review (G3). **Labels**: **Source** (baseline rule with ID), **Decision** (a person's, with date), **Proposal** (this plan's, for confirmation at G3), **Assumption**.

This file is the one place that names the hub's record tables, their fields, data classes and the scope and sensitivity rule for each. The contract (`contracts/record-store-webapi.openapi.yaml`), the canonical model (`packages/canonical-model/`), the connector mapping (`connectors/record-store/mapping.md`) and the records mock all use the names below, spelled the same way.

## 1. Shared vocabulary

| Identifier | Values (key, in order) | Source |
|---|---|---|
| `scope` (record scope) | `network`, `retail-facing` | A-02 (placeholder record scopes, SIM §6.2, SYN §9.3) |
| `scope` (link spanning both) | `network-and-retail-facing`: visible only to a user who holds both scopes | **Decision** Q8 (product owner, G2 approval note, 2026-12-01); the key is a **Proposal** |
| `scope` (reference rows) | `hub-wide`: visible to every hub user; set only by an administrator | **Decision** DEC-F005-01 option A (product owner, plan gate feedback #1, 2026-12-01); stated in FR-014 |
| `sensitivity` | `general` < `sensitive` < `restricted` (shown as General, Sensitive, Ministerial – restricted) | FS §5.4; keys reuse F-003 `Sensitivity` in `data/synthetic/types.ts` |
| `dataClass` | `public`, `general`, `general-personal`, `opinion`, `sensitive`, `restricted`, `security`; `prohibited` is never held | DC standard v2.4.0; **Decision** Q4 (compliance owner, 2026-12-01) |
| `scopeRule` (per table) | `no-parent`, `child-of:<table>`, `link-stricter`, `reference` | **Decision** N1 (product owner, 2026-12-01); `reference` is **Decision** DEC-F005-01 (2026-12-01) |
| Record state | `active`, `archived` (Dataverse `statecode` 0 and 1) | BRU-10; **Decision** Q2 archive only |
| Interaction status | `draft` → `confirmed` | FS §5.2; FS-DM-02 |
| Shared errors | `unauthorised`, `forbidden`, `not_found`, `conflict`, `throttled`, `unavailable`, `timeout`, `bad_data`, `duplicate` | SIM-CON-04; `connectors/shared/types.ts` (F-002) |

Note: `restricted` is both a sensitivity key and a data class. They are different things. A field's data class is fixed by the field and never changes with the record's sensitivity; the record's sensitivity decides only who may open the record (**Decision** CHK003 option A, product owner and compliance owner, plan gate feedback #1, 2026-12-01; the spec's "Data and classification" row says the same). The one field whose class is not a single named value, `AiSuggestion.suggestedValue`, takes the class of the target field named by the same row; that class is fixed for each target field (**Decision** DEC-F005-03, R-11).

## 2. Scope and sensitivity rule per table (for confirmation at G3, as the G2 approval note asks)

**Source**: FR-014, Story 2 scenarios 14 to 18. **Decision** N1 (a) to (c), Q8, DEC-F005-01, CHK005 and DEC-F005-06 (product owner, 2026-12-01). Rows marked **Proposal** are tables the spec does not name; the approver confirms or changes each at G3 (the plan gate feedback #1 confirms DEC-F005-01 and CHK005; the other **Proposal** rows stand until a person changes them).

| # | Table (FS §5.2) | Dataverse table | `scopeRule` | Parent | Basis |
|---|---|---|---|---|---|
| 1 | Stakeholder Group | `srih_stakeholdergroup` | `reference` | — | **Decision** (DEC-F005-01) |
| 2 | Organisation | `account` | `no-parent` | — | Spec scenario 14 |
| 3 | Person | `contact` | `no-parent` | — | Spec scenario 14 |
| 4 | Role | `srih_role` | `reference` | — | **Decision** (DEC-F005-01) |
| 5 | Interaction | `srih_interaction` | `no-parent` | — | Spec scenario 14 |
| 6 | Link | `srih_link` | `link-stricter` | artefact and person | Spec scenario 17; Q8 |
| 7 | Issue | `srih_issue` | `no-parent` | — | Spec scenario 14 |
| 8 | Position | `srih_position` | `no-parent` | — | Spec scenario 14 |
| 9 | Position Version | `srih_positionversion` | `child-of:srih_position` | its position | Spec scenario 15 |
| 10 | Commitment | `srih_commitment` | `no-parent` | — | Spec scenario 14 |
| 11 | Risk | `srih_risk` | `no-parent` | — | Spec scenario 14 |
| 12 | Document | `srih_document` | `no-parent` | — | **Proposal** (a pointer filed under its own scope, like other artefacts) |
| 13 | Relationship Assignment | `srih_relationshipassignment` | `child-of:<stakeholder>` (account or contact) | its stakeholder | **Proposal** (an assignment must never be more visible than the stakeholder it is about; the same parent rule as row 14) |
| 14 | Assessment | `srih_assessment` | `child-of:<stakeholder>` (account or contact) | its stakeholder | **Decision** CHK005 option A (spec scenarios 14 and 15): an assessment is never more visible than the person or organisation it is about |
| 15 | Capture Item | `srih_captureitem` | `no-parent` | — | **Proposal** (staging; the capturing user sets scope) |
| 16 | Briefing Pack | `srih_briefingpack` | `no-parent` | — | **Proposal** |
| 17 | Briefing Source | `srih_briefingsource` | `child-of:srih_briefingpack` | its pack | Spec scenario 15 |
| 18 | AI Suggestion | `srih_aisuggestion` | `child-of:<target record>` | its target record | **Proposal** (a suggestion must never be more visible than the record it would change) |
| 19 | Knowledge Session | `srih_knowledgesession` | `no-parent` | — | **Proposal** |
| 20 | Migration Batch | `srih_migrationbatch` | `no-parent` | — | **Proposal** |
| 21 | Migration Row | `srih_migrationrow` | `child-of:srih_migrationbatch` | its batch | Spec scenario 15 |
| 22 | Topic | `srih_topic` | `reference` | — | **Decision** (DEC-F005-01) |
| 23 | Category | `srih_category` | `reference` | — | **Decision** (DEC-F005-01) |
| 24 | Setting | `srih_setting` | `reference` | — | **Decision** (DEC-F005-01) |
| 25 | AI Field Mode | `srih_aifieldmode` | `reference` | — | **Decision** (DEC-F005-01) |

**What each rule does** (the records mock applies it; the real store enforces it as ADR-001 decides):

- `no-parent`: `scope` and `sensitivity` are required on create. Missing → `bad_data` naming the field (FR-014 a).
- `child-of:X`: if `scope` or `sensitivity` is missing on create, the child takes the parent's. A value sent that differs from the parent's → `bad_data` naming the field; nothing saved (FR-014 b). A child is never more visible than its parent. That stays true after creation because no record's scope or sensitivity can change (RS-13, below): there is nothing to cascade (**Decision** DEC-F005-06 option B, 2026-12-01).
- `link-stricter`: `sensitivity` = the stricter of the artefact's and the person's. `scope` = the shared scope if both are the same; `network-and-retail-facing` if they differ (Q8). A link sent with any other value → `bad_data` naming the field (G2 approval note). Missing values are filled with the stricter value.
- `reference`: `scope` is `hub-wide` and `sensitivity` is `general`. Readable by every hub user; written only by an administrator role (F-006, F-034).
- **No change after creation** (RS-13, **Decision** DEC-F005-06 option B): a request to change `scope` or `sensitivity` of an existing record, of any rule, is refused with `bad_data` naming the field and nothing is saved. The connector refuses it before sending, and the store (the mock, and the real store under ADR-001) refuses it from any other writer. F-005 offers no way to lower, raise or move a scope or level; F-006 designs who may change them and the cascade to children and links. Because no record leaves a scope, "changes since a point" shows only archived records as changed (CHK022).

**An artefact's own scope is set independently of the people it is about** (CHK006). An interaction, issue, commitment, risk or position takes the scope and sensitivity its creator sends (rule `no-parent`); it does not inherit them from the people linked to it. What protects a restricted person is the link, which takes the stricter value (RS-03), so a user who may see the artefact but not the person never finds the link.

**The stricter of, for every pair a link can hold** (CHK037). A link's artefact (interaction, issue, position, commitment, risk or document) and its person are all `no-parent` records, so a `hub-wide` or reference row is never one side of a link.

| Artefact scope, person scope | Link scope |
|---|---|
| Same scope | That scope |
| Different scopes (`network` and `retail-facing`) | `network-and-retail-facing`, visible only to a user who holds both (Q8) |

The link's sensitivity is the higher of the two by the order `general` < `sensitive` < `restricted`, whichever side is higher (a restricted person on a general interaction gives a restricted link; a restricted interaction with a general person gives a restricted link).

## 3. Columns every table has

| Canonical field | Dataverse column | Class | Rule |
|---|---|---|---|
| `id` | `<table>id` (GUID) | general | Generated by the connector on create (UUID v4) so a retried create is detectable (research R-06) |
| `scope` | `srih_scope` (choice) | general | §2 |
| `sensitivity` | `srih_sensitivity` (choice) | general | §2 |
| `owningTeam` | `ownerid` (team) | general | Set by the store to the owning team for the record's scope and sensitivity (MS-17, FR-021). Never sent by the hub |
| `state` | `statecode` | general | `active` or `archived` (FR-003) |
| `version` | `@odata.etag` | general | Sent back as `If-Match` on change (FR-043) |
| `createdOn`, `modifiedOn` | `createdon`, `modifiedon` | general | Read only |
| `changeHistory` | Dataverse audit | security | Read through `readChangeHistory` (FR-028) |

`responsiblePerson` (class `general-personal`, **Decision** compliance owner 2026-12-01) is on every artefact and stakeholder table (rows 2, 3, 5, 7, 8, 10, 11 and 12) as `srih_responsibleperson`, a lookup to the hub user (`systemuser`), separate from `ownerid` (FR-021, FS-DM-08). On Issue, Position, Commitment and Risk, the FS key field "owner" is this column (FS-DM-08: "Owner" means the responsible person).

**Steward, responsible person and the other owner roles** (**Decision** CHK011 option A, product owner, plan gate feedback #1, 2026-12-01). The steward is the person who reviews the record's data (next review date); the responsible person is the accountable hub user; `ownerid` is the owning team the store sets; none of them is the same field.

| Table | `steward` | `responsiblePerson` | Why |
|---|---|---|---|
| Organisation (row 2), Person (row 3) | Yes | Yes | Both roles exist for a stakeholder (FS §5.2: steward; FS-DM-08: responsible person) |
| Interaction (5), Issue (7), Position (8), Commitment (10), Risk (11), Document (12) | No | Yes | Artefacts have an accountable user, no review steward |
| Position Version (9) | No | No: inherited | It reads its position's responsible person; a version has no accountable user of its own |
| Link (6), Assessment (14), Capture Item (15) | No | No | Not an artefact or stakeholder in FR-021's sense. Link: the responsible person of its artefact applies. Assessment: `assessedBy` is the author and the stakeholder's responsible person applies. Capture Item: `user` is the capturing user (**Proposal** for these three, confirmed by CHK011 option A) |
| Reference rows and other tables | No | No | Not a stakeholder or artefact |

## 4. Tables and key fields

Classes are from the spec's "Data and classification" table (sources DC, **Decision** or **Proposal** as recorded there). The nine fields that were unclassified (OI-02) are classified by the compliance owner as research R-11 recommends (**Decision** DEC-F005-03, plan gate feedback #1, 2026-12-01, under DC-02). They are marked **[R-11]** below and are in the contract, the mapping and the seed. Their classes: interaction summary, decisions and outcomes, issue description, commitment description and closure note, risk actions and briefing pack body `sensitive`; capture item proposed summary and fields and migration row data `restricted`; knowledge session transcript link `general`; AI suggestion suggested value the class of its target field.

| Table | Canonical field → Dataverse column (class) |
|---|---|
| Stakeholder Group | `name` → `srih_name` (general); `description` → `srih_description` (general); `parentGroup` → `srih_parentgroup` (general); `liveFromRelease` → `srih_livefromrelease` (general); `active` → `srih_active` (general) |
| Organisation | `name` → `name` (public); `group` → `srih_group` (general); `parentOrganisation` → `parentaccountid` (general); `organisationType` → `srih_organisationtype` (general); `status` → `srih_status` (general); `steward` → `srih_steward` (general-personal); `nextReviewDate` → `srih_nextreviewdate` (general) |
| Person | `givenName` → `firstname`, `familyName` → `lastname`, `fullName` → `fullname` (read only) (general-personal); `organisation` → `parentcustomerid` (general-personal); `positionTitle` → `jobtitle` (general-personal); `branch` → `srih_branch` (general-personal); `workEmail` → `emailaddress1` (general-personal); `workPhone` → `telephone1` (general-personal); `personType` → `srih_persontype` (`external`, `internal`) (general-personal); `personStatus` → `srih_personstatus` (`active`, `moved`, `left`) (general-personal); `steward` → `srih_steward` (general-personal); `nextReviewDate` → `srih_nextreviewdate` (general-personal); `source` → `srih_source` (general-personal); `verified` → `srih_verified` (general-personal); `hubUser` → `srih_hubuser` (general-personal; internal people only, one-to-one, FR-022). **No role field** (FR-015) |
| Role | `name` → `srih_name`; `side` → `srih_side` (`stakeholder`, `client`); `description` → `srih_description`; `active` → `srih_active`; `order` → `srih_order` (all general) |
| Interaction | `subject` → `srih_subject` (general); `topics` → N:N `srih_interaction_topic` (general); `interactionType` → `srih_interactiontype` (general); `occurredAt` → `srih_occurredat` (general); `sourceType` → `srih_sourcetype` (general); `sourceLink` → `srih_sourcelink` (general); `status` → `srih_status` (`draft`, `confirmed`) (general); `notes` → `srih_notes` (opinion); `stakeholderViews` → `srih_stakeholderviews` (opinion); `sentiment` → `srih_sentiment` (opinion); `summary` → `srih_summary`, `decisions` → `srih_decisions`, `outcomes` → `srih_outcomes` (sensitive) **[R-11]** |
| Link | `person` → `srih_person` (general); `artefact` → `srih_artefact` (polymorphic: interaction, issue, position, commitment, risk, document) (general); `linkType` → `srih_linktype` (general); `role` → `srih_role` (general); `roleSource` → `srih_rolesource` (`user`, `ai-confirmed`) (general); `linkDate` → `srih_linkdate` (general) |
| Issue | `title`, `issueType`, `category`, `status` → `srih_title`, `srih_issuetype`, `srih_category`, `srih_status` (general); `stateOfPlay` → `srih_stateofplay` (sensitive); `description` → `srih_description` (sensitive) **[R-11]** |
| Position | `title`, `positionType`, `issue`, `currentApprovedVersion`, `status`, `nextReviewDate` → `srih_title`, `srih_positiontype`, `srih_issue`, `srih_currentapprovedversion`, `srih_status`, `srih_nextreviewdate` (general); `approver` → `srih_approver` (general-personal) |
| Position Version | `position`, `versionNumber`, `status`, `locked`, `submittedOn`, `approvedOn` (general); `body` → `srih_body` (sensitive); `submittedBy`, `approvedBy` (general-personal) |
| Commitment | `title` (general); `madeBy` (`client`, `stakeholder`), `dueDate`, `status`, `sourceInteraction` (general); `consulted`, `informed` → N:N to `systemuser` (general-personal); `description` → `srih_description`, `closureNote` → `srih_closurenote` (sensitive) **[R-11]** |
| Risk | `title`, `category`, `likelihood` (1–5), `consequence` (1–5), `rating` (calculated, read only), `status`, `escalated`, `escalatedOn` (general); `description` → `srih_description` (sensitive); `escalatedTo` (general-personal); `actions` → `srih_actions` (sensitive) **[R-11]** |
| Document | `title`, `url`, `driveItemId`, `documentType`, `documentDate`, `sensitivityLabel` (general) |
| Relationship Assignment | `stakeholder` (polymorphic account or contact), `internalUser`, `assignmentType` (`primary-owner`, `secondary`, `steward`), `start`, `end` (general-personal) |
| Assessment | A child of its `stakeholder` (account or contact; scope and sensitivity from it, RS-02). `stakeholder`, `assessedBy`, `assessedOn` (general-personal); `statusRating`, `sentiment`, `comment`, `power`, `proximity`, `interest`, `urgency` (1–5), `priorityScore` (calculated, read only) (opinion) |
| Capture Item | `sourceType`, `sourceReference`, `status` (`new`, `confirmed`, `dismissed`) (general); `proposedMatches`, `user` (general-personal); `proposedSummaryAndFields` → `srih_proposedsummaryandfields` (restricted) **[R-11]** |
| Briefing Pack | `subject`, `timeFrame`, `roleFilter`, `status` (`ai-draft`, `reviewed`), `generatedOn`, `exportLink` (general); `generatedBy` (general-personal); `body` → `srih_body` (sensitive; a pack drawing on restricted records takes the pack's own sensitivity at record level) **[R-11]** |
| Briefing Source | `briefingPack`, `sourceRecord`, `quotedLineReference` (general) |
| AI Suggestion | `targetRecord`, `field`, `sources`, `action` (`accepted`, `edited`, `rejected`), `time` (general); `user` (general-personal); `suggestedValue` → `srih_suggestedvalue` (the class of the target field named by `targetRecord` and `field`; fixed for each target field; secured like any opinion column when that class is `opinion`) **[R-11]** |
| Knowledge Session | `participant`, `facilitator` (general-personal); `date`, `recordsProposed`, `recordsConfirmed` (general); `transcriptLink` → `srih_transcriptlink` (general; a pointer, not the transcript) **[R-11]** |
| Migration Batch, Migration Row | `source`, `status`, `matchResult`, `verified` (general); `rowData` → `srih_rowdata` (restricted; Migration Row only) **[R-11]** |
| Topic, Category | `name`, `parent`, `active` (general) |
| Setting | `key`, `value`, `description` (general) |
| AI Field Mode | `table`, `column`, `mode` (`off`, `suggest`, `auto`), `approvedOn` (general); `approvedBy` (general-personal). `auto` is held as a value but never set in this build (manifest decision 1) |

**Calculated fields** (`risk.rating`, `assessment.priorityScore`): F-005 holds the read-only column and does not calculate it. FS §5.2 gives no formula. The feature that carries each one sets it when it saves the record: F-023 (Risk and escalation register) for `risk.rating`, F-025 (Priority, relationship status and heat map) for `assessment.priorityScore` (**Observed** titles in `features.yml`; **Inferred** that these are the owners, as no entry names the calculation).

**Not held (FR-023, FS-DM-07)**: no canonical field, contract property or seed value for a government or financial identifier, health record or personal contact detail. The standard Contact table has platform columns of that kind (for example `governmentid`, `birthdate`, `mobilephone`, `address1_*`); the contract refuses them as undeclared properties and the mapping never names them. The connector cannot read or write them: they are not mapped, and the contract refuses them (**Decision** DEC-F005-04, accepted as research R-16 recommends, 2026-12-01). Securing those columns in the real store (a column security profile no hub role holds, removed from forms and views) belongs to the new Dataverse solution feature (DEC-F005-02).

**Opinion fields and column security**: every `opinion` field is a secured column; a user without the column profile gets it as `null` (FR-024, FR-029). Which roles hold the profile is F-006. **Proposal**: the profile covers all `opinion` fields, not only the four the spec names, so one rule applies. An AI suggestion's suggested value follows the class of its target field (RS-10).

## 5. Business rules the records mock applies (FR-032)

Each rule has one identifier used in the mock's rule list (`mocks/record-store/SPEC.md`), its tests and the answer key. FR-032 names the rules the list must hold at least; RS-10 is also required by FR-029 and FR-024 (hidden fields come back empty), and RS-12 by FR-003 (archive hides from default views), so the plan's list is FR-032's list plus those two, plus RS-13 (a change to scope or sensitivity after creation is refused; FR-014 (d), **Decision** DEC-F005-06 option B). Thirteen rules in all, RS-01 to RS-13.

| Rule ID | Rule | Refusal | Source |
|---|---|---|---|
| RS-01 | `no-parent` record created without `scope` or `sensitivity` | 400 → `bad_data`, field named | FR-014 a |
| RS-02 | Child takes parent's scope and sensitivity (a position version, briefing source, migration row, assessment, relationship assignment or AI suggestion); a differing value is refused | 400 → `bad_data`, field named | FR-014 b |
| RS-03 | Link takes the stricter of artefact and person; any other value is refused | 400 → `bad_data`, field named | FR-014 c; Q8 |
| RS-04 | A link has exactly one role, and the role's side matches the person's type | 400 → `bad_data` (`srih_role`) | FR-016 |
| RS-05 | An interaction moves to `confirmed` only with one internal person link and, unless its type is internal-only, one external person link | 400 → `bad_data` (`srih_status`); stays `draft` | FR-017 |
| RS-06 | Required fields present and choice values on their list | 400 → `bad_data`, field named | FR-025 |
| RS-07 | A retired (inactive) role or reference value is refused on a new record or link; existing ones keep it | 400 → `bad_data`, field named | FR-026 |
| RS-08 | Undeclared properties (including prohibited-data columns) are refused | 400 → `bad_data`, field named | FR-023 |
| RS-09 | A user sees a record only if they hold its scope (both scopes for `network-and-retail-facing`) and are cleared to its sensitivity; otherwise read by id returns 404 and list and search leave it out. The same rule applies to the search `Count`, the change feed, the change history of that record (404, the same as a missing id, never an empty list) and, in the mock, delete | 404 → `not_found`; omitted from lists, counts and feeds | FR-029 |
| RS-10 | Secured (`opinion`) columns return `null` to a user without the column profile, and are not searched for that user. An AI suggestion's `suggestedValue` is secured when the class of its target field is `opinion` | — | FR-024, FR-029 |
| RS-11 | A change carrying an out-of-date `If-Match` version is refused; the earlier change stays | 412 → `conflict` | FR-043 |
| RS-12 | Archive sets `statecode` to archived; default lists leave archived records out, and search never returns them. No restore, and archiving a parent does not archive its children or links (CHK023 option A) | — | FR-003 |
| RS-13 | A change to `scope` or `sensitivity` of an existing record is refused; the record, its children and its links keep their values | 400 → `bad_data`, field named (`SRIH:RS-13:<column>`) | FR-014 d; **Decision** DEC-F005-06 option B |

## 6. Records seed (pack-derived)

**Source**: FR-036 to FR-041; SYN-SEED-01 to SYN-SEED-05; SYN §9.6. The seed file is `data/synthetic/seeds/sys-006.json`, built by `npm run generate`. Contract: `contracts/records-seed.schema.json` (a profile of F-003's `mock-seed.schema.json`; it adds no top-level field).

| Seed element | Rule |
|---|---|
| `packVersion` | The new pack version (**Proposal**: `1.1.0`). The mock refuses a seed whose `packVersion` differs from `data/synthetic/generated/pack.json` |
| `records[]` | One item per pack hub record of the nine kinds, plus the 2 fault fixtures. `mockSeedForm` is the Dataverse Web API row (contract schema of its table); `realInterfaceForm` is the same row as a person would load it into the sandbox; both carry the same content (FR-039) |
| `records[].scope`, `sensitivity` | As §2; for links, the stricter value |
| `records[].responsiblePersonId` | A seeded hub user |
| `records[].permittedViewers` | Every seeded user who may see the item under RS-09, computed by the generator; a test checks the mock's decision equals this list for every item |
| `records[].dateOffset` | Days from T; re-based at run start |
| Fault fixtures | `FAULT-SYS006-DUPLICATE` (an item the mock returns twice in duplicate mode) and `FAULT-SYS006-MALFORMED` (a row that fails its table schema, returned in bad-data mode); listed, and left out of counts |

**Minimum counts** (FR-041, **Decision** Q1 and N2): for each of the nine kinds, at least one record for each of the six combinations of `network`/`retail-facing` × `general`/`sensitive`/`restricted` (54 records); the pack's CON-08 access plants (DEC-F005-16: four in pack 2.1.0, not 20; an access plant is an ordinary seeded record and may also count among the 54; **Decision** CHK007 option A); 2 fault fixtures; canaries: one at `restricted` in each of interactions, commitments, issues, positions (version body), risks and assessments, at least one in each of `network` and `retail-facing`, and one link to a canary-bearing `restricted` artefact; and at least one link between a `network` artefact and a `retail-facing` person, so the Q8 rule (T-SCP-05) is exercised on seeded data, with the both-scopes user seeing it and a one-scope user not (**Proposal**, one record above the FR-041 minimum, derived from the Q8 decision). Canaries go only in classified free-text fields (§4). With the nine fields classified (DEC-F005-03), the commitment canary goes in `srih_description` and the issue canary in `srih_description` (both `sensitive`) at `restricted` sensitivity; the interaction canary may use `srih_summary`, the risk canary `srih_description` or `srih_actions`, the position canary the version `srih_body`, and the assessment canary `srih_comment` (opinion). No canary goes in a `restricted`-class field (capture item and migration row staging), which are not among the six canary kinds. Assessment items take their scope and sensitivity from their stakeholder (RS-02), so an assessment canary needs a `restricted` stakeholder in the same scope.

**Seeded hub users** (**Proposal**, synthetic test configuration, not a decision on who gets clearance in the product, which is F-006): at least one user for each attribute combination the access plants need: `network` cleared to `sensitive`; `network` cleared to `restricted`; `retail-facing` (probe) cleared to `sensitive`; both scopes cleared to `restricted` (Executive); one user without the opinion column profile; one UST support administrator with no scope. Each carries persona type from SIM §6.2, scopes, clearance and column-profile flag.

## 7. Answer-key entry for connector tests (FR-040)

**Source**: SYN-KEY-06. F-005 adds one optional field to F-003's `AnswerKeyRecord` (`data/synthetic/types.ts`): `connectorTests`, a list of `{ testId, personaId?, expected }` where `expected` is one of `returned`, `not-returned`, `field-empty`, `refused-bad-data`, `listed-once`, `bad-data-reported`. `seededBackends` lists `SYS-006` only for items in the records seed. Canary phrases are listed in the answer key with their item ids (`canaries`), never in the seed's metadata. The answer key is never read by the mock or the hub (SYN-KEY-04); a test proves it.

## 8. State transitions

- Record: `active` → `archived` (archive). No transition back (no restore), no cascade to children or links, and no hard delete in F-005 (**Decision** Q2, CHK023 option A). An archived row is listed only with `includeArchived` and is not searched.
- Scope and sensitivity: no transition after creation (RS-13). Who may change them, and the cascade to children and links, is designed in F-006.
- Interaction: `draft` → `confirmed` only through RS-05. Other status changes are not designed here; the features that carry interaction history and capture set them.
- Mock run (reused from F-002): `created → ready → fault-active → ready → ended`; reset returns the records state to the re-based seed.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/005-record-store-connector-and/spec.md` | G2-approved, changed by plan gate feedback #1 | `00f0192541f6` |
| `governance/approvals/005-record-store-connector-and/G2.yaml` | 2026-12-01 | `9036ddd61121` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/semantics/canonical-model-and-mapping.md` | 2.4.0 | `bfdf17b74b49` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json` | F-003 | `db5734ae0c5a` |
