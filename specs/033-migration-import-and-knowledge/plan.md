# Implementation Plan: Migration, Import and Knowledge Capture

**Branch**: `sdd/F-033` | **Date**: 2026-12-10 | **Spec**: [spec.md](spec.md) (SHA-256 `92cc668ae574…`, G2-approved)
**Input**: `specs/033-migration-import-and-knowledge/spec.md` | **Feature**: F-033 | **Depends on**: F-014, F-016

**Ready for review.** G2 approved 2026-12-10 by the product owner with no conditions
(`governance/approvals/033-migration-import-and-knowledge/G2.yaml`, `d87cdb5e2591`). The Spec Kit setup script
(`setup-plan.sh`) was refused by the permission settings; it only copies the template, so this file was written
directly from `.specify/templates/plan-template.md`. Statements are **Source** (with id), **Assumption** or
**Proposal**.

## Summary

F-033 adds four things to the hub (spec Stories 1 to 8):

1. **Migration** (FR-001 to FR-016): a data steward stages the ARIA extract (CSV upload) and the S&E master
   spreadsheet (read through CON-07 from the steward's own drive), the hub checks each row in steward-driven steps,
   the steward acts on exceptions, loads the batch spreadsheet-first, reads a reconciliation and signs off
   (ADR-F033-01, ADR-F033-02).
2. **OneNote import** (FR-017 to FR-021): a user lists their own notebooks through CON-06 and imports pages as
   capture items **by reference**; content is stored as a document only on confirmation (ADR-F033-05).
3. **Knowledge capture sessions** (FR-027 to FR-029, FR-024, FR-026): session records with a transcript document and
   participant-decided proposals. AI proposals (FR-022, FR-023, AI part of FR-025, FR-055, SC-013) are **held until
   F-020 merges** behind the `ProposalSource` seam (ADR-F033-06, DEC-F033-01).
4. **Excel export and refresh** (FR-030 to FR-034): one workbook per list in the user's own drive, `general` and
   `general-personal` columns only (Q5 option A, final: the owner's decision of 10 Dec 2026; SC-007 key rule: the answer key's `exports[]` follows option A), logged, alert above 500 rows (ADR-F033-03).

Plus two connectors (CON-06, CON-07), their mocks (ADR-F033-07), seeds and pack 2.18.0, and the migration answer key.
No new package (ADR-F033-04), no new Azure resource, no new external service.

## Technical Context

| Item | Value (**Source**: `governance/standards/technology-radar.yaml` 2.7.0, `package.json`) |
|---|---|
| Language/Version | TypeScript 5.9.3 (strict) on Node 24.18.0, npm 11.16.0 |
| Primary Dependencies | React 19.3.1, Vite 7.3.8 (web); `node:https`, `node:zlib`, ajv 8.17.1, yaml 2.8.0 (BFF, connectors, mocks); **no new package** |
| Storage | Dataverse through CON-08 (new tables `srih_migrationbatch`, `srih_migrationrow`, `srih_knowledgesession`, `srih_sessionproposal`; CR-F033-01); documents through F-007 |
| Testing | Vitest 4.0.15 (unit, contract, system, security), Playwright 1.65.1 (e2e, performance), tsx 4.20.6 |
| Target Platform | Browser (web app) and Node BFF; mocks on the developer machine only |
| Project Type | Web application with BFF, connectors and mocks (existing monorepo layout) |
| Performance Goals | NFR-PERF-02 ≤ 3 s p95 page; NFR-PERF-10 store-call budgets (TS-41) |
| Constraints | simulated mode only; `live` refused; Australia only; no scope string in code while OI-01 is open |
| Scale/Scope | pilot counts 40 organisations, 55 people, 30 interactions, 20 links, 14 unverified (FR-052); 24 BFF operations; 10 screens |

### Commands (exact)

| Purpose | Command |
|---|---|
| install | `npm ci` |
| build | `npm run build` |
| test | `npm test` |
| lint | `npm run lint` |
| type check | `npm run type-check` |
| security scan | `gitleaks detect --no-banner --config .gitleaks.toml` |
| residency | `python3 governance/scripts/check_residency.py` |
| Graph scopes | `python3 governance/scripts/check_graph_scopes.py` |
| seeds | `npm run generate`, `npm run validate`, `npm run reconcile` |
| started system | `npm run start:local`; `npm run probe` |
| e2e / pictures | `npm run test:e2e` |
| performance | `npm run test:perf:migration` (new, TS-41) |
| API types | `npm run generate:api-types` |

## Constitution Check

**Source**: `.specify/memory/constitution.md` 1.6.0 (`b181f3125d7d`); controls from
`governance/gates/gate-catalogue.yaml` (`06b04dc70974`). Status before design → after design. Evidence is a file
path; nothing passes by narrative.

| Principle | Control | Status | Evidence |
|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Pass | §Requirement-to-design map (every FR, NFR, SC → design → TS id); `test-strategy.md` |
| P2 Readable by the human pair | GTE-READ-01 | Pass (design) | §Project Structure (one module per step, glossary names); reviewer check RC-F033-RL at G5 |
| P3 The simplest approved solution | none (review only; the catalogue has no simplicity control) | Pass | §Simplicity check; **reused**: §Cross-feature dependencies (F-014 `likelyDuplicates`, F-006 `decideAction`/`exportRows`/threshold 500, F-007 `storeDocument`, F-018 capture item, F-013 export slot, F-002 framework, F-017 pattern); **defined for the first time**: §New shared modules, mock rule ids ON-01 to ON-06 and XW-01 to XW-07, migration outcome and reason lists (`data-model.md` §1.2); changes to others' definitions only by CR-F033-01 to 07 |
| P4 Deliberate system boundaries | GTE-ARCH-01, GTE-INT-05 | Pass | §Project Structure (`apps/web`, `services/bff`, `connectors/`, `mocks/`); §Integration decisions: no direct call (NFR-INT-06); no `infra/` change |
| P5 Contracts before implementation | GTE-ARCH-03 | **Open** — contracts written, not machine-parsed in this run (python3, tsx and jq refused by the permission settings) | `contracts/*`; TS-01 is the first task and must pass before any other |
| P6 Identity and security by default | GTE-SEC-01, GTE-SEC-02, GTE-SEC-04, GTE-INT-05 | **Condition** — OI-01 (scopes not registered), OI-F017-03 | Every business record read and written as the signed-in user (CON-06, CON-07, CON-08 user token). **Service identity uses**: none new; access-log entries, change-log entries and `record.export` security events are written by the existing listed create-only writer (F-006, F-008), refused to user tokens. No secret in browser code. §Permissions to register; `connector-specifications/CON-06.md` §4, `CON-07.md` §4 |
| P7 One access rule on every surface | GTE-RF-01 (no dedicated fail-closed or kept-reply control) | Pass (design) | `ring-fencing-residency.md` §1, §2 (screens, documents, exports, later AI); fail closed: unknown sensitivity → most restrictive, unknown user → empty token `unauthorised`; kept reply only after the access decision, refused repeat logged (TS-04); TS-03, TS-24 |
| P8 Privacy and accountable AI | GTE-PRV-01, GTE-RF-01, GTE-INT-06 (no per-output approval control) | Pass with held part (DEC-F033-01); DEC-F033-17 open | `privacy-assessment.md`; every proposal needs a participant's decision (TS-18); AI only through F-020 (ADR-F033-06); TS-40 held |
| P9 Data and processing stay in Australia | GTE-RES-01 | **Condition** — OI-03 | `ring-fencing-residency.md` §3; §Processing locations; TS-35 |
| P10 Test first, with synthetic data | GTE-SPEC-02, GTE-DATA-01, GTE-ARCH-03, GTE-TEST-01 | Pass (design) | `test-strategy.md` header (failing run recorded first; answer-key rule with case count > 0); served when started: TS-02 (24 operations, both mock parts), probe TS-03; `data-model.md` §6, §7 |
| P11 Resilience and clear failure | none dedicated (GTE-SPEC-02 coverage) | Pass (design) | §Performance and reliability; `ai_unavailable` with manual path (TS-19); load resumes (TS-11); five faults (TS-32) |
| P12 Performance within budget | GTE-PERF-01 | **Condition** — pilot volumes confirmed at F-036 (DEC-F033-06) | `nfr-verification-plan.md`; TS-41 |
| P13 Accessibility | GTE-A11Y-01 | Pass (design) | `contracts/migration-screens-ui.md`; TS-37 |
| P14 Cost is a design input | GTE-COST-01 | Pass | `cost-model.md` (no new licence; AI 0 until F-020's cap) |
| P15 Approved technology only | GTE-ARCH-04 | Pass | §Technical Context (radar versions, no new package); ADR-F033-04 |
| P16 Client-neutral core | GTE-ARCH-02 | Pass | mapping templates and export lists are settings (research R-04); connector settings (`contracts/notes-workbooks-ports.md` §Settings) |
| P17 Architecture artefacts stay current | none (review only, E02/G3) | Pass | `docs/architecture/architecture.md` §21; `architecture/ADR-F033-01` to `07` |
| P18 A connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | Pass | `connector-specifications/CON-06.md`, `CON-07.md`; `mock-specifications/*`; sandbox by a person (`test-strategy.md` §Sandbox); live refused (TS-35) |
| P19 Nothing leaves on its own | GTE-INT-04 | Pass | exports go only to the acting user's own drive on their click; no background refresh, no outside recipient (ADR-F033-03; TS-23) |
| P20 Authoritative records in their approved homes | GTE-ARCH-02 | Pass | staging rows and sessions in Dataverse (CR-F033-01); documents in SharePoint via F-007; connectors keep no copy (TS-27); exports are the baseline's approved export (FS-MIG-06, Q5) |
| P21 A screen is built when it is seen | none (review only) | Pass (design) | `contracts/migration-screens-ui.md` lists screens, states, 1440 and 390 px, light, dark and high-contrast; TS-38 |

No breach needs a waiver; the open and conditional rows are named decisions in `checklists/open-items.md`.

## Cross-feature dependencies

| Feature | State | What F-033 reuses | Change needed |
|---|---|---|---|
| F-014 People and organisations | merged | `likelyDuplicates`, `once()`, `IfMatch`, `WriteResult`, `HubUserRef`, `source`, `verified` | none (FR-013 premise out of date; `checklists/spec-changes.md`). **F-014 note (T002):** F-014 already holds `source` and `verified` on people and organisations, so FR-013 needs no F-014 change; F-033 only sets them from the batch. |
| F-016 Interactions | merged | interaction create and links; role on the link (D2) | none |
| F-005 Data model | merged | canonical schemas, CON-08 | CR-F033-01 |
| F-006 Access | merged | `decideAction`, `ROLE_RIGHTS`, `exportRows`, `record.export`, threshold 500 | CR-F033-02 |
| F-007 Documents | merged | `storeDocument` with parent | none |
| F-008 Labels and alerts | merged | mass-export alert | none |
| F-013 Lists | merged | `RecordList` `slots.export`, `PageSize`, `Cursor` | CR-F033-04 |
| F-017 Mail | merged | connector, gateway and mock pattern | none (pattern only) |
| F-018 Capture inbox | merged | capture item and doors | CR-F033-03 |
| F-019 | merged | seed follows F-020 | none |
| F-002 Framework | merged | `connectors/shared`, `mocks/shared` | none |
| F-003 / F-048 Synthetic data | merged | generator, pack | CR-F033-06 (2.18.0) |
| F-043, F-010 | merged | started system, request id | CR-F033-07 |
| F-020 AI capture | **not merged** | — | held (DEC-F033-01) |
| F-022 Issues | **not merged** | — | held (DEC-F033-02) |
| F-027 Saved views | **not merged** | engager "own saved views" | engager sees no export until then (CR-F033-02 E) |
| F-036 Operations | later | retention, volumes, headroom | DEC-F033-06, DEC-F033-17 |

Change requests: `architecture/change-requests.md` (CR-F033-01 to 07). No other feature's file is edited here.

**New shared modules** (named for reuse): `services/bff/src/exports/export-lists.ts` (export registry),
`apps/web/src/shared/export/` (Export and Refresh actions), `connectors/onenote-notes`, `connectors/excel-workbooks`,
`mocks/onenote-notes`, `mocks/excel-workbooks`, `services/bff/src/knowledge/proposal-source.ts` (`ProposalSource`).

## Project Structure

### Documentation (this feature)

```text
specs/033-migration-import-and-knowledge/
├── plan.md  research.md  data-model.md  quickstart.md
├── threat-model.md  nfr-verification-plan.md  test-strategy.md
├── privacy-assessment.md  cost-model.md  ring-fencing-residency.md
├── contracts/            (3 OpenAPI, 3 JSON schemas, ports, screens)
├── architecture/         (ADR-F033-01 to 07, change-requests.md)
├── connector-specifications/ (CON-06.md, CON-07.md)
├── mock-specifications/  (notes-mock.md, workbooks-mock.md)
└── checklists/           (requirements.md, open-items.md, spec-changes.md)
```

### Source code (repository root)

```text
services/bff/src/
├── migration/   routes, steps (stage, check, act, load, reconcile, sign-off), csv-reader.ts, templates.ts, matching.ts
├── onenote/     routes, notes-gateway.ts, import-step.ts
├── knowledge/   routes, sessions.ts, proposals.ts, proposal-source.ts
└── exports/     routes, export-lists.ts, blank-workbook.ts, workbooks-gateway.ts
connectors/onenote-notes/      port.ts, connector.ts, mapping.ts, SPEC.md
connectors/excel-workbooks/    port.ts, connector.ts, mapping.ts, SPEC.md
mocks/onenote-notes/           server.ts, notebook-store.ts, access-rules.ts, faults.ts, self-throttle.ts, description.ts
mocks/excel-workbooks/         server.ts, drive-store.ts, access-rules.ts, faults.ts, self-throttle.ts, description.ts
apps/web/src/features/migration/   UI-01 to UI-04
apps/web/src/features/knowledge/   UI-05 to UI-08
apps/web/src/shared/export/        UI-09, UI-10
data/synthetic/                    notes-items.ts, workbooks-items.ts, migration-items.ts, answer-key/
tests/{unit,contract,system,security,e2e,performance}/
```

**Structure Decision**: existing layout; one folder per area; no new service.

## Architecture views

`docs/architecture/architecture.md` §21 (context and container deltas, trust boundaries, text sequences S1 to S11 each
with its failure path, processing locations, rollback). Decisions: `architecture/ADR-F033-01` to `07`.

## Integration decisions (IA-01)

**Source**: `governance/standards/integration-architecture-standard.md` (`7b5197993ef7`), catalogue 2.7.0.

| Touchpoint | System | Pattern | Connector | Mock exists? | Why |
|---|---|---|---|---|---|
| OneNote pages (read) | SYS-005 | BFF + connector | CON-06 (new) | built here (`mocks/onenote-notes`) | hub access rules apply; delegated user; target throttles |
| Spreadsheet read, list export and refresh | SYS-022 | BFF + connector | CON-07 (new) | built here (`mocks/excel-workbooks`) | class filter before write; own drive only |
| Records | SYS-006 Dataverse | BFF + connector | CON-08 (existing, F-005) | yes (records mock) | new tables (CR-F033-01) |
| Documents | SYS-004 SharePoint | BFF + connector | CON-05 (existing, F-007) | yes (documents mock) | confirmed page and transcript with a parent |
| Identity | SYS-001 Entra ID | existing sign-in | CON-01 (existing) | yes (mock tokens) | seeded users' tokens |
| AI assistant | SYS-009 Copilot Studio | via F-020 only | CON-11 (existing, no change) | yes | held (DEC-F033-01) |
| Mass-export alert | F-008 security-event outbox (no new touchpoint) | existing | — | yes (security-monitoring mock) | `record.export` above 500 rows |

**Direct calls (NFR-INT-06)**: none. The web app calls only the BFF.

## Processing locations

| Component | Location |
|---|---|
| Web app, BFF, CON-06, CON-07, CON-08 | Australia (enforced by `*_PROCESSING_LOCATION`, TS-35) |
| SYS-005, SYS-022 | client tenant — placeholder in catalogue (OI-03) |
| Mocks | developer machine, local only |

## Access design

New `decideAction` conditions (CR-F033-02): `migration` (`data_steward`), `knowledge-session` (`data_steward`,
`se_lead` create), `spot-check` (`data_steward`), `session-participant` (decide proposals); export follows FS 2.2 with
the engager narrowed to own saved views. Every read door is in the probe. Same rule for screens, documents, exports and
(later) AI (`ring-fencing-residency.md`).

## Permissions to register (Proposal, OI-01, security lead)

| Scope | Type | Connector | Use | Class |
|---|---|---|---|---|
| `Notes.Read` | delegated | CON-06 | list and read the signed-in user's own notebooks | `general`, `sensitive`, `opinion` |
| `Files.ReadWrite` | delegated | CON-07 | read the steward's spreadsheet and write export workbooks in the user's own drive | `general`, `general-personal` |

Not proposed: `Notes.Read.All`, `Files.Read.All`, `Files.ReadWrite.All`, any application permission. **No scope
string is written in code until the register holds the entry** (`check_graph_scopes.py`).

## Threat model summary

`threat-model.md`: 28 STRIDE threats over 11 elements, 8 LINDDUN threats over 8 flows, each with a control and a TS
test. Residual risks RR-01 to RR-04 with owners.

## Performance and reliability

| Budget | Value | Test |
|---|---|---|
| Page p95 | ≤ 3 s | TS-41 |
| Store calls per check step | ≤ 3 per row + 3 | TS-41 |
| Store calls per load step | ≤ 4 per row + 2 | TS-41 |
| Export | ≤ 10,000 rows; writes in blocks of 1,000 | TS-22, TS-25 |

| Reliability | Behaviour | Test |
|---|---|---|
| Connector faults | retry with `Retry-After`, breaker, per-user limiter | TS-32 |
| Load interrupted | resumes per row, no duplicate | TS-11 |
| Write outcome unknown | `outcome_unknown`; next refresh rewrites | TS-23 |
| AI unavailable | `ai_unavailable`; manual path continues | TS-19 |

## Cost, run and support

`cost-model.md`: build ≤ 40 tasks, no new package or licence; run 0 Azure added (no new resource), Dataverse rows
within capacity, AI 0 until F-020. Owner: product owner. Support: payload-free diagnostics per connector; status views
on mocks.

## Rollback

Environment settings `MIGRATION_ENABLED`, `ONENOTE_IMPORT_ENABLED`, `KNOWLEDGE_SESSIONS_ENABLED`, `EXPORTS_ENABLED`
(read by the backend at start, P16; `true` in local and test so the started system serves every door, P10) set to
`false` hide the screens and refuse the doors (403 `NotAllowed`, logged); a test per switch is part of TS-02; revert the feature commits; CR rollbacks
in `architecture/change-requests.md`. Class: run; Azure cost 0; effort ≤ 1 day; owner tech lead.

## Decisions and waivers

ADR-F033-01 to 07 (Proposed; architect and product owner decide at G3). DEC-F033-01 to 17 and open items OI-01 to
OI-06, OI-F017-03, OI-F033-03, OI-F033-05 with owner, interim and gate: `checklists/open-items.md`. Waivers in force:
WVR-001, WVR-002. Manifest decisions applied: 1 (no automatic AI mode), 4 (WVR-002 build-time writer), 5 (name
screening against a test list only).

## Simplicity check

- No new service, queue, job, store or package; routes in the existing BFF.
- Steps run on the steward's click, not a background job (ADR-F033-01).
- One workbook per list, rewritten whole; no merge of cells (ADR-F033-03).
- OneNote by reference; no copy until confirm (ADR-F033-05).
- AI behind one seam with one fallback; nothing built that F-020 will own (ADR-F033-06).
- Rejected: an xlsx library, a CSV library, a sync job, a shared workbook store.

## Requirement-to-design map

| Requirement | Design | Test |
|---|---|---|
| FR-001 | `migration/` stage step; templates (research R-04) | TS-05, TS-06 |
| FR-002 | CON-07 `readTable`, own drive (DEC-F033-04) | TS-06 |
| FR-003 | `srih_migrationbatch`, `srih_migrationrow` (data-model §1) | TS-05 |
| FR-004 | check step (data-model §1.2) | TS-07 |
| FR-005 | `matching.ts` over readable records | TS-08 |
| FR-006 | `organisation-not-matched` exception | TS-07 |
| FR-007 | spreadsheet-first (ADR-F033-02); conflict report | TS-09 |
| FR-008 | batch scope and sensitivity | TS-05, TS-07 |
| FR-009 | re-import → merged, no new record | TS-10 |
| FR-010 | condition `migration` | TS-04, TS-24 |
| FR-011 | UI-01 to UI-04 | TS-37, TS-38, TS-39 |
| FR-012 | load step | TS-11 |
| FR-013 | `source`, `verified` from batch | TS-11 |
| FR-014 | reconciliation report | TS-12 |
| FR-015 | sign-off; `batch_closed` | TS-12 |
| FR-016 | access and change log | TS-14 |
| FR-017 | CON-06 owned notebooks | TS-15 |
| FR-018 | capture item `onenote-page` (CR-F033-03) | TS-15 |
| FR-019 | confirm → document (F-007) | TS-16 |
| FR-020 | `NOTES_PORT_CAPABILITIES` | TS-15, TS-27 |
| FR-021 | `notImported` with reason | TS-15 |
| FR-022 | held (DEC-F033-01) | TS-40 (held) |
| FR-023 | held (DEC-F033-01) | TS-40 (held) |
| FR-024 | proposal decisions by participant | TS-18 |
| FR-025 | content as data; AI part held | TS-26; TS-40 (held) |
| FR-026 | `ai_unavailable` path | TS-19 |
| FR-027 | `srih_knowledgesession` | TS-17 |
| FR-028 | session states (data-model §3.1); no calendar call | TS-17 |
| FR-029 | conditions `knowledge-session`, `session-participant` | TS-17, TS-18, TS-24 |
| FR-030 | `export-lists.ts`; Q5 interim A | TS-21 |
| FR-031 | export rights (CR-F033-02 E) | TS-20, TS-24 |
| FR-032 | `record.export`; alert above 500 | TS-22 |
| FR-033 | refresh in own drive | TS-23 |
| FR-034 | `WORKBOOKS_PORT_CAPABILITIES` | TS-25, TS-27 |
| FR-035 | delegated only | TS-27 |
| FR-036 | shared error list | TS-27, TS-32 |
| FR-037 | retry, breaker, limiter | TS-32 |
| FR-038 | `mapping.ts` per connector | TS-27 |
| FR-039 | modes; live refused | TS-35 |
| FR-040 | class filter; location | TS-35 |
| FR-041 | request id end to end | TS-36 |
| FR-042 | no copy, no content in logs | TS-27 |
| FR-043 | `connector-specifications/CON-06.md`, `CON-07.md` | TS-01 (files present and parsed) |
| FR-044 | mocks (ADR-F033-07) | TS-02, TS-34 |
| FR-045 | five fault modes | TS-32, TS-34 |
| FR-046 | mock description | TS-34 |
| FR-047 | seeds by script | TS-28 |
| FR-048 | offsets, version refusal | TS-28 |
| FR-049 | class caps | TS-28 |
| FR-050 | content types 17 to 19 | TS-28, TS-30 |
| FR-051 | two forms, safe addresses | TS-29 |
| FR-052 | migration defects; pilot counts | TS-30 |
| FR-053 | pack 2.18.0, all seeds re-derived | TS-33 |
| FR-054 | answer key coverage | TS-28 |
| FR-055 | held (DEC-F033-01) | TS-40 (held) |
| NFR-001 | audit | TS-14 |
| NFR-002 | rehearsal twice | TS-13 |
| NFR-003 | export log and alert | TS-22 |
| NFR-004 | mocks offline ≤ 5 min | TS-34 |
| NFR-005 | WCAG 2.1 AA | TS-37 |
| SC-001 | outcomes = key | TS-07, TS-13 |
| SC-002 | duplicates and disagree plants | TS-08, TS-09 |
| SC-003 | unverified flags | TS-11 |
| SC-004 | capture items per owner | TS-15 |
| SC-005 | dismissed and unconfirmed leave nothing | TS-16, TS-18 |
| SC-006 | access plants | TS-15, TS-23, TS-03 |
| SC-007 | export rows and columns per role | TS-21 |
| SC-008 | round trip | TS-25 |
| SC-009 | faults, filter, request id, live refused | TS-32, TS-35, TS-36 |
| SC-010 | mocks start | TS-34, TS-33 |
| SC-011 | seed classes and counts | TS-28, TS-30 |
| SC-012 | answer-key coverage | TS-28 |
| SC-013 | injection cases (AI) | TS-26; TS-40 (held) |

## Agent context update

Skipped: `AGENTS.md` and `CLAUDE.md` are not ours to write (AGENTS.md "Files that are never yours to write").

## Complexity Tracking

None. No constitution breach needs a justification.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/033-migration-import-and-knowledge/spec.md` | G2-approved | `92cc668ae574` |
| `specs/033-migration-import-and-knowledge/clarifications-pending.md` | G2 | `874390e192e9` |
| `governance/approvals/033-migration-import-and-knowledge/G2.yaml` | 2026-12-10 | `d87cdb5e2591` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `governance/baseline/BASELINE-MANIFEST.md` | current | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/business-intent.md` | 1.0 | `4062d4989d2c` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `14193be7f1d5` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `d3ee08d550c9` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/gates/gate-catalogue.yaml` | current | `06b04dc70974` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `governance/standards/backend-service-standard.md` | current | `b96caee32b67` |
| `governance/standards/api-contract-standard.md` | current | `48086e869ec3` |
| `governance/standards/data-classification-privacy-standard.md` | current | `d4356d34f448` |
| `governance/standards/frontend-standard.md` | current | `b8e12203c5c5` |
| `governance/standards/security-standard.md` | current | `4b287bcff04c` |
| `governance/standards/finops-cost-standard.md` | current | `bdc75aea7663` |
| `governance/standards/code-readability-standard.md` | current | `b82c4d37fab3` |
| `governance/standards/quality-performance-observability-standard.md` | current | `a39811e76a19` |
| `design/design-system.md` | current | `1dc9985ed4ab` |
| `docs/architecture/architecture.md` | before §21 | `8cc8d729a27c` |
| `prompts/plan-context.md` | current | `11be95e967fb` |
| `prompts/author-self-check.md` | current | `1bc0523273b1` |
