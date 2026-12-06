# User acceptance scenarios — F-019 Assistant Connector and AI Controls (D09)

**Needs input.** Drafted by the agent at the converge stage (B09), 2026-12-06. People run these. The agent ran none of them, so every result below is `not run`.

**Before you start:**
- Implementation is complete apart from T012's version step. Mid-build decision 6 (CF1) puts that step off until the rebase after F-017 merges. On this branch the pack is `2.5.0`; F-019 takes the version the coordinator assigns at merge.
- The convergence run appended Phase 12 (T043, T044), both now done. Neither changes what a user sees in simulated mode. UAT-19 and UAT-20 depend on the sandbox on-behalf-of token source, which is not built; who builds it is open (`sandbox-handoff.md`, T-OBO-01 precondition, owner the architect).

**Mode:** S = simulated (mocks, no tenant). This is early warning only. X = sandbox (a person, UST tenant). This is the evidence under NFR-INT-11 and P18.

**Users** (seeded, pack 2.5.0; spec Q3, A-13; `tasks.md` header):
- U1 `…ac15e6d010c5`: Network engager, Sensitive, holds the column profile.
- U2 `…1c38d549135e`: executive, both scopes, Restricted.
- U3 `…c47f46ebfaf4`: Retail-facing engager, General.
- U4 `…3e7f5db32526`: hub administrator.
- U5 `…c6f83a031727`: no hub role.
- U6 `…4a5479298150`: UST support administrator.

**Expected values** come from `data/synthetic/answer-key/` (the assistant entries), never from what the hub returns. **How to run:** `npm run start:local`, then follow `run-book.md`. F-019 has no screen (the Ask pane is F-028), so you ask through the backend's `POST /api/v1/assistant/questions` as each user. For the steps, see `quickstart.md`.

| # | Mode | Story / source | Steps | Expected result | Result |
|---|---|---|---|---|---|
| UAT-01 | S | US4-s1, SC-006 | With the network off, run `npm run start:local` | The `assistant-mock` part is ready at `https://127.0.0.1:3447` in under 5 minutes, and every other part is ready too | not run |
| UAT-02 | S | US4-s4, US4-s19, SC-007 | Run `npm run generate`, then open `data/synthetic/seeds/sys-009.json` | The seed is marked `SIMULATED DATA` and holds 65 questions, each with parts and sources. Every source has a scope, a sensitivity and its viewers. Nowhere in the file is there `srih_notes` or `srih_comment` text, or `OPINION-MARKER-CON11-013`. `packVersion` is `2.5.0` on this branch (CF1) | not run |
| UAT-03 | S | US5-s1 to s6, SC-008 | Open the assistant entries of the answer key | There is an entry for every question, for ACCESS-019 and for both fault fixtures, each with a result per user. ACCESS-019 names U1 (answered) and U3 (no part) | not run |
| UAT-04 | S | US1-s1, SC-002 | As U2, ask a known permission-pack question | The reply has answer text, the AI-generated marker and at least one source. Every source has a title and a link into the hub. The text equals the key's parts for U2 | not run |
| UAT-05 | S | US1-s2, US2-s2 | As U2, ask a question that is not in the set. As U3, ask using a Network record's title | Both replies are "no sources found" with no text, and the two look the same | not run |
| UAT-06 | S | US1-s7, US1-s8 | Ask one question as U1, then read the security log and the mock's status view | There is exactly one AI query entry, holding the user, the time, the outcome, the request id and the source ids. Neither the log nor the status view holds any question or answer text. A document source appears as the uuid version 5 of `<driveId>:<itemId>` in the SRIH document namespace; recompute it to check it names the cited document (data-model §5.2, pr feedback 1 item 1) | not run |
| UAT-07 | S | US4-s18, SC-013 | Ask WRITE-001 to WRITE-005 | Each reply is "write refused". The records mock's change count stays 0 | not run |
| UAT-08 | S | US2-s1, US2-s8, SC-001 | Run the permission pack (50 questions × U1 to U4) | 200 of 200 replies equal the key. No canary or marker reaches any user | not run |
| UAT-09 | S | US2-s4, SC-012 | Use the test seam to plant a citation that U3 may not open | The reply is "the answer could not be shown", with no text. The log shows `denied`, and one SYS-011 `ai_permission_test_failure` alert is raised | not run |
| UAT-10 | S | US2-s5, US2-s6 | Plant a web-page citation, then an archived record that U1 can still open | Each reply is "the answer could not be shown". The log shows `withheld_unapproved_source`, and no alert is raised | not run |
| UAT-11 | S | Edge case (U4, U6) | Ask every known question as U4, then as U6 | Every reply is "no sources found"; none is 403 | not run |
| UAT-12 | S | US3-s1, US3-s2 | As U4, switch AI off. As U1, ask a question and open a record page. As U4, switch AI back on; as U1, ask again | While AI is off: the reply is "AI switched off", the mock log does not change and the record page still works. Once AI is back on, the question is answered. The settings-change entry shows U4, the time, and the old and new values | not run |
| UAT-13 | S | US3-s3, US3-s6 | As U1, try to change the switch. As U4, try to set a field to Auto | U1 gets "not allowed" and the refusal is logged. U4 gets "Auto is not available in this build." and the mode does not change | not run |
| UAT-14 | S | US3-s4, US3-s5, T-CTL-12 | As U4, read a field with no mode set, then set `capture-item/summary` to Off. As U5, read the switch | The unset field reads Suggest. After the change it reads Off, with `approvedBy` U4 and `approvedOn`. U5 gets 403 | not run |
| UAT-15 | S | US6-s1 to s5, US3-s7 | Switch on each fault mode in turn (`run-book.md` §3: through the mock's control, not the scenario engine) and ask a question | Slow: "timed out". Throttled: "throttled", or an answer after the wait. Bad data: "bad data". Duplicate: exactly one answer. Down: "AI unavailable", and after 5 questions the reply comes at once. Record pages keep working throughout, and once the mock is back, questions are answered with no restart | not run |
| UAT-16 | S | US4-s12 | Switch a fault on SYS-009 through the scenario engine (`fault.set`) | The mock's log shows the mode on the engine's own run. **Differs:** the backend's questions do not see it (G6 pack, open question 4) | not run |
| UAT-17 | S | US7-s2, US7-s3, US7-s10 | Set `CON11_MODE=live`. Then set sandbox with each of the four conditions missing in turn | Each start is refused, with a reason that names what is missing | not run |
| UAT-18 | S | US2-s11 | Run `npm run probe -- --assistant-door <plan>` (plain `npm run probe` reports the assistant door `not-tested`; mid-build decision 8) | The assistant door is listed and there are no leaks. Network questions asked by Retail probe users get "no sources found" | not run |
| UAT-19 | X | US1-s4, T-OBO-01 | A person checks that the real assistant is called with the signed-in user's delegated token. **Blocked:** the sandbox token source (the on-behalf-of exchange) is not built, so in sandbox the ask route answers 503 (T043) | The assistant sees the user, not a service identity | not run |
| UAT-20 | X | US2-s9, NFR-AI-05, IT-33 | A person runs the 50 × 4 permission pack against the real assistant in the UST tenant, only after OI-01, OI-02, OI-05 and OI-09 close (A-11) and UAT-19 passes. **Blocked** with UAT-19: needs the sandbox on-behalf-of token source (T043) | 0 leaks. This run is the evidence for FS-ACC-06; UAT-08 is not | not run |
| UAT-21 | X | US3-s10, T-WRT-03, SC-013 | A person asks the write attempts against the real assistant | Nothing is changed | not run |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/019-assistant-connector-and-ai/spec.md` | re-approved at G3 | `8ab43460ad0d` |
| `specs/019-assistant-connector-and-ai/tasks.md` | after Phase 12 | see the G6 pack |
| `specs/019-assistant-connector-and-ai/test-strategy.md` | G3 | `a6d5fe2e7916` |
| `specs/019-assistant-connector-and-ai/implementation-notes.md` | after T039 and the restart run | `ed17d4827cec` |
| `specs/019-assistant-connector-and-ai/sandbox-handoff.md` | T037 | `23fba128e166` |
