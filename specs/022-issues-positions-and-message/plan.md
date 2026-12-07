# Implementation Plan: Issues, positions and message library

**Branch**: `sdd/F-022` | **Date**: 2026-12-08 | **Spec**: [spec.md](./spec.md) (approved at G2, `a09a91dedfbf`; not changed at this stage)

**Input**: Feature specification from `specs/022-issues-positions-and-message/spec.md`. Depends on: F-014 (declared).
Builds on merged F-005, F-006, F-009, F-010, F-013, F-014, F-019, F-028, F-043, F-048, F-050 (spec A-01, Dependencies).

**Labels**: **Source** (baseline or approved artefact, with ID), **Decision** (a person's, with owner and date),
**Proposal** (this plan's; approving G3 confirms the ones marked so), **Assumption**, **Observed** (checked in this
checkout on 2026-12-08), **[Confirm]** (a vendor fact a person checks before the first sandbox run). Every open choice
is a named decision `DEC-F022-nn` with an owner and a gate; none is marked satisfied.

## Summary

**Source**: FR-001 to FR-038, NFR-001 to NFR-004; FS §6.7; SYS-006 / CON-08. F-022 adds:

1. **Issues** (`apps/web/src/features/issues/`, `services/bff/src/api/issue-doors.ts`): list, search, page, create
   (also from an interaction), change, close and reopen, link people with one role, interactions and positions; the
   state of play on person and organisation pages (F-014, CR-F022-05); `isOpenIssue` as the one "open" definition.
2. **The message library** (`apps/web/src/features/message-library/`, `services/bff/src/api/position-doors.ts`,
   `position-version-doors.ts`, `services/bff/src/positions/`): library list, search and filters; position page with
   the current approved wording, history and, for its audience only, the open version.
3. **Basic approval by one named approver** (FS 6.7): draft → in review → approved or returned; every author barred;
   approval as one change set against a submission fingerprint (ADR-F022-04); retirement; review dates.
4. **Draft privacy on every route**: an audience per open version and never-approved position, enforced by the store
   as the user (RS-20) and re-checked by F-006 (ADR-F022-02); draft work never touches the public position row
   (ADR-F022-01); blind actions as store actions called as the user (ADR-F022-03); SCK-07 for the Ask pane.
5. **Narrowed rights** in F-006 (ADR-F022-05; CR-F022-01) and the matching records-mock rules (CR-F022-03).
6. **Generator extension**: every FR-030 case, the storyline A pricing position (v1–v3 approved, v4 in review), an
   answer key written before the items, a new pack version, and showcase step 7 through the scenario engine.

Nothing goes live; simulated only (baseline decision 2).

## G2 carry-ins (first step of this stage)

The G2 approval (`governance/approvals/022-issues-positions-and-message/G2.yaml`, `4f4449cbe114`) confirms coordinator
choices 1 to 18, keeps OI-F022-01 open and carries the spec review's pass-3 "worth fixing" items to the plan. `spec.md`
is not edited (that would make G2 stale). The plan applies the reading in `research.md` R-18, for the product owner to
confirm at G3 (**DEC-F022-01**):

1. **Q8 effects**: while a version is In review and neither the approver nor the owner can act, the position's scope
   and sensitivity can be changed only by an author who can see the version and holds the update right; with no such
   author, the classification stays as it is and the approved wording stays in use. No extra right is added.
2. **Story 3 sc. 18**: with an open version, a title, type or issue change goes into the open Draft (owner or author
   only) and is refused while In review (`version_in_review`); only scope and sensitivity may change on the position,
   and only by a user who can see the open version.
3. **"Every version Discarded"**: a never-approved position whose every version is Discarded shows Discarded; its owner
   and the authors of any of its versions still find it.

The changes to earlier features listed in the spec (items 1 to 7) are raised as ADR-F022-05 and CR-F022-01 to
CR-F022-04.

## Technical Context

**Language/Version**: TypeScript 5.9.3 (strict) on Node.js 24.18.0, npm 11.16.0 (**Observed** `package.json`, `.nvmrc`).

**Primary Dependencies**: existing pins only (**Observed**): React 19.3.1, Vite 7.3.8, Vitest 4.0.15, Playwright
1.65.1, ESLint 9.39.1, tsx 4.20.6, `yaml`, `ajv`. SHA-256 for the fingerprint from Node's built-in `node:crypto`.
**F-022 adds no package**; `package.json` and `package-lock.json` are unchanged.

**Storage**: none new. Existing Dataverse tables `srih_issue`, `srih_position`, `srih_positionversion`, `srih_link`
(F-005), with new fields and enums (CR-F022-02); the existing setting `review.months.position` = 3; the existing
access log.

**Testing**: Vitest unit, contract, integration, security and system (through `startSystem()`); Playwright through the
started web app; axe; the ring-fencing pack and probe; mock parity. Detail: `test-strategy.md`.

**Target Platform**: modern browsers at desktop, tablet and phone widths; workstation and CI in simulated mode. Sandbox
only by a person, after DEC-F022-05.

**Project Type**: web feature (React SPA screens, BFF doors) with additive and narrowing changes to the access model,
CON-08, the records mock, the scenario engine and the generator.

**Performance Goals**: page loads ≤ 3 s and searches ≤ 5 s for 95% (NFR-PERF-02, -03); quick checks only in this
feature (WVR-PERF-01, owner rule of 7 Dec 2026).

**Constraints**: synthetic data only; no direct call; every read and write as the signed-in user; no service identity
writes a business record; draft work leaves the position row untouched; simulated mode only.

**Scale/Scope**: 25 new BFF operations; 4 screens and one changed section; 5 new mock rules; 10 CRs; FR-030's 10 case
groups in the Local pack; 43 seeded hub users (**Observed**).

**Commands** (all existing, **Observed** in `package.json`; F-022 adds none):

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Test (Vitest, all suites) | `npm test` |
| Browser tests | `npm run test:e2e` |
| Generate pack, seeds, answer keys | `npm run generate` |
| Validate pack / reconcile | `npm run validate` / `npm run reconcile` |
| Generate web API types | `npm run generate:api-types` |
| Start everything (simulated) | `npm run start:local` |
| Ring-fence probe | `npm run probe` |
| Residency / Graph scope checks | `python3 governance/scripts/check_residency.py` / `check_graph_scopes.py` |
| Secret scan, contract lint | `gitleaks` and Spectral run in CI only (`.github/workflows/harness-quality.yml`; **not installed** locally) |

## Constitution Check

*Gate before Phase 0; re-checked after Phase 1.* Every principle of `.specify/memory/constitution.md` 1.4.0
(`973481983343`), mapped to its control in `governance/gates/gate-catalogue.yaml` 2.7.0 (`06b04dc70974`). "No
catalogue control" is stated where the catalogue has none.

| Principle | Control(s) | How the plan meets it | Evidence | Status |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Every FR, NFR and SC maps to a design element and a named test | "Requirement-to-design map"; `test-strategy.md` | PASS at G3; GTE-SPEC-02 at G4 |
| P2 Readable by the pair | GTE-READ-01 | Small modules by concern (`lifecycle`, `viewer-status`, `audience`, `fingerprint`, `approver-eligibility`); one message list; glossary names (issue, position, version, state of play, named approver) | Project Structure; `data-model.md` | PASS at plan; confirmed at G5 (E06) |
| P3 Simplest approved solution (reuse rule) | No catalogue control | **Reused**: F-006 decide/read/change steps, problem format, access log, scope-change door and bound-action pattern; F-013 record-door conventions, `startSystem()`, cursor and page size; F-014 `If-Match`, change sets, `once` idempotency, `groupsOfNamedUser`, `HubUserRef`, linked records; F-050 components; F-043 `user.action`; F-048 generator, cast, reconcile; F-014 answer-key envelope; the review-period setting. **Defined for the first time**: issue and position enums, version fields, RS-20 to RS-24, `PositionStorePort`, problem type `refused` and its reasons, `positionEvent` values, SCK-07, SAF-F022-01, `isOpenIssue`, `wording-to-use.ts`, `roles-of-links.ts`. **Changed through CRs**: CR-F022-01 to -10 | "Simplicity check"; `architecture/change-requests.md` | PASS (reviewed by E06 at G5) |
| P4 Deliberate boundaries | GTE-ARCH-01, GTE-INT-05 | Web app → BFF → CON-08 only; no direct call; vendor names only in `connectors/record-store/` | "Integration decisions"; architecture §15 | PASS |
| P5 Contracts before implementation | GTE-ARCH-03 | `contracts/issues-positions-bff.openapi.yaml` (25 operations), `record-store-delta.md`, `message-library-answer-key.schema.json`, `issues-positions-ui.md` written before code | `contracts/` | **NOT RUN (lint and parse)**: Spectral is not installed and the parse command needed a permission not granted in this session; read by eye. **Not** marked passed (DEC-F022-06) |
| P6 Identity and security by default | GTE-SEC-03 (G3); GTE-SEC-01, -02, -04 (G5) | Every read and write as the signed-in user, including the two bound actions; **service identity use listed**: none new; F-006's existing create-only access-log writer records the events. No secret in browser code; no Graph scope | `threat-model.md` | GTE-SEC-03: evidence ready for the security lead (decides) |
| P7 One access rule on every surface | GTE-RF-01 | RS-20 in the store + F-006 `draft_audience` on every route; every new surface in the ring-fencing pack and probe (CR-F022-09); fail closed (an unreadable audience or status = not shown); kept replies only after a fresh decision | `ring-fencing-residency.md`; T-FENCE-01, T-DRF-01 to -08 | **Condition**: simulated early warning only (P18); real evidence in sandbox after DEC-F022-05 |
| P8 Privacy and accountable AI | GTE-PRV-01, GTE-RF-01, GTE-INT-06 | No opinion field; D12 drafted with three questions; FR-018 and SCK-07 keep the assistant to current approved wording; a person approves every version | `privacy-assessment.md`; T-ASK-01 | **Condition**: compliance owner decides PA-1 to PA-3 (REG-003, REG-004); E09 review of the WVR-002 content and FR-018 against F-028 FR-013 before G3 (spec governance flag) |
| P9 Data stays in Australia | GTE-RES-01 | No new component outside Australia; build-time writer under WVR-002 | "Processing location" | PASS. **Observed** 2026-12-08: `check_residency.py` "RESIDENCY CHECK PASSED: 0 region problem(s), 12 unrecorded location(s)"; SYS-006 is recorded, and none of the 12 is used by F-022 |
| P10 Test first, synthetic, served when started | GTE-SPEC-02, GTE-DATA-01, GTE-ARCH-03, GTE-TEST-01 | Every test fails first; data only from the generator; T-START-01 reaches all 25 operations through `startSystem()`; `served-contracts.ts` (CR-F022-10); probe runs every record door | `test-strategy.md` | PASS at plan; GTE-TEST-01 parity job `not_built` |
| P11 Resilience and clear failure | No catalogue control | Approval all or nothing; `outcome_unknown` after a sent change set; fixed messages per failure | "Performance and reliability"; T-CON-02 | PASS |
| P12 Performance within budget | GTE-PERF-01 | Quick checks only (WVR-PERF-01) | `nfr-verification-plan.md` | **Condition**: load runs at the end-to-end pass before F-036; WVR-PERF-01 record pending |
| P13 Accessibility | GTE-A11Y-01 | axe at three widths, keyboard walk-through, icon + word for every status | T-A11Y-01, T-KBD-01 | PASS at plan; catalogue control `not_built` |
| P14 Cost is a design input | GTE-COST-01 | No new licence, service or AI usage; zeros stated with reasons | `cost-model.md` | PASS (cost owner reviews, E14) |
| P15 Approved technology only | GTE-ARCH-04 | No new dependency | `package.json` unchanged | PASS |
| P16 Client-neutral core | GTE-ARCH-02 | Review period is a setting; types and statuses are product values | `data-model.md` | PASS |
| P17 Architecture artefacts current | No catalogue control | `docs/architecture/architecture.md` §15 (context, containers, boundaries, flows, six sequences with failure paths, locations, rollback) | architecture §15 | PASS |
| P18 Connector and mock for every backend | GTE-INT-01, -02, -03, -06 | CON-08 and the records mock change together (parity test T-CON-03); new operations refused outside simulated mode until DEC-F022-05 | `contracts/record-store-delta.md` | PASS for simulated scope |
| P19 Nothing leaves on its own | GTE-INT-04 | Nothing is sent; events only recorded for F-032 | — | PASS |
| P20 Authoritative records in approved homes | GTE-ARCH-02 | Records only in Dataverse; no backend copy or cache | `data-model.md` | PASS |

**Post-design re-check**: no breach found; no waiver needed (no F13). Conditions, not passes: P7, P8, P12. **Not run**:
P5 contract lint and parse (DEC-F022-06). Run and passed: `check_gate.py --gate G2` and `--baseline`,
`check_residency.py` (**Observed** 2026-12-08). Independent reviews (E02/E03, E04, E06, E09, E12, E13,
E14) are the coordinator's to arrange; a builder does not arrange its own review.

## Cross-feature dependencies

**F-014 Stakeholder register** (declared dependency). Consumed: person and organisation pages and their linked issue
lists (`register/register-facts.ts`, `linked-records.ts`, `LinkedRecordsSection.tsx`); `If-Match` parameter,
`HubUserRef`, `OrganisationRef`, the response components; change sets and the `once` idempotency pattern;
`groupsOfNamedUser`; the answer-key envelope. **Changed through CR**: CR-F022-05 (linked issue rows gain `issueType`,
`stateOfPlay`). **Needed and missing**: none.

**F-005 Record store**: tables and CON-08. **Changed**: CR-F022-02, CR-F022-03. **Missing**: the real-store mechanism
for RS-20 to RS-24 and the bound actions (DEC-F022-05).

**F-006 Access model**: decide, read and change steps, problem format, access log, scope-change door, ring-fencing
pack. **Changed**: CR-F022-01, CR-F022-09. **Missing**: nothing beyond the CR.

**F-009 Joiners, movers and leavers**: confirmed membership for approver eligibility. No change.

**F-010 / F-013**: shell, navigation catalogue, feature pages, record framework, `startSystem()`,
`served-contracts.ts`. **Changed**: CR-F022-06, CR-F022-10.

**F-019 / F-028 Assistant**: source check. **Changed**: CR-F022-04 (SCK-07).

**F-043 Scenario engine**: `user.action`. **Changed**: CR-F022-07.

**F-003 / F-048 Generator**: pack, cast, seeds, reconcile, writing audit. **Changed**: CR-F022-08. Pack version: the
next free minor at rebase (DEC-F022-02).

**F-050 Design system**: `SensitivityBadge`, `StatusPill`, `Chip`, `MaskedValue`, tokens. No change.

**Later features that consume F-022**: F-015 (role lens: `links/roles-of-links.ts`), F-016 ("raise issue" uses
`prefillIssueFromInteraction` and `createIssue.fromInteraction`), F-026 (`isOpenIssue`), F-028 (SCK-07), F-030
(`positions/wording-to-use.ts`), F-031 (`nextReviewDate`, `reviewOverdue`), F-032 (`positionEvent` access-log entries),
F-035, F-045.

**New shared modules named for later features**: `services/bff/src/positions/wording-to-use.ts` (the only "wording to
use" function), `services/bff/src/issues/issue-status.ts` (`isOpenIssue`), `services/bff/src/links/roles-of-links.ts`
(role filter over visible links), `contracts/issues-positions-bff.openapi.yaml`.

## Project Structure

### Documentation (this feature)

```text
specs/022-issues-positions-and-message/
├── plan.md                    # this file
├── research.md                # Phase 0 (R-01 to R-18)
├── data-model.md              # Phase 1
├── quickstart.md              # Phase 1
├── contracts/
│   ├── issues-positions-bff.openapi.yaml       # 25 doors
│   ├── record-store-delta.md                   # CON-08 and records mock delta (D11, D15)
│   ├── message-library-answer-key.schema.json  # FR-029
│   └── issues-positions-ui.md                  # screens, words, test ids
├── architecture/
│   ├── ADR-F022-01-versions-hold-draft-work.md
│   ├── ADR-F022-02-draft-audience-in-the-store.md
│   ├── ADR-F022-03-blind-actions-as-bound-store-actions.md
│   ├── ADR-F022-04-approval-as-one-change-set.md
│   ├── ADR-F022-05-narrowed-approval-rights.md
│   └── change-requests.md     # CR-F022-01 to CR-F022-10
├── threat-model.md            # D04
├── privacy-assessment.md      # D12
├── ring-fencing-residency.md  # D14
├── nfr-verification-plan.md   # D05
├── test-strategy.md           # D07
└── cost-model.md              # D13
```

### Source Code (repository root)

```text
apps/web/src/features/issues/                    # NEW: IssueListPage, IssuePage, IssueForm, LinkDialog, issues-client.ts
apps/web/src/features/message-library/           # NEW: LibraryPage, PositionPage, VersionEditor, DecisionDialog,
                                                 #      ApprovedMark, NotApprovedLabel, library-messages.ts, library-client.ts
apps/web/src/features/register/LinkedRecordsSection.tsx              # CR-F022-05
packages/navigation-catalogue/navigation-catalogue.ts                 # CR-F022-06
services/bff/src/api/issue-doors.ts, position-doors.ts, position-version-doors.ts   # NEW doors
services/bff/src/issues/ (issue-views.ts, issue-status.ts)            # NEW
services/bff/src/positions/ (lifecycle.ts, viewer-status.ts, audience.ts, fingerprint.ts,
                             approver-eligibility.ts, position-views.ts, wording-to-use.ts)   # NEW
services/bff/src/links/roles-of-links.ts                              # NEW (shared)
services/bff/src/server.ts (route table), api/access-request-validation.ts (body limit)       # CR-F022-01, -10
services/bff/src/access/record-facts.ts; assistant/source-check.ts; register/*                # CR-F022-01, -04, -05
packages/access-model/decide-action.ts, role-rights.ts, vocabulary.ts                         # CR-F022-01
packages/canonical-model/schemas/issue|position|position-version.schema.json                 # CR-F022-02
connectors/record-store/port.ts, record-store-connector.ts, SPEC.md                           # CR-F022-03
mocks/record-store/access-rules.ts, record-rules.ts, search.ts, scope-change.ts, position-actions.ts, description.ts
mocks/scenario-engine/user-actions.ts, event-catalogue.ts                                     # CR-F022-07
mocks/ring-fence-probe/door-registry.ts; tests/security/ring-fencing-surfaces.ts              # CR-F022-09
scripts/local-system/served-contracts.ts                                                      # CR-F022-10
data/synthetic/message-library-items.ts, message-library-answer-key.ts, config/message-library-plan.json  # NEW
data/synthetic/hub-records.ts, generate-pack.ts, validate-safety.ts, config/pack.json, seeds/*  # CR-F022-08
tests/{unit,contract,integration,security,system}/f022-*.test.ts; tests/e2e/f022-*.spec.ts
tests/scenarios/showcase/step-7-position-approval.yaml
```

**Structure decision**: two web feature folders, three door files and two small domain folders in the backend; every
other change extends an existing module in place through a CR. Product code never imports `mocks/` (existing rule).

## Requirement-to-design map

| Requirement | Plan section / component | Verification (D07) |
|---|---|---|
| FR-001 | `issue-doors.ts` createIssue/updateIssue; schema enums (CR-F022-02) | T-ISS-01 |
| FR-002 | linkToIssue, createIssue links; 400 `link_target_not_found` and missing `role`; 409 `role_side_mismatch` | T-ISS-02 |
| FR-003 | `issue-status.ts` `isOpenIssue`; status enum | T-ISS-05 |
| FR-004 | getIssue `IssueView`; `IssuePage` | T-ISS-03, T-LIB-03 |
| FR-005 | listIssues, searchIssues; `roles-of-links.ts` | T-ISS-04 |
| FR-006 | CR-F022-05 linked issue rows | T-REC-01 |
| FR-007 | F-006 reads; CR-F022-09 surfaces and probe | T-FENCE-01 |
| FR-008 | prefillIssueFromInteraction; createIssue.fromInteraction | T-ISS-06 |
| FR-009 | no delete door; F-006 delete refused | T-ISS-07 |
| FR-010 | createPosition (change set); CR-F022-01 C | T-LIB-01 |
| FR-011 | listPositions, searchPositions, linkPersonToPosition; mock search limit | T-LIB-02, T-LIB-03 |
| FR-012 | getPosition `PositionView`, `allowedActions`; `PositionPage` | T-LIB-03 |
| FR-013 | namePositionApprover, listEligibleApprovers; `approver-eligibility.ts` | T-APR-02 |
| FR-014 | `lifecycle.ts`, `viewer-status.ts`; RS-24 | T-LIB-04, T-DRF-08 |
| FR-015 | submitPositionVersion; `fingerprint.ts` | T-APR-01 |
| FR-016 | approve/return; CR-F022-01 A, B; ADR-F022-04, -05 | T-APR-03, T-APR-04, T-APR-07 |
| FR-017 | approve change set; return | T-APR-05, T-APR-06 |
| FR-018 | `wording-to-use.ts`; SCK-07 | T-WORD-01, T-ASK-01 |
| FR-019 | audience; RS-20; `draft_audience` | T-DRF-01, T-DRF-02, T-DRF-03 |
| FR-020 | createPositionVersion, updatePositionVersion; RS-21 | T-APR-10, T-TAMPER-01 |
| FR-021 | retirePosition | T-APR-11, T-LIB-05 |
| FR-022 | approve sets review date; updatePosition | T-APR-05, T-REV-02 |
| FR-023 | `reviewOverdue` (Canberra date); filter mine + overdue | T-REV-01 |
| FR-024 | access log entries; `If-Match`; Idempotency-Key | T-AUDIT-01, T-APR-09 |
| FR-025 | `library-messages.ts`; F-013 messages; icon + word | T-WORDS-01, T-CON-02 |
| FR-026 | CON-08 contract and five fault tests; T-START-01; probe | T-CON-01, T-CON-02, T-START-01 |
| FR-027 | CR-F022-07; scenario file | T-STEP7-01 |
| FR-028 | seed enums; placeholder migration (`data-model.md` §8) | T-PACK-04 |
| FR-029 | `message-library-answer-key.ts`; schema | T-PACK-01 |
| FR-030 | `message-library-items.ts`; plan config | T-PACK-01, T-PACK-05 |
| FR-031 | seeds; determinism; reconcile | T-PACK-02 |
| FR-032 | cast-only, SAF-F022-01, writing audit | T-PACK-03 |
| FR-033 | `openVersionState`; RS-23; CR-F022-01 E | T-DRF-06 |
| FR-034 | discardPositionVersion; discardOpenDraftUnseen; RS-22 | T-DRF-07, T-DRF-08 |
| FR-035 | RS-20 on every read; SCK-07; ADR-F022-01 | T-DRF-04, T-DRF-05, T-ASK-01 |
| FR-036 | `SensitivityBadge` on every card and page | T-LIB-03 |
| FR-037 | `logReturnedRows`; refusal logging | T-FENCE-02, T-AUDIT-01 |
| FR-038 | returnPositionVersionToDraft | T-APR-08 |
| NFR-001 | quick checks | T-SPEED-01 |
| NFR-002 | screens | T-A11Y-01, T-KBD-01 |
| NFR-003 | RS-21; F-006 | T-TAMPER-01 |
| NFR-004 | simulated suite | T-OFF-01 |
| SC-001 to SC-012 | as `test-strategy.md` "Success criteria to tests" | same |

## Architecture views

Context and container views, trust boundaries B1 to B3, data flows and six sequences (submit and approve; return and
the owner's return; blocked change and blind discard; draft privacy on an existing route; create a position; showcase
step 7), each with its failure path: `docs/architecture/architecture.md`, section "15. F-022 issues, positions and
message library" (added in this step).

## Integration decisions

**Source**: IA-01 matrix (`integration-architecture-standard.md` 2.7.0, `7b5197993ef7`); `integration-catalogue.yaml`
2.7.0 (`1b2e5801a998`).

| Touchpoint | Target | Connector | Pattern | IA-01 row(s) that decided it | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| Issues and links: list, search, read, create, update | SYS-006 | CON-08 | BFF + connector | "hub access rules applied to the result"; "Sensitive or higher, or ring-fenced"; "token audience other than the service" | Yes (records mock) | Evo-Sim, by a person | `issues-positions-bff.openapi.yaml`; F-005 store contract 1.4.0 (CR-F022-02) | §15 S4 |
| Positions and versions: read, write, change sets | SYS-006 | CON-08 | BFF + connector | as above; "target throttles" | Yes (RS-20 to RS-24 added) | Evo-Sim, after DEC-F022-05 | as above; `record-store-delta.md` | §15 S1, S2, S5 |
| Bound position actions | SYS-006 | CON-08 (`PositionStorePort`) | BFF + connector | as above | Yes (RS-22, new `position-actions.ts`) | after DEC-F022-05 | `record-store-delta.md` §2 | §15 S3 |
| Access-log entries (events) | SYS-006 | CON-08 (F-006 writer) | BFF + connector (unchanged) | "application-only permission" (F-006's create-only identity) | Yes | Evo-Sim | F-006 | §15 S1 |
| Ask source check | SYS-006 | CON-08 via F-019 | BFF + connector (unchanged path) | "hub access rules applied" | Yes | as F-019 | F-019 | §15 S4 |
| Showcase step 7 | the hub itself | — (scenario engine calls the BFF) | simulated only | — (no external system) | n/a | none | F-043 | §15 S6 |

### Direct calls (NFR-INT-06)

None. The web app calls only the backend-for-frontend.

| Call | Service | Permission (delegated) | No secret needed? | No hub access rule needed on the result? | Register entry |
|---|---|---|---|---|---|
| — | — | — | — | — | — |

**Permissions**: no Graph scope or other permission is added.

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| Issue and library screens | radar React SPA; F-011 hosting | general, general-personal, sensitive | browser; UST Azure Australian region when F-011 hosts it | Yes |
| F-022 doors and domain modules | radar service runtime; F-011 | as above | as `services/bff` | Yes |
| CON-08, records mock | SYS-006 Dataverse, Australia geography (NFR-ARC-02) | as above; synthetic in the mock | loopback; Dataverse per catalogue | Yes |
| Access log | F-006 | security | as F-006 | Yes |
| Generator, answer key, seeds, scenario engine | repository; F-003, F-043 | synthetic | workstation, CI | Yes |
| Build-time content writer (coding agent) | WVR-002 | synthetic content only | outside the hub boundary | No; covered by WVR-002, no hub data (manifest decision 4) |

## Access design

**Source**: FR-007, FR-013 to FR-021, FR-033 to FR-038; FS-ACC-03, -04; F-006. Detail: `data-model.md` §4, §5 and
`ring-fencing-residency.md`.

- **Role and action**: F-006 decides every request against current settings; CR-F022-01 narrows the approver to the
  named approver's approve and return, bars every author, and removes position create from the relationship owner.
- **Scope and sensitivity**: every record carries both from creation; versions follow their position; changes only
  through F-006's scope-change door, never through the approver right, never by a user outside an open version's
  audience.
- **Draft audience**: owner + authors (+ named approver while In review), enforced by the store as the user (RS-20) and
  by F-006's `draft_audience` step; fail closed (no audience read = not shown).
- **Column security**: `stateOfPlay`, `description`, `body` and `returnComment` are `sensitive`; F-006 masks them as for
  any field; the return comment goes only to the owner and authors.
- **Existence**: hidden records and never-approved positions outside the audience are 404 like missing ones; the
  blocked-action reply is one fixed body.
- **Kept replies**: Idempotency-Key replies only after a fresh decision (P7); no cache.

## Threat model summary

Full model: `threat-model.md`. Top items:

| Threat | Control | Test |
|---|---|---|
| Draft wording leaks through an existing route (search, feed, export, history, Ask) | RS-20 + `draft_audience` + SCK-07 | T-DRF-04, T-ASK-01 |
| Side channel: counts, markers, position change history reveal a draft | ADR-F022-01; 404 = missing; marker only for the audience | T-DRF-01, T-DRF-05 |
| Approved or in-review content changed by any role or identity | RS-21; backend refusal; tamper test by each role | T-TAMPER-01 |
| Approval of changed content or of an old submission | fingerprint + `submissionNumber` | T-APR-07 |
| An author approves their own work; another approver decides | every author barred; named approver only | T-APR-03, T-APR-04 |
| Half an approval | one change set with `If-Match` | T-APR-09, T-CON-02 |
| Blind discard leaks the draft or discards In review work | RS-22; fixed body | T-DRF-07 |
| Real store does not enforce the mock's rules | refused outside simulated mode until DEC-F022-05; sandbox proof | R-22-01 (residual) |

## Performance and reliability

| Budget or target | How it is met | How it is tested |
|---|---|---|
| NFR-PERF-02: 3 s page loads (95%) | One list read per page (≤ 100 cards); linked lists by `whereIn` per table, as F-014 | T-SPEED-01 (quick check) |
| NFR-PERF-03: 5 s search (95%) | Store keyword search; one page | T-SPEED-01 |
| IA-11 request limits | A position page is at most 6 store calls (position, versions, open-version state, links, people, issue) | T-SPEED-01 records the call count |

| Dependency down | What still works | What the user is told |
|---|---|---|
| Record store down, slow, bad data | Rest of the shell; nothing partial shown | F-013 read message; writes: "The hub could not save this change. Nothing was changed. Try again." |
| Store throttled | — | "The hub is busy right now..." with the wait |
| Timeout after an approval was sent | — | `outcome_unknown`: "The hub could not confirm the change. Open the position again to check." |
| Access log down | Nothing written | `log_unavailable`: nothing changed |
| Bound actions outside simulated mode (DEC-F022-05 open) | Reads; draft work by the audience | 503 on blocked-change checks and blind discard |

## Cost, run and support impact

- **Cost model (D13)**: build is engineering effort only (not priced). Run cost **zero** in this build: simulated only,
  no new licence, service, table or AI usage; Dataverse storage in a client environment falls under the existing
  capacity line, sized at F-036. Three-year total attributable to F-022 in this build: **zero**, for those reasons.
  Detail: `cost-model.md`.
- **Proposed class** (finance confirms): build only.
- **Cost owner**: `cost-owner`.
- **Support and monitoring**: access-log entries with `positionEvent`; no new diagnostic; production monitoring is
  F-011's.
- **Rollback**: revert the feature's merge commit. This removes the screens, doors, domain modules, the access-model
  and mock-rule changes and the generator extension together (CR-F022-01 to -10), restores the placeholder seed values,
  and `npm run generate` rebuilds the base pack version. No tenant, store, cloud resource or data migration; the schema
  changes are new optional fields and enums on existing tables. A partial rollback (the access model without the mock
  rules, or the reverse) is not supported: the parity test ties them. F-016, F-026, F-028's SCK-07 and F-030, if built on
  F-022, would need reverting first.

## Decisions and waivers

Owners are roles; under WVR-001 the product owner holds the tech lead, architect, security lead and compliance owner
roles until 2027-03-31.

| ID | Summary | Owner | Gate | Status |
|---|---|---|---|---|
| G2 (F1, F2, Q1 to Q8) | Coordinator choices 1 to 18 confirmed at G2; Q7, Q8 assumed pending review | Product owner | G2, 2026-12-08 | **Decided** (G2 record) |
| DEC-F022-01 | Pass-3 readings R-18 items 1 to 3 (Q8 effects; sc. 18 into the open Draft; "every version Discarded") | Product owner | G3 | Proposed |
| DEC-F022-02 | Pack version: the next free minor at rebase (2.11.0 if no other feature has taken it; **Observed** 2.10.0 today); the first generator task re-reads the base version; tests never hard-code it | Tech lead | Before implement; G5 | Proposed |
| DEC-F022-03 | `refused` (409) as a new problem type with reasons, added to F-006's Problem schema (CR-F022-01 G) | Architect | G3 | Proposed |
| DEC-F022-04 | Approver cases use the two seeded Approvers; a third persona only if the "one who may not open it" case cannot be met by scope or clearance (first generator task decides and records it) | Tech lead | Before implement | Proposed |
| DEC-F022-05 | **[Confirm]** Dataverse mechanism for RS-20 (access team per row), RS-21 to RS-24 and the bound actions (custom API + synchronous plug-in). Until confirmed, CON-08 refuses the new operations outside simulated mode | Architect; security lead | Before the first sandbox run | **Open** |
| DEC-F022-06 | Contract lint not run (Spectral not installed) and contract files not parsed by a tool (permission not granted). GTE-ARCH-03 **not** marked passed; the first implement task parses and validates every new and changed contract file (T-CTR-01); a person runs the lint | Tech lead | First implement task; G5 | **Open** |
| DEC-F022-07 | Data classes of new fields: `returnComment` sensitive; `authors`, `audience`, `retiredBy`, `returnedBy`, `discardedBy` general-personal; others general (DC-02) | Compliance owner | G3 | Proposed |
| DEC-F022-08 | Message wording of `issues-positions-ui.md` UI-05 | Product owner | G3; reviewed at G5 | Proposed |
| DEC-F022-09 | Return comment and reason limit 2,000 characters; wording 20,000 (F-005 schema); body limit 24,000 on three routes | Tech lead | G3 | Proposed |
| ADR-F022-01 to -05 | As listed in Project Structure | Architect (security lead on -02, -03, -05) | G3 | Proposed |
| CR-F022-01 to -10 | Changes to F-005, F-006, F-010, F-013, F-014, F-019/F-028, F-043, F-048 artefacts | Architect (G3); owners accept at G5 | G3, G5 | Proposed |
| OI-F022-01 | Relationship owner creates no position (interim) | Product owner | Before G7 | **Open** |
| A-06 / WVR-PERF-01 | Quick speed checks only; record pending in `governance/decisions/` | Product owner | Record the waiver | **Open** |
| PA-1 to PA-3 | Privacy questions (REG-003, REG-004, classes) | Compliance owner | G3 | **Open** |
| E-reviews | E02/E03, E04, E06, E09 (WVR-002 content; FR-018 vs F-028 FR-013), E12, E13, E14 | Coordinator (a builder does not arrange its own review) | Before G3 approval | **Not run** |
| WVR-001 | Single approver (to 2027-03-31) | — | — | In force |
| WVR-002 | Build-time writing of synthetic content by the coding agent | — | — | In force |

No new waiver is requested.

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| Issue doors and screens | FR-001 to FR-008 | None: the issue screens are the feature |
| Position and version doors, library screens | FR-010 to FR-023, FR-038 | Generic F-013 doors only: cannot carry approval rules or audience-specific views |
| `positions/lifecycle.ts`, `viewer-status.ts`, `audience.ts` | FR-014, FR-019 | One door file holding the rules: harder for the pair to read and test |
| `fingerprint.ts` + `submissionNumber` | FR-016, sc. 15 | Compare `modifiedOn` (misses tampering) |
| `audience` fields + RS-20 | FR-019, FR-035 | Filter in new doors only (leaks on existing routes) |
| Bound actions + `PositionStorePort` | FR-033, FR-034 | Service identity (breaks P6) |
| RS-21 to RS-24 | FR-020, NFR-003, P-01 | Backend checks only (tamper test by each role would pass only on the hub's doors) |
| `refused` problem type | FR-025 (plain reasons), Story 3 sc. 4 | F-006's 403 one-body reply (cannot say why to the author) |
| `wording-to-use.ts`, `isOpenIssue`, `roles-of-links.ts` | FR-018, FR-003, FR-005, FR-011 | Each later feature writing its own (P3 forbids) |
| Generator module, answer key, SAF-F022-01 | FR-028 to FR-032 | Hand-written fixtures (forbidden) |
| Three scenario actions | FR-027 | Play step 7 by hand only (spec requires the engine too) |

Not added: a package, a new table (approval events use the access log), a cache, a withdraw action (P-03), a
notification sender (F-032), a takeover of drafts, an issue review date (F-031). No layer without a requirement
remains.

## Complexity Tracking

No constitution violation; nothing to justify.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/022-issues-positions-and-message/spec.md` | G2-approved | `a09a91dedfbf` |
| `specs/022-issues-positions-and-message/clarifications-pending.md` | 2026-12-08 | `f89f07c6242d` |
| `specs/022-issues-positions-and-message/review/spec-feedback-1.md` | F1 | `8a0561d9ae45` |
| `specs/022-issues-positions-and-message/review/spec-feedback-2.md` | F2 | `9d62a21f247e` |
| `specs/022-issues-positions-and-message/reviews/spec-review.md` | pass 3 | `cb012409bebd` |
| `governance/approvals/022-issues-positions-and-message/G2.yaml` | 2026-12-08 | `4f4449cbe114` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `docs/architecture/architecture.md` | before this change | `771d4b5c764b` |
| `governance/baseline/BASELINE-MANIFEST.md` | decisions 1 to 6 | `11ac1faacfb9` |
| `governance/baseline/business-intent.md` | 1.0 | `4062d4989d2c` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/design-reference.md` | draft, 30 Nov 2026 | `52f9b07ea5d1` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/standards/frontend-standard.md` | 2.7.0 | `b8e12203c5c5` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/licence-consumption-register.yaml` | unversioned | `edae012c8463` |
| `prompts/plan-context.md` | unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | unversioned | `1bc0523273b1` |
| `specs/014-stakeholder-register-and-organisation/plan.md` | merged F-014 | `cfc6ea22e2c1` |
| `specs/014-stakeholder-register-and-organisation/data-model.md` | merged F-014 | `653e07ee11c2` |
| `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` | 1.1.0 | `7e559bb036a3` |
| `specs/006-access-model/plan.md` | merged F-006 | `8a189013054f` |
| `features.yml` | draft backlog | `11669a7267aa` |
| `docs/roadmap.md` | after R-F-028 | `16748d34976d` |
| `package.json` (observed only) | merged | `98ef4c10c8d3` |
