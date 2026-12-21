# E12 integration and connector review: F-029 (tasks stage)

An independent reviewer agent ran this review read-only on 21 Dec 2026 at the coordinator's request, using prompt E12 v2.7.0 (`governance/prompts/reviews/E12-integration-connector-review.prompt.md`). It read documents only (no shell): no test, lint or hash ran. Input versions: `analysis.md:14` (hashes match `G3.yaml`) and the coordinator's statement that G3 is approved. Every result comes from simulated-mode design documents; nothing here is offered as proof of an access rule (check 13). The two points the approver accepted at G3 (fixed `not_found` 404 body; remote-address rate-limit key, OI-F029-RATE-KEY) are not re-opened.

**Verdict: Ready for human decision.** 0 critical, 0 high, 2 medium, 6 low, 1 advisory.

## Medium
| ID | Location | Finding | Fix (when) | Requirement |
|---|---|---|---|---|
| E12-29-01 | tasks.md:126 (T012); test-strategy.md:70; threat-model.md:62 | **Observed:** T-MOCK-01 has a step "a mock token is refused by the BFF outside simulated mode"; T012 leaves it out and checks only that the mocks refuse a real-format token. The threat model's control against "its token works on a real system" points to T-MOCK-01, so no task tests it. **Inferred:** data-model.md:168 does not say whether "any other mode" means the BFF identity mode or `CON18_MODE`. | **Tasks now:** add the step to T012 or T016: switch on the non-simulated mode, send an identity-mock token for `…c1` to the interface, expect 401 `not_signed_in` with nothing sent; name which mode setting the guard reads. | CF-20, SIM-M365-04, check 12 |
| E12-29-02 | tasks.md:195 (T029, T-FLT-01); plan.md:407-409; architecture.md:2701-2707; F-019 connector-specification.md:50, 55 | **Observed** (agrees with analysis M4 and goes further): (a) `slow` expects "answered … or `timeout`", but with F-019's 8,000 ms slow-test attempt limit the result is timeout, one retry, then 504. (b) `throttled → 429` holds only when Retry-After is at least the time left; with 1 s F-019 retries and answers. (c) The plan promises "breaker open, or its 401/403 → `ai_unavailable`", but no interface test covers them. | **Tasks now:** in T029 fix the attempt-time setting and the mock's Retry-After; assert one outcome per fault mode from `T-C18-FLT`; add breaker open → `ai_unavailable` with no call in the assistant mock's request log, and assistant 401 → `ai_unavailable`. | CF-10, CF-14, NFR-INT-03, checks 6 and 7 |

## Low
| ID | Location | Finding | Fix (when) | Requirement |
|---|---|---|---|---|
| E12-29-03 | contract :20, :382; connector-specification.md:47; data-model.md:50; test-strategy.md:66; tasks.md:195 | **Observed:** "per-client" limit wording, but the accepted key is the remote address (architecture.md:8502, :8549; T015). Wording only; the decision stands. | **Tasks now:** T029 says "per-address 429". **Build:** T035 fixes connector-specification §6; contract wording at the next contract edit, noted in implementation-notes. | IA-01, S-05 |
| E12-29-04 | contract :25-26; .spectral.yaml:38-46, :57-68 | **Inferred:** `srih-operation-declares-security` probably flags root-only `security` (same form as F-019/F-028, never linted). `srih-writes-accept-idempotency-key` will warn on `POST …/questions`; expected (no Idempotency-Key by design, P7). | **Build:** T002 asserts per-operation `security` or records root-level as the accepted form; T034's lint hand-off lists the API-08 warning as expected. **G5:** the person running the lint confirms. | API-05, API-08, check 4 |
| E12-29-05 | tasks.md:214 (T036); connector-framework-standard.md:80 | **Observed:** the run book lacks how to tell the connector is down, what the hub does meanwhile, how to replay failed items. | **Tasks now:** add them to T036 (signs: `ai_unavailable`, 503 and refusal counts; the hub keeps working; nothing to replay: read-only, nothing queued). | CF certification checklist |
| E12-29-06 | connector-specification.md:11, :18; connector-framework-standard.md:30, :43 | **Inferred:** the whole `services/bff/src/assistant-interface/` folder is named as CON-18's code, though it also holds IFC-06, RCL and NCK (BFF rules, ADR-F029-01). | **Build (T035):** list which files are the adapter and which are BFF rules. | CF-04, check 3 |
| E12-29-07 | integration-simulation-spec.md:76 (SIM-PRN-08); data-model.md:250-259 | **Observed:** seeds carry "SIMULATED DATA"; interface replies do not. Nothing needed in simulated mode. **Inferred:** in sandbox a real Copilot would show synthetic answers unmarked. | **Carry to sandbox:** a T032 hand-off item decides whether a sandbox reply is an "export" under SIM-PRN-08 and how to mark it (a contract change). | SIM-PRN-08, check 12 |
| E12-29-08 | m365-power-platform-guardrails.md:65 (MS-28); tasks.md:205 (T032) | **Observed:** reaching CON-18 from real Copilot needs a plugin or agent definition (OI-02); the hand-off does not say it is versioned in the repository and released through the pipeline. | **Tasks now** (one line in T032), or carry to sandbox. | MS-28, MS-01 |
| E12-29-09 | mock-specification.md:20 (ACM-06); tasks.md:127, :212 | **Inferred:** keeping `mocks/assistant-client/` out of deployable output rests only on the import rule. | **Build:** T034 records that `npm run build` output holds nothing from `mocks/`, or names the existing check. | SIM-MCK-18, NFR-INT-10, check 12 |

## Advisory
- **E12-29-A1:** interface questions count towards CON-11's shared breaker; a run of time-outs from one assistant's questions would make the Ask pane answer `ai_unavailable` for 30 s. Bounded by the per-address and per-user limits (threat-model.md:37, D-01). State it as an accepted coupling in D-01 and the T036 run book (build).

## Already raised elsewhere (not repeated)
- Analysis M2: OI-F029-RATE-KEY missing from T032.
- Analysis H4: E12 was open under DEC-F029-10; this review covers it at the tasks stage. E12 runs again at G5 against the code.

## Checked and found sound (Observed from documents)
1. Catalogue entry SYS-018/CON-18 (`integration-catalogue.yaml:291-306`): inbound, as the signed-in user, `general` and `sensitive`, `not_approved`, mock SIM 5.17, sandbox Evo-Sim; IA-01 table (plan.md:335-341) justifies each touchpoint; NFR-INT-02, NFR-AI-11 and NFR-AI-12 required before sandbox and live.
2. No direct calls (plan.md:343-349).
3. Contract exists before code; every leaf has `x-data-class`, every object `additionalProperties: false`. Spectral not run (DEC-F029-08, T002, a person by G5).
4. No new Graph scope (plan.md:351).
5. Classification filter fails closed; IFC-10 checks the question first; T-LEAK-04 has a pass-through mutation; sandbox and live refused until SYS-018's processing location is recorded as Australia.
6. No live, no OT, market or customer target.
7. Sequences S1 to S6 have failure paths (architecture.md:8496-8598).
8. Client mock built before the route, in its own folder, reading the same contract; five fault modes re-run through the interface.
9. No idempotency by design (P7).
10. T031 states simulated results are early warning only (NFR-INT-11).

INJECTION-SUSPECT: none.
