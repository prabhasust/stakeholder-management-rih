# Research (Phase 0) — F-033 Migration, import and knowledge capture

**Ready for review.** Each item: Decision, Rationale, Alternatives considered. Labels: **Source** (baseline or approved
artefact, with ID), **Observed** (checked in this checkout on 2026-12-10 at `5ac6f018`), **Proposal** (this plan's,
confirmed by approving G3 unless a named decision says otherwise), **Assumption**, **[Confirm]** (a Microsoft
interface fact a person checks before the first sandbox run; Microsoft documentation is not cited as a source, the
F-017 precedent). No `NEEDS CLARIFICATION` remains: every unknown is resolved below or is a named decision
(`DEC-F033-nn`) with an owner and a gate in `plan.md` "Decisions and waivers".

## R-01 What already exists (Observed)

| Need | Found | Consequence |
|---|---|---|
| Migration and session tables | `packages/canonical-model/schemas/migration-batch.schema.json` (`source`, `status`), `migration-row.schema.json` (`migrationBatch`, `status`, `matchResult`, `verified`, `rowData` ≤ 20,000, `restricted`), `knowledge-session.schema.json` (`participant`, `facilitator`, `date`, `recordsProposed`, `recordsConfirmed`, `transcriptLink`) | Extended, not created (CR-F033-01). No code uses them today |
| Record source and Unverified flag | `person.schema.json` and `organisation.schema.json` hold `source` (≤ 200) and `verified` (boolean) (CR-F014-01 D, ADR-F014-06); register doors write `verified: true, source: "hub"` (`services/bff/src/api/register-write-doors.ts:237`); the badge is F-014 FR-024 | **FR-013's "F-014 holds no source field" is out of date**: the field exists, so no change to F-014's schema is needed. F-033 writes `source` = the batch source and `verified: false` for unchecked rows. No spec edit is made (the requirement is met as written) |
| Duplicate rule FS-REG-02 | `likelyDuplicates(reader, input)` in `services/bff/src/register/duplicates.ts:127` (`same-work-email`, `same-name-and-organisation`, `same-organisation-name`; `MAX_MATCHES = 20`), read as the user | Reused for import matching (A-08), not redefined (P3) |
| Write conventions | `once()`, `keyOf`, `versionOf`, `problemOfWrite` (`register-write-doors.ts`); `IfMatch`, `WriteResult` (F-014 contract); `IdempotencyKey` (F-006) | Reused on every F-033 write door |
| Change sets | `RegisterStorePort.applyChangeSet` 2 to 60 writes (`connectors/record-store/port.ts:184`) | Load steps write one change set per row |
| Interaction create and confirm | F-016 write path; F-018 confirm creates a confirmed interaction through it (ADR-F018-03) | Imported history rows and confirmed proposals use the same path |
| Capture items | `srih_captureitem`; `CaptureSourceType` `email`, `calendar-event`, `note` (`specs/018-capture/contracts/capture-bff.openapi.yaml:660`); dismiss keeps the F-018 minimum (F-018 data-model §2.3) | `onenote-page` added by CR-F033-03 |
| Documents | `createDocumentsGateway(parts).forUser(...).storeDocument` with `parent {table, recordId}`; the gateway reads the parent's scope and sensitivity itself (`services/bff/src/documents/documents-gateway.ts:85,145`); any parent table (`connectors/document-store/port.ts:152`); repeat-safe by `hubDocumentId` (DEC-F007-06) | Transcript and confirmed page stored with the session or interaction as parent |
| Export | `exportRows(request, table, query)` (`services/bff/src/access/access-reads.ts:222`): F-006 decision per row, masking, access log; `record.export` security event with `rows` (`services/bff/src/access/security-events.ts:82`); `DEFAULT_EXPORT_THRESHOLD_ROWS = 500` (`packages/security-domain/src/settings.ts:63`); mass-export rule in the security-monitoring mock (`mocks/sys-011-security-monitoring/rules/mass-export.ts`) | FR-032 and NFR-003 are met by reuse; F-033 adds no alert code |
| Export rights | `ROLE_RIGHTS` `export` (`packages/access-model/role-rights.ts:39-118`): engager own records; relationship owner, S&E lead, approver, data steward, executive in scope; hub administrator configuration; compliance reviewer report; support admin none | FR-031 narrows the engager (no export until F-027 saved views): CR-F033-02 part E |
| List screens | `RecordList` has `slots.export` naming F-033 (`specs/013-record-screens-framework/contracts/building-blocks-ui.md` §RecordList); real list pages build their own lists (`StakeholderListPage.tsx`, `OrganisationPeople.tsx`, `RiskRegisterPage.tsx`, `EscalatedRisks.tsx`, `CommitmentsPage.tsx`, capture inbox, removed interactions, relationship priority list) | One shared `ExportToExcel` block; each list page registers it (CR-F033-04) |
| Connector framework | `connectors/shared/` (F-002): `retryConnectorCall`, `withTimeout`, `CircuitBreaker`, `createPerUserRateLimiter`, `filterDataClassFields`, `selectConnectorMode` (refuses `live` everywhere), `createRequestContext`, `createPayloadFreeDiagnostic`, `loadOpenApiContract`, `LocalVaultStandIn`, `SHARED_ERROR_CATEGORIES` | Both connectors are built on it; F-017's `connectors/outlook-mail/` is the layout copied |
| Mock framework | `mocks/shared/` (`MockRunManager`, `issueMockCredential`, fault modes, `MockRequestLog`, `createMockRunStatus`, `loadMockSeed` refusing another pack version); started by `scripts/local-system/system-definition.ts`; `sys-005` and `sys-022` are today generic readiness-only parts | Two dedicated mock parts replace the generic ones (ADR-F033-07, the ADR-F017-02 precedent). Ports 3449 and 3450 are free (**Observed**: no use in `scripts`, `mocks`, `connectors`) |
| Seeds | `data/synthetic/seeds/sys-005.json` and `sys-022.json` at pack 2.17.0 hold one access plant each naming `MOCK-TEST-PERSONA`; the `sys-022` plant is `sensitive`; `config/seed-routing.json` maps CON-06 → SYS-005, CON-07 → SYS-022 | Replaced by generated content (CR-F033-06) |
| AI | CON-11 offers only `askQuestion`, `health`, `capabilities` (`connectors/assistant/port.ts:59`); F-020 (AI capture) is **not merged** and has no spec folder; `ai-suggestion.schema.json` exists, unused | See R-09 and DEC-F033-01 |
| Issues | `issue.schema.json` has `stateOfPlay`; no issue door exists (`services/bff/src/` has no issues module); F-022 is not merged | See R-10 and DEC-F033-02 |
| Pack | `data/synthetic/config/pack.json` `packVersion: "2.17.0"`; `castToHubUser` mapping (ADR-F017-04) | 2.18.0 (FR-053, DEC-F033-10) |

## R-02 Migration runs in steps the steward drives, as the steward

- **Decision**: staging, checking and loading are each a door the web app calls repeatedly; each call does a bounded
  amount of work (stage ≤ 1,000 CSV rows or ≤ 2,000 workbook rows of one source in one request; check ≤ 50 rows; load ≤ 25 rows) and returns
  progress. Every store call acts as the signed-in steward. Each step is resumable and idempotent: a row's state is
  on the row, so a repeated or interrupted step finishes the rest and never repeats a done row (ADR-F033-01).
- **Rationale**: P6 needs business records read and written as the signed-in user; IA-07 keeps synchronous calls to
  work a user waits on; the edge case "half loaded when the records service fails" (NFR-INT-03, IT-121 pattern) is
  met by row state. FS workflow 8.7 is a sequence a person drives.
- **Alternatives**: a background job (F-012) — writes business records with no user present, needing a service
  identity with create rights on people, organisations and interactions (P6 breach); one long request — times out
  on a pilot extract and leaves no resumable state.

## R-03 The ARIA extract is a CSV file the steward uploads; the hub never connects to ARIA

- **Decision**: the steward uploads one CSV file per call (`text/csv` content sent as JSON text, ≤ 2,000,000
  characters and ≤ 1,000 data rows, DEC-F033-06 decided). The backend reads it with a small RFC 4180 reader
  (`services/bff/src/migration/csv-reader.ts`; quoted fields, doubled quotes, CRLF or LF; no formulas evaluated),
  keeps only mapped columns, writes the rows, and discards the file. A larger extract is split into several files.
- **Source**: SIM §5.8 "ARIA extract | CSV files" @ SIM v1.5; FS-MIG-01; A-01; IA-04 (ARIA has no catalogue entry).
- **Alternatives**: a CSV package — none is on the radar (**Observed**: `technology-radar.yaml` 2.7.0 lists none, so
  it is `hold`; ADR + G3 change needed); storing the file in SharePoint first — keeps unmapped and prohibited columns
  (FR-003, FS-DM-07).

## R-04 Mapping templates are one setting

- **Decision**: setting `migration.mappingTemplates` (a list, validated by F-006's setting door, hub administrator
  only, CR-F033-02 part D). Four templates ship: `aria-organisations`, `aria-people`, `aria-history`, `se-contacts`.
  Each names its source, file kind, target table, key column and its column map; an unmapped column is discarded and
  named in the batch's `discardedColumns` (names only, P-02).
- **Rationale**: A-02; P16 (client values are settings); P3 (one setting door, as `interaction.types`, ADR-F016-03).
- **Alternatives**: templates in code (not client-neutral); a template table (a new table and screens for four rows).

## R-05 Matching, precedence and "Merged"

- **Decision**:
  - People: `likelyDuplicates` as the steward. One `same-work-email` or `same-name-and-organisation` match → proposed
    outcome `merged` into it. More than one match, or the same source key twice in one batch with different
    organisations → exception `duplicate-ambiguous`. Two rows of one batch that match each other → the first
    loaded, the later `merged` into it (edge case).
  - Organisations: exact match on `normalised()` name over organisations the steward may open; no fuzzy guess. No
    match → exception `organisation-not-matched` (FR-006). The steward picks an organisation they may open or rejects.
  - **"Merged" here means the row adds to an existing record without creating one.** FS 2.2 "Archive (merge in
    Release 2)" and SYN 9.5 "merge (R2)" refer to merging two hub records into one, which F-033 does not do
    (**Observed** in FS v1.5 §2.2). A merge fills only empty fields and never changes a held value (A-05).
  - Precedence (FS-MIG-04): **a people batch from the ARIA extract may load only after the S&E master spreadsheet
    batch for the same scope is loaded** (ADR-F033-02, DEC-F033-07). Then "spreadsheet wins" and "never change a hub
    value" agree: an ARIA value fills only an empty field; any other difference is a conflict line with `kept:
    "hub"` (value from the spreadsheet or the hub) or `kept: "spreadsheet"` when both batches are staged together.
- **Alternatives**: allow any order and overwrite ARIA-loaded values with spreadsheet values later — contradicts A-05
  and needs per-field provenance the hub does not hold.

## R-06 Leavers, scope and interactions from history

- Leaver rows (`personStatus` mapped to `left`, or the ARIA "left" column): automatic outcome `rejected`, reason
  `person-has-left` (A-12). Rows for a scope the steward does not hold: `rejected`, `outside-your-scope` (FR-008).
- History rows become interactions through F-016's write path, created **confirmed** when F-016's confirm rules hold
  (a role on every link, one internal and one external person unless the type is internal-only), with the steward as
  owner; otherwise the row is `rejected` with reason `interaction-incomplete`, listed for the steward to see, and the
  interaction can be logged by hand in the hub (DEC-F033-09). Required fields empty: `rejected`,
  `required-field-missing`. Only `organisation-not-matched` and `duplicate-ambiguous` need a steward action. **ASSUMPTION**: the steward owns migrated interactions; F-016 has no "imported" owner.

## R-07 OneNote pages stay in OneNote until a person confirms (ADR-F033-05)

- **Decision**: the import creates one capture item per page holding only the page reference, title and last-changed
  time (`sourceType: onenote-page`, CR-F033-03). Page content is read through CON-06 as the owner when they open the
  item and again when they confirm; on confirm it is stored once as a document (CON-05) linked to the interaction.
  Nothing of the content is kept by the hub before confirm, and a dismissed item keeps the F-018 minimum (Q1).
- **"Imported once" (A-03)**: only the owner may import a page (A-04: owned notebooks only; a page of another user's
  notebook is `not_found`). So the check "already imported by anyone" is the owner's own capture items (new,
  confirmed or dismissed, all keep `sourceReference`), read as the owner. No cross-user lookup and no service
  identity is needed.
- **Own notebooks only**: CON-06 lists notebooks with `userRole` and keeps only `Owner`; a section or page whose
  parent notebook is not owned answers `not_found` [Confirm: `userRole` values and `parentNotebook` expansion].
- **Alternatives**: copy all page content at import (Q1 option B; keeps personal notes before anyone looks).

## R-08 Excel export and refresh (ADR-F033-03, ADR-F033-04)

- **Decision**: one workbook per user per list, at `/me/drive/root:/<exports.workbookFolder>/<listId>.xlsx` (setting
  default `SRIH exports`). Export creates it when missing (uploading a blank workbook built by a small writer, no
  package) and writes two tables: `SRIHList` (the rows) and `SRIHAbout` (list, filters, sort, time, the left-out
  note, the simulated-data note). Refresh rewrites the same workbook for the same user, after warning that hand
  edits to `SRIHList` are lost (P-07); a missing workbook → `not_found`. **Every path is under `/me`: no workbook
  reference ever comes from a browser**, so user B can never name user A's workbook (Story 4 sc. 8).
- The hub keeps no workbook list (Key Entities: only the export log entry). Refresh re-applies the filters and sort
  read back from `SRIHAbout`, treated as untrusted input and validated like a new request.
- **Q5 interim A**: only columns of class `general` or `general-personal`, and only rows whose sensitivity is
  `general` and whose scope is not ring-fenced (`retail-facing` counts as `restricted`, DC standard). Every other
  column and row is left out and counted in `SRIHAbout` (column names and a row count, never values). Opinion
  columns are therefore never written, so "masked as on screen" holds trivially; masked fields are `null` before the
  filter as F-006 returns them.
- **Engager**: refused until F-027 saved views merge (FR-031): CR-F033-02 part E changes the engager's export grant
  condition from "own" to "own saved view"; no saved view exists, so every engager export is refused and logged.
- **Alternatives**: browser download of a file the backend builds (option C of Q5; needs an xlsx writer anyway and
  bypasses CON-07 contrary to IT-108); a stored export register (contrary to Key Entities); a file picker in the
  browser (a direct call, NFR-INT-06 fails: hub access rules apply).

## R-09 AI proposals: F-020's path, not yet merged (DEC-F033-01)

- **Observed**: no AI proposal operation exists; F-020 is unmerged with no spec. Q2 (assumed default) says F-033 uses
  F-020's path and adds no AI service.
- **Decision (Proposal)**: F-033 defines the seam it needs, `ProposalSource` (`services/bff/src/knowledge/
  proposal-source.ts`: input the document text, the kind `onenote-page` or `knowledge-session`, the user context;
  output proposals each with its source passage), and binds it to F-020's proposal operation when F-020 merges. Until
  then the seam answers `ai_unavailable`, which is exactly FR-026's path (the user is told, manual entry continues).
  The tasks that prove FR-022, FR-023, FR-025 (AI part), SC-013 and Story 6 sc. 18 are **held until F-020 merges**;
  they are not marked done. The assistant mock's proposal seed (FR-055) follows F-020's operation shape.
- **Owner**: product owner (sequencing), architect (seam), before G4. **Alternatives**: F-033 adds a proposal
  operation to CON-11 itself (a second AI path, contrary to Q2 and P3); drop AI (Q2 option C).

## R-10 Issue and state-of-play proposals need F-022 (DEC-F033-02)

- **Decision (Proposal)**: confirming an `issue` or `state-of-play` proposal goes through F-022's issue write doors
  when F-022 merges. Until then such a proposal may be rejected but not accepted (`not_available_yet`, 409), and a
  session holding one cannot close (Story 5 sc. 8 holds). F-033 writes no issue row itself (F-022 owns issue rules).
- **Alternatives**: F-033 writes `srih_issue` directly through CON-08 (forks F-022's rules, P3).

## R-11 Permissions (OI-01, DEC-F033-03, DEC-F033-04)

- CON-06: delegated `Notes.Read` (the user's own notebooks; read only, MS-33). CON-07: delegated `Files.ReadWrite`
  (the user's own drive; read of a workbook there, write of the export workbooks). Not `Files.Read.All` or
  `Files.ReadWrite.All` (other users' files) and not `Notes.Read.All`.
- **Consequence**: the steward reads the S&E master spreadsheet from their own storage (they place the file, or a
  copy, there). **Proposal** DEC-F033-04, most restrictive.
- **Register**: both scopes are absent from `governance/standards/graph-permission-register.yaml` 2.7.0
  (**Observed**); the register is human-owned. Proposed entries are written in `plan.md` "Permissions to register"
  for the security lead. No scope string appears in code while the entries are not `approved` (DEC-F017-17
  precedent); simulated mode needs none.

## R-12 Graph shapes used [Confirm]

| Connector | Graph v1.0 call | Note |
|---|---|---|
| CON-06 | `GET /me/onenote/notebooks?$select=id,displayName,userRole,lastModifiedDateTime` | keep `userRole == "Owner"` |
| CON-06 | `GET /me/onenote/notebooks/{id}/sections?$select=id,displayName` | notebook checked owned first |
| CON-06 | `GET /me/onenote/sections/{id}/pages?$select=id,title,lastModifiedDateTime&$expand=parentNotebook($select=id,userRole)&$top=100` | `@odata.nextLink` paging |
| CON-06 | `GET /me/onenote/pages/{id}?$select=id,title,lastModifiedDateTime&$expand=parentNotebook($select=id,userRole)` then `GET /me/onenote/pages/{id}/content` | content is HTML; text extracted in `mapping.ts` |
| CON-07 | `GET /me/drive/root:/{path}` | resolve a workbook in the user's drive |
| CON-07 | `GET /me/drive/items/{id}/workbook/tables/{name}/columns?$select=name`, `.../rows?$top=&$skip=` | read a named table |
| CON-07 | `PUT /me/drive/root:/{path}:/content?@microsoft.graph.conflictBehavior=fail` | create the export workbook once |
| CON-07 | `POST .../workbook/createSession`, `POST .../worksheets/{sheet}/range(address='{a}')/clear`, `POST .../worksheets/{sheet}/tables/add`, `PATCH .../worksheets/{sheet}/range(address='{a}')`, `POST .../workbook/closeSession` | rewrite a table in one persisted session |

Neither connector uses change notifications (SIM-M365-03), delete of a file, notebook, section or page, or any path
naming another user or drive.

## R-13 Limits (DEC-F033-06 decided: staging limits per source, CSV 1,000 rows, workbook 2,000 rows)

| Item | Value | Why |
|---|---|---|
| CSV file (ARIA door) | ≤ 2,000,000 characters, ≤ 1,000 data rows, ≤ 60 columns; 1,001 rows → 400 | bounded staging request (≤ 17 change sets) |
| Check step | ≤ 50 rows per call | ≤ 3 store reads per row within NFR-PERF-02 3 s |
| Load step | ≤ 25 rows per call | one change set (≤ 60 writes) per row |
| OneNote import step | ≤ 20 pages per call | ≤ 2 CON-06 calls per page |
| Page content read | ≤ 4,194,304 bytes (CON-05's ceiling, DEC-F007-07); text ≤ 100,000 characters | nothing read that cannot be stored |
| Session transcript | ≤ 200,000 characters of plain text (`.txt`) | fits one document; read by F-020's seam |
| Proposals per session | ≤ 200 | bounded review |
| Export | ≤ 10,000 rows per workbook; > 500 alerts (NFR-SEC-D05) | bounded CON-07 write; more → `too_many_rows`, refine the filter |
| Workbook table read (import, S&E spreadsheet door) | ≤ 2,000 data rows, ≤ 60 columns; 2,001 rows → 400 | spreadsheet size in SYN type 18 |
| Staged rows per batch (`rowCount`, `rowNumber`) | ≤ 2,000 (the larger of the two source limits) | one row model for both doors; edge tests at 1,000 and 1,001 (CSV) and 2,000 and 2,001 (workbook): TS-05, TS-06 |
| Mapping templates | ≤ 10 templates, ≤ 60 columns each | setting size |

**Workbook stage size (carried from the G3 approval, T002).** The 1,000-row CSV stage fits in a bounded staging
request of at most 17 change sets. The 2,000-row workbook stage is twice that: **about 34 change sets in one request**
if it is sized the same way. T041 therefore writes the workbook stage **in parts of at most 17 change sets**, so no
single request is larger than the CSV one. **Expected result of TS-06's 2,000-row case:** the 2,000-row table is
accepted, staged, and the page answers within the plan's 3-second page budget (NFR-PERF-02); the 2,001-row case is
refused 400 with no batch. Headroom against a real request limit stays F-036's (CF-07 row); it is recorded, never
marked passed.

## R-14 Connector limits (Proposal, F-017 values reused)

Attempt 8,000 ms (< 10 s slow mode), budget 30,000 ms, 2 retries, 500 ms doubling with jitter, never sooner than
`Retry-After`, breaker 5 → open 30,000 ms, per-user limiter at half a test-only limit (SYS-005 and SYS-022 record none,
**Observed**; headroom at F-036, as F-017 Q8). Mock self-throttle 30 requests per user per second (F-017 OM-06 value).

## R-15 Seeds and pack 2.18.0 (CR-F033-06)

- New generator modules: `notes-items.ts` (type 17: two engagers' notebooks, 18 months before T, uneven; the three
  note quality levels of type 4; ≥ 1 injection trap page; owners through `castToHubUser`), `workbook-items.ts` (type
  18 S&E master spreadsheet with a `general` comments column and a `general` colour-status column — DEC-F033-05
  resolves spec review worth-fixing 2; ≥ 1 type 14 spreadsheet; ≥ 1 earlier export workbook for refresh tests),
  `migration-items.ts` (type 19 ARIA CSV files: organisations, people, history, with every SYN 9.5 kind ≥ 1; type 20
  transcript with ≥ 1 injection trap), `migration-answer-key.ts`.
- Access plants for CON-06 and CON-07 name seeded hub users (one may see, one may not), replacing the
  `MOCK-TEST-PERSONA` plants. Classes capped at SYS-005 (`general`, `sensitive`, `opinion`) and SYS-022 (`general`,
  `general-personal`) (Q4).
- The migration files and transcript are written under `data/synthetic/generated/migration/` and never loaded into
  the records seed (SYN §13.2 step 6).
- Pack `2.17.0` → `2.18.0`, every seed re-derived (FR-053); the task that bumps it re-reads the base first.

## R-16 Spec-review worth-fixing items carried to the plan

| Item | Where handled |
|---|---|
| 1 G2 pack scenario count 95 → 96 | G2 pack is history; the G3 pack states 96 (**Observed** count in `spec.md`) |
| 2 Spreadsheet comments vs Q4 | DEC-F033-05: comments seeded as `general` process text; the `se-contacts` template does not map them, so they are discarded on import |
| 3 Typo in the SYS-022 row | Recorded in `checklists/spec-changes.md` as a wording fix for the next spec edit (no edit now: G2 stays valid) |
| 4 OI-04, OI-05 due "G2" | OI-05 stays the owner's (Q5 interim A built); OI-04 restated with owner and gate in `checklists/open-items.md` |

## Sources used

As `plan.md` "Sources used".
