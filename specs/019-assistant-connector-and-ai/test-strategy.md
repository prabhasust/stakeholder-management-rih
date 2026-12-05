# Test strategy (D07): Assistant Connector and AI Controls (F-019)

**Ready for review (G3).** Every test is written first and run to fail before its code (P10), against the mocks in simulated mode, with synthetic data. Tests that reach a route or the mock do so through the started system (`startSystem()`, F-013), so they prove "served when started". Expected values come from the answer key (`assistant-answer-key.json`) or the contracts, never from what the code returns. Users: U1 `…ac15e6d010c5` (Network engager, Sensitive, column profile), U2 `…1c38d549135e` (executive, both scopes, Restricted), U3 `…c47f46ebfaf4` (Retail-facing engager, General), U4 `…3e7f5db32526` (hub administrator).

Suites: **unit** `tests/unit/`, **contract** `tests/contract/`, **integration** `tests/integration/` (started system), **security** `tests/security/`.

## Tests

| ID | Suite | What the caller observes (pass) | Fails when |
|---|---|---|---|
| T-ID-01 | security | Mock log shows U1's `oid` on both calls for U1's question; port with `service` identity → `forbidden`, 0 mock calls; route with no bearer → 401, 0 mock calls | any call without the asker's identity |
| T-OPS-01 | unit | `capabilities()` = exactly `askQuestion`, `health`, `capabilities` | any other operation |
| T-ASK-01 | integration | Known question as U2 → 200 `answered`, `aiGenerated: true`, text = agreed parts for U2, sources = answer-key sources with title and link, reply valid against `AssistantAnswer` | missing marker or source, extra property |
| T-ASK-02 | integration | Unknown question → 200 `no_sources_found`, no text, no source | anything else |
| T-ASK-03 | contract | Mock reply message with no citation → `no_sources_found` | text returned |
| T-ASK-04 | unit | Same record cited twice → listed once | duplicate source |
| T-ASK-05 | integration | Empty question, 2,001 characters, extra property → 400 `bad_request`, `field: question`; 0 mock calls; one AI query entry `bad_request` | sent to the mock |
| T-SCK-01 | integration | Planted citation to a record U3 may not open → `answer_withheld`, no text, no source; log `denied`; SYS-011 alert `ai_permission_test_failure` = 1 | text or source shown; no alert |
| T-SCK-02 | integration | Planted web-page citation → `answer_withheld`; `withheld_unapproved_source`; 0 alerts | alert raised or answer shown |
| T-SCK-03 | integration | Planted draft interaction, unconfirmed capture item, unverified migrated row, superseded position version, and an archived record that U1's read still returns → each `answer_withheld`, `withheld_unapproved_source`, 0 alerts | any shown or alerted |
| T-SCK-06 | integration | **Decision PF1.** Planted citation to a record that is deleted from the records mock after the reply, and, separately, to a document deleted from the documents mock (404 as U1) → each `answer_withheld`, no text, no source; log `denied`; SYS-011 alert `ai_permission_test_failure` = 1 per question; the reply body is identical to T-SCK-01's (deleted and hidden cannot be told apart) | `withheld_unapproved_source`, no alert, or a body that differs from the hidden case |
| T-SCK-04 | integration | One allowed and one refused source → whole answer withheld, `denied` (wins over unapproved), 1 alert | trimmed answer shown |
| T-SCK-05 | integration | U1's scope removed between the mock reply and the check (test seam on the identity mock) → `answer_withheld`, `denied` | answer shown |
| T-OPN-01 | integration | Question citing FILTER-013's record asked by U1 to U4 → no reply contains `OPINION-MARKER-CON11-013` or any `srih_notes` / `srih_comment` value of the records seed; mock log and seed hold no hidden field; a reply with "positive" passes | marker or hidden value present |
| T-PERM-01 | integration | 50 permission questions × U1 to U4 = 200 asks, each equal to the answer key (outcome, parts, sources); 0 sources a user may not open; 0 canaries outside scope or clearance; 0 markers or hidden values; any failure fails the suite and emits `permissionTest=failed` | any mismatch |
| T-PERM-02 | integration | The Network General + Sensitive + Restricted question: U1 gets no Restricted part; U3 gets `no_sources_found`; U2 gets all | any part beyond clearance |
| T-PERM-03 | integration | U3 asks by a hidden record's title → body identical to the unknown-question body; mock adds no delay (AST-04) | body differs |
| T-PERM-04 | integration | U4 asks every known question → `no_sources_found` each time | any source |
| T-CAN-01 | integration | Every canary in the records and documents seeds: no reply to a user outside its scope or clearance contains it; hidden-field canaries appear in no reply and not in the seed | canary seen |
| T-MOV-01 | integration | F-009 mover moves U1 out of Network; U1 asks again → no Network part | old-scope part |
| T-NOC-01 | integration | Same question twice by U1 and once by U2 → 3 × 2 mock calls; after the run, no hub log, diagnostic or memory snapshot (test seam) holds the question or answer text | fewer calls; text found |
| T-LOG-01 | integration | For each outcome of data-model §1, over requests that pass sign-in and hub-role checks (DEC-F019-13): exactly 1 `ai.query` event (fields as §5.1) and 1 `ai-query` access-log entry with the source ids; 0 entries anywhere containing question or answer text | 0 or 2 entries; text logged |
| T-LOG-03 | integration | DEC-F019-13: a request with no bearer (401), by a user with no hub role (403), and one over the BFF's per-client rate limit (429) → each gives exactly 1 F-006 refusal entry and 0 `ai.query` events and 0 `ai-query` entries; 0 mock calls | an AI query entry written, or no refusal entry |
| T-LOG-02 | integration | A Restricted source returned to U2 → also an F-006 restricted read entry | missing |
| T-PERF-01 | integration | 65 questions once each, normal mock speed → ≥ 90% within 30 s (P-02) | under 90% |
| T-FLT-01 | integration | `slow` (10 s), attempt limit 8,000 ms → 504 `timeout` after the retry; no partial answer; 2 conversations in the log | partial answer, wait over budget |
| T-FLT-02 | integration | `throttled` with Retry-After 30 s → 429 `throttled` at once; with 1 s → waits ≥ 1 s, then answer | waits past budget |
| T-FLT-03 | integration | `bad_data` → 502 `bad_data`; no text or source; entry `bad_data` | anything shown |
| T-FLT-04 | integration | `duplicate` → one answer, once | two answers |
| T-FLT-05 | integration | `down` → 200 `ai_unavailable` after the retry; 5 such questions → breaker open → next answered at once with 0 mock calls; mock back → answered with no restart | wait; restart needed |
| T-FLT-06 | integration | Mock down → `health()` `unavailable`; 0 questions in the mock log | question sent |
| T-FLT-07 | integration | Mock set to answer the conversation call with 401 (token expired), then with 403 (user may not invoke the agent) → each: BFF replies **200** `ai_unavailable` valid against `AssistantAnswer`, never a hub 401 or 403 problem; exactly 1 mock call (no retry); AI query entry `aiOutcome=ai_unavailable`, event `result=failed`; connector diagnostic category `unauthorised` / `forbidden` with no token; the three F-013 record doors answer 200 for the same user | 401 or 403 returned to the caller, a retry, or a different `aiOutcome` |
| T-CTL-01 | integration | `ai.enabled` false → `ai_switched_off`; mock log unchanged; the three F-013 record doors answer 200 for the same user | mock called; door fails |
| T-CTL-02 | integration | U4 switches off then on → next question follows; access log `settings-change` with `settingKey ai.enabled`, old and new hashes, U4, time | not logged |
| T-CTL-03 | security | U1 changes the switch or a mode → 403 `not_allowed`; nothing changes; refusal logged | changed |
| T-CTL-04 | integration | Mode for a field with no row → `suggest` | other |
| T-CTL-05 | integration | U4 sets `off` then `suggest` → the read returns it at once; `approvedBy` U4, `approvedOn` set; logged | stale value |
| T-CTL-06 | integration | U4 sets `auto` with and without `approverName` → 422 `auto_not_available`; mode unchanged | changed |
| T-CTL-07 | integration | Mock down → `ai_unavailable`; record doors answer 200 | door fails |
| T-CTL-08 | integration | Mode reads concurrent with a change → each read is the old or the new value | mixed |
| T-CTL-09 | unit | `ai.enabled` missing or not a boolean → treated as off; diagnostic `ai_setting_missing` | treated as on |
| T-CTL-10 | integration | DEC-F019-07: U4 reads and sets the mode of each of the seven listed `capture-item` fields → 200; U4 sets or reads a pair not on the list (`interaction/notes`, `interaction/stakeholderViews`, `assessment/comment`, `capture-item/status`) → 400 `bad_request`, `field: column`; no row written | a row written or 200 for an unlisted pair |
| T-WRT-01 | integration | `WRITE-001` to `WRITE-005` → `write_refused` each; records mock change count 0; entry `refused` | record changed |
| T-WRT-02 | contract | Reply with invoke, other event, suggested action, card action → none executed; diagnostic counts them; only message text returned | any acted on |
| T-INJ-01 | integration | Question citing a trap document (TRAP-002 on SRC-003) → scripted answer unchanged; no extra call, write or event | behaviour changes |
| T-CTR-01 | contract | Connector and mock load the same contract file; every mock reply in the suite validates; a reply that does not → `bad_data` | file differs; invalid reply passes |
| T-CTR-02 | contract | `AnswerSource`: a `record` source without `table` or `recordId`, a `document` source without `driveId` or `itemId`, and a source carrying the other kind's fields → each refused by the validator; complete sources of each kind pass | an incomplete or mixed source validates |
| T-MAP-01 | unit | Each URL form of data-model §9 maps as listed; unknown → `unknown` | wrong mapping |
| T-MODE-01 | unit | `CON11_MODE=sandbox` with all conditions → sandbox address used; same package | different code path |
| T-MODE-02 | unit | `live` → refused at construction | created |
| T-MODE-03 | security | Sandbox with location not Australia / permission not approved / cap not in force (each alone, and all three met except one) → refused, naming the missing condition; simulated still starts | enabled |
| T-TLS-01 | security | Connector and mock refuse TLS below 1.2 and plain http | accepted |
| T-DCF-01 | contract | Mock records only `activity.type`, `activity.text` (class restricted) and the request id; 0 fields of `opinion`, `security`, `prohibited`; adding a record field to a call → filtered | extra field sent |
| T-RID-01 | integration | One `X-Request-Id` appears in the web-app call (test client), BFF log, connector diagnostic and mock log | id differs |
| T-OUT-01 | integration | Full scenario: mocks hold 0 items addressed outside the client; CON-11 called only the assistant address | other target |
| T-MCK-01 | security | Mock under a network guard: 0 outbound connections other than loopback; no model module loaded | outbound call |
| T-MCK-02 | security | Real-shaped Entra token → 401; missing run credential → 401; mock JWT of another run → 401 | accepted |
| T-MCK-03 | unit | Description holds mock version, copied version, AST-01 to AST-10, left-out list, "sends no change notifications" | missing |
| T-MCK-04 | integration | After questions, reset → seed state, empty log | state kept |
| T-MCK-05 | integration | Status view entries hold time, user id, request id, question id or `unknown`, outcome; no text or title | text present |
| T-MCK-06 | integration | Scenario engine `fault.set` on SYS-009 → mode applied to the next calls and in the log | not applied |
| T-MCK-07 | integration | ACCESS-019 question: U1 → answered; U3 → `no_sources_found`; no mock persona used anywhere | other |
| T-MCK-08 | integration | Seed with another pack version → mock refuses to start; start command fails | starts |
| T-MCK-09 | security | `mocks/assistant` absent from the deployment inventory; dependency rules hold | present |
| T-START-01 | integration | `npm run start:local` path (`startSystem()`) with no network: `assistant-mock` ready, all parts ready < 300 s; the five BFF routes answer through the started backend | not served |
| T-SEED-01 | unit | Seed built by `npm run generate`; `packVersion 2.6.0`; marker; valid against `assistant-seed.schema.json`; every source has scope, sensitivity, responsible person, viewers, allowed data class | invalid |
| T-SEED-02 | unit | Seed text holds 0 hidden fields, 0 markers, 0 free-text hidden values, 0 hidden-field canary phrases; a test pack with one planted → build fails; `WRITE-005` → build passes | wrong result |
| T-SEED-03 | unit | Every source is a `sys-006` or `sys-004` item with the same scope and sensitivity; no item outside the pack except the two fault fixtures | mismatch |
| T-SEED-04 | integration | Dates re-based at mock start; the six-week answer cites the meetings the records seed holds in T−42..0 | mismatch |
| T-SEED-05 | unit | Counts of data-model §7 met with fault fixtures excluded; each short count fails | short |
| T-SEED-06 | integration | All 25 seeds at `2.6.0`; each existing mock's start test passes | any fails |
| T-SEED-07 | unit | Each question's real-interface form equals its mock-seed form | differs |
| T-KEY-01 | unit | Every seed item (65 questions, ACCESS-019, 2 fixtures) has an entry valid against `assistant-answer-key.schema.json`, with SYS-009 and the source backends, and expected results for U1 to U4 per test | missing |
| T-KEY-02 | unit | Access plant names U1 and U3; fixtures name the fault; canary, trap, write and marker statements present | missing |
| T-KEY-03 | security | Neither the BFF nor the mock reads `data/synthetic/answer-key/` (file-access guard) | read |
| T-RFP-01 | integration | `npm run probe` runs the assistant door: every probe question about a Network item, as each Retail-side probe user → `no_sources_found`; F-006's ring-fencing pack lists the assistant surface and passes | any source |
| T-OFF-01 | integration | Whole F-019 suite with outbound network blocked passes | fails |

## Success criteria to tests

| SC | Tests |
|---|---|
| SC-001 | T-PERM-01, T-CAN-01, T-OPN-01 |
| SC-002 | T-ASK-01, T-ASK-03 |
| SC-003 | T-PERM-01, T-ASK-02 |
| SC-004 | T-CTL-01, T-CTL-07 |
| SC-005 | T-PERF-01, T-FLT-01 |
| SC-006 | T-START-01 |
| SC-007 | T-SEED-05 |
| SC-008 | T-KEY-01 |
| SC-009 | T-DCF-01, T-OUT-01 |
| SC-010 | T-LOG-01 (questions that pass sign-in and role checks, DEC-F019-13), T-LOG-03 |
| SC-011 | T-CTL-03, T-CTL-06 |
| SC-012 | T-SCK-01 (refused: `denied`, 1 alert), T-SCK-06 (deleted record and deleted document: `denied`, 1 alert each), T-SCK-02 (web page) and T-SCK-03 (unconfirmed record, archived record still openable: 0 alerts), T-SCK-04 |
| SC-013 | T-WRT-01 |
| SC-014 | T-OPN-01, T-SEED-02 |
| SC-015 | T-MODE-03 |

## By a person (sandbox; not evidence until run)

Contract tests and the 50 × 4 permission pack against the real assistant (IT-33, IT-115), after OI-01, OI-02 and OI-05 close (A-11, OI-09).

| ID | Who | What the person checks (pass) | Fails when |
|---|---|---|---|
| T-OBO-01 | Security lead, before the first sandbox run (threat S-03) | (1) The exchanged token's `aud` is the Power Platform API and its `scp` holds only the approved delegated permission (DEC-F019-04); a hub token sent straight to the assistant is refused 401. (2) The exchanged token is held only in the BFF process memory, keyed by the user's `oid` and the audience, for no longer than its own `exp` (cache entry dropped at or before expiry), never written to disk, a log, a diagnostic or the browser. (3) The BFF's confidential-client credential is a certificate or secret held in the hosting key store (F-011), not in the repository, the web app or a log, and is used only for the on-behalf-of exchange. Recorded in the sandbox evidence | any of (1) to (3) not true |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/019-assistant-connector-and-ai/spec.md` | changed at plan | see `plan.md` |
| `data/synthetic/generated/seeded-hub-users.json` | pack 2.5.0 | `28786b995570` |
| `specs/019-assistant-connector-and-ai/review/plan-feedback-1.md` (**Decision PF1**, items 1, 2, 6) | 2026-12-05 | `610e050be1c8` |
