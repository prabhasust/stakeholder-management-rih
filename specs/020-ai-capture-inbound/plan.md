# Implementation Plan: AI capture (inbound)

**Branch**: `sdd/F-020` | **Date**: 2026-12-10 | **Spec**: [spec.md](./spec.md) (approved at G2, `governance/approvals/020-ai-capture-inbound/G2.yaml`, sha256 `de765e2b253d`; changed at this stage only for the two wording items the G2 note carries to the plan and one edge case this plan's design needs, each listed in `checklists/spec-changes.md` for re-approval at G3)

**Input**: Feature specification `specs/020-ai-capture-inbound/spec.md`. Depends on: F-018, F-019 (`features.yml`); also builds on merged F-003, F-005, F-006, F-008, F-013, F-016, F-017, F-021, F-043, F-051 (spec A-01; F-021 is not in `depends_on`, spec OI-02).

**Labels**: **Source** (baseline or approved artefact, with ID), **Decision** (a person's, with owner and date), **Proposal** (this plan's; approving G3 confirms the ones marked so), **Assumption**, **Observed** (checked in this checkout on 2026-12-10), **[Confirm]** (a vendor fact a person checks before the first sandbox run). Every choice is a named decision `DEC-F020-nn` with an owner and a gate (§ "Decisions and waivers"); none undecided is marked satisfied. States, outcomes, field names and limits are defined once, in `data-model.md` §1, and spelled the same everywhere.

## Summary

**Source**: FS-AIC-01 to FS-AIC-05, FS-ROL-03, FS-AIG-01 to FS-AIG-06 @ FS v1.5; spec FR-001 to FR-039, NFR-001 to NFR-004. F-018 built the capture review with no AI; F-020 adds the AI part of the same review. For each email or meeting capture item the user opens for the first time, the backend asks the assistant once, as the user, through a new CON-11 operation, checks every proposed value as the user, and keeps it as an "AI suggested" value until the person accepts, edits or rejects it. Nothing proposed is saved or used before confirm. F-020 adds:

1. a **proposal door** `POST /api/v1/capture/items/{id}/proposal` (`requestCaptureProposal`), called by the review after it has loaded (the review never waits, ADR-F020-02); the proposal is stored as **one AI Suggestion log row per value** (ADR-F020-01), with one small new column `aiProposal` on the capture item for the request's state;
2. the **CON-11 operation `proposeCaptureFields`** and its mock answers, through a change request on F-019 (ADR-F020-03, CR-F020-02);
3. the **checks before showing** (PC-01 to PC-09, `data-model.md` §6), using F-006's one access decision;
4. the **confirm extension**: F-018's confirm takes an `ai` part; the server decides each outcome and role source; accepted draft commitments are created through F-021's rules, and log outcomes are recorded, in an idempotent second phase (ADR-F020-04), finished by a new door `finishCaptureFollowUps`;
5. the **sentiment gate**: sentiment Off by default; Suggest only in a simulation environment, where the administrator records the sign-off; outside simulation, Suggest is refused in this build whatever is entered, until DEC-F020-16 is closed and a later feature defines the sign-off record (data-model SM-02);
6. the **AI parts of the review screen** (design-system §12.3), pictured in 13 states;
7. the **AI capture cases** in the synthetic pack (pack 2.16.0 → 2.17.0), their answer key, the mock's scripted proposals and a scoring run.

## G2 carry-ins (first step of this stage)

The G2 approval note (`G2.yaml`, 2026-12-10) carries three items to the plan:

1. **Story 7 sc. 4 stale words.** "(unless Q2 approves the note text)" is replaced by "(no note text is sent: Q2, option C)". `checklists/spec-changes.md` row 1.
2. **Q2 baseline change request.** `clarifications-pending.md` Q2 option C now says the baseline change request for FS-AIC-01's pasted note source is the product owner's to raise later, if wanted; nothing is raised by this plan. `checklists/spec-changes.md` row 2. Spec OI-08 is not added: the product owner keeps the choice.
3. **The E09 AI-safety assessment under WVR-002 is due at the plan gate.** The plan provides its inputs (`threat-model.md` OWASP LLM rows; `privacy-assessment.md`); the coordinator runs E09 (and E12 for the CON-11 change) on this plan before approving G3, as for F-019 (row "E09, E12" in "Decisions and waivers").

**Also from `review/impact.md`**: Q4 overrides F-019 FR-019's default of Suggest for sentiment only: listed as CR-F020-02 (b). Q2: no catalogue or F-019 FR-015 change is needed, and the new CON-11 operation covers email and meeting content only. Q1: the Constitution Check records P8 as read per the product owner's decision of 10 Dec 2026.

## Technical Context

**Language/Version**: TypeScript 5.9.3 (strict) on Node.js 24.18.0, npm 11.16.0 (**Observed** `package.json` `engines`, `.nvmrc`).

**Primary Dependencies**: existing pins only (**Observed** `package.json`): React and react-dom 19.3.1, Vite 7.3.8, `@azure/msal-browser` 5.30.0, `@azure/msal-react` 5.8.3, tsx 4.20.6, Vitest 4.0.15, `@playwright/test` 1.65.1, `@axe-core/playwright` 4.14.1, ESLint 9.39.1, dependency-cruiser 18.9.0, openapi-typescript 7.13.0, `ajv` 8.17.1, `ajv-formats` 3.0.1, `yaml` 2.8.0; `node:https` and `node:crypto` (uuid v5 by F-019's `documentLogIdOf` pattern). **F-020 adds no package.**

**Storage**: Dataverse (SYS-006) through CON-08 only: the AI Suggestion log (`srih_aisuggestion`, F-005; no schema change except `parentTables`), one new optional column `aiProposal` on `srih_captureitem` and three optional sign-off columns on `srih_aifieldmode` (CR-F020-01). No source text, prompt or reply is kept by any hub component beyond the stored proposal (FR-018). In-process locks only (F-018's one-process limit, DEC-F018-08).

**Testing**: Vitest unit, contract, integration and security suites under `tests/`; the started system through `startSystem()` (F-013 `tests/helpers/started-system.ts`) for every door and the mock (P10, served when started); contract tests validate every mock reply and every backend reply against the contract files (undeclared properties refused); Playwright and axe for the screen and its pictures (P21; full browser runs under WVR-E2E-01 at the G5 round). Expected values come from `ai-capture-answer-key.json` and every answer-key test counts the cases it ran and fails at zero (P10). Detail: `test-strategy.md`.

**Target Platform**: developer workstation and CI runner (simulated mode). Sandbox is run by a person, and only after F-019's sandbox conditions and spec OI-03, OI-04 are closed (FR-031).

**Project Type**: web application change (React screen parts), backend-for-frontend doors and domain module, a connector operation and its mock behaviour, a build-time generator extension.

**Performance Goals**: review page within 3 s for 95% of requests without waiting for the proposal (NFR-PERF-02; quick check only, WVR-PERF-01); proposal within CON-11's 28,000 ms budget (no approved target, spec A-03).

**Constraints**: synthetic data only; the user's delegated identity on every read, every assistant call and every business-record write; the log writer is a listed service identity (DEC-F020-02); no note text, attachment or hub record sent to SYS-009; no live mode; ≤ 52 log rows per proposal; body sent ≤ 32,000 characters; change sets ≤ 60 writes.

**Scale/Scope**: 7 AI fields; ≤ 52 values a proposal; Local pack: ≥ 80 hard cases and 15 traps reachable as capture items, plus the cases of FR-037 (`data-model.md` §10.2); 13 screen states × 2 viewports (+ 4 theme pictures).

**Commands** (all existing, **Observed** in `package.json` and F-021's plan; F-020 adds one script, `score:ai-capture`):

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Test (all suites) | `npm test` |
| Security scan | `npx vitest run tests/security/foundation-scan.test.ts` and `gitleaks detect --source . --config .gitleaks.toml --no-banner` (reported `not run` with the reason if gitleaks is absent), plus `npm test -- tests/security/ai-capture-` |
| Generate pack, seeds, answer keys | `npm run generate` |
| Validate and reconcile the pack | `npm run validate`, `npm run reconcile` |
| Regenerate API types | `npm run generate:api-types` (gains `ai-capture-bff.openapi.yaml`) |
| Start everything (simulated) | `npm run start:local` |
| Ring-fence probe | `npm run probe` |
| Score proposals against the answer key (new) | `npm run score:ai-capture` (`tsx scripts/score-ai-capture.ts`) |
| Browser tests and pictures | `npm run test:e2e` |
| Residency check | `python3 governance/scripts/check_residency.py` |
| Graph scope check | `python3 governance/scripts/check_graph_scopes.py` |

## Constitution Check

*Gate before Phase 0; re-checked after Phase 1.* Every principle of `.specify/memory/constitution.md` 1.6.0, mapped to its control in `governance/gates/gate-catalogue.yaml` 2.7.0 and to where the evidence is. Where the catalogue has no control, that is stated.

| Principle | Control(s) | How the plan meets it | Evidence | Status |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01 (G2), GTE-SPEC-02 (G4) | Every FR, NFR and SC maps to a design element and a named test | "Requirement-to-design map"; `test-strategy.md` | PASS at G3; GTE-SPEC-02 checked at G4 |
| P2 Readable by the pair | GTE-READ-01 (G5) | One module per concern (§ Project Structure); rule ids PC, AC, SM, RS-24 in code and tests; one identifier list (`data-model.md` §1) | Project Structure; data-model | PASS at plan; confirmed at G5 |
| P3 Simplest approved solution (reuse rule) | No catalogue control | **Reused**: F-018 review, confirm, dismiss, locks, `plainTextOf`, mail and calendar gateways, session tick; F-019 CON-11 (identity, retry, breaker, filter, modes), assistant mock and fault modes, `AI_ENABLED_FIELDS`, AI switch, field-mode routes, `writeAiQueryEntry`; F-006 `readOne`, `decideAction`, `mayOwnRecord`, logging steps; F-021 commitment rules (exported, CR-F020-05); F-005 `srih_aisuggestion`, `srih_aifieldmode`; F-013 `AiLabel`, `AiUnavailableState`; F-051 `Callout`, `StatusPill`, `Chip`; F-008 `ai.query`. **Defined for the first time**: the proposal view states (`data-model.md` §1.3), the five new `aiOutcome` values (§1.4), checks PC-01 to PC-09, confirm rules AC-01 to AC-07, sentiment rules SM-01 to SM-05, records rule RS-24, the CON-11 operation and AST-13, `HighlightedText`, `ValueDecision`. **Changed through CRs**: CR-F020-01 to CR-F020-08. No new package; no second connector, table or field list | "Simplicity check"; `architecture/change-requests.md` | PASS (reviewed by E06) |
| P4 Deliberate boundaries | GTE-ARCH-01 (G3), GTE-INT-05 (G3) | Web app → BFF → CON-11 / CON-02 / CON-03 / CON-08; no direct call; vendor names only in `connectors/assistant/` | "Integration decisions"; architecture §20 | PASS |
| P5 Contracts before implementation | GTE-ARCH-03 (G3) | BFF doors and shapes, port delta, vendor value schema, seed and answer-key schemas, UI contract written before code | `contracts/` | **NOT RUN (contract lint)**: Spectral is not installed in this checkout and fetching it was not attempted in this session; the files were not parsed by a tool. P5 is **not** marked passed. DEC-F020-17: the first implement task (T-CTR-01), before any door is built, parses and lints all five machine-readable contracts and checks `x-data-class` on every scalar (E12-05); the coordinator accepted the deferral (feedback 1, E12-01); a person runs `npx --yes @stoplight/spectral-cli@6.17.1 lint` with `.spectral.yaml` (tech lead, by G5) |
| P6 Identity and security by default | GTE-SEC-03 (G3); GTE-SEC-01, GTE-SEC-02, GTE-SEC-04 (G5) | GTE-SEC-03: `threat-model.md` covers each trust boundary, the AI assistant (OWASP LLM rows) and the capture flows. Every read, assistant call and business-record write as the signed-in user; no request without a user (FR-002). **Service identity use listed**: (1) F-006's access-log writer and F-008's outbox writer (existing, create-only) for the AI query entry; (2) **new**: `ai-suggestion-log-writer` on `srih_aisuggestion` only, refused to user tokens, **create plus one outcome update** (RS-24). (2) departs from P6's "create-only" | `threat-model.md`; ADR-F020-05; `WVR-F020-01-draft.md` | **Decided, with conditions**: DEC-F020-02 decided (option 1 of ADR-F020-05) by the product owner as security lead and owner of P6, 10 Dec 2026, about 11:50; waiver WVR-F020-01 is filed by the product owner under `governance/decisions/` (not by the agent, so the waiver is **not yet in force** until filed). Compensating controls: RS-24b target only from the same confirm (T-LOG-10); every refused write raises an F-008 security event (T-LOG-11); T-SBX-03 a precondition before the first sandbox use (T-MODE-01); OI-08 (row cannot be corrected, no delete, with PA-02) before sandbox. GTE-SEC-03: evidence ready for the security lead |
| P7 One access rule on every surface | GTE-RF-01 (G5) | Every proposed value checked as the user with F-006's one decision before it is shown, and again at every view (PC-01); hidden and missing answered alike; rows owner-only through their parent; no kept reply (every call decided again); fail closed (missing switch = off; missing sentiment row = off) | `ring-fencing-residency.md`; T-CHK-*, T-RFP-01, T-CAN-01 | **Condition**: simulated early warning only (P18); real evidence from the sandbox suite (F-036) |
| P8 Privacy and accountable AI | GTE-PRV-01 (G3), GTE-RF-01, GTE-INT-06 | **Read per the product owner's decision of 10 Dec 2026 (Q1, option A)**: P8's "AI uses approved hub records only" governs what AI draws on as knowledge; the capture item is the input the user chose to have structured, and every value is checked against confirmed records the user may open (PC-01). Every value labelled and linked to its source (FR-007, FR-009); nothing saved, sent or used before a person decides (FR-011, FR-012); Auto refused | `privacy-assessment.md` (D12); E09 (coordinator, before G3) | PASS for G3 evidence; the compliance owner decides (REG-003, REG-004 candidates). E09 run by the coordinator on 10 Dec 2026: passed with conditions, applied (feedback 1); it runs again at G5 on the instruction file content |
| P9 Data stays in Australia | GTE-RES-01 (G3) | Every component's location recorded; CON-11 refuses sandbox and live until SYS-009 is recorded Australia and cross-region movement off (F-019 conditions, FR-031); mock on loopback | "Processing location" | **Condition**: SYS-009 residency placeholder (spec OI-04) |
| P10 Test first, synthetic data, served when started | GTE-SPEC-02, GTE-DATA-01, GTE-ARCH-03, GTE-TEST-01 | Every test fails before its code; pack extended by script only; both doors reached through `startSystem()` and the probe; answer-key tests count their cases | `test-strategy.md` | PASS at plan; GTE-TEST-01 parity job `not_built` (F-019) |
| P11 Resilience and clear failure | No catalogue control | Capture works with AI off, a field off, or the assistant failing (FR-024); second phase retried from the session tick without loss (ADR-F020-04) | "Performance and reliability" | PASS |
| P12 Performance within budget | GTE-PERF-01 (G6) | NFR-PERF-02 quick check: the review does not wait (WVR-PERF-01); no proposal target exists (A-03) | `nfr-verification-plan.md` | **Condition**: full pass at F-036 (WVR-PERF-01) |
| P13 Accessibility | GTE-A11Y-01 (G6) | Keyboard path for every decision, visible focus, "AI suggested" read by screen readers, never colour alone | `contracts/ai-capture-screens-ui.md`; T-SCR-02 | PASS at plan; axe and keyboard evidence at G5/G6 |
| P14 Cost is a design input; meter and cap AI spend | GTE-COST-01 (G3) | Cost model; one assistant call per item first opened; zero run cost in simulated mode; sandbox and live refused while no cap is in force (F-019 `CON11_SPEND_CAP_IN_FORCE`, FR-031) | `cost-model.md` | **Condition**: the cap's carrier is F-034 (spec OI-03; product owner, cost owner) |
| P15 Approved technology only | GTE-ARCH-04 (G3) | Copilot Studio (adopt, radar); no new package | ADR-F020-03 | PASS |
| P16 Client-neutral core | GTE-ARCH-02 (G3) | Field modes, the switch and the sign-off are settings; the AI field list is product-wide; the instruction file holds no client names | data-model §8, §11 | PASS |
| P17 Architecture artefacts current | No catalogue control | `docs/architecture/architecture.md` gains §20 (F-020): context and container deltas, trust boundaries, data flows and seven text sequences, each with its failure path; processing-location rows | `docs/architecture/architecture.md` §20 | PASS |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | CON-11's new operation and its mock behaviour are built together, mock first; never imported by product code; live refused; AI evidence only from the sandbox suite (FR-039) | `connector-specification-update.md` (D11 delta); E12 (coordinator, before G3) | PASS for simulated scope. E12 run by the coordinator on 10 Dec 2026: passed with conditions, applied (feedback 1) |
| P19 Nothing leaves on its own | GTE-INT-04 (G6) | Proposals go only to their owner's review; CON-11 reaches only SYS-009; nothing in a reply is sent or acted on | Integration decisions; T-OUT-01 | PASS |
| P20 Authoritative records in approved homes | GTE-ARCH-02 | Proposal and log in Dataverse; no hub copy of source text (spans only) | data-model §3 | PASS |
| P21 A screen is built when it is seen | No catalogue control (review-only) | 13 named states, 2 viewports, light theme, plus AIC-02 and AIC-06 in dark and contrast; pictures from `npm run start:local`; side-by-side with §12.3 before G5 | `contracts/ai-capture-screens-ui.md` §4 | PASS at plan; pictures at G5 |

**Post-design re-check**: no breach is passed silently. **Conditions**: P6 (WVR-F020-01 to be filed by the product owner; T-SBX-03 and OI-08 before sandbox), P7 (simulated early warning), P9 (SYS-009 residency), P12 (full speed pass at F-036), P14 (cap carrier). **Not run**: P5 contract lint (DEC-F020-17), deferral accepted by the coordinator. E09 and E12 were run by the coordinator on 10 Dec 2026 (passed with conditions, applied here); E09 runs again at G5. One standard deviation for the architect: IA-07 (ADR-F020-02).

## Cross-feature dependencies

**F-018 Capture (depends_on).** Consumed: the capture doors and their conventions (`capture-bff.openapi.yaml` 1.0.0), `openCaptureItem`, `confirmCaptureItem`, `dismissCaptureItem`, `item-review.ts`, `confirm-capture.ts`, `dismiss-capture.ts` (`EMPTIED_VALUES`), `item-source.ts` (`plainTextOf`, `emailSource`, `meetingOriginal`), `capture-locks.ts`, `capture-logging.ts`, `fit-to-column.ts` (`cutAsWritten`), the opt-in decision (R1), `calendar-matching-switch.ts` (matching **off**, DEC-F018-27: meeting proposals are proved in simulated tests with matching on, spec A-02), the session tick, the web capture feature (`CaptureReview`, `ReviewForm`, `PeopleSection`, `review-values.tsx`), the capture answer key and plan (`CAP-C01` to `CAP-C36`). **Needed and missing**: room in `proposedSummaryAndFields` (none guaranteed: new column, CR-F020-01); an `ai` part on confirm, closing the log at dismissal, and the tick step (CR-F020-03).

**F-019 Assistant connector and AI controls (depends_on).** Consumed: `connectors/assistant/` (`AssistantPort`, `AssistantCallContext`, settings and sandbox conditions, `mapping.ts` `loadVendorContract`, `reply-reader.ts` drop rule, `vendor-errors.ts`), `mocks/assistant/` (fault modes, field log, `fieldLog(runId)`), `AI_ENABLED_FIELDS`, `readAiSwitch`, `readAiFieldModeRoute`, `changeAiFieldModeRoute`, `writeAiQueryEntry`, `AiOutcome`, the `sys-009` seed and its generator, `startSimulatedAssistantMock`. **Needed and missing**: a capture operation (the port is closed, **Observed** `port.ts:59`), mock answers for capture sources, the sentiment default Off, the sign-off on a mode change and the new outcome values: all CR-F020-02.

**F-021 Commitments (not in depends_on; spec OI-02).** Consumed: the create rules of `createCommitmentDoor` (title, madeBy, owner rule `mayOwnRecord`, source interaction, people, create decision, history row). **Needed and missing**: one exported function so F-020 uses the rules, not a copy (CR-F020-05). No draft status exists (**Observed**), so drafts stay inside the proposal (P-05).

**F-016 Interaction history.** `confirmedInteractionWrites`; **needed**: a role source per link and sentiment from the capture caller (CR-F020-04).

**F-005 Record store.** `srih_aisuggestion`, `srih_aifieldmode`, CON-08 change sets (≤ 60), `by-target-field`; **needed**: CR-F020-01.

**F-006 Access model.** `readOne`, `decideAction`, `mayOwnRecord`, `logReturnedRows`, `loggedAsOneRead` (column-secured reads), refusal logging, problem format, ring-fencing pack (CR-F020-06).

**F-008 Security monitoring.** `ai.query` event, `enqueueSecurityEvent`; nothing missing.

**F-003 / F-048 Synthetic pack.** Generator, `test-plants.ts` (hard cases and traps), `capture-answer-key.ts`, reconcile; **extended** by CR-F020-08.

**F-013 / F-051 / F-050 / F-052.** `AiLabel`, `AiUnavailableState` (CR-F020-07), `Callout`, `StatusPill`, `Chip`, `Stepper`, `ActionBar`; the start path; tokens and themes.

**F-043 Scenario engine.** Fault switching (`PUT /v1/mock-runs/{runId}/fault`) and the door registry (proposal door).

**F-017 Outlook connectors.** `readSavedMessage`, `readEvent` through F-018's gateways; nothing missing.

**Later features that consume F-020**: F-034 builds the reading surface for the AI Suggestion log (FS-ADM-03, FR-017) and is the AI spend cap's proposed carrier (OI-03); F-033 reuses `requestCaptureProposal`'s pattern for sessions and OneNote (FS-KCS-02); F-036 runs the sandbox scoring and the go-live privacy sign-off (FS-AIC-05).

**New shared modules named for later features**: `services/bff/src/capture/ai/` (proposal, checks, confirm part, follow-ups, log writer); `connectors/assistant/capture-proposal-reader.ts`; `apps/web/src/shared/theme-components/HighlightedText.tsx`; `data/synthetic/ai-capture-cases.ts`.

## Project Structure

### Documentation (this feature)

```text
specs/020-ai-capture-inbound/
├── plan.md                       # this file
├── research.md                   # Phase 0
├── data-model.md                 # Phase 1: the one list of identifiers (§1)
├── quickstart.md                 # Phase 1
├── contracts/
│   ├── ai-capture-bff.openapi.yaml            # two doors; ConfirmAiPart, PrivacySignOff
│   ├── assistant-capture-proposal-port.md     # CON-11 port 1.3.0 delta
│   ├── assistant-capture-proposal.schema.json # vendor event values (x-data-class)
│   ├── ai-capture-seed.schema.json            # sys-009 captureProposals
│   ├── ai-capture-answer-key.schema.json      # answer-key entries
│   └── ai-capture-screens-ui.md               # screen parts, states AIC-01 to AIC-13, pictures
├── architecture/
│   ├── ADR-F020-01-proposal-held-in-the-ai-suggestion-log.md
│   ├── ADR-F020-02-proposal-door-asked-once-review-never-waits.md
│   ├── ADR-F020-03-capture-proposal-operation-on-con-11.md
│   ├── ADR-F020-04-two-phase-confirm-for-commitments-and-log-outcomes.md
│   ├── ADR-F020-05-ai-suggestion-log-writer.md
│   ├── WVR-F020-01-draft.md      # F13 draft for a person
│   └── change-requests.md        # CR-F020-01 to CR-F020-08
├── connector-specification-update.md   # D11 delta for CON-11
├── mock-specification-update.md        # D15 delta for the assistant mock
├── threat-model.md               # D04 (STRIDE, LINDDUN, OWASP LLM)
├── privacy-assessment.md         # D12
├── ring-fencing-residency.md     # D14
├── nfr-verification-plan.md      # D05
├── test-strategy.md              # D07
├── cost-model.md                 # D13
└── checklists/spec-changes.md    # spec changes after G2
```

### Source Code (repository root)

```text
connectors/assistant/
  ├── port.ts                         # CHANGED (CR-F020-02): proposeCaptureFields; ASSISTANT_OPERATIONS
  ├── assistant-connector.ts          # CHANGED: the operation, reusing retry, breaker, limiter, filter
  ├── capture-proposal-reader.ts      # NEW: keeps one srih.captureProposal event, projects and validates its value, drops the rest
  ├── mapping.ts                      # CHANGED: loads the capture value schema's x-data-class into the outgoing map
  └── instructions/capture-proposal.md   # NEW: versioned instructions for the agent's capture topic (NFR-AI-10)
mocks/assistant/
  ├── capture-proposals.ts            # NEW: AST-13, fingerprint lookup, requested-fields filter, trap extras
  └── server.ts, description.ts       # CHANGED: route the new event; description lists AST-13
services/bff/src/capture/ai/          # NEW
  ├── proposal-door.ts                # requestCaptureProposal (order of the contract description)
  ├── proposal-request.ts             # claim, read source, ask CON-11, store, recover (data-model §2.2, §5.3)
  ├── proposal-source.ts              # builds CaptureProposalRequest from F-018's source read; cut at 32,000
  ├── proposal-checks.ts              # PC-01 to PC-09
  ├── proposal-view.ts                # rows -> CaptureProposalView; not-known names (DEC-F020-08)
  ├── confirm-ai-part.ts              # AC-01 to AC-07; role source; pending work
  ├── follow-ups.ts                   # phase 2 and finishCaptureFollowUps
  ├── ai-suggestion-log.ts            # the writer's three operations (create set, outcome set, dismissal set)
  └── ai-capture-entry.ts             # calls writeAiQueryEntry with door capture
services/bff/src/capture/             # CHANGED (CR-F020-03): confirm-capture.ts, dismiss-capture.ts, inbox-items.ts, capture-locks.ts (withProposalLock)
services/bff/src/api/capture-doors.ts, server.ts   # route table entries for the two doors
services/bff/src/assistant/ai-controls-routes.ts, answer-view.ts   # CHANGED (CR-F020-02 b to d)
services/bff/src/interactions/confirmed-write.ts   # CHANGED (CR-F020-04)
services/bff/src/commitments/commitment-write-input.ts   # CHANGED (CR-F020-05): checkAndBuildNewCommitment exported
packages/canonical-model/schemas/capture-item.schema.json, ai-field-mode.schema.json, table-rules.ts   # CR-F020-01
mocks/record-store/                   # RS-24 (CR-F020-01)
apps/web/src/features/capture/ai/     # NEW: useProposal.ts, ProposalPanel.tsx, ValueDecision.tsx, DraftCommitmentCallout.tsx, SentimentField.tsx, ai-capture-words.ts
apps/web/src/features/capture/        # CHANGED: CaptureReview.tsx, ReviewForm.tsx, PeopleSection.tsx, SourceCard.tsx, review-values.tsx (confirmBodyOf adds ai), capture-client.ts
apps/web/src/shared/theme-components/HighlightedText.tsx   # NEW (design-system §12.5)
apps/web/src/shared/components/AiLabel.tsx, AiUnavailableState.tsx   # CR-F020-07
data/synthetic/ai-capture-cases.ts    # NEW generator module (data-model §10)
data/synthetic/config/capture-plan.json, capture-answer-key.ts, generate-pack.ts, derive-seeds.ts, config/pack.json   # CR-F020-08
scripts/score-ai-capture.ts           # NEW: the SYN §10.3 scoring run (FR-039)
tests/{unit,contract,integration,security,e2e}/ai-capture-*.test.ts   # F-020 suites (test-strategy.md)
```

**Structure decision**: extend F-018's capture module with an `ai/` folder and F-019's connector and mock; no new service, connector or package. Product code never imports `mocks/` (dependency-cruiser `product-code-never-imports-mocks`, **Observed** by F-019); `connectors/assistant/` imports only itself and `connectors/shared/`.

## Confirm rules (AC-01 to AC-07)

Applied by `confirm-ai-part.ts` inside F-018's confirm, before any write (FR-010 to FR-013, FR-020 to FR-022):

- **AC-01** The item holds a stored proposal with `requestId` = `ai.requestId`; otherwise any `ai` part is `ai_value_unknown`. A stored proposal with at least one value shown and no `ai` part is `ai_values_unresolved`.
- **AC-02** Every value shown now (stored, `action` null, passing PC-01 to PC-09 now) has exactly one outcome; else `ai_values_unresolved`, naming each. Two outcomes for the same `valueId` are `ai_outcome_mismatch` (the schema's `uniqueItems` compares whole objects and does not enforce this; the server does, T-CNF-04) (an unresolved role counts as a missing role, FR-011). A value **not** shown now (failed a check since) must not have one (`ai_value_unknown`) and is recorded `rejected`.
- **AC-03** `accepted` means the value is in the request unchanged: summary = `fields.summary`; a person or role = an entry of `people` with that person and role; a topic in `topics`; sentiment = `ai.sentiment`; a deadline = an entry of `ai.commitments` equal to the draft. Else `ai_outcome_mismatch`. A draft with a vague date (no `dueDate`) or no proposed owner can never equal a complete `AcceptedCommitment` (its owner and due date are required), so it can only be `edited` (the user supplies the missing parts) or `rejected`; `accepted` on it is `ai_outcome_mismatch`, and "Accept all suggestions" skips it (T-DEC-02).
- **AC-04** `edited` means the field is in the request with a different value (summary, sentiment, the role for that person, a deadline's parts). Else `ai_outcome_mismatch`.
- **AC-05** `rejected` places no condition on the request (the user may type their own value).
- **AC-06** Role source: a link whose (person, role) equals an `accepted` `roles` value gets `ai-confirmed`; every other link `user` (P-04).
- **AC-07** Commitments: each `ai.commitments` entry needs an `accepted` or `edited` `deadlines` value, complete fields (`commitment_incomplete`), a user who may create commitments (`commitments_not_allowed`, logged) and an owner who passes `mayOwnRecord` (`owner_cannot_own`). Sentiment from a user without the column profile is `sentiment_masked` (logged).

## Requirement-to-design map

| Requirement | Plan section / component | Verification (`test-strategy.md`) |
|---|---|---|
| FR-001 | `proposal-request.ts`; CON-11 `proposeCaptureFields`; `requestedFields` from modes | T-PRP-01, T-PRP-02 |
| FR-002 | claim with If-Match; `withProposalLock`; stored proposal returned; recovery §5.3 | T-PRP-03 to T-PRP-06 |
| FR-003 | `proposal-source.ts`; data-class map; opted-out check | T-SEND-01 to T-SEND-04 |
| FR-004 | `not_for_notes`; port has no `note` kind | T-SEND-05 |
| FR-005 | `proposal-checks.ts` PC-01 to PC-09; not-known names (DEC-F020-08) | T-CHK-01 to T-CHK-09 |
| FR-006 | merge with F-018's `known_stakeholder` match; no `people` row | T-MATCH-01 |
| FR-007 | `sources` spans; `HighlightedText`; `CitationLink` | T-SRC-01 |
| FR-008 | separate door; late reply discarded: no suggestion row, one AI query entry (`discarded_item_closed`) | T-WAIT-01, T-WAIT-02 |
| FR-009 | `AiLabel` words; pill; chip | T-LBL-01 |
| FR-010 | `ValueDecision`; Accept all leaves out drafts | T-DEC-01, T-DEC-02 |
| FR-011 | AC-01, AC-02 | T-CNF-01 |
| FR-012 | rows owner-only; nothing written to a record before confirm; Auto refused | T-LEAK-01, T-LEAK-02 |
| FR-013 | AC-03 to AC-06; CR-F020-04 | T-CNF-02, T-CNF-03 |
| FR-014 | dismiss closes rows, empties `aiProposal` | T-DIS-01 |
| FR-015 | `ai-suggestion-log.ts` create set; classes §3.1; logged sentiment reads | T-LOG-01, T-LOG-02 |
| FR-016 | outcome set at phase 2; dismissal set; RS-24b | T-LOG-03 to T-LOG-05 |
| FR-017 | RS-24a to RS-24c; no reading surface | T-LOG-06, T-LOG-07 |
| FR-018 | `ai-capture-entry.ts`; DEC-F020-15 | T-LOG-08, T-LOG-09 |
| FR-019 | `DraftCommitment` in rows; `DraftCommitmentCallout` | T-DRF-01 |
| FR-020 | AC-07; `mayCreateCommitments` | T-DRF-02, T-DRF-03 |
| FR-021 | phase 2a; fixed commitment id; CR-F020-05 | T-DRF-04, T-DRF-05 |
| FR-022 | PC-09; no sentiment requested; SentimentField with reminder | T-SEN-01 to T-SEN-03 |
| FR-023 | SM-01 to SM-04 (CR-F020-02 b, c) | T-SEN-04 to T-SEN-06 |
| FR-024 | `switched_off`, `not_available`; F-018 untouched | T-OFF-01, T-OFF-02 |
| FR-025 | PC-08; switch and modes read on every call | T-OFF-03, T-OFF-04 |
| FR-026 | reader de-duplicates; whole-reply `bad_data`; nothing stored on failure | T-FLT-01 to T-FLT-05 |
| FR-027 | contract tests; five faults; filter and request-id tests; AST-13 | T-CTR-01, T-CTR-02, T-FLT-*, T-DCF-01, T-RID-01; T-SBX-01 (by a person) |
| FR-028 | CR-F020-06 surfaces; probe door | T-RFP-01, T-CAN-01 |
| FR-029 | projection and drop; plain-text rendering | T-INJ-01 to T-INJ-03 |
| FR-030 | BFF → CON-11 only; outbound mocks empty | T-OUT-01 |
| FR-031 | F-019 sandbox conditions apply to the operation | T-MODE-01 |
| FR-032 | screen parts; 13 states × 2 viewports | T-SCR-01, T-SCR-02 |
| FR-033 | generator only | T-PACK-02 |
| FR-034 | `ai-capture-answer-key.json` | T-KEY-01, T-KEY-02 |
| FR-035 | seed from the key; scripted differences | T-SEED-01, T-SEED-02 |
| FR-036 | `ai-capture-prompts.json` | T-SEED-03 |
| FR-037 | `ai-capture-cases.ts` | T-PACK-01 |
| FR-038 | pack 2.17.0; seeds re-derived; safety checks | T-PACK-03, T-PACK-04 |
| FR-039 | `score-ai-capture.ts` | T-SCORE-01; T-SBX-02 (by a person) |
| NFR-001 | offline suite | T-OFFL-01 |
| NFR-002 | CON-11 conditions; no training (F-036 vendor terms) | T-MODE-01; `check_residency.py` |
| NFR-003 | separate door; quick check | T-PERF-01 |
| NFR-004 | instruction file in the repo, version sent | T-VER-01 |
| SC-001 to SC-009 | as `test-strategy.md` "Success criteria to tests" | same |

## Architecture views

Context and container deltas, trust boundaries, data flows and seven text sequences, each with its failure path: open and ask (S1), check and show (S2), confirm phase 1 and phase 2 (S3), dismiss (S4), sentiment mode change (S5), faults (S6), mock start and seed (S7). In `docs/architecture/architecture.md`, section "20. F-020 AI capture (inbound)" (added in this step), with the processing-location rows.

## Integration decisions

**Source**: IA-01 matrix (`integration-architecture-standard.md` 2.7.0); `integration-catalogue.yaml` 2.7.0.

| Touchpoint | Target | Connector | Pattern | IA-01 row(s) that decided it | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| Ask for a proposal | SYS-009 | CON-11 (new operation) | BFF + connector | "hub access rules applied to the result"; "token audience other than the service"; "Sensitive or higher"; "target throttles" | Yes (F-019 `mocks/assistant`), extended by AST-13 before the connector change (CF-17) | Evo-Sim, by a person, after F-019's conditions and OI-03, OI-04 | `assistant-capture-proposal-port.md`, `assistant-capture-proposal.schema.json` | §20 S1, S6 |
| Read the saved email | SYS-002 | CON-02 (F-017) through F-018's mail gateway | BFF + connector | "hub access rules applied"; "Sensitive or higher" | Yes (F-017) | Evo-Sim | F-017 | S1 |
| Read the matched meeting | SYS-021 | CON-03 (F-017) through F-018's calendar gateway | BFF + connector | "hub access rules applied" | Yes (F-017) | Evo-Sim | F-017 | S1 |
| Check values; store rows and item; confirm; commitments; field modes | SYS-006 | CON-08 (F-005) through F-006 | BFF + connector | "hub access rules applied"; "application-only permission" (the log writer) | Yes (F-005 records mock, RS-24 added) | Evo-Sim | F-005; CR-F020-01 | S1 to S5 |
| AI query entry | SYS-011 | CON-13 (F-008 outbox) | BFF + connector | "application-only permission" (F-008's writer) | Yes (F-008) | Evo-Sim | F-008 | S1 |
| Sign-in | SYS-001 | CON-01 (F-004) | BFF | — | Yes | Evo-Sim | F-004 | all |

### Direct calls (NFR-INT-06)

None. The web app calls no Microsoft service or the assistant.

| Call | Service | Permission (delegated) | No secret needed? | No hub access rule needed on the result? | Register entry |
|---|---|---|---|---|---|
| — | — | — | — | — | — |

**Permissions**: none new. CON-11's delegated Power Platform permission is F-019's DEC-F019-04 (open); no Graph scope is added, so `check_graph_scopes.py` is unaffected.

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| BFF capture AI module, CON-11 connector | radar backend runtime | source content in transit (up to restricted), proposed values, ids | Workstation / CI now; UST Azure Australian region when hosted (F-011) | Yes |
| SYS-009 Copilot Studio agent and models (sandbox) | catalogue `residency: "<confirm in-region processing per feature (NFR-AI-01)>"` | general, general-personal, sensitive, restricted out; opinion (sentiment) in | **Not recorded** (spec OI-04) | Unknown: CON-11 refuses sandbox and live until recorded Australia |
| Assistant mock | radar: mock services | synthetic | Loopback, port 3447 | Yes (no hub data) |
| Outlook mail and calendar reads (CON-02, CON-03) | catalogue `<confirm tenant location; must be Australia>` | general, general-personal, sensitive | as F-017 | Per F-017 (placeholder) |
| AI Suggestion log, capture item, field modes, commitments | SYS-006 Dataverse, Australia geography | general to opinion, restricted | Australia | Yes |
| AI query entry | F-006, F-008 (SYS-011) | security | as those features | Yes |
| Pack generator, seeds, answer key, scoring run | F-003 | synthetic | Repository / workstation | Yes |
| Build-time content writer (coding agent) | WVR-002 | synthetic content only | Outside Australia, outside the hub boundary | No; covered by WVR-002, no hub data |

## Access design

**Source**: FR-005, FR-012, FR-015, FR-017, FR-022, FR-028; FS-ACC-03 to FS-ACC-06; F-006; F-018 FR-040, FR-041.

- **Who**: only the item's owner with a capture role (F-018 FR-040); another user's item is 404 with one body. The hub administrator changes modes only (no capture items).
- **As the user**: the source read, the assistant call, every check and every business-record write use the owner's identity. The log writer writes rows only; it never reads a business record.
- **Checked twice**: before a row is written (store time) and before every view (PC-01 to PC-09). A dropped value leaves no row, so no hidden id is ever stored where its owner can read it (DEC-F020-09).
- **Hidden and missing alike**: PC-01 uses F-006's one answer; a not-known name is shown only if it occurs in the source text (DEC-F020-08).
- **Column security**: sentiment requested, shown, logged and accepted only for the column profile; its row's value is opinion and secured; every read of it logged.
- **Rows owner-only** while their target is the capture item; after confirm, accepted and edited rows follow their record's access; rejected rows stay on the capture item.
- **No kept reply**: every call decided again as the user (P7).

Detail: `ring-fencing-residency.md`.

## Threat model summary

Full model: `threat-model.md`. Top items:

| Threat | Control | Test |
|---|---|---|
| Prompt injection in an email or meeting changes what the hub does (LLM01) | Text is data; one fixed reply shape; projection drops anything else; nothing is executed; every value needs a person | T-INJ-01 to T-INJ-03 |
| A proposal shows a hidden person, organisation or canary | PC-01 as the user before storing and before every view; no row for a dropped value | T-CHK-01, T-CAN-01, T-RFP-01 |
| An AI value reaches a record or another user without a decision | Rows owner-only; confirm rules AC-01 to AC-07; Auto refused | T-LEAK-01, T-CNF-01 |
| A user tampers with the AI log | RS-24: writer only, one outcome update, no delete | T-LOG-06, T-LOG-07 |
| Sentiment reaches a user without the column profile, or is proposed before the privacy review | PC-09; SM-01 to SM-03 | T-SEN-02, T-SEN-04 |
| Note text or an attachment reaches SYS-009 | No `note` kind; no attachment field; data-class map | T-SEND-02, T-SEND-05, T-DCF-01 |
| Duplicate or partial proposal from a fault | Lock, claim, all-or-nothing row set, whole-reply `bad_data` | T-FLT-01 to T-FLT-05 |
| A commitment created twice or from a failed confirm | Phase 2 after phase 1; fixed id | T-DRF-04, T-DRF-05 |
| Unbounded AI spend | One request per item; sandbox refused without a cap | T-PRP-03, T-MODE-01 |

## Performance and reliability

| Budget or target | How it is met | How it is tested |
|---|---|---|
| NFR-PERF-02: review page within 3 s for 95% | The review never waits for the proposal (separate door) | T-PERF-01 (quick check, WVR-PERF-01) |
| CON-11 question budget 28,000 ms (F-019) | Reused for the operation | T-FLT-02 (slow mode) |
| SIM-MCK-14: mocks ready within 5 minutes | The assistant mock loads one larger seed | T-START-01 |

| Dependency down | What still works | What the user is told |
|---|---|---|
| Assistant down, failing, slow or throttled | Review, confirm, dismiss (F-018) | "AI suggestions are not available now"; asked again next opening |
| AI switched off or every field Off | As above; nothing sent | "AI suggestions are switched off" |
| Mail or calendar read fails | As above | "The original is not available, so there are no AI suggestions" |
| Records store down | Nothing changes | F-018's 503 words |
| Log writer or access log not writable | No proposal stored; review works | "AI suggestions are not available now" (AI query entry not written → 503 on the proposal door only) |
| Phase 2 step fails after confirm | The interaction is saved | Commitments appear when the next tick finishes them; nothing is doubled |

## Cost, run and support impact

- **Cost model (D13)**: build is engineering effort (a person's time, not priced here). Run cost in this build is **zero**: simulated mode uses no tenant and no licence, and CON-11 cannot leave simulated mode while no AI spend cap is in force (FR-031). Three-year run cost attributable to F-020 in this build: **zero**, for that reason. When a person enables sandbox, each capture item opened for the first time is one Copilot Studio request under the existing service (D7; LIC-004 `held: to_confirm`); quantity and price are spec OI-03's (product owner, cost owner), not invented here. No new licence type. Detail: `cost-model.md`.
- **Proposed class** (finance confirms): build only; no run line until OI-03.
- **Cost owner**: `cost-owner` in `licence-consumption-register.yaml`.
- **Support and monitoring**: the AI query entry per request (F-008, SYS-011); payload-free diagnostics (F-002); `FollowUpRun.stillWaiting` and `refused` counts; the mock's status view.
- **Rollback**: revert the feature's merge commit. This removes the two doors, the CON-11 operation, the mock answers, the screen parts, the generator module and the CR changes together, restores pack 2.16.0 and its seeds (then `npm run generate`), and returns the sentiment default to F-019's. `aiProposal` and the sign-off columns are optional; rows written in a simulated run disappear with the run. In a real store, existing log rows stay (no delete), `aiProposal` values on open items would be ignored by F-018, and items in `confirming` would need their second phase finished first (a person runs `finishCaptureFollowUps` for each owner before the revert). Partial rollback (keeping the pack, removing the door) is supported: the door answers `switched_off` if AI is switched off by the hub administrator, without a release (FR-024).

## Decisions and waivers

Owners are roles; under WVR-001 the product owner holds the tech lead, architect, security lead and compliance owner roles. A decision that needs a person's later action keeps an owner and a gate and is not marked satisfied.

| ID | Summary | Owner | Gate | Status |
|---|---|---|---|---|
| Q1, Q2 | Spec decisions | Product owner (Q2 as compliance owner) | G2, 2026-12-10 | **Decided**, applied |
| Q3, Q4, Q5 | Assumed defaults accepted at G2 | Product owner; compliance owner (Q4) | G2, 2026-12-10 | **Decided** (accepted at G2), applied |
| G2 note | Story 7 sc. 4 wording; Q2 change-request sentence; E09 at the plan gate | Product owner | G3 | Applied (spec-changes rows 1, 2); E09 open |
| ADR-F020-01 | Proposal in the log rows; `aiProposal` column | Architect | G3 | Proposed |
| ADR-F020-02 | Separate door, asked once; IA-07 deviation | Architect | G3 | Proposed |
| ADR-F020-03 | CON-11 operation over the conversation interface | Architect; a person checks [Confirm] | G3; before sandbox | Proposed |
| ADR-F020-04 | Two-phase confirm | Architect | G3 | Proposed |
| ADR-F020-05 | Log writer service identity | Architect; security lead | G3 | Proposed |
| CR-F020-01 to CR-F020-08 | Changes on merged features' artefacts | Architect; each owner | G3 (implement edits beyond these at G5) | Proposed |
| DEC-F020-01 | Storage as ADR-F020-01 | Architect | G3 | Proposed |
| DEC-F020-02 | Log writer: option 1 of ADR-F020-05 (service identity, one outcome update) with waiver WVR-F020-01 and four compensating controls (RS-24b same-confirm target, F-008 event on every refused write, T-SBX-03 before sandbox, OI-08); option 3 stays the fallback only if the waiver is withdrawn | **Security lead** (product owner, 10 Dec 2026 about 11:50); owner of P6 for the waiver | G3 | **Decided**, applied; the real control (T-SBX-03) is before the first sandbox use |
| DEC-F020-03 | The screen calls the door once; on `preparing` it calls again after 5 s, at most 6 times, then shows `not_available` | Tech lead | G3 | Proposed |
| DEC-F020-04 | Event activities `srih.captureProposalRequest` / `srih.captureProposal` (ADR-F020-03) [Confirm] | Architect | G3; [Confirm] before sandbox | Proposed |
| DEC-F020-05 | Caps: rows ≤ 52 (topics 5, people 10, organisations 5, roles 25, deadlines 5); summary ≤ 4,000; body sent ≤ 32,000 (cut as written, `bodyCut`); not-known names 10 × 80 | Product owner | G3 | Proposed |
| DEC-F020-06 | A commitment F-021's rules refuse at phase 2 (a race) is not created and its row is recorded `rejected`; the run reports it | Product owner | G3 | Proposed |
| DEC-F020-07 | Outcomes and role source decided by the server (AC-01 to AC-07) | Security lead | G3 | Proposed |
| DEC-F020-08 | A not-known name is shown only if it occurs in the source text the hub sent | Security lead | G3 | Proposed |
| DEC-F020-09 | A value dropped at store time leaves no row (never shown, so never "proposed" to the user; a row would hold a hidden id) | Compliance owner | G3 | Proposed |
| DEC-F020-10 | Organisations: shown per person, checked against the person's current organisation (no dated history, **Observed**); accepting saves no extra link (an interaction has no organisation link, **Observed** `interaction.schema.json`); row targets the interaction | Product owner | G3 | Proposed |
| DEC-F020-11 | "Simulation environment" = profile `mode: simulated` and `environment` `developer` or `simulation` | Security lead | G3 | Proposed |
| DEC-F020-12 | Pack 2.16.0 → 2.17.0; the first task re-reads the base and raises the minor from what it finds | Product owner | Before implement | Proposed |
| DEC-F020-13 | Test users chosen by rule from `seeded-hub-users.json` at the first task: an engager with the column profile and create right (U1); the S&E lead (U2); an engager in the other scope (U3); a data steward without the profile (U4, **Observed** case C28); a role without commitment create right (U5, by F-021's rights table); the hub administrator (U6) | Tech lead | G3 | Proposed |
| DEC-F020-14 | A summary over 4,000 characters is dropped (PC-07), not shown for editing; spec edge case changed (`spec-changes.md` row 3) | Product owner | G3 | Proposed |
| DEC-F020-15 | An AI query entry for every proposal request (data-model §1.4), including not sent and switched off; none for a stored or `preparing` reply, or a refusal before the item is found | Product owner | G3 | Proposed |
| DEC-F020-16 | SYS-009 `data_classes` list no `opinion`; the sentiment value comes back from SYS-009 (inbound only). Does the list govern inbound values? Until closed, Suggest outside simulation is refused (SM-02, T-SEN-07) | Catalogue owner; compliance owner | Before sentiment is set to Suggest outside simulation | **Open** (enforced: refused until closed) |
| DEC-F020-17 | Contract lint not run; first implement task parses all five machine-readable contracts and checks `x-data-class`; a person runs Spectral | Tech lead | First implement task; G5 | **Open** |
| DEC-F020-18 | NFR-PRV-06 / DC-11: the notice must mention AI capture; joins F-018's open DEC-F018-26 (collection notice), no text built here | Compliance owner | Before G7 | **Open** |
| OI-01 to OI-07 | As spec (OI-01 is CR-F020-02). OI-07 includes the **NFR-AI-12 approval, a precondition for sandbox** (`CON11_NFR_AI_12_APPROVED`, T-MODE-01); NFR-AI-11 stays before G7 | As spec | As spec | OI-01 proposed in this plan; others **Open** |
| OI-08 (plan open item) | A log row cannot be corrected and no delete exists for anyone (RS-24c): reconcile with PA-02 (retention) and NFR-PRV-05 | Product owner (with the compliance owner) | **Before sandbox** | **Open** |
| PA-01 | Edited rows keep the AI's original value; accept, or empty it at confirm (agent's proposal: accept) | Compliance owner | Before G5 (the build stores the value; the answer may change one rule) | **Open** |
| PA-02 | Retention of AI Suggestion log rows; no source sets it (see OI-08) | Compliance owner | Before sandbox | **Open** |
| PA-03 | Whether REG-003 and REG-004 apply | Compliance owner | Before G7 (answer needed by G5 for the pack) | **Open** |
| PA-04, PA-05 | Inbound sentiment class (= DEC-F020-16); notice text (= DEC-F020-18) | Compliance owner | As those decisions | **Open** |
| E09 at G5 | E09 runs again at G5 on the content of `connectors/assistant/instructions/capture-proposal.md` as built | Coordinator | G5 | **Open** |
| ADR-F020-03 fallback | A message reply carrying JSON needs a new ADR, and E09 and E12 again, before use | Architect; coordinator | If ever used | Condition |
| E09, E12 | AI feature safety review (OWASP LLM) and connector review of the CON-11 change, run by the coordinator on this plan | Coordinator | Before G3 approval | **Run, passed with conditions** (10 Dec 2026); conditions applied in `plan-feedback-1.md` items 1 to 10 |
| WVR-F020-01 | Waiver of P6's "create-only" for the log writer (`architecture/WVR-F020-01-draft.md`); decided yes by the owner of P6, **the product owner files it** under `governance/decisions/` | Owner of P6 | Before sandbox (decision made 10 Dec 2026) | **Decided; filing by a person pending** |
| WVR-001 | Single approver (to 2027-03-31) | — | — | In force |
| WVR-002 | Build-time writing of synthetic content by the coding agent | — | — | In force |
| WVR-PERF-01 | Quick speed checks only in features | — | — | In force |

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| `requestCaptureProposal` door | FR-002, FR-008 | Inside `openCaptureItem` (the review would wait) |
| `finishCaptureFollowUps` door | FR-016, FR-021, P11 | Reusing `retryWaitingAttachments` (mixes two jobs in one door; harder to read) |
| `aiProposal` column | FR-002, FR-026, ADR-F020-04 | `proposedSummaryAndFields` (no room) |
| CON-11 operation and `capture-proposal-reader.ts` | FR-001, FR-029 | `askQuestion` with text parsing (injection surface; 2,000 limit) |
| `proposal-checks.ts` | FR-005 | Trusting the assistant's trimming (FS-ACC-06 needs the hub's check) |
| `confirm-ai-part.ts` | FR-011, FR-013 | Trusting outcomes and role source from the browser (tamperable) |
| `ai-suggestion-log.ts` and RS-24 | FR-015 to FR-017 | Writing as the user (the user could change the log) |
| `HighlightedText`, `ValueDecision`, `DraftCommitmentCallout`, `SentimentField` | FR-007, FR-010, FR-019, FR-022 | None in §8 do this; `HighlightedText` is already named in §12.5 |
| `ai-capture-cases.ts`, scoring script | FR-033 to FR-039 | Hand-written data (forbidden, SYN-SEED-01) |

Not added: a queue, a cache, a draft commitment table or status, a second connector, a new package, a log reading screen (F-034), a spend meter (F-034).

## Complexity Tracking

| Violation | Why needed | Simpler alternative rejected because |
|---|---|---|
| P6 "create-only" for one system-owned table (DEC-F020-02 decided; WVR-F020-01 to be filed by the product owner) | FR-016 and Q5 need one later write per row | Create-only (option 3) breaks FR-016 and Q5; writing as the user breaks FR-017 |

## Agent context update

Skipped: `CLAUDE.md` and `AGENTS.md` are human-owned (AGENTS.md "Files that are never yours to write").

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/020-ai-capture-inbound/spec.md` | G2-approved `de765e2b253d`, changed at plan (spec-changes rows 1 to 3) | see G3 pack §1 |
| `specs/020-ai-capture-inbound/clarifications-pending.md` | Q2 sentence (spec-changes row 2) | see G3 pack §1 |
| `governance/approvals/020-ai-capture-inbound/G2.yaml` | 2026-12-10 | see G3 pack §1 |
| `specs/020-ai-capture-inbound/review/spec-feedback-1.md`, `review/impact.md`, `reviews/spec-review.md` | 2026-12-10 | see G3 pack §1 |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/business-intent.md` | 1.0 | `4062d4989d2c` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | see G3 pack §1 |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | see G3 pack §1 |
| `governance/standards/technology-radar.yaml` | 2.7.0 | see G3 pack §1 |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | see G3 pack §1 |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `design/design-system.md` (§12.3, §12.5, §13) | Version 2 | `6f085aed772e` |
| `docs/architecture/architecture.md` | before and after §20 | see G3 pack §1 |
| `specs/018-capture/plan.md`, `data-model.md`, `contracts/capture-bff.openapi.yaml`, `contracts/capture-screens-ui.md` | F-018 | see G3 pack §1 |
| `specs/019-assistant-connector-and-ai/plan.md`, `data-model.md`, `contracts/assistant-port.md` | F-019 | see G3 pack §1 |
| `specs/021-commitments-and-obligations/plan.md` | F-021 | see G3 pack §1 |
| `prompts/plan-context.md`, `prompts/author-self-check.md` | Unversioned | see G3 pack §1 |
