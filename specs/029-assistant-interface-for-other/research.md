# Research (Phase 0): Assistant interface for other assistants (F-029)

Every unknown from the Technical Context is resolved here or carried as a named decision with an owner and a gate (`plan.md` "Decisions and waivers"). **Observed** means checked in this checkout on 2026-12-20.

| Id | Question | Decision | Rationale | Alternatives considered |
|---|---|---|---|---|
| R-01 | Where does CON-18 live? | `services/bff/src/assistant-interface/`, a BFF route group (ADR-F029-01) | Inbound; must use F-019's one path; no new process (P3) | Separate service; copy of the ask route |
| R-02 | How is the class step put inside F-019's path without a second entry? | Optional `interfaceStep` in `askAssistant` (CR-F029-01), run after SCK and before `finish` | One entry with the final outcome (FR-015); the Ask pane is unchanged without the step | Filter after the return, which writes a wrong or second entry |
| R-03 | How is the asking assistant identified? | The token's `azp` (`appid` for version 1) | Proved by the signature; FR-010 forbids headers and body. **Observed**: the identity mock already sets `azp` (`token-claims.ts:54`), and the BFF ignores it today | A header; a separate audience (unknown real method, OI-02) |
| R-04 | Where do the hub-client list and the approved-assistants list live? (G2 ruling 1) | Environment profile 1.5.0 (`identity.hubClientIds`, `assistantInterface.approvedAssistants`) | Reviewed configuration per environment; loaded at start; no write route (**Observed**) | Code (per-tenant ids need a release); identity mock configuration (production would read a mock) |
| R-05 | How do other routes refuse assistant tokens? | Client-class step IFC-04 in the shared sign-in decision, so every route gets it (CR-F029-03) | One place; covers elevation routes (`server.ts:291-297` uses the same decision) | A per-route check (easy to miss one) |
| R-06 | What does a reply's class depend on? | RCL-01 to RCL-09 over facts the source check has just read as the user | Decision SF2 B2 fixed list; fail closed on any unknown | Read class labels from contract fields (Q6: every answer would be blocked) |
| R-07 | How is a person's name found? | NCK: full names of people the user may open, read as the user, case-insensitive, whole words | Decision SF2 B7. **Observed**: no alternative-names field exists, so full names only (DEC-F029-05) | Service read of all people (reveals hidden people); fuzzy match (not testable) |
| R-08 | What does the other assistant receive for a non-answer? | `{outcome, requestId, message}` with F-028's pane wording | The other assistant needs words to pass on, and parity of messages (Story 1 sc 2) | Codes only (each assistant would word them differently) |
| R-09 | Are refused bodies (bad data) AI query entries? | No: refused requests (FR-015, Story 5 sc 3) | The spec defines a question as well-formed. This differs from F-019's route, which logs `bad_request`. The interface checks the body first | Reuse F-019's body check (would log an AI entry) |
| R-10 | Mode settings: profile or variables? | `CON18_*` variables, read at start, the pattern of `connectors/assistant/settings.ts` (**Observed**) | A person records approvals per environment. The same package is used in every mode, and start is refused naming what is missing | Profile fields (mixes reviewed lists with per-run approvals) |
| R-11 | How does the mock client get tokens? | Identity mock `test-tokens` with `clientId` (CR-F029-05) | Already the test-token path, behind the mock-control credential | A new OAuth flow in the mock (no requirement) |
| R-12 | Does the started system already have a SYS-018 part? | Yes, a readiness-only `mock-SYS-018` (**Observed** `start-system.ts:367-378`). It is replaced by part `assistant-client` | Keeps one part per seed | Add beside it (two parts read one seed) |
| R-13 | Pack version | Next free minor after the base at the first generator task (DEC-F029-01; base 2.10.0 today, **Observed**) | Same rule as F-028 DEC-F028-01 | Hard-code 2.11.0 (breaks if another feature merges first) |
| R-14 | Delivery markers without breaking canary checks | Prefix `DELIVER-N2-`; canary regexes match `CANARY-N2-` only (**Observed**) | Q8; impact note | Reuse canaries (they are only in restricted or ring-fenced items) |
| R-15 | Story 2 sc 10 needs cases per record type; the 20-question set cannot hold them all | Test-only `con18-class-cases.json` built from pack items (data-model §9.6) | Keeps the 20 exactly (FR-017); cases come from the pack, not hand-written | Add to `sys-018` (breaks the count) |
| R-16 | How to prove "no outbound call"? | HTTP agent spy in the BFF test process plus the direct-call proxy's record | Covers every socket the BFF opens | Code review only |
| R-17 | Best practice: API for Copilot plugins / agents | Plain JSON API with OpenAPI 3.1, bearer auth, no streaming; plain-text answers | Microsoft 365 Copilot API plugins consume OpenAPI descriptions **[Confirm]** at sandbox (T-HAND-02); simplest shape the mock can copy | Server-sent events (no requirement) |
| R-18 | Contract lint | Spectral is not installed (as F-028 DEC-F028-08 found). Parse at the first implement task; a person runs the lint (DEC-F029-08) | — | — |

## Sources used

As `plan.md`.
