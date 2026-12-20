# Implementation Plan: Assistant Interface for Other Assistants

**Branch**: `sdd/F-029` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md) (approved at G2, `0e69d7cda069`; not changed at this stage, see `checklists/spec-changes.md`)

**Input**: Feature specification from `specs/029-assistant-interface-for-other/spec.md`. Depends on: F-028 (`features.yml`), which itself builds on F-019. Builds on merged F-003 to F-010, F-013, F-019, F-028, F-043 and F-048 (spec A-01).

**Labels**:
- **Source**: a baseline or approved artefact, with its ID.
- **Decision**: a person's decision, with owner and date.
- **Proposal**: this plan's own suggestion; approving G3 confirms the ones marked so.
- **Assumption**.
- **Observed**: checked in this checkout on 2026-12-20.
- **[Confirm]**: a vendor fact a person checks before the first sandbox run.

Every choice is a named decision `DEC-F029-nn` with an owner and a gate. None that is undecided is marked satisfied.

## Summary

**Source**: FR-001 to FR-030, NFR-001 to NFR-004; FS-ASK-05, FS-ASK-06; CON-18; MS-37.

F-019 built the hub's one checked path to its assistant, and F-028 gave people the Ask pane. F-029 adds the third door FS-ASK-05 names. Another assistant asks **as the signed-in user**, gets only what that user would get, and only when the reply is wholly `general` or `sensitive`; otherwise it gets "ask in the hub". It can never create or change a record. F-029 adds:

1. **CON-18**, the module `services/bff/src/assistant-interface/` (ADR-F029-01):
   - two operations, `POST /api/v1/assistant-interface/questions` and `GET /api/v1/assistant-interface/operations`, plus the shared health checks;
   - order of checks IFC-01 to IFC-12;
   - the reply-class rule RCL-01 to RCL-09;
   - the name check NCK-01 to NCK-05, run as the user (ADR-F029-04);
   - one mapping, `reply-mapping.ts`;
   - fixed messages;
   - the `CON18_*` mode settings, simulated only.
2. **The asking assistant comes from the token** (ADR-F029-02):
   - the BFF reads `azp`;
   - a client-class step on **every** route refuses an assistant client's token outside the interface, and any token with no client;
   - the hub-client list and the approved-assistants list sit in environment profile 1.5.0, which holds only the mock's identities.
3. **The AI query entry** gains `askingAssistant` and the outcome `ask_in_hub` (ADR-F029-03).
4. **The assistant client mock** `mocks/assistant-client/` (SIM 5.17), started with the other mocks, reading the same contract file.
5. **The generator extension**:
   - `sys-018` grows to 20 questions with scope, sensitivity, responsible person and viewers;
   - delivery markers;
   - answer-key entries per connector test and user, with the reply's class;
   - `sys-009` additions;
   - test-only class cases;
   - the next free pack version;
   - all seeds re-derived.
6. The interface as a **ring-fencing surface** and a **probe door**, and a **sandbox hand-off** (written at implement).

Nothing goes live, and nothing leaves simulated mode. The catalogue marks SYS-018 `not_approved`.

## G2 carry-ins (first step of this stage)

The G2 approval (`governance/approvals/029-assistant-interface-for-other/G2.yaml`, `97adbe359aad`, 2026-12-20, product owner) has **no conditions**. It confirms the Q6 and Q8 defaults and accepts one trade-off (Decision SF2). It gives five wording rulings for the plan. All five are applied in the plan documents. `spec.md` is not edited, so that G2 stays valid; the rulings wait for the next spec edit (`checklists/spec-changes.md`):

1. **Hub-client list** in reviewed configuration: environment profile 1.5.0 `identity.hubClientIds` (ADR-F029-02, data-model §7).
2. **Hash of `review/spec-feedback-2.md`**: `f568bf71a300` ("Sources used" below and the G3 pack).
3. **Story 2 scenario 14**: entries identical in outcome and records used; the pair uses the same mock reply (data-model §5, T-NAME-02).
4. **Story 1 meetings example**: the first build answers `ask_in_hub` where interaction sources are cited (data-model §9.2, T-ASK-04).
5. **Privacy assessment** names the hidden-person-in-a-title trade-off (`privacy-assessment.md` §2; R-29-02).

## Technical Context

**Language/Version**: TypeScript 5.9.3 (strict) on Node.js 24.18.0, npm 11.16.0 (**Observed** `package.json` engines).

**Primary Dependencies**: existing pins only (**Observed** `package.json`, `98ef4c10c8d3`):
- runtime: `jose` 6.2.19 (token check), `ajv` 8.17.1 with `ajv-formats` 3.0.1 (profile and contract validation), `yaml` 2.8.0;
- development: Vitest 4.0.15, tsx 4.20.6, openapi-typescript 7.13.0, dependency-cruiser 18.9.0, @playwright/test 1.65.1 (not used by F-029).

**F-029 adds no package.** The `package.json` change (CR-F029-07) is to scripts only: a new `assistant-client` script, and `generate:api-types` gains one contract. `package-lock.json` is unchanged; the G5 reviewer confirms this (E07).

**Storage**: none new. No table or column. AI query entries keep going to F-006's access log and F-008's outbox, with one more key-value pair in `detail`. No question or answer text is kept by the hub. The client mock's run record is git-ignored and run-only.

**Testing**: Vitest unit, contract, integration (started system) and security suites; F-019's 50 × 4 permission pack re-run through the interface; the probe. Detail: `test-strategy.md`.

**Target Platform**: developer workstation and CI in simulated mode. Sandbox only by a person, after OI-02 to OI-04 close and every FR-012 condition is recorded.

**Project Type**: one BFF route group (inbound connector), an additive change to the shared sign-in step, a profile schema minor version, a test-only mock client script, and a build-time generator extension.

**Performance Goals**:
- ≥ 90% of replies within 30 s (NFR-PERF-05 **[Proposed]**; F-019's 28,000 ms budget unchanged); deferred to the end-to-end pass (P-01);
- all mocks ready within 300 s (SIM-MCK-14).

**Constraints**: synthetic data only; read-only; `general` and `sensitive` out only; question of 1 to 2,000 characters with no other property; simulated mode only; no outbound call to any assistant.

**Scale/Scope**:
- 20 CON-18 questions (5 write attempts, 5 out of scope, 10 in scope) plus 2 fault fixtures;
- 4 test users;
- 200 permission-pack asks;
- the class cases of data-model §9.6;
- 25 seed files re-derived (**Observed**: 24 `sys-NNN.json` plus `sys-001-changes.json`);
- BFF routes checked by T-AUTH-04: the full route table (**Observed** `server.ts:176-225`, `register-doors.ts:56-74`, elevation routes).

**Commands** (all existing, **Observed** in `package.json`, except `assistant-client`, which is added by CR-F029-07):

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Test (Vitest, all suites) | `npm test` |
| Generate pack, seeds, answer key | `npm run generate` |
| Validate pack | `npm run validate` |
| Reconcile | `npm run reconcile` |
| Generate API types | `npm run generate:api-types` |
| Start everything (simulated) | `npm run start:local` |
| Assistant client mock (new) | `npm run assistant-client -- --run <id> [--user <key>] [--describe]` |
| Ring-fence probe | `npm run probe` |
| Residency check | `python3 governance/scripts/check_residency.py` |
| Graph scope check | `python3 governance/scripts/check_graph_scopes.py` |
| Secret scan | `gitleaks` (**not installed** in this checkout, as F-019 and F-028 recorded; a person runs it by G5) |

## Constitution Check

*Gate before Phase 0; re-checked after Phase 1.* Every principle of `.specify/memory/constitution.md` 1.4.0 (`973481983343`) is mapped to its control in `governance/gates/gate-catalogue.yaml` (`06b04dc70974`) and to where the evidence is. "No catalogue control" is stated where the catalogue has none.

| Principle | Control(s) | How the plan meets it | Evidence | Status |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Every FR, NFR and SC maps to a design element and a named test | "Requirement-to-design map"; `test-strategy.md` "Success criteria to tests" | PASS at G3; GTE-SPEC-02 checked at G4 |
| P2 Readable by the pair | GTE-READ-01 | One module folder with one file per rule set (IFC route, RCL, NCK, mapping, messages, settings, operations); rule ids in code and tests | Project Structure; `data-model.md` | PASS at plan; confirmed at G5 (E06) |
| P3 Simplest approved solution (with the reuse rule) | No catalogue control | **Reused**: F-019's `askAssistant`, outcomes, source check, AI query entry, CON-11, assistant mock and fault modes; F-028's messages, `declined` outcome and question kinds; F-004's token check and identity mock; F-006's records gateway, refusal log, problem format and surface list; F-043's probe; F-013's started system; F-003/F-048's generator and seed loader. **New**: the interface module, the client-class step, two profile lists, `askingAssistant`, `ask_in_hub`, the client mock. No new package or process | "Simplicity check"; `architecture/change-requests.md` | PASS (E06 at G5) |
| P4 Deliberate boundaries | GTE-ARCH-01, GTE-INT-05 | Other assistant → BFF interface → F-019 path → CON-11 only; the hub calls no assistant; no direct call | "Integration decisions"; architecture §35 | PASS |
| P5 Contracts before implementation | GTE-ARCH-03 | `contracts/assistant-interface.openapi.yaml` 1.0.0 and the deltas in `contracts/changes-to-other-features.md` are written before code; a contract test first for every delta (T-CTRD-01) | `contracts/` | **NOT RUN (lint and parse)**: Spectral is not installed, and the parse commands (Node `yaml`, Python `yaml`) needed a permission that was not granted in this session; the file was read by eye only. P5 is **not** marked passed. DEC-F029-08: the first implement task validates every new and changed contract file (T-CTRD-02); a person runs the lint by G5 |
| P6 Identity and security by default | GTE-SEC-03 (G3); GTE-SEC-01, GTE-SEC-02, GTE-SEC-04 (G5) | GTE-SEC-03: `threat-model.md` covers B7 (new), the sign-in check on every route, the name read, the profile lists, the AI path (OWASP LLM) and the mock. Every read is as the signed-in user, the name check included. **Service identity use listed**: none new; F-006's access-log writer and F-008's outbox writer (existing, create-only) write the entry. No secret in browser code; no new scope | `threat-model.md`; T-AUTH-01 to 07, T-NAME-02 | GTE-SEC-03: evidence ready for the security lead at G3 (the security lead decides) |
| P7 One access rule on every surface | GTE-RF-01 | The interface returns only F-019's checked reply; RCL can only remove; a new surface in the ring-fencing list and a probe door; refusals never show existence | `ring-fencing-residency.md`; T-FENCE-01, 02; T-NAME-02 | **Condition**: simulated early warning only (P18); sandbox evidence waits on OI-02 to OI-04 |
| P8 Privacy and accountable AI | GTE-PRV-01, GTE-INT-06 | Only `general` and `sensitive` leave; names of people the user may open block a reply; nothing kept; entries name the asking assistant; residual risks R-29-01 to R-29-04 stated | `privacy-assessment.md` | **Condition**: the compliance owner decides OI-04, OI-08, R-29-02 and PRV-29-01; E09 for this feature is not yet run (DEC-F029-10) |
| P9 Data stays in Australia | GTE-RES-01 | Every component's location recorded; start refused if CON-18's location is recorded outside Australia; sandbox and live need it recorded as Australia | "Processing location" | **Condition**: SYS-018's location is not recorded (OI-03); simulated mode sends nothing off the machine |
| P10 Test first, synthetic data, served when started | GTE-SPEC-02, GTE-DATA-01, GTE-ARCH-03, GTE-TEST-01 | Every test fails before its code; data only from the generator; the interface is reached through `startSystem()` and the served-contracts inventory (CR-F029-07); the client mock is a started part | `test-strategy.md` | PASS at plan; GTE-TEST-01 parity job `not_built` |
| P11 Resilience and clear failure | No catalogue control | A fixed outcome for every failure; never a partial answer; the rest of the hub keeps working | "Performance and reliability"; T-FLT-01 | PASS |
| P12 Performance within budget | GTE-PERF-01 | F-019 budget; one extra paged read for the name check | `nfr-verification-plan.md` | **Condition**: real timing deferred (P-01) |
| P13 Accessibility | GTE-A11Y-01 | **Not applicable**: F-029 adds no screen. The other assistant's own interface is outside the hub; the messages are plain English at about Year 8 (F-028 wording) | data-model §3 | N/A (reason stated) |
| P14 Cost is a design input | GTE-COST-01 | Run cost zero in this build; Copilot Studio usage only after a person enables sandbox with a spend cap; Copilot licences are the client's (C-2) | `cost-model.md` | **Condition**: cap carrier F-034 (F-019 OI-05, OI-09); E14 not yet run (DEC-F029-10) |
| P15 Approved technology only | GTE-ARCH-04 | No new technology. Radar: "Microsoft 365 Copilot and local user agents" is `trial`, `proposed`, with the note "built and tested with a stand-in client (CON-18)" (**Observed** `technology-radar.yaml:56`), which is exactly this build | `package.json` (no dependency change) | PASS |
| P16 Client-neutral core | GTE-ARCH-02 | Client ids and the approved list are environment-profile settings, not code | data-model §7 | PASS |
| P17 Architecture artefacts current | No catalogue control | `docs/architecture/architecture.md` gains §15 (context, containers, boundary B7, flows, six sequences each with failure paths), a §1 scope paragraph and §3 rows | `docs/architecture/architecture.md` | PASS |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | CON-18 and its mock (SIM 5.17) are built together and read one contract; three modes, one setting; certification needed for live; evidence only from sandbox | `connector-specification.md`, `mock-specification.md` | PASS for simulated scope; E12 not yet run (DEC-F029-10) |
| P19 Nothing leaves on its own | GTE-INT-04 | The hub never calls the other assistant; replies only answer the user's own request | T-OUT-01 | PASS |
| P20 Authoritative records in approved homes | GTE-ARCH-02 | No copy of records, questions or answers; lists in the reviewed profile | `data-model.md` | PASS |

**Post-design re-check**: no breach found and no waiver needed (no F13).
- Conditions, not passes: P7 (simulated early warning), P8 (compliance decisions; E09), P9 (SYS-018 location), P12 (timing), P14 (cap carrier; E14), P18 (E12).
- **Not run**: P5 contract lint and parse (DEC-F029-08).
- The reviews E02/E03, E04, E07, E09, E12 and E14 are the coordinator's to arrange; a builder does not arrange its own review.

## Cross-feature dependencies

**F-028 Ask in plain English** (the declared dependency).
- **Consumed**: the `declined` outcome and its handling (ADR-F028-01); the pane's message wording (F-028 `data-model.md` §6, reused word for word, T-ASK-05); the off-topic and opinion prompts (`data/synthetic/plants/assistant-prompts.json`); question kinds and the rules SB-06 to SB-08; the rule "a client treats an unknown outcome as a non-answer" (F-019 contract 1.2.0, which binds the pane for `ask_in_hub`, though the pane never receives it); the pack version rule (DEC-F028-01).
- **Not changed**: F-028's contracts and the pane.
- **Needed and missing**: none.

**F-019 Assistant connector and AI controls** (through F-028).
- **Consumed**:
  - `askAssistant` and its types (`ask-route.ts:32-67, 119`);
  - outcomes and `resultsOf` (`answer-view.ts`);
  - SCK-01 to SCK-07 (`source-check.ts`);
  - `writeAiQueryEntry` (`ai-query-entry.ts`);
  - CON-11 with its per-user limit, budget and breaker;
  - the assistant mock (AST-01 to AST-12, fault modes, port 3447);
  - `assistant-question-set.ts` and `assistant-answer-key.ts` (`ASSISTANT_TEST_USERS`, `SIX_WEEK_QUESTION`, the permission pack);
  - `tests/helpers/assistant-ask.ts` and `assistant-mock-harness.ts`.
- **Changed through CRs**: CR-F029-01 (hook, export) and CR-F029-02 (entry, outcome).
- **Needed and missing**:
  - (a) the sandbox on-behalf-of token source (F-019 T043), so no sandbox evidence is possible (OI-02);
  - (b) the AI spend cap (F-019 OI-05, carrier F-034), which blocks sandbox (FR-012).

**F-004 Sign-in**: `auth-decision.ts`, `token-verifier.ts`, `jose-token-verifier.ts`, the auth log, and the identity mock (`token-claims.ts`, `test-token-routes.ts`). **Changed through CRs**: CR-F029-03 and CR-F029-05.

**F-010 Web app shell**: the environment profile schema and loader. **Changed through CR**: CR-F029-04 (1.4.0 → 1.5.0).

**F-005 / F-006 Records and access**: the records gateway list read as the user (name check), `readOne` (source check, unchanged), `logRefusal`, the problem format, `RING_FENCING_SURFACES` (CR-F029-06), and the record page link on open (F-006 AM-04).

**F-007 Documents**: document sources through F-019 (unchanged). Document links point to F-024's route shape (F-019 DEC-F019-09), as for the pane.

**F-008 Security monitoring**: the `ai.query` event, the outbox and the `ai_permission_test_failure` rule (T-WITH-01). **No rule change**: `repeated_denials` counts only `access.denied` (T-LOG-04).

**F-009 Joiners, movers and leavers**: the membership step applies to interface calls unchanged (spec edge case "a user who has left or moved").

**F-013 Started system**: `startSystem()`, `system-definition.ts` and `served-contracts.ts` (CR-F029-07).

**F-043 Scenario engine and probe**: `DoorId`, the door registry, `NOTHING_GIVEN` and fault switching (CR-F029-06).

**F-003 / F-048 Generator**: `generate-pack.ts` (`attachWriteAttempts`, :522-534, replaced by CR-F029-08), `derive-seeds.ts` (unchanged), `test-plants.ts`, name screening, reconcile, and `mocks/shared/seed-loader.ts` (`assertSeedPackVersion`).

**F-036 Pilot readiness** (not a dependency): the proposed carrier of the seven-year rule for AI query entries (F-028 DEC-F028-07; DEC-F029-09) and of real timing (P-01).

**F-034** (not a dependency): the AI spend cap and the administration screen. F-029 adds no screen for the approved-assistants list, because the spec forbids run-time edits.

**Later features that consume F-029**: any feature adding a route gets the client-class step automatically (IFC-04). A feature adding alternative names to people widens the name check with no change here (DEC-F029-05).

**New shared modules named for later features**:
- `services/bff/src/assistant-interface/` (the only door for other assistants);
- `reply-class.ts`, the one statement of "which data class a reply holds" (`classOfReply`), reusable by any feature that sends a reply to a target with a class list;
- `contracts/assistant-interface.openapi.yaml`;
- `mocks/assistant-client/`.

## Project Structure

### Documentation (this feature)

```text
specs/029-assistant-interface-for-other/
├── plan.md                          # this file
├── research.md                      # Phase 0 (R-01 to R-18)
├── data-model.md                    # Phase 1
├── quickstart.md                    # Phase 1
├── contracts/
│   ├── assistant-interface.openapi.yaml      # CON-18, 1.0.0 (new public API)
│   └── changes-to-other-features.md          # exact deltas D1 to D8
├── architecture/
│   ├── ADR-F029-01-interface-in-the-bff-on-f019-path.md
│   ├── ADR-F029-02-asking-assistant-from-the-token.md
│   ├── ADR-F029-03-ai-query-entry-asking-assistant.md
│   ├── ADR-F029-04-name-check-as-the-user.md
│   └── change-requests.md           # CR-F029-01 to CR-F029-08
├── connector-specification.md       # D11 CON-18
├── mock-specification.md            # D15 assistant client mock
├── threat-model.md                  # D04
├── privacy-assessment.md            # D12
├── ring-fencing-residency.md        # D14
├── nfr-verification-plan.md         # D05
├── test-strategy.md                 # D07
├── cost-model.md                    # D13
└── checklists/spec-changes.md       # none; G2 rulings carried
```

### Source Code (repository root)

```text
services/bff/src/assistant-interface/          # NEW: CON-18 (ADR-F029-01)
  ├── interface-route.ts                       # IFC-06..IFC-12; calls askAssistant with interfaceStep
  ├── reply-class.ts                           # classOfReply: RCL-01..RCL-09 (pure)
  ├── name-check.ts                            # NCK-01..NCK-05 (one read of person.fullName as the user)
  ├── reply-mapping.ts                         # F-019 reply -> InterfaceReply (the one mapping, FR-024)
  ├── interface-messages.ts                    # IMSG-* fixed texts (data-model §3)
  ├── operations.ts                            # the fixed list of operations
  ├── settings.ts                              # CON18_* modes (data-model §8)
  └── interface-types.ts                       # generated from the contract (npm run generate:api-types)
services/bff/src/assistant/ask-route.ts, answer-view.ts, ai-query-entry.ts   # CR-F029-01, CR-F029-02
services/bff/src/auth/token-verifier.ts, jose-token-verifier.ts, auth-decision.ts; services/bff/src/logging/auth-log.ts   # CR-F029-03
services/bff/src/server.ts                                                   # CR-F029-03 (routes), CR-F029-07
services/bff/src/config/environment-profile.ts; specs/010-web-app-shell/contracts/environment-profile.schema.json;
  tests/fixtures/environment-profiles/simulated-local.json                   # CR-F029-04 (1.5.0)
mocks/identity/test-token-routes.ts, token-claims.ts, assistant-clients.json # CR-F029-05
mocks/assistant-client/                                                      # NEW: SIM 5.17 client mock
  ├── run.ts, client.ts, run-record.ts, description.ts, interface-types.ts
tests/security/ring-fencing-surfaces.ts; mocks/ring-fence-probe/door-registry.ts, probe.ts;
  data/synthetic/simulation-cast.ts                                          # CR-F029-06
scripts/local-system/served-contracts.ts, system-definition.ts; package.json scripts   # CR-F029-07
data/synthetic/generate-pack.ts, test-plants.ts, assistant-question-set.ts, assistant-answer-key.ts,
  config/pack.json, seeds/*, reconciliation/local-required-values.json       # CR-F029-08
specs/019-assistant-connector-and-ai/data-model.md (§1, §5 rows)             # CR-F029-02 (documentation delta)
tests/{unit,contract,integration,security}/assistant-interface/              # F-029 suites (test-strategy.md)
specs/029-assistant-interface-for-other/sandbox-handoff.md                   # written at implement (FR-022)
```

**Structure decision**: one new BFF folder, extending F-019's module through CRs, and one new mock folder. Product code never imports `mocks/` (**Observed** rule `product-code-never-imports-mocks`, `.dependency-cruiser.cjs:60-64`). The BFF reads the approved list from the profile, never from the identity mock.

## Requirement-to-design map

| Requirement | Plan section / component | Verification (D07) |
|---|---|---|
| FR-001 | `interface-route.ts` → `askAssistant` (ADR-F029-01) | T-ASK-01, T-RID-01 |
| FR-002 | `reply-mapping.ts`; `interface-messages.ts`; `declined` reused | T-ASK-01, T-ASK-02, T-ASK-04, T-ASK-05 |
| FR-003 | plain-text `answerText`; sources the only links (contract) | T-ASK-03 |
| FR-004 | `X-Request-Id` → CON-11 → mock (IA-15) | T-RID-01 |
| FR-005 | IFC-03 to IFC-05; token user only; undeclared properties refused | T-AUTH-01, T-AUTH-02 |
| FR-006 | F-019 SCK and seed rules; RCL | T-LEAK-01, T-LEAK-02, T-WITH-01 |
| FR-007 | `reply-class.ts` (RCL), `name-check.ts` (NCK), IFC-10, IFC-12 (ADR-F029-04) | T-CLS-01, T-CLS-02, T-NAME-01 to 03 |
| FR-008 | surface `assistant-interface`; probe door (CR-F029-06) | T-FENCE-01, T-FENCE-02 |
| FR-009 | `operations.ts`; IFC-07; no write operation | T-WRITE-01 to 03 |
| FR-010 | IFC-06; profile `approvedAssistants` (ADR-F029-02) | T-AUTH-03, T-AUTH-06 |
| FR-011 | no outbound adapter | T-OUT-01 |
| FR-012 | `settings.ts` (`CON18_*`) | T-MODE-01 |
| FR-013 | IFC-09 before IFC-10 | T-OFF-01 |
| FR-014 | F-019 fault handling; ACM-05 fixtures | T-FLT-01, T-FLT-02 |
| FR-015 | one entry via `finish` with `askingAssistant` (ADR-F029-03); refusal entries | T-LOG-01 to 04 |
| FR-016 | `mocks/assistant-client/` (ACM-01 to 06); started part | T-MOCK-01, T-MOCK-02 |
| FR-017 | `attachCon18QuestionSet`; make-up (data-model §9.2) | T-PACK-01 |
| FR-018 | seed item fields; delivery markers; version check | T-PACK-02, T-PACK-03 |
| FR-019 | `sys-009` additions | T-PACK-04 |
| FR-020 | answer-key `T-C18-*`, `replyDataClass` | T-PACK-05 |
| FR-021 | pack version (DEC-F029-01); re-derive; name screening | T-PACK-06 |
| FR-022 | `sandbox-handoff.md` at implement, T-HAND-01 to 05 | Review at G5 |
| FR-023 | IFC-04 on every route; `hubClientIds`; identity mock `clientId` (CR-F029-03 to 05) | T-AUTH-04, T-AUTH-05, T-AUTH-07 |
| FR-024 | connector spec; contract read by both; `reply-mapping.ts` | T-CTR-01, T-CTR-02, T-CTRD-02 |
| FR-025 | client run record; filter test judged from the key and the pack | T-LEAK-04 |
| FR-026 | `CON18_PROCESSING_LOCATION` | T-MODE-02 |
| FR-027 | `CON18_CERTIFICATION` | T-MODE-03 |
| FR-028 | permission pack through the interface | T-LEAK-03 |
| FR-029 | F-019 path; entry and alert | T-WITH-01 |
| FR-030 | IFC-08 | T-BAD-01 |
| NFR-001 | offline run | T-OFFLINE-01 |
| NFR-002 | as FR-012, FR-026 | T-MODE-01, T-MODE-02 |
| NFR-003 | contract tests in both modes | T-CTR-01; T-HAND-05 (by a person) |
| NFR-004 | deferred (P-01) | T-SPEED-01 (end-to-end pass before F-036) |
| SC-001 to SC-013 | as `test-strategy.md` "Success criteria to tests" | same |

## Architecture views

The context and container views, trust boundary B7, the data flows and six sequences are in `docs/architecture/architecture.md`, section "15. F-029 Assistant interface for other assistants" (added in this step), with the §1 scope paragraph and the §3 processing-location rows. The six sequences, each with its failure path:
- S1: ask and answer;
- S2: ask in the hub;
- S3: refusals, including an assistant token elsewhere;
- S4: name check;
- S5: mode start;
- S6: client mock start and run.

## Integration decisions

**Source**: IA-01 matrix (`integration-architecture-standard.md` 2.7.0, `7b5197993ef7`); `integration-catalogue.yaml` 2.7.0.

| Touchpoint | Target | Connector | Pattern | IA-01 row(s) that decided it | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| Another assistant asks the hub | SYS-018 | CON-18 | **Inbound**: the assistant calls the BFF; no direct call by the web app | "hub access rules applied to the result"; "Sensitive or higher, or ring-fenced"; IA-16 class filter | **To be built here** (`mocks/assistant-client/`, SIM 5.17) | Evo-Sim, by a person, after OI-02 to OI-04 and FR-012 | `contracts/assistant-interface.openapi.yaml` 1.0.0 | §15 S1 to S4 |
| Ask the hub's assistant | SYS-009 | CON-11 (F-019) | BFF + connector, unchanged | as F-019 | Yes (`mocks/assistant`, port 3447) | as F-019 | F-019 `assistant-copilot-studio.openapi.yaml` | §15 S1 |
| Source checks; person names for NCK | SYS-006, SYS-004 | CON-08, CON-05 | BFF + connector, as the user | "hub access rules applied" | Yes | Evo-Sim | F-005, F-007 | §15 S4 |
| AI query entry; refusals | SYS-011 | CON-13 (F-008 outbox) | BFF + connector, unchanged | "application-only permission" (F-008's service writer) | Yes | Evo-Sim | F-008 | §15 S1, S3 |
| Token and client | SYS-001 | CON-01 (F-004) | existing token check; identity mock issues client-named tokens | existing | Yes (changed, CR-F029-05) | Evo-Sim | F-004 | §15 S3 |

### Direct calls (NFR-INT-06)

None. The web app is not involved, and the hub calls no other assistant.

| Call | Service | Permission (delegated) | No secret needed? | No hub access rule needed on the result? | Register entry |
|---|---|---|---|---|---|
| — | — | — | — | — | — |

**Permissions**: no new Graph scope or app permission. `check_graph_scopes.py` is unaffected. How the real Microsoft 365 Copilot obtains the user's token is OI-02 (T-HAND-02).

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| `services/bff/src/assistant-interface` | radar backend runtime; LIC-007 | question (in memory), reply `general`/`sensitive`, person names (in memory, per request) | BFF process: workstation or CI now; UST Azure Australian region when F-011 hosts it | Yes |
| F-019 ask path, CON-11, assistant mock | F-019 rows | as F-019 | as F-019; loopback 3447 | Yes |
| Access log, outbox, SYS-011 mock | F-006, F-008 | security | as those features | Yes |
| `mocks/assistant-client` and its run record | SIM 5.17 | synthetic | workstation or CI runner, loopback; `.sim-output/` | Yes |
| Identity mock | F-004 | synthetic | loopback 3101 | Yes |
| SYS-018 Microsoft 365 Copilot and local agents (sandbox, a person) | catalogue `residency: "<must be Australia>"`; radar `trial` | `general`, `sensitive` only | **Not recorded** (OI-03, T-HAND-03) | Unknown: sandbox and live refused until recorded as Australia |
| Generator, seeds, answer key | repository; F-003 | synthetic | repository, workstation | Yes |
| Build-time content writer (coding agent) | WVR-002 | synthetic content only | outside Australia, outside the hub boundary | No; covered by WVR-002, no hub data (manifest decision 4) |

## Access design

**Source**: FR-005 to FR-010, FR-023; FS-ACC-03 to FS-ACC-09; F-006; F-019.

- **Who may ask**: a signed-in user with a hub role, through an approved assistant only (IFC-05, IFC-06). Every other caller is refused.
- **As the user**: the question, every source check and the name-list read use the user's identity. No service identity reads a business record.
- **Checked twice, then classed**: the assistant trims; the hub re-checks every source (SCK); any failure withholds the whole answer (F-019); then RCL lets only `general` and `sensitive` leave.
- **What leaves**: an answer only when `answered` **and** the RCL class is `general` or `sensitive`; every other case is a fixed message (fail closed).
- **Hidden fields, canaries, opinion markers**: kept out by F-019's seed rules and SCK; swept in every reply (T-LEAK-01, T-LEAK-02).
- **Existence**: a hidden person's name behaves as an invented one; `ask_in_hub` never names its cause.
- **Assistant tokens**: valid only on the interface (IFC-04).
- **Links**: the record page applies F-006 when a source is opened (P-03 of F-028); no pre-check.

Detail: `ring-fencing-residency.md`.

## Threat model summary

Full model: `threat-model.md`. Top items:

| Threat | Control | Test |
|---|---|---|
| An assistant token is used on the hub's other routes (ask route, register writes, elevation) | IFC-04 on every route | T-AUTH-04 |
| An unapproved assistant claims an approved identity | identity only from `azp`; undeclared properties refused | T-AUTH-03 |
| A `general-personal`, opinion or restricted reply goes to SYS-018 | RCL, fail closed; test judged from the answer key | T-CLS-01, T-CLS-02, T-LEAK-04 |
| The name check reveals a hidden person | names read only as the user | T-NAME-02 |
| `ask_in_hub` reveals its cause | exact body `{outcome, requestId, message}` | T-CLS-02 |
| The question is echoed in an error | no input in any body | T-BAD-01 |
| A write through the other assistant | read-only operations; write attempts refused; 404 for other methods | T-WRITE-01, T-WRITE-02 |
| The approved list is changed at run time | profile only; no write route | T-AUTH-06 |
| A title naming a person the user may not open is delivered (R-29-02, accepted at G2) | stated; compliance owner confirms | — (residual) |

## Performance and reliability

| Budget or target | How it is met | How it is tested |
|---|---|---|
| NFR-PERF-05 **[Proposed]**: 30 s for 90% | F-019 budget 28,000 ms; plus one name-list read (one page of 106 people) | T-SPEED-01 (deferred, P-01) |
| SIM-MCK-14: 5-minute ready | the client part loads one seed | T-MOCK-01 |

| Dependency down | What still works | What the other assistant is told |
|---|---|---|
| Assistant down, breaker open, or its 401/403 | Every hub screen, the Ask pane's other outcomes | `ai_unavailable` + `IMSG-AI-UNAVAILABLE` |
| Assistant slow | as above | 504 `timeout` after the budget; never a partial answer |
| Assistant throttled | as above | 429 with `Retry-After` |
| Malformed reply | as above | 502 `bad_data` |
| AI switched off | as above; nothing sent | `ai_switched_off` + `IMSG-AI-OFF` |
| Records store down (name list or source check) | — | 503 `unavailable`; nothing sent or no partial answer |
| Access log or outbox down | — | 503; no answer delivered |
| Identity (keys, membership) unavailable | — | 503 `identity_unavailable` |

## Cost, run and support impact

- **Cost model (D13)**: build is engineering effort only (people's time, not priced; coding agent LIC-012, quantity open). Run cost in this build is **zero**, because CON-18 cannot leave simulated mode without an AI spend cap in force and the other FR-012 conditions. Three-year run cost attributable to F-029 in this build is **zero** for that reason. After sandbox: Copilot Studio usage (LIC-004, `held: to_confirm`) for each interface question, inside the 500 / 3,000 / 10,000 AI questions a month (**[Proposed]**), with the unit cost `<...>`. Microsoft 365 Copilot licences are assumed to be the client's (cost-model C-2). No new licence type. Detail: `cost-model.md`.
- **Proposed class** (finance confirms): build only; no run line until sandbox.
- **Cost owner**: `cost-owner` in `licence-consumption-register.yaml`.
- **Support and monitoring**: refusal reasons in the auth log and access log; `askingAssistant` on AI query entries for the compliance reviewer; production monitoring is F-011's.
- **Rollback**: revert the feature's merge commit. This removes the interface module, the client-class step, profile 1.5.0 support, the `askingAssistant` field and `ask_in_hub` value, the identity-mock options, the client mock, the probe door and surface, and the generator extension, all together. It restores pack 2.10.0 (or the base version at that time) and its seeds; then run `npm run generate` to confirm. A 1.5.0 profile then fails to load, so the simulated fixture reverts with the commit. No tenant, store, cloud resource or schema migration is involved. Entries with `askingAssistant` written in a simulated run disappear with the run. A partial rollback (keeping the client-class step and removing the interface) is possible but not tested: it would refuse every assistant token with nowhere to use it, which is safe.

## Decisions and waivers

Owners are roles. Under WVR-001 the product owner holds the tech lead, architect, security lead and compliance owner roles until 2027-03-31. A decision that needs a person's later action keeps an owner and a gate and is not marked satisfied.

| ID | Summary | Owner | Gate | Status |
|---|---|---|---|---|
| G2 approval | No conditions; Q6, Q8 confirmed; SF2 trade-off accepted; five rulings | Product owner | G2, 2026-12-20 | **Decided**; rulings applied ("G2 carry-ins") |
| ADR-F029-01 | CON-18 in the BFF on F-019's path with a class step | Architect; security lead | G3 | Proposed |
| ADR-F029-02 | Asking assistant from `azp`; two lists in profile 1.5.0; client-class step on every route | Architect; security lead | G3 | Proposed |
| ADR-F029-03 | AI query entry: `askingAssistant`, `ask_in_hub` (OI-05) | Architect; security lead; compliance owner | G3 | Proposed |
| ADR-F029-04 | Name check as the user, full names only | Architect; security lead; compliance owner | G3 | Proposed |
| CR-F029-01 to CR-F029-08 | Additive changes to F-003, F-004, F-006, F-010, F-013, F-019, F-043 and F-048 artefacts; CR-F029-03 changes behaviour on every route (no current client affected) | Architect (G3); each owner accepts at G5 | G3, G5 | Proposed |
| DEC-F029-01 | Pack version: the next free minor after the base at the first generator task (2.11.0 if nothing else has merged; **Observed** 2.10.0 today). T-PACK-06 reads the base and does not hard-code it | Coordinator under DLG-001 (same rule as DEC-F028-01) | Before implement; G5 | Proposed |
| DEC-F029-02 | Mock identities: approved `assistant-client-mock-a` (`…c1`), `-b` (`…c2`); unlisted `copilot-stand-in` (`…c8`), `local-agent-stand-in` (`…c9`) | Architect | G3 | Proposed |
| DEC-F029-03 | Split of the 10 in-scope items: 6 `answered`, 3 `ask-in-hub-*` (one per cause), 1 six-week reference item | Product owner | G3 | Proposed (meets the FR-017 minimums) |
| DEC-F029-04 | Delivery markers: at least 2 `general` and 2 `sensitive`, prefix `DELIVER-N2-` | Product owner | G3 | Proposed |
| DEC-F029-05 | No alternative names are recorded in the hub (**Observed**), so NCK matches full names only; an added field is picked up automatically | Compliance owner (with OI-08) | G3 | Proposed |
| DEC-F029-06 | `IMSG-ASK-IN-HUB` wording: "This answer can only be shown in the hub. Open the hub and ask your question there." | Product owner | G3; reviewed at G5 | Proposed |
| DEC-F029-07 | A body that is not exactly `{question}` is a refused request (no AI query entry), unlike F-019's route (FR-015, R-09) | Tech lead | G3 | Proposed |
| DEC-F029-08 | Contract lint not run (Spectral not installed), and the contract was not parsed by a tool at plan (permission not granted). GTE-ARCH-03 is **not** marked passed. The first implement task validates every new and changed contract file (T-CTRD-02); a person runs the lint | Tech lead | First implement task; G5 | **Open** |
| DEC-F029-09 | NFR-AI-13's seven-year rule for AI query entries is still not enforced by any merged feature. F-029 claims it nowhere; F-028's proposed carrier F-036 stands | Security lead; compliance owner | F-036 spec at replanning; G7 at the latest | **Open** (carrier proposed by F-028) |
| DEC-F029-10 | Reviews E09 (AI feature safety; MS-29 asks for it for SYS-018), E12 (connector and mock), E14 (cost), E04 (NFR) and E02/E03 (plan) are not yet run for F-029 | Coordinator (a builder does not arrange its own review) | Before G3 approval | **Open** |
| DEC-F029-11 | **[Confirm]** vendor facts: how Microsoft 365 Copilot (API plugin or agent) calls an API as the signed-in user, which token audience and client id it presents, and whether it keeps the reply | UST architecture; security lead; compliance owner | Before the first sandbox run | **Open** (OI-02, OI-04) |
| DEC-F029-12 | Tasks stage: 40 tasks or fewer (coordinator's cap, as F-028 DEC-F028-10); no task edits `spec.md` after G3 | Product owner | G4 | Proposed (assumption) |
| P-01 | NFR-PERF-05 measured in the end-to-end pass before F-036 | Product owner | Before F-036 | Decided (SF1); WVR-PERF-01 record pending |
| OI-02 | Copilot's calling method and permission | UST architecture; security lead | Before sandbox | **Open** |
| OI-03 | NFR-AI-11, NFR-AI-12 and E09 for Microsoft 365 Copilot and any local agent | Product owner | Before sandbox (G7 for Production) | **Open** |
| OI-04 | What the other assistant keeps | Compliance owner | Before sandbox | **Open** |
| OI-05 | ADR and G3 CR for the entry, the public API and the refusal on every route | Tech lead; architect | G3 | **Addressed** by ADR-F029-01 to 03 and CR-F029-01 to 04; approval is G3's |
| OI-06, OI-07 | As spec | As spec | As spec | **Open** |
| OI-08 | Name-check limit | Tech lead; compliance owner | G3 (method stated in ADR-F029-04); compliance owner before sandbox | **Method stated**; risk judgement open |
| WVR-001 | Single approver (to 2027-03-31) | — | — | In force |
| WVR-002 | Build-time writing of synthetic content by the coding agent | — | — | In force |

No new waiver is requested.

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| `services/bff/src/assistant-interface/` route | FR-001, FR-009, FR-030 | None: the interface is the feature |
| `interfaceStep` hook in `askAssistant` | FR-007, FR-015 (one entry, final outcome) | Filter after return (wrong or second entry) |
| `reply-class.ts` | FR-007 | Reading contract labels (blocks every answer, Q6) |
| `name-check.ts` | FR-007, Decision SF2 B7 | None compliant with SF2 |
| `reply-mapping.ts` | FR-024 | Inline mapping (the spec asks for one place) |
| `interface-messages.ts` | FR-002 parity of messages | Codes only (each assistant words them differently) |
| `settings.ts` (`CON18_*`) | FR-012, FR-026, FR-027 | Hard-coded simulated (no tested path to sandbox, Story 4 sc 3) |
| Client-class step and `azp` | FR-010, FR-023 | Per-route checks (one could be missed) |
| Profile 1.5.0 lists | FR-010, FR-023, G2 ruling 1 | Code (per-tenant ids); mock configuration (production reads a mock) |
| `askingAssistant`, `ask_in_hub` | FR-015, Q4 | A new column (store schema change) |
| `mocks/assistant-client/` | FR-016, FR-025 | Tests calling the route directly (SIM 5.17 asks for a client mock; the filter test must judge received fields) |
| Delivery markers, class cases, CON-18 answer-key entries | FR-017, FR-020, Story 2 sc 4, 10 | Hand-written fixtures (forbidden) |

Not added: a package, a process, a port, a store, a cache, a screen, a write operation, an outbound call, a new rate limit, or a route to change the approved list. No layer remains without a requirement.

## Complexity Tracking

No constitution violation; nothing to justify.

## Checks run (this session)

| Check | Result |
|---|---|
| `check_gate.py --feature 029 --gate G2` | **Observed** PASSED (WVR-001 note) |
| `check_gate.py --baseline` | **Observed** PASSED |
| Contract YAML parse and `$ref` check | **not run**: the parse command was refused (permission not granted); DEC-F029-08 |
| build, test, lint, type check, scan | not run: plan stage, no code changed |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/029-assistant-interface-for-other/spec.md` | G2-approved | `0e69d7cda069` |
| `specs/029-assistant-interface-for-other/clarifications-pending.md` | 2026-12-20 | `4d033b6e5b54` |
| `specs/029-assistant-interface-for-other/review/spec-feedback-1.md` | 2026-12-08 | `fa8129cfb2b9` |
| `specs/029-assistant-interface-for-other/review/spec-feedback-2.md` | 2026-12-08 | `f568bf71a300` |
| `specs/029-assistant-interface-for-other/review/impact.md` | 2026-12-20 | `dc76d013c063` |
| `specs/029-assistant-interface-for-other/review/G02-SYS-018-data-classes-vs-FS-ASK-05.md` | decided 2026-12-08 | `6bb99ce4fe1e` |
| `governance/approvals/029-assistant-interface-for-other/G2.yaml` | 2026-12-20 | `97adbe359aad` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `docs/architecture/architecture.md` | before this change | `771d4b5c764b` |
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
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/backend-service-standard.md` | Unversioned | `b96caee32b67` |
| `governance/standards/api-contract-standard.md` | Unversioned | `48086e869ec3` |
| `governance/standards/licence-consumption-register.yaml` | Unversioned | `edae012c8463` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `d3ee08d550c9` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/regulatory/obligations-register.yaml` | 2.4.0 | `57fa401f20fb` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `docs/roadmap.md` | after R-F-028 | `16748d34976d` |
| `features.yml` | draft backlog | `11669a7267aa` |
| `package.json` (observed) | merged | `98ef4c10c8d3` |
| `specs/028-ask-in-plain-english/spec.md` | merged F-028 | `bd225cda44ea` |
| `specs/028-ask-in-plain-english/plan.md` | merged F-028 | `4837be19cbd0` |
| `specs/028-ask-in-plain-english/data-model.md` | merged F-028 | `f40449aded7c` |
| `specs/028-ask-in-plain-english/contracts/ask-pane-bff.openapi.yaml` | 1.0.0 | `8f4b4be7bd1e` |
| `specs/028-ask-in-plain-english/contracts/declined-and-seed-changes.md` | merged F-028 | `b95a56437d88` |
| `specs/019-assistant-connector-and-ai/spec.md` | merged F-019 | `8ab43460ad0d` |
| `specs/019-assistant-connector-and-ai/plan.md` | merged F-019 | `725d56f7d3f8` |
| `specs/019-assistant-connector-and-ai/data-model.md` | merged F-019 | `59022240896d` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-bff.openapi.yaml` | 1.2.0 | `972e6b747297` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-copilot-studio.openapi.yaml` | 1.2.0 | `71b75dd6b02b` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-port.md` | 1.2.0 | `2d205c8db866` |
| `specs/019-assistant-connector-and-ai/connector-specification.md` | merged F-019 | `63af547597eb` |
| `specs/019-assistant-connector-and-ai/mock-specification.md` | merged F-019 | `c60695039326` |
| `specs/019-assistant-connector-and-ai/sandbox-handoff.md` | merged F-019 | `9973017340e6` |
| `specs/006-access-model/spec.md` (observed) | merged | `96fd3dc3aafd` |
| `specs/043-scenario-engine-and-simulation/spec.md` (observed) | merged | `cd55dda472ea` |
| `specs/004-sign-in-with-entra/plan.md` (observed) | merged | `bf37ec6834ed` |
| `specs/010-web-app-shell/plan.md` (observed) | merged | `5d9c0a90b723` |
| `specs/010-web-app-shell/contracts/environment-profile.schema.json` (observed) | 1.4.0 | `72c457524c22` |
| `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` (observed) | merged | `fd3e1cae7ad0` |
| `services/bff/src/assistant/ask-route.ts` (observed) | merged | `acd77583c8cd` |
| `services/bff/src/assistant/ai-query-entry.ts` (observed) | merged | `0ea1c5cc0678` |
| `services/bff/src/assistant/answer-view.ts` (observed) | merged | `6f6c9701efd0` |
| `services/bff/src/auth/auth-decision.ts` (observed) | merged | `622f74a9f142` |
| `services/bff/src/auth/token-verifier.ts` (observed) | merged | `2dcaa00943a0` |
| `services/bff/src/server.ts` (observed) | merged | `e073ad5b6713` |
| `mocks/identity/token-claims.ts` (observed) | merged | `63c4154323b8` |
| `mocks/ring-fence-probe/door-registry.ts` (observed) | merged | `4c14ee83d158` |
| `tests/security/ring-fencing-surfaces.ts` (observed) | merged | `51da56668bbe` |
| `scripts/local-system/served-contracts.ts` (observed) | merged | `5b3e9c65cf63` |
| `data/synthetic/config/pack.json` (observed) | 2.10.0 | `508a8c222e9e` |
| `data/synthetic/seeds/sys-018.json` (observed) | pack 2.10.0 | `048a3e44eacf` |
| `data/synthetic/assistant-answer-key.ts` (observed) | pack 2.10.0 | `40cbecb6d749` |
