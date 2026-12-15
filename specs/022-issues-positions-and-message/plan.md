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
   approval and every other state change as one store action, checked against a submission fingerprint (ADR-F022-04);
   retirement; review dates.
4. **Draft privacy on every route**: an audience per open version and never-approved position, set and enforced by the
   store as the user (RS-20) and re-checked by F-006 (ADR-F022-02); draft work never touches the public position row
   (ADR-F022-01); blind actions as store actions called as the user (ADR-F022-03); SCK-08 for the Ask pane.
5. **Narrowed rights** in F-006 (ADR-F022-05; CR-F022-01), store rules that refuse every other write (CR-F022-03), and
   **two new tables**: the issue–interaction relation and the return reason record (ADR-F022-06; CR-F022-11).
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
2. **Story 3 sc. 18**: with an open version, a change of title, type or issue goes into the open Draft (owner or author
   only), not onto the position, and is refused while In review (`version_locked`). The other position changes stay as
   FR-033 gives them.
3. **"Every version Discarded"**: a never-approved position whose every version is Discarded shows Discarded; its owner
   and the authors of any of its versions still find it.

Items 1 and 3 were accepted at the plan gate (feedback 1); item 2 is worded as that feedback directs. Item 1 also
follows F-006's scope-change door, which only an S&E Lead may use, so the author in item 1 must be one.

The changes to earlier features listed in the spec (items 1 to 7) are raised as ADR-F022-05 and CR-F022-01 to
CR-F022-04.

## Plan gate feedback 1 (`review/plan-feedback-1.md`)

| Item | Where it is designed |
|---|---|
| B1 interaction–issue relation | ADR-F022-06; CR-F022-11; `data-model.md` §1.5; RS-25; T-REL-01 |
| B2 version rights from the parent | ADR-F022-05; CR-F022-01 H; `data-model.md` §5; T-ENG-01 |
| B3 contract YAML | contract `components.responses.Refused` fixed; four cut-off inline descriptions also quoted. Parse run at feedback 2 (below) |
| B4 store rules protect approval | ADR-F022-04; `data-model.md` §2.1, §2.2; RS-21, RS-22; T-TAMPER-01 |
| B5 author-approver may return | `decideReturn` (CR-F022-01 B); T-APR-06 |
| B6 new draft after discard | `data-model.md` §2.1, §5; research R-20 (starting content replaced by feedback 2: blank) |
| B7 linking a position | `data-model.md` §5.1; contract `linkToIssue`; T-ISS-09 |
| B8 blind discard offer | `discardPossible`; ADR-F022-03; T-DRF-07 |
| B9 large meeting | research R-19; contract `createIssue`; T-ISS-06, T-ISS-08 |
| B10 DEC-F022-01 item 2 | "G2 carry-ins" above; research R-18 |
| Worth fixing | `SCK-08`; masking text (`data-model.md` §4); return records (§1.6); RS-20 links and feed; RS-21 cascade exception; card values and paging (`data-model.md` §3; **Reviewer note** there); `proposedTitle` search; return receipt; `returnedBy/On`; reason codes and order of checks (§5); `access-logging-steps.ts` (CR-F022-01 I); refusal outside simulated mode; T-CON-03 |

## Plan gate feedback 2 (`review/plan-feedback-2.md`)

| Item | Where it is designed |
|---|---|
| B11 `return` stays internal | `data-model.md` §1.7; CR-F022-01 B; ADR-F022-05; `Action`, `areas.ts` and the my-access reply unchanged |
| B11 `positionEvent` key in the three closed lists | CR-F022-01 J; Project Structure |
| B11 one table of store calls and log entries | `data-model.md` §1.7 (existing `action` values only); T-AUDIT-01 |
| B11 state check | writes action `read`, no `positionEvent` (**Reviewer note** in `data-model.md` §1.7: the log has no `view`) |
| Worth fixing: condition outside simulated mode | RS-20 to RS-24 and RS-26 (`record-store-delta.md` §4; CR-F022-03); RS-25 as before |
| DEC-F022-13: restarted draft is blank | `data-model.md` §2.1, §4; research R-20; T-DRF-08. The `restart-draft` store change and its event are removed |
| Contract parse | **Run, passed** (DEC-F022-06): the first run failed on the YAML reader's alias limit; fixed in the contract; then 25 operations and 77 references resolve |
| E09 before G3 | The coordinator arranged it; it ran at feedback 3 (below) |

## Plan gate feedback 3 (`review/plan-feedback-3.md`; reviews in `reviews/E04`, `E09`, `E12`, `E13`, `E14`)

| Item | Where it is designed |
|---|---|
| B1 discarded values on the position row (E13 B-E13-01) | The store's restart write sets the row's `title`, `positionType`, `issue` from the new draft and `audience` [owner]: `data-model.md` §2.1, §2.2; RS-21 and RS-20 (`record-store-delta.md`); ADR-F022-01 and research R-20 corrected; G3 pack line corrected; T-DRF-08 extended; the history residual is threat R-22-03 |
| B2 speed safeguards (E04 B1) | Store-call budget per door (`nfr-verification-plan.md`; "Performance and reliability" below); T-SPEED-02 (counter, access-log write counted, F-014's ≤ 8, ≤ 16 and ≤ 24 re-checked); T-SPEED-03 (planted delay); T-SPEED-04 (0 font requests); T-SPEED-01 worst cases named |
| B3 Ask test data (E09 B1) | CR-F022-04 and CR-F022-08: assistant questions AQ-F022-01 to -08 with an expected outcome per seeded user (`data-model.md` §9.1) are T-ASK-01's pass rule; answer-key schema 1.1.0 |
| B4 assistant mock draft-audience rule (E09 B2) | CR-F022-04; T-ASK-02 |
| B5 what the real assistant may draw on (E09 B3) | CR-F022-12 (configuration 1.1.0, CHANGELOG, sandbox check); T-CONF-04; owners: architect and product owner |
| B6 contract for the three store actions (E12 B1) | `contracts/record-store-f022.openapi.yaml`; CR-F022-03 adds `vendor-errors.ts`, `failure.ts` (`reason`), `contract.ts`, mock routes; T-CON-06 |
| E04 W1 to W9 | `nfr-verification-plan.md` (real-service steps, When and Owner columns, NFR-PERF-10 total, NFR-UX-10 review, NFR-DAT rows); T-A11Y-01 and T-KBD-01 list; T-SPEED-01 worst cases; T-CON-05 (log down, approval timeout); T-APR-05 setting case; WVR-PERF-01 file cited |
| E09 W1 to W5 | `data-model.md` §9.3 (named person's review, DEC-F022-14), §9.2 (SAF-F022-01 defined), PA-1 AI path, §8 (Q-026, Q-032 changes), §9.1 AQ-F022-08 (injection trap) |
| E12 W1 to W8 | `record-store-delta.md` §2 (retry per action), §3, §4 (a mode check per port operation; `getIssue`, `createIssue`, `linkToIssue` outside simulated mode answer 503); §1 (`x-data-class` per column; T-CTR-01); §5 (sandbox note); DEC-F022-05 list; architecture section 31 S9; budgets for write doors |
| E13 W-01 to W-06 | `record-store-delta.md` §4, §6 (lift condition); `privacy-assessment.md` (full D12); `ring-fencing-residency.md` §4 (REG-002, REG-006; refusal tests); T-REC-01 settings flip; WVR-002 covers F-022 |
| E14 W1 to W9 | `cost-model.md` rewritten to D13; P14 below |
| Decided (compliance owner) | PA-1, PA-4 / DEC-F022-12, SC-009 / R3, WVR-002: see the decisions table; Q7, Q8, A-09, DEC-F022-01, -03, -07, -09, -11 and the pack §5 readings accepted as stated |

## Technical Context

**Language/Version**: TypeScript 5.9.3 (strict) on Node.js 24.18.0, npm 11.16.0 (**Observed** `package.json`, `.nvmrc`).

**Primary Dependencies**: existing pins only (**Observed**): React 19.3.1, Vite 7.3.8, Vitest 4.0.15, Playwright
1.65.1, ESLint 9.39.1, tsx 4.20.6, `yaml`, `ajv`. SHA-256 for the fingerprint from Node's built-in `node:crypto`.
**F-022 adds no package**; `package.json` and `package-lock.json` are unchanged.

**Storage**: no new store. Existing Dataverse tables `srih_issue`, `srih_position`, `srih_positionversion`,
`srih_link` (F-005), with new fields and enums (CR-F022-02); **two new tables** `srih_issueinteraction` and
`srih_positionreturn` (CR-F022-11); the existing setting `review.months.position` = 3; the existing access log.

**Testing**: Vitest unit, contract, integration, security and system (through `startSystem()`); Playwright through the
started web app; axe; the ring-fencing pack and probe; mock parity. Detail: `test-strategy.md`.

**Target Platform**: modern browsers at desktop, tablet and phone widths; workstation and CI in simulated mode. Sandbox
only by a person, after DEC-F022-05.

**Project Type**: web feature (React SPA screens, BFF doors) with additive and narrowing changes to the access model,
CON-08, the records mock, the scenario engine and the generator.

**Performance Goals**: page loads ≤ 3 s and searches ≤ 5 s for 95% (NFR-PERF-02, -03); quick checks only in this
feature, with the three other controls the waiver keeps inside it: store-call budgets per door, planted-delay tests and
the no-font check (`governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md`, approved 9 Dec 2026).

**Constraints**: synthetic data only; no direct call; every read and write as the signed-in user; no service identity
writes a business record; draft work leaves the position row untouched; simulated mode only.

**Scale/Scope**: 25 new BFF operations; 4 screens and one changed section; 3 store actions (with their own contract
file); 7 new mock rules; 2 new tables; 12 CRs; FR-030's 10 case groups in the Local pack; 43 seeded hub users (**Observed**).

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

*Gate before Phase 0; re-checked after Phase 1.* Every principle of `.specify/memory/constitution.md` **1.6.0**
(`b181f3125d7d`; re-checked at tasks feedback 1, which adds P21 and the P10 answer-key rule), mapped to its control in `governance/gates/gate-catalogue.yaml` 2.7.0 (`06b04dc70974`). "No
catalogue control" is stated where the catalogue has none.

| Principle | Control(s) | How the plan meets it | Evidence | Status |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Every FR, NFR and SC maps to a design element and a named test | "Requirement-to-design map"; `test-strategy.md` | PASS at G3; GTE-SPEC-02 at G4 |
| P2 Readable by the pair | GTE-READ-01 | Small modules by concern (`lifecycle`, `viewer-status`, `approver-eligibility`; the store rules in one `position-actions.ts`); one message list; glossary names (issue, position, version, state of play, named approver) | Project Structure; `data-model.md` | PASS at plan; confirmed at G5 (E06) |
| P3 Simplest approved solution (reuse rule) | No catalogue control | **Reused**: F-006 decide/read/change steps, problem format, access log, scope-change door and bound-action pattern; F-013 record-door conventions, `startSystem()`, cursor and page size; F-014 `If-Match`, change sets, `once` idempotency, `groupsOfNamedUser`, `HubUserRef`, linked records; F-050 components; F-043 `user.action`; F-048 generator, cast, reconcile; F-014 answer-key envelope; the review-period setting. **Defined for the first time**: issue and position enums, version fields, two tables, RS-20 to RS-26, `PositionStorePort`, problem type `refused` and its reasons, the access-log key `positionEvent` and its values, `decideReturn`, SCK-08, SAF-F022-01, `isOpenIssue`, `wording-to-use.ts`, `roles-of-links.ts`. **Changed through CRs**: CR-F022-01 to -11 | "Simplicity check"; `architecture/change-requests.md` | PASS (reviewed by E06 at G5) |
| P4 Deliberate boundaries | GTE-ARCH-01, GTE-INT-05 | Web app → BFF → CON-08 only; no direct call; vendor names only in `connectors/record-store/` | "Integration decisions"; architecture section 31 | PASS |
| P5 Contracts before implementation | GTE-ARCH-03 | `contracts/issues-positions-bff.openapi.yaml` (25 operations), **`record-store-f022.openapi.yaml` (the three store actions)**, `record-store-delta.md`, `message-library-answer-key.schema.json` (1.1.0), `issues-positions-ui.md` written before code | `contracts/` | Parse **passed** (**Observed** 2026-12-08). **Lint NOT RUN** (Spectral is not installed), so GTE-ARCH-03 is **not** marked passed (DEC-F022-06) |
| P6 Identity and security by default | GTE-SEC-03 (G3); GTE-SEC-01, -02, -04 (G5) | Every read and write as the signed-in user, including the three store actions; **service identity use listed**: none new; F-006's create-only access-log writer records changes made by plain writes, and the store actions write their own entry (as F-006's scope change does). No secret in browser code; no Graph scope | `threat-model.md` | GTE-SEC-03: evidence ready for the security lead (decides) |
| P7 One access rule on every surface | GTE-RF-01 | RS-20 in the store + F-006 `draft_audience` on every route; every new surface in the ring-fencing pack and probe (CR-F022-09); fail closed (an unreadable audience or status = not shown); kept replies only after a fresh decision | `ring-fencing-residency.md`; T-FENCE-01, T-DRF-01 to -08 | **Condition**: simulated early warning only (P18); real evidence in sandbox after DEC-F022-05 |
| P8 Privacy and accountable AI | GTE-PRV-01, GTE-RF-01, GTE-INT-06 | No opinion field; D12 drafted with four questions; FR-018 and SCK-08 keep the assistant to current approved wording; a person approves every version | `privacy-assessment.md`; T-ASK-01 | **Condition**: PA-1 and PA-4 decided (plan feedback 3); PA-2 (REG-004) open; E09 ran at feedback 3 and is **re-run on the changed assistant design** (CR-F022-04, -12) at the next pass; a named person reviews the generated wording before use (DEC-F022-14); sandbox check of the real assistant open |
| P9 Data stays in Australia | GTE-RES-01 | No new component outside Australia; build-time writer under WVR-002 | "Processing location" | PASS. **Observed** 2026-12-08: `check_residency.py` "RESIDENCY CHECK PASSED: 0 region problem(s), 12 unrecorded location(s)"; SYS-006 is recorded, and none of the 12 is used by F-022 |
| P10 Test first, synthetic, served when started | GTE-SPEC-02, GTE-DATA-01, GTE-ARCH-03, GTE-TEST-01 | Every test fails first; data only from the generator; T-START-01 reaches all 25 operations through `startSystem()`; `served-contracts.ts` (CR-F022-10); probe runs every record door. **Answer-key rule (1.6.0)**: every test that checks seeded records takes its expected result from `message-library-answer-key.json` (SYN-KEY-06), counts the answer-key cases it ran and fails when the count is zero; the tasks name the case kinds each test reads (`tasks.md` "Answer-key rule") | `test-strategy.md` | PASS at plan; GTE-TEST-01 parity job `not_built` |
| P11 Resilience and clear failure | No catalogue control | Approval all or nothing; `outcome_unknown` after a sent action; a partly linked issue lists what is missing; fixed messages per failure | "Performance and reliability"; T-CON-02 | PASS |
| P12 Performance within budget | GTE-PERF-01 | Quick checks (T-SPEED-01), **store-call budgets per door (T-SPEED-02), a planted-delay case (T-SPEED-03) and the no-font check (T-SPEED-04)**: the four controls WVR-PERF-01 keeps inside every feature | `nfr-verification-plan.md`; `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` | **Condition**: load runs at the end-to-end pass at F-036 G4 or 31 Mar 2027 (the waiver's expiry) |
| P13 Accessibility | GTE-A11Y-01 | axe at three widths, keyboard walk-through, icon + word for every status | T-A11Y-01, T-KBD-01 | PASS at plan; catalogue control `not_built` |
| P14 Cost is a design input | GTE-COST-01 | No new licence, service or AI usage; zeros stated with reasons; every line has its register ID and class (D13) | `cost-model.md` | PASS at plan; the cost owner reviews (E14) |
| P15 Approved technology only | GTE-ARCH-04 | No new dependency | `package.json` unchanged | PASS |
| P16 Client-neutral core | GTE-ARCH-02 | Review period is a setting; types and statuses are product values | `data-model.md` | PASS |
| P17 Architecture artefacts current | No catalogue control | `docs/architecture/architecture.md` section 31 (context, containers, boundaries, flows, eight sequences with failure paths, locations, rollback) | architecture section 31 | PASS |
| P18 Connector and mock for every backend | GTE-INT-01, -02, -03, -06 | CON-08 and the records mock change together (parity test T-CON-03); positions, versions, return reasons and the actions refused outside simulated mode until RS-20 to RS-24 and RS-26 exist in the real store, issue–interaction rows until RS-25 does (T-CON-04) | `contracts/record-store-delta.md` | PASS for simulated scope |
| P19 Nothing leaves on its own | GTE-INT-04 | Nothing is sent; events only recorded for F-032 | — | PASS |
| P20 Authoritative records in approved homes | GTE-ARCH-02 | Records only in Dataverse; no backend copy or cache | `data-model.md` | PASS |
| P21 A screen is built when it is seen | No catalogue control (the constitution names G3 for the list and G5 for the pictures) | Every screen F-022 adds or changes follows `design/design-system.md` (reused §8 components and §12.4 form pattern; no new pattern is added). The screens, viewports, themes and named states are listed in "P21 screen list" below. Pictures come from the started system (`npm run start:local`, simulated mode), each is compared with the design reference, and each difference is fixed or recorded as a decision | "P21 screen list"; `contracts/issues-positions-ui.md` (re-checked against `design/design-system.md`); picture tasks T076 to T084 and comparison task T085 in `tasks.md` | PASS for the list at plan; pictures and comparison are G5 evidence |

### P21 screen list (constitution 1.6.0, P21)

**Viewports**: 1280, 1024 and 375 px wide (the sizes the tasks-gate reviewer named). *Reviewer note*: `design/design-system.md`
§11 names 1440 × 900 and 390 × 844, with 1024 × 768 as a sanity pass. We use the reviewer's three widths; the
comparison task (T085) records any difference this makes as a decision, and no check is moved to another size to pass.
**Themes**: light at all three viewports; dark and contrast at 1280 and 375 (design-system §11 captures the list and
panel in dark and contrast, and 1024 is the sanity width). **Named states** are listed per screen. All pictures are taken
as a seeded user from the pack, in simulated mode, from the started system.

| # | Screen (test id) | Route / where | Named states pictured |
|---|---|---|---|
| S1 | Issue list (`issue-list`) | `/issues` | loaded (cards with type chip, status, owner, badge); loading; empty (no issues yet); no match (filters set); error with Try again; Closed issue in the list |
| S2 | Issue page (`issue-page`) | `/issues/{id}` | Open; Closed; no linked position ("No approved version yet"); position linked only in a draft ("Proposed, not approved"); some people not linked (message and Try again); state of play masked; loading; error; not found |
| S3 | Issue form (`IssueForm`, new and edit) | New issue and Edit on S1 and S2 | empty; required field missing (error under the field with icon); state-of-play hint; saving; conflict (412, "Someone changed this first") |
| S4 | Link dialog (`LinkDialog`) | Link on S2 and S5 | open; no role chosen (error); `role_side_mismatch`; link target not found; large meeting (more than nine people) |
| S5 | Message library (`library`) | `/positions` | loaded (cards with status, review date, badge); "Draft v4 in progress" and "v4 in review" markers (audience only); Review overdue; loading; empty; no match; error; Discarded filter |
| S6 | Position page (`position-page`) | `/positions/{id}` | Approved with history; Approved with a Draft in progress (audience); In review, not approved (audience); never-approved Draft; returned with comment (owner and authors); Retired; Discarded (owner, New version offered); blocked message; blocked message with the discard offer; loading; error; not found; the approved mark and the badge side by side |
| S7 | Version editor (`VersionEditor`) | on S6 | new blank draft; editing a draft; required field missing; saving; `version_locked` message; `content_changed` message |
| S8 | Decision dialog (`DecisionDialog`) | Approve, Return and Return to draft on S6 | Approve (named approver); Return with no comment (error); Return to draft (owner, approver ineligible); refusal `own_draft`; refusal `not_named_approver`; store busy or unavailable |
| S9 | Linked-issues section of the person and organisation pages (F-014, CR-F022-05) | `/people/{id}`, `/organisations/{id}` | with issues (type chip, status, state of play); none; state of play masked; loading; error |

**G3 documents that need re-approval after this change** (a person or the delegate re-approves them; the author does
not): `plan.md` (this section, the P10 and P21 rows and the constitution version) and
`contracts/issues-positions-ui.md` (re-checked against `design/design-system.md`). `tasks.md` is a G4 document.

**Post-design re-check**: no breach found; no waiver needed (no F13). Conditions, not passes: P7, P8, P12; P21 pictures and comparison are G5 evidence. **Not run**:
P5 contract lint (DEC-F022-06). Run and passed: the contract parse, `check_gate.py --gate G2` and `--baseline`,
`check_residency.py` (**Observed** 2026-12-08). The contract parse of the new `record-store-f022.openapi.yaml` is
**not run** at feedback 3 (the sandbox here gave no way to run the reader); T-CTR-01 does it first at implement.
Independent reviews (E02/E03, E04, E06, E09, E12, E13, E14) are the coordinator's to arrange; a builder does not
arrange its own review. E04, E09, E12, E13 and E14 ran at pass 3 (`reviews/`); E09 is re-run on the changed assistant
design.

## Cross-feature dependencies

**F-014 Stakeholder register** (declared dependency). Consumed: person and organisation pages and their linked issue
lists (`register/register-facts.ts`, `linked-records.ts`, `LinkedRecordsSection.tsx`); `If-Match` parameter,
`HubUserRef`, `OrganisationRef`, the response components; change sets and the `once` idempotency pattern;
`groupsOfNamedUser`; the answer-key envelope. **Changed through CR**: CR-F022-05 (linked issue rows gain `issueType`,
`stateOfPlay`). **Needed and missing**: none.

**F-005 Record store**: tables and CON-08. **Changed**: CR-F022-02, CR-F022-03. **Missing**: the real-store mechanism
for RS-20 to RS-26 and the store actions (DEC-F022-05).

**F-006 Access model**: decide, read and change steps, problem format, access log, scope-change door, ring-fencing
pack. **Changed**: CR-F022-01, CR-F022-09. **Missing**: nothing beyond the CR.

**F-009 Joiners, movers and leavers**: confirmed membership for approver eligibility. No change.

**F-010 / F-013**: shell, navigation catalogue, feature pages, record framework, `startSystem()`,
`served-contracts.ts`. **Changed**: CR-F022-06, CR-F022-10.

**F-019 / F-028 Assistant**: source check. **Changed**: CR-F022-04 (SCK-08).

**F-043 Scenario engine**: `user.action`. **Changed**: CR-F022-07.

**F-003 / F-048 Generator**: pack, cast, seeds, reconcile, writing audit. **Changed**: CR-F022-08. Pack version: the
next free minor at rebase (DEC-F022-02).

**F-050 Design system**: `SensitivityBadge`, `StatusPill`, `Chip`, `MaskedValue`, tokens. No change.

**Later features that consume F-022**: F-015 (role lens: `links/roles-of-links.ts`), F-016 ("raise issue" uses
`prefillIssueFromInteraction` and `createIssue.fromInteraction`), F-026 (`isOpenIssue`), F-028 (SCK-08), F-030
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
├── research.md                # Phase 0 (R-01 to R-20)
├── data-model.md              # Phase 1
├── quickstart.md              # Phase 1
├── contracts/
│   ├── issues-positions-bff.openapi.yaml       # 25 doors
│   ├── record-store-delta.md                   # CON-08 and records mock delta (D11, D15)
│   ├── record-store-f022.openapi.yaml          # the three store actions (F-022 store overlay)
│   ├── message-library-answer-key.schema.json  # FR-029 (1.1.0: assistant questions)
│   └── issues-positions-ui.md                  # screens, words, test ids
├── architecture/
│   ├── ADR-F022-01-versions-hold-draft-work.md
│   ├── ADR-F022-02-draft-audience-in-the-store.md
│   ├── ADR-F022-03-blind-actions-as-bound-store-actions.md
│   ├── ADR-F022-04-approval-as-one-change-set.md
│   ├── ADR-F022-05-narrowed-approval-rights.md
│   ├── ADR-F022-06-two-new-tables.md
│   └── change-requests.md     # CR-F022-01 to CR-F022-12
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
services/bff/src/positions/ (lifecycle.ts, viewer-status.ts, approver-eligibility.ts,
                             position-views.ts, wording-to-use.ts)                            # NEW
services/bff/src/links/roles-of-links.ts                              # NEW (shared)
services/bff/src/server.ts (route table), api/access-request-validation.ts (body limit)       # CR-F022-01, -10
services/bff/src/access/record-facts.ts, access-logging-steps.ts; assistant/source-check.ts; register/*   # CR-F022-01, -04, -05
packages/access-model/decide-action.ts, role-rights.ts, vocabulary.ts, kind-classes.ts        # CR-F022-01, -11
packages/canonical-model/schemas/access-log-entry.schema.json                                  # CR-F022-01 J
specs/006-access-model/contracts/access-bff.openapi.yaml, data-model.md                        # CR-F022-01 G, J (F-006's)
packages/canonical-model/schemas/issue|position|position-version.schema.json                 # CR-F022-02
packages/canonical-model/schemas/issue-interaction|position-return.schema.json, table-rules.ts, types.ts   # CR-F022-11
connectors/record-store/port.ts, record-store-connector.ts, mapping.ts, SPEC.md               # CR-F022-03, -11
connectors/record-store/vendor-errors.ts, failure.ts, contract.ts                             # CR-F022-03 (409 `refused` with `reason`)
assistant/hub-assistant.configuration.yaml (1.1.0), assistant/CHANGELOG.md                    # CR-F022-12
mocks/assistant/rules.ts (draft-audience rule, seed rows)                                     # CR-F022-04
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
| FR-002 | linkToIssue, createIssue links; `srih_issueinteraction`; position states (`data-model.md` §5.1); 400 `link_target_not_found` and missing `role`; 409 `role_side_mismatch` | T-ISS-02, T-ISS-09, T-REL-01 |
| FR-003 | `issue-status.ts` `isOpenIssue`; status enum | T-ISS-05 |
| FR-004 | getIssue `IssueView`; `IssuePage` | T-ISS-03, T-LIB-03 |
| FR-005 | listIssues, searchIssues; `roles-of-links.ts` | T-ISS-04 |
| FR-006 | CR-F022-05 linked issue rows | T-REC-01 |
| FR-007 | F-006 reads; CR-F022-09 surfaces and probe | T-FENCE-01 |
| FR-008 | prefillIssueFromInteraction; createIssue.fromInteraction, several change sets, `notLinked` | T-ISS-06, T-ISS-08 |
| FR-009 | no delete door; F-006 delete refused | T-ISS-07 |
| FR-010 | createPosition (change set); CR-F022-01 C, H | T-LIB-01, T-ENG-01 |
| FR-011 | listPositions, searchPositions, linkPersonToPosition; mock search limit | T-LIB-02, T-LIB-03 |
| FR-012 | getPosition `PositionView`, `allowedActions`; `PositionPage` | T-LIB-03 |
| FR-013 | namePositionApprover, listEligibleApprovers; `approver-eligibility.ts` | T-APR-02 |
| FR-014 | `lifecycle.ts`, `viewer-status.ts`; RS-24 | T-LIB-04, T-DRF-08 |
| FR-015 | submitPositionVersion; `srih_ChangePositionState` records the fingerprint | T-APR-01 |
| FR-016 | approve/return; CR-F022-01 A, B; ADR-F022-04, -05; RS-22 | T-APR-03, T-APR-04, T-APR-06, T-APR-07 |
| FR-017 | approve and return actions; return records | T-APR-05, T-APR-06, T-RET-01 |
| FR-018 | `wording-to-use.ts`; SCK-08 | T-WORD-01, T-ASK-01 |
| FR-019 | audience; RS-20; `draft_audience` | T-DRF-01, T-DRF-02, T-DRF-03 |
| FR-020 | createPositionVersion, updatePositionVersion; RS-21 | T-APR-10, T-TAMPER-01 |
| FR-021 | retirePosition | T-APR-11, T-LIB-05 |
| FR-022 | approve sets review date; updatePosition | T-APR-05, T-REV-02 |
| FR-023 | `reviewOverdue` (Canberra date); filter mine + overdue | T-REV-01 |
| FR-024 | access log entries (`data-model.md` §1.7; CR-F022-01 I, J); `If-Match`; Idempotency-Key | T-AUDIT-01, T-APR-09 |
| FR-025 | `library-messages.ts`; F-013 messages; icon + word | T-WORDS-01, T-CON-02 |
| FR-026 | CON-08 contract (including `record-store-f022.openapi.yaml`) and five fault tests; error mapping with a reason; T-START-01; probe | T-CON-01 to T-CON-06, T-START-01 |
| FR-027 | CR-F022-07; scenario file | T-STEP7-01 |
| FR-028 | seed enums; placeholder migration (`data-model.md` §8) | T-PACK-04 |
| FR-029 | `message-library-answer-key.ts`; schema | T-PACK-01 |
| FR-030 | `message-library-items.ts`; plan config | T-PACK-01, T-PACK-05 |
| FR-031 | seeds; determinism; reconcile | T-PACK-02 |
| FR-032 | cast-only, SAF-F022-01, writing audit | T-PACK-03 |
| FR-033 | `openVersionState`; RS-23; CR-F022-01 E | T-DRF-06 |
| FR-034 | discardPositionVersion; discardOpenDraftUnseen; RS-22 | T-DRF-07, T-DRF-08 |
| FR-035 | RS-20 on every read; the store's row reset at a restart (`data-model.md` §2.1); SCK-08; the assistant mock's draft-audience rule; assistant configuration 1.1.0 (CR-F022-12); ADR-F022-01 | T-DRF-04, T-DRF-05, T-DRF-08, T-ASK-01, T-ASK-02, T-CONF-04 |
| FR-036 | `SensitivityBadge` on every card and page | T-LIB-03 |
| FR-037 | `logReturnedRows`; refusal logging; the mock's `refused` entry for a refused direct write | T-FENCE-02, T-AUDIT-01, T-AUDIT-02 |
| FR-038 | returnPositionVersionToDraft; `srih_positionreturn` | T-APR-08, T-RET-01 |
| NFR-001 | quick checks; store-call budgets; planted delay; no fonts | T-SPEED-01 to T-SPEED-04 |
| NFR-002 | screens | T-A11Y-01, T-KBD-01 |
| NFR-003 | RS-21; F-006 | T-TAMPER-01 |
| NFR-004 | simulated suite | T-OFF-01 |
| SC-001 to SC-012 | as `test-strategy.md` "Success criteria to tests" | same |

## Architecture views

Context and container views, trust boundaries B1 to B3, data flows and ten sequences (submit and approve; return and
the owner's return; blocked change and blind discard; draft privacy on an existing route; create a position and start a
new draft; showcase step 7; raise an issue from a meeting; link a position to an issue; **S9 an expired sign-in; S10 a
connector retry and a refused change that is not retried**), each with its failure path: `docs/architecture/architecture.md`,
section **"31. F-022 issues, positions and message library"**. (Sections 15 of that document hold F-016 and F-023, not F-022.)

## Integration decisions

**Source**: IA-01 matrix (`integration-architecture-standard.md` 2.7.0, `7b5197993ef7`); `integration-catalogue.yaml`
2.7.0 (`1b2e5801a998`).

| Touchpoint | Target | Connector | Pattern | IA-01 row(s) that decided it | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| Issues and links: list, search, read, create, update | SYS-006 | CON-08 | BFF + connector | "hub access rules applied to the result"; "Sensitive or higher, or ring-fenced"; "token audience other than the service" | Yes (records mock) | Evo-Sim, by a person | `issues-positions-bff.openapi.yaml`; F-005 store contract 1.4.0 (CR-F022-02) | section 31 S4 |
| Positions and versions: read, write, change sets | SYS-006 | CON-08 | BFF + connector | as above; "target throttles" | Yes (RS-20 to RS-24 added) | Evo-Sim, after DEC-F022-05 | as above; `record-store-delta.md` | section 31 S1, S2, S5, S8 |
| Position store actions (3) | SYS-006 | CON-08 (`PositionStorePort`) | BFF + connector | as above | Yes (RS-22, new `position-actions.ts`) | after DEC-F022-05 | **`record-store-f022.openapi.yaml`**; `record-store-delta.md` §2 | section 31 S1, S2, S3, S9 |
| Issue–interaction rows; return reasons | SYS-006 | CON-08 | BFF + connector | as above | Yes (RS-25, RS-26) | after DEC-F022-05 | `record-store-delta.md` §1, §3 | section 31 S7, S2 |
| Access-log entries (events) | SYS-006 | CON-08 (F-006 writer) | BFF + connector (unchanged) | "application-only permission" (F-006's create-only identity) | Yes | Evo-Sim | F-006 | section 31 S1 |
| Ask source check (SCK-08) | SYS-006 | CON-08 via F-019 | BFF + connector (unchanged path) | "hub access rules applied" | Yes | as F-019 | F-019 | section 31 S4 |
| Showcase step 7 | the hub itself | — (scenario engine calls the BFF) | simulated only | — (no external system) | n/a | none | F-043 | section 31 S6 |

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
  named approver's approve and return, bars every author from approving (not from returning), and removes position
  create from the relationship owner. A version's owner, named approver and status come from its parent position.
- **Scope and sensitivity**: every record carries both from creation; versions follow their position; changes only
  through F-006's scope-change door, never through the approver right, never by a user outside an open version's
  audience.
- **Draft audience**: owner + authors (+ named approver while In review), enforced by the store as the user (RS-20) and
  by F-006's `draft_audience` step; fail closed (no audience read = not shown). A never-approved position follows its
  open version; with every version discarded, the owner and the authors of any version (`data-model.md` §4).
- **Column security**: F-006 masks only the fields named in `access.hiddenFields`: of F-022's fields, only
  `issue.description`. `stateOfPlay`, `body` and `returnComment` are `sensitive` but **not masked**; record access
  (scope, clearance, role) protects them, plus the draft audience for an open version, and the doors give the return
  comment only to the owner and authors (`data-model.md` §4).
- **Existence**: hidden records and never-approved positions outside the audience are 404 like missing ones; the
  role right is checked before the open-version block; the blocked reply is one fixed body, plus `discardPossible` for
  an S&E Lead who may discard.
- **Kept replies**: Idempotency-Key replies only after a fresh check of sight and role right (P7); no cache.

## Threat model summary

Full model: `threat-model.md`. Top items:

| Threat | Control | Test |
|---|---|---|
| Draft wording leaks through an existing route (search, feed, export, history, Ask) | RS-20 + `draft_audience` + SCK-08 | T-DRF-04, T-ASK-01 |
| A direct store call approves, rewrites approved facts or forges authors | RS-21, RS-22; store-set columns | T-TAMPER-01 |
| Side channel: counts, markers, position change history reveal a draft | ADR-F022-01; 404 = missing; marker only for the audience | T-DRF-01, T-DRF-05 |
| Approved or in-review content changed by any role or identity | RS-21; backend refusal; tamper test by each role | T-TAMPER-01 |
| Approval of changed content or of an old submission | fingerprint + `submissionNumber` | T-APR-07 |
| An author approves their own work; another approver decides | every author barred; named approver only | T-APR-03, T-APR-04 |
| Half an approval | one store action with `If-Match` | T-APR-09, T-CON-02 |
| Blind discard leaks the draft or discards In review work | RS-22; fixed body | T-DRF-07 |
| Real store does not enforce the mock's rules | refused, per port operation, outside simulated mode until RS-20 to RS-24 and RS-26 (and RS-25 for its table) exist and sandbox proof that refused writes are recorded is in; security lead review | T-CON-04, T-AUDIT-02; R-22-01 (residual) |
| The discarded version's title, type or issue stays on the position row for the next approver | the store's restart write resets them (ADR-F022-01) | T-DRF-08 |
| The assistant draws on or reveals draft content | mock draft-audience rule; SCK-08; configuration 1.1.0 | T-ASK-01, T-ASK-02, T-CONF-04 |
| A refusal is retried or its reason lost | `refused` category with `reason`, never retried | T-CON-06 |

## Performance and reliability

| Budget or target | How it is met | How it is tested |
|---|---|---|
| NFR-PERF-02: 3 s page loads (95%) | One list read per page (≤ 100 cards); linked lists by `whereIn` per table, as F-014 | T-SPEED-01 (quick check) |
| NFR-PERF-03: 5 s search (95%) | Store keyword search; one page | T-SPEED-01 |
| IA-11 request limits; NFR-PERF-10 | **A store-call budget for every read door and every decision door** (table in `nfr-verification-plan.md`, "Store-call budgets per door"), **counting the access-log write**: for example `getPosition` ≤ 6 (position, versions, links, people, issue, log), `getIssue` ≤ 9, a filtered `listPositions` ≤ 9, each of the five version decision doors ≤ 6, `createIssue` ≤ 6 (≤ 16 at the 100-link limit). No store action on a read. Viewer-dependent filters read further store pages only until a reply page is full (at most 4 at year-3 volumes). **F-014's person page ≤ 8, organisation page ≤ 16 and list ≤ 24 still hold**: CR-F022-05 adds two columns to rows already read, no request | T-SPEED-02 counts them in the records mock's request log (a budget one lower fails) |
| WVR-PERF-01 safeguards | A planted delay past 3 s makes the quick check fail; 0 font requests on the new pages; named worst cases (the user with the most records, the position with most versions, the large-meeting issue, a multi-page filter) | T-SPEED-03, T-SPEED-04, T-SPEED-01 |
| Peak request total | 200 users × the heaviest read door (9) = 1,800 store requests in one burst; **[Confirm]** against the platform limit with 50% headroom in sandbox, then at F-036 (the limit is not in the baseline and is not guessed) | `nfr-verification-plan.md` |

| Dependency down | What still works | What the user is told |
|---|---|---|
| Record store down, slow, bad data | Rest of the shell; nothing partial shown | F-013 read message; writes: "The hub could not save this change. Nothing was changed. Try again." |
| Store throttled | — | "The hub is busy right now..." with the wait |
| Timeout after an approval was sent | — | `outcome_unknown`: "The hub could not confirm the change. Open the position again to check." |
| Access log down | Nothing written | `log_unavailable`: nothing changed (T-CON-05) |
| Timeout after an approval was sent | Never sent again | `outcome_unknown`; reading the position again shows the true state (T-CON-05) |
| A later change set fails while raising an issue | The issue and the links already saved | which people were not linked (UI-05) |
| Outside simulated mode (DEC-F022-05 open) | Issues and person links to them. The position and library doors, and `getIssue`, `createIssue` (with `fromInteraction` or a position link) and `linkToIssue` (to a position or interaction), answer **503 unavailable for the whole call, nothing written, never an empty list that says there are none** | 503 unavailable on those (T-CON-04) |

## Cost, run and support impact

- **Cost model (D13, full template)**: build is engineering effort only (not priced). Run cost **zero** in this build:
  simulated only, no new licence, service or AI usage (two small new tables in the same store). In a client
  environment F-022 adds quantities to existing lines LIC-003 (rows of the two new tables and the access-log entries;
  quantities **open**, not estimated) and LIC-002 (requests), sized with the **Dataverse solution feature of
  DEC-F005-02**, as F-005 and F-006 do, not F-036 (which has no capacity sizing). The zero for the DEC-F022-05
  mechanism is an **Assumption** until that **[Confirm]** closes. Three-year total attributable to F-022 in this
  build: **zero**, for those reasons. Detail: `cost-model.md`.
- **Proposed class** (finance confirms): build only.
- **Cost owner**: `cost-owner`.
- **Support and monitoring**: access-log entries with `positionEvent`; no new diagnostic; production monitoring is
  F-011's.
- **Rollback**: revert the feature's merge commit. This removes the screens, doors, domain modules, the access-model
  and mock-rule changes and the generator extension together (CR-F022-01 to -12; the assistant configuration returns to 1.0.0), restores the placeholder seed values,
  and `npm run generate` rebuilds the base pack version. No tenant, store, cloud resource or data migration; the schema
  changes are new optional fields and enums on existing tables and two new tables that exist only in the mock. The
  access-log key `positionEvent` is reverted with them; no log entry outlives a simulated run. A partial
  rollback (the access model without the mock rules, or the reverse) is not supported: the parity test ties them.
  F-016, F-026, F-028's SCK-08 and F-030, if built on
  F-022, would need reverting first.

## Decisions and waivers

Owners are roles; under WVR-001 the product owner holds the tech lead, architect, security lead and compliance owner
roles until 2027-03-31.

| ID | Summary | Owner | Gate | Status |
|---|---|---|---|---|
| G2 (F1, F2, Q1 to Q8) | Coordinator choices 1 to 18 confirmed at G2; Q7, Q8 assumed pending review | Product owner | G2, 2026-12-08 | **Decided** (G2 record) |
| DEC-F022-01 | Pass-3 readings R-18 items 1 to 3 (Q8 effects; sc. 18 into the open Draft; "every version Discarded") | Product owner | G3 | Accepted in plan feedback 1 (item 2 reworded); product owner reviews |
| Q7, Q8 (with R-22-02), A-09 | Spec defaults | Product owner | G3 | Accepted in plan feedback 1; product owner reviews |
| DEC-F022-02 | Pack version: the next free minor at rebase (2.11.0 if no other feature has taken it; **Observed** 2.10.0 today); the first generator task re-reads the base version; tests never hard-code it | Tech lead | Before implement; G5 | Proposed |
| DEC-F022-03 | `refused` (409) as a new problem type with reasons, added to F-006's Problem schema (CR-F022-01 G, now also `discardPossible`) | Architect | G3 | Accepted in plan feedback 1 |
| DEC-F022-04 | Approver cases use the two seeded Approvers; a third persona only if the "one who may not open it" case cannot be met by scope or clearance (first generator task decides and records it) | Tech lead | Before implement | Proposed |
| DEC-F022-05 | **[Confirm]** Dataverse mechanism for RS-20 (access team per row), RS-21 to RS-26 and the three actions (custom APIs + synchronous plug-ins), including: **whether the real store honours `If-Match` on a bound action; how an access team per row narrows visibility while MS-17 holds**; how a refused action call is logged when the transaction rolls back; and how the store records a refused direct write (SC-009). Until RS-20 to RS-24 and RS-26 exist **and sandbox proof, by a person, that a refused direct write and a refused action call are recorded is in**, CON-08 refuses, per port operation, positions, versions, return reasons and the actions outside simulated mode; issue–interaction rows until RS-25. Conditions of DEC-F016-CR09 apply (security lead review; sandbox test before live) | Architect; security lead | Before the first sandbox run | **Open** |
| DEC-F022-06 | Contract **parse run and passed** on 2026-12-08 with the repository's `yaml` reader (a temporary test run by `npm test`, then deleted; the `python3 -c` form in the first pack was refused permission). **Lint not run** (Spectral not installed); GTE-ARCH-03 **not** marked passed; T-CTR-01 validates every new and changed contract file | Tech lead | Lint: G5 | Parse done; lint **open** |
| DEC-F022-07 | Data classes of new fields: `returnComment` and return record `comment` sensitive; `authors`, `audience`, `retiredBy`, `returnedBy`, `discardedBy` general-personal; others general (DC-02) | Compliance owner | G3 | Default accepted in plan feedback 1 |
| DEC-F022-08 | Message wording of `issues-positions-ui.md` UI-05 | Product owner | G3; reviewed at G5 | Proposed |
| DEC-F022-09 | Return comment and reason limit 2,000 characters; wording 20,000 (F-005 schema); body limit 24,000 on **five** routes (the two issue write routes added: state of play, description and 100 links do not fit 4,000) | Tech lead | G3 | Limits accepted in plan feedback 1; the two added routes are Proposed |
| DEC-F022-10 | Rule numbers RS-20 to RS-26 and SCK-08 are free in this checkout; an unmerged F-049 draft also uses RS-20 to RS-25. The first implement task re-reads the base and renumbers if taken | Tech lead | Before implement | Proposed |
| DEC-F022-11 | A Relationship Owner cannot retry linking after a partial create (no update right on the issue). Interim: they are told to ask someone who can; no right added | Product owner | G3 | **Open** |
| DEC-F022-12 | Who may read return reason records for audit. **Decided now (PA-4)**: no signed-in reader through simulated and sandbox runs. **Before G7, record the open item**: the compliance reviewer only, every read logged, corrections made by appending a row, retention under REG-006 | Compliance owner | Open item recorded before G7 | **Decided for build**; open item before G7 |
| DEC-F022-13 | A restarted draft is **blank**, numbered 1; discarded wording is not copied (FR-019); **the store's restart write also resets the position row's `title`, `positionType` and `issue` from that draft and `audience` to [owner]** (plan feedback 3, B-E13-01) | Product owner | G3 | **Decided** (plan feedback 2, 8 Dec 2026; row reset: feedback 3) |
| DEC-F022-14 | A named person (the product owner under WVR-001) reviews the generated message wording before the pack is used, recorded like the GEN reviews; E09 re-checks at G5 (`data-model.md` §9.3) | Product owner | Before the pack is used; G5 | **Accepted** (plan feedback 3, E09-W1) |
| PA-5 / SC-009 | A refused direct write: the mock writes a `refused` entry; lifting the refusal outside simulated mode needs sandbox proof that refused writes and refused action calls are recorded | Compliance owner | Before any use outside simulated mode | **Decided** (plan feedback 3) |
| F-051 | Option A: the coordinator merges F-051's finished branch into this branch before G4 | Coordinator | G4 (tasks) | Decided in plan feedback 1 |
| ADR-F022-01 to -06 | As listed in Project Structure | Architect (security lead on -02 to -05; compliance owner on -06) | G3 | Proposed |
| CR-F022-01 to -12 | Changes to F-005, F-006, F-010, F-013, F-014, F-019/F-028 (source check, assistant mock, assistant configuration), F-043, F-048 artefacts. CR-F022-12 (assistant configuration 1.1.0): accepting owners architect and product owner | Architect (G3); owners accept at G5 | G3, G5 | Proposed |
| OI-F022-01 | Relationship owner creates no position (interim) | Product owner | Before G7 | **Open** |
| A-06 / WVR-PERF-01 | Quick speed checks only, with the waiver's four controls inside the feature; the waiver is `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` (the spec's A-06 text still says "record pending"; the G2-approved spec is not edited) | Product owner | — | **Recorded**; the end-to-end pass at F-036 G4 or 31 Mar 2027 |
| PA-1 | State of play stays `sensitive`, not masked; field hint; settings-flip test; AI path (CR-F022-12) | Compliance owner | G3 | **Decided** (plan feedback 3) |
| PA-2, PA-3 | REG-004 applicability; classes of new fields | Compliance owner | G3 | PA-2 **open**; PA-3 default accepted |
| PA-4 | See DEC-F022-12 | Compliance owner | Before G7 | **Decided** for the build |
| WVR-002 | Covers F-022's build-time content (manifest decision 4 covers the whole build) | — | — | **Confirmed** (plan feedback 3) |
| E-reviews | E02/E03 passes 1 and 2, and E04, E09, E12, E13, E14 (pass 3, `reviews/`) have run. The next pass must confirm each of the six blocking items against the files and **re-run E09 on the changed assistant design**; E06 at G5 | Coordinator (a builder does not arrange its own review) | Before G3 approval | Re-review **pending** |
| WVR-001 | Single approver (to 2027-03-31) | — | — | In force |
| WVR-002 | Build-time writing of synthetic content by the coding agent | — | — | In force |

No new waiver is requested.

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| Issue doors and screens | FR-001 to FR-008 | None: the issue screens are the feature |
| Position and version doors, library screens | FR-010 to FR-023, FR-038 | Generic F-013 doors only: cannot carry approval rules or audience-specific views |
| `positions/lifecycle.ts`, `viewer-status.ts` | FR-014, FR-019 | One door file holding the rules: harder for the pair to read and test |
| Fingerprint + `submissionNumber` | FR-016, sc. 15 | Compare `modifiedOn` (misses tampering) |
| `audience` fields + RS-20 | FR-019, FR-035 | Filter in new doors only (leaks on existing routes) |
| Three store actions + `PositionStorePort` | FR-016, FR-020, FR-033, FR-034 | Plain writes with column rules (the store cannot hold the approval rule); service identity (breaks P6) |
| RS-21 to RS-24 | FR-020, NFR-003, P-01 | Backend checks only (tamper test by each role would pass only on the hub's doors) |
| `srih_issueinteraction` | FR-002, FR-004, FR-008 | A person link (joins people only); a field on the interaction (one issue only) |
| `srih_positionreturn` | FR-038 (audited reason) | Keep only the version field (overwritten); access log (no free text) |
| `decideReturn` | FR-016, FR-017 (an author-approver may return) | A seventh `Action` value: changes F-006's published schemas for one door |
| `positionEvent` log key | FR-017, FR-024 (which decision happened; F-032) | New `action` values: changes the closed list for each decision; no key: approve and return look the same |
| `refused` problem type | FR-025 (plain reasons), Story 3 sc. 4 | F-006's 403 one-body reply (cannot say why to the author) |
| `wording-to-use.ts`, `isOpenIssue`, `roles-of-links.ts` | FR-018, FR-003, FR-005, FR-011 | Each later feature writing its own (P3 forbids) |
| Generator module, answer key, SAF-F022-01 | FR-028 to FR-032 | Hand-written fixtures (forbidden) |
| Three scenario actions | FR-027 | Play step 7 by hand only (spec requires the engine too) |

Not added: a package, an approval-event table (events use the access log), a cache, a withdraw action (P-03), a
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
| `specs/022-issues-positions-and-message/review/plan-feedback-1.md` | pass 1 | `27181ad7d38b` |
| `specs/022-issues-positions-and-message/review/plan-feedback-2.md` | pass 2 | `68d277a510fc` |
| `specs/022-issues-positions-and-message/reviews/plan-review.md` | pass 2 | `05c15f85bd5d` |
| `specs/022-issues-positions-and-message/review/plan-feedback-3.md` | pass 3 | not computed |
| `specs/022-issues-positions-and-message/reviews/E04-nfr-review.md`, `E09-ai-safety-review.md`, `E12-integration-review.md`, `E13-ring-fencing-privacy-review.md`, `E14-cost-review.md` | pass 3 | not computed |
| `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md`; `WVR-002-build-time-ai-writer.md` | 9 Dec 2026; 1 Dec 2026 | not computed; `91a1c1d7b4cf` (E13) |
| `assistant/hub-assistant.configuration.yaml`; `assistant/CHANGELOG.md` | 1.0.0 (observed) | not computed |
| `specs/006-access-model/contracts/record-store-access.openapi.yaml` | 1.2.0 (observed; precedent for the overlay) | not computed |
| `packages/canonical-model/schemas/access-log-entry.schema.json` | merged F-006, F-019 | `cba3ac151a17` |
| `specs/006-access-model/data-model.md` | merged F-006, F-019 | `1d172b750967` |
| `specs/006-access-model/contracts/access-bff.openapi.yaml` | 1.1.0 | `a3ddef152635` |
| `governance/approvals/022-issues-positions-and-message/G2.yaml` | 2026-12-08 | `4f4449cbe114` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `design/design-system.md` | version 2 with section 0 (theme version 3) | `0097c4b8a628` |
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
