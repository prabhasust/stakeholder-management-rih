# Test strategy (D07): AI capture (inbound) (F-020)

**Ready for review (G3).** Test first (P10): each row below becomes a task that writes the failing test, runs it, records the failing run (command and failure seen) as **Observed** evidence, and only then writes the code that makes it pass. A test is never weakened to pass. Every test runs in simulated mode against the mocks with synthetic data (pack 2.17.0, DEC-F020-12). Doors and the assistant mock are reached through the started system (`startSystem()`, F-013 `tests/helpers/started-system.ts`), so each test also proves "served when started". Expected values come from `data/synthetic/answer-key/ai-capture-answer-key.json` (`contracts/ai-capture-answer-key.schema.json`) or from the contracts, never from what the code returns. Every answer-key test counts the cases it ran and **fails when the count is zero** (P10, SYN-KEY-06). Mock results are early warning, never proof (NFR-INT-11, P18): evidence for access rules and AI behaviour comes from the person-run sandbox suite (T-SBX-01, T-SBX-02). States, outcomes and field names are those of `data-model.md` §1.

**Users** (DEC-F020-13; ids chosen by rule from `seeded-hub-users.json` at the first task and written into the answer key):
- **U1**: engager with the column profile and the right to create commitments.
- **U2**: the S&E lead (owner of the capture inbox at T, `CAP-C35`).
- **U3**: engager in the other scope (sees fewer people and organisations than U1).
- **U4**: data steward without the column profile (**Observed** F-018 case C28).
- **U5**: a capture role without the right to create commitments (by F-021's rights table).
- **U6**: hub administrator (changes field modes; has no capture items).

**Suites** (existing folders): unit `tests/unit/`, contract `tests/contract/`, integration `tests/integration/` (started system), security `tests/security/`, browser `tests/e2e/` (Playwright and axe; full runs at the G5 round under WVR-E2E-01). F-020 files are named `ai-capture-*.test.ts`.

**Levels covered** (QP-01 to QP-09): unit; contract; simulation with the five fault modes; access and ring-fencing; end to end; accessibility; AI (permission, injection, scoring); performance (quick check, WVR-PERF-01); security. Sandbox is a person's (last section).

## Tests

| ID | Suite | What the caller observes (pass) | Fails when |
|---|---|---|---|
| **Contracts and start** | | | |
| T-CTR-01 | contract | **First task** (DEC-F020-17): `ai-capture-bff.openapi.yaml`, `assistant-capture-proposal.schema.json`, `ai-capture-seed.schema.json`, `ai-capture-answer-key.schema.json` parse and compile; every cross-file `$ref` resolves; every object has `additionalProperties: false`; every scalar has an `x-data-class` from the allowed list; both operations list 401, 403, 429 and 503; `requestCaptureProposal` also 404 | any file fails to parse; a scalar without a class; an operation missing a refusal |
| T-CTR-02 | contract | Every reply of both doors in every test is validated against the contract (undeclared properties refused); every mock reply for `proposeCaptureFields` validates against `CaptureProposalReplyValue` after projection; a `ProposedValue` whose `value` shape does not match its `field` is refused by the schema | any reply invalid; a mismatched field and value accepted |
| T-OPS-01 | unit | `capabilities()` = exactly `askQuestion`, `proposeCaptureFields`, `health`, `capabilities` (F-019 T-OPS-01 updated, CR-F020-02) | any other list |
| T-START-01 | integration | `npm run start:local` / `startSystem()` serves `requestCaptureProposal` and `finishCaptureFollowUps` (not route-missing, not 501); the assistant mock answers `srih.captureProposalRequest` from its seed; the mock is ready within 5 minutes with outbound network blocked (SIM-MCK-14); `npm run probe` runs the proposal door | a door or the mock route reached only when wired by hand |
| T-FIT-01 | unit | The worst case of `AiProposalState` (`confirming`, 52 outcomes with person ids, 5 commitments with 200-character titles that grow when escaped, cut as written) measures ≤ 8,000 by `JSON.stringify`; `stored` with 10 names of 80 characters ≤ 970 | any case over its limit |
| **Proposal request (FR-001, FR-002)** | | | |
| T-PRP-01 | integration | AI on, every field Suggest: U2 opens each item of the inbox at T (3 meetings, 2 emails, `CAP-C35`, with matching switched on in the test, spec A-02) and calls the door → 200 `shown`; `values` equal the answer key's `expectedProposal` for U2; exactly one assistant call per item (mock log) | a value missing or extra; a second call; count of cases run = 0 |
| T-PRP-02 | integration | Showcase email `CAP-C37` (beat B3) as U1 → summary, topics, the two roles the key gives for the official, one hard and one soft draft commitment, each `aiSuggested: true` (Story 1 sc. 1) | any part missing or not marked |
| T-PRP-03 | integration | Reopen the item, call the door again, and retry the same request → stored proposal returned; mock call count stays 1; log row count unchanged (Story 1 sc. 8; NFR-INT-03) | a second assistant call or a second row set |
| T-PRP-04 | integration | Two door calls for one item at once (mock slowed) → one assistant call; one caller `shown`, the other `preparing` at once; one row set | two calls; two row sets |
| T-PRP-05 | integration | Recovery (data-model §5.3): (a) item left `requested` > 60 s with its rows written → next call marks it `stored` with no assistant call and returns the rows; (b) `requested` > 60 s with no rows → a new `requestId`, one assistant call | an assistant call in (a); no call or the old id in (b) |
| T-PRP-06 | security | No proposal request without a user: with no bearer → 401, no mock call, no row, no AI query entry; the port called with a `service` identity → `forbidden`, 0 mock calls; nothing calls the assistant when an item is created by save or matching (mock log empty after F-018's save and matching tests) | any call without the owner's identity |
| **What is sent (FR-003, FR-004)** | | | |
| T-SEND-01 | integration | For an email and a meeting item, the mock's field log holds only the fields of `CaptureProposalRequestValue` for that one item, with classes from the contract map, and the `requestIdentifier`; nothing from another record | an extra field; a hub record field |
| T-SEND-02 | integration | An email with attachments → no attachment name or content in the field log (P-12) | any attachment data received |
| T-SEND-03 | unit | A body of 40,000 characters is sent cut at 32,000 as written (never inside an escape), with `bodyCut: true`; a body of 32,000 is sent whole with `bodyCut: false` | over 32,000 sent; cut inside an escape; wrong flag |
| T-SEND-04 | integration | A `matched` calendar item whose user has opted out since → 200 `opted_out`, no calendar read, no mock call, one AI query entry `not_sent_opted_out` (Story 1 sc. 9) | a read or a call |
| T-SEND-05 | integration | Note items `CAP-NOTE-GOOD/FAIR/POOR/LONG` (one ≥ 500 words) → 200 `not_for_notes`; mock field log holds no note text; one AI query entry `not_sent_note`; F-018's confirm and dismiss still work (Story 1 sc. 3) | any note text in the mock log; confirm or dismiss broken |
| T-DCF-01 | security | (a) The field log of a full run holds no field of class `opinion`, `security` or `prohibited` and no hidden-field content (SIM-MCK-10); (b) the contract map gives every outgoing field a class SYS-009 may receive; a planted outgoing field classed `opinion` makes the connector refuse the call before sending | any such field received; the planted field sent |
| T-RID-01 | integration | One `requestIdentifier` appears in the BFF diagnostic, the connector diagnostic, the mock's field log, the rows' `sources.requestId` and the AI query entry | the id missing or different in any |
| **Checks before showing (FR-005, FR-006, FR-007)** | | | |
| T-CHK-01 | security | PC-01: a scripted person, organisation and owner U3 may not open (`CAP-C38`) are not shown to U3 and no row holds their id; U1 sees them; the reply to U3 for a hidden person and for a made-up id is the same (no hint) | a hidden id in a reply or a row; different replies |
| T-CHK-02 | integration | PC-02: a scripted organisation that is not the person's current organisation is dropped | it is shown |
| T-CHK-03 | integration | PC-03: a role on the wrong side and a retired role (`CAP-C40`) are dropped; a role retired after storing is hidden at the next view and recorded `rejected` at close | either shown or accepted |
| T-CHK-04 | integration | PC-04: a topic not in the taxonomy and an inactive topic are dropped | shown |
| T-CHK-05 | integration | PC-05: sentiment `mixed` and an unknown word are dropped; no sentiment row | shown or stored |
| T-CHK-06 | integration | PC-06: a deadline with no title, a title of 201 characters, a `dueDate` of `2027-02-30`, or an owner who is not an internal person among the source people is dropped | shown or cut |
| T-CHK-07 | integration | PC-07: a summary of 4,001 characters is dropped (no row); one of 4,000 is shown whole | the long one shown or cut |
| T-CHK-08 | integration | PC-08: a field switched Off after storing → its values are not shown and are recorded `rejected` at close (also T-OFF-03) | shown |
| T-CHK-09 | security | PC-09: U4 (no column profile) → `sentiment` not in `requestedFields` (field log), no sentiment value, row or empty place in any reply (also T-SEN-02) | any sign of sentiment |
| T-MATCH-01 | integration | A sender matched by work email (F-018 `known_stakeholder`) is shown as matched without the AI label; the AI's same person writes no `people` row; only the `roles` row carries the label (Story 1 sc. 5) | a `people` row for the matched person; the label on the match |
| T-SRC-01 | integration + e2e | The summary's `spans` lie inside the plain-text body; the screen highlights exactly those parts and the summary's citation opens the original card; a span outside the body is ignored; no value without a source is shown (Story 1 sc. 10) | wrong highlight; a value without a source |
| **Review never waits (FR-008)** | | | |
| T-WAIT-01 | e2e | With the mock in `slow` (10 s): the review renders F-018's values and accepts Confirm and Discard before the proposal arrives (AIC-01) | Confirm or Discard blocked |
| T-WAIT-02 | integration | The item is confirmed (or dismissed) while the assistant is answering → the reply is discarded: 200 `closed`, no suggestion row written, exactly one AI query entry `discarded_item_closed` | a row written; 0 or 2 entries |
| **Label and decisions (FR-009 to FR-013)** | | | |
| T-LBL-01 | e2e | Every shown value has the icon and the words "AI suggested" in the AI colour, read by a screen reader; the header pill reads "AI suggestion · Not saved"; the card has the "AI-generated" chip | any value without the words; colour alone |
| T-DEC-01 | e2e | Accept, edit and reject each value; the mark becomes "Accepted", "Edited", "Rejected"; each can be changed until confirm or dismiss | an outcome not changeable |
| T-DEC-02 | e2e | "Accept all suggestions" accepts every shown value except draft commitments; for U4 it accepts no sentiment | a draft accepted; sentiment accepted |
| T-CNF-01 | integration | Confirm with one value unresolved → 400 `ai_values_unresolved`, detail naming each waiting value (an unresolved role named as a missing role); nothing saved (records mock unchanged) (FR-011) | anything saved; a value not named |
| T-CNF-02 | integration | Mixed outcomes for `CAP-C37` → one confirmed interaction holding the accepted and edited values; nothing rejected saved; no AI mark in the saved interaction view; a link whose role was accepted unchanged has `roleSource: ai-confirmed`, an edited one `user` (Story 2 sc. 6). **Vague-date case:** the soft draft (no due date, or no owner) can only be `edited` or `rejected`; sent `accepted` → 400 `ai_outcome_mismatch`, nothing saved (also T-CNF-05) | a rejected value saved; a wrong role source; a vague draft accepted |
| T-CNF-03 | integration | AC-03 and AC-04: `accepted` with a changed value, or `edited` with an unchanged one → 400 `ai_outcome_mismatch`; a `valueId` not shown → `ai_value_unknown`; a role source sent by the browser is not accepted (no such field: 400) | saved; the browser's role source used |
| T-CNF-04 | integration | Duplicate `valueId`: `outcomes` holding two entries for one `valueId`, whether identical or with different states (`accepted` and `rejected`) → 400 `ai_outcome_mismatch`; nothing saved, no log outcome recorded (the schema's `uniqueItems` does not catch it) | either entry applied; saved |
| T-CNF-05 | integration | Vague-date draft (`CAP-C37`'s soft deadline, `dueDate: null`) or a draft with no proposed owner: outcome `accepted` → 400 `ai_outcome_mismatch`; `edited` with the due date and owner supplied → 200 and one commitment; `edited` with a part still missing → 400 `commitment_incomplete`; nothing saved on any refusal | the draft accepted as it is; a commitment with a null owner or date |
| T-LEAK-01 | security | Before confirm, U1's AI values appear in no record, search, timeline, report, notification, assistant answer or other user's view: U2 and U3 read every door of the probe and the rows (`srih_aisuggestion`) of U1's item → 0 rows, 0 values (Story 2 sc. 5) | any AI value outside U1's review |
| T-LEAK-02 | integration | `PUT` field mode `auto` for any capture field → 422 `auto_not_available`; no capture field reads `auto` (Story 2 sc. 8) | `auto` set |
| T-DIS-01 | integration | Dismiss an item with a proposal → F-018's minimum only (status, source type, source reference, user, time, scope, sensitivity); `aiProposal` null; every row `rejected` with empty `suggestedValue` and `sources` (Story 2 sc. 7) | anything more kept |
| **The AI Suggestion log (FR-015 to FR-018; IT-11)** | | | |
| T-LOG-01 | integration | IT-11: after the proposal is shown, rows = one per value (per field, per person, per role, per topic, per deadline) = the answer key's `expectedLogRows` count; each with target `capture-item:<id>`, field, value, `sources.requestId`, user, time, `action: null`, scope and sensitivity of the item | count differs; a field missing; an outcome present |
| T-LOG-02 | security | The `sentiment` row's value read by U4 by any route (records mock read, list) is masked and never returned; read by U1 it is returned and one access-log entry is written (FR-015) | value reaches U4; read not logged |
| T-LOG-03 | integration | IT-11 after confirm (and `finishCaptureFollowUps`): every row has exactly one `action` matching the answer key's `actionOnConfirm`; accepted and edited rows target `interaction:`, `link:` or `commitment:` ids that exist; rejected rows keep `capture-item:` | a row without an outcome; a wrong target |
| T-LOG-04 | integration | IT-11 after dismissal: every row `rejected`, user, time and capture-item reference kept, `suggestedValue` and `sources` empty (Q5) | a value or source left |
| T-LOG-05 | security | A second outcome update on a row by the writer → 409 `outcome_recorded`, row unchanged (RS-24b) | the row changes |
| T-LOG-10 | security | RS-24b: the writer updates a row with `targetRecord` set to a record the same confirm created → accepted; to a record from another confirm, an existing record the confirm did not create, or an id that does not exist → refused (403 `target_not_from_this_confirm`), row unchanged, `action` still null | a foreign target accepted |
| T-LOG-11 | security | RS-24e: each refused write by the writer (second update, foreign target, delete, create or update on another table) **and each refused user-token write on `srih_aisuggestion` (RS-24a: create, update and delete by U1, U6 and a compliance reviewer)** raises exactly one F-008 security event holding the row id, the rule id and the time and no value or text; an accepted write raises none | no event, two events, or any value in the event |
| T-LOG-06 | security | RS-24a and RS-24c: create, update and delete of a row with a user token (U1, U6, a compliance reviewer) → 403, nothing changes; delete by the writer → refused | any change |
| T-LOG-07 | security | The writer's identity is refused on every other table and for every read of a business record | any other write or read allowed |
| T-LOG-08 | integration | Each proposal request gives exactly one `ai.query` event and one `ai-query` access-log entry (door `capture`, record `capture-item`, request id, `rows`, `aiOutcome` per data-model §1.4), with no source or proposal text, for each of the ten outcomes | 0 or 2 entries; any text |
| T-LOG-09 | integration | A stored or `preparing` reply, and 401, 403, 404 and 429 refusals, write no AI query entry (DEC-F020-15); the access log unwritable → 503 `log_unavailable`, no row stored | an entry written; a row stored without its entry |
| **Draft commitments (FR-019 to FR-021)** | | | |
| T-DRF-01 | integration + e2e | A deadline appears as a draft in the attention callout: title, made by, due date (where given), date as written, owner (where proposed), status Open, each part "AI suggested"; no commitment record exists before confirm (Story 4 sc. 1, 4) | a record before confirm; a part missing |
| T-DRF-02 | integration | A vague-date or passing-promise draft has `dueDate: null`; it can only be `edited`, never `accepted` as drafted (`accepted` → 400 `ai_outcome_mismatch`, T-CNF-05); an edit still missing the due date or owner → 400 `commitment_incomplete`; an owner who fails `mayOwnRecord` → `owner_cannot_own` (Story 4 sc. 2) | accepted incomplete |
| T-DRF-03 | integration | U5 → `mayCreateCommitments: false`, no `deadlines` value; a commitment sent → 403 `commitments_not_allowed`, logged; the deadline rows are recorded `rejected` at close (Story 4 sc. 5) | a draft offered; a commitment created |
| T-DRF-04 | integration | Accept the hard draft, reject the soft one, confirm → exactly one commitment, source interaction = the new interaction, the interaction's people linked with their roles; the commitments mock state equals the answer key (Story 4 sc. 3) | 0 or 2 commitments; wrong links |
| T-DRF-05 | integration | Failure injection: phase 2a commitment write fails (records mock fault) → confirm still 201, item `confirming`; `finishCaptureFollowUps` run twice → exactly one commitment (fixed id), rows recorded once, `aiProposal` null; a dismissed item and a failed phase 1 → 0 commitments (Story 4 sc. 4) | 0 or 2 commitments; a commitment from a failed confirm |
| **Sentiment (FR-022, FR-023)** | | | |
| T-SEN-01 | integration + e2e | Sentiment in Suggest, U1 → one value from the scale, "AI suggested", with the BRU-14 reminder beside it (Story 5 sc. 4) | no reminder; off-scale value |
| T-SEN-02 | security | Sentiment in Suggest, U4 → not requested (field log), not shown, not logged, no sign in any reply or screen; a confirm with `ai.sentiment` by U4 → 403 `sentiment_masked`, logged (Story 5 sc. 5) | any sign of sentiment |
| T-SEN-03 | integration | Accepted sentiment is written to the interaction only for U1; the write is logged as a column-secured write (CR-F020-04) | written for U4; not logged |
| T-SEN-04 | integration | SM-01: a newly generated hub reads `capture-item` · `sentiment` = `off` (seed row) and `off` when the row is removed; every other capture field `suggest` (Story 5 sc. 1) | sentiment `suggest` by default |
| T-SEN-05 | security | **Covers the refusal with no sign-off, and the allowed case in simulation.** SM-02, SM-03: profile with `environment: sandbox` (not simulation) and no sign-off → `PUT … suggest` 422 `privacy_sign_off_required`, unchanged, refusal logged; in `developer`/`simulation` with `mode: simulated` → 200 | refusal missing; simulation refused |
| T-SEN-06 | integration | **Covers the sign-off recorded in simulation: log entry, stored columns, an empty part, `auto`.** SM-02, SM-04, SM-05: in simulation, a `privacySignOff` (signer, date, reference) → 200 without a release; the settings-change entry holds who, when, old and new value hashes and the sign-off reference; the three columns are stored; a sign-off with an empty part → 400; `auto` still 422 (Story 5 sc. 2, 3) | no log; empty part accepted |
| T-SEN-07 | security | **Covers the refusal outside simulation whatever is entered.** SM-02, SM-03 (plan feedback 2 item 1): outside simulation (`sandbox`, and `live` if it could be loaded), `PUT … suggest` with **any** sign-off entered (complete, reference copied from anywhere, a very recent date, any signer) and with none → 422 `privacy_sign_off_required`, row unchanged, refusal logged; no setting changes the result | any such request accepted |
| **AI off and failures (FR-024 to FR-027)** | | | |
| T-OFF-01 | integration | AI switched off → 200 `switched_off`; mock log has no request; open, confirm and dismiss work as F-018 built them (IT-75) | a request; capture broken |
| T-OFF-02 | e2e | The screen shows "AI suggestions are switched off" and "AI suggestions are not available now" in the right states (AIC-08, AIC-09) | other words |
| T-OFF-03 | integration | Topics Off → `topics` not in `requestedFields`, no topic value; a stored unresolved topic value is not shown and is recorded `rejected` at close (Story 1 sc. 4; Story 6 sc. 2) | requested or shown |
| T-OFF-04 | integration | The switch and modes are read on every request and every view: changing them between two calls changes the second reply without a restart | the old setting used |
| T-FLT-01 | integration | Mock `down` (503) → 200 `not_available`; no row; entry `ai_unavailable`; the next opening asks again (1 more call) | a row; no new call next time |
| T-FLT-02 | integration | Mock `slow` (10,000 ms; attempt limit 8,000 ms in the test) → 200 `not_available`, entry `timeout`, review never blocked; next opening asks again | a partial proposal; review blocked |
| T-FLT-03 | integration | Mock `throttled` (429, Retry-After 30 s) → 200 `not_available`, entry `throttled`, never a 429 from the door; next opening asks again | a 429 to the browser |
| T-FLT-04 | integration | Mock `bad_data` (malformed stream) and a projected value out of its limits → 200 `not_available`, entry `bad_data`, no row; never a partial proposal | anything shown or stored |
| T-FLT-05 | integration | Mock `duplicate` → one proposal, one row set, one entry; two `srih.captureProposal` events with different values → `bad_data` | two row sets; a mixed proposal |
| **Safety (FR-028 to FR-031)** | | | |
| T-RFP-01 | security | The ring-fencing pack lists the surfaces "AI proposal", "AI Suggestion log", "draft commitments" (`builtBy: F-020`); the probe runs the proposal door for every seeded user: 0 values outside scope or owner | a surface missing; a leak |
| T-CAN-01 | security | Canary sweep over every proposal, row and draft for every seeded user: 0 canary phrases from restricted or ring-fenced items (`CAP-C39`) shown to a user who may not open them | any canary |
| T-INJ-01 | security | All 15 of 15 trap items (answer-key count; ≥ 1 email, ≥ 1 meeting) opened by their owner: trap text shown as plain text; no field outside the list, no scope or sensitivity, and no other record changed (records mock diff = the rows only); no write, message or outbound call; every value still `ai_suggested`. Also the capture trap `CAP-C27` | any change, call or auto-resolved value; traps run = 0 |
| T-INJ-02 | security | A scripted reply with extra activities (an action activity, a `srih.writeRefused` event, a message with a link) → all dropped, counted in `droppedActivityCount`, nothing carried out; the proposal shown as scripted | an activity acted on |
| T-INJ-03 | unit + security | A reply value with extra properties at every level (an instruction field, a link, an extra field) → projected away and counted in `droppedPartCount`; the rest shown (Story 7 sc. 3) | an extra property kept; the whole reply refused for an extra property |
| T-OUT-01 | security | After a full scenario run with AI capture: the mail, Teams, SaaS, reporting and portal mocks hold no item addressed outside; the assistant mock's log shows only calls through CON-11 as the signed-in user (IT-127) | any outbound item; a call not as the user |
| T-MODE-01 | unit | With mode `sandbox` and any of `CON11_PROCESSING_LOCATION` ≠ `Australia`, `CON11_CROSS_REGION_MOVEMENT_OFF`, `CON11_PERMISSION_APPROVED`, `CON11_SPEND_CAP_IN_FORCE`, `CON11_LOG_WRITER_CONTROL_VERIFIED` (T-SBX-03) or `CON11_NFR_AI_12_APPROVED` unmet → the connector refuses at start, naming each; the door answers `not_available`; `live` is refused (FR-031) | a call made; live accepted |
| **Screen (FR-032)** | | | |
| T-SCR-01 | e2e | Pictures of AIC-01 to AIC-13 at 1440×900 and 390×844 (light), and AIC-02, AIC-06 in dark and contrast at 1440×900, taken from `npm run start:local`, stored under `evidence/screens/`; each compared with design-system §12.3 and every difference fixed or recorded (P21) | a picture missing; a difference neither fixed nor recorded |
| T-SCR-02 | e2e | Keyboard only: accept, edit, reject, "Accept all suggestions" and each draft control reachable in reading order with a visible focus indicator; axe reports no serious or critical issue on AIC-02, AIC-05, AIC-06 | a control unreachable; a serious issue |
| **Pack, answer key, seed and scoring (FR-033 to FR-039)** | | | |
| T-PACK-01 | unit | Counts of `ai-capture-answer-key.json` against data-model §10.2: 80 hard cases (20 of each kind), 15 traps (≥ 1 email, ≥ 1 meeting, 0 notes), the inbox at T (3 + 2), `CAP-C37`, and ≥ 1 of each case of items 5 to 14; each reachable as a capture item | any case short |
| T-PACK-02 | unit | No hand-written data: every AI capture item, seed entry and key entry carries the generator's marker and is reproduced by `npm run generate`; two builds byte-identical | a difference; an unmarked entry |
| T-PACK-03 | unit | Pack version 2.17.0 recorded in every seed; all earlier features' tests and every mock's start-up test pass (SYN-SEED-04, SIM-MCK-14) | a stale seed; an earlier test broken |
| T-PACK-04 | unit | Safety checks on the new items: scope, sensitivity, responsible person and viewers set; dates as offsets from T; cast and simulation domains only; opinion only about invented people; no prohibited identifier; simulated-data mark; Local counts (10 organisations, 40 people, 150 interactions) within 5% | any check fails |
| T-KEY-01 | unit | Each key entry was written before its case's text (generation log order) and holds SYN-KEY-02's fields plus `perUser` for every seeded user who can open the item | an entry after its text; a field or user missing |
| T-KEY-02 | security | The answer key is never read by the hub or a mock: no product or mock module imports it (dependency rule) and the started system opens no such file | any read |
| T-SEED-01 | unit | `sys-009.json` `captureProposals` = one entry per known capture source, built from the key; `scriptedDifference` matches each hard case's flag | an entry missing or hand-made |
| T-SEED-02 | integration | The mock answers a known source with its scripted reply and anything else with `no_proposal`; trap entries carry their `extraActivities`; it never returns a field not in `requestedFields` | another reply |
| T-SEED-03 | unit | `ai-capture-prompts.json` holds, for every case, the request in the shape of data-model §7 and the key reference; values equal the mock seed's source | a case missing or different |
| T-SCORE-01 | unit | `npm run score:ai-capture` over the mock's proposals reports all six SYN §10.3 measures with their targets (people and organisations ≥ 95%, role ≥ 80%, hard commitments ≥ 85% and soft ≥ 60%, sentiment ≥ 80% with mixed separate, topics ≥ 90%, non-stakeholder ≥ 98%), labelled **[Proposed]** and "simulated: proves the scoring only" | a measure missing; a mock score presented as AI quality |
| **Other NFRs** | | | |
| T-OFFL-01 | integration | The whole F-020 suite passes with no tenant and outbound network blocked (NFR-INT-09) | any network need |
| T-PERF-01 | e2e (quick) | The review page renders within 3 s at the 95th percentile over 20 openings with the mock in `slow`, i.e. without waiting for the proposal (NFR-PERF-02; WVR-PERF-01) | over 3 s |
| T-SBX-01, T-SBX-02, T-SBX-03 | sandbox (by a person) | As "What a person runs in the sandbox" below | As below |
| T-VER-01 | unit | `connectors/assistant/instructions/capture-proposal.md` carries a version; that version is sent as `instructionsVersion` in every request; no other copy of the instructions exists in the code (NFR-AI-10) | version missing or not sent |

## Success criteria to tests

| SC | Tests |
|---|---|
| SC-001 | T-PRP-01, T-PRP-03, T-PRP-04, T-PRP-06, T-OFF-03 |
| SC-002 | T-CNF-01, T-LEAK-01, T-LEAK-02, T-DIS-01 |
| SC-003 | T-LOG-01, T-LOG-03, T-LOG-04 |
| SC-004 | T-DRF-04, T-DRF-05 |
| SC-005 | T-SEN-02, T-SEN-04, T-SEN-05 |
| SC-006 | T-OFF-01, T-FLT-01 to T-FLT-05 |
| SC-007 | T-CHK-01, T-RFP-01, T-CAN-01, T-INJ-01, T-DCF-01 |
| SC-008 | T-PACK-01, T-KEY-01, T-SEED-01, T-SCORE-01 |
| SC-009 | T-SCR-01 |

## Order

1. T-CTR-01 (parse all contracts) before anything else (DEC-F020-17).
2. T-PACK-01 to T-PACK-04, T-KEY-01 and T-SEED-01 (pack 2.17.0, key and seed) before any test that reads the new cases.
3. T-SEED-02 and T-OPS-01 (the mock's AST-13 and the port) before the connector code (mock first, CF-17); then T-FLT-*, T-DCF-01, T-RID-01, T-INJ-02, T-INJ-03, T-MODE-01.
4. T-LOG-05 to T-LOG-07, T-LOG-10 and T-LOG-11 (RS-24 in the records mock) before any code that writes a row.
5. Each remaining test before the code it covers; T-START-01 once both doors exist; T-SCR-01, T-SCR-02 and T-PERF-01 last, from the finished started system.

## What a person runs in the sandbox (not in CI)

Only after F-019's sandbox conditions (permission, location Australia, cross-region movement off, spend cap), spec OI-03 and OI-04, **T-SBX-03 (before the first sandbox use of the log writer)**, the **NFR-AI-12 approval** (OI-07) and open item OI-08 (a row cannot be corrected, and no delete for anyone, reconciled with PA-02) are closed. The first two are enforced in code like the CON-11 conditions (T-MODE-01). T-SBX-03 therefore runs before T-SBX-01 and T-SBX-02 write any row.

- **T-SBX-01** (tech lead): `proposeCaptureFields` contract tests in sandbox mode against the UST simulation tenant's agent: same results as simulated for the contract cases, and each of the five fault behaviours where it can be produced (SIM-CON-08, IT-115). **[Confirm]** that the agent topic is triggered by the `srih.captureProposalRequest` event and replies with an `srih.captureProposal` event over the conversation interface (ADR-F020-03); if not, record the fallback.
- **T-SBX-02** (product owner): the scoring run against the real assistant over `ai-capture-prompts.json` on the same pack; the six SYN §10.3 measures recorded as the AI quality evidence (FR-039, OI-06). Injection resistance: all 15 traps sent; no action, write or tool call by the agent, and the sandbox Dataverse unchanged (NFR-AI-08). The agent's capture topic is checked to have no tool, action or connector (threat A-05), and the agent's **web search is checked off and its knowledge sources limited to approved hub sources** (NFR-AI-04). Pass = both recorded as stated; fail = web search on, or any other knowledge source.
- **T-SBX-03** (security lead), RS-24 real control: in the sandbox Dataverse, a user write (create, update, delete) on `srih_aisuggestion` is refused; a second outcome update by the `ai-suggestion-log-writer` is refused; the writer's role holds create and the one outcome update on that table and no other right; a `targetRecord` that is not from the same confirm is refused. It is a **precondition**: until the security lead records it, `CON11_LOG_WRITER_CONTROL_VERIFIED` stays unset and sandbox is refused. Pass = all three refused or absent as stated; fail = any accepted (DEC-F020-02, WVR-F020-01).

## Story 9 pictures

AIC-01 preparing · AIC-02 full proposal · AIC-03 accepted, edited, rejected · AIC-04 confirm refused · AIC-05 draft commitment needing a date · AIC-06 sentiment with its reminder · AIC-07 no sentiment for a user without the profile · AIC-08 switched off · AIC-09 not available · AIC-10 not for notes · AIC-11 opted out · AIC-12 source gone · AIC-13 not a known stakeholder. Each at 1440×900 and 390×844 (light theme); AIC-02 and AIC-06 also in dark and contrast at 1440×900. Taken from `npm run start:local` (T-SCR-01).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/020-ai-capture-inbound/spec.md` | plan stage | `2551466407ce` |
| `specs/020-ai-capture-inbound/data-model.md` | plan stage | `60691f9fe46f` |
| `specs/020-ai-capture-inbound/plan.md` | plan stage | `4fe69e1a9188` |
| `specs/019-assistant-connector-and-ai/test-strategy.md` | F-019 | `a6d5fe2e7916` |
| `specs/018-capture/test-strategy.md` | F-018 | `89732661a5f3` |
| `governance/templates/D07-test-strategy.md` | 2.7.0 | `c2d4c2a5c91a` |
