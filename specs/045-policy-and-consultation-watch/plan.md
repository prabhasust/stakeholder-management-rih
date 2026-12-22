# Implementation Plan: Policy and Consultation Watch

**Branch**: `sdd/F-045` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md) (G2 approved 2026-12-18 at `1daa23bb656d`; unchanged by this plan, see `checklists/spec-changes.md`)

**Input**: Feature specification from `specs/045-policy-and-consultation-watch/spec.md`. Depends on: F-022, F-037 (`features.yml`). Consumes merged F-002, F-003/F-048, F-005, F-006, F-010, F-012, F-013, F-014, F-034, F-043 (spec A-01).

**Labels**: **Source** (baseline or approved artefact, with ID), **Decision** (a person's, with reference), **Proposal** (this plan's, for a person to confirm; approving G3 confirms those marked so), **Assumption**, **Observed** (checked in this checkout on 2026-12-18), **Inferred**. Every choice is a named decision `DEC-F045-nn` with an owner and a gate ("Decisions and waivers"); nothing undecided is marked satisfied.

> **Gate blockers, stated first.** The spec says the plan gate does not pass while **OI-F045-SVC** is open (Catalogue owner and security lead must list the watch read as a third no-user service use of SYS-006) and needs the **P-03** privacy-impact run (drafted: `privacy-assessment.md`, the compliance owner answers §6). **OI-02** was due "before this feature's plan" and is still open; this plan relies on the decision as built, not on the texts. All three are in the G3 pack as **Needs input**.

## Summary

**Source**: FR-001 to FR-022, NFR-001 to NFR-003, SC-001 to SC-008; FS-R2-19; SIM 5.4, 5.5, §8 step 14. F-045 adds:

1. **A no-user watch read**: the F-012 job `policy-watch-read` reads policy items and open consultations through CON-15 (F-037's `PublicFeedsPort`), and stores one watch item per source item in a new table. It acts on the record store as a new least-permission persona whose exact set is enforced by a records-mock rule (ADR-F045-01). It never calls CON-16 and never reads people, issues, links, decisions or receipts. It registers only once the Catalogue lists it (OI-F045-SVC; fail closed).
2. **Backend-for-frontend doors** (`contracts/policy-watch-bff.openapi.yaml`, 7 operations): the watch list, the watch item page, deciding a suggestion, linking by hand, removing a link (archive), recording a receipt, and the linked-items section for issue and person pages. Suggestions are worked out per viewer on each read and never stored; one decision per pair is enforced by the store (ADR-F045-02). Receipts are read through CON-16 only after the viewer's sight of the consultation is decided (ADR-F045-03).
3. **Screens** W1 to W5 in `apps/web/src/features/policy-watch/`, composed from the design system (`contracts/policy-watch-ui.md`).
4. **Five record-store tables** and reuse of `srih_link` for person links (ADR-F045-05); **five F-034 settings** (approved sources, read interval, item scope, sensitivity, responsible person).
5. **Pack additions** for every FR-022 case, with answer-key entries written first, from templates (no AI), pack minor version bump and all seeds re-derived.
6. **Twelve additive change requests** to merged features (`architecture/change-requests.md`) and drafts for the human-owned Catalogue texts (OI-F045-SVC, OI-02).

Nothing is lodged at a portal, no connector is live, no Graph scope, package, region or charge is added.

## Technical Context

**Language/Version**: TypeScript 5.9.3 (strict) on Node.js 24.18.0, npm 11.16.0 (**Observed** `package.json` `engines`, devDependencies).

**Primary Dependencies**: existing pins only: React 19.3.1, react-dom 19.3.1, Vite 7.3.8, tsx 4.20.6, Vitest 4.0.15, Playwright 1.65.1, ESLint 9.39.1, Prettier 3.7.4, dependency-cruiser 18.9.0, `@types/node` 24.10.1; runtime `yaml` 2.8.0, `ajv` 8.17.1, `ajv-formats` 3.0.1 (**Observed**). **F-045 adds no package** (P15).

**Storage**: the hub's record store (SYS-006 via CON-08; records mock in simulation), five new tables, `SIMULATED_ONLY_TABLES` until the real Dataverse solution (DEC-F005-02). No cache, queue or copy; suggestions are not stored.

**Testing**: Vitest unit, contract, integration, security and system suites; Playwright end-to-end, accessibility and pictures; start-path tests through `startSystem()`; ring-fence pack, canary sweep and probe; answer-key rule (counts cases, fails on zero). Detail: `test-strategy.md`.

**Target Platform**: developer workstation and CI runner, simulated mode. No sandbox exists for SYS-013 or SYS-023 (SIM-SBX-03); SYS-006 sandbox by a person after DEC-F005-02.

**Project Type**: web application (React SPA + BFF) with a background job, connector use and a generator extension.

**Performance Goals**: standard pages ≤ 3 s for 95 % (NFR-PERF-02, FE-31); store-call and CON-16 call budgets per door (`nfr-verification-plan.md`). Load targets deferred by WVR-PERF-01 to F-036.

**Constraints**: synthetic data only; read only towards public sources; only `public` values and the receipt id sent; approved sources only (two mocks); live refused; no user present → no read of people, issues, links, decisions or receipts, no CON-16 call and no write but watch items and the read position; receipt id never logged; ≤ 10 CON-16 calls per list request, whatever the number of rows.

**Scale/Scope**: the Local pack (10 organisations, 40 people, 150 interactions, within 5 %), F-037's 2 policy items and 3 consultations plus the FR-022 additions; 25 seed files re-derived (**Observed**); pack 2.31.0 today (**Observed**).

**Commands** (existing, **Observed** in `package.json`; F-045 adds none):

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Test (all Vitest suites) | `npm test` |
| End to end | `npx playwright test --config tests/e2e/playwright.config.ts policy-watch-` |
| Generate pack, seeds, answer key | `npm run generate` |
| Validate pack | `npm run validate` |
| Start everything | `npm run start:local` |
| Scenario samples | `npm run scenario:samples` |
| Ring-fence probe | `npm run probe` |
| Residency / Graph scope | `python3 governance/scripts/check_residency.py` / `check_graph_scopes.py` |
| Secret scan, contract lint | gitleaks and Spectral run in CI only (not installed locally) |

## Constitution Check

*Gate before Phase 0; re-checked after Phase 1.* Every principle of `.specify/memory/constitution.md` 1.6.0 (`b181f3125d7d`), mapped to its control in `governance/gates/gate-catalogue.yaml` 2.7.0 (`06b04dc70974`). "No catalogue control" is stated where the catalogue has none.

| Principle | Control(s) | How the plan meets it | Evidence | Status |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Every FR, NFR and SC maps to a design element and a named test | "Requirement-to-design map"; `test-strategy.md` | PASS at G3; GTE-SPEC-02 at G4 |
| P2 Readable by the pair | GTE-READ-01 | Small modules by concern (`suggestion-rule.ts`, `receipt-reader.ts`, `consultation-status.ts`, `policy-watch-read.ts`); one message list (UI-F045); names from the spec and glossary proposals (watch item, watch link, suggestion) | Project Structure; `data-model.md` | PASS at plan; confirmed at G5 (E06) |
| P3 Simplest approved solution (reuse rule) | No catalogue control | **Reused**: F-037 `PublicFeedsPort`, `ConsultationPortalPort`, `ReadPosition`, `SubmissionStatus`, personas, approved list and mode checks; F-012 `Job`, runner lock, `SupportAlertSink`, `findIdentityProblems`; F-005 tables pattern, `SIMULATED_ONLY_TABLES`, branded call contexts; F-006 decide/read/change steps, access log, Problem; F-014 `srih_link`, `srih_role.side`, `checkPersonLink`, organisation tree, `If-Match`, person-page slots; F-022 `isOpenIssue`, `link_target_not_found`, issue link rule (FR-002), `LinkDialog` pattern; F-034 setting definitions; F-013 record-door conventions, `startSystem()`, `served-contracts.ts`; F-043 `tick`, grants, probe registry; F-003/F-048 generator, cast, answer-key envelope; F-050 components. **Defined for the first time**: five tables, `WatchItemKind`, `ConsultationStatus` (derived), `SuggestionOutcome`, `ReceiptCheckState`, five refusal reasons, five setting keys, RS-W1 to RS-W6, `MOCK-RECORDS-POLICY-WATCH-PERSONA`, `PolicyWatchStorePort`, `FeedsRunSelector`, UI-F045 messages. **Changed through CRs**: CR-F045-01 to -12 | "Simplicity check"; `architecture/change-requests.md` | PASS (reviewed by E06) |
| P4 Deliberate boundaries | GTE-ARCH-01, GTE-INT-05 | Web app → BFF → CON-08 / CON-16; job → CON-15 / CON-08; no direct call; no browser call to a connector | "Integration decisions"; architecture §37 | PASS |
| P5 Contracts before implementation | GTE-ARCH-03 | `policy-watch-bff.openapi.yaml`, `policy-watch-ports.md`, `record-store-f045-delta.md`, `policy-watch-answer-key.schema.json`, `policy-watch-ui.md` written before code | `contracts/` | Parse and schema compile: see DEC-F045-16. **Lint NOT RUN** (Spectral not installed), so GTE-ARCH-03 is **not** marked passed |
| P6 Identity and security by default | GTE-SEC-03 (G3); GTE-SEC-01, -02, -04 (G5) | Every BFF read and write as the signed-in user. **Service identity uses listed**: (1) `MOCK-RECORDS-POLICY-WATCH-PERSONA` (live: the watch read identity), no user present, reads and writes only `srih_watchitem` and `srih_watchreadposition` (RS-W1), refused to user tokens, **not yet in the Catalogue (OI-F045-SVC)**; (2) CON-15 as `MOCK-FEEDS-SERVICE-PERSONA` (existing, Catalogue SYS-013 `service`); (3) CON-16 as `MOCK-PORTAL-SERVICE-PERSONA` (existing, SYS-023 `service`), called only after the caller's sight is decided, receipt id only (ADR-F045-03, DEC-F045-03); (4) F-006's create-only access-log writer (existing), used by the BFF doors only: **the watch read job never uses it**. The job's refusal of an unapproved source is logged only in its operational log (CF-11: target, operation, outcome, reason `sourceNotApproved`; no payload) and writes no hub row; the store's change history for its watch-item writes is part of writing watch items (DEC-F045-21). No secret in browser code; no Graph scope | `threat-model.md`; ADR-F045-01, -03 | **Condition met (T112)**: OI-F045-SVC closed (Catalogue listing on the base at commit 19ea4778f); DEC-F045-03 confirmed by `DEC-F045-P03-CON16` |
| P7 One access rule on every surface | GTE-RF-01 | F-006 decision on every door; suggestions and counts only over openable records; `pair-stricter` and `link-stricter` rows; hidden = missing (404, `link_target_not_found`); every surface in the ring-fence pack and probe (CR-F045-11); fail closed (unreadable scope = most restrictive; missing setting = no item stored); kept replies only after a fresh decision | `ring-fencing-residency.md`; T-FENCE-01, T-IDEM-01 | **Condition**: simulated early warning only (P18) |
| P8 Privacy and accountable AI | GTE-PRV-01, GTE-RF-01, GTE-INT-06 | No AI; no score, rank, opinion or new person field; a person decides every link; D12 drafted (P-03) | `privacy-assessment.md` | **Condition met (T112)**: compliance owner's §6 answers (REG-004, DEC-F045-18, P-01) recorded by `DEC-F045-P03-CON16`; P-01 reviewed again at G5 |
| P9 Data stays in Australia | GTE-RES-01 | No new component or region; stores in SYS-006 | "Processing location" | PASS. **Observed** 2026-12-18: `check_residency.py` "RESIDENCY CHECK PASSED: 0 region problem(s), 12 unrecorded location(s)"; SYS-006, SYS-013, SYS-023 are not among the 12 |
| P10 Test first, synthetic, served when started, answer key | GTE-SPEC-02, GTE-DATA-01, GTE-ARCH-03, GTE-TEST-01 | Every test fails first; data only from the generator; T-START-01 reaches all 7 operations and the screens through `startSystem()`; job registered by the start (CR-F045-12); probe runs the three record doors (T-PROBE-01). **Answer-key rule**: every seeded-record test reads `policy-watch-answer-key.json`, counts its cases and fails on zero (column "Answer key?" in `test-strategy.md`) | `test-strategy.md` | PASS at plan; the job is served only after OI-F045-SVC (ADR-F045-01); GTE-TEST-01 parity job `not_built` |
| P11 Resilience and clear failure | No catalogue control | Position saved only after a full store; failed reads keep the position and show the last successful read in words; receipt failures keep the last known status; manual linking always available | "Performance and reliability" | PASS |
| P12 Performance within budget | GTE-PERF-01 | T-SPEED-01 to -03 per WVR-PERF-01 | `nfr-verification-plan.md` | **Condition**: load runs at F-036 (WVR-PERF-01) |
| P13 Accessibility | GTE-A11Y-01 | axe at three widths, keyboard, icon + word | T-A11Y-01, T-KBD-01 | PASS at plan; control `not_built` |
| P14 Cost is a design input | GTE-COST-01 | Zero run cost in this build with reasons; client quantities open for the cost owner | `cost-model.md` | PASS at plan; cost owner reviews (E14) |
| P15 Approved technology only | GTE-ARCH-04 | No new dependency | `package.json` unchanged | PASS |
| P16 Client-neutral core | GTE-ARCH-02 | Sources, interval, scope, sensitivity and responsible person are settings | `data-model.md` §6 | PASS |
| P17 Architecture artefacts current | No catalogue control | `docs/architecture/architecture.md` §37: context, containers, boundaries, seven sequences with failure paths, locations, rollback | architecture §37 | PASS |
| P18 Connector and mock for every backend | GTE-INT-01, -02, -03, -06 | CON-15, CON-16 and their mocks from F-037 (no change); CON-08 and the records mock change together; five tables refused outside simulated mode | `record-store-f045-delta.md` §4 | PASS for simulated scope |
| P19 Nothing leaves on its own | GTE-INT-04 | No lodge path; only the receipt id goes back to the portal that issued it, on a user's open | T-OPS-01 | PASS (simulated) |
| P20 Authoritative records in approved homes | GTE-ARCH-02 | Watch records only in SYS-006; no backend copy or cache | `data-model.md` | PASS |
| P21 A screen is built when it is seen | No catalogue control (G3 list; G5 pictures) | W1 to W5 compose `design/design-system.md` §8 and §12.1 only; list below; pictures from the started system compared with the reference | "P21 screen list"; `contracts/policy-watch-ui.md` | Screen list PASS at plan; pictures and comparison are G5 evidence |

**Catalogue controls not in the table**: GTE-AGT-01 and GTE-AGT-02 (agent controls; no agent, model or server added; no human-owned file written).

### P21 screen list

**Viewports**: 1440 × 900, 1024 × 768 (sanity) and 390 × 844 (`design/design-system.md` §11). **Themes**: light at all three; dark and contrast at 1440 and 390. Pictures as seeded users from the pack, simulated mode, started system; no check is moved to another size or theme to pass.

| # | Screen (test id) | Route | Named states pictured |
|---|---|---|---|
| W1 | Watch list (`policy-watch-list`) | `/policy-watch` | loaded (table and card view); loading; empty; no match; error with Try again; latest read failed banner; Closed consultation row; row with submission status; row with failed receipt check |
| W2 | Watch item page (`policy-watch-item`) | `/policy-watch/<id>` | policy item; consultation Open; Closed; with suggestions (Q4 user); no suggestions; more not shown; read-only user; linked; submission fresh; submission check failed; shown-not-stored; loading; error; not found |
| W3 | Accept person dialog (`watch-accept-person`) | on W2 | open; no role chosen; already decided; no longer suggested; saving; store unavailable |
| W4 | Link and receipt dialogs (`watch-link-dialog`, `watch-receipt-dialog`) | on W2 | link: open, not found, role missing, saved; receipt: open, wrong form, unknown, another consultation, portal down, saved |
| W5 | Linked policy items section (`linked-watch-items`) | `/issues/<id>`, `/stakeholders/people/<id>` | with items; none; loading; error |

**Post-design re-check**: no breach found; no waiver needed (no F13). Conditions, not passes: P5 (lint), P6 (OI-F045-SVC, DEC-F045-03), P7, P8 (P-03), P12; P21 pictures are G5 evidence.

## Cross-feature dependencies

**F-037 Public feeds and consultation portal connectors** (declared). Consumed: `connectors/public-sources/` (`PublicFeedsPort.readPolicyItems`, `readOpenConsultations`, `startPosition`; `ConsultationPortalPort.readSubmissionReceipt`; `ReadPosition`, `PolicyItem`, `Consultation`, `SubmissionReceipt`, `SubmissionStatus`; `createPublicFeedsConnector`, `createConsultationPortalConnector`; settings file `infra/profiles/proposed/public-sources.simulation.json`), both mocks (feeds 127.0.0.1:3452, portal 127.0.0.1:3450, **Observed**), their request logs, fault modes and fault fixtures, the pack items `PACK-ITEM-720001`, `720002`, `730001` (B4), `730002` (closed), `730003` (policy.publish), submissions `740001` to `740003`, the receipt form `^RCPT-[A-Z0-9]{8}$`, DEC-F037-16 (receipt id never logged), ADR-F037-05 grants. **Needed and missing**: (1) a user-token receipt read: CON-16 acts only as its service persona (PP-01, **Observed**); handled without changing F-037 by ADR-F045-03 (DEC-F045-03); (2) DEC-F037-20 (how the job reads an engine run): answered by ADR-F045-04 with CR-F045-06; (3) neither `PolicyItem` nor `Consultation` carries a unit or a status (**Observed**): units come from the register by organisation name (DEC-F045-09) and status is derived from `closesAt`. No F-037 file is changed.

**F-022 Issues, positions and message library** (declared). Consumed: `srih_issue` (`status` `open`/`closed`, `isOpenIssue`, `state`, `scope`, `sensitivity`, `version`), the issue-link rule (F-022 FR-002: `edit` on the issue and sight of the target), `link_target_not_found`, `role_side_mismatch`, the `Refused` 409 pattern, `LinkDialog` pattern, the issue page and its route `/issues/<id>`. **Needed and missing**: the issue page has no extension point (**Observed**) → CR-F045-04. F-022 has no unlink (FR-009 "no link is ever deleted"); F-045 removes only its own watch links, by archiving (CR-F045-01 limits archiving to `watchitem:` links).

**Merged features consumed** (A-01): F-002 (personas, request log → CR-F045-07), F-003/F-048 (generator → CR-F045-10), F-005 (tables, CON-08 → CR-F045-02), F-006 (access decisions, Problem → CR-F045-03, ring-fence surfaces → CR-F045-11), F-010 (navigation → CR-F045-09), F-012 (job runner → CR-F045-08), F-013 (start, served contracts → CR-F045-12), F-014 (person, organisation, `srih_link`, person-page slots → CR-F045-01), F-034 (settings → CR-F045-05), F-043 (`tick`, grants, probe → CR-F045-06, CR-F045-11).

**New shared modules named for later features**: `services/bff/src/policy-watch/` (watch doors, `suggestion-rule.ts`, `receipt-reader.ts`), `services/background/src/jobs/policy-watch-read.ts`, `PolicyWatchStorePort` in `connectors/record-store/`, `FeedsRunSelector` in `scripts/local-system/feeds-run-selector.ts`, `apps/web/src/features/policy-watch/`.

## Project Structure

### Documentation (this feature)

```text
specs/045-policy-and-consultation-watch/
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/
│   ├── policy-watch-bff.openapi.yaml        # 7 BFF operations
│   ├── policy-watch-ports.md                # job, store port, run selector, receipt reader, settings
│   ├── record-store-f045-delta.md           # 5 tables, RS-W1..W6, call context
│   ├── policy-watch-answer-key.schema.json  # FR-018
│   └── policy-watch-ui.md                   # W1..W5, UI-F045 messages
├── architecture/ADR-F045-01..05-*.md, change-requests.md
├── threat-model.md (D04)  privacy-assessment.md (D12)  ring-fencing-residency.md (D14)
├── nfr-verification-plan.md (D05)  test-strategy.md (D07)  cost-model.md (D13)
└── checklists/spec-changes.md
```

### Source Code (repository root)

```text
services/bff/src/policy-watch/               # NEW: doors, suggestion-rule.ts, receipt-reader.ts, consultation-status.ts, messages.ts
services/bff/src/server.ts                   # route registration (F-013 pattern)
services/background/src/jobs/policy-watch-read.ts   # NEW: the job (ADR-F045-01)
connectors/record-store/                     # PolicyWatchStorePort, createPolicyWatchCallContext, mapping (CR-F045-02)
mocks/record-store/                          # RS-W1..W6 (CR-F045-02); persona in log (CR-F045-07)
mocks/shared/persona.ts, request-log.ts      # CR-F045-02, CR-F045-07
packages/canonical-model/                    # five schemas, link artefact table (CR-F045-01, -02)
packages/settings-catalogue/                 # five F-045 definitions; list `allowed` (CR-F045-05)
packages/navigation-catalogue/, packages/access-model/areas.ts   # CR-F045-09
apps/web/src/features/policy-watch/          # NEW: W1..W5 (components, hooks, api, registrations)
apps/web/src/features/issues/IssuePage.tsx   # slot read (CR-F045-04, CR-F045-14: `linkedSections`; also `PersonRecordPage.tsx` and `shared/records/record-page-slots.ts`)
mocks/scenario-engine/run-controller.ts, target-map.ts   # grants with tick (CR-F045-06)
mocks/ring-fence-probe/door-registry.ts      # three doors (CR-F045-11)
scripts/local-system/{system-definition.ts,served-contracts.ts,feeds-run-selector.ts}   # CR-F045-12
data/synthetic/policy-watch-{plan,items,answer-key}.ts, content/policy-watch-templates.json   # CR-F045-10
tests/{unit,contract,integration,security,system}/…policy-watch…, tests/e2e/policy-watch-*.spec.ts
tests/scenarios/f045/showcase-step-14.yaml   # ADR-F045-04
```

**Structure decision**: web application layout of P4 (`apps/web`, `services/bff`, `services/background`, `connectors`, `mocks`). The domain rules (suggestion rule, status, receipt form) are pure modules with no I/O (BE-03, BE-04). Product code never imports `mocks/` or the answer key (dependency-cruiser; T-PACK-04).

## Requirement-to-design map

| Requirement | Design | Verification |
|---|---|---|
| FR-001 | `policy-watch-read` job; `PolicyWatchStorePort`; RS-W1; schedule from `policyWatch.readIntervalDays`; `tick` trigger | T-READ-01, T-READ-02, T-SVC-01, T-SVC-02 |
| FR-002 | unique (`sourceId`, `sourceItemId`) (RS-W3); merge by `itemId` | T-LIST-03, T-READ-03, T-FLT-02 |
| FR-003 | `listWatchItems`; `consultation-status.ts`; W1 | T-LIST-01, T-LIST-04, T-LIST-05, T-LIST-06 |
| FR-004 | `getWatchItem` questions and paper; W2 | T-LIST-02 |
| FR-005 | settings §6; F-006 on every door; ring-fence rows | T-FENCE-01 |
| FR-006 | `suggestion-rule.ts` (data-model §3); ADR-F045-02 | T-SUG-01, T-SUG-03, T-SUG-06, T-SVC-01 |
| FR-007 | `decideSuggestion`; RS-W4; role check | T-SUG-02 to T-SUG-05, T-SUG-07, T-SUG-08 |
| FR-008 | `linkWatchItem`, `removeWatchLink`; RS-W2, RS-W5 | T-LNK-01, T-LNK-03 |
| FR-009 | `listLinkedWatchItems`; W5; CR-F045-04 | T-LNK-02 |
| FR-010 | `recordReceipt`, `receipt-reader.ts`; ADR-F045-03; DEC-F045-04, -07, -08 | T-RCP-01 to T-RCP-08 |
| FR-011 | no lodge operation anywhere; contract review | T-OPS-01 |
| FR-012 | job failure path; receipt failure path; banner | T-FLT-01 to T-FLT-03, T-RCP-07 |
| FR-013 | F-034 list `allowed` (CR-F045-05); CON-15/16 approved list and mode (F-037) | T-SRC-01, T-SRC-02, T-MODE-01 |
| FR-014 | access-log entries (data-model §7); idempotency | T-AUD-01, T-IDEM-01 |
| FR-015 | UI-F045 messages; icon + word | T-UX-01, T-INJ-01 |
| FR-016 | served contracts, start parts, probe doors | T-START-01, T-PROBE-01 |
| FR-017 | `tests/scenarios/f045/showcase-step-14.yaml`; ADR-F045-04 | T-SHOW-01 |
| FR-018 | `policy-watch-answer-key.ts`; schema | T-PACK-02, T-PACK-04 |
| FR-019 | generator; seeds | T-PACK-03 |
| FR-020 | templates; screened cast; version | T-PACK-03, T-PACK-05 |
| FR-021 | reconcile | T-PACK-06 |
| FR-022 | `policy-watch-plan.ts` case list | T-PACK-01 |
| NFR-001 | mode refusal; no tenant | T-MODE-01, T-START-01 |
| NFR-002 | evidence labelling | T-EVD-01 |
| NFR-003 | outbound fields; store location | T-DCF-01, `check_residency.py` |
| SC-001 to SC-008 | `test-strategy.md` "Success criteria to tests" | same |

## Architecture views

Context, containers, trust boundaries B1 to B6, seven flows with text sequences and failure paths, processing locations and rollback: `docs/architecture/architecture.md` §37 "F-045 policy and consultation watch".

## Integration decisions

**Source**: IA-01 matrix (`integration-architecture-standard.md` 2.7.0); Catalogue SYS-006, SYS-013, SYS-023.

| Touchpoint | Target | Connector | Pattern | IA-01 row that decided it | Mock exists? | Sandbox | Contract | Sequence |
|---|---|---|---|---|---|---|---|---|
| Watch read of policy items and open consultations | SYS-013 | CON-15 | Connector called by a background job | "needs application-only permission" (service identity, no user) | Yes (F-037 feeds mock) | None (SIM-SBX-03) | F-037 `public-feeds-mock.openapi.yaml` | S1 |
| Watch items and read position | SYS-006 | CON-08 (watch context) | Connector called by the job | as above | Yes (records mock + RS-W1) | Evo-Sim, after DEC-F005-02 | `record-store-f045-delta.md` | S1 |
| Watch list, item page, decisions, links, linked items | SYS-006 | CON-08 (user) | BFF + connector | "hub access rules must be applied to the result" | Yes | after DEC-F005-02 | `policy-watch-bff.openapi.yaml`; delta | S2, S3, S4, S6 |
| Receipt read | SYS-023 | CON-16 | BFF + connector | "needs application-only permission" (CON-16 service identity); "hub access rules" | Yes (F-037 portal mock) | None | F-037 `consultation-portal-mock.openapi.yaml` | S5 |
| Approved source setting | SYS-006 (`srih_settings`) | CON-08 | BFF (F-034) | "hub access rules" | Yes | after DEC-F005-02 | F-034 `admin-bff.openapi.yaml` | S7 |

IA-07: every user read is synchronous and bounded; the watch read is asynchronous (job). IA-08: the job is safe to run twice (unique key; position after full store). IA-09, IA-10: F-037's retry, breaker and limiter. IA-11: budgets in `nfr-verification-plan.md`; public-source headroom is F-036's. IA-12: no cache. IA-13: F-037's caller-held position. IA-15: one request id from browser to target. IA-16: F-037's outbound class filter. IA-17: architecture §37. IA-20: nothing lodged.

### Direct calls (NFR-INT-06)

None. The web app calls only the BFF.

| Call | Service | Permission | No secret needed? | No hub access rule needed? | Register entry |
|---|---|---|---|---|---|
| — | — | — | — | — | — |

**Graph scopes**: none used or proposed. **Observed** `check_graph_scopes.py`: "GRAPH SCOPE CHECK PASSED: 0 problem(s)".

## Processing location

| Component | Radar or Catalogue entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| BFF doors | radar backend runtime (Node.js); existing BFF | public, general, general-personal | workstation / CI now; UST Azure Australian region when hosted (F-011) | Yes |
| Watch read job | existing background service (F-012) | public, general | as above | Yes |
| Five tables | SYS-006 (Catalogue residency "Australia geography") | public, general, general-personal | records mock now; client Dataverse later | Yes |
| Web screens | existing web app | as shown to the user | browser; served from the existing host | Yes (no new host) |
| Feeds and portal mocks | F-037 | synthetic | loopback | Yes |
| Real public sources | not in scope (OI-F045-SRC) | public sent | unknown | Refused unless recorded Australia (F-037 FR-018) |

No AI model and no build-time writer is used (FR-020).

## Access design

**Source**: FR-005, FR-007, FR-008, FR-010; FS-ACC-01 to FS-ACC-04; Q3, Q4; spec feedback 1 and 2.

- **Sight**: F-006 `view` on the watch item's scope and sensitivity (settings at store; Network, General in simulation). Hidden = missing (404).
- **Act (Q4)**: role `strategy-and-engagement-lead` or `data-steward` with `edit` on the item and `view` on the target; issue links also `edit` on the issue. Everyone else read only (`actions` all false; 403 logged on a call).
- **Suggestions**: rule run as the caller; only same-scope targets the caller may open; counts only over those.
- **Receipts**: sight decided first (ADR-F045-03); id shown to Q4 only; status stored by Q4 only.
- **No user**: the job's persona reads and writes only its two tables (RS-W1); no `DecidedSight` exists without a user.
- **Fail closed**: unreadable scope or sensitivity → most restrictive; missing watch settings → the job stores nothing and reports `bad_data`.
- **Probe and pack**: three record doors in `RECORD_DOORS`; `POLICY_WATCH_SURFACES` rows (CR-F045-11).

Detail: `ring-fencing-residency.md`.

## Threat model summary

Full model: `threat-model.md`. Top items:

| Threat | Control | Test |
|---|---|---|
| No-user job reads people, issues, links or receipts, or calls CON-16 | RS-W1, port type, `DecidedSight` | T-SVC-01, T-SVC-03, T-RCP-06 |
| Suggestions or counts reveal hidden records | Rule as the caller; counts over openable rows | T-SUG-04, T-FENCE-01 |
| Two decisions for one pair | Store unique key | T-SUG-07 |
| Receipt id leaks | Never logged; fixed error text | T-AUD-01, T-RCP-05 |
| Real source added to the list | `allowed` list; F-037 approved list | T-SRC-01, T-SRC-02 |
| Hub lodges at the portal | No lodge path | T-OPS-01 |

## Performance and reliability

| Budget or target | How it is met | Test |
|---|---|---|
| NFR-PERF-02 (3 s) | batched suggestion reads per page; ≤ 10 CON-16 calls per list request | T-SPEED-01 |
| Store-call budgets | `nfr-verification-plan.md`: list 14; item 12 (read-only viewer) or 12 (Q4 viewer storing a status); decide 32 (accept), 28 (reject), 22 (lost race); link 23; unlink 18; linked-to 4; list of 50 rows 21 (one row costs 11, so 50 rows do not cost the same as one; the list is capped at 50 rows a page, so the cost is bounded), item page with 50 and 50 13. Measured alone and set as ceilings by the product owner's ruling of 19 Dec 2026, "Raise to measured, both" (OI-F045-BUDGETS); a rise fails | T-SPEED-02, T-SPEED-05 |
| CON-16 calls | started system, one credential: ≤ 10 per list request whatever the rows, ≤ 20 per item page. Showcase runs only: ≤ 1 + k per receipt, own budget | T-SPEED-03, T-SPEED-04, T-RCP-08 |

| Dependency down | What still works | What the user is told |
|---|---|---|
| Feeds mock throttled, slow or down | list of stored items; linking | W1 banner with last successful read; position unchanged; next read catches up |
| Malformed feed item | the other items | support alert (NFR-AVL-11) |
| Portal down, slow or throttled | page with stored status | "We could not check the submission status just now…" (UI-F045-11) |
| Record store down | nothing | 503 with UI-F045-08 / error state with Try again |
| Catalogue listing missing | screens (empty list), hand links on stored items | job not registered; reported in start output |

## Cost, run and support impact

- **Cost model (D13)**: build is engineering effort only; run cost **0** in this build (simulated, no licence, no Azure resource, no AI). Client quantities on LIC-002 and LIC-003 open for the cost owner. Detail: `cost-model.md`.
- **Proposed class** (finance confirms): build; run lines only at a client. **Cost owner**: `cost-owner`.
- **Support**: F-012 support alerts on failed reads and malformed items; payload-free diagnostics; read health on W1.
- **Rollback**: revert the feature's merge commit. This removes the doors, screens, job, store port and context, mock rules and persona, five tables, settings definitions, navigation item, probe doors, generator extension and scenario, and restores the previous pack version and seeds in the same revert. The additive CR changes (Problem reasons, slot read on the issue page, list `allowed` check, tick grants, runner trigger, request-log persona) are reverted with it; no other feature uses them yet (**Inferred**). Nothing outside the repository changes; no tenant or store holds F-045 data. A partial rollback is not supported: seeds and code move together.

## Decisions and waivers

Owners are roles; under WVR-001 the product owner holds the tech lead, architect, security lead and compliance owner roles until 2027-03-31.

| ID | Summary | Owner | Gate | Status |
|---|---|---|---|---|
| Q1 to Q5, P-01 | Spec defaults (assumed - pending review), confirmed to stand by spec feedback 1 ruling 5; G2 approved with no conditions | Product owner | G2 (2026-12-18) | **Decided** at G2; P-01 effects applied as Proposals (DEC-F045-05) |
| OI-F045-SVC / DEC-F045-01 | Catalogue SYS-006 lists the policy watch read with its exact set (draft text in `architecture/change-requests.md`); the job refuses to register until then (ADR-F045-01) | Catalogue owner; security lead | **Before G3 passes** (spec) | **Open** (human-owned file) |
| OI-02 | SYS-023 `purpose`, SIM §3.2 CON-16 row and the F-045 roadmap brief say CON-16 reads consultations; F-037 Decision Q1 and the build say CON-15. Plan relies on the decision as built | Catalogue owner; product owner | Was due before this plan | **Open** (human-owned texts) |
| OI-04 | SYS-023 `data_classes` and the receipt status class | Catalogue owner; compliance owner | G3 (compliance point) | **Open**; plan keeps DEC-F037-16 handling |
| P-03 | Privacy-impact run done (`privacy-assessment.md`); compliance owner answers §6 (REG-004) | Compliance owner | **Before G3 passes** (spec) | **Open** (answer pending) |
| DEC-F045-02 / ADR-F045-02 | Suggestions per viewer, batched per page, never stored; decisions one per pair | Architect | G3 | Proposed |
| DEC-F045-03 / ADR-F045-03 | Receipt read: sight decided as the caller, then CON-16 as its listed identity; this is how FR-010 "with that user's own access" is met with F-037 as built | Security lead | G3 | Proposed (**Condition** on P6) |
| DEC-F045-04 | A refreshed status is stored only for a Q4 viewer; others see it not stored (spec review point 1) | Product owner | G3 | Proposed |
| DEC-F045-05 | Rejection final for the pair and hides it from every user (P-01) | Product owner | G3 | Proposed (P-01) |
| DEC-F045-06 | Five F-034 settings; interval in days 1 to 7, default 1 (Q5); scope and sensitivity pair for the one item source; a second item source needs its own pair with OI-F045-SRC | Product owner; architect | G3 | Proposed (CR-F045-05) |
| DEC-F045-07 | The cap is on CON-16 calls: at most 10 per list request, whatever the number of rows or receipts; a receipt past the cap shows its stored status with the time last checked (`not_checked`); a row lists its first 10 receipts (spec review point 2; plan feedback 1 ruling 2) | Product owner | G3 | Proposed |
| DEC-F045-08 | Receipt id shown only to Q4 roles | Product owner; compliance owner | G3 | Proposed |
| DEC-F045-09 | Organisation match by exact name plus all units; a target is suggested only when its scope equals the item's exactly (a `hub-wide` item suggests only `hub-wide` people; a `network` item never suggests a `network-and-retail-facing` person) | Product owner | G3 | **Decided** (coordinator under DLG-001, plan feedback 1 ruling 2: the restrictive choice) |
| DEC-F045-10 / ADR-F045-05 | Five tables; person links in `srih_link`; removal archives | Architect | G3 | Proposed (CR-F045-01, -02) |
| DEC-F045-11 / ADR-F045-04 | Engine grants reach the job and the receipt reader in process; answers DEC-F037-20 | Architect; security lead | G3 | Proposed (CR-F045-06, -08) |
| DEC-F045-12 | Pack version: next free minor at rebase (2.32.0 if free; **Observed** 2.31.0); tests never hard-code it | Tech lead | Before implement | Proposed |
| DEC-F045-13 | At most 50 people and 50 issues suggested per item, ordered by name and title, with "more not shown" | Product owner | G3 | Proposed |
| DEC-F045-14 | Records-mock log gains the caller persona (CR-F045-07) for SC-002 | Architect | G3 | Proposed |
| DEC-F045-15 | First read starts 365 days before now (A-P1, research R-06) | Product owner | G3 | Proposed |
| DEC-F045-16 | Contract parse and schema compile **not run**. Tried again in the plan-feedback-1 round (**Observed**): `node_modules/@stoplight` and `node_modules/.bin/spectral` are absent, and the commands that would parse the YAML or run a linter (`node -e`, `npx redocly lint`) were refused for approval in this session, so neither ran. `@redocly/openapi-core` is present but was not run either. T-CTR-01 runs the parse first at implement. Lint not run (Spectral not installed); GTE-ARCH-03 not marked passed. Command for a person: `npx --yes @stoplight/spectral-cli@6.17.1 lint specs/045-policy-and-consultation-watch/contracts/policy-watch-bff.openapi.yaml --ruleset .spectral.yaml` | Tech lead | Parse: before implement; lint: G5 | **Open** |
| DEC-F045-17 | One F-012 work item per item source per run (research R-01) | Architect | G3 | Proposed |
| DEC-F045-18 | Data classes of new fields as `data-model.md` §1 (DC-02) | Compliance owner | G3 | Proposed |
| DEC-F045-19 | Navigation item "Policy watch" in the engagement group (CR-F045-09) | Product owner | G3 | Proposed |
| DEC-F045-20 | Rule numbers RS-W1 to RS-W6 take the next free `RS-` numbers at implement | Tech lead | Before implement | Proposed |
| DEC-F045-21 | The no-user watch read writes only watch items and its read position, with the change history the store keeps for those writes. An unapproved source is refused before any call and logged only in the job's operational log (CF-11: target, operation, outcome, reason `sourceNotApproved`; no payload); no access-log entry, no hub row. Settles the review's blocking finding by option (a), the narrower one (plan feedback 1 ruling 1) | Security lead; product owner | G3 | **Decided** (coordinator under DLG-001); the Catalogue text of OI-F045-SVC is the product owner's to record |
| DEC-F045-22 | `listWatchItems` never stores a status. Only `getWatchItem`, for a Q4 viewer, stores one, when it differs from the stored one or the stored time is at least 5 minutes old (**Proposal**: the 5 minutes is mine, the product owner may change it). The log entry is written first; if the log write or the store fails, nothing is stored, the fresh status is shown with `statusStored: false` and a plain-English `statusNote` (UI-F045-12). Threat T5, tests T-RCP-09 to T-RCP-11 | Product owner; security lead | G3 | Proposed (most restrictive choice, ruling 2) |
| DEC-F045-23 | `decideSuggestion` accept writes the link first (idempotent by pair), then the decision row. A failure between leaves a link and no decision, completed by the next accept. A lost race against a reject archives the link just made. Tests T-SUG-07, T-SUG-10 | Architect | G3 | Proposed (ruling 2) |
| DEC-F045-24 | `portalCredentials()`: in the started system one credential and one CON-16 call per receipt; the extra tries over engine runs apply to showcase runs only, in their own budget (≤ 1 + k per receipt; T-SPEED-04); the list cap of 10 calls counts every try | Architect; security lead | G3 | Proposed (ruling 2; ADR-F045-04) |
| OI-F045-SRC | Approval of real sources | Client (SIM Q7) | Before any real source | **Open** (not this feature) |
| OI-01 | Submissions tracker (FS-R2-05) has no carrier | Product owner | Replanning | **Open** |
| P-02 | Glossary terms | Glossary owner | G3 | **Open** (request in `change-requests.md`) |
| WVR-001, WVR-PERF-01 | Single approver; performance runs at F-036 | — | — | In force |

No new waiver is requested. WVR-002 is not used (no AI content).

## Change requests (schema and public interface)

AGENTS.md requires an ADR and a G3 change request for a schema change or public-interface change. Twelve additive CRs, listed with owners and reasons in `architecture/change-requests.md` (CR-F045-01 to CR-F045-12), plus drafts for the human-owned Catalogue texts (OI-F045-SVC, OI-02, OI-04) and the glossary (P-02).

**Proposed change to `docs/architecture/architecture.md`**: new §32 (made in this step, P17).

## Simplicity check

| Addition | Needed by | Simpler option considered |
|---|---|---|
| Watch read job | FR-001 | BFF timer (no lock, alert or identity check) |
| Watch persona and RS-W1 | FR-001, NFR-SEC-A11 | Reuse a listed persona (broader) |
| Five tables | FR-002, FR-006 to FR-010 | Fewer tables would merge accept and reject or receipts into items (no unique pair key; wider rows for the job) |
| Suggestion rule module | FR-006 | Stored suggestions (forbidden) |
| Receipt reader with `DecidedSight` | FR-010, US3-7 | A plain function (a job could call it) |
| `FeedsRunSelector` | FR-017 | Showcase by hand only (fails FR-017) |
| Five settings | FR-001, FR-005, FR-013 | Hard-coded values (breaks P16) |
| Twelve CRs | reuse rule P3 | Parallel modules (second definitions) |

Not added: a cache, a queue, a new service, a package, a lodge path, a notification, an AI source. No layer without a requirement remains.

## Complexity Tracking

No constitution violation; nothing to justify.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/045-policy-and-consultation-watch/spec.md` | G2 approved | `1daa23bb656d` |
| `specs/045-policy-and-consultation-watch/clarifications-pending.md` | 2026-12-18 | `c778d29f71a2` |
| `governance/approvals/045-policy-and-consultation-watch/G2.yaml` | 2026-12-18 | `5a67837ba7ab` |
| `specs/045-policy-and-consultation-watch/reviews/spec-review.md` | Pass 3 | `2bf906472ed0` |
| `specs/045-policy-and-consultation-watch/review/impact.md` | After feedback 2 | `34b44e89b9da` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `docs/architecture/architecture.md` | before this change | `37f203143d53` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/business-intent.md` | 1.0 | `4062d4989d2c` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/design-reference.md` | Unversioned | `52f9b07ea5d1` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `14193be7f1d5` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/README.md` | 2.7.0 | `c5791a4bd9b4` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/api-contract-standard.md` | 2.4.0 | `48086e869ec3` |
| `governance/standards/backend-service-standard.md` | — | `b96caee32b67` |
| `governance/standards/frontend-standard.md` | — | `b8e12203c5c5` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/standards/code-readability-standard.md` | 2.7.0 | `b82c4d37fab3` |
| `governance/standards/licence-consumption-register.yaml` | 2.7.0 | `edae012c8463` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `design/design-system.md` | Version 2 (theme v3) | `0097c4b8a628` |
| `features.yml` | Roadmap | `3b3e0837f49a` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `specs/037-public-feeds-and-consultation/plan.md` | F-037, merged | `ad3e7990cf93` |
| `specs/037-public-feeds-and-consultation/contracts/public-feeds-mock.openapi.yaml` | 1.0.0 | `41cc59dde53b` |
| `specs/037-public-feeds-and-consultation/contracts/consultation-portal-mock.openapi.yaml` | 1.0.0 | `ea948372899a` |
| `specs/037-public-feeds-and-consultation/architecture/ADR-F037-02-one-service-persona-per-public-source-connector.md` | F-037 | `aecc93e56f97` |
| `specs/037-public-feeds-and-consultation/architecture/ADR-F037-05-engine-run-credential-for-the-connector.md` | F-037 | `cc0ad2b96d19` |
| `specs/037-public-feeds-and-consultation/mock-specifications/portal-mock.md` | F-037 | `eae39b83ab41` |
| `specs/037-public-feeds-and-consultation/connector-specifications/CON-16.md` | F-037 | `0eb8dc2f60a8` |
| `specs/022-issues-positions-and-message/plan.md` | F-022, merged | `e1e60fa00fa7` |
| `specs/022-issues-positions-and-message/contracts/issues-positions-bff.openapi.yaml` | 1.0.0 | `e21ee769b610` |
| `specs/006-access-model/contracts/access-bff.openapi.yaml` | 1.3.0 | `3f7cbc8ff4e1` |
| `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` | 1.4.0 | `d50c488aab24` |
| `specs/034-administration/contracts/admin-bff.openapi.yaml` | F-034 | `56d3b6b389e3` |
| `specs/034-administration/contracts/setting-definition.schema.json` | F-034 | `3553ad24c4a2` |
| `connectors/public-sources/port.ts` | F-037 code | `953f13b1eaad` |
| `connectors/record-store/port.ts` | F-005 code | `f06671f32fc6` |
| `services/background/src/domain/job.ts` | F-012 code | `c85b60761bac` |
| `services/background/src/domain/job-runner.ts` | F-012 code | `c3a9348c2662` |
| `mocks/sys-023-consultation-portal/routes.ts` | F-037 code | `b1eea7a7cd27` |
| `mocks/shared/request-log.ts` | F-002 code | `f369ae99a46c` |
| `scripts/local-system/system-definition.ts` | F-013 and later | `4f1e96587cab` |
| `scripts/hub-job-triggers.ts` | F-009 and later | `53fb3befc9c1` |
| `data/synthetic/config/pack.json` | Pack 2.31.0 | `7687aef81f64` |
| `data/synthetic/public-sources-plan.ts` | F-037 code | `8f62816d6171` |
| `package.json` | Unversioned | `15049d9c6e2b` |
