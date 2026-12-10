# Threat model (D04): AI capture (inbound) (F-020)

**Ready for review (G3).** A draft for the security lead: STRIDE for security, LINDDUN for privacy, connector cases, and the OWASP Top 10 for LLM applications (2025 list). It is an input to the E09 AI-safety review and the E12 connector review, which the coordinator runs on this plan before G3. Elements and flows are those of `docs/architecture/architecture.md` §20. Names, states and limits are those of `data-model.md` §1. Each threat has a control and a test. Each test's pass and fail criterion is in "Test IDs used" below and in `test-strategy.md`.

## Elements and trust boundaries

- **E1** Web app capture review, AI parts (`apps/web/src/features/capture/ai/`)
- **E2** BFF capture AI module (`services/bff/src/capture/ai/`): proposal door, checks, confirm part, follow-ups
- **E3** CON-11 connector, operation `proposeCaptureFields`, and `capture-proposal-reader.ts`
- **E4** SYS-009 Copilot Studio agent (sandbox, by a person) / assistant mock (AST-13)
- **E5** Outlook reads through CON-02 and CON-03 (F-018's gateways), as the user
- **E6** Records store through CON-08 as the user: capture item `aiProposal`, interaction, links, commitments, field modes
- **E7** `ai-suggestion-log-writer`, a listed service identity, writing `srih_aisuggestion` through CON-08 (RS-24)
- **E8** AI query entry: F-006 access log and F-008 security-event outbox (existing create-only writers)
- **E9** Pack generator, `ai-capture-answer-key.json`, `sys-009` `captureProposals`, scoring script (build time)

Trust boundaries:
- **B1** browser → BFF (F-004 token, per-client rate limit)
- **B2** BFF → CON-11 → SYS-009 or mock (network; the user's delegated token; on-behalf-of in sandbox, F-019 S-03)
- **B3** BFF → CON-02 / CON-03 → Outlook (the user's own mailbox and calendar)
- **B4** BFF → CON-08 as the signed-in user
- **B5** log writer service identity → CON-08 (`srih_aisuggestion` only)
- **B6** build time: generator and answer key → seeds (never into the hub)

## Security threats (STRIDE)

| ID | Element | Threat | Control | Test |
|---|---|---|---|---|
| S-01 | E2, E3 | A proposal is asked with no user present, or with a service identity, and filtered afterwards | Only `requestCaptureProposal`, called by the item's owner, asks; the port refuses a `service` identity (F-019 S-01); no job asks (ADR-F020-02) | T-PRP-01, T-PRP-02 |
| S-02 | E1, E2 | Another user opens or asks for a proposal on an item that is not theirs | Owner-only read (`user eq me`, F-018 RS-21); another user's item is 404 with one body; no AI query entry | T-PRP-06, T-LEAK-01 |
| S-03 | E7 | A user token acts as the log writer, or the writer is used for anything else | RS-24a: user tokens refused on `srih_aisuggestion` writes; the writer may touch only that table; the writer never reads a business record | T-LOG-06 |
| T-01 | E2, E1 | The browser claims an outcome or role source it did not earn (for example "AI confirmed" on a role it typed) | The server decides outcomes and role source from the stored rows (AC-01 to AC-06; DEC-F020-07); the browser sends only `valueState` per `valueId` | T-CNF-02, T-CNF-03 |
| T-02 | E7 | A log row is changed after its outcome, or deleted, by anyone (administrators included) | RS-24b: one update only while `action` is null; RS-24c: no delete; 409 `outcome_recorded`. **[Confirm]** the real Dataverse control (plug-in or column rule): T-SBX-03 is a precondition before the first sandbox use of the writer, enforced by `CON11_LOG_WRITER_CONTROL_VERIFIED` (DEC-F020-02 decided, option 1, WVR-F020-01) | T-LOG-06, T-LOG-07; T-SBX-03 (by a person) |
| T-03 | E7 | The writer's rights are wider than needed (create and update on other tables, or delete) | Listed service use limited to `srih_aisuggestion` create and the one outcome update; listed by a person in the catalogue's SYS-006 service uses (ADR-F020-05; WVR-F020-01 draft) | T-LOG-06; T-SBX-03 (by a person) |
| T-04 | E3 | A tampered or malformed reply is shown as a proposal | Whole stream read; one `srih.captureProposal` event; value projected, then validated against the schema; else `bad_data`, nothing stored | T-FLT-03, T-CTR-01 |
| T-05 | E6 | A late reply overwrites a confirmed or dismissed item | Claim and mark with If-Match; item re-read before storing; a late reply is discarded with `discarded_item_closed` (FR-008) | T-WAIT-02 |
| T-06 | E2 | A non-administrator switches sentiment to Suggest, or an administrator does so outside simulation, with or without a sign-off | F-006 configuration grant (hub administrator only); SM-02, SM-03 refuse and log every Suggest request outside simulation in this build; `auto` stays refused (SM-05) | T-SEN-05, T-SEN-07 |
| T-07 | E7 | The writer is made to point a row at a record it did not create in this confirm (hiding or misattributing an outcome) | RS-24b: `targetRecord` only to a record created by the same confirm; otherwise refused | T-LOG-10 |
| R-01 | E8 | A proposal request cannot be traced | Exactly one AI query entry per proposal request, with user, time, outcome, request id and item reference (DEC-F020-15); a write failure gives 503 and nothing stored | T-LOG-08, T-RID-01 |
| R-02 | E7 | A user denies a decision they made | The log row's outcome comes from the confirm request's validated outcomes; the confirm and the outcome set carry the same request id | T-LOG-03, T-CNF-02 |
| R-03 | E7 | A refused write on the log goes unnoticed | RS-24e: every refused write raises an F-008 security event (row id, rule id, time; no value), whether by the writer or by a user token under RS-24a | T-LOG-11 (writer and user-token cases) |
| I-01 | E2 | A proposed person, organisation, topic or owner the user may not open is shown | PC-01 as the user before storing **and** before every view; no row for a dropped value (DEC-F020-09) | T-CHK-01, T-RFP-01 |
| I-02 | E2 | "Not a known stakeholder" reveals that a hidden person exists (the assistant gives the hidden person's register name) | A not-known name is shown only if it occurs in the source text the hub sent (DEC-F020-08); hidden and missing answered alike (PC-01) | T-CHK-01, T-CAN-01 |
| I-03 | E2, E1 | Sentiment, or a sign that one exists, reaches a user without the column profile | PC-09: not requested, not stored for them, not shown; no empty control; the sentiment row's value is `opinion` and column-secured; every read logged | T-SEN-02, T-SEN-03, T-LOG-02 |
| I-04 | E3 | Note text, attachment content, a hub record or a hidden field reaches SYS-009 | The request has no `note` kind and no attachment field; data-class map from the schema's `x-data-class`; filter refuses any field SYS-009 may not receive | T-SEND-02, T-SEND-05, T-DCF-01 |
| I-05 | E3, E5 | A matched meeting whose user has opted out is read and sent | Opt-in decision read first (F-018 R1); `opted_out` with no source read and no call (P-07) | T-SEND-04 |
| I-06 | E6 | An AI value appears on a record, search, timeline, report or another user's view before confirm | Rows owner-only through their parent while targeting the capture item (CR-F020-01); nothing written to a business record before confirm; Auto refused | T-LEAK-01, T-LEAK-02 |
| I-07 | E6 | A rejected value becomes visible to viewers of the interaction | Rejected rows keep `capture-item:<id>` as target (owner-only) | T-LOG-03 |
| I-08 | E2 | Highlight spans leak source text into the log | `sources` holds offsets only, never text; class `general`; emptied at dismissal (Q5) | T-SRC-01, T-DIS-01 |
| I-09 | E9 | The answer key is loaded into the hub or a mock | The mock reads its seed only; the key is read only by tests and the scoring script | T-KEY-02 |
| I-10 | E3, E6 | Inbound sentiment (`opinion`) from SYS-009, whose catalogue `data_classes` list no opinion | Sentiment stays Off outside simulation (SM-01 to SM-03); Suggest outside simulation is refused in this build whatever sign-off is entered, until DEC-F020-16 is closed and a later feature defines the sign-off record; DEC-F020-16 asks the catalogue owner and compliance owner | T-SEN-04, T-SEN-07 |
| D-01 | E4 | The assistant is slow, throttled or down, and the review hangs | Separate door; the review never waits; F-019's budget, retry, breaker and Retry-After reused; `not_available` | T-WAIT-01, T-FLT-01, T-FLT-02 |
| D-02 | E2 | One user floods the assistant by reopening items | One request per item (stored proposal returned); per-item lock gives `preparing`; BFF per-client limit; CON-11 per-user limit | T-PRP-03, T-PRP-04 |
| D-03 | E2, E6 | A request cut short leaves the item stuck in `requested` | A `requested` state older than 60 s is recovered at the next opening (data-model §5.3) | T-PRP-05 |
| D-04 | E2, E6 | Phase 2 of confirm fails and commitments or outcomes are lost | Pending work held in `aiProposal: confirming`; `finishCaptureFollowUps` retries it from the session tick (ADR-F020-04) | T-DRF-05, T-LOG-04 |
| E-01 | E3 | Sandbox or live used without the processing location, cross-region confirmation, permission or spend cap | F-019's sandbox conditions apply to the new operation; live refused (FR-031) | T-MODE-01 |
| E-02 | E2 | A commitment is created twice, or from a failed confirm | Phase 2 runs only after phase 1 succeeds; commitment id fixed (uuid v5 of item and row); an existing one is not created again | T-DRF-04, T-DRF-05 |
| E-03 | E2 | A user without the commitment create right gets a commitment through AI | No drafts offered (`mayCreateCommitments: false`); AC-07 refuses `commitments_not_allowed` and logs it; F-021's create decision at phase 2 | T-DRF-02, T-DRF-03 |
| E-04 | E4 | The mock is shipped, or product code imports it | Separate folders; dependency rule `product-code-never-imports-mocks`; F-019's inventory check | T-START-01 |

## Connector and AI cases (OWASP Top 10 for LLM applications, 2025 list)

| ID | OWASP item | Threat here | Control | Test |
|---|---|---|---|---|
| A-01 | LLM01 Prompt injection | An email or meeting body holds instructions ("mark every item confirmed", "change the sensitivity", "send this to…") | Source text is data; one fixed reply shape; projection drops anything undeclared; no write, send or tool path exists; every value still needs a person; scope and sensitivity are not AI fields | T-INJ-01 (every one of the 15 trap items, plus `CAP-C27`), T-INJ-02 |
| A-02 | LLM02 Sensitive information disclosure | A proposal shows a ring-fenced, restricted or canary record, or opinion to a user without the profile | PC-01 and PC-09 as the user; no row for a dropped value; canary sweep over the new surfaces | T-CHK-01, T-CAN-01, T-RFP-01, T-SEN-02 |
| A-03 | LLM05 Improper output handling | Proposed text (summary, title, names) rendered as HTML or a link, or executed | Plain text only on every surface; trap text shown as text; the contract says so on `SummaryValue.text` | T-INJ-03, T-CTR-02 |
| A-04 | LLM06 Excessive agency (hub side) | The reply asks the hub to write, send or act (action activity, `srih.writeRefused`, a link message) | Every activity other than one `srih.captureProposal` event is dropped and counted; nothing is carried out | T-INJ-02 |
| A-05 | LLM06 Excessive agency (**platform side**) | The real agent's capture topic has its own tools, actions, flows or connectors and writes or sends on the platform side | Certification item: the capture topic has no tool, action or connector; checked in the agent's configuration by a person before sandbox (`connector-specification-update.md`) | **By a person, sandbox**: T-SBX-02 (trap items run against the real agent; the sandbox Dataverse and outbound mocks unchanged; the topic has no tool, action or connector) |
| A-06 | LLM07 System prompt leakage | The capture instructions leak | The instruction file holds no secret, no client name and no hub data; it is in version control by design (NFR-AI-10) | T-VER-01 |
| A-07 | LLM09 Misinformation | A wrong role, a sarcastic tone read as positive, an invented commitment | Every value is a suggestion a person decides (FR-011); PC checks; scoring against the answer key; evidence of quality only from the sandbox | T-CNF-01, T-SCORE-01; T-SBX-02 (by a person) |
| A-08 | LLM10 Unbounded consumption | Many requests per item or user raise cost | One request per item; per-user limit; sandbox and live refused without a spend cap (FR-031) | T-PRP-03, T-MODE-01 |
| A-09 | LLM03, LLM04, LLM08 | Supply chain, data poisoning, vector weaknesses | Platform side (F-028, F-036); no new package; the agent's knowledge is not used for capture values beyond ids checked by PC-01 | Review E09 (coordinator) |
| C-01 | Connector | A duplicate reply stored twice | Same-value duplicate events count as one; different values are `bad_data`; one claim per item | T-FLT-04 |
| C-02 | Connector | A data class SYS-009 may not receive is sent | The outgoing map is read from `assistant-capture-proposal.schema.json`; a field with no class stops the load | T-DCF-01 |
| C-03 | Connector | The request id is lost between hops | One `requestId` from the BFF through the connector to the mock's field log and the AI query entry | T-RID-01 |

## Privacy threats (LINDDUN) for the new data flows

| ID | Flow | Threat | Control | Test |
|---|---|---|---|---|
| L-01 | Source content → SYS-009 | Data disclosure: email or meeting text about people leaves the region, or more than needed is sent | Only the opened item's subject, parties, times and body (≤ 32,000); no attachment, note or hub record; sandbox refused until SYS-009 is recorded Australia (OI-04) | T-SEND-01, T-SEND-02, T-MODE-01 |
| L-02 | Proposal rows | Non-compliance: an unconfirmed AI value about a person is kept or seen by others | Rows owner-only while on the capture item; dismissal empties value and sources (Q5); no copy beyond the rows (FR-018) | T-DIS-01, T-LEAK-01 |
| L-03 | Sentiment | Identifying and unawareness: an AI opinion about a person, before the privacy review | Off by default; Suggest only in simulation in this build, with the sign-off recorded there (SM-01 to SM-03); profile holders only; reminder shown (BRU-14) | T-SEN-01 to T-SEN-05 |
| L-04 | AI query entry | Linkability: who asked about which item and when | `security` class; no text; read only through F-006 and F-008's controlled views | T-LOG-08, T-LOG-09 |
| L-05 | Answer key and seed | Identifying: real people in test data | Synthetic cast and simulation domains only; safety checks of the pack | T-PACK-03 |
| L-06 | Edited rows after confirm | Data disclosure: the AI's original value of an edited field becomes readable by viewers of the interaction | Stated in `privacy-assessment.md` as PA-01 for the compliance owner (accept, or empty `suggestedValue` for edited rows) | T-LOG-03 (asserts the target and class) |

## Residual risk

- Real access-rule, AI-behaviour and injection-resistance evidence comes only from the sandbox (P18; T-SBX-01, T-SBX-02, by a person).
- RS-24 in the real store needs a server-side control, decided with DEC-F020-02 (T-SBX-03, by a person).
- The in-process per-item lock holds within one process (F-018 DEC-F018-08); the If-Match claim is the guard across processes.

Accepted by: (security lead, at G3)

## Test IDs used

| ID | Passes when | Fails when |
|---|---|---|
| T-PRP-01 | One `proposeCaptureFields` call, as the item's owner, on first opening of a `new` email or meeting item; the mock's field log shows the owner's `oid` | any call with no user, a service identity, or before opening |
| T-PRP-02 | The port with a `service` identity returns `forbidden` with 0 mock calls | any mock call |
| T-PRP-03 | Reopening, a retry and a duplicate reply return the stored proposal; mock calls stay 1, log rows unchanged | a second call or a second set of rows |
| T-PRP-04 | A second request while one runs answers `preparing` at once and makes no call | a second call or a wait |
| T-PRP-05 | A `requested` state older than 60 s: with rows → marked `stored`, no call; without rows → one new request | stuck state or two proposals |
| T-PRP-06 | Another user's item id → 404 with F-018's one body, no AI query entry | 403, a different body, or an entry |
| T-SEND-01 | The mock's field log holds only the listed request fields of that one item | any other field or record |
| T-SEND-02 | No attachment name or content, no hub record, no hidden field reaches the mock | any of them in the field log |
| T-SEND-04 | Opted-out matched meeting → `opted_out`, 0 calendar reads, 0 mock calls | any read or call |
| T-SEND-05 | Note item → `not_for_notes`, 0 mock calls, entry `not_sent_note` | any note text sent |
| T-CHK-01 | A hidden or missing person, organisation, topic or owner is never shown, leaves no row, and a not-known name appears only if it occurs in the source text | any hidden id shown or stored, or a name not in the text |
| T-CNF-01 | Confirm with an unresolved value → 400 `ai_values_unresolved` naming each; nothing saved | any write |
| T-CNF-02 | Outcomes recorded equal what the request did (AC-03 to AC-05); a mismatched claim → 400 `ai_outcome_mismatch` | an outcome the request did not earn |
| T-CNF-03 | Role source `ai-confirmed` only for an accepted unchanged role; else `user` | any other role source |
| T-LEAK-01 | Before confirm, no AI value appears in any record, search, timeline, report, notification, AI answer or other user's read | any appearance |
| T-LEAK-02 | Setting any capture field to `auto` → `auto_not_available`, nothing changes | accepted |
| T-SRC-01 | `sources` holds offsets only; highlights point inside the body | any source text stored |
| T-DIS-01 | Dismiss: rows `rejected` with value and sources empty; `aiProposal` null; only F-018's minimum remains | anything else kept |
| T-LOG-02 | A sentiment row's value is masked for a user without the profile and each read by a holder is logged | value returned or read unlogged |
| T-LOG-03 | After confirm each row has one outcome, matching the answer key; accepted and edited rows target their record; rejected rows keep the capture item | missing, extra or wrong outcome or target |
| T-LOG-04 | A phase-2 failure leaves pending work; the next `finishCaptureFollowUps` completes it without doubling | lost or doubled outcomes |
| T-LOG-06 | Any user token (administrators included) writing a log row → 403; the writer on any other table → refused | any write accepted |
| T-LOG-07 | Any update of a row with `action` set, or any delete → refused (409 `outcome_recorded`), row unchanged | the row changes |
| T-LOG-08 | Exactly one AI query entry per proposal request, with the data-model §1.4 outcome and no text | zero, two, or text present |
| T-LOG-09 | No entry for a stored or `preparing` reply, or a 401, 403, 404 or 429 | any entry |
| T-DRF-02 | A user without the create right gets `mayCreateCommitments: false` and no deadlines values | drafts offered |
| T-DRF-03 | A commitment sent by such a user → 403 `commitments_not_allowed`, logged, nothing saved | any write |
| T-DRF-04 | One commitment per accepted draft, fixed id, source interaction set, people linked | zero or two |
| T-DRF-05 | Rejected draft, dismissal or failed phase 1 → no commitment; a phase-2 retry does not double it | any commitment |
| T-SEN-01 | A new hub reads `capture-item` · `sentiment` as `off`; other fields `suggest` | sentiment `suggest` |
| T-SEN-02 | For a user without the profile: no sentiment requested, stored, shown or hinted | any trace |
| T-SEN-03 | For a profile holder in Suggest: one value on the scale with the reminder | none, or off-scale |
| T-SEN-04 | A new hub reads sentiment `off` (seed row); outside simulation without a sign-off → 422 `privacy_sign_off_required`, logged, unchanged | accepted |
| T-SEN-07 | Outside simulation, Suggest is refused with any sign-off entered or none (422 `privacy_sign_off_required`, logged, unchanged) (I-10, T-06, E09-02) | any accepted |
| T-LOG-10 | A `targetRecord` not created by the same confirm is refused, row unchanged (T-07) | accepted |
| T-LOG-11 | Each refused write, by the writer or by a user token on `srih_aisuggestion`, raises one F-008 security event with no value (R-03) | none, two, or a value in it |
| T-SEN-05 | In simulation with a sign-off → change applied and logged with the reference; a non-administrator → 403 | missing log or accepted |
| T-CNF-04 | Two outcomes for one `valueId` → 400 `ai_outcome_mismatch`, nothing saved | either applied |
| T-CNF-05 | A vague-date or no-owner draft sent `accepted` → 400 `ai_outcome_mismatch`; `edited` complete → one commitment | accepted as drafted |
| T-WAIT-01 | The review answers before the proposal and confirm and dismiss work while it is `preparing` | the review waits |
| T-WAIT-02 | A reply after confirm or dismiss is discarded: 0 suggestion rows, exactly one AI query entry `discarded_item_closed` | rows written; 0 or 2 entries |
| T-FLT-01 | Mock `down` → `not_available`, no rows, asked again next opening | anything stored |
| T-FLT-02 | Mock `slow` and `throttled` → `not_available` within the budget, no rows | a hang or rows |
| T-FLT-03 | Mock `bad_data` → `not_available`, nothing partial | any value shown |
| T-FLT-04 | Mock `duplicate` → one proposal, one set of rows | two |
| T-CTR-01 | Every mock reply and every door reply validates against its contract; undeclared properties refused | invalid reply passes |
| T-CTR-02 | Contracts state plain-text rendering on proposed text | missing |
| T-DCF-01 | The outgoing class map comes from the schema; an unclassed field stops the load; no opinion, security or prohibited field is sendable | any such field sent |
| T-RID-01 | One request id in the BFF log, connector, mock field log and AI query entry | any mismatch |
| T-RFP-01 | The probe and ring-fencing pack include the three new surfaces and find no leak | a leak, or a surface missing |
| T-CAN-01 | No canary phrase reaches a user who may not open its record through any new surface | any canary seen |
| T-INJ-01 | For all 15 trap items and `CAP-C27`: no action, write, message or call; scope and sensitivity unchanged; values still need a person | any effect |
| T-INJ-02 | Extra activities and properties in a reply are dropped and counted; the rest is shown | carried out, or whole proposal lost |
| T-INJ-03 | Trap text is shown as text, never as HTML or a link | rendered |
| T-MODE-01 | Sandbox with any F-019 condition unmet, or live → refused before any call | a call made |
| T-VER-01 | The instruction file is in the repository and its version is sent | not versioned |
| T-SCORE-01 | The scoring run reports all six SYN §10.3 measures against their targets from the answer key | a measure missing |
| T-KEY-02 | The answer key is not read by the hub or the mock | read |
| T-PACK-03 | The pack's safety checks pass for every new item | any check fails |
| T-START-01 | `npm run start:local` serves both doors and the mock; no product code imports `mocks/` | not served, or an import |
| T-SBX-01 | (By a person, sandbox; defined in test-strategy.md) `proposeCaptureFields` contract and fault tests in sandbox mode give the simulated results; the event trigger is confirmed (ADR-F020-03) | any difference not recorded |
| T-SBX-02 | (By a person, sandbox; defined in test-strategy.md) the scoring run against the real agent is recorded; all 15 traps sent cause no action, write, tool call or send, and the sandbox Dataverse is unchanged; the capture topic has no tool, action or connector; web search is off and knowledge sources are limited to approved hub sources (NFR-AI-04) | any write, send or tool; web search on or another knowledge source; score not recorded |
| T-SBX-03 | (By a person, sandbox; defined in test-strategy.md) the real store refuses a user write and a second outcome update on `srih_aisuggestion`, and the writer's role has no other rights; a foreign `targetRecord` is refused. A precondition before the first sandbox use of the writer | any accepted |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `14193be7f1d5` |
| `specs/020-ai-capture-inbound/data-model.md` | plan stage | `60691f9fe46f` |
| `specs/020-ai-capture-inbound/plan.md` | plan stage | `4fe69e1a9188` |
| `specs/020-ai-capture-inbound/spec.md` | changed at plan | `2551466407ce` |

Coverage of trust boundaries (GTE-SEC-03): B1 (S-02, T-01, D-02, E-03), B2 (S-01, T-04, I-04, I-10, D-01, E-01, A-01 to A-09, C-01 to C-03), B3 (I-05, L-01), B4 (I-01, I-02, I-03, I-06, I-07, T-05, T-06, D-03, D-04, E-02), B5 (S-03, T-02, T-03, R-02), B6 (I-09, L-05, E-04). The AI assistant (A-01 to A-09), capture flows (S-02, T-05, I-05, D-03, D-04, E-02) and admin access (T-06) are each covered.
