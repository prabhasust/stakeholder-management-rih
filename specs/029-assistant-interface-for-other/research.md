# Research (Phase 0): Assistant interface for other assistants (F-029)

Every unknown from the Technical Context is resolved here or carried as a named decision with an owner and a gate (`plan.md` "Decisions and waivers"). **Observed** means checked in this checkout on 2026-12-20.

| Id | Question | Decision | Rationale | Alternatives considered |
|---|---|---|---|---|
| R-01 | Where does CON-18 live? | `services/bff/src/assistant-interface/`, a BFF route group (ADR-F029-01) | Inbound; must use F-019's one path; no new process (P3) | Separate service; copy of the ask route |
| R-02 | How is the class step put inside F-019's path without a second entry? | Optional `interfaceStep` in `askAssistant` (CR-F029-01), run after SCK and before `finish` | One entry with the final outcome (FR-015); the Ask pane is unchanged without the step | Filter after the return, which writes a wrong or second entry |
| R-03 | How is the asking assistant identified? | The token's `azp` (`appid` for version 1) | Proved by the signature; FR-010 forbids headers and body. **Observed at G3 round 1**: the identity mock sets `azp` (`token-claims.ts:56`), and F-039 now reads `azp` into `VerifiedClaims` (`jose-token-verifier.ts:134-146`); `appid` is still not read, so F-029 adds that | A header; a separate audience (unknown real method, OI-02) |
| R-04 | Where do the hub-client list and the approved-assistants list live? (G2 ruling 1) | Environment profile 1.5.0 (`identity.hubClientIds`, `assistantInterface.approvedAssistants`) | Reviewed configuration per environment; loaded at start; no write route (**Observed**) | Code (per-tenant ids need a release); identity mock configuration (production would read a mock) |
| R-05 | How do other routes refuse assistant tokens? | Client-class step IFC-04 beside F-039's caller step, run in `handleApi` and inside the elevation authenticator (CR-F029-03), on every route that takes a token; the two health routes are exempt | **Observed**: F-039's step is in `handleApi` only (`server.ts:655-662`); the elevation authenticator (`:572-578`) calls the sign-in decision and no caller step, so it needs the class step too | A per-route check (easy to miss one); a second client step beside F-039's (two rules that could disagree) |
| R-06 | What does a reply's class depend on? | RCL-01 to RCL-09 over facts the source check has just read as the user | Decision SF2 B2 fixed list; fail closed on any unknown | Read class labels from contract fields (Q6: every answer would be blocked) |
| R-07 | How is a person's name found? | NCK: full names of people the user may open, read as the user, case-insensitive, whole words | Decision SF2 B7. **Observed**: no alternative-names field exists, so full names only (DEC-F029-05) | Service read of all people (reveals hidden people); fuzzy match (not testable) |
| R-08 | What does the other assistant receive for a non-answer? | `{outcome, requestId, message}` with F-028's pane wording | The other assistant needs words to pass on, and parity of messages (Story 1 sc 2) | Codes only (each assistant would word them differently) |
| R-09 | Are refused bodies (bad data) AI query entries? | No: refused requests (FR-015, Story 5 sc 3) | The spec defines a question as well-formed. This differs from F-019's route, which logs `bad_request`. The interface checks the body first | Reuse F-019's body check (would log an AI entry) |
| R-10 | Mode settings: profile or variables? | `CON18_*` variables, read at start, the pattern of `connectors/assistant/settings.ts` (**Observed**) | A person records approvals per environment. The same package is used in every mode, and start is refused naming what is missing | Profile fields (mixes reviewed lists with per-run approvals) |
| R-11 | How does the mock client get tokens? | Identity mock `test-tokens` with `clientId` (CR-F029-05) | Already the test-token path, behind the mock-control credential | A new OAuth flow in the mock (no requirement) |
| R-12 | Does the started system already have a SYS-018 part? | Yes, a readiness-only `mock-SYS-018`, made by `seedNames()` for every seed not in `SEEDS_WITH_THEIR_OWN_PART` (**Observed** `system-definition.ts:272-275, 287-291, 1019`; the old reference `start-system.ts:367-378` is gone). It is replaced by part `assistant-client`, by adding `sys-018` to that set | Keeps one part per seed | Add beside it (two parts read one seed) |
| R-13 | Pack version | **2.35.0**: the next free minor after the base's 2.34.0 (**Observed** `data/synthetic/config/pack.json`, and `packVersion` of `seeds/sys-018.json`). DEC-F029-01 is re-taken against the current base. T-PACK-06 still reads the base at the first generator task and does not hard-code it | Same rule as F-028 DEC-F028-01 | Hard-code a number (breaks if another feature merges first) |
| R-14 | Delivery markers without breaking canary checks | Prefix `DELIVER-N2-`; canary regexes match `CANARY-N2-` only (**Observed**) | Q8; impact note | Reuse canaries (they are only in restricted or ring-fenced items) |
| R-15 | Story 2 sc 10 needs cases per record type; the 20-question set cannot hold them all | Test-only `con18-class-cases.json` built from pack items (data-model §9.6) | Keeps the 20 exactly (FR-017); cases come from the pack, not hand-written | Add to `sys-018` (breaks the count) |
| R-16 | How to prove "no outbound call"? | HTTP agent spy in the BFF test process plus the direct-call proxy's record | Covers every socket the BFF opens | Code review only |
| R-17 | Best practice: API for Copilot plugins / agents | Plain JSON API with OpenAPI 3.1, bearer auth, no streaming; plain-text answers | Microsoft 365 Copilot API plugins consume OpenAPI descriptions **[Confirm]** at sandbox (T-HAND-02); simplest shape the mock can copy | Server-sent events (no requirement) |
| R-18 | Contract lint | Spectral is not installed (as F-028 DEC-F028-08 found: `node_modules/.bin` has no `spectral`). Parse at the first implement task; a person runs the lint (DEC-F029-08). **G3 round 1**: the parse and `$ref` check were tried again and the commands were refused in this session (no permission), so they are **not run**; see "Contract checks" below | — | — |
| R-19 | How is an unoffered path answered, given the ruleset? | A fixed `not_found` problem, declared as the contract's `NotOffered` response (round 1 ruling 4) | **Observed**: `.spectral.yaml` rule `srih-errors-have-a-body` (API-06) fails any `>=400` response without a problem body, so a bodyless 404 would fail the repository's own lint. The shared `sendNotFound` is bodyless (`server.ts:495-499`); F-026 uses `sendProblem(…, "not_found")` for its base | A bodyless 404 declared in the contract (fails API-06) |
| R-20 | How does the interface relate to F-039's caller rule? | It extends it: one class function beside `callerApplicationOf`, and `power-app` stays F-039's | **Observed**: F-039 merged `caller-application.ts` and the `server.ts` step. A second, separate rule could classify a Power App client as an "assistant" | A separate client step |

## Base re-check at G3 round 1 (what changed since the plan was written)

The plan was first written on a base 13 days old (merge base `0978795eb5`, 7 December 2026, pack 2.10.0). Round 1 starts by merging `chore/sdd-factory-setup` into `sdd/F-029` (**Observed**: the merge commit `92312f62` is in the branch, with no conflict marker in `specs/029-…`). The statements that name current code were then re-checked on 2026-12-20. **Observed** means read in this checkout; nothing was run.

| Statement in the plan | Before | Now (Observed) | Effect |
|---|---|---|---|
| Pack version | 2.10.0, next 2.11.0 | **2.34.0**, next free minor **2.35.0** (`pack.json`, `sys-018.json`) | DEC-F029-01 re-taken; rollback restores 2.34.0 |
| Environment profile version | newest 1.4.0, F-029 proposes 1.5.0 | newest still **1.4.0** (`environment-profile.schema.json` enum), 1.5.0 is free | 1.5.0 stands; the schema's `webClientId` is any string of 1 to 64, so client ids use F-039's pattern, not `format: uuid` |
| `azp` and the client rule | "the BFF ignores `azp` today" | **F-039 reads `azp`** and refuses a mismatch on `/api` (`caller-application.ts`; `server.ts:655-662`). Not on the elevation authenticator (`:572-578`) | CR-F029-03 and ADR-F029-02 rewritten to extend F-039's rule and cover elevation |
| `server.ts` route order | lines 176-225, 291-297 | file is 1,227 lines. Order in `route()` (`:1205-1218`): SaaS webhook, `/api` → `handleApi`, `/bff` → `handleElevation`, health routes, 404. In `handleApi` (`:600-`): request id, rate limit (`:609`, by remote address), route table (404), token (`:639`), F-039 caller step (`:655`), body, routes. The ask route is at `:822` | all line references in the plan documents replaced |
| Health routes | "every route" | `/health/live` and `/health/ready` are answered in `route()` before any sign-in (`:1211-1212`) | ruling 2: exempt, T-AUTH-08 |
| Served contracts | not counted | 30 entries in `SERVED_CONTRACTS`, F-039's the newest; no entry for F-029 | CR-F029-07 adds one |
| Mock ports | "no port" | `PortPlan` holds 3443 to 3466 (assistant 3447, F-039's app client 3466, identity 3101) and each belongs to a merged feature. The client mock listens on none | unchanged |
| Started system part | `start-system.ts:367-378` | `seedNames()` and `SEEDS_WITH_THEIR_OWN_PART` in `system-definition.ts` | R-12 |
| F-019 assistant contract and doors | `assistant-bff` 1.2.0, `askAssistant` at `ask-route.ts:119` | **unchanged**: `assistant-bff` 1.2.0, `assistant-copilot-studio` 1.2.0, F-028's `ask-pane-bff` 1.0.0. `askAssistant` still at `ask-route.ts:119`; `readAiSwitchAsUser` is still private (`:109`); `AskRouteDependencies` at `:48`. The AI control routes joined (`ai-controls-routes.ts`) | none |
| `AiOutcome` | 13 values | **18** (F-020 added 5) and `AiQueryEntry` has an optional `subject` that sets `door` and `rows` | data-model §6 and delta D2 updated |
| Identity mock test tokens | `clientId`, `omitClient` new | F-039 added `clientApp` (`test-token-routes.ts:7`); `identity-mock.openapi.yaml` is 1.2.0 | CR-F029-05 sits beside `clientApp`; contract to 1.3.0 |
| Probe `DoorId` | `simulation-cast.ts:15` | still `:15` (eight ids); the door registry and probe grew with later features (`door-registry.ts` +543 lines, `probe.ts` since the old base) | CR-F029-06 unchanged in substance |
| Seed files | 25 | 25 (24 `sys-NNN.json` and `sys-001-changes.json`) | unchanged |
| Name read | "one page of 106 people" | the pack still has 106 people, which is two pages of 100 | NCK-06, NCK-07 |
| Architecture section | "§15" | **§35** (renumbered by the merge) | references fixed |

## Contract checks (G3 round 1)

| Check | Result |
|---|---|
| YAML parse of `assistant-interface.openapi.yaml` | **not run**: the commands (`node -p`, `python3 -c`) were refused in this session. Read by eye after the edits: the structure parses as written |
| Every `$ref` resolves | **not run**. By eye: `NotOffered` is defined and used twice; `Problem` is reused by it; no `$ref` names a missing component |
| Spectral with `.spectral.yaml` (extends `spectral:oas`, rules API-05 to API-09) | **not run**: Spectral is not installed. By eye against the four custom rules: every property with a scalar type carries `x-data-class` (**Inferred**); every `>=400` response has `application/problem+json` (the 404 now does); each operation has a `security` requirement at the root |
| Consequence | GTE-ARCH-03 is **still not marked passed**. DEC-F029-08 stands: T-CTRD-02 is the first implement task, and a person runs the parse, `$ref` check and Spectral before G3 is approved, or approves knowing that |

## Sources used

As `plan.md`.
