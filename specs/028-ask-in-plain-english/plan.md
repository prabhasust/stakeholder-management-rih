# Implementation Plan: Ask in Plain English and Copilot Assistant

**Branch**: `sdd/F-028` | **Date**: 2026-12-06 | **Spec**: [spec.md](./spec.md) (approved at G2, `bd225cda44ea`; not changed at this stage, see `checklists/spec-changes.md`)

**Input**: Feature specification from `specs/028-ask-in-plain-english/spec.md`. Depends on: F-019 (`features.yml`). Builds on merged F-003 to F-010, F-013, F-014, F-019, F-043 and F-048 (spec A-01).

**Labels**: **Source** (baseline or approved artefact, with ID), **Decision** (a person's, with owner and date), **Proposal** (this plan's; approving G3 confirms the ones marked so), **Assumption**, **Observed** (checked in this checkout on 2026-12-06), **[Confirm]** (a vendor fact a person checks before the first sandbox run, DEC-F028-09). Every choice is a named decision `DEC-F028-nn` with an owner and a gate; none undecided is marked satisfied.

## Summary

**Source**: FR-001 to FR-028, NFR-001 to NFR-004; FS §6.13; CON-11. F-019 built the hub's one checked path to its assistant; F-028 gives people the place to use it and fixes how the assistant itself must behave. It adds:

1. the **Ask pane** (`apps/web/src/features/ask/`): opened from **Ask** in the header, the Teams bar and the phone bottom bar; a non-modal side region whose state lives only in browser memory above the page area (ADR-F028-04); answer text shown as text only, with the AI label and source links; one fixed plain-English message for every other outcome; one question at a time; a reply in flight at sign-out dropped;
2. a **`declined` outcome** end to end: the real agent's decline topics send `srih.declined`, CON-11 maps it to reply kind `declined`, the ask route answers `200 {outcome: "declined", requestId}`, one AI query entry records it, the mock declines seeded off-topic and opinion prompts (AST-12), the probe counts it as nothing given (ADR-F028-01; CR-F028-01 to CR-F028-05);
3. a **suggested-questions route** `GET /api/v1/assistant/suggested-questions` over a new setting row `assistant.suggestedQuestions` (ADR-F028-03);
4. the **assistant configuration** `assistant/hub-assistant.configuration.yaml`: versioned, schema-checked, hash-checked against its changelog, never loaded by code; a person loads it in the sandbox (ADR-F028-02);
5. the **generator extension**: five new question kinds (14 questions), rules SB-06 to SB-08, answer-key entries for every F-028 test, pack `2.8.0` → **the next free minor version at rebase** (2.10.0 if F-050 has merged and taken 2.9.0; DEC-F028-01), all seeds re-derived;
6. the pane as a **ring-fencing surface** and in the Retail-side probe, and a **sandbox hand-off** for the behaviours the simulation cannot prove.

Nothing goes live; F-028 is simulated only (OI-03).

## G2 carry-ins (first step of this stage)

The G2 approval (`governance/approvals/028-ask-in-plain-english/G2.yaml`, `bd7740df8612`) sets four conditions:

1. **Correct the stale G2 pack line 86** (Q6 is interim option A, conflict open in OI-01). Done: `governance/packs/028-ask-in-plain-english/G2-pack.md` §7 "Stop events" now says so, and the G3 pack §6 records the correction.
2. **ADR and G3 change request for "declined", with a contract test first.** ADR-F028-01; CR-F028-01 to CR-F028-05 (`architecture/change-requests.md`); exact deltas in `contracts/declined-and-seed-changes.md`; T-CTRD-01 fails against the current F-019 files before any change (test strategy).
3. **Keyword global search across the six record types: record that F-051's spec must add it, or the product owner names another carrier at replanning.** Recorded below in "Decisions and waivers" as OI-01 / P-04 and in "Cross-feature dependencies" (F-051). F-028 builds no index and no keyword search (FR-027).
4. **Scenario wording (advisory), the next time spec.md is edited.** `spec.md` is not edited at this stage, so nothing is applied; the advice stays for the next edit (`checklists/spec-changes.md`).

## Technical Context

**Language/Version**: TypeScript 5.9.3 (strict) on Node.js 24.18.0, npm 11.16.0 (**Observed** `package.json`).

**Primary Dependencies**: existing pins only (**Observed** `package.json`): React 19.3.1, react-dom 19.3.1, Vite 7.3.8, @vitejs/plugin-react 5.2.0, @azure/msal-browser 5.30.0, @azure/msal-react 5.8.3; Vitest 4.0.15, @testing-library/react 16.3.3, @testing-library/dom 10.4.2, jsdom 31.0.1, @playwright/test 1.65.1, @axe-core/playwright 4.14.1, openapi-typescript 7.13.0; runtime `ajv` 8.17.1, `ajv-formats` 3.0.1, `yaml` 2.8.0. This list is a **subset** of `package.json` (it leaves out `jose` and some development tooling, E07-1). No Teams library (**Observed**: the app uses none). **F-028 adds no package.** The `package.json` change (CR-F028-07) is to the `generate:api-types` script only; `package-lock.json` is unchanged, which the G5 reviewer confirms (E07-2). E07 manifest diff, `git diff --stat chore/sdd-factory-setup -- package.json package-lock.json`: empty (**Observed**, coordinator).

**Storage**: none new. One setting row in F-005's existing `srih_setting` table. No question or answer text is kept by any hub component or in the browser (FR-008, FR-022). The configuration file lives in the repository only.

**Testing**: Vitest unit, component (jsdom), contract, integration and security suites; Playwright browser suite through the started system (`tests/e2e/global-setup.ts` calls `startSystem`); axe checks; F-019's 50 × 4 permission pack re-run; the probe. Detail: `test-strategy.md`.

**Target Platform**: modern browsers on desktop, tablet and phone, and the hub's Teams tab (the same web app with `host=teams`); developer workstation and CI in simulated mode. Sandbox only by a person, after F-019's open items close (OI-03).

**Project Type**: web app feature (React SPA), one BFF route, additive changes to F-019's connector, mock and contracts, a versioned configuration file, a build-time generator extension.

**Performance Goals**: reply on screen within 30 s for ≥ 90% of seeded questions (NFR-PERF-05 **[Proposed]**; F-019's 28,000 ms budget unchanged); all mocks ready within 300 s (SIM-MCK-14).

**Constraints**: synthetic data only; no direct call; text-only rendering of answers; nothing kept in browser storage; one question at a time; question 1 to 2,000 characters (F-019 DEC-F019-06); simulated mode only.

**Scale/Scope**: 79 seeded questions (65 + 14); 4 test users; 200 permission-pack asks; 3 widths × browser and Teams; 25 seed files re-derived (24 `sys-NNN.json` plus `sys-001-changes.json`, **Observed**).

**Commands** (all existing, **Observed** in `package.json`; F-028 adds no script, and extends `generate:api-types` by CR-F028-07):

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Test (Vitest, all suites) | `npm test` |
| Browser tests | `npm run test:e2e` (Playwright, `tests/e2e/playwright.config.ts`) |
| Generate pack, seeds, answer key | `npm run generate` |
| Validate pack | `npm run validate` |
| Reconcile seeds | `npm run reconcile` |
| Generate web API types | `npm run generate:api-types` |
| Start everything (simulated) | `npm run start:local` |
| Web app only (development) | `npm run dev:web` |
| Ring-fence probe | `npm run probe` |
| Residency check | `python3 governance/scripts/check_residency.py` |
| Graph scope check | `python3 governance/scripts/check_graph_scopes.py` |
| Secret scan | `gitleaks` (**not installed** in this checkout, as F-019 recorded; a person runs it by G5) |

## Constitution Check

*Gate before Phase 0; re-checked after Phase 1.* Every principle of `.specify/memory/constitution.md` 1.4.0 (`973481983343`), mapped to its control in `governance/gates/gate-catalogue.yaml` (`06b04dc70974`) and to where the evidence is. "No catalogue control" is stated where the catalogue has none.

| Principle | Control(s) | How the plan meets it | Evidence | Status |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Every FR, NFR and SC maps to a design element and a named test | "Requirement-to-design map"; `test-strategy.md` "Success criteria to tests" | PASS at G3; GTE-SPEC-02 checked at G4 |
| P2 Readable by the pair | GTE-READ-01 | One feature folder; components, hooks and API kept apart (FE-02); one message list; one outcome list (F-019's, one row added); rule ids AST-12, SB-06 to SB-08 in code and tests | Project Structure; `data-model.md` | PASS at plan; confirmed at G5 (E06) |
| P3 Simplest approved solution (with the reuse rule) | No catalogue control | **Reused**: F-019's ask route, outcome list, source check, AI query entry, connector, mock, seed and answer-key builders, permission pack, four test users; F-010's shell, `AiLabel`, `Icon`, design tokens, breakpoints, `createBffClient`, `newRequestId`; F-006's request steps, problem format and ring-fencing surface list; F-043's probe door; the pack's hidden-column rule (`hiddenColumnsOf`); F-005's setting table. **Defined for the first time**: the `declined` outcome and `srih.declined` event, the pane's message list, AST-12, SB-06 to SB-08, five question kinds, the suggested-questions route, the configuration schema. **Changed through CRs**: CR-F028-01 to CR-F028-08. No new package | "Simplicity check"; `architecture/change-requests.md` | PASS (reviewed by E06 at G5) |
| P4 Deliberate boundaries | GTE-ARCH-01, GTE-INT-05 | Web app → BFF → CON-11 only; no direct call; vendor event names only in `connectors/assistant/` and the configuration | "Integration decisions"; architecture §13 | PASS |
| P5 Contracts before implementation | GTE-ARCH-03 | `contracts/ask-pane-bff.openapi.yaml`, `assistant-configuration.schema.json`, `ask-pane-ui.md` and the F-019 deltas written before code; contract test first for every delta (T-CTRD-01) | `contracts/` | **NOT RUN (contract lint and parse)**: Spectral is not installed, and the new YAML and JSON files were not parsed by a tool in this session (the parse commands needed a permission not granted; read by eye). P5 is **not** marked passed. Named gap DEC-F028-08: the first implement task parses and validates every new and changed contract file (T-CTRD-02); a person runs the lint by G5 |
| P6 Identity and security by default | GTE-SEC-03 (G3), GTE-SEC-01, GTE-SEC-02, GTE-SEC-04 (G5) | GTE-SEC-03: `threat-model.md` covers boundaries B1, B2 (with F-019), B5 (the person loading the configuration) and B6 (Teams frame), the AI assistant (OWASP LLM rows), the mock and the new screen. Every call as the signed-in user (the suggested-questions read included). **Service identity use listed**: none new; F-006's access-log writer and F-008's outbox writer (existing, create-only) write the declined AI query entry. No secret in browser code; no new scope | `threat-model.md`; T-SUGG-02, T-TEAMS-01 | GTE-SEC-03: evidence ready for the security lead at G3 (security lead decides) |
| P7 One access rule on every surface | GTE-RF-01 | The pane shows only the route's reply; no new access path; the pane added to the ring-fencing surface list and the probe; `declined` counted as nothing given; nothing kept or cached (kept-reply rule); fail closed: only `answered` with ≥ 1 source is shown as an answer | `ring-fencing-residency.md`; T-FENCE-01 to T-FENCE-05 | **Condition**: simulated early warning only (P18); real evidence in sandbox (T-HAND-03), waiting on OI-03 |
| P8 Privacy and accountable AI | GTE-PRV-01, GTE-RF-01, GTE-INT-06 | Approved hub sources only (configuration); user's access; every answer labelled and sourced; opinion about people declined; nothing saved, sent or acted on; transcripts 90 days, one reader (Q3) | `privacy-assessment.md`; E09 (`governance/packs/028-ask-in-plain-english/reviews/E09-ai-feature-safety-review.md`) | **Condition**: E09 ran on 6 Dec 2026: 0 critical, 0 high, 5 medium, all applied in this version (E09-28-01 to E09-28-09). Every gap affects sandbox or live use only, and both stay refused until OI-03 closes. Residual risk R-28-01 (an opinion arriving as a sourced answer) is stated, and T-HAND-06 is a sandbox entry criterion. Compliance owner decides REG-003, REG-004, REG-006 and DEC-F028-13 (transcript reader scope) |
| P9 Data stays in Australia | GTE-RES-01 | Every component's location recorded ("Processing location"); configuration turns cross-region movement off and lists each feature for a person to record; CON-11 still refuses sandbox until SYS-009 is recorded Australia (F-019) | "Processing location" | **Condition**: SYS-009 and transcript store locations not recorded (F-019 OI-02; DEC-F028-09); simulated mode handles no hub data |
| P10 Test first, synthetic data, served when started | GTE-SPEC-02, GTE-DATA-01, GTE-ARCH-03, GTE-TEST-01 | Every test fails before its code; test data only from the generator; the new route reached through `startSystem()` (T-SUGG-01) and served-contract inventory (CR-F028-07); the pane reached through the started web app (Playwright); the probe runs the assistant door with `declined` | `test-strategy.md` | PASS at plan; GTE-TEST-01 parity job `not_built` |
| P11 Resilience and clear failure | No catalogue control | A fixed message for every failure; the rest of the hub keeps working with AI off or down; never a partial answer | "Performance and reliability"; T-MSG-02 | PASS |
| P12 Performance within budget | GTE-PERF-01 | ≥ 90% within 30 s over the seeded set from the pane (P-01); NFR-PERF-05 is **[Proposed]**, so not binding until confirmed | `nfr-verification-plan.md`; T-SPEED-01 | **Condition**: real timing at F-036 |
| P13 Accessibility | GTE-A11Y-01 | WCAG 2.1 AA: axe at three widths and in Teams form, keyboard walk-through, live region, AI label read as words, tokens for colour | T-AXE-01, T-KBD-01, T-SR-01, T-LAYOUT-01 | PASS at plan; catalogue control `not_built` (axe job to configure); independent audit F-036 |
| P14 Cost is a design input | GTE-COST-01 | No new licence; run cost zero in this build; LIC-004 usage only after a person enables sandbox, which waits for the spend cap (F-019 A-11) | `cost-model.md` | **Condition**: cap carrier F-034 (F-019 OI-05, OI-09). E14 ran (1 high, now applied): the pilot quantities 500 / 3,000 / 10,000 AI questions a month are shown against LIC-004 with the unit cost left as `<...>`, and how questions convert to messages or credits is a question for the cost owner (cost-model §C; OI-05, DEC-F028-09) |
| P15 Approved technology only | GTE-ARCH-04 | Only radar items already pinned: React, Vite, MSAL, Vitest + Testing Library, Playwright, axe (radar `adopt`/`trial`, **Observed**); Copilot Studio `adopt` | `package.json` (no change) | PASS |
| P16 Client-neutral core | GTE-ARCH-02 | Suggested questions are a setting; the assistant name is product wording held in the configuration; library addresses are setting keys, not tenant addresses | `data-model.md` §3, §8 | PASS |
| P17 Architecture artefacts current | No catalogue control | `docs/architecture/architecture.md` gains section 13 (containers, boundaries, flows and seven sequences each with failure paths), a §1 scope paragraph and §3 rows | `docs/architecture/architecture.md` | PASS |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | No new backend; CON-11 and its mock change together (AST-12 with the reply kind); AI evidence only from the sandbox suite (hand-off) | `connector-and-mock-changes.md` | PASS for simulated scope; E12 ran on 6 Dec 2026 (0 critical, 0 high, 2 medium, applied: T-DECL-06, and F-019's connector and mock specifications brought under CR-F028-02 and CR-F028-03) |
| P19 Nothing leaves on its own | GTE-INT-04 | The pane has no save, send or share action; answers go only to the asker | T-WRITE-01 | PASS |
| P20 Authoritative records in approved homes | GTE-ARCH-02 | No hub copy of questions, answers or records; the setting row lives in Dataverse (F-005) | `data-model.md` | PASS |

**Post-design re-check**: no breach found; no waiver needed (no F13). Conditions, not passes: P7 (simulated early warning), P8 (E09 residual risk R-28-01; compliance decisions), P9 (locations not recorded), P12 (real timing), P14 (cap carrier). **Not run**: P5 contract lint and parse (DEC-F028-08: Spectral is not installed, and the author's parse command was refused again in this round). The E02/E03, E04, E07, E09, E12 and E14 reviews were run by an independent reviewer on 6 Dec 2026; their findings are applied in this version, and a new review of this version is the reviewer's to arrange.

## Cross-feature dependencies

**F-019 Assistant connector and AI controls** (the declared dependency). Consumed: `POST /api/v1/assistant/questions` and its outcome list; `GET /api/v1/ai/switch` and the switch (for T-MSG-02); `services/bff/src/assistant/` (`answer-view.ts`, `ask-route.ts`, `ai-query-entry.ts`, source check SCK-01 to SCK-07, `linkOf`); `connectors/assistant/` (`reply-reader.ts`, `port.ts`); `mocks/assistant/` (AST-01 to AST-11, fault modes, port 3447); `data/synthetic/assistant-question-set.ts` and `assistant-answer-key.ts` (`SIX_WEEK_QUESTION`, `ASSISTANT_TEST_USERS`, `hiddenColumnsOf`); the 50 × 4 permission pack; `tests/helpers/assistant-ask.ts`, `assistant-mock-harness.ts`. **Changed through CRs**: CR-F028-01 to CR-F028-04. **Needed and missing**: (a) the sandbox on-behalf-of token source (F-019 T043: the ask route answers 503 in sandbox), so no sandbox evidence is possible (OI-03); (b) the security lead's confirmation of DEC-F019-05 (spec OI-02), due before G4.

**F-010 Web app shell**: `Header.tsx` and `BottomBar.tsx` reserved `ask` places; the Teams bar; `ShellFrame` and `.shell-body`; `AiLabel`, `Icon` (`ai`), `StatusBar` live-region pattern, design tokens and breakpoints; `teams-host.ts`; `App.tsx` sign-out wrapper. **Changed through CR**: CR-F028-06. Nothing missing.

**F-004 Sign-in / shared client**: `createBffClient`, `newRequestId`, MSAL session-storage cache. **Changed through CR**: CR-F028-06 (optional `signal`).

**F-005 Record store**: `srih_setting` (one row, no schema change); records gateway reads as the user.

**F-006 Access model**: request steps, refusal logging, problem format, ring-fencing surface list (CR-F028-05), record page access on link open (AM-04).

**F-007 Document store**: documents gateway for document sources (through F-019). **Needed and missing**: the web app has no page that opens a document (**Observed**: no `/documents/` route in `apps/web/src`); F-019's `linkOf` builds `/documents/{driveId}/{itemId}` as F-024's route shape (DEC-F019-09). Story 2 scenario 5's "its link opens it through the hub" therefore cannot be shown for documents until F-024 (DEC-F028-06).

**F-008 Security monitoring**: `ai.query` event, `step` detail key, outbox. **No change.** Checked (plan feedback 1 item 4): `denied` plus `step=declined` does not feed a repeated-denial alert, because F-008's `repeated_denials` rule counts only events of type `access.denied` (**Observed** `mocks/sys-011-security-monitoring/rules/repeated-denials.ts:25`), and a declined entry is type `ai.query` with no `permissionTest` key. T-DECL-07 proves it and records the result.

**F-036 Pilot readiness** (not a dependency; the **proposed carrier** of seven-year retention for AI query entries, DEC-F028-07, security lead). F-036 also collects the real-timing, accessibility-audit and answer-sample evidence listed in `nfr-verification-plan.md`.

**F-009 Joiners, movers and leavers**: the mover set-up for T-FENCE-05.

**F-013 Record screens framework**: record page routes for source links; `startSystem()`; `served-contracts.ts` (CR-F028-07).

**F-014 Stakeholder register**: unverified marking (`srih_verified`) used by SB-06; register list used in T-MSG-02.

**F-043 Scenario engine**: fault switching; the probe's assistant door (CR-F028-05).

**F-003 / F-048 Generator**: `generate-pack.ts`, `derive-seeds.ts`, name screening, reconcile; pack version rule DEC-F017-14 and DEC-F028-01 (F-050 takes 2.9.0 first; F-028 takes the next free version at its rebase).

**F-051 Design system families** (not a dependency; a carrier): **P-04 / G2 condition 3**: keyword global search across interactions, commitments, issues, risks, stakeholders and positions (NFR-DAT-10) is proposed for F-051 (US6, the Ctrl-K command bar). F-051's spec must add it, or the product owner names another carrier at replanning. F-028 does not edit F-051's files; the coordinator carries the note into F-051's spec stage (G2 note).

**Later features that consume F-028**: F-029 (Microsoft 365 Copilot asking through CON-18) reuses the `declined` outcome and the configuration's topics; F-030 (briefings) reuses the pane's text-only rendering rule; F-034 adds the administration screen for the suggested questions and the AI spend cap; F-036 measures real timing and runs the independent WCAG audit.

**New shared modules named for later features**: `apps/web/src/features/ask/` (the only Ask pane; `ask-messages.ts` is the one list of assistant messages for screens); `assistant/hub-assistant.configuration.yaml` (the one statement of the agent's configuration); `contracts/ask-pane-bff.openapi.yaml`.

## Project Structure

### Documentation (this feature)

```text
specs/028-ask-in-plain-english/
├── plan.md                         # this file
├── research.md                     # Phase 0 (R-01 to R-18)
├── data-model.md                   # Phase 1
├── quickstart.md                   # Phase 1
├── contracts/
│   ├── ask-pane-bff.openapi.yaml           # new route: suggested questions
│   ├── ask-pane-ui.md                      # what the pane shows; roles, names, test ids
│   ├── assistant-configuration.schema.json # the configuration file's schema
│   └── declined-and-seed-changes.md        # exact deltas to F-019's four contract files
├── architecture/
│   ├── ADR-F028-01-declined-outcome.md
│   ├── ADR-F028-02-versioned-assistant-configuration.md
│   ├── ADR-F028-03-suggested-questions-route.md
│   ├── ADR-F028-04-ask-pane-memory-only.md
│   └── change-requests.md          # CR-F028-01 to CR-F028-08
├── connector-and-mock-changes.md   # D11 / D15 deltas for CON-11 and the assistant mock
├── threat-model.md                 # D04
├── privacy-assessment.md           # D12
├── ring-fencing-residency.md       # D14
├── nfr-verification-plan.md        # D05
├── test-strategy.md                # D07
├── cost-model.md                   # D13
└── checklists/spec-changes.md      # none at this stage
```

### Source Code (repository root)

```text
apps/web/src/features/ask/                 # NEW (FE-01)
  ├── AskPaneProvider.tsx                  # state, paneSession, resetAskPane(), abort (ADR-F028-04)
  ├── components/AskButton.tsx             # header, Teams bar, bottom bar control
  ├── components/AskPane.tsx               # the <aside> region, heading, close, layout by width
  ├── components/AskForm.tsx               # question box, Ask, input messages
  ├── components/SuggestedQuestions.tsx
  ├── components/ReplyView.tsx             # answer text as text, AiLabel, SourcesList, or a message
  ├── components/SourcesList.tsx
  ├── hooks/useAskQuestion.ts              # one question at a time; maps outcome/problem -> PaneReply
  ├── hooks/useReturnFocus.ts
  ├── api/ask-client.ts                    # askQuestion, getSuggestedQuestions on createBffClient
  ├── ask-messages.ts                      # MessageId -> fixed text (data-model §6)
  ├── ask-limits.ts                        # QUESTION_LIMIT = 2000 (F-019 DEC-F019-06)
  ├── assistant-presentation.ts            # ASSISTANT_PRESENTATION (name, icon)
  ├── ask-types.ts, suggested-types.ts     # generated (npm run generate:api-types)
  └── ask-pane.css                         # tokens only (FE-26)
apps/web/src/features/shell/components/Header.tsx, BottomBar.tsx; apps/web/src/features/shell/components/Shell.tsx; apps/web/src/app/App.tsx   # CR-F028-06
apps/web/src/shared/api/bff-client.ts                                  # CR-F028-06 (optional signal)
services/bff/src/assistant/suggested-questions-route.ts                 # NEW: GET /api/v1/assistant/suggested-questions
services/bff/src/assistant/answer-view.ts, ask-route.ts                 # CR-F028-01 (declined)
services/bff/src/server.ts                                              # CR-F028-07 (route table)
connectors/assistant/port.ts, reply-reader.ts                           # CR-F028-02
mocks/assistant/rules.ts, answers.ts, description.ts                    # CR-F028-03 (AST-12)
mocks/ring-fence-probe/door-registry.ts                                 # CR-F028-05
assistant/hub-assistant.configuration.yaml, assistant/CHANGELOG.md, assistant/README.md   # NEW (ADR-F028-02)
data/synthetic/plants/assistant-prompts.json                            # NEW: prompt templates only
data/synthetic/assistant-question-set.ts, assistant-answer-key.ts       # CR-F028-03, CR-F028-04 (kinds, SB-06..08)
data/synthetic/config/pack.json, data/synthetic/seeds/*                 # CR-F028-08 (new pack version, re-derived)
specs/019-assistant-connector-and-ai/contracts/*                        # CR-F028-01 to CR-F028-04 (deltas)
scripts/local-system/served-contracts.ts; package.json generate:api-types   # CR-F028-07
tests/security/ring-fencing-surfaces.ts                                 # CR-F028-05
tests/{unit,contract,integration,security}/ ; tests/e2e/ask-pane-*.spec.ts   # F-028 suites (test-strategy.md)
specs/028-ask-in-plain-english/sandbox-handoff.md                       # written at implement (FR-023)
```

**Structure decision**: extend F-019's modules in place through CRs; one new web feature folder; one new top-level `assistant/` folder for the configuration, which no product code reads (T-CONF-05). Product code never imports `mocks/` (existing dependency rule, **Observed** by F-019).

## Requirement-to-design map

| Requirement | Plan section / component | Verification (D07) |
|---|---|---|
| FR-001 | `AskButton` in header, Teams bar, bottom bar; `AskPane` layout (CR-F028-06) | T-PANE-01, T-LAYOUT-01 |
| FR-002 | `SuggestedQuestions`; `getSuggestedQuestions`; suggested-questions route; setting row (ADR-F028-03) | T-SUGG-01, T-SUGG-02, T-PANE-02 |
| FR-003 | `ask-client.ts` on `createBffClient`; F-019 ask route; request id echoed | T-TRACE-01, T-PANE-02 |
| FR-004 | `ReplyView`, `SourcesList`, `AiLabel`; answer only for `answered` with ≥ 1 source | T-PANE-03, T-PANE-04 |
| FR-005 | text-only rendering (R-04) | T-TEXT-01 |
| FR-006 | `ask-messages.ts`; `useAskQuestion` mapping (data-model §1, §6) | T-MSG-01, T-MSG-02, T-MSG-03 |
| FR-007 | four controls only (`ask-pane-ui.md` §2 invariant 4) | T-WRITE-01 |
| FR-008 | `AskPaneProvider` memory only; `resetAskPane`; abort; pane session (ADR-F028-04) | T-MEM-01, T-MEM-02 |
| FR-009 | working state; provider above page area; F-019 budget | T-PANE-06, T-SPEED-01 |
| FR-010 | pane shows the route's reply only; permission pack re-run | T-FENCE-01, T-FENCE-02 |
| FR-011 | F-019 source check and seed rules; on-screen sweep | T-FENCE-02 |
| FR-012 | F-019 document source check; `SourcesList` (DEC-F028-06 for opening) | T-FENCE-03 (a) |
| FR-013 | SB-06; configuration `recordFilter`; F-019 SCK-04 to SCK-06 | T-FENCE-03 (b), T-PACK-05, T-CONF-01 |
| FR-014 | `ask-pane` surface; probe `NOTHING_GIVEN` (CR-F028-05) | T-FENCE-04 |
| FR-015 | `declined` end to end (ADR-F028-01; CR-F028-01 to CR-F028-04); AST-12 | T-CTRD-01, T-DECL-01 to T-DECL-07 |
| FR-016 | decline prompts in the seed and the hand-off | T-HAND-06 (by a person) |
| FR-017 | same pane in `host=teams`; `ASSISTANT_PRESENTATION` | T-TEAMS-01, T-CONF-04 |
| FR-018 | configuration file, schema, changelog hash; no code reads it | T-CONF-01, T-CONF-03, T-CONF-05 |
| FR-019 | `knowledge` with `excludedColumns` ⊇ hidden columns; web search off | T-CONF-01, T-CONF-02 |
| FR-020 | `tools`, `actions`, `connectors` empty; three authored topics plus only the listed system topics, escalation and hand-off off; `modelGeneralKnowledge: false`; `model`; instructions | T-CONF-01; T-HAND-07 (by a person) |
| FR-021 | `dataMovement.crossRegion: false`; `featuresUsed`; CON-11 sandbox refusal unchanged | T-CONF-01; F-019 T-MODE-03 |
| FR-022 | `transcripts`; no hub store; declined entry seven-year rule (DEC-F028-07: proposed carrier F-036, not claimed satisfied) | T-CONF-01, T-MEM-01, T-DECL-03; T-HAND-08 (by a person) |
| FR-023 | `sandbox-handoff.md` at implement listing T-HAND-01 to T-HAND-08 | Review at G5 |
| FR-024 | generator kinds, templates, SB-07, setting row | T-PACK-01, T-PACK-02 |
| FR-025 | answer-key entries for every new item and F-028 test | T-AKEY-01, T-AKEY-02 |
| FR-026 | new pack version (DEC-F028-01); SB-08; byte-identical rebuild | T-PACK-03, T-PACK-04 |
| FR-027 | nothing built (no index, no keyword search); F-051 note | Review (no test; spec says none) |
| FR-028 | layout, keyboard, focus return, live region, tokens, wording | T-AXE-01, T-KBD-01, T-SR-01, T-LAYOUT-01, T-WORDS-01 |
| NFR-001 | as FR-009 | T-SPEED-01 |
| NFR-002 | as FR-028 | T-AXE-01 |
| NFR-003 | configuration; F-019 mode refusal | T-CONF-01; F-019 T-MODE-03 |
| NFR-004 | offline runs | T-OFF-01 |
| SC-001 to SC-013 | as `test-strategy.md` "Success criteria to tests" | same |

## Architecture views

Context and container views, trust boundaries, data flows and seven sequences (open the pane and suggestions; ask and see a reply; declined; sign-out with a question in flight; the Teams tab; configuration change and sandbox load; generator extension), each with its failure path: `docs/architecture/architecture.md`, section "13. F-028 Ask pane and assistant configuration" (added in this step), the §1 scope paragraph and the §3 processing-location rows.

## Integration decisions

**Source**: IA-01 matrix (`integration-architecture-standard.md` 2.7.0, `7b5197993ef7`); `integration-catalogue.yaml` 2.7.0.

| Touchpoint | Target | Connector | Pattern | IA-01 row(s) that decided it | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| Ask a question from the pane | SYS-009 | CON-11 | BFF + connector (F-019) | "hub access rules applied to the result"; "token audience other than the service"; "Sensitive or higher, or ring-fenced"; "target throttles" | Yes (F-019 `mocks/assistant`; AST-12 added) | Evo-Sim, by a person, after OI-03 | F-019 `assistant-bff.openapi.yaml` 1.2.0; vendor 1.2.0 | §13 S2, S3 |
| Read suggested questions | SYS-006 | CON-08 (F-005) | BFF + connector | "token audience other than the service" (Dataverse, not the BFF) | Yes (records mock) | Evo-Sim | `contracts/ask-pane-bff.openapi.yaml` | §13 S1 |
| Source checks (records, documents) | SYS-006, SYS-004 | CON-08, CON-05 | BFF + connector (F-019, unchanged) | "hub access rules applied" | Yes | Evo-Sim | F-005, F-007 | F-019 §12 S2 |
| AI query entry (incl. declined) | SYS-011 | CON-13 (F-008 outbox) | BFF + connector (unchanged) | "application-only permission" (F-008's service writer) | Yes | Evo-Sim | F-008 | §13 S3 |
| Hub shown as a Teams tab | SYS-003 | CON-04 (platform only) | No call: the tab hosts the web app; no hub data passes through Teams | — (no data exchanged) | Not needed | A person, real Teams client (roadmap F-010 H9) | F-010 | §13 S5 |
| Sign-in | SYS-001 | CON-01 (F-004) | existing MSAL sign-in | existing | Yes (identity mock) | Evo-Sim | F-004 | existing |

### Direct calls (NFR-INT-06)

None. The web app calls only the backend-for-frontend.

| Call | Service | Permission (delegated) | No secret needed? | No hub access rule needed on the result? | Register entry |
|---|---|---|---|---|---|
| — | — | — | — | — | — |

**Permissions**: no new Graph scope or other permission. `check_graph_scopes.py` is unaffected.

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| Ask pane (browser, Teams tab) | radar React SPA; LIC-007 hosting | question and answer text in memory only | the user's device; served from workstation now, UST Azure Australian region when F-011 hosts it | Yes |
| BFF suggested-questions route; ask route | radar backend runtime; LIC-007 | `general` (suggestions); as F-019 for asking | as `services/bff` | Yes |
| CON-11, assistant mock | F-019 rows | as F-019; synthetic in the mock | as F-019; loopback 3447 | Yes |
| SYS-009 Copilot Studio and models (sandbox, a person) | catalogue `residency: "<confirm in-region processing per feature (NFR-AI-01)>"` | general, general-personal, sensitive, restricted | **Not recorded** (F-019 OI-02) | Unknown: sandbox and live refused until recorded Australia |
| Platform transcripts (sandbox and live) | none yet **[Confirm]** (DEC-F028-09) | up to restricted | the client's environment, to record | Unknown until recorded |
| Access log, outbox, SYS-011 | F-006, F-008 | security | as those features | Yes (SYS-011 per F-008) |
| Configuration file, generator, seeds | repository; F-003 | none / synthetic | repository, workstation | Yes |
| Build-time content writer (coding agent) | WVR-002 | synthetic content only | outside Australia, outside the hub boundary | No; covered by WVR-002, no hub data (manifest decision 4) |

## Access design

**Source**: FR-010 to FR-014; FS-ACC-03 to FS-ACC-09; F-006; F-019.

- **Who may open and ask**: any signed-in user with a hub role; the BFF decides (F-019 route, unchanged). The pane hides nothing on its own judgement (FE-14).
- **As the user**: the question, every source check and the suggested-questions read use the user's identity; no service identity reads a business record.
- **Twice-checked**: the assistant trims; the hub re-checks every source; any failure withholds the whole answer (F-019).
- **What the pane shows**: an answer only for `answered` with ≥ 1 source; every other outcome, and any outcome the pane does not know, is shown as a fixed message (fail closed).
- **Hidden fields**: out of the assistant's knowledge (configuration, T-CONF-02); out of every reply (F-019); swept on screen (T-FENCE-02).
- **Declines**: the same words and body for every decline; no person or topic named.
- **Links**: the record page applies F-006 when a source is opened (P-03); no pre-check.
- **No kept reply**: memory only; reset at sign-out and when the pane is closed; no cache.
- **Transcripts (platform, sandbox and live)**: one reader role; interim, the reader also needs the scope and clearance of the record (DEC-F028-13, **[Confirm]**).

Detail: `ring-fencing-residency.md`.

## Threat model summary

Full model: `threat-model.md`. Top items:

| Threat | Control | Test |
|---|---|---|
| Answer text rendered as markup: a link, image or script made from it | Text only; only source links | T-TEXT-01 |
| A decline reveals that a named person exists or may be seen | Fixed message; body `{outcome, requestId}` only; AST-12 by kind | T-DECL-04 |
| Questions or answers left in browser storage or on screen for the next user of a device | Memory only; reset and abort at sign-out and when the pane is closed | T-MEM-01, T-MEM-02 |
| The page is framed by another site | F-010's `frame-ancestors` (Teams hosts only); the pane sends nothing to the host | T-TEAMS-01 (frame check); F-010 T-19 |
| An opinion arrives as a sourced answer (residual risk R-28-01) | Decline topic; model general knowledge off; **no hub control**; T-HAND-06 is a sandbox entry criterion | T-HAND-06 (by a person) |
| Configuration weakened (web search on, a tool added, a hidden column included) | Schema constants; hidden-column test; changelog hash; review | T-CONF-01 to T-CONF-03 |
| The real agent drifts from the file | Person's comparison before each sandbox run; certification checklist | T-HAND-07 (by a person) |
| The probe miscounts `declined` and passes while the pane leaks | `declined` = nothing given; pane surface has its own browser spec | T-FENCE-04 |
| A change request disguised as an opinion prompt | `srih.writeRefused` wins | T-DECL-02 |
| The pane sends page fields the user did not type | Body exactly `{question}` | T-PANE-02 |
| Platform transcripts kept too long or read too widely | Configuration states 90 days, one reader, reads logged; a person confirms the platform can | T-CONF-01; T-HAND-08 |

## Performance and reliability

| Budget or target | How it is met | How it is tested |
|---|---|---|
| NFR-PERF-05 **[Proposed]**: 30 s for 90% | F-019 budget 28,000 ms; the pane adds only rendering | T-SPEED-01 (79 questions once each; P-01) |
| SIM-MCK-14: 5-minute ready | The mock loads one larger seed | T-PACK-04 |
| Pane opening | One small read (suggestions), not blocking the box | T-PANE-01 |

| Dependency down | What still works | What the user is told |
|---|---|---|
| Assistant down, breaker open, or its 401/403 | Every record page, the register, search (Ctrl-K), dashboards | `MSG-AI-UNAVAILABLE` |
| Assistant slow | As above | `MSG-TIMED-OUT` after the budget; never a partial answer |
| Assistant throttled | As above | `MSG-BUSY` with the seconds |
| Malformed reply | As above | `MSG-BAD-DATA` |
| AI switched off | As above; nothing sent | `MSG-AI-OFF` |
| Setting store down when opening the pane | Asking still works | No suggestions shown (route 503 or empty list) |
| Records store, access log or outbox down during a question | Nothing shown | `MSG-HUB-UNAVAILABLE` |
| Session ended mid-question | — | `MSG-SIGNED-OUT`; the question is not kept or re-sent |
| Network lost | — | `MSG-NO-ANSWER` |

## Cost, run and support impact

- **Cost model (D13)**: build is engineering effort only (a person's time, not priced). Run cost in this build is **zero**: simulated mode uses no tenant and no licence, and CON-11 cannot leave simulated mode while no AI spend cap is in force (F-019 A-11). Three-year run cost attributable to F-028 in this build: **zero**, for that reason, shown apart from the run estimate. Copilot Studio usage (LIC-004, `held: to_confirm`) begins only when a person enables sandbox. The pilot quantities are **500 AI questions a month (pilot), 3,000 (year 1) and 10,000 (year 3)** (nfr-spec §3.1, **[Proposed]**), with the unit cost left as `<...>`; how a question converts to messages or credits is the cost owner's question (OI-05, DEC-F028-09). Transcript storage is LIC-003 / NFR-CAP-01, with its sizing also a question for the cost owner; the coding agent's cost for this feature is LIC-012, quantity open. Lines are split core and client-specific and tagged to FO-06. No new licence type. Detail: `cost-model.md`.
- **Proposed class** (finance confirms): build only; no run line until F-019 OI-05.
- **Cost owner**: `cost-owner` in `licence-consumption-register.yaml`.
- **Support and monitoring**: no new diagnostic beyond `suggested_questions_unreadable` (payload-free); the declined AI query entry in SYS-011 like every other; production monitoring is F-011's.
- **Rollback**: revert the feature's merge commit. This removes the pane, the route, the `declined` value and AST-12, the configuration folder, the generator extension and the CR edits together, restores pack `2.8.0` (or the base version at that time) and its seeds (then `npm run generate` to confirm), and restores the shell's reserved `ask` places. No tenant, store, cloud resource or schema changes; no data migration. Access-log entries with `aiOutcome=declined` written in a simulated run disappear with the run. A partial rollback (keeping the pack, removing the pane) is not supported: the seed, the answer key and the tests move together. F-029 and F-034, if built on F-028, would need reverting first.

## Decisions and waivers

Owners are roles; under WVR-001 the product owner holds the tech lead, architect, security lead and compliance owner roles until 2027-03-31. A decision that needs a person's later action keeps an owner and a gate and is not marked satisfied.

| ID | Summary | Owner | Gate | Status |
|---|---|---|---|---|
| Spec feedback 1; G2 conditions 1 to 4 | Q1 to Q5 accepted; Q6 interim option A; plan conditions | Coordinator under DLG-001 for the product owner | G2, 2026-12-06 | **Decided**; conditions applied ("G2 carry-ins") |
| ADR-F028-01 | `declined` outcome by `srih.declined` | Architect; security lead | G3 | Proposed |
| ADR-F028-02 | Versioned configuration file a person loads | Architect; product owner (wording) | G3 | Proposed |
| ADR-F028-03 | Suggested-questions route over a setting | Architect | G3 | Proposed |
| ADR-F028-04 | Non-modal pane, memory only, reset at sign-out | Architect; tech lead | G3 | Proposed |
| CR-F028-01 to CR-F028-08 | Additive changes to F-003, F-004, F-006, F-010, F-013, F-019, F-043, F-048 artefacts | Architect (G3); each owner accepts at G5 | G3, G5 | Proposed |
| DEC-F028-01 | Pack version: **F-050 merges next and takes 2.9.0** (coordinator decision for every feature in flight). **F-028 takes the next free version at its rebase: 2.10.0 if F-050 has merged**, otherwise the next minor after the base (A-05; **Observed** 2.8.0 on this branch today). The first generator task re-reads the base `pack.json` version and takes the next free minor; T-PACK-04 reads the base version and does not hard-code the new one. The plan's documents say "the new pack version" for that reason | Coordinator under DLG-001 | Before implement; G5 | **Decided** (coordinator, plan feedback 1) |
| DEC-F028-02 | Four test users unchanged (A-02) | Tech lead | G3 | Proposed |
| DEC-F028-03 | New items: 5 off-topic, 6 opinion (5 in pack incl. the hidden-person pair member and the FILTER-013 person; 1 not in pack), 1 person-fact, 1 unverified-stakeholder, 1 rendering plant; 79 questions | Product owner | G3 | Proposed (meets Q4 minimums) |
| DEC-F028-04 | Suggested questions changed by the generator (simulated) or by a person on the setting table (client), until F-034; no change route (**Observed**: F-006's `PUT` takes only access keys) | Product owner | G3 | Proposed |
| DEC-F028-05 | **Closing the pane clears the exchanges** (`resetAskPane()`, as sign-out does): the stricter reading of FR-008 "only on screen in the open window". Replaces the first draft's assumption A-T2 (keep until reload). Changing page does not close the pane | Coordinator under DLG-001 (plan feedback 1 item 1) | G3 | **Decided** |
| DEC-F028-06 | Document sources: listed and hidden correctly here; their links point to F-024's route shape (F-019 DEC-F019-09). The web app has no document page (**Observed**), so "opens it through the hub" for documents is verified when F-024 merges; Story 2 scenario 5 is **partly** met here | Product owner | G3; F-024 | **Open** (carried to F-024 at replanning) |
| DEC-F028-07 | NFR-AI-13's seven-year rule for AI query entries (the declined one included) is not enforced by any merged feature (**Observed**); F-028 writes the entry and does not build retention. **Proposed carrier: F-036**, owned by the security lead (plan feedback 1 item 2); F-036's spec must take the rule on, or the product owner names another carrier at replanning. Until then the seven-year entry is **not claimed satisfied** anywhere in F-028's documents. **Reviewer note:** `features.yml` titles F-036 "Pilot readiness" (collecting go-live evidence), not audit; it is named here as the coordinator directed, and the reviewer may prefer a different carrier | Security lead; compliance owner | F-036's spec at replanning; G7 at the latest | **Open** (carrier proposed) |
| DEC-F028-08 | Contract lint not run (Spectral not installed) and new contract files not parsed by a tool at plan (permission not granted). GTE-ARCH-03 **not** marked passed; the first implement task parses and validates every new and changed contract file and the `x-data-class` rule (T-CTRD-02); a person runs the lint | Tech lead | First implement task (parse); G5 (lint) | **Open** |
| DEC-F028-09 | **[Confirm]** vendor facts: a Copilot Studio topic can send a named event activity to a conversation client (`srih.declined`); **the vendor's name for turning off the model's general knowledge (`knowledge.modelGeneralKnowledge`), the model choices offered and which are Microsoft-hosted and processed in Australia (`model`), the platform's system topics and how escalation is turned off (`systemTopics`)**; where transcripts are kept, how 90 days is set, and whether reads can be limited to one role and logged; the agent export format; the setting used for each configuration field | Architect (a person confirms); compliance owner for transcripts | Before the first sandbox run | **Open** |
| DEC-F028-10 | Tasks stage: 40 tasks or fewer (coordinator's cap, as `features.yml` F-051 records); no task edits `spec.md` after G3 (wording changes go to `implementation-notes.md` for G5) | Product owner | G4 | Proposed (assumption, as F-019 DEC-F019-14) |
| DEC-F028-11 | Message wording of `data-model.md` §6 (Year 8, says what happened and what to do next) | Product owner | G3; reviewed at G5 | Proposed |
| DEC-F028-12 | One decline message for off-topic and opinion declines (ADR-F028-01) | Product owner | G3 | Proposed |
| DEC-F028-13 | **[Confirm]** Does the transcript reader's scope and clearance apply to the text? **Interim (stricter): the reader also needs the scope and clearance of the record the text is about**, on top of the one reader role. Transcripts are a surface in D14 §1 (E09-28-05) | Compliance owner | Before the first sandbox run | **Open** (interim default applied) |
| DEC-F028-14 | Allowed platform system topics: the closed list in the schema; escalation and hand-off to a person off (E09-28-08). The platform's names are [Confirm] (DEC-F028-09) | Architect | G3; names before the first sandbox run | Proposed |
| P-01 | 90% within 30 s measured from the pane over the seeded set | Tech lead | G3 | Proposed (confirmed by approving G3) |
| P-02 | One question at a time | Product owner | G3 | Proposed (confirmed by approving G3) |
| P-03 | No source re-check on click; X7 not built | Product owner | G3 | Proposed (confirmed by approving G3) |
| OI-01 / P-04 / G2 condition 3 | NFR-DAT-10 against D7: interim option A here; keyword global search proposed for F-051, whose spec must add it, or the product owner names another carrier at replanning; G02 report (`review/G02-NFR-DAT-10-vs-D7.md`) decided by the product owner with the architect | Product owner; architect | Replanning; G02 report before G5 | **Open** |
| OI-02 | Security lead confirms "not found as the user = access failure" (F-019 DEC-F019-05, with E09-08) before F-028 reuses it | Security lead | Before G5 | **Open** |
| OI-03 | Sandbox evidence waits for F-019's on-behalf-of token source, OI-01, OI-02 and OI-05 | Product owner; security lead; cost owner | Before any sandbox run | **Open** |
| OI-04 to OI-08, OI-10 | As spec | As spec | As spec | **Open** |
| OI-09 | "Declined" needs an ADR and a G3 CR | Tech lead; architect | G3 | **Addressed** by ADR-F028-01 and CR-F028-01 to CR-F028-05; approval is G3's |
| E-reviews | E02, E03 (0 blocking), E04 (0 critical, 0 high, 2 medium, 3 low), E07 (0 findings; manifest diff empty), E09 (0 high, 5 medium, 4 low), E12 (0 high, 2 medium, 2 low, 1 advisory), E14 (1 high, 2 medium, 2 low): run by an independent reviewer on 6 Dec 2026 and saved in `governance/packs/028-ask-in-plain-english/reviews/`. **Every finding is applied in this version** (plan feedback 1); a builder does not arrange its own re-review | Coordinator (a builder does not arrange its own review) | Before G3 approval | **Run; findings applied** |
| NFR-AI-11, NFR-AI-12 / MS-29 | AI approvals (before Production; whether this counts as a new AI feature) | Product owner; client | G7 | **Open**, flagged |
| WVR-001 | Single approver (to 2027-03-31) | — | — | In force |
| WVR-002 | Build-time writing of synthetic content by the coding agent | — | — | In force |

No new waiver is requested.

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| `apps/web/src/features/ask/` (pane, provider, client, messages) | FR-001 to FR-009, FR-017, FR-028 | None: the pane is the feature |
| `AskPaneProvider` above the page area | FR-009 (reply after moving page), FR-008 | State in the pane component (lost on page change); storage (forbidden) |
| Pane session number with abort | FR-008, Story 1 sc. 10 | Abort only (a reply parsed during sign-out would land) |
| `declined` outcome and `srih.declined` | FR-015 | Text matching (fragile, leaks wording); reusing `write_refused` (wrong message) |
| AST-12 | FR-015, FR-016 (simulated) | None: the mock must copy the configured agent |
| Suggested-questions route | FR-002, Q5 | Hard-coded list (P16); admin settings route widened (exposes access rules) |
| Configuration file, schema, changelog | FR-018 to FR-022 | Prose (not checkable); vendor export (format unconfirmed, no tenant) |
| Five question kinds, SB-06 to SB-08, templates file | FR-024 to FR-026 | Hand-written fixtures (forbidden) |
| Optional `signal` on `createBffClient` | FR-008 | A second hand-written client (two token paths) |

Not added: a package, a global store, a chat history, a cache, an index or keyword search (FR-027), a Teams library or bot, a document page (F-024), an administration screen (F-034), a change route for the suggestions. No layer without a requirement remains.

## Complexity Tracking

No constitution violation; nothing to justify.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/028-ask-in-plain-english/spec.md` | G2-approved | `bd225cda44ea` |
| `specs/028-ask-in-plain-english/clarifications-pending.md` | 2026-12-06 | `92dbcec795e1` |
| `specs/028-ask-in-plain-english/review/spec-feedback-1.md` | 2026-12-06 | `1a436aa1583b` |
| `specs/028-ask-in-plain-english/review/G02-NFR-DAT-10-vs-D7.md` | draft | `11cad7739d68` |
| `specs/028-ask-in-plain-english/reviews/spec-review.md` | pass 2 | `4ea924d22c1d` |
| `governance/approvals/028-ask-in-plain-english/G2.yaml` | 2026-12-06 | `bd7740df8612` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `docs/architecture/architecture.md` | before this change | `5cc65385e32f` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/business-intent.md` | 1.0 | `4062d4989d2c` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/design-reference.md` | draft, 30 Nov 2026 | `52f9b07ea5d1` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/frontend-standard.md` | 2.7.0 | `b8e12203c5c5` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/licence-consumption-register.yaml` | Unversioned | `edae012c8463` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `d3ee08d550c9` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `specs/019-assistant-connector-and-ai/plan.md` | merged F-019 | `725d56f7d3f8` |
| `specs/019-assistant-connector-and-ai/data-model.md` | merged F-019 | `59022240896d` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-bff.openapi.yaml` | 1.1.0 | `1433c853b74f` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-copilot-studio.openapi.yaml` | 1.1.0 | `d7fc0beaae6e` |
| `specs/019-assistant-connector-and-ai/connector-specification.md` | merged F-019 | `fb18afe84423` |
| `specs/019-assistant-connector-and-ai/sandbox-handoff.md` | merged F-019 | `9973017340e6` |
| `docs/roadmap.md` | after R-F-019 | `a57396ba58d8` |
| `features.yml` | draft backlog | `11669a7267aa` |
| `package.json` (observed only) | merged | `e9a3aba2c4b2` |
| `data/synthetic/assistant-question-set.ts` (observed only) | pack 2.8.0 | `ab28a5d603f0` |
| `apps/web/src/features/shell/components/Header.tsx` (observed only) | merged F-010 | `10e1456e5074` |
| `apps/web/src/features/shell/components/BottomBar.tsx` (observed only) | merged F-010 | `5716740f2303` |
