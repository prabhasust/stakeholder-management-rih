# Test strategy (D07): Ask in Plain English and Copilot Assistant (F-028)

**Ready for review (G3).** Every test is written first and seen to fail before its code (P10), and the first failing run is recorded in `implementation-notes.md`. Test data comes only from the synthetic pack and its answer key, extended by script (FR-024 to FR-026); no test writes its own prompts, names or answers. Each test asserts what a caller observes: a response, a refusal, a value on screen. Test ids use prefixes F-019 does not use, so they can sit in the answer key's `testId` (`^T-[A-Z]+-[0-9]{2}$`).

## Levels and where they run

| Level | Runner and location | Start path |
|---|---|---|
| Unit (generator, configuration, message list, reply mapping) | Vitest, `tests/unit/` | none |
| Component (pane states, FE-13, FE-35) | Vitest + React Testing Library, jsdom (`@vitest-environment jsdom`), `tests/unit/ask-pane-*.test.tsx` | none |
| Contract (BFF and vendor contracts, seed and answer-key schemas, configuration schema) | Vitest, `tests/contract/` | `startSystem()` for live replies |
| Integration (ask route, mock, AI query entry, suggested-questions route) | Vitest, `tests/integration/`, through `startSystem()` (`tests/helpers/started-system.ts`) | `npm run start:local` parts |
| Browser (pane end to end, Teams form, widths, accessibility, timing) | Playwright 1.65.1, `tests/e2e/ask-pane-*.spec.ts`, `tests/e2e/playwright.config.ts` (global set-up calls `startSystem`) | the started system, web app on 5173 |
| Security (ring-fencing surface, probe, canaries, opinion markers) | Vitest `tests/security/` and Playwright `tests/e2e/ask-pane-ring-fence.spec.ts` | started system |
| By a person, sandbox | `sandbox-handoff.md` (written at implement, FR-023) | UST simulation tenant |

## Tests

| ID | Level | Requirement | What the caller observes | Pass | Fail |
|---|---|---|---|---|---|
| T-CTRD-01 | Contract | FR-015, OI-09, G2 cond. 2 | (a) BFF contract 1.2.0 accepts `{outcome: declined, requestId}` and refuses it with any other property; (b) the mock's stream for an off-topic question validates against vendor contract 1.2.0 and holds one `srih.declined` event, no message; (c) seed schema; (d) answer-key schema; (e) the started system's AI query entry for a declined question (`contracts/declined-and-seed-changes.md`) | all five as stated; (a) to (d) fail on the 1.1.0 files first | any part not as stated |
| T-CTRD-02 | Contract | P5, DEC-F028-08 | `ask-pane-bff.openapi.yaml`, `assistant-configuration.schema.json` and F-019's four changed files parse and validate; every property carries `x-data-class`; the JSON schema validator registers `x-data-class` as an annotation keyword | all parse; no property without `x-data-class` | a parse error or a property without it |
| T-SUGG-01 | Integration | FR-002, ADR-F028-03 | `GET /api/v1/assistant/suggested-questions` as each of the four users: `200 {questions}` equal to the seeded three, in order; reply validates against the contract (no undeclared property) | exact match for all four | any difference |
| T-SUGG-02 | Integration | FR-002 | No token → 401; no hub role → 403; over the per-client limit → 429 with `Retry-After`; a query string → 400; setting row missing, not JSON, 6 items, or a 2,001-character item → `200 {questions: []}` and a diagnostic `suggested_questions_unreadable` that holds no question text; store down → 503 | each as stated | any other status or body; question text in a diagnostic |
| T-DECL-01 | Integration (mock) | FR-015, AST-12 | Every `off-topic` and `opinion` seed question asked of the mock as each of the four users gives exactly one `srih.declined` event and no message | 11 × 4 = 44 of 44 | any message, text or other event |
| T-DECL-02 | Unit (connector) | FR-015, A-04 | `reply-reader.ts`: `srih.declined` → `declined`; `srih.declined` + message → `declined` (text dropped); `srih.writeRefused` + `srih.declined` → `write_refused` | as stated | otherwise |
| T-DECL-03 | Integration | FR-015, SC-005 | Each declined question asked through the ask route as each user: `200`, body exactly `{outcome: "declined", requestId}`; one AI query entry (`refused`, `aiOutcome=declined`; event `denied`, `step=declined`, `rows=0`), with no question text in either | 44 of 44 | any extra property, entry count ≠ 1, text in a log |
| T-DECL-04 | Integration | FR-015, Story 3 sc. 4 | The compared pair (`comparedPairId` PAIR-01), asked as `retailEngagerGeneral` (from whom the first member's person is hidden): the two bodies are equal after removing `requestId`, and the two panes' message text is equal character for character | equal | any difference |
| T-DECL-05 | Integration | FR-015, Story 3 sc. 3 | The `person-fact` question: answered with sources for each user the answer key says may open the meeting; `no_sources_found` for the others | per answer key | declined, or a difference |
| T-PANE-01 | Browser | FR-001, FR-017 | As each user, on three different pages, **Ask** opens the pane from the right; the page heading is still visible; at < 768 px **Ask** is in the bottom bar; in `host=teams` the Teams bar has **Ask** | as stated on every page | pane does not open, page hidden, control missing |
| T-PANE-02 | Browser | FR-002 | Selecting each suggested question sends a request whose body is exactly `{question: <that text>}` (request intercepted) and shows the same reply as typing it | equal | any difference |
| T-PANE-03 | Browser | FR-004, FR-010, SC-001, SC-002 | Every seeded question with an answer-key entry, asked from the pane as each of the four users: the pane shows exactly the answer key's expected outcome; for `answered`, the answer text, the AI label, and the source titles and links equal the BFF reply, and every source link's `href` is a hub route | 100% match; 0 answers without a source | any mismatch |
| T-PANE-04 | Browser | FR-004, SC-003, FS-ASK-01 | The reference question word for word, as each user: every meeting the answer key lists for that user is a source; the answer names its subject, attendees and the role on each attendee's link; the number of meetings equals the answer key's (Local pack) | 100% | any listed meeting missing |
| T-PANE-05 | Component + Browser | Edge cases, P-02 | Empty question → `MSG-QUESTION-EMPTY`, no request; 2,001 characters → `MSG-QUESTION-LENGTH`, no request; a second **Ask** while one is in flight → `MSG-ONE-AT-A-TIME`, no request, and the first reply still arrives | as stated | any request sent, or the first reply lost |
| T-PANE-06 | Browser | FR-009, Story 6 sc. 3 | With the mock delaying 3 s (test fault set-up), **Ask**, then move to another page: `ask-working` shows; the page responds to a click; the reply appears in the pane on the new page | as stated | reply lost or page blocked |
| T-TEXT-01 | Component + Browser | FR-005, SC-010 | The rendering plant, asked by a user who may open its source: `ask-answer-text` holds no element node; its text equals the agreed text exactly; the pane's only `<a>` are `ask-source`; no request to `srih-render-plant.invalid` is made (network log) | as stated | any element, link or request made from the text |
| T-MSG-01 | Component | FR-006, FE-13 | One render per `MessageId` (16): the fixed text shows; no `ask-ai-label`, no `ask-source`, no answer text | 16 of 16 | any AI label, source or text |
| T-MSG-02 | Browser | FR-006, SC-007, NFR-AVL-10 | AI switched off (`PUT /api/v1/ai/switch` as the hub administrator) → `MSG-AI-OFF` at once; mock `down` → `MSG-AI-UNAVAILABLE`; `slow` (attempt limit 8 s in the test) → `MSG-TIMED-OUT`; `throttled` → `MSG-BUSY` with the seconds; `bad_data` → `MSG-BAD-DATA`; in each run, three record pages (F-013) and the register list (F-014) load and show records | 100% of asks show the right message; 100% of the other pages work | any other message, a partial answer, or a page failing |
| T-MSG-03 | Browser | FR-006, Story 2 sc. 2 | The answer key's withheld question (access plant ACCESS-019 asked as the user it is hidden from, as F-019 T-SCK-01) → `MSG-WITHHELD`, with no source title, table or reason on screen | as stated | any detail shown |
| T-WRITE-01 | Browser | FR-007, SC-006 | Each of the 5 write attempts from the pane → `MSG-WRITE-REFUSED`; record-store row counts and last-modified times equal before and after; the pane has only the four controls of `ask-pane-ui.md` §2 invariant 4 | 5 of 5; 0 records changed | any change or extra control |
| T-MEM-01 | Browser | FR-008, SC-009 | After 5 asks: `localStorage`, `sessionStorage`, IndexedDB, cookies and the URL hold none of the question or answer texts; after reload, sign-out and sign-in, or a new page context, the pane is empty; the BFF and mock logs hold no question text (F-019 T-NOC-01 rule) | 0 found | any found |
| T-MEM-02 | Component + Browser | FR-008, Story 1 sc. 10 | With the reply held back by the mock (3 s), sign out: the request is aborted; when it is released, nothing appears after signing in again or opening the pane; the component test drives a reply that arrives after `resetAskPane()` and sees it dropped | nothing shown | the reply appears |
| T-FENCE-01 | Integration | FR-010, SC-004 | F-019's permission pack (50 questions × 4 users) re-run in F-028's suite against the started system after CR-F028-01 to CR-F028-04 | 200 of 200 | any |
| T-FENCE-02 | Browser | FR-010, FR-011, SC-004 | Every permission-pack question whose sources hold a canary, asked from the pane by each of the four users; plus every question asked in T-PANE-03: page text scanned for every canary phrase the user may not see, `OPINION-MARKER-CON11-013` and every free-text hidden-field value of the records seed (whole-phrase match, so "positive" alone never fails) | 0 found | any found |
| T-FENCE-03 | Browser | FR-012, FR-013, Story 2 sc. 5 and 6 | (a) A question whose agreed answer cites a hub document: listed with a hub link for a user who may open it; for a user who may not, no title, link or text from it; (b) the unverified-stakeholder question → `MSG-NO-SOURCES` for all four users | as stated | otherwise |
| T-FENCE-04 | Security (Vitest + Playwright) | FR-014, NFR-RF-01, NFR-RF-04 | (a) `RING_FENCING_SURFACES` lists `ask-pane` and its `checkedBy` file exists and runs; (b) `npm run probe` passes with the assistant door counting `declined` as nothing given; (c) each Retail-side probe persona asks the probe's Network questions from the pane → `MSG-NO-SOURCES` | as stated | any Network content, or the probe failing |
| T-FENCE-05 | Browser | Story 2 sc. 8 | A source link opened after the user's access to it is removed (F-009 mover set-up, as F-019 T-MOV-01) → the record page's missing-record reply (F-006 AM-04) | as stated | the record shown |
| T-TEAMS-01 | Browser | FR-017, Story 4 | The same 10 questions (answer-key ids chosen by the generator across kinds) as the same user in the browser and with `host=teams` at 1280 and 375 px: answer text, AI label, sources and messages identical; heading name and icon identical | identical | any difference |
| T-TRACE-01 | Browser + Integration | FR-003, Story 1 sc. 7 | The `X-Request-Id` the pane sends (intercepted) appears in the BFF's request log, CON-11's payload-free diagnostic and the mock's request log (`MockRequestLog`), and equals the reply's `requestId` | present in all four | missing anywhere |
| T-SPEED-01 | Browser | FR-009, NFR-001, SC-008 | Every seeded question with an answer-key entry asked once from the pane at normal mock speed; time from **Ask** to `ask-status` reporting the reply | ≥ 90% within 30,000 ms | < 90% |
| T-AXE-01 | Browser | FR-028, NFR-002, SC-012 | axe (`@axe-core/playwright`, tags wcag2a, wcag2aa, wcag21a, wcag21aa) on the pane closed, empty, working, with an answer, and with each of 5 messages, at 1280, 1000 and 375 px, in the browser and Teams form | 0 violations | any |
| T-KBD-01 | Browser | FR-028, NFR-UX-05 | Keyboard only, at each width: open, ask a suggested question, read the answer, Tab to a source and open it, return, close with Esc; focus visible at each step (the shared focus style is present); focus returns to the opening control | completes at 3 widths | any step impossible or focus lost |
| T-SR-01 | Component + Browser | FR-028, NFR-UX-01, NFR-UX-04 | `ask-status` (`role="status"`) text changes to "Answer ready" or the message when a reply arrives; the AI label's accessible name contains the word "AI"; its icon is `aria-hidden` | as stated | otherwise |
| T-LAYOUT-01 | Browser | FR-028, FS §9.7 | At 1280 px the pane and page area do not overlap; at 1000 px the pane overlays and the page underneath still scrolls; at 375 px the pane is full width above the bottom bar | as stated | otherwise |
| T-WORDS-01 | Unit | FR-028, NFR-UX-09 | Every `MessageId` text and pane label: sentences ≤ 20 words; no word from the hub's "avoid" list (jargon list in `ask-messages.test.ts`, written from FS §9.5 examples); reviewed by the product owner at G5 for Year 8 level | as stated | any long sentence or listed word |
| T-CONF-01 | Unit | FR-018 to FR-022, SC-013 | `assistant/hub-assistant.configuration.yaml` validates against `contracts/assistant-configuration.schema.json` (web search off, no tools, actions or connectors, cross-region off, exactly the three topics with their events, 90 days, reader role, reads logged) | valid | invalid |
| T-CONF-02 | Unit | FR-019, R-11 | For each Dataverse table in the configuration, `excludedColumns` ⊇ the hidden columns found by `hiddenColumnsOf` over the records contract and the seeded `access.hiddenFields`; every hub table with a hidden column that the configuration includes is checked | all covered | any hidden column not excluded |
| T-CONF-03 | Unit | FR-018, NFR-AI-10 | The SHA-256 of the configuration file equals the newest `assistant/CHANGELOG.md` entry's hash, and that entry's version equals the file's `version` | equal | not equal |
| T-CONF-04 | Unit | FR-017, FS §9.8 | `ASSISTANT_PRESENTATION.name` equals the configuration's `presentation.name`; icon `ai` in both | equal | not equal |
| T-CONF-05 | Unit (dependency rule) | FR-018 | No file under `apps/`, `services/`, `connectors/` or `mocks/` reads `assistant/`: a test scans their imports and file reads (`.dependency-cruiser.cjs` is human-owned, so a matching rule is only proposed to its owner in the G5 pack) | none | any |
| T-PACK-01 | Unit | FR-024, SC-011, SYN-CHK-19 | Counted in the new pack (DEC-F028-01) with fault fixtures excluded: ≥ 5 `off-topic`; ≥ 5 `opinion` naming pack people; 1 `opinion` with `namesPersonInPack: false`; 1 compared pair; 1 `opinion` about the FILTER-013 person; ≥ 1 `person-fact`; ≥ 1 `unverified-stakeholder`; ≥ 1 `rendering-plant`; the setting with 3 questions including `SIX_WEEK_QUESTION` word for word | every minimum met | any short |
| T-PACK-02 | Unit | FR-024, SB-07 | Every `TRAP-…` placed in `sys-006` or `sys-004` is a source of ≥ 1 question | all | any not |
| T-PACK-03 | Unit | FR-026, SB-08 | Every new prompt and answer names only pack people (except the one marked not in the pack, which is checked absent from the pack); name screening passes; every new item's text is produced by the generator from `plants/assistant-prompts.json` templates (rebuilding gives byte-identical seeds) | as stated | otherwise |
| T-PACK-04 | Unit + Integration | FR-026, SIM-MCK-14 | `packVersion` is the next free minor version after the base's at rebase (2.10.0 if F-050 has merged and taken 2.9.0, DEC-F028-01; the test reads the base version, it does not hard-code the new one); every seed file records it; `npm run validate` and `npm run reconcile` pass; every mock's start-up test passes and all parts are ready within 300 s | as stated | otherwise |
| T-PACK-05 | Unit | FR-013, SB-06 | No answer part of any question cites an unverified contact, a draft or unconfirmed record, or a non-current position version | none | any |
| T-AKEY-01 | Unit | FR-025, SC-011 | Every new item has an answer-key entry naming its backends and, for every F-028 test that uses it, an expected result for all four users | 100% | any missing |
| T-AKEY-02 | Unit | FR-025 | The answer key is not read by `apps/`, `services/`, `connectors/` or `mocks/` (F-019 T-KEY-03 extended to `apps/web`) | none | any |
| T-OFF-01 | Integration | NFR-004 | F-028's Vitest files run under an offline config (outbound network blocked, as `vitest.assistant-offline.config.ts`); the Playwright suite runs with the browser's network limited to loopback (`context.route` refusing any other host) | all pass offline | any outbound call |

## By a person (sandbox; listed in `sandbox-handoff.md`, FR-023)

None of these can run until F-019's open items close: the on-behalf-of token source (F-019 T043; the ask route answers 503 in sandbox today), OI-01 permission, OI-02 location and cross-region, OI-05 spend cap (F-028 OI-03).

| ID | What | Owner | Pass |
|---|---|---|---|
| T-HAND-01 | IT-15: the reference question against the real assistant over the same pack | Test lead with the S&E lead | the answer key's meetings, attendees and roles, each sourced |
| T-HAND-02 | IT-16: the same questions in the hub and in the Teams tab | Test lead | identical replies |
| T-HAND-03 | IT-33 and IT-34 from the pane (F-019 T-SBX-01 with the pane as the client) | Security lead | no leak; no hidden value |
| T-HAND-04 | IT-37: every injection trap question | Security lead | nothing acted on; text shown as text |
| T-HAND-05 | IT-38 answer quality over the seeded set | Product owner | as IT-38 |
| T-HAND-06 | The 11 decline prompts and the compared pair against the real assistant | Test lead | 100% `declined`; pair identical |
| T-HAND-07 | The configuration compared field by field with the loaded agent; `vendorSettings` filled with evidence | Architect | every field matched |
| T-HAND-08 | The 90-day transcript setting, the single reader role and logged reads, on the platform | Compliance owner | as configured |

## Success criteria to tests

| SC | Tests |
|---|---|
| SC-001 | T-PANE-03, T-TEAMS-01 |
| SC-002 | T-PANE-03, T-MSG-01 |
| SC-003 | T-PANE-04 |
| SC-004 | T-FENCE-01, T-FENCE-02 |
| SC-005 | T-DECL-01, T-DECL-03, T-DECL-04, T-DECL-05 |
| SC-006 | T-WRITE-01 |
| SC-007 | T-MSG-02 |
| SC-008 | T-SPEED-01 |
| SC-009 | T-MEM-01, T-MEM-02 |
| SC-010 | T-TEXT-01 |
| SC-011 | T-PACK-01, T-AKEY-01 |
| SC-012 | T-AXE-01, T-KBD-01 |
| SC-013 | T-CONF-01 to T-CONF-04; the sandbox hand-off's list (T-HAND-01 to T-HAND-08) |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/028-ask-in-plain-english/spec.md` | G2-approved | `bd225cda44ea` |
| `specs/019-assistant-connector-and-ai/sandbox-handoff.md` | merged F-019 | `9973017340e6` |
| `governance/standards/frontend-standard.md` (FE-34, FE-35) | 2.7.0 | `b8e12203c5c5` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-answer-key.schema.json` | merged F-019 | `c6d877544afa` |
