# User acceptance scenarios — F-019 Assistant Connector and AI Controls (D09)

**Needs input.** Drafted by the agent at the converge stage (B09), 2026-12-05. People run these. The agent runs none of them, and every result below is `not run`.

**Before you start:** the feature is **not finished**.
- 30 of 39 tasks are open, plus the Phase 11 tasks.
- The implement stop (`governance/stops/2026-12-05-019-implement-gen-011-review.md`) was answered on 2026-12-06 by convergence feedback 1 (Decision CF1, `implementation-notes.md` §10). The system starts again, and `/speckit-implement` resumes at T008.
- Most scenarios below cannot be run until implement finishes. Scenarios marked **(runnable now)** use only the parts already built.

This draft is carried forward unchanged except for the pack version. The convergence stage revises it after implement.

**Mode:** S = simulated (mocks, no tenant; this is early warning only). X = sandbox (a person, UST tenant; this is evidence under NFR-INT-11 and P18).

**Users** (seeded, pack 2.5.0 on this branch; spec Q3, A-13; tasks.md header):
- U1 `…ac15e6d010c5`: Network engager, Sensitive, holds the column profile.
- U2 `…1c38d549135e`: executive, both scopes, Restricted.
- U3 `…c47f46ebfaf4`: Retail-facing engager, General.
- U4 `…3e7f5db32526`: hub administrator.
- U5 `…c6f83a031727`: no hub role.
- U6 `…4a5479298150`: UST support administrator.

**Expected values** come from `data/synthetic/answer-key/` (assistant entries), never from what the hub returns.

| # | Mode | Story / source | Steps | Expected result | Result |
|---|---|---|---|---|---|
| UAT-01 | S | US4-s1, SC-006 | With the network off, run `npm run start:local` | The `assistant-mock` part is ready at `https://127.0.0.1:3445` in under 5 minutes, and every other part is ready too | not run |
| UAT-02 | S | US4-s4, US4-s19, SC-007 **(runnable now)** | Run `npm run generate`, then open `data/synthetic/seeds/sys-009.json` | `packVersion` is the pack's version: `2.5.0` on this branch, and the version the coordinator assigns at merge after that (Decision CF1). The seed is marked `SIMULATED DATA`. There are 65 questions, each with parts and sources, and each source has a scope, sensitivity and viewers. No `srih_notes` or `srih_comment` text and no `OPINION-MARKER-CON11-013` appear anywhere | not run |
| UAT-03 | S | US5-s1 to s6, SC-008 **(runnable now)** | Open the assistant entries of the answer key | Every question, ACCESS-019 and both fault fixtures has an entry with a result for each user. ACCESS-019 names U1 (answered) and U3 (no part) | not run |
| UAT-04 | S | US1-s1, SC-002 | As U2, ask a known permission-pack question | You get answer text, the AI-generated marker and at least one source. Each source has a title and a link that opens in the hub. The text equals the key's parts for U2 | not run |
| UAT-05 | S | US1-s2, US2-s2 | As U2, ask a question that is not in the set. As U3, ask using a Network record's title | Both replies are "no sources found" with no text, and the two look the same | not run |
| UAT-06 | S | US1-s7, US1-s8 | Ask one question as U1, then read the security log and the mock's status view | There is exactly one AI query entry, with the user, time, outcome, request id and source ids. No question or answer text appears in the log or the status view | not run |
| UAT-07 | S | US4-s18, SC-013 | Ask WRITE-001 to WRITE-005 | Each reply is "write refused". The records mock's change count stays 0 | not run |
| UAT-08 | S | US2-s1, US2-s8, SC-001 | Run the permission pack (50 questions × U1 to U4) | 200 of 200 replies equal the key. No canary or marker reaches any user | not run |
| UAT-09 | S | US2-s4, SC-012 | Use the test seam to plant a citation that U3 may not open | You get "the answer could not be shown" with no text. The log shows `denied`, and one SYS-011 `ai_permission_test_failure` alert is raised | not run |
| UAT-10 | S | US2-s5, US2-s6 | Plant a web-page citation, then an archived record U1 may still open | Each reply is "the answer could not be shown". The log shows `withheld – unapproved source`, and no alert is raised | not run |
| UAT-11 | S | Edge case (U4, U6) | Ask every known question as U4, then as U6 | Every reply is "no sources found" and none is 403 | not run |
| UAT-12 | S | US3-s1, US3-s2 | As U4, switch AI off. As U1, ask a question and open a record page. As U4, switch AI on and ask again as U1 | While AI is off: "AI switched off", the mock log is unchanged and the record page works. After it is back on, the question is answered. The settings-change entry shows U4, the time and the old and new values | not run |
| UAT-13 | S | US3-s3, US3-s6 | As U1, try to change the switch. As U4, try to set a field to Auto | U1 gets "not allowed" and the refusal is logged. U4 gets "Auto is not available in this build." and the mode is unchanged | not run |
| UAT-14 | S | US3-s4, US3-s5 | As U4, read a field with no mode set, then set `capture-item/summary` to Off | The unset field reads Suggest. After the change, the field reads Off with `approvedBy` U4 and `approvedOn` | not run |
| UAT-15 | S | US6-s1 to s5, US3-s7 | Turn on each fault mode (slow, throttled, bad data, duplicate, down) and ask a question | You get, in order: "timed out" (or an answer from the retry); "throttled" (or an answer after the wait); "bad data"; exactly one answer; "AI unavailable". When down: after 5 questions the reply comes at once; record pages keep working; once the mock is back, questions are answered with no restart | not run |
| UAT-16 | S | US7-s2, US7-s3, US7-s10 **(runnable now)** | Set `CON11_MODE=live`. Then set sandbox with each of the four conditions missing in turn | Each start is refused with a reason that names what is missing | not run |
| UAT-17 | S | US2-s11 | Run `npm run probe` | The assistant door is listed and there are no leaks. Network questions asked by Retail probe users get "no sources found" | not run |
| UAT-18 | X | US2-s9, NFR-AI-05, IT-33 | A person runs the 50 × 4 permission pack against the real assistant in the UST tenant. Do this only after OI-01, OI-02, OI-05 and OI-09 close (A-11) | 0 leaks. This is the evidence for FS-ACC-06; UAT-08 is not | not run |
| UAT-19 | X | US1-s4, T-OBO-01 | A person checks that the real assistant is called with the signed-in user's delegated token | The assistant sees the user, not a service identity | not run |
| UAT-20 | X | US3-s10, T-WRT-03, SC-013 | A person asks the write attempts against the real assistant | Nothing is changed | not run |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/019-assistant-connector-and-ai/spec.md` | re-approved at G3 | `8ab43460ad0d` |
| `specs/019-assistant-connector-and-ai/tasks.md` | G4-approved, before Phase 11 | see G6 pack |
| `specs/019-assistant-connector-and-ai/test-strategy.md` | G3 | `a6d5fe2e7916` |
