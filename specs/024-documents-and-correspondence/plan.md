# Implementation Plan: Documents and correspondence

**Branch**: `sdd/F-024` | **Date**: 2026-12-10 | **Spec**: [spec.md](./spec.md) (changed at this stage by SCH-01 to
SCH-03, the three items the G2 record carries to the plan; `checklists/spec-changes.md`. The G2 record covers the earlier
text, `45fc96181b30`; approving G3 re-approves the spec as changed.)

**Input**: Feature specification from `specs/024-documents-and-correspondence/spec.md`; G2 approval record
(`governance/approvals/024-documents-and-correspondence/G2.yaml`, 10 Dec 2026, coordinator under DLG-001): Q1 to Q5
assumed defaults accepted; Q6 decided by the product owner (option A, no queue). Brief: "Depends on: F-016. Technical
approach: follow the constitution tech stack." Planning context: `prompts/plan-context.md`.

**Plan documents updated**: `spec.md` (SCH-01 to SCH-03 only); `checklists/requirements.md` (a note);
`docs/architecture/architecture.md` (new §20, proposed).

## Summary

**Source**: F-024 FR-001 to FR-030, NFR-001 to NFR-003, SC-001 to SC-012; G2 approval 10 Dec 2026.

1. **Document doors** (ADR-F024-01): one contract, `document-bff.openapi.yaml`, 15 operations (5 read, 10 write) in the
   backend-for-frontend over F-006's read and change sequences, as the signed-in user, following F-013, F-014 and
   F-023 conventions. No new problem type, package, service, scope or licence.
2. **Upload** (ADR-F024-04, ADR-F024-06): size and required-field limits first; then the settings are read (no rows →
   `no_document_settings`, nothing else checked); then file type, type and topics against the settings; the parent read
   as the user; F-006 `create`; the file stored once through F-007 in the parent's folder with **both labels in F-007's
   store step** (CR-F024-03); one change set for the record. One id per "same upload" (UUID v5 of user, parent, title
   and content), so a retry never makes a second file or record. **Repeats** (FR-005's sameness rule is unchanged, so no
   spec change): (a) the same file sent again with a different type, date or topics matches the active document and is
   answered `already_stored` with the stored values; the new values are not applied and M-26 says so; (b) a match that is
   soft-deleted or archived is not brought back and not stored again: 400 `document_removed`, M-27; (c) the same file
   sent to a second parent has a different id, so it is a new upload with its own file and record. **No queue**: when
   the store fails nothing is saved and the user tries again (Q6, decided). **Risky types**: the allowed-list setting
   refuses `html`, `htm`, `xhtml`, `svg`, `js`, `mjs`, `xml`, `xsl`, `swf`, `hta` with `setting_invalid`, a deny-list in
   code that the administrator cannot override.
3. **Where things are held** (ADR-F024-02, ADR-F024-03, ADR-F024-05): seven Document columns (parent, retention label,
   label state, file name, file size, removal); a record-link table; a history table; a topics association. A person is
   linked only with a role (SCH-01).
4. **Screens**: Documents tab on person, organisation, interaction, commitment and risk pages (CR-F024-04), the
   document page at `/documents/{driveId}/{itemId}` (the address F-019 already writes), upload form and dialogs, on
   `design/design-system.md` with no type strip (no document kind token).
5. **Open, Download, Edit in Microsoft 365** (ADR-F024-07): Open and Download through the hub, with restricted reads
   logged first; "Edit in Microsoft 365" is a navigation to the file's own address with the user's own sign-in, not a
   direct call.
6. **Settings** (FR-008): three setting rows changed by the hub administrator through `PUT /api/v1/document-settings/{key}`
   until F-034; topics through F-014's reference doors.
7. **Pack**: every FR-027 case by script with the document answer key, next free pack version.

Six change requests on merged features (CR-F024-01 F-005, CR-F024-02 F-006/F-043, CR-F024-03 F-007, CR-F024-04 F-014,
F-016/F-018, F-021, F-023, F-050 pages, CR-F024-05 F-018, CR-F024-06 F-014/F-016/F-018). One of them (CR-F024-02 A)
fixes a gap found in this session: the cascade picks documents by person link, which F-024's person links would break.

## Technical Context

| Item | Value |
|---|---|
| Language and version | TypeScript `5.9.3`, strict |
| Runtime | Node.js `24.18.0`, npm `11.16.0` (`package.json` `engines`) |
| Web | React `19.3.1`, React DOM `19.3.1`, Vite `7.3.8`; MSAL as F-004; no router or UI package (F-013 ADR-F013-03) |
| Backend | `node:https` server in `services/bff` (F-004); existing `ajv` `8.17.1`; `node:crypto` for SHA-256 and UUID v5 |
| Primary dependencies | **None new.** Reused: F-005 CON-08 (`readRecord`, `listAll`/`listRecords` with `whereIn`, `listRelated`, `applyChangeSet`, `archiveRecord`), records mock; F-006 `access-reads.ts`, `access-changes.ts`, `access-logging-steps.ts` (`withChangeLogged`, `loggedAsOneRead`), `decideAction`, `ROLE_RIGHTS`, `createIdempotentReplies`, `Problem`; F-007 `documents/documents-gateway.ts` (`createDocumentsGateway`, `forUser`), CON-05, documents mock; F-008 CON-12 and labels mock, label lists in `label-settings.simulation.json`; F-013 conventions, `Cursor`, `PageSize`, `problem-messages.ts`, `startSystem`, served contracts, door inventory; F-014 `accessOfNamedUser`, `mayOpen`, `rollUpOf`, `IfMatch`, `HubUserRef`, `ReferenceValueRef`, `once()`, reference-value doors (`topic`), `OwnerPicker`; F-021 `WorkRecordHighlights`; F-023 link-door and settings-door patterns; F-010 `registerFeaturePage`; F-013 `registerRecordPageSlots`; F-050 tokens and primitives; F-043 `DoorRegistry`; F-048 generator, cast, writing audit |
| Dev tooling (existing pins) | Vitest `4.0.15`, `@playwright/test` `1.65.1`, `@axe-core/playwright` `4.14.1`, ESLint `9.39.1`, openapi-typescript `7.13.0`, tsx `4.20.6` |
| Storage | Seven Document columns, two new Dataverse tables, one association (CR-F024-01); three setting rows. Files only in SharePoint (SYS-004). The backend keeps only F-006's idempotent replies and F-013's cursor key in memory; file bytes only for the length of one call |
| Testing | Vitest unit, contract, system, security, integration; Playwright e2e, accessibility, performance |
| Target platform | Developer workstation and CI runner, loopback only, no tenant, no internet. Hosting is F-011 |
| Project type | Web screens + backend doors + connector and mock changes + access-model changes + generator extension |
| Performance goals | Documents tab and document page ≤ 3 s at the 95th percentile (NFR-PERF-02; NFR-001) |
| Constraints | Simulated only; live refused; no secret in code; no file copy; no direct call; files 1 to 4,194,304 bytes; WCAG 2.1 AA; no colour, size or spacing literal |
| Scale and scope | 15 operations; 7 screens (tab, page, upload form, change, link, hand-over, removal dialogs); Local pack ≈ 80 documents (17 existing files + FR-027 cases), the seeded users of `seeded-hub-users.json` |

No `NEEDS CLARIFICATION` remains: A-03, A-04, A-05, A-07, the settings route, the direct-call question, the page
address and the names are decided in `research.md` (R-02 to R-04, R-06 to R-08, R-13) as Proposals for G3.

### Commands (exact)

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Test (all Vitest suites; once per feature in the G5 round, WVR-E2E-01) | `npm test` |
| Related tests each round | `npx vitest run --changed <base branch>` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Security scan | `npx vitest run tests/security/foundation-scan.test.ts` and `gitleaks detect --source . --config .gitleaks.toml --no-banner` (`not run` with the reason if gitleaks is absent); this feature's security tests `npm test -- tests/security/document-` (always in full) |
| Contract check (first task) | `npm test -- tests/contract/document-bff-contract.test.ts tests/contract/record-door-conventions.test.ts` |
| Regenerate, validate, reconcile pack | `npm run generate`, `npm run validate`, `npm run reconcile` |
| Start everything | `npm run start:local` |
| Door inventory | `npm test -- tests/system/door-inventory.test.ts tests/system/document-door-inventory.test.ts` |
| Access probe | `npm test -- tests/system/access-probe-documents.test.ts`; `npm run probe` |
| Browser suites (feature specs + light set, WVR-E2E-01) | `npm run test:e2e -- tests/e2e/document-` |
| Performance (quick check, WVR-PERF-01) | `npm run test:perf:documents` (**new script**: `playwright test --config tests/performance/playwright.documents.config.ts`) |
| Web API types | `npm run generate:api-types` extended with `openapi-typescript specs/024-documents-and-correspondence/contracts/document-bff.openapi.yaml -o apps/web/src/features/documents/document-types.ts` |

## Constitution Check — by principle

Every principle (constitution 1.6.0), its control in `governance/gates/gate-catalogue.yaml` 2.7.0, and the evidence.
"Open" means a named decision closes it; it is not marked as passed.

| Principle | Control | Status | How the plan meets it | Evidence |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Pass (plan) | Every FR, NFR and SC maps to a component and a test | "Requirement-to-design map"; `test-strategy.md` |
| P2 Readable by the human pair | GTE-READ-01 | Pass (plan) | Small modules named for their job (`upload-id.ts`, `upload-checks.ts`, `record-documents.ts`, `document-page.ts`, `document-links.ts`, `document-history.ts`, `responsible-person.ts`, `content-reply.ts`), glossary terms from the spec's Terms, a "How to read this change" note per PR | "Project Structure" |
| P3 Simplest solution; one definition | none in catalogue (E06) | Pass (plan) | **Reused**: F-006 rights (no new grant; documents are class `business`), `Problem` kinds (none added), idempotent replies; F-007 gateway and exactly-once naming; F-008 label lists and rules; F-013 conventions, cursor, messages; F-014 `IfMatch`, refs, `rollUpOf`, `accessOfNamedUser`, `mayOpen`, the `topic` reference list and its doors; F-016 association pattern for topics; F-021 `WorkRecordHighlights` and history-table pattern; F-023 link-door, relation-table and settings-door patterns; F-019's page address; mock rule ids continue at RS-24 (highest in use RS-23, **Observed** `mocks/record-store/`). **First definitions**: the `documents.*` setting keys and shapes, `TypeCode`, `LabelState`, `RecordKind`/`FurtherRecordKind` words, the refusal reasons of `data-model.md` §7, messages M-01 to M-27, RS-24 to RS-26, two tables and seven columns, `relabelDocument`, `DOCUMENT_SURFACES`. **Changes to others' artifacts by CR only**: CR-F024-01 to CR-F024-06 | "Cross-feature dependencies"; "Simplicity check" |
| P4 Deliberate system boundaries | GTE-ARCH-01, GTE-INT-05 | Pass | Web → backend only; backend → CON-08 and CON-05 (CON-12 inside CON-05) as the user; "Edit in Microsoft 365" is a navigation, listed below with its reason (DEC-F024-08 for the security lead) | "Integration decisions"; architecture §20 |
| P5 Contracts before implementation | GTE-ARCH-03 | **Open** (first task) | `document-bff.openapi.yaml`, `document-settings.schema.json`, `document-answer-key.schema.json`, `document-screens-ui.md` and the six CR texts are written before code. A parse of the two JSON schemas and the OpenAPI file was **not run** at this stage (the command needed an approval this session did not have); parsing, cross-file `$ref` resolution and F-013's convention rules run in **TS-01, the first task** | `contracts/*`; TS-01 |
| P6 Identity and security by default | GTE-SEC-01, GTE-SEC-02, GTE-SEC-04, GTE-INT-05 | Pass (plan) | Every read and write as the signed-in user, labels included (F-008 D-OD3-3); **no service identity used**; scope, sensitivity and responsible person never taken from a request body on upload; no secret in browser code; no new Graph scope (CON-05 and CON-12 delegated scopes are F-007's and F-008's, OI-01 there) | `connector-impact.md`; T-08, T-23 |
| P7 One access rule on every surface | GTE-RF-01 | Pass (early warning only); D14 confirmation **Open** (OI-F024-01) | F-006 decision on every door; one 404 body; counts and filter values over returned rows; links never grant access and join only the same scope and level; held moves hidden; cascade by parent (CR-F024-02 A); missing settings refuse; missing class grants nothing; a repeat decided again before a kept reply | `ring-fencing-residency.md`; TS-03, TS-04, TS-13, TS-16, TS-18, TS-24 |
| P8 Privacy and accountable AI | GTE-PRV-01 | Pass (plan); DC-02 classes and "not profiling" **Open** for the compliance owner (OI-F024-02); AI not applicable in the hub (no AI runs); agent-written pack text under WVR-002 (OI-F024-05) | D12 drafted; file content only in the store with the parent's protection | `privacy-assessment.md` |
| P9 Data stays in Australia | GTE-RES-01 | Pass (local only) | Loopback; SharePoint, Purview and Dataverse per catalogue; hosting F-011 | "Processing location" |
| P10 Test first, synthetic, served when started | GTE-DATA-01, GTE-TEST-01, GTE-SPEC-02, GTE-ARCH-03 | Pass (plan) | Failing test first per TS row; pack and upload files by script; every door reached through `startSystem` (TS-02); every read door probed (TS-03); every seeded-record test reads the answer key and fails on zero cases (TS-32) | `test-strategy.md` |
| P11 Resilience and clear failure | none in catalogue (E04/G6) | Pass (plan) | Change sets all or nothing; no record without its file and no file listed without its record; five fault modes per mock on upload; input kept; plain messages; no queue by decision (Q6) | "Performance and reliability"; TS-09, TS-26 |
| P12 Performance within budget | GTE-PERF-01 | Pass for what F-024 measures; the 95% measure over many loads is **waived to the end-to-end pass** (WVR-PERF-01, DEC-F024-11), not passed | quick loads at 3 s; store-call budgets per door; planted-delay test; 200 users and 40,000 documents to F-036 | `nfr-verification-plan.md`; TS-30 |
| P13 Accessibility | GTE-A11Y-01 | Pass (plan) | WCAG 2.1 AA at three widths; keyboard incl. the file picker; icon + word | TS-28, TS-25 |
| P14 Cost is a design input | GTE-COST-01 | Pass | No new licence or cloud cost; the metered label call (USD 0.00185, client-paid, capped by F-008) stated with its three-year ceiling; owner named | `cost-model.md` |
| P15 Approved technology only | GTE-ARCH-04 | Pass | No new package or service | Technical Context |
| P16 Client-neutral core | GTE-ARCH-02 | Pass | Types, file types, retention mapping and topics are settings; no value in code (P-01: the client supplies them) | R-06 |
| P17 Architecture artefacts current | none in catalogue (E02/G3) | Pass | `docs/architecture/architecture.md` §20: context, containers, trust boundaries B1 to B5, flows, six text sequences with failure paths | architecture §20 |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | Pass | No new backend; CON-08 with the records mock (CR-F024-01) and CON-05 (CR-F024-03) changed together with contract and fault tests; live refused; mock results not proof | `connector-impact.md`; TS-27 |
| P19 Nothing leaves on its own | GTE-INT-04 | Pass | F-024 sends nothing; no "Email" action (A-08) | — |
| P20 Records in approved homes | GTE-ARCH-02 | Pass | Files in SharePoint, records in Dataverse; no copy, queue or outbox (Q6) | `data-model.md` |
| P21 A screen is built when it is seen | none in catalogue (review only, E06/G5) | Pass (plan) | Screens compose `design/design-system.md` (§8, §9, §12.1, §12.4, §13); viewports, themes and named states listed in `document-screens-ui.md`; pictures from the started system compared side by side before G5 | TS-29 |

Additional controls: **GTE-SEC-03** (`threat-model.md`), **GTE-AGT-01** (approved tools only; no web access used),
**GTE-AGT-02** (no human-owned file edited; the agent-context update is skipped as `AGENTS.md` requires).

**Post-design re-check**: no constitution breach. Waivers that apply: WVR-PERF-01 (P12 speed measure), WVR-E2E-01 (full
runs once per feature), WVR-001 (single approver). Open and not marked passed: P5 (first task), P7's D14 confirmation
(OI-F024-01), P8's confirmations (OI-F024-02), and the DEC rows still "Open" below.

## Cross-feature dependencies

The brief says "Depends on: F-016". F-016 is merged (**Observed**: its code and `specs/016-…` are on this branch). F-024
also consumes earlier merged features, all on the base (spec "Dependencies", **Observed**).

| Feature | Consumed | Gap, and how it is handled |
|---|---|---|
| **F-016** (dependency) | interaction page and its `documents` slot (`InteractionRecordPage.tsx:217`), `srih_interaction_document` association (kept for its readers), topics association pattern and `expandTopics`, "View source" | View source opens SharePoint's `webUrl`, not the hub page (`source-view.ts:93`): **CR-F024-06**. The association is interaction-only: F-024 adds `documentTopics` by **CR-F024-01 C** |
| F-005 | CON-08, records mock, `document`, `link`, `topic`, `setting` schemas, `applyChangeSet`, `archiveRecord`, `child-of` rule | no parent, retention label, label state, file facts or removal on Document; no record-link or history table: **CR-F024-01** |
| F-006 | access reads, changes, logged read, `decideAction`, `ROLE_RIGHTS`, idempotent replies, `Problem`, scope-change cascade, ring-fencing registry | cascade picks documents by person link (`scope-change.ts:139`): **CR-F024-02 A**; no class for the two new tables: **B**; registries: **C** |
| F-007 | CON-05 port, gateway (its header says "F-024 adds the routes"), documents mock, exactly-once naming, 4 MB limit | store step applies the sensitivity label only; fixed seven document types; no relabel: **CR-F024-03** |
| F-008 | CON-12 rules, label lists, monthly cap, labels mock | none (`LabelChange` already carries the retention label) |
| F-013 | conventions, `Cursor`, `PageSize`, `registerRecordPageSlots`, `RECORD_TAB_ORDER` (ends with `documents`), messages, `startSystem`, served contracts, door inventory | none |
| F-014 | person and organisation pages, `LinkedRecordsSection` documents list, `rollUpOf`, `accessOfNamedUser`, `mayOpen`, refs, `IfMatch`, reference doors (`topic`), `OwnerPicker` | tabs are inline on the pages: **CR-F024-04 A**; documents list rows unlinked: **CR-F024-06** |
| F-018 | stored attachments as Document records with the interaction association | no parent, file facts or retention label on attachments: **CR-F024-05** |
| F-019, F-028 | document source address `/documents/{driveId}/{itemId}` (DEC-F019-09, DEC-F028-06) | none: the page uses that address (FR-017 confirmed) |
| F-021, F-023 | commitment and risk pages; `WorkRecordHighlights`; history-table and relation-table patterns; settings-door pattern | the pages have no `documents` slot: **CR-F024-04 B** |
| F-050, F-051, F-052 | primitives, tokens, quick link row, record-page pattern, theme version 3 | quick link to `/documents/for/{id}` collides with the page address: **CR-F024-04 C** (`onDocuments`, the CR-F021-09 precedent); no document kind token: no strip (F-051 edge case) |
| F-043 | `DoorRegistry` | five read door ids at its extension point (CR-F024-02 C) |
| F-048, F-003 | generator, cast, `documents-seed.ts`, `documents-answer-key.ts`, writing audit, screening | `document-items.ts`, `document-answer-key.ts`, next free pack version |

**Handed to other features**: F-022 (Documents tab on issue and position pages; the route already serves them);
F-028 (search by meaning over documents); F-030 (briefing sources); F-033 (report files stored without a record,
OI-F024-06); F-034 (admin screens over the three settings, bound by FR-026); F-035 (feed items for documents); F-036
(load at year-3 volumes; sandbox co-authoring evidence; IT-25); F-049 (scope change; addresses after a cross-scope
move, OI-F024-07); the F-008 D-Q5 feature (retention, hold, disposal).

**New shared modules named for later features**: `services/bff/src/documents/record-documents.ts` (the one definition
of "the documents linked to a record", for F-022, F-030, F-035), `services/bff/src/documents/document-kinds.ts` (record
kind words ↔ store tables), `apps/web/src/features/documents/DocumentsTab.tsx` (registered for any record page),
tables `srih_documentlink` and `srih_documenthistory`.

## Project Structure

### Documentation (this feature)

```text
specs/024-documents-and-correspondence/
├── spec.md                       # SCH-01 to SCH-03 at this stage (checklists/spec-changes.md)
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/
│   ├── document-bff.openapi.yaml
│   ├── document-settings.schema.json
│   ├── document-screens-ui.md
│   └── document-answer-key.schema.json
├── architecture/
│   ├── ADR-F024-01 … ADR-F024-07
│   └── CR-F024-01 … CR-F024-06
├── threat-model.md               # D04
├── nfr-verification-plan.md      # D05
├── test-strategy.md              # D07
├── connector-impact.md           # D11
├── privacy-assessment.md         # D12
├── cost-model.md                 # D13
├── ring-fencing-residency.md     # D14
└── checklists/ requirements.md, spec-changes.md, open-items.md
```

### Source code (repository root)

```text
services/bff/src/
├── server.ts                            # document routes beside the risk and capture routes; upload body limit 5,600,000
├── api/document-door-call.ts            # services and outcomes shared by the doors
├── api/document-doors.ts                # listRecordDocuments, getDocument, listDocumentHistory, openDocumentContent, getDocumentSettings
├── api/document-write-doors.ts          # uploadDocument, changeDocument, changeDocumentResponsiblePerson, removeDocument, retryDocumentLabel
├── api/document-link-doors.ts           # add/end record links, add/end person links
├── api/document-settings-doors.ts       # changeDocumentSetting (hub administrator)
├── api/document-problems.ts             # refusal reason → problem, field, detail (data-model §7)
└── documents/
    ├── documents-gateway.ts             # existing (F-007); relabel added (CR-F024-03)
    ├── upload-id.ts                     # UUID v5 of user, parent, title, content hash (R-05)
    ├── upload-checks.ts                 # size, name, extension, required, lists (FR-004, FR-007)
    ├── document-settings.ts             # read and check the three settings (FR-008)
    ├── document-kinds.ts                # person … position ↔ contact, account, srih_*
    ├── record-documents.ts              # a record's documents, filters, order, cap, counts (FR-011, FR-013)
    ├── document-page.ts                 # DocumentPageView, moving state, editAddress (FR-014, FR-016, FR-020)
    ├── document-links.ts                # same scope and level rule; record and person links (FR-009, FR-010)
    ├── document-history.ts              # history rows and the visible history (FR-021)
    ├── responsible-person.ts            # hand-over rule (FR-018)
    └── content-reply.ts                 # safe headers for Open and Download (FR-006, FR-015)

connectors/record-store/  mocks/record-store/            # CR-F024-01, CR-F024-02 A
connectors/document-store/  mocks/document-store/description.ts   # CR-F024-03
packages/canonical-model/schemas/ document.schema.json, document-link.schema.json, document-history.schema.json
packages/access-model/kind-classes.ts                    # CR-F024-02 B
apps/web/src/features/register/ PersonRecordPage.tsx, OrganisationRecordPage.tsx, LinkedRecordsSection.tsx   # CR-F024-04 A, CR-F024-06
apps/web/src/features/commitments/CommitmentRecordPage.tsx, apps/web/src/features/risks/RiskRecordPage.tsx    # CR-F024-04 B
apps/web/src/shared/records/QuickLinkRow.tsx            # CR-F024-04 C
services/bff/src/capture/store-attachment.ts, apps/web/src/features/capture/AttachmentStatusSection.tsx       # CR-F024-05, -06
services/bff/src/interactions/source-view.ts            # CR-F024-06

apps/web/src/features/documents/
├── document-client.ts  document-types.ts  document-messages.ts  document-registrations.tsx
├── DocumentsTab.tsx  DocumentPage.tsx  DocumentLabels.tsx
└── UploadForm.tsx  ChangeDetailsDialog.tsx  LinkDialogs.tsx  HandOverDialog.tsx  RemovalDialog.tsx

data/synthetic/
├── document-items.ts  document-answer-key.ts
├── config/document-plan.json          # titles, letter text, list values (WVR-002, screened)
├── generated/uploads/                 # generated upload input files
└── answer-key/document-answer-key.json

scripts/local-system/served-contracts.ts   # document contract served
mocks/ring-fence-probe/door-registry.ts     # document read door ids (CR-F024-02 C)
tests/security/ring-fencing-surfaces.ts     # DOCUMENT_SURFACES (CR-F024-02 C)
tests/ contract/document-bff-contract.test.ts  contract/record-store-f024*.test.ts  contract/document-store-f024*.test.ts
       system/document-*.test.ts  system/access-probe-documents.test.ts  security/document-*.test.ts  unit/document-*.test.ts
       integration/document-pack.test.ts  e2e/document-*.spec.ts  performance/playwright.documents.config.ts, document-pages.perf.ts
```

**Structure decision**: BE-03 layering: `api/` (HTTP, input limits) → `documents/` (domain, no vendor import) → F-006
access → CON-08 and the F-007 gateway. The web feature folder registers its page through
`registerFeaturePage("documents", …)` and its tab through `registerRecordPageSlots`.

## Integration decisions

| Touchpoint | Target | Connector | Pattern | Matrix row (IA-01) | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| Tab, page, history, settings reads | SYS-006 | CON-08 | BFF + connector, as the user | "hub access rules applied to the result?" yes; "ring-fenced?" yes | Yes (records mock) | UST tenant, a person (OI-F024-04) | `document-bff.openapi.yaml`; F-005 store contract + CR-F024-01 | §20.4 S2, S3 |
| Writes (record, links, history, removal, settings) | SYS-006 | CON-08 `applyChangeSet` | BFF + connector, as the user | same | Yes, changed by CR-F024-01 | a person | same | §20.4 S1, S4, S6 |
| Store a file; relabel | SYS-004 | CON-05 (CR-F024-03) | BFF + connector, as the user | "sensitive or restricted?" yes; "throttles?" yes | Yes (documents mock) | a person (OI-F024-03) | F-007 port contract + CR | §20.4 S1 |
| Labels | SYS-010 | CON-12 inside CON-05's step | connector to connector, as the user (F-007 D1) | "access rules?" yes | Yes (labels mock) | a person | F-008 port | §20.4 S1 |
| Open, Download | SYS-004 | CON-05 `downloadDocument` | BFF + connector, as the user | "access rules applied?" yes; "restricted?" yes | Yes | a person | `document-bff.openapi.yaml` | §20.4 S3 |
| Edit in Microsoft 365 | SYS-004 | none (navigation) | browser navigation with the user's own sign-in; the hub decides first whether to offer the address | a direct call would be ruled out by "sensitive?" and "ring-fenced?"; none is made | n/a (simulated mode shows the address only) | a person (TS-34) | ADR-F024-07 | §20.1 |

### Direct calls (NFR-INT-06)

None. Listed for transparency (FR-016):

| Call | Service | Permission (delegated) | No secret needed? | No hub access rule needed on the result? | Register entry |
|---|---|---|---|---|---|
| "Edit in Microsoft 365" — **a navigation, not a call** | SharePoint (SYS-004) | none from the hub: the user signs in to SharePoint themselves; the web app makes no API call and receives no data | yes | the hub applies its rule **before** offering the address (F-006 `edit`); SharePoint enforces the folder (NFR-SEC-A10) | none needed (no Graph scope used by the web app); DEC-F024-08 for the security lead |

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| Document screens | radar frontend React + TypeScript | general, general-personal | browser, loopback; hosted F-011 | Yes (local) |
| Document doors (file bytes in memory during one call) | radar backend runtime | general, general-personal, sensitive, restricted (bytes only) | loopback; hosted F-011 | Yes (local) |
| CON-05, documents mock | SYS-004 | general, sensitive, restricted | loopback; SharePoint per catalogue | Yes |
| CON-12 (inside CON-05), labels mock | SYS-010 | general (ids) | loopback; Purview per catalogue | Yes |
| CON-08, records mock, new tables | SYS-006 | general, general-personal | loopback; Dataverse per catalogue | Yes |
| Pack, generated files, answer key, CI | F-001 pipeline | synthetic | as approved at F-001 | As approved |

## Access design

- **Reads**: F-006 role step `view`; store read as the user; second check per row; refused = missing (404, one body);
  every total, count and filter value over returned rows only; restricted reads logged, fail closed (`log_unavailable`).
- **Documents tab**: the record first (404 one body); documents by parent, by `srih_documentlink`, by person link
  (organisation roll-up); held moves left out; at most 500 read (`complete: false` beyond); title-only search; the role
  filter over person links read as the user (`whereIn` 100 a call).
- **Page**: found by drive and item id as the user; `moving` → id and state only; linked records and people read as the
  user, hidden ones not shown, named or counted; `storedWith` null when the parent is hidden; actions from F-006
  decisions; `editAddress` only for docx, xlsx, pptx with F-006 `edit`.
- **Upload**: F-006 `create` with the parent's scope and sensitivity read as the user and the caller as
  `responsiblePerson`; never from the body. Approver and Executive have no create right (**Observed** `role-rights.ts`).
- **Changes, links, hand over, label retry**: F-006 `edit` on the document, read as the user; links decided by `edit`
  on the document alone (F-023 B1 pattern), the target read as the user (hidden = `record_not_found`, same words), same
  scope and same sensitivity required for records **and people**; an end door acts only on a row of this document.
- **Soft delete / archive**: F-006 `delete` with the condition `soft-delete` (S&E Lead) or `archive` (Data Steward);
  no delete anywhere; a removed or moving document takes no further change.
- **Responsible person**: the named user must open the document and hold `edit` on documents in its scope
  (`accessOfNamedUser`, `mayOpen`).
- **Settings**: F-006 `create`/`edit` on the setting row (configuration class, hub administrator only); read by anyone
  with configuration `view`.
- **Repeats**: one `Idempotency-Key` per write, decided again before any kept reply (P7); the upload id makes a retry
  safe across restarts.
- **Web**: shows what the backend returned; buttons from `actions`; titles as text; no "scope" word.

Surface list and D14: `ring-fencing-residency.md`.

## Screens and the design foundation

Detail: `contracts/document-screens-ui.md`.
- Every screen composes `design/design-system.md` §8 components and §13 rules; the tab uses the §9 list pattern, the
  page the §12.1 record-page pattern with `WorkRecordHighlights` (exactly four facts), forms the §12.4 pattern.
- No document kind colour token exists (**Observed** `tokens.ts:68-69`), so document items carry the document icon and
  the word "Document" and **no type strip** (FR-023; F-051 edge case). F-024 adds no token.
- Pictures from the started system at 1440 × 900, 1024 × 768 and 390 × 844, light for every screen and dark and contrast
  for the tab and the page, with the named states listed; compared side by side before G5 (P21; TS-29).

## Threat model summary

`threat-model.md`: ten elements, twenty-five STRIDE threats, five LINDDUN flows. The main ones are:
- a hidden document in a list, count, filter value, search or by direct address (T-01, T-03; TS-03, TS-04, TS-16);
- bytes sent before the decision or without the restricted-read log (T-04, T-05; TS-19);
- an uploaded file running in the hub's origin when opened (T-06; TS-11, TS-19);
- a link that widens who can find a document, through a record or a person (T-13; TS-13, TS-14);
- a retry making a second file, or a record without its file (T-11; TS-09, TS-10);
- the cascade moving a document because a linked person changed (T-20; TS-24);
- "Edit in Microsoft 365" offered to a user without update rights (T-22; TS-20).

Residual risks for the security lead: sandbox evidence for folders, labels, cascade and co-authoring (OI-F024-03,
OI-F024-04, TS-34); a file stored without its record (OI-F024-06); an address after a cross-scope move (OI-F024-07);
no malware scanning in the hub (A-06; decided, DEC-F024-07: SharePoint's own detection, confirmed by a person in sandbox, OI-F024-09). The metered label cost is paid by the client and capped by F-008's setting; it is noted for the product owner as cost owner at the code gate.

## Performance and reliability

| Budget or target ID | How it is met | How it is tested |
|---|---|---|
| NFR-PERF-02: tab and page ≤ 3 s (95%; quick loads here, the 95% measure at the end-to-end pass, WVR-PERF-01) | store calls: `listRecordDocuments` ≤ 20 (≤ 25 with `role`), `getDocument` ≤ 14 (`nfr-verification-plan.md`); `whereIn` batches; fields limited to the view; 500 cap | TS-30 |
| NFR-PERF-10 / IA-11 | calls counted per door; no polling; no cross-user cache | TS-30 |
| NFR-INT-09: start < 5 min | no start-time work added | TS-02 |

| Dependency down | What still works | What the user is told |
|---|---|---|
| Documents mock / SharePoint on upload | every page; tabs and pages read from the record store | M-23 "The document was not stored… Try again later."; nothing saved or queued |
| Documents mock on Open or Download | the page | F-013's "Something went wrong…" (503) or "busy" (429) |
| Labels mock / Purview, or monthly cap | the file is stored | M-02 "Stored, but the label was not applied…"; "Label not applied" on the page; retry later |
| Records mock / Dataverse | shell, other pages | read: F-013's read message; upload after the store: M-24 (retry safe); change: F-013's save messages, input kept |
| Store times out after a change set was sent | — | F-013's "The hub could not confirm the change." (`outcome_unknown`) |
| Access log | nothing that needs a logged read or change | F-013's `log_unavailable` words; no bytes sent |
| Settings missing | reading and opening documents | M-11 on upload; M-10 for an unmapped kind |
| Backend | the shell's own pages | F-013's "The hub is not available right now…" |

## Cost, run and support impact

- **Cost model (D13)**: zero new licence and cloud cost; one metered sensitivity-label call per upload and per retry
  (USD 0.00185, client-paid in sandbox and live, zero in simulated mode, capped monthly by F-008's setting; at the
  default cap of 1,000 calls at most USD 66.60 over three years). Cost owner: product owner.
- **Proposed class**: build — feature development; run — licence reuse, hosting (F-011) and the client's metered label
  charge. Finance confirms.
- **Support and monitoring**: backend logs carry the request id, never content; refusals and restricted reads in
  F-006's access log; label failures visible on each document ("Label not applied") and countable by F-033.
- **Rollback**: revert the F-024 merge commits with the six CRs (CR-F024-05 and CR-F024-06 first, then CR-F024-03, then
  CR-F024-01, -02, -04), then `npm run generate` to rebuild the pack version before F-024's. No data migration in
  simulated mode: the new columns and tables hold only F-024 rows. No cloud resource or tenant change. Files uploaded in
  a sandbox stay in SharePoint and are removed by a person if wanted.

## Decisions and waivers

| ID | Summary | Owner | Status |
|---|---|---|---|
| ADR-F024-01 | Document doors over F-006, one contract | architect | Proposed |
| ADR-F024-02 | Document record columns (schema change) | architect; compliance owner consulted | Proposed |
| ADR-F024-03 | Record-link table; person links as today; topics association | architect | Proposed |
| ADR-F024-04 | Retention label in F-007's store step; relabel | architect; compliance owner consulted | Proposed |
| ADR-F024-05 | Document history table | architect | Proposed |
| ADR-F024-06 | One upload, one id; no queue | architect | Proposed (no-queue part Decided, Q6) |
| ADR-F024-07 | Open and Download through the hub; Edit in Microsoft 365 a navigation | architect; security lead | Proposed |
| DEC-F024-01 | CR-F024-01 (F-005 columns, tables, association, RS-24 to RS-26) | architect (F-005 owner, WVR-001) | **Open**, G3 |
| DEC-F024-02 | CR-F024-02 (F-006 cascade by parent, classes, registries) | product owner as F-006 owner; security lead | **Open**, G3 |
| DEC-F024-03 | CR-F024-03 (F-007 retention label, relabel, type codes; port 1.1.0) | architect (F-007 owner) | **Open**, G3 |
| DEC-F024-04 | CR-F024-04 (Documents tab places on five pages; quick link `onDocuments`) | product owner | **Open**, G3 |
| DEC-F024-05 | Soft delete and archive are one store action (`state = archived`, `removal` kind), no restore door in this build; a removed document takes no change | product owner | **Open**, G3 (Proposal) |
| DEC-F024-06 | Message wording M-01 to M-27 (`document-screens-ui.md`) | product owner | **Open**, G3 (Proposal) |
| DEC-F024-07 | A-06 **decided**: no malware scanning in the hub for this build; the hub relies on Microsoft 365's built-in malware detection in SharePoint, serves files sandboxed and refuses risky types (fixed deny-list, T-06); a person confirms the SharePoint scanning in sandbox mode (OI-F024-09, TS-35). A-07 opening or downloading is a read, not an export | product owner as security lead | **Decided** 10 Dec 2026 (about 11:45, in chat); A-07 part still for G3 |
| DEC-F024-08 | "Edit in Microsoft 365" is a navigation, not a direct call (ADR-F024-07), with the `editAddress` checks (https, tenant SharePoint host, else null; `rel="noopener noreferrer"`; T-35) | security lead | **Accepted** at G3 feedback 1 (10 Dec 2026, coordinator under DLG-001), with those checks |
| DEC-F024-09 | CR-F024-05 (F-018 attachments carry parent and both labels) | product owner (F-018 owner) | **Open**, G3 |
| DEC-F024-10 | CR-F024-06 (incoming links land on the page; F-019 unchanged) | product owner | **Open**, G3 |
| DEC-F024-11 | Speed (**WVR-PERF-01**): NFR-001 and SC-009 keep their budget; this feature runs quick checks only; the 95% measure is the end-to-end pass | product owner | **Decided** (standing rule; waiver approved 9 Dec 2026) |
| DEC-F024-12 | Pack: the next free minor version at this feature's rebase (base `2.16.0` **Observed**); every seed re-derived; the 17 files and earlier items unchanged | synthetic-data owner (product owner role) | **Open**, G3 (Proposal; same rule as DEC-F023-07) |
| DEC-F024-13 | Detail proposals: tab cap 500 with `complete`; order date desc, title, id; filters type, topic, role, date range, title words; at most 20 topics; title filled from the file name; synthetic allowed list `docx`, `xlsx`, `pptx`, `pdf`, `txt` | product owner | **Open**, G3 (Proposal; spec P-02) |
| DEC-F024-14 | Spec changes SCH-01 to SCH-03 (the G2 record's carried items) | product owner | **Open**, G3; approving G3 re-approves the spec |
| OI-F024-01 | D14: the surfaces meet FS-ACC-03, FS-ACC-04 | compliance owner; security lead | Open, before G7 at the latest (Proposal) |
| OI-F024-02 | DC-02 classes of the new columns and tables; not automated decision-making or profiling (REG-003, REG-004); retention mapping owner with records management | compliance owner | Open, before G5 |
| OI-F024-03 | Sandbox: both labels on a stored file; relabel; folder permissions per scope and level | architect; a person runs sandbox | Open, before the first sandbox run |
| OI-F024-04 | Sandbox: new columns and tables, cascade by parent, store roles for links | architect; security lead; a person | Open, before the first sandbox run |
| OI-F024-05 | E09: agent-written pack content logged in the writing audit and screened. At G3 only the provision can be checked (R-13, TS-31) | reviewer | Open: provision at G3, text at G5 |
| OI-F024-06 | A file stored whose record was never saved (user never retried) is reported by F-033 | product owner (F-033) | Open, at F-033 G3 |
| OI-F024-07 | An address made before a cross-scope move answers 404 after it (F-016 stored sources; F-019 links) | product owner (F-049, F-016) | Open, at F-049 G3 |
| OI-F024-09 | Sandbox: a person confirms that Microsoft 365's built-in malware detection in SharePoint is on for the document libraries (DEC-F024-07; TS-35); listed in the sandbox hand-off | a person runs sandbox; security lead | Open, before the first sandbox run |
| OI-F024-08 | IT-122: the baseline still says "queued" until the product owner raises, and the baseline owner accepts, the change request (Q6) | product owner | Open, before G7 |
| OI-F024-12 | Proposed glossary terms (document, correspondence, parent, linked record, tag, document type, sensitivity label, retention label, label state) | glossary owner | Open, G7 batch |
| OI-F024-10 | P-01: the client supplies the document type list, allowed file types and retention mapping | product owner | Open, before F-036 |
| OI-F024-11 | A-09: add F-007 to F-024's `depends_on` in `features.yml` | product owner | Open, at replanning |
| WVR-001 | Single approver (existing) | — | In force to 2027-03-31 |
| WVR-PERF-01 | Long speed runs move to one end-to-end pass | product owner | In force (approved 9 Dec 2026); DEC-F024-11 |
| WVR-E2E-01 | Full suites once per feature and nightly | product owner | In force (approved 8 Dec 2026) |

Options and recommendations for every open item: `checklists/open-items.md`.

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| Document contract and doors | FR-001 to FR-026 | F-013 generic doors: read-only, no upload (R-01) |
| Seven Document columns | FR-002, FR-003, FR-014, FR-019, FR-020; A-03 | parent as a link (needs a person); labels from CON-12 per view (slow, second truth) |
| `srih_documentlink` | FR-009; A-04 | six many-to-many relationships (six port changes) |
| `documentTopics` association | FR-007 | a new table: a second pattern for topics |
| `srih_documenthistory` | FR-021 | access log: compliance-only class |
| UUID v5 upload id | FR-005 | Idempotency-Key only: lost on restart, not the spec's rule |
| `relabelDocument`, retention in the store step | FR-003; A-05 | label call from F-024: forbidden (D1); re-store: needs bytes the hub does not keep |
| Three setting rows and one settings door | FR-008 | code values: forbidden (P16); F-006's access settings route: access keys only |
| Cascade by parent (CR) | FR-020 | none: the current rule would move the wrong documents |
| Content door with safe headers | FR-006, FR-015 | redirect to SharePoint: no hub log (FS-ACC-08) |
| `onDocuments` on the quick link | FR-013 | a `/documents/for/{id}` page: collides with the page address |
| `document-items.ts`, `document-answer-key.ts` | FR-027 to FR-030 | hand fixtures: forbidden by the brief |
| `test:perf:documents` script | NFR-001 | run by hand: not repeatable |

## Requirement-to-design map

| ID | Plan section / component | Verification |
|---|---|---|
| FR-001 | `uploadDocument`; `upload-checks.ts`; F-006 `create` | TS-05, TS-07 |
| FR-002 | parent's folder through F-007; Document columns; no copy | TS-05 |
| FR-003 | CR-F024-03; `labelState`; `retryDocumentLabel`; `no_retention_label` | TS-05, TS-06, TS-08 |
| FR-004 | `upload-checks.ts`; 413 route limit | TS-06 |
| FR-005 | `upload-id.ts`; store then change set; `store_unavailable`, `record_not_saved` | TS-09, TS-10 |
| FR-006 | text rendering; `content-reply.ts`; no parser | TS-11 |
| FR-007 | `documents.types`, `documentTopics`; `changeDocument` | TS-12 |
| FR-008 | `document-settings-doors.ts`; F-014 topic doors | TS-12 |
| FR-009 | `document-links.ts`; `srih_documentlink`; RS-25 | TS-13 |
| FR-010 | person links; side, retired role, access level | TS-14 |
| FR-011 | role filter in `record-documents.ts` | TS-15 |
| FR-012 | read as the user; links grant nothing | TS-13, TS-18 |
| FR-013 | `listRecordDocuments`; `DocumentsTab`; CR-F024-04 | TS-16 |
| FR-014 | `getDocument`; `document-page.ts`; `DocumentPage` | TS-18 |
| FR-015 | `openDocumentContent`; logged read; `file_missing` | TS-19 |
| FR-016 | `editAddress`; ADR-F024-07; direct-call table | TS-20, TS-34 |
| FR-017 | page address; CR-F024-06 | TS-17 |
| FR-018 | `changeDocument`; `responsible-person.ts` | TS-21 |
| FR-019 | `removeDocument`; DEC-F024-05 | TS-22 |
| FR-020 | `moving` state; CR-F024-02 A | TS-24 |
| FR-021 | `srih_documenthistory`; `document-history.ts` | TS-23 |
| FR-022 | every read door; `DOCUMENT_SURFACES`; probe; sweeps | TS-03, TS-04, TS-16, TS-18 |
| FR-023 | `document-screens-ui.md` display rules | TS-25 |
| FR-024 | messages M-01 to M-27; F-013 messages | TS-26, TS-09 |
| FR-025 | served contract; inventory; probe; contract and fault tests | TS-01, TS-02, TS-03, TS-27 |
| FR-026 | "Screens and the design foundation"; tokens; pictures | TS-25, TS-29 |
| FR-027 | `document-items.ts`, `document-plan.json`, generated uploads | TS-31 |
| FR-028 | `document-answer-key.ts` | TS-32 |
| FR-029 | seeds, pack version, determinism, reconciliation | TS-31 |
| FR-030 | screening, safety, writing audit | TS-31 |
| NFR-001 | performance config | TS-30 |
| NFR-002 | every screen | TS-28, TS-25, TS-26 |
| NFR-003 | offline run; pack only; sandbox listed | TS-31, TS-33, TS-34 |
| SC-001 | TS-05, TS-06 | |
| SC-002 | TS-09, TS-10 | |
| SC-003 | TS-15, TS-16, TS-18 | |
| SC-004 | TS-03, TS-04, TS-17 | |
| SC-005 | TS-13, TS-14 | |
| SC-006 | TS-12 | |
| SC-007 | TS-20, TS-34 | |
| SC-008 | TS-21, TS-22, TS-23 | |
| SC-009 | TS-30 | |
| SC-010 | TS-31, TS-32 | |
| SC-011 | TS-02, TS-27 | |
| SC-012 | TS-25, TS-29 | |

## Agent context update

The Spec Kit step that updates an agent context file is **skipped**: `AGENTS.md` and `CLAUDE.md` are human-owned.

## Complexity Tracking

No constitution exception.

**Waivers applied**: WVR-PERF-01 (quick speed checks only; DEC-F024-11) and WVR-E2E-01 (full suites once per feature in
the G5 round; access-rule, ring-fence and security tests always in full).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/024-documents-and-correspondence/spec.md` | G2-approved text (before SCH-01 to SCH-03) | `45fc96181b30` |
| `specs/024-documents-and-correspondence/spec.md` | as changed at this stage | `db7bce26723d` |
| `specs/024-documents-and-correspondence/clarifications-pending.md` | G2 | `dfb052484d18` |
| `governance/approvals/024-documents-and-correspondence/G2.yaml` | 2026-12-10 | `e3219ed37cd8` |
| `specs/024-documents-and-correspondence/review/spec-feedback-1.md` | Feedback 1 | `1797f04706bd` |
| `specs/024-documents-and-correspondence/reviews/spec-review.md` | Pass 2 | `a91d5bb348a6` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `14193be7f1d5` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/backend-service-standard.md` | 2.7.0 | `b96caee32b67` |
| `governance/standards/api-contract-standard.md` | 2.4.0 | `48086e869ec3` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/decisions/agent-delegation.yaml` | DLG-001 | `f2d44c209dbd` |
| `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` | approved 9 Dec 2026 | `c9a8d9e1eefe` |
| `governance/decisions/WVR-E2E-01-full-test-runs.md` | approved 8 Dec 2026 | `6a84320bc91a` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | 1 Dec 2026 | `91a1c1d7b4cf` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `.specify/presets/governed-sdd/templates/plan-template-governance.md` | governed-sdd 2.7.0 | `623b16a9509b` |
| `docs/architecture/architecture.md` | before this change | `20a67d51a043` |
| `specs/007-document-store-connector/spec.md` | merged F-007 | `faeba7bbea25` |
| `specs/007-document-store-connector/plan.md` | merged F-007 | `c8c160772b3f` |
| `specs/016-interaction-history/spec.md` | merged F-016 | `5e899892bce6` |
| `specs/016-interaction-history/plan.md` | merged F-016 | `5e1481453895` |
| `specs/016-interaction-history/data-model.md` | merged F-016 | `bcb85a320c3d` |
| `specs/016-interaction-history/contracts/interaction-bff.openapi.yaml` | merged F-016 | `8b321ef30e59` |
| `specs/023-risk-and-escalation-register/plan.md` | merged F-023 (pattern) | `41caed86347a` |
| `specs/008-audit-labels-security-monitoring/spec.md` | merged F-008 (FR-018, FR-019, D-LBL, D-OD3-3 to -6) | `99176c4147c3` |
| Code read in this session (**Observed**; hashes in the G3 pack): `connectors/document-store/port.ts`, `document-store-connector.ts`; `packages/security-domain/src/ports/audit-labels-port.ts`; `connectors/record-store/mapping.ts`, `port.ts`; `packages/canonical-model/schemas/document.schema.json`, `common.schema.json`, `commitment-history.schema.json`, `risk-relation.schema.json`, `incomplete-move.schema.json`; `mocks/record-store/scope-change.ts`; `packages/access-model/role-rights.ts`, `kind-classes.ts`; `services/bff/src/capture/store-attachment.ts`, `interactions/source-view.ts`, `assistant/answer-view.ts`, `api/risk-settings-doors.ts`, `api/register-reference-doors.ts`, `api/risk-problems.ts`, `register/owners.ts`, `register/reference-values.ts`; `apps/web/src/shared/records/QuickLinkRow.tsx`, `record-page-slots.ts`; `packages/design-tokens/tokens.ts`; `specs/006-access-model/contracts/access-bff.openapi.yaml`; `specs/023-…/contracts/risk-bff.openapi.yaml`; `data/synthetic/config/pack.json` (2.16.0); `package.json` | merged base | see G3 pack |
