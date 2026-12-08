# Implementation Plan: Assistant Connector and AI Controls

**Branch**: `sdd/F-019` | **Date**: 2026-12-05 (revised after plan feedback 1 and plan feedback 2) | **Spec**: [spec.md](./spec.md) (approved at G2 at `af7864da241b`; changed at this stage to apply the G2 approval note, plan feedback 1 (**Decision PF1**) and plan feedback 2 (**Decision PF2**), each change listed in `checklists/spec-changes.md`; re-approved at G3)

**Input**: Feature specification from `specs/019-assistant-connector-and-ai/spec.md`. Depends on: none in `features.yml` (OI-06); builds on merged F-002 to F-009, F-013 and F-043 (A-01).

**Labels**: **Source** (baseline or approved artefact, with ID), **Decision** (a person's, with owner and date), **Proposal** (this plan's; approving G3 confirms the ones marked so), **Assumption**, **Observed** (checked in this checkout on 2026-12-05), **[Confirm]** (a vendor fact a person checks before the first sandbox run, DEC-F019-10). Every choice is a named decision `DEC-F019-nn` with an owner and a gate; none undecided is marked satisfied.

## Summary

**Source**: FR-001 to FR-034 (FR-020 withdrawn), NFR-001 to NFR-004; CON-11; FS-ACC-06; FS §6.15. The hub's one path to its assistant (SYS-009), and the AI controls every AI feature shares. F-019 adds:

1. the **assistant connector** `connectors/assistant/` (CON-11) on the F-002 framework: one business operation, `askQuestion`, made as the signed-in user over the Copilot Studio conversation interface (ADR-F019-01), one new conversation per question, no store, no cache; citations and data classes mapped in one place (`mapping.ts`, classes read from the contract's `x-data-class`); it maps the vendor reply shape only (the BFF decides `no_sources_found`); write refusal by event, every other activity dropped (ADR-F019-05); retries only time-outs, 429, 502, 503 and 504; simulated mode, with sandbox blocked until the permission (OI-01), the processing location and cross-region data movement off (OI-02) and an AI spend cap (OI-05, A-11) are recorded; live refused;
2. the **assistant mock** `mocks/assistant/` (SIM §5.16): scripted answers from its seed, the access copy AST-01 to AST-11, five fault modes, no model, port 3447, started by `npm run start:local`;
3. the **BFF assistant module** `services/bff/src/assistant/` and routes in `contracts/assistant-bff.openapi.yaml`: ask (`POST /api/v1/assistant/questions`), the source check that withholds the whole answer on any failure (ADR-F019-02, rules SCK-01 to SCK-07), the AI query entry (ADR-F019-04), the AI switch and AI Field Mode routes for the hub administrator;
4. the **assistant seed, question set and answer key** by extending F-003's generator: 65 questions (50 permission-pack), parts and sources with access fields, `FILTER-013`, ACCESS-019 re-mapped to seeded hub users; pack `2.5.0` → **`2.6.0`** and all 25 seeds re-derived;
5. the **AI permission test pack** (50 × 4) and the **assistant door** in F-043's probe and F-006's ring-fencing pack;
6. four **additive change requests** on merged features' artefacts (`architecture/change-requests.md`).

## G2 carry-ins (first step of this stage)

The G2 approval (2026-12-05, `governance/approvals/019-assistant-connector-and-ai/G2.yaml`) asks the plan to:

1. **State that a canary inside a hidden field stays out of the assistant seed like every hidden value (FR-028, FR-029).** Done in `spec.md` FR-028 (the seed build also fails on such a canary's phrase) and FR-029 (such a canary is covered by citing its record; its phrase is never in the seed). Designed in `data-model.md` §6, §7 and rule SB-03; tested by T-SEED-02 and T-CAN-01. Listed in `checklists/spec-changes.md`.
2. **Correct G2-pack §4** (FR-005/SC-014 item applied; add passes 4 and 5) **and the Sources line** for the review pass and hash. The pack's §4 was corrected after approval (**Observed** in `governance/packs/019-assistant-connector-and-ai/G2-pack.md` lines 41 and 42). The spec's Sources line now cites `reviews/spec-review.md` pass 5 at `eb6c0a138681`.

## Plan feedback 1 (applied in this revision)

`review/plan-feedback-1.md` (2026-12-05; coordinator agent under DLG-001 and the product owner's batch instruction) decides every finding of `reviews/plan-review.md`:

| Item | Decision | Applied in |
|---|---|---|
| Blocking | **Decision PF1**, option (a), fail-closed: a source not found as the user (record or document, deleted or hidden) is `denied` with the alert; an archived record the user may still open stays `withheld_unapproved_source` with no alert. DEC-F019-05 decided; owner security lead (recorded by the coordinator, confirmed before G5) | `spec.md` FR-004, edge case, Story 2 scenario 6, SC-012, A-12 (`checklists/spec-changes.md` rows 5 to 10); data-model SCK-02 to SCK-04; ADR-F019-02; research R-03; architecture S2; T-SCK-03, new T-SCK-06; threat I-09 |
| 1 | The assistant's 401 or 403 → `200 ai_unavailable`, entry `ai_unavailable`, never a hub 401/403 | data-model §1 row; BFF contract text; port case table; connector spec §7; architecture S1; T-FLT-07; threat E-03 |
| 2 | No AI query entry for a request refused before a valid question exists (401, 403, BFF 429); F-006's refusal entry covers it. DEC-F019-13 | data-model §1; BFF contract text; architecture S1; T-LOG-01 scope, new T-LOG-03; SC-010 mapping |
| 3 | `AnswerSource` requires the identity fields of its kind | BFF contract `allOf` / `if` / `then`; data-model §3; T-CTR-02 |
| 4 | `title` in data-model §6 as the non-hidden display name | data-model §6 |
| 5 | The FILTER-013 marker is held on the plant; plant shape change in CR-F019-03 | data-model §8; `architecture/change-requests.md` |
| 6 | STRIDE row for the on-behalf-of exchange, with a sandbox-only check named for a person | threat S-03; T-OBO-01 (security lead); connector spec §4; architecture boundary 3 |
| 7 | GTE-SEC-03 under P6 | Constitution Check P6 |
| 8 | E09 and E12 run by the coordinator on this revised plan before G3 approval | "Decisions and waivers" rows E09, E12; governance flag unchanged |
| Tasks stage | 40 tasks or fewer; no task edits `spec.md` after this gate (spec wording changes go to `implementation-notes.md` for re-approval at G5) | DEC-F019-14 |
| Anything else | Most restrictive option, recorded as an assumption | DEC-F019-07 narrowed to the AI-enabled field list (Assumption); G3-pack §4 G2 statement corrected; contract lint stays a named gap (DEC-F019-11) |

## Plan feedback 2 (applied in this revision)

`review/plan-feedback-2.md` (2026-12-05; coordinator agent under DLG-001 and the product owner's batch instruction; **Decision PF2**) decides every finding of the two independent reviews run before G3: E12 (`governance/packs/019-assistant-connector-and-ai/reviews/E12-integration-connector-review.md`, 2 blocking) and E09 (`…/reviews/E09-ai-feature-safety-review.md`, 0 blocking, 3 medium).

| Item | Finding | Decision | Applied in |
|---|---|---|---|
| 1 | E12 B1 (API-09) | `x-data-class` on every field of both OpenAPI files; the connector builds its filter map from the contract, as F-005's `mapping.ts` | Both OpenAPI files (1.1.0); connector spec §5; data-model §9, §11; T-DCF-01 (a), (b) |
| 2 | E12 B2 (IA-09) | 404 and 500 not retried; only time-outs, 429, 502, 503, 504 | connector spec §6, §7; `assistant-port.md` "Retry rule"; DEC-F019-06; research R-05; data-model §1; architecture S1, S5; T-FLT-09 |
| 3 | E12 W1 | Simulated mode passes `Australia` to the filter (loopback, as F-005); sandbox passes `CON11_PROCESSING_LOCATION` | data-model §12 "Location passed to the filter"; connector spec §5; architecture S6; T-DCF-01 (d) |
| 4 | E12 W2 | `Activity.type` an open string; unlisted types dropped in `reply-reader.ts` | vendor contract `Activity`; connector spec §7; "Testing" below; T-WRT-02 |
| 5 | E12 W3 | Breaker counts only `timeout`, `unavailable`, `throttled` | connector spec §6; port "Breaker rule"; architecture S5; T-FLT-08 |
| 6 | E12 W4 | `x-srih-mock-run` from settings: an extra-headers map built in `index.ts`; no mode check in the client | vendor contract `MockRunCredential`; data-model §12 `CON11_MOCK_RUN_CREDENTIAL`; research R-12; Project Structure; T-HDR-01 |
| 7 | E12 W5 | Sign-in sequence in architecture §10.4: on-behalf-of exchange, token in memory until `exp`, exchange failure → `200 ai_unavailable` | architecture §10.4 S7; data-model §1 `ai_unavailable` row; T-OBO-01 (4) |
| 8 | E12 W6 | `createPerUserRateLimiter` named; sandbox value set by a person from vendor documentation | "Cross-feature dependencies" F-002; connector spec §6; data-model §12 `CON11_REQUEST_LIMIT`; threat D-02; T-FLT-11 |
| 9 | E12 W7 | `citation-mapping.ts` → `mapping.ts`; no semantics mapping spec yet | Project Structure; data-model §9 (gap recorded); research R-06; "Simplicity check" |
| 10 | E12 W9 | `no_sources_found` decided in the BFF (`answer-view.ts`); the connector only maps the vendor shape | data-model §1, §2; port case table; connector spec §7; vendor and BFF contract text; architecture flow 2, 3 and S1; T-ASK-03 |
| 11 | E12 W10 | Retry-After date form accepted and mapped to seconds | vendor contract `RetryAfter`; connector spec §6; port; research R-05; T-FLT-10 |
| (W8) | E12 W8 | `x-data-class` on the seed and answer-key schemas (in item 1) | both JSON schemas; T-DCF-01 (b) |
| 12 | E09-01 (MS-27) | OI-02, the sandbox condition and the checklist also require "data movement across regions confirmed off" | spec OI-02 (`checklists/spec-changes.md` row 11); connector spec §8, §12; data-model §12 `CON11_CROSS_REGION_MOVEMENT_OFF`; threat L-01; T-MODE-03; T-SBX-00 |
| 13 | E09-02 (LLM06) | Threat row for platform-side agency; checklist "no tools, actions or connectors except the change-request topic"; sandbox write-attempt run checks Dataverse unchanged | threat A-08; connector spec §10, §12; T-WRT-03; T-SBX-00 |
| 14 | E09-03 | Open item carried by F-028 (roadmap line); plain-text rule on `answerText` | spec OI-11 (`spec-changes.md` row 12); BFF contract `answerText`; threat A-03, A-07; "Later features" below |
| 15 | E09-04 | T-INJ-01 covers every trap document in the seed plus a question-text injection case | data-model §7 (every trap in the documents seed cited); T-INJ-01 (a), (b); threat A-01 |
| 16 | E09-05 | Sandbox evidence records who set each `CON11_*` flag and against which record entry | data-model §12 "Who set each sandbox flag"; connector spec §8, §12; T-SBX-00 |
| 17 | E09-06 | Threat D-02 cites T-LOG-03 | threat D-02 |
| 18 | E09-07 | "Answer text drawn from uncited content" listed as unprovable in simulation and in the sandbox criteria | connector spec §10, §12; threat A-05; T-SBX-01 |
| 19 | E09-08 | Noted for the security lead's DEC-F019-05 confirmation before G5; no change | DEC-F019-05 row |
| Anything else | — | Most restrictive option, recorded as an assumption | DEC-F019-15 (connection refused or reset not retried); DEC-F019-16 (vendor error `message` and the seed's `records` classed `restricted`); the SCK lead-in now says every source is checked (plan review pass 2 "noted"), proved by T-SCK-04 |

## Technical Context

**Language/Version**: TypeScript 5.9.3 (strict) on Node.js 24.18.0, npm 11.16.0 (**Observed** `package.json` engines and devDependencies).

**Primary Dependencies**: existing pins only: tsx 4.20.6, Vitest 4.0.15, ESLint 9.39.1, typescript-eslint 8.48.0, Prettier 3.7.4, dependency-cruiser 18.9.0, openapi-typescript 7.13.0, `@types/node` 24.10.1; runtime `ajv` 8.17.1, `ajv-formats` 3.0.1, `jose` 6.2.19, `yaml` 2.8.0. `node:https` for the assistant calls; no Copilot Studio or Agents SDK package. **F-019 adds no package.**

**Storage**: none in the hub. No question or answer text is kept by any hub component (FR-006). Settings live in F-005's existing `srih_setting` and `srih_aifieldmode` tables (no schema change). Logs: F-006's access log and F-008's security-event outbox (CR-F019-02 adds one action value). Mock run state in memory only (F-002).

**Testing**: Vitest unit, contract, integration and security suites under `tests/`; the started system through `startSystem()` (F-013 `tests/helpers/started-system.ts`) for every route and the mock (P10 served-when-started); contract tests validate every mock reply and every BFF reply against the contract files (unknown properties refused; `Activity.type` is an open string, so a reply with an unlisted activity type is valid and that activity is dropped by `reply-reader.ts`, T-WRT-02); unit tests with a stub conversation client for the vendor replies the mock's five fault modes cannot produce (404, 500, 502, 504, Retry-After as a date, connection refused: T-FLT-09, T-FLT-10); the 50 × 4 permission pack; the probe. Detail: `test-strategy.md`.

**Target Platform**: developer workstation and CI runner (simulated mode). Sandbox is run by a person against the UST simulation tenant, and only after OI-01, OI-02 and OI-05 are closed (A-11).

**Project Type**: shared library (connector), BFF module and routes, test-only mock service, build-time generator extension.

**Performance Goals**: an answer within 30 seconds for 90% of questions (NFR-PERF-05 **[Proposed]**; question budget 28,000 ms); all mocks ready within 5 minutes (SIM-MCK-14).

**Constraints**: synthetic data only; the user's delegated identity on every assistant call; no service identity for asking; no hidden-field content to or from SYS-009; no live mode; TLS 1.2 or higher; question ≤ 2,000 characters; ≤ 167 sources per answer (CR-F016-10).

**Scale/Scope**: 65 seeded questions; 4 test users; 200 permission-pack asks; 25 seeds re-derived.

**Commands** (all existing, **Observed** in `package.json`; F-019 adds none):

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Test (all suites) | `npm test` |
| Generate pack, seeds, answer key | `npm run generate` |
| Validate pack against the catalogue | `npm run validate` |
| Reconcile seeds with the pack | `npm run reconcile` |
| Start everything (simulated) | `npm run start:local` |
| Ring-fence probe | `npm run probe` |
| Residency check | `python3 governance/scripts/check_residency.py` |
| Graph scope check | `python3 governance/scripts/check_graph_scopes.py` |

## Constitution Check

*Gate before Phase 0; re-checked after Phase 1.* Every principle of `.specify/memory/constitution.md` 1.4.0, mapped to its control in `governance/gates/gate-catalogue.yaml` 2.7.0 and to where the evidence is. "No catalogue control" is stated where the catalogue has none.

| Principle | Control(s) | How the plan meets it | Evidence | Status |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Every FR, NFR and SC maps to a design element and a named test | "Requirement-to-design map"; `test-strategy.md` | PASS at G3; GTE-SPEC-02 checked at G4 |
| P2 Readable by the pair | GTE-READ-01 | One module per concern; rule ids SCK, AST, SB in code and tests; one outcome list (data-model §1) | Project Structure; data-model | PASS at plan; confirmed at G5 |
| P3 Simplest approved solution (with the reuse rule) | No catalogue control | **Reused**: F-002 result, retry, breaker, data-class filter, mode selection, run manager, fault modes, mock tokens, status view; F-006 `readOne`, `accessOf`, settings-change logging, problem format; F-007 documents gateway; F-008 `ai.query`, `permissionTest`, SYS-011 rule `ai_permission_test_failure`; F-005 `srih_setting`, `srih_aifieldmode`; F-013 start path; F-043 door registry. **Defined for the first time**: the outcome list (data-model §1), rules SCK-01 to SCK-07, AST-01 to AST-11, SB-01 to SB-05, the citation mapping. **Changed through CRs**: CR-F019-01 to CR-F019-04. No new package | "Simplicity check"; `architecture/change-requests.md` | PASS (reviewed by E06) |
| P4 Deliberate boundaries | GTE-ARCH-01, GTE-INT-05 | Web app → BFF → CON-11 only; no direct call; vendor names only in `connectors/assistant/` | "Integration decisions"; architecture view | PASS |
| P5 Contracts before implementation | GTE-ARCH-03 | Vendor slice, BFF routes, port, seed and answer-key schemas written before code | `contracts/` | **NOT RUN (contract lint and parse)**: Spectral is not installed in this checkout (as F-007), so the two OpenAPI files and two JSON schemas are not linted, and they were not parsed by a tool in the author's sessions (permission not granted; the reviewer read them by eye). P5 is **not** marked passed. Named gap DEC-F019-11: the first implement task parses and validates all four files, and checks that every property carries `x-data-class` (API-09, T-DCF-01 (b)); a person runs the lint (tech lead, by G5) |
| P6 Identity and security by default | GTE-SEC-03 (G3), GTE-SEC-01, GTE-SEC-02, GTE-SEC-04 (G5) | GTE-SEC-03: `threat-model.md` covers each trust boundary B1 to B4, the AI assistant (OWASP LLM rows), the connector and admin access, with the on-behalf-of exchange (S-03) added after plan feedback 1; capture flows are not in F-019. The user's token on every assistant call (on behalf of the user in sandbox); the port refuses a service identity; no call without a user. **Service identity use listed**: none new; F-006's access-log writer and F-008's outbox writer (existing, create-only) record the AI query entry; the BFF's confidential-client credential is used only for the on-behalf-of exchange in sandbox (S-03). Source checks read every record as the user. No secret in browser code. The Power Platform permission is proposed for the register, not used outside simulated mode until approved | GTE-SEC-03: `threat-model.md` (boundary coverage line); `contracts/assistant-port.md`; T-ID-01, T-MODE-03, T-OBO-01 (by a person) | GTE-SEC-03: evidence ready for the security lead at G3 (security lead decides). **Condition**: DEC-F019-04 (security lead, OI-01); T-OBO-01 before the first sandbox run. Simulated mode needs none |
| P7 One access rule on every surface | GTE-RF-01 | The assistant's trimming plus the hub's source check with F-006's one decision; fail closed (not found = access failure, **Decision PF1**; missing `ai.enabled` = off); no cached or kept answer (kept-reply rule: none kept); assistant door in the probe and the ring-fencing pack | `ring-fencing-residency.md`; ADR-F019-02; T-SCK-*, T-PERM-01, T-RFP-01 | **Condition**: simulated early warning only (CF-21); catalogue control `not_built`; real evidence is the sandbox suite (OI-04, OI-09) |
| P8 Privacy and accountable AI | GTE-PRV-01, GTE-RF-01, GTE-INT-06 | Approved hub sources only; user's access; every answer labelled and sourced; no hidden field to anyone; nothing saved, sent or acted on; Auto refused | `privacy-assessment.md`; E09 review (`governance/packs/019-assistant-connector-and-ai/reviews/E09-ai-feature-safety-review.md`) | PASS for G3 evidence; compliance owner decides (REG-004 candidate). **E09 run** by the coordinator on 5 Dec 2026: 0 blocking; its 8 findings decided by plan feedback 2 items 12 to 19 and applied |
| P9 Data stays in Australia | GTE-RES-01 | Every component's location recorded; CON-11 refuses sandbox and live until SYS-009 is recorded Australia **and** data movement across regions is confirmed off (OI-02, MS-27), each flag recorded with who set it (data-model §12); mock on loopback, where the filter is given `Australia` | "Processing location" | **Condition**: SYS-009 residency is a catalogue placeholder (OI-02); simulated mode handles no hub data |
| P10 Test first, synthetic data, served when started | GTE-SPEC-02, GTE-DATA-01, GTE-ARCH-03, GTE-TEST-01 | Every test fails before its code; seed built by script; the assistant mock and the five routes are reached through `npm run start:local` / `startSystem()` (T-START-01); the assistant door is run by the probe (T-RFP-01) | `test-strategy.md` | PASS at plan; GTE-TEST-01 parity job `not_built` |
| P11 Resilience and clear failure | No catalogue control | Time limit, one retry, Retry-After, breaker; every question ends in an answer, an outcome or a shared error; record doors keep working when AI is off or down | "Performance and reliability" | PASS |
| P12 Performance within budget | GTE-PERF-01 | 28,000 ms budget; 90% within 30 s measured over the seeded set (P-02); NFR-PERF-05 is **[Proposed]**, so not binding until confirmed | `nfr-verification-plan.md` | **Condition**: real timing in sandbox and F-036 |
| P13 Accessibility | GTE-A11Y-01 | No user interface | — | NOT APPLICABLE: F-019 adds no screen (the Ask pane is F-028; the admin screen is F-034) |
| P14 Cost is a design input; meter and cap AI spend | GTE-COST-01 | Cost model; no new licence used in simulated mode; the cap is not built here (SF1 Q4) and P14 is kept by a block: CON-11 refuses sandbox and live while no AI spend cap is in force (A-11, confirmed SF3) | `cost-model.md`; T-MODE-03 | **Condition**: the cap's carrier is OI-05 / OI-09 (product owner, cost owner) |
| P15 Approved technology only | GTE-ARCH-04 | Copilot Studio and Microsoft-hosted models through Copilot Studio are `adopt` (radar); `node:https`; no new package | ADR-F019-01 | PASS |
| P16 Client-neutral core | GTE-ARCH-02 | Agent name, environment host, scopes and levels are settings; the AI-enabled field list is product-wide (FS-AIC-01's capture fields, not a client's), held in one named file (DEC-F019-07); the modes themselves are settings | data-model §4, §12 | PASS |
| P17 Architecture artefacts current | No catalogue control | `docs/architecture/architecture.md` gains section 10 (F-019) with containers, boundaries, flows and seven sequences (S7, the on-behalf-of sign-in, added after plan feedback 2), each with failure paths; the processing-location table gains the F-019 rows | `docs/architecture/architecture.md` | PASS |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | CON-11 and its mock, mock built first (CF-17); never imported by product code; live refused; certification left for a person; AI evidence only from the sandbox suite | `connector-specification.md`; `mock-specification.md`; E12 review (`…/reviews/E12-integration-connector-review.md`) | PASS for simulated scope. **E12 run** by the coordinator on 5 Dec 2026: 2 blocking (B1 data classes, B2 retries), fixed by plan feedback 2 items 1 and 2; W1 to W10 fixed by items 3 to 11 |
| P19 Nothing leaves on its own | GTE-INT-04 | The answer goes only to the asker; CON-11 reaches only SYS-009; nothing in an answer is sent or acted on | Integration decisions; T-OUT-01 | PASS |
| P20 Authoritative records in approved homes | GTE-ARCH-02 | No hub copy of questions, answers or records; sources are read from Dataverse and SharePoint at check time | data-model | PASS |

**Post-design re-check** (repeated after plan feedback 2): no breach found; no waiver needed (no F13). Conditions, not passes: P6 (permission and T-OBO-01 for the security lead), P7 (simulated early warning), P9 (SYS-009 residency placeholder and cross-region confirmation), P12 (real timing), P14 (cap carrier). **Not run**: P5 contract lint and parse (DEC-F019-11). **Run**: E09 and E12 (coordinator, 5 Dec 2026), every finding decided by plan feedback 2 and applied. One standard deviation for the architect: IA-07 (ADR-F019-03). IA-09 is no longer a deviation: 404 and 500 are not retried (plan feedback 2 item 2).

## Cross-feature dependencies

**F-002 Connector framework and mock framework.** Consumed: `connectors/shared/` (`ConnectorResult`, `createFailureResult`, `retryConnectorCall` with `throttledWhenRetryAfterExceedsBudget`, handed a call that throws only the retryable failures (time-outs, 429, 502, 503, 504) and returns the rest, because its `isEligible` option sees only the category (plan feedback 2 item 2; F-002 unchanged), `parseRetryAfter` (seconds or HTTP date), `withTimeout`, `CircuitBreaker` (fed only `timeout`, `unavailable`, `throttled`), `createPerUserRateLimiter` (**Observed** `connectors/shared/rate-limiter.ts:36`; plan feedback 2 item 8), `createRequestContext`, `createPayloadFreeDiagnostic`, `filterDataClasses`, `selectConnectorMode`, `loadOpenApiContract`) and `mocks/shared/` (`MockRunManager`, `verifyMockToken`, `isMockCredentialAccepted`, `FaultMode`, `MockRequestLog`, `createMockRunStatus`, `loadMockSeed`, `assertSeedPackVersion`). **Needed and missing**: `SHARED_ERROR_CATEGORIES` lists 9 of the 11 categories (**Observed** `connectors/shared/result.ts:4`); F-019 uses only the listed 9, so nothing is needed.

**F-003 Synthetic data pack** (and F-048's reconcile). Consumed: generator (`data/synthetic/generate-pack.ts`, `derive-seeds.ts`), `attachQuestionSet`, `createQuestionSet`, answer key, `seed-access.ts` `userMaySee`, plants. **Changed through CRs**: CR-F019-01 (seed schema), CR-F019-03 (reconcile rules, seed-routing test). **Extended**: question set, assistant answer key, FILTER-013, ACCESS-019 re-mapped (A-08), pack `2.6.0`.

**F-004 Sign-in**: identity mock tokens for seeded users; the BFF's user-token provider pattern (`storeTokenFor`) for the assistant audience. Nothing missing in simulated mode; the on-behalf-of exchange for the Power Platform API in sandbox is OI-01.

**F-005 Record store**: `srih_setting`, `srih_aifieldmode` (no schema change), records gateway, CON-08. Seed gains the `ai.enabled` row.

**F-006 Access model**: `readOne`, `createAccessRequest`, `accessOf`, `roleStep`, `logRefusal`, access-controlled `create`/`update` for configuration rows, settings-change logging, `logReturnedRows` (restricted reads), problem format, ring-fencing test pack. **Changed through CRs**: CR-F019-02 (`ai-query`), CR-F019-04 (problem kinds).

**F-007 Document store**: documents gateway `readDocumentDetails` as the user for document sources (SCK-03). **Needed and missing**: a hub route that opens a document (F-024); until then a document source's `link` is the F-024 route shape, recorded as a working value (DEC-F019-09).

**F-008 Security monitoring**: `ai.query` event type, `permissionTest` detail key, `enqueueSecurityEvent`, SYS-011 rule `ai_permission_test_failure`. **Needed and missing**: none; the BFF wiring of the outbox into routes is F-019's (extension).

**F-009 Joiners, movers and leavers**: the mover scenario (`identity.change` mover; `tests/support/f009-change-world.ts`) for T-MOV-01.

**F-013 Record screens framework**: the three record doors (to prove they keep working with AI off or down), the start path `scripts/local-system/system-definition.ts` and `startSystem()`.

**F-043 Scenario engine**: fault switching (`PUT /v1/mock-runs/{runId}/fault`), the door registry and the Retail-side probe (assistant door, FR-034).

**Later features that consume F-019** (nothing is built for them beyond the routes): F-020 and F-030 read `GET /api/v1/ai/field-modes/{table}/{column}` and `GET /api/v1/ai/switch`; F-028 calls `POST /api/v1/assistant/questions`, shows the states, renders `answerText` as plain text (never HTML or markdown links), configures the real agent (knowledge sources without hidden fields, web search off, the change-request topic emitting `srih.writeRefused` (ADR-F019-05), no other tool, action or connector, versioned prompts and topics) — all carried by the roadmap line OI-11 (plan feedback 2 item 14) — and carries NFR-AI-13 text retention (OI-10); F-034 builds the admin screen on the AI control routes and is the proposed cap carrier (OI-09); F-036 measures real timing and runs the sandbox evidence.

**New shared modules named for later features**: `connectors/assistant/` (the only way to reach SYS-009), `mocks/assistant/`, `services/bff/src/assistant/` (ask, source check, AI query entry, AI controls), `contracts/assistant-bff.openapi.yaml` routes.

## Project Structure

### Documentation (this feature)

```text
specs/019-assistant-connector-and-ai/
├── plan.md                      # this file
├── research.md                  # Phase 0
├── data-model.md                # Phase 1
├── quickstart.md                # Phase 1
├── contracts/
│   ├── assistant-copilot-studio.openapi.yaml  # vendor slice; connector and mock both read it
│   ├── assistant-bff.openapi.yaml             # hub routes (ask, AI switch, field modes)
│   ├── assistant-port.md                      # in-process port
│   ├── assistant-seed.schema.json             # sys-009 profile of F-003's mock-seed schema
│   └── assistant-answer-key.schema.json       # assistant answer-key entries
├── architecture/
│   ├── ADR-F019-01-assistant-conversation-interface.md
│   ├── ADR-F019-02-hub-source-check-withholds-whole-answer.md
│   ├── ADR-F019-03-synchronous-question-no-queue.md
│   ├── ADR-F019-04-ai-query-entry.md
│   ├── ADR-F019-05-write-refusal-event-and-dropped-actions.md
│   └── change-requests.md       # CR-F019-01 to CR-F019-04
├── connector-specification.md   # D11 for CON-11
├── mock-specification.md        # D15 for the assistant mock
├── threat-model.md              # D04 (incl. OWASP LLM cases for E09)
├── privacy-assessment.md        # D12
├── ring-fencing-residency.md    # D14
├── nfr-verification-plan.md     # D05
├── test-strategy.md             # D07
├── cost-model.md                # D13
└── checklists/spec-changes.md   # spec changes after G2
```

### Source Code (repository root)

```text
connectors/assistant/                 # NEW, CON-11 (production code)
  ├── SPEC.md                         # pointer to connector-specification.md
  ├── port.ts                         # contracts/assistant-port.md
  ├── settings.ts                     # mode, addresses, limits, location, cross-region, permission and cap flags, request limit, mock run credential (data-model §12)
  ├── conversation-client.ts          # node:https, TLS >= 1.2, x-ms-client-request-id, sends every header of the extra-headers map it is given; no mode check; reads the whole event stream
  ├── reply-reader.ts                 # activities -> message | no_message | write_refused; keeps only message and srih.writeRefused, drops every other type (open string); de-duplicates
  ├── mapping.ts                      # the only place citations become hub identities, and the data-class map read from the contract's x-data-class (data-model §9, §11)
  ├── vendor-errors.ts                # vendor reply -> shared category and whether it may be retried (only time-outs, 429, 502, 503, 504)
  ├── assistant-connector.ts          # askQuestion, health, capabilities; retry, budget, breaker (timeout, unavailable, throttled only), per-user request limit, data-class filter
  └── index.ts                        # createAssistantConnector: the only place the mode is read; builds the extra-headers map and the filter location
mocks/assistant/                      # NEW, test-only, never deployed
  ├── SPEC.md
  ├── server.ts                       # HTTPS loopback 127.0.0.1:3447; routes from the vendor contract; /_srih/health, /_srih/description
  ├── rules.ts                        # AST-01 to AST-11
  ├── answers.ts                      # seed question -> parts for this user -> activity stream
  ├── faults.ts                       # stream-shaped replies for the five fault modes
  └── description.ts                  # version, copied version, rules, what it leaves out
services/bff/src/assistant/           # NEW
  ├── ask-route.ts                    # POST /api/v1/assistant/questions
  ├── ai-switch.ts                    # reads ai.enabled as the user, fail closed
  ├── source-check.ts                 # SCK-01 to SCK-07 (F-006 readOne, F-007 documents gateway)
  ├── ai-query-entry.ts               # one ai.query event + one ai-query access-log entry
  ├── answer-view.ts                  # outcome list (decides no_sources_found for no_message or a message with no text or citation), titles and links from the hub's own reads
  ├── ai-enabled-fields.ts            # the AI-enabled field list (A-06's seven capture-item fields; DEC-F019-07)
  └── ai-controls-routes.ts           # AI switch and field-mode routes (hub administrator only for changes)
services/bff/src/server.ts, start-backend.ts   # route table entries; pass the security-event outbox and CON-11
services/bff/src/api/problem.ts        # CR-F019-04 problem kinds
packages/canonical-model/schemas/access-log-entry.schema.json   # CR-F019-02
data/synthetic/assistant-question-set.ts, assistant-answer-key.ts   # NEW generator modules (SB-01 to SB-05)
data/synthetic/test-plants.ts, generate-pack.ts, reconcile-local-pack.ts, config/pack.json   # FILTER-013, ACCESS-019, 2.6.0, CR-F019-03
specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json   # CR-F019-01
scripts/local-system/system-definition.ts   # assistant-mock part (port 3447) replaces mock-SYS-009 readiness part
mocks/ring-fence-probe/ (adapter registration), mocks/simulation-settings/sim-local.json   # assistant door
tests/{unit,contract,integration,security}/   # F-019 suites (test-strategy.md)
```

**Structure decision**: extend F-002 to F-008, F-013 and F-043. Connector and mock in separate folders (FR-027, SIM-CON-10); product code never imports `mocks/` (dependency-cruiser `product-code-never-imports-mocks`, **Observed**); `connectors/assistant/` imports only itself and `connectors/shared/` (`connectors-are-independent`, **Observed**).

## Requirement-to-design map

| Requirement | Plan section / component | Verification (D07) |
|---|---|---|
| FR-001 | port identity rule; `ask-route.ts` passes the user's token; no call without a user | T-ID-01 |
| FR-002 | port operations; `capabilities()` | T-OPS-01, T-FLT-06 |
| FR-003 | `reply-reader.ts` (maps the vendor shape); `answer-view.ts` (decides `no_sources_found`); contract `AnswerSource` kind rule | T-ASK-01 to T-ASK-04, T-CTR-02 |
| FR-004 | `source-check.ts` SCK-01 to SCK-07; ADR-F019-02; **Decision PF1** | T-SCK-01 to T-SCK-06 |
| FR-005 | mock AST-03, AST-06; seed SB-03; source check | T-OPN-01, T-PERM-01, T-PERM-02, T-PERM-03 |
| FR-006 | no store or cache; new conversation per question | T-NOC-01, T-MOV-01 |
| FR-007 | `ai-query-entry.ts`; ADR-F019-04; CR-F019-02; DEC-F019-13 (requests refused before a valid question exists get F-006's refusal entry only) | T-LOG-01 to T-LOG-03 |
| FR-008 | budget 28,000 ms; attempt setting; P-02 | T-PERF-01, T-FLT-01 |
| FR-009 | retry (time-outs, 429, 502, 503, 504 only), Retry-After (seconds or date), breaker (timeout, unavailable, throttled only), per-user request limit, de-duplication (DEC-F019-06); no retry on the assistant's 400, 401, 403, 404, 500 | T-FLT-01 to T-FLT-05, T-FLT-07 to T-FLT-11 |
| FR-010 | `ai_switched_off`, `ai_unavailable` (including the assistant's 401/403); record doors untouched | T-CTL-01, T-CTL-07, T-FLT-07 |
| FR-011 | `connector-specification.md` | Review E12 |
| FR-012 | one vendor contract; `mapping.ts` | T-CTR-01, T-MAP-01 |
| FR-013 | fault, filter and request-id tests; sandbox parity by a person | T-FLT-*, T-DCF-01, T-RID-01 |
| FR-014 | `index.ts` factory; `selectConnectorMode`; cap flag (A-11); extra headers from settings | T-MODE-01 to T-MODE-03, T-HDR-01; T-SBX-00 (by a person) |
| FR-015 | data-class filter, map read from the contract's `x-data-class`; location given per mode; location and cross-region flags | T-DCF-01, T-MODE-03; T-SBX-00 (by a person) |
| FR-016 | request id through BFF, connector and mock logs | T-RID-01 |
| FR-017 | no other target; answer to the asker only | T-OUT-01 |
| FR-018 | `ai-switch.ts`; `ai-controls-routes.ts` | T-CTL-01 to T-CTL-03, T-CTL-09 |
| FR-019 | `ai-controls-routes.ts`; `ai-enabled-fields.ts` (DEC-F019-07); CR-F019-04 | T-CTL-03 to T-CTL-06, T-CTL-08, T-CTL-10 |
| FR-020 | Withdrawn (SF1 Q4) | — |
| FR-021 | `srih.writeRefused`; every other activity dropped (ADR-F019-05); no platform-side tool or action (threat A-08) | T-WRT-01, T-WRT-02; T-WRT-03 (sandbox, by a person) |
| FR-022 | text passed unchanged; nothing parsed for instructions | T-INJ-01 (every trap document in the seed; a question-text injection case) |
| FR-023 | permission flag; register proposal; who set it recorded | T-MODE-03; T-SBX-00 (by a person) |
| FR-024 | assistant mock; AST-09; reset; status view | T-MCK-01, T-MCK-04 to T-MCK-06 |
| FR-025 | AST-01, AST-03, AST-05 | T-MCK-02, T-MCK-07, T-WRT-01 |
| FR-026 | vendor contract; `description.ts` | T-CTR-01, T-MCK-03 |
| FR-027 | start part; separate folders; inventory | T-START-01, T-MCK-09, T-DCF-01 |
| FR-028 | `assistant-question-set.ts` SB-01 to SB-05; pack 2.6.0 | T-SEED-01 to T-SEED-04, T-MCK-08 |
| FR-029 | question set (data-model §7) | T-SEED-05 |
| FR-030 | `assistant-answer-key.ts` | T-KEY-01 to T-KEY-03 |
| FR-031 | all seeds re-derived | T-SEED-06 |
| FR-032 | real-interface and mock-seed forms equal | T-SEED-07 |
| FR-033 | permission pack 50 × 4 | T-PERM-01, T-CAN-01 |
| FR-034 | probe door adapter; F-006 ring-fencing pack | T-RFP-01 |
| NFR-001 | as FR-008 | T-PERF-01 |
| NFR-002 | start part | T-START-01 |
| NFR-003 | location flag | T-MODE-03; `check_residency.py` |
| NFR-004 | whole suite offline | T-OFF-01 |
| SC-001 to SC-015 | as `test-strategy.md` "Success criteria to tests" | same |

## Architecture views

Context and container views, trust boundaries, data flows and seven sequences (ask and answer; source check withheld; AI switch and field mode; mock start and seed; faults; mode selection; sign-in to the assistant through the on-behalf-of exchange, S7, added after plan feedback 2), each with its failure path: `docs/architecture/architecture.md`, section "10. F-019 assistant connector and AI controls" (updated in this step), and the processing-location table in section 3.

## Integration decisions

**Source**: IA-01 matrix; `integration-catalogue.yaml` SYS-009 (`pattern: "bff + connector"`, `acts_as: "signed-in user (NFR-AI-05)"`).

| Touchpoint | Target | Connector | Pattern | IA-01 row(s) that decided it | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| Ask a question | SYS-009 | CON-11 | BFF + connector | "hub access rules applied to the result"; "token audience other than the service" (Power Platform API, on behalf of the user); "Sensitive or higher, or ring-fenced"; "target throttles" | Built in F-019 (`mocks/assistant`), before the connector (CF-17) | Evo-Sim, by a person, after OI-01, OI-02 (location and cross-region off), OI-05 | `assistant-copilot-studio.openapi.yaml` | 10.4 S1, S5, S7 |
| Check a record source | SYS-006 | CON-08 (F-005) through F-006 `readOne` | BFF + connector | "hub access rules applied" | F-005 records mock | Evo-Sim | F-005 | S2 |
| Check a document source | SYS-004 | CON-05 (F-007) through the documents gateway | BFF + connector | "hub access rules applied" | F-007 documents mock | Evo-Sim | F-007 | S2 |
| AI switch, field modes | SYS-006 | CON-08 (F-005) | BFF + connector | "hub access rules applied" | F-005 | Evo-Sim | F-005 | S3 |
| AI query event, alert | SYS-011 | CON-13 (F-008, outbox) | BFF + connector | "application-only permission" (F-008's service writer) | F-008 | Evo-Sim | F-008 | S1, S2 |

### Direct calls (NFR-INT-06)

None. The web app calls no Microsoft service in this feature.

| Call | Service | Permission (delegated) | No secret needed? | No hub access rule needed on the result? | Register entry |
|---|---|---|---|---|---|
| — | — | — | — | — | — |

**Permissions**: proposed for the register (human-owned), not added by the agent: delegated Power Platform API permission to invoke a Copilot Studio agent as the user **[Confirm name]** (DEC-F019-04, OI-01). It is not a Graph scope; `check_graph_scopes.py` is unaffected. Not used outside simulated mode until approved.

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| CON-11 connector, BFF assistant module | radar backend runtime; LIC-007 | question text (up to restricted), answer text and source ids in transit | Workstation / CI now; UST Azure Australian region when hosted (F-011) | Yes |
| SYS-009 Copilot Studio agent and Microsoft-hosted models (sandbox) | catalogue `residency: "<confirm in-region processing per feature (NFR-AI-01)>"`; radar "residency: <confirm>" | general, general-personal, sensitive, restricted | **Not recorded** (OI-02, MS-27) | Unknown: CON-11 refuses sandbox and live until recorded Australia |
| Assistant mock | radar: mock services (simulation only) | synthetic | Loopback, workstation or CI, port 3447 | Yes (no hub data) |
| Source check reads (CON-08, CON-05) | F-005, F-007 | per record | as those features | Yes |
| AI query entry (access log, security outbox, SYS-011) | F-006, F-008 | security | as those features | Yes (SYS-011 location per F-008) |
| Pack generator and seeds | F-003 | synthetic | Repository / workstation | Yes |
| Build-time content writer (coding agent) | WVR-002 | synthetic content only | Outside Australia, outside the hub boundary | No; covered by WVR-002, no hub data; answers are composed by template (research R-10) |
| Logs and diagnostics | F-002 payload-free | general | as the process | Yes |

## Access design

**Source**: FR-001, FR-004, FR-005, FR-018, FR-019; FS-ACC-03 to FS-ACC-06; F-006.

- **Who may ask**: any signed-in user holding a hub role (F-006 `accessOf`); no role → `403 not_allowed`, logged. The hub administrator and UST support administrator may ask but receive no business record (every known question gives `no_sources_found`: the mock's access copy and the source check both refuse them).
- **As the user**: the assistant call, every source read and every setting read use the asker's identity; no service identity reads a business record.
- **Twice-checked**: the assistant trims; the hub re-checks every source with F-006's one decision (SCK-02, SCK-03); any failure withholds the whole answer; `denied` wins over `withheld_unapproved_source` (SCK-07).
- **Hidden fields**: never given to SYS-009 (seed SB-03; F-028's knowledge configuration), never returned, for any user, column profile or not (SF1 OI-03). Titles come from the hub's read, which masks hidden fields (F-006).
- **Same reply for hidden and unknown**: `no_sources_found` with the same body, and the mock adds no delay for trimmed parts (AST-04).
- **AI controls**: reading the switch or a mode needs a hub role; changing them needs `hub_administrator` (F-006 configuration grant); refusals logged.
- **No kept reply**: nothing is cached or replayed (P7 kept-reply rule).

Detail: `ring-fencing-residency.md`.

## Threat model summary

Full model: `threat-model.md`. Top items:

| Threat | Control | Test |
|---|---|---|
| A service identity asks and the hub filters afterwards | Port refuses `service`; no call without a user | T-ID-01 |
| The assistant cites a record the user may not open | Hub source check; whole answer withheld; alert | T-SCK-01, T-PERM-01 |
| "Not found" treated apart from "refused" reveals a hidden record | Not found as the user = `denied` + alert (PF1) | T-SCK-06 |
| On-behalf-of exchange: wrong audience, token kept too long or shared, credential leaked (sandbox) | One audience and permission; memory-only cache to `exp`; credential in the key store, exchange only | T-OBO-01 (security lead, before the first sandbox run) |
| The assistant's 401/403 shown as a hub sign-in failure | Mapped to `200 ai_unavailable` | T-FLT-07 |
| Answer text carries a hidden or restricted source's content | Whole answer withheld on any failure; no hidden field in what SYS-009 is given | T-SCK-04, T-OPN-01 |
| Existence of a hidden record revealed | Same reply and timing class as an unknown question | T-PERM-03 |
| Prompt injection in a question, a source or an answer | Text is data; no tool, write or action ever executed | T-INJ-01, T-WRT-02 |
| The real agent writes or acts through its own platform-side tools, actions or connectors (LLM06, A-08) | Certification item: no tool, action or connector except the change-request topic; F-028 configures the agent so (OI-11) | T-WRT-03, T-SBX-00 (by a person, sandbox) |
| Answer text drawn from content the agent did not cite (A-05) | Unprovable in simulation; a sandbox permission-pack criterion | T-SBX-01 (by a person) |
| Unbounded AI spend | Sandbox and live refused while no cap is in force (A-11); simulated mode costs nothing | T-MODE-03 |
| Question or answer text leaks into logs | Text-free event and access-log entry; payload-free diagnostics | T-LOG-01 |
| Real token accepted by the mock | Mock JWT and run credential only | T-MCK-02 |

## Performance and reliability

| Budget or target | How it is met | How it is tested |
|---|---|---|
| NFR-PERF-05 **[Proposed]**: 30 s for 90% | Budget 28,000 ms per question; mock answers at once | T-PERF-01 (65 questions once each; P-02) |
| FR-008: attempt limit < 10 s slow mode in the test | Attempt limit is a setting (20,000 ms default); the slow test sets 8,000 ms | T-FLT-01 |
| SIM-MCK-14: 5-minute ready | Assistant mock loads one seed | T-START-01 |

| Dependency down | What still works | What the user is told |
|---|---|---|
| Assistant down (502, 503, 504 after the retry) | Every record door (F-005, F-006, F-013) | `ai_unavailable` ("AI unavailable") |
| Assistant answers 404 or 500, or refuses the connection | As above; no retry (IA-09) | `ai_unavailable` at once |
| On-behalf-of exchange fails (sandbox) | As above; no assistant call (architecture S7) | `ai_unavailable` (200) |
| Assistant failing repeatedly | As above; breaker open 30 s, no call made | `ai_unavailable` at once |
| Assistant slow | As above | `timeout` (504) after the budget; never a partial answer |
| Assistant throttled | As above | `throttled` (429 + Retry-After), at once when the wait ≥ time left |
| Assistant refuses the user's delegated token (401 or 403) | As above; no retry | `ai_unavailable` (200), never a hub 401/403 |
| AI switched off | As above; nothing sent | `ai_switched_off` |
| Records store down during the source check | Nothing shown | `503 unavailable`; no partial answer |
| Access log or event outbox not writable | Nothing shown | `503 unavailable` (F-006 fail-closed log rule) |
| Assistant mock not ready at start | — | `npm run start:local` exits unsuccessfully |

## Cost, run and support impact

- **Cost model (D13)**: build is engineering effort only (a person's time, not priced here). Run cost in this build is **zero**: simulated mode uses no tenant and no licence, and CON-11 cannot leave simulated mode while no AI spend cap is in force (A-11). Three-year run cost attributable to F-019 in this build: **zero**, for that reason. Copilot Studio usage (LIC-004, `held: to_confirm`) begins only when a person enables sandbox after OI-05 closes; its quantity and price are OI-05's (product owner, cost owner), not invented here. No new licence type. Detail: `cost-model.md`.
- **Proposed class** (finance confirms): build only; no run line until OI-05.
- **Cost owner**: `cost-owner` in `licence-consumption-register.yaml`.
- **Support and monitoring**: payload-free diagnostics per call (F-002); the AI query entry and the AI permission test failure alert in SYS-011 (F-008); the mock's status view. Production monitoring is F-011.
- **Rollback**: revert the feature's merge commit. This removes the connector, mock, BFF module and routes, the generator extension, the probe door and the four CR changes together, restores pack `2.5.0` and its 25 seeds (then `npm run generate` to confirm), and removes the `ai.enabled` row from the seed. No tenant, store or cloud resource changes in simulated mode; no data migration; F-005's tables are unchanged. Access-log entries with action `ai-query` written in a simulated run disappear with the run. A partial rollback (keeping the pack, removing the connector) is not supported: seeds and code move together. Features that later call the routes (F-020, F-028, F-030, F-034) would need reverting first.

## Decisions and waivers

Owners are roles; under WVR-001 the product owner holds the tech lead, architect, security lead and compliance owner roles. A decision that needs a person's later action keeps an owner and a gate and is not marked satisfied.

| ID | Summary | Owner | Gate | Status |
|---|---|---|---|---|
| SF1, SF2, SF3 | Spec decisions (Q1 to Q9, OI-03, A-11 to A-13) | Product owner | G2, 2026-12-05 | **Decided**, applied |
| G2 note | Hidden-field canaries stay out of the seed; G2-pack §4 and Sources line | Product owner | G2, 2026-12-05 | **Decided**, applied ("G2 carry-ins") |
| ADR-F019-01 | Copilot Studio conversation interface as the user; one conversation per question; one contract | Architect | G3 | Proposed |
| PF1 | Plan feedback 1: blocking finding (option (a), fail-closed) and items 1 to 8 | Coordinator under DLG-001 for the product owner; PF1 owned by the security lead | G3, 2026-12-05 | **Decided**, applied ("Plan feedback 1") |
| ADR-F019-02 | Hub source check withholds the whole answer; not found = access failure (PF1) | Architect; security lead (DEC-F019-05) | G3 | Proposed (DEC-F019-05 decided) |
| ADR-F019-03 | Synchronous question, no queue (IA-07 deviation) | Architect | G3 | Proposed |
| ADR-F019-04 / CR-F019-02 | AI query entry = `ai.query` event + `ai-query` access-log entry | Architect; security lead | G3 | Proposed |
| ADR-F019-05 | Write refusal by `srih.writeRefused` event; actions dropped | Architect; F-028 configures the topic | G3 | Proposed |
| CR-F019-01, 03, 04 | Seed schema, reconcile rules, problem kinds (additive) | Architect | G3 | Proposed |
| DEC-F019-01 | Pack `2.5.0` → `2.6.0` (A-04; **Observed** 2.5.0 on this branch); T002 re-reads the base version and raises the minor from what it finds; if a later merge changes a test user's `hubUserId`, T002 names the replacement by the A-13 rule | Product owner | Before implement | Proposed |
| DEC-F019-02 | Four test users unchanged: `…ac15e6d010c5`, `…1c38d549135e`, `…c47f46ebfaf4`, `…3e7f5db32526` (**Observed** in 2.5.0, first of each kind; A-13) | Tech lead | G3 | Proposed (confirms A-13) |
| DEC-F019-03 | ACCESS-019: visible to user 1, hidden from user 3; item a Network Sensitive document also routed to SYS-004 (A-08) | Tech lead; security lead | G3 | Proposed |
| DEC-F019-04 | Delegated Power Platform permission for CON-11 proposed for the register; `CON11_PERMISSION_APPROVED` stays false until approved | Security lead; architect | Before G3 (record, OI-01); approval before sandbox | **Open** |
| DEC-F019-05 | "Not found as the user" (record or document, deleted or hidden) is an access failure: `denied` and the alert. An archived record the user may still open is `withheld_unapproved_source`, no alert. The spec is changed to match (FR-004, edge case, Story 2 scenario 6, SC-012, A-12) | Security lead (recorded by the coordinator, **Decision PF1**) | G3; confirmed by the security lead before G5 | **Decided** (PF1); confirmation before G5 open. For that confirmation (plan feedback 2 item 19, E09-08): a withheld answer weakly signals that the assistant found *something* when its trimming fails; the security lead weighs this when confirming |
| DEC-F019-06 | Limits: attempt 20,000 ms (test 8,000), budget 28,000 ms, 1 retry only for a time-out, 429, 502, 503, 504 (never 400, 401, 403, 404, 500; plan feedback 2 item 2), 500 ms back-off doubling with 20% jitter, Retry-After in seconds or as a date, breaker 5 / 30,000 ms counting only `timeout`, `unavailable`, `throttled`; per-user request limit (`createPerUserRateLimiter`; simulated 1,000 per second, sandbox value set by a person from the vendor's limits); question ≤ 2,000 characters; ≤ 167 sources (CR-F016-10); answer ≤ 20,000 characters | Architect (retry and breaker sets decided by **Decision PF2**) | G3 | Proposed (retry and breaker sets **Decided**, PF2) |
| DEC-F019-07 | **Assumption (most restrictive, plan feedback 1 "anything else")**: field modes are read and written only for the AI-enabled field list in `ai-enabled-fields.ts`, which holds exactly A-06's seven `capture-item` fields; every other pair, hidden fields included, is `400 bad_request`. A later feature adds a field by changing the list in its own reviewed change. Replaces "any canonical field" (plan review: wider than FR-019) | Product owner | G3 | Proposed (assumption) |
| DEC-F019-08 | Assistant mock on loopback port 3447 (3445 and 3446 are F-017's Outlook mocks; moved in the 2.8.0 rebase round, for re-approval at G5), own HTTPS listener (shared certificate script) | Tech lead | G3 | Proposed |
| DEC-F019-09 | Source `link`: records → F-013 record page route; documents → F-024's route shape as a working value until F-024 | Architect | G3; F-024 confirms | Proposed |
| DEC-F019-10 | **[Confirm]** vendor facts (research R-01, R-02, R-06, R-07; contract header) checked against Microsoft's documentation | Architect (a person confirms) | Before the first sandbox run | **Open** |
| DEC-F019-11 | Contract lint not run (Spectral not installed), and the four contract files not parsed in the author's sessions (the parse command needed a permission that was not granted). Most restrictive handling: GTE-ARCH-03 is **not** marked passed at G3; the first implement task parses and validates all four files (and the `AnswerSource` rule, T-CTR-02, and `x-data-class` on every property, T-DCF-01 (b)) before any code uses them. The JSON schema validator must accept the `x-data-class` keyword (registered as an annotation keyword, not by turning strict mode off). A person runs Spectral | Tech lead | First implement task (parse); G5 (lint) | **Open** |
| DEC-F019-12 | Answers composed by template from non-hidden fields of their sources; the six-week answer computed from the records seed (research R-10) | Product owner | G3 | Proposed |
| DEC-F019-13 | FR-007's "every question" is a request that has passed sign-in and hub-role checks. 401 (no token), 403 (no hub role) and the BFF's own 429 rate limit give F-006's refusal entry and no AI query entry; SC-010's test (T-LOG-01) counts over requests that pass those checks; T-LOG-03 proves the refusals | Product owner (plan feedback 1 item 2) | G3, 2026-12-05 | **Decided** |
| DEC-F019-14 | Tasks stage: 40 tasks or fewer; no task edits `spec.md` after G3 (any spec wording change goes to `implementation-notes.md` for re-approval at G5) | Product owner (plan feedback 1) | G4 | **Decided** |
| PF2 | Plan feedback 2: E12 B1, B2, W1 to W10 and E09-01 to E09-08 (items 1 to 19) | Coordinator under DLG-001 for the product owner | G3, 2026-12-05 | **Decided**, applied ("Plan feedback 2") |
| DEC-F019-15 | **Assumption (most restrictive, plan feedback 2 "anything else")**: a refused or reset connection is not retried; only the five cases PF2 names are | Architect | G3 | Proposed (assumption) |
| DEC-F019-16 | **Assumption (most restrictive, plan feedback 2 "anything else")**: the vendor error `message`, `suggestedActions` and `attachments` are classed `restricted` (PF2 named only the error `code`); the seed's `records` array is classed `restricted` as a whole because it keeps F-003's record shape; `link` in `AnswerSource` is classed `restricted` with `title` | Architect; compliance owner | G3 | Proposed (assumption) |
| OI-11 | Roadmap line: F-028 carries plain-text rendering, hidden fields out of knowledge sources, web search off, the `srih.writeRefused` topic, no other tool or action, versioned prompts (**Decision PF2** item 14) | Product owner | Next replanning; before F-028's spec gate | **Open** |
| Sandbox flags | Each `CON11_*` sandbox flag recorded with who set it and its record entry (data-model §12; **Decision PF2** item 16); T-SBX-00, T-SBX-01, T-WRT-03 by a person | Security lead | Before the first sandbox run | **Open** |
| P-01 | No text in the mock's status view | Tech lead | G3 | Proposed (confirmed by approving G3) |
| P-02 | 90% within 30 s measured over the seeded set at normal mock speed, plus delay tests | Tech lead | G3 | Proposed (confirmed by approving G3) |
| OI-01, OI-02, OI-04, OI-05, OI-07, OI-08 | As spec | As spec | As spec | **Open** |
| OI-06, OI-09, OI-10 | Roadmap lines for replanning; OI-09 sandbox-evidence item due before F-019's convergence gate | Product owner; cost owner | Replanning; before G6 | **Open** |
| E09 | OWASP Top 10 for LLM applications review of this plan (SC-25; spec governance flag unchanged) | Coordinator (plan feedback 1 item 8) | Before G3 approval | **Run** 2026-12-05: 0 blocking; E09-01 to E09-08 decided by PF2 items 12 to 19 and applied |
| E12 | Connector specification review (`connector-specification.md`, FR-011) | Coordinator (plan feedback 1 item 8) | Before G3 approval | **Run** 2026-12-05: 2 blocking (B1, B2) and W1 to W10, decided by PF2 items 1 to 11 and applied |
| NFR-AI-11, NFR-AI-12 / MS-29 | AI approvals (before Production; whether D7's assistant counts as new) | Product owner; client | G7 | **Open**, flagged |
| WVR-001 | Single approver (to 2027-03-31) | — | — | In force |
| WVR-002 | Build-time writing of synthetic content by the coding agent | — | — | In force |

No new waiver is requested.

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| `connectors/assistant/` | FR-001 to FR-017, FR-021 to FR-023 | None; CF-17 requires a connector |
| `mapping.ts` (citations and the data-class map from the contract) | FR-012, FR-015 | Trusting titles (not checkable); a second copy of the classes in code (two places to change) |
| `reply-reader.ts` (keep message and write refusal, drop every other type, de-duplicate) | FR-009, FR-021 | Passing activities through (would let an action reach a caller) |
| `mocks/assistant/` | FR-024 to FR-027 | F-002's generic seeded part (cannot copy real addresses or apply per-user parts) |
| `source-check.ts` | FR-004 | Trusting the assistant's trimming (FS-ACC-06 needs the hub's check) |
| `ai-query-entry.ts` and CR-F019-02 | FR-007 | One event per source (breaks "exactly one") |
| AI control routes | FR-018, FR-019 | Widening F-006's access-settings route (mixes access and AI settings) |
| Generator modules | FR-028 to FR-032 | Hand-written seed (forbidden, SYN-SEED-01) |
| CR-F019-04 problem kinds | FR-009, FR-019 | Reporting timeouts and bad data as `unavailable` (the caller must be told which) |

Not added: an SDK package, a queue, a cache, conversation state, a hub table, a spend meter (OI-05), an admin screen (F-034), an Ask pane (F-028). No layer without a requirement remains.

## Complexity Tracking

No constitution violation; nothing to justify. One standard deviation (IA-07) is an ADR for the architect.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/019-assistant-connector-and-ai/spec.md` | G2-approved `af7864da241b`, changed at plan (G2 note; PF1; PF2) | `8ab43460ad0d` |
| `specs/019-assistant-connector-and-ai/clarifications-pending.md` | 2026-12-05 (A-12 row marked as changed by PF1) | `76d360c7a97f` |
| `specs/019-assistant-connector-and-ai/reviews/spec-review.md` | Review pass 5 | `eb6c0a138681` |
| `governance/approvals/019-assistant-connector-and-ai/G2.yaml` | 2026-12-05 | `5461a6ab159f` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `docs/architecture/architecture.md` | before this change | `56910bbc11e4` |
| `docs/architecture/architecture.md` | after this change (section 10, revised for plan feedback 1 and 2; S7 added) | `1a8693300fdf` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/business-intent.md` | 1.0 | `4062d4989d2c` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `d3ee08d550c9` |
| `governance/standards/licence-consumption-register.yaml` | Unversioned | `edae012c8463` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `prompts/apply-feedback.md` | Unversioned | `47bed2215f50` |
| `specs/019-assistant-connector-and-ai/review/plan-feedback-1.md` (**Decision PF1**) | 2026-12-05 | `610e050be1c8` |
| `specs/019-assistant-connector-and-ai/reviews/plan-review.md` | Independent plan review, pass 2 (0 blocking) | `9882f1d85789` |
| `specs/019-assistant-connector-and-ai/review/plan-feedback-2.md` (**Decision PF2**) | 2026-12-05 | `1465d6ad0a49` |
| `governance/packs/019-assistant-connector-and-ai/reviews/E09-ai-feature-safety-review.md` | E09, 2026-12-05 | `52ae4bad420f` |
| `governance/packs/019-assistant-connector-and-ai/reviews/E12-integration-connector-review.md` | E12, 2026-12-05 | `ead73edf09d9` |
| `connectors/shared/retry.ts`, `connectors/shared/rate-limiter.ts` (observed only) | F-002 | `32e3f5ef86fb`, `3aa95822eba0` |
| `connectors/record-store/mapping.ts` (observed only) | F-005 | `82cd5d722a3e` |
| `data/synthetic/test-plants.ts` (plant shape, observed only) | Pack 2.5.0 | `c2ebbc62c026` |
