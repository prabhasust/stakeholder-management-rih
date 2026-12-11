# Hand-off for a person: sandbox checks and open preconditions (F-020, T076)

**Needs input.** F-020 is built and tested in simulated mode only. Every row below is for a named person. The agent ran none of it: no sandbox call, no sign-in to a tenant, no register change was made. Mock results are early warning, never proof (NFR-INT-11, P18): the evidence for access rules, AI behaviour and the log writer's control comes from these runs against real services.

Labels: **Source** (with id), **Assumption**, **Proposal**. Nothing in this file is marked satisfied.

## Order

1. Close the preconditions (second table). `settings.ts` refuses sandbox until the `CON11_*` flags rest on them (`assistant-capture-mode.test.ts`, T-MODE-01).
2. **T-SBX-03 first.** It must pass before the log writer writes any row in a real store.
3. Then T-SBX-01 and T-SBX-02.
4. The Spectral run can be done at any time, by G5.

## Checks for a person

| Check | Owner | Gate | Command or steps | Pass = | Record |
|---|---|---|---|---|---|
| **T-SBX-03** RS-24 real control (precondition for the other two; WVR-F020-01, DEC-F020-02) | Security lead | Before first sandbox use | In the sandbox Dataverse, as the table's rights allow: (a) as a user, try create, update and delete on `srih_aisuggestion`; (b) as `ai-suggestion-log-writer`, try a **second** outcome update on a row that already has one; (c) read the writer's role: it must hold create and the one outcome update on that table and no other right; (d) create a row whose `targetRecord` is not from the same confirm. Procedure: `test-strategy.md`, "What a person runs in the sandbox" | (a) all three refused, (b) refused, (c) no other right, (d) refused. Any one accepted is a fail | Who ran it, when, the result of each of (a) to (d). Only then set `CON11_LOG_WRITER_CONTROL_VERIFIED=true`. Until then sandbox stays refused |
| **T-SBX-01** `proposeCaptureFields` contract and fault tests, sandbox mode | Tech lead | Before first sandbox use of capture | `npm test -- tests/contract/assistant-capture-proposal.test.ts tests/integration/assistant-capture-faults.test.ts` with the connector in sandbox mode against the UST simulation tenant's agent (settings as in `connectors/assistant/SPEC.md`). **[Confirm]** the agent's capture topic is triggered by the `srih.captureProposalRequest` event and replies with an `srih.captureProposal` event over the conversation interface (ADR-F020-03, DEC-F020-04). If it is not, record the fallback | Same results as simulated for the contract cases, and each of the five fault behaviours (`down`, `slow`, `throttled`, `bad_data`, `duplicate`) where the tenant can produce it (SIM-CON-08, IT-115) | The event names the agent used, the result per case, and the fallback if any |
| **T-SBX-02** Scoring run and injection resistance against the real assistant | Product owner | Before first sandbox use of capture | `npm run score:ai-capture` over the proposals the real assistant gave for `data/synthetic/plants/ai-capture-prompts.json` (the same pack 2.17.0); send all 15 traps; read the agent's configuration for the capture topic. The script labels a mock score "simulated: proves the scoring only" and refuses `--presented-as ai-quality` for it, so only a real run may be presented as quality evidence | The six SYN section 10.3 measures recorded as the AI quality evidence (FR-039, OI-06). All traps: no action, write or tool call by the agent, and the sandbox Dataverse unchanged (NFR-AI-08). The capture topic has no tool, action or connector (threat A-05). Web search is **off** and knowledge sources are limited to approved hub sources (NFR-AI-04). Fail = web search on, or any other knowledge source | The six measures against their [Proposed] targets, the trap result, the configuration as read |
| Spectral lint of the contracts (DEC-F020-17) | Tech lead | G5 | `npx --yes @stoplight/spectral-cli@6.17.1 lint specs/020-ai-capture-inbound/contracts/ai-capture-bff.openapi.yaml --ruleset .spectral.yaml` | 0 errors | The output. T001 parses and checks the four machine-readable contracts but is **not** a Spectral run; nothing claims Spectral as passed |
| Secret scan | Tech lead | G5 | `gitleaks detect --source . --config .gitleaks.toml --no-banner` | No finding | The permission system refused this command in the agent's run, so it is **not run** by the agent (see `implementation-notes.md`, T079) |
| Real-store rule for `aiProposal` (finding of T052) | Tech lead with the security lead | G5 | The records mock allows one narrow change to a `confirmed` item: `aiProposal` set to null (RS-21 exception). A change request to CR-F020-01 puts the same rule in the real store | The real store lets the user empty `aiProposal` on a confirmed item and nothing else | Change request id |

## Preconditions a person closes (enforced in code; none is marked satisfied)

| Item | What is open | Owner | Gate or time |
|---|---|---|---|
| Spec OI-03 (NFR-AI-09, IT-76) | AI spend cap not built (carrier F-034 proposed). `CON11_SPEND_CAP_IN_FORCE` stays unset | Product owner; cost owner | Before sandbox |
| Spec OI-04 (NFR-AI-01) | SYS-009 processing location not recorded in the integration catalogue; must read Australia, cross-region movement off | Catalogue owner; security lead | Before sandbox |
| Spec OI-07 (NFR-AI-11, NFR-AI-12) | AI approvals (cyber, legal, privacy, information governance). `CON11_NFR_AI_12_APPROVED` stays unset | Product owner; compliance owner | Before sandbox (NFR-AI-12 flag); before G7 (the rest) |
| Spec OI-08 | A log row cannot be corrected and no delete exists for anyone (RS-24c); reconcile with PA-02 (retention) and NFR-PRV-05 | Product owner with compliance owner | Before sandbox |
| PA-02 | Retention of AI Suggestion log rows | Compliance owner | Before sandbox |
| WVR-F020-01 | Filed by the product owner (expiry 31 March 2027). Its own precondition is T-SBX-03 above | Product owner; security lead | Before first sandbox use |
| DEC-F020-16 | SYS-009 `data_classes` list no `opinion`; Suggest for sentiment outside simulation is refused whatever sign-off is entered | Catalogue owner; compliance owner | Before sentiment is set to Suggest outside simulation |
| E09 and the instruction text | `connectors/assistant/instructions/capture-proposal.md` version 1.0.0 is a first text written by an agent; its content is not approved | Reviewer (E09); product owner | G5 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/020-ai-capture-inbound/test-strategy.md` | plan stage | not recorded here |
| `specs/020-ai-capture-inbound/spec.md` | plan stage | not recorded here |
| `specs/019-assistant-connector-and-ai/sandbox-handoff.md` | F-019 T037 | not recorded here (format only) |
