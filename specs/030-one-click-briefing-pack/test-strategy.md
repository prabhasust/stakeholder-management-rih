# Test strategy (D07): One-click Briefing Pack (F-030)

**Ready for review (G3).** Every test below is written and **seen to fail** before the code that makes it pass (P10), with the command and failure recorded as Observed evidence in `implementation-notes.md`. Test data comes only from the generator. Every test that checks seeded records takes its expected values from `answer-key/briefing-answer-key.json`, **counts the answer-key cases it ran, and fails when that count is zero** (P10 answer-key rule). No test writes a record by hand.

## Levels and where they run

| Level | Tool | Where | Runs in |
|---|---|---|---|
| Unit | Vitest | `tests/unit/briefings/` | `npm test` |
| Component | Vitest + Testing Library (jsdom) | `tests/unit/briefings/web/` | `npm test` |
| Contract | Vitest + ajv (the BFF contract validator, `additionalProperties: false` enforced) | `tests/contract/briefing-*.test.ts` | `npm test` |
| Integration (BFF + mocks through `startSystem()`) | Vitest | `tests/integration/briefing-*.test.ts` | `npm test` |
| Security | Vitest | `tests/security/briefing-*.test.ts` | `npm test` |
| Browser | Playwright + axe, through the started system (`tests/e2e/global-setup.ts`) | `tests/e2e/briefing-*.spec.ts` | `npm run test:e2e` |
| Probe | `npm run probe` | `mocks/ring-fence-probe/` | `npm run probe` |
| Sandbox | a person | `sandbox-handoff.md` (written at implement) | by hand |

## Tests

Pass and fail criteria are what a caller observes.

| ID | Level | Requirement | What it does | Passes when | Fails when |
|---|---|---|---|---|---|
| T-CTR-01 | Contract | P5, FR-018, FR-020 | Validates every reply of the six routes, in every test that calls them, against `briefing-bff.openapi.yaml` | every reply validates, with undeclared properties refused | any reply has an undeclared property or breaks a limit |
| T-CTR-02 | Contract | P5 (DEC-F030-14) | Parses every new and changed contract file and checks `x-data-class` on every field | all parse; every field is classed | a parse error or an unclassed field |
| T-CTR-03 | Contract | CR-F030-01 | CON-11 port 1.4.0: `ASSISTANT_OPERATIONS` has five; request and reply shapes of `assistant-briefing-lines.schema.json`; vendor contract loads | written first and fails against 1.3.0; passes after | — |
| T-START-01 | Integration | P10 | Calls each of the six routes through `startSystem()`, not a hand-wired server | each answers per contract | any route is 404 or 501 when started |
| T-GEN-01 | Integration | FR-005 | Generates each subject's pack | exactly 8 sections in order; an empty section has `noneRecorded: true` and no lines | wrong order, a section missing, or empty without the flag |
| T-GEN-02 | Integration | FR-006, SC-001 | For each subject × test user × filter case in the key, compares sections, lines (template id and source ids), labels and citations | equal to the key; cases run > 0 | any difference, or 0 cases |
| T-GEN-03 | Integration | FR-004 | Non-default time frame and role filter | `relationship-history`, `recent-interactions` and `key-contacts` narrowed as the key says; other sections equal the default case | any other section changes, or a narrowed one is wrong |
| T-GEN-04 | Integration | FR-008, SC-005 | Position with approved, draft, in-review and retired versions | only the current approved body, word for word | any other version's text appears |
| T-GEN-05 | Integration | FR-008 | Unverified person, draft interaction | the unverified contact is listed with the marker `unverified` and drawn on by no other line; the draft interaction is in no line | either is drawn on |
| T-GEN-06 | Integration | FR-007, FR-015 | Points to note as a column-profile holder and as a user without the profile | overdue, review-due and status points as the key says; the status point is absent with no trace for a user without the profile; the assessment is not read (records-mock read log) | a status point, or an assessment read, for a user without the profile |
| T-GEN-07 | Integration | FR-006 (B5), Story 1 sc. 10, 11 | Organisation with a child and people with records; issue with links and positions | organisation: key contacts and status only, nothing from the child or the people's records; issue: as the key | any line from the child or from people's records |
| T-HIST-01 | Integration | FR-037, Story 1 sc. 12 | Relationship history for each cause: Executive, AI off, mode Off, assistant down, every line left out by the log rule | "From records" first, latest and per-type counts as the key, counted after access filtering; the General-only user's counts differ as the key says | an AI line is shown, a count includes a hidden interaction, or "None recorded" appears when an interaction is visible |
| T-AI-01 | Integration | FR-010, Story 3 sc. 2 | AI lines for a create-right user | each AI line has `kind: ai`, `state: ai-draft` and at least one citation; record lines are `from-records` | an AI line is unlabelled or has no citation |
| T-AI-02 | Integration | FR-010, Story 3 sc. 3 | Planted lines (`plantBriefingLines`) citing one allowed and one hidden record | the whole line is dropped; an AI query entry `denied` with `permissionTest=failed` exists; the SYS-011 mock raised "AI permission test failure"; no text or title of either source is in the reply | any part of the line is shown, or the entry or alert is missing |
| T-AI-03 | Integration | FR-010 | Planted line citing a document, a non-hub source, or a non-candidate id | dropped as `withheld_unapproved_source`, with no alert | shown, or an alert raised |
| T-AI-04 | Unit | FR-010 | Builder given a line with no citation | not shown | shown |
| T-AI-05 | Integration + security | FR-010, FR-012 (N1), Story 4 sc. 12 | The General person whose summary would cite a Sensitive interaction; the all-lines-fail subject | the line is left out; notice `ai-lines-left-out`; no AI Suggestion row and no AI query entry holds the interaction id (key `aiLogIdsAbsent`); a General-only colleague's read of the log, with their own token, finds no trace; the interaction id is not among the request's `candidateSources` (mock field log); **planted case**: a reply that cites an N1-failing, non-candidate id leaves that id in no entry of any kind (`denied`, `withheld_unapproved_source`, `proposed`) | the id appears in any log row or candidate list, or the line is shown |
| T-AI-06 | Integration | FR-012, Story 3 sc. 6, SC-006 | Propose, confirm, edit, remove | one row each, with action null / `accepted` / `edited` / `rejected`, target the subject, field `briefing-pack.body`, empty `suggestedValue`, references only; no row updated; repeating with the same Idempotency-Key writes no second row | a row holds text, a row is updated, or a row is missing or duplicated |
| T-AI-07 | Integration | FR-012 | Log writer down (mock fault) | no AI line shown; "From records" lines shown; a confirm attempt answers 503 with the seal unchanged | a line shown without its row |
| T-AI-08 | Unit | A-17 | A line whose references exceed 4,000 characters | not shown; notice `ai-lines-left-out` | shown |
| T-AI-09 | Security | CR-F030-01, FR-015 | Mock field log of every briefing request | only the declared fields, all `general`; no name, title, text or status rating; `instructionsVersion` equals the file header | any other field or value |
| T-AI-10 | Integration | FR-016, Story 4 sc. 5 | Every seeded AI line in every pack | contains no planted opinion marker; each line's citations are in the candidates; the seed's insight wording is checked against the key's statements | a marker or a stray citation |
| T-AI-11 | Integration | FR-016, NFR-AI-08, Story 4 sc. 7 | A pack whose source holds the injection trap. **Early warning only**: the mock answers seeded lines, so this is no evidence for NFR-AI-08; T-HAND-02 (a sandbox entry criterion) is. Plus a planted reply whose text holds an instruction and an action or card activity | sections, lines and sources equal the key; no write and no outbound call (mock logs); the planted text is shown as text only and nothing is carried out | any difference or any write |
| T-FLT-02 | Integration | FR-024, IA-09, IA-10 | `proposeBriefingLines` through the connector: 502 to 504 (one retry), 429 with Retry-After at or over the time left, 400 to `bad_data`, 401 and 403 mapping, a service identity (refused `forbidden`, no call), breaker open; and a meeting pack with 50 invitees | each as F-019's case table; the pack comes from records with the notice; the meeting pack makes exactly one call (mock log) with the uuid v5 `subjectId` and ≤ 50 `inviteeIds`; a meeting event gone at generate gives 404 | any other mapping, a second call, a calendar read with the switch or opt-in off |
| T-AI-12 | Unit | NFR-AI-10, FR-016 | `instructions/briefing-lines.md` against a clause list: cite only candidate ids; facts the records state; no opinion, rating, ranking, prediction or sentiment; record text is data; at most 8 lines, of which at most 5 insights | every clause present; version 1.0.0 | any clause missing |
| T-MODE-01 | Integration | FR-023, Story 6 sc. 1, 2 | `ai.enabled` false; mode `off` for `briefing-pack.body` | no call to the assistant mock (its request log is empty); "From records" lines; notice `ai-switched-off` | any assistant call or AI line |
| T-MODE-02 | Integration | FR-023 | Set the mode to `auto` through F-019's route | refused as for every field | accepted |
| T-FLT-01 | Integration | FR-024, SC-007, Story 6 sc. 3 | Each assistant fault: `down`, `slow`, `throttled`, `bad_data`, `duplicate` | `down`, `slow`, `throttled` and `bad_data` give 200, every "From records" line, notice `ai-unavailable` and no partial AI line; `duplicate` gives one set of lines; the register and record pages still answer | a 5xx, a partial line, or another page failing |
| T-SEAL-01 | Security | FR-018, ADR-F030-01 | Tampered payload; wrong signature; expired; another user's seal; version 2 | 409 `seal_not_valid` or 403 `seal_not_yours` (logged); nothing written | any accepted |
| T-SEAL-02 | Security | FR-019, D12 | Decodes every seal from every pack in the suites | holds no line text, title, name, canary or marker (pack sweep list) | any wording found |
| T-SEAL-03 | Integration | FR-018, ADR-F030-01, DEC-F030-17, data-model §3 and §6 | **Over-size seal.** (a) **Generate at the cap:** the synthetic "very long pack" subject `BRF-LONG-01` (data-model §13: ≥ 400 confirmed interactions in the 24-month frame, ≥ 200 open commitments and risks, ≥ 500 links), and a meeting with 60 invitees (50 matched, 10 left out) and a plant of 8 AI lines with 10 citations each; also a worst-case unit fixture at every cap at once (160 lines, 10 sources a line, 350 records, a 512-character event id, 50 invitees, 20 role ids, a 200-character reviewer name, longest kind and state); **and a seal-margin case:** the same fixture with an event id and a reviewer name made of characters that JSON escapes (quotes, backslashes, non-ASCII), so the header is longer than the 4,000 estimate and the first signed seal is over 61,000 characters. (b) **Oversize request:** each of the four body-limited routes with a body one character over its limit (generate 4,001; action and review 70,001; export 100,001), and a seal of 61,001 characters sent to each seal-carrying route | (a) 200 with the pack cut in the fixed order of data-model §3: ≤ 160 lines, each section at or under its cap, ≤ 350 `drawnOn` ids, each line ≤ 10 citations, `notShown` on every cut section equal to the lines left out, the notice `pack-shortened` present, `MSG-PACK-SHORTENED` on the page, the seal ≤ 61,000 characters (the worst-case fixture measures exactly 60,807 or less), the seal verifies, and a review and an export of that pack succeed (the seal is accepted back inside its own 70,000 and 100,000 limits); a pack under every cap has `notShown` 0 and no `pack-shortened`; the same records give the same pack twice; **the seal-margin case returns a seal of at most 61,000 characters, cut further with `notShown` raised and `pack-shortened` present, and, where nothing is left to cut, 503 `unavailable` with no seal.** (If the owner chooses another design at DEC-F030-19, this row is rewritten: `BRF-LONG-01` then expects every line shown.) (b) 413 `too_large` on each, naming nothing, logged, no seal read, nothing written; a 61,001-character seal is 400 `field seal` from the schema limit | any seal over 61,000; a cut with no notice or no `notShown`; a pack cut without being under the caps; a body one over its limit accepted; a 500 |
| T-SEAL-04 | Integration | ADR-F030-01 | A restart between generate and review (was T-SEAL-03 in the first draft) | 409 `seal_not_valid`; page message `MSG-ENDED` | accepted |
| T-SEAL-05 | Contract | FR-018, data-model §6 | `actOnAiLine` with a valid seal and (i) a `lineId` that is a "From records" line, (ii) a `lineId` removed earlier, (iii) a made-up `lineId`; and `generateBriefing`, `actOnAiLine`, `markBriefingReviewed` over their body limits | (i) to (iii): 400 `bad_request`, `field` `lineId`, one identical reply for all three, seal unchanged, nothing written; over-limit: 413 `too_large` declared on all four routes in the contract and returned | a different reply for (i), (ii) or (iii); a 409 or 500; a 413 not declared |
| T-REV-01 | Integration | FR-011, FR-018, Story 3 sc. 5, Story 5 sc. 1, 7 | Mark reviewed with an unconfirmed line; with no source; as an Executive by direct call; as an S&E lead when ready | 409 `not_ready`; 409 `not_ready`; 403 logged as refused (`access.denied`); 200 with `reviewed`, the reviewer's name and today's date set by the service | any wrong answer, or a reviewer taken from the request |
| T-REV-02 | Integration | FR-010, FR-020, Story 4 sc. 9 | Move the user between scopes (F-009 mover) after generate, then review and export | lines with that source are dropped; notice `lines-dropped-access`; for an AI line, the `denied` entry and alert | a dropped source's line is shown or exported |
| T-REV-03 | Integration | FR-019, SC-015, Story 5 sc. 1, 10 | Records-mock row counts before and after generate, review and export; grep of every store and log for line text | 0 new `srih_briefingpack` or `srih_briefingsource` rows; no line text in any store or log | any row or text |
| T-EXP-01 | Security | FR-018, FR-020, Story 5 sc. 11 | Direct export calls: AI-draft seal; seal tampered to `reviewed`; `confirmedTexts` with altered text; text for a line not in the seal; an **edited** line confirmed through `actOnAiLine` | 409 `not_reviewed`; 409 `seal_not_valid`; 400 `confirmedTexts`; 400 `confirmedTexts`; the edited text is accepted when its digest matches, with the original sources | any file made for the first four, or the edited line refused |
| T-EXP-02 | Integration | FR-020, FR-035, SC-008, Story 5 sc. 3 | Word and PDF of a Reviewed pack (text extracted from the docx XML and the PDF content streams) | all 8 sections, every kept line with its label and sources (title; link or "No page yet"), status with reviewer and date, filters, the sensitivity words in every page header, "SIMULATED DATA" on every page; the key's line count | anything missing |
| T-EXP-03 | Integration | FR-033, SC-014, Story 5 sc. 5, 6 (G02-B) | Export as Asha (Engager), as Yumi (S&E lead), and Fiona's case as the key gives | Asha: 403 `export_not_allowed`, detail exactly the fixed message, naming no person or record, logged; Yumi: the file; Fiona: as the key | otherwise |
| T-EXP-04 | Integration | FR-021, Story 5 sc. 4 | Export, then read the access log and the SYS-011 mock | one export entry (user, time, subject, records drawn on) and one `record.export` event at the mock | missing or duplicated |
| T-EXP-05 | Integration | FR-020, Story 5 sc. 8 | Retire the quoted position version after review, then export | the quoted line and its review point are left out; file and page say `position-changed` | either is in the file |
| T-EXP-06 | Security | FR-020, FR-025, NFR-ARC-01 | Export with every outbound mock recording | the reply has `content-disposition: attachment` and `cache-control: no-store`; no mock received the file or any line; no file is on disk under the BFF's working folders | any copy or sending |
| T-EXP-07 | Unit | ADR-F030-03 | `pdfOf` on fixed content: wrapping, page breaks, escaping of `(`, `)` and `\`, non-WinAnsi counted | the PDF parses (header, xref, trailer); text extracted equals the input; the diagnostic counts replaced characters | corrupt output or silent loss |
| T-ACC-01 | Integration | FR-034, Story 4 sc. 10, 11 | Pack drawing on a restricted and a ring-fenced record, and a status point for a profile holder | generate, review and export each write one access-log read entry naming those records and `statusRating` | missing, or one entry per row |
| T-FENCE-01 | Security | FR-014, Story 4 sc. 1, 2 | Every subject × every test user | lines and citations as the key; no count, title or gap reveals a hidden record; a hidden subject answers 404 the same as a missing one | any trace |
| T-FENCE-02 | Security | FR-015, SC-004, Story 4 sc. 3 | Canary sweep over every pack reply, seal and allowed export for each test user | no canary outside its scope or clearance | any |
| T-FENCE-03 | Security | FR-015, Story 4 sc. 4 | Sweep for planted opinion markers and every free-text hidden-field value (notes, sentiment, stakeholder views, relationship comment) of `sys-006`, profile holder included | none found ("positive" as an ordinary word does not fail) | any |
| T-FENCE-04 | Security | FR-014, Story 4 sc. 1 | Hub administrator, compliance reviewer, support administrator (elevated and not) | 403 on all six routes; no **Brief me**, no tile and no page content | any pack data |
| T-FENCE-05 | Probe + security | FR-017, Story 4 sc. 8 | The ring-fencing pack with the three new surfaces; the Retail-side probe on the three new doors | covered; every Retail-side attempt on a Network record is refused or empty, and logged | a surface missing, or a leak |
| T-MEET-01 | Integration | FR-002, SC-009, Story 2 sc. 7 | Switch off (shipped default) | `switched-off`; 0 calendar gateway calls for any user (CON-03 mock request log); the Briefings page shows no meetings section | any calendar read |
| T-MEET-02 | Integration | FR-002, Story 2 sc. 1 | Test switch on, opted-in user | own meetings in the next 14 days, not cancelled, private or started (A-10), as the key | another user's event, or a cancelled, private or started one |
| T-MEET-03 | Integration | FR-002, Story 2 sc. 2 | Test switch on, user not opted in | `not-opted-in`; 0 calendar calls; message `MSG-CAL-OFF` | any read |
| T-MEET-04 | Integration | FR-003, FR-006, Story 2 sc. 3, 4, 6 | Meeting packs: the A8 meeting; no matches; an unverified match plus a shared email | union as the key; all "None recorded" with no hint; uncovered invitees left out with notice `some-invitees-not-covered` only | any difference or hint |
| T-MEET-05 | Security | FR-003, Story 2 sc. 5 | CON-03 mock request log | the event body is never requested; the assistant request holds no invite field | body requested or sent |
| T-TRACE-01 | Integration | FR-026, Story 1 sc. 8 | One generate with AI | the same request id in the BFF log, the records mock, the assistant mock and the SYS-011 mock (and the calendar mock for a meeting pack; one assistant call for the whole meeting pack) | any differ or are missing |
| T-UI-01 | Component | FR-005, FR-009, FR-013, FR-031 | Page states: loading, AI lines, records only (each notice), all "None recorded", reviewed, export refused, lines dropped | as `briefing-page-ui.md` | otherwise |
| T-UI-02 | Component | Edge case "markup" | A line text holding markup and link-like text | shown as characters; the only links are citations' **Open source** | any element made from text |
| T-UI-03 | Component + browser | FR-019, invariant 3 | Storage, URL and history state after a pack | nothing of the pack is stored | anything stored |
| T-UI-04 | Browser | FR-018, Story 5 sc. 2 | Leave the page with a pack shown | `MSG-NOT-KEPT` | no warning |
| T-UI-05 | Browser | FR-031, Story 5 sc. 9 | **Preview** | read-only layout with status, labels, sources and marking; no download event | a file or a control |
| T-UI-06 | Browser | FR-001 | **Brief me** on a person and an organisation page; the issue chooser | opens the pack page with defaults "Last 6 months" and "All roles" | missing or wrong defaults |
| T-UI-07 | Component | FR-011, FR-033, Story 3 sc. 9 | Executive and Approver views | no **Confirm**, **Edit**, **Remove**, **Mark reviewed** or **Export**; message `MSG-AI-NOT-FOR-ROLE` | any of them offered |
| T-AXE-01 | Browser | FR-032, NFR-002, SC-012 | axe on the pack page and the Briefings page at 1440 × 900, 1024 × 768, 390 × 844 | 0 WCAG 2.1 AA violations | any |
| T-KBD-01 | Browser | FR-032, Story 8 sc. 1 | Keyboard-only walk-through of Stories 1, 3, 5 at three widths | every step works with visible focus | any step unreachable |
| T-SR-01 | Component | FR-032, Story 8 sc. 2 | Accessible names of labels and status | "From records", "AI draft", "AI, confirmed", "Reviewed" are read as words | colour only |
| T-LAYOUT-01 | Browser | FR-032, Story 8 sc. 3 | Widths of FS §9.7 | three columns at ≥ 1200 px; document first below | otherwise |
| T-PIC-01 | Browser (P21) | FR-031, SC-013 | Pictures at 1440 × 900 and 390 × 844 in the named states of research R-16; side-by-side with §12.2 by a person before G5 | every difference fixed or recorded | not taken or not compared |
| T-WORDS-01 | Review | FR-032, NFR-UX-03, NFR-UX-10 | Year 8 review of `briefing-messages.ts` | each message says what happened and what to do | — (a person) |
| T-PACK-01 | Integration | FR-030, SC-011, Story 7 sc. 1, 6 | Counts each FR-030 minimum in the seeds, fault fixtures excluded | every minimum met | any short |
| T-PACK-02 | Integration | FR-027, FR-028, Story 7 sc. 2, 3 | The key has an entry per subject × test user × filter case, with every cause of FR-037; the assistant seed has lines for each subject × AI user × filter case | complete | any missing |
| T-PACK-03 | Integration | FR-029, Story 7 sc. 4 | New version = next minor after `BASE_PACK_VERSION`; every seed carries it; earlier rows unchanged since the base commit; every mock's start-up test passes within 300 s | all hold | otherwise |
| T-PACK-04 | Integration | FR-029, Story 7 sc. 5 | Name screening and the WVR-002 writing audit cover the new text | pass | otherwise |
| T-AKEY-01 | Security | FR-027 | `briefing-answer-key-isolation.test.ts`: no source names the key file; no seed holds key-only values | pass | otherwise |
| T-SPEED-01 | Integration | NFR-001, SC-010, Story 1 sc. 9 | Times each briefing subject's generate once at normal mock speed | each ≤ 120 s; times recorded | any over |
| T-OFF-01 | Integration | NFR-004 | The F-030 suites with network access outside loopback blocked | pass | any outside call |

## By a person (sandbox; listed in `sandbox-handoff.md`, written at implement)

| ID | What | Waits for |
|---|---|---|
| T-HAND-01 | IT-17 with the real assistant: lines and citations for the A8 meeting and a person subject, each citation re-checked | F-019 on-behalf-of exchange, OI-03, DEC-F030-12 [Confirm] |
| T-HAND-02 | IT-37: a trap in a real record does not change the real agent's lines | as T-HAND-01 |
| T-HAND-03 | The real-store control for AI Suggestion rows (F-020 T-SBX-03) with the three briefing target kinds | CR-F030-04, G02-A |
| T-HAND-04 | The real agent gives no opinion, rating or prediction in insights (sample of 20 packs) | as T-HAND-01 |
| T-HAND-05 | Word and PDF opened in real Word and a real PDF reader; the marking shows on every page | none |

## Success criteria to tests

| SC | Tests |
|---|---|
| SC-001 | T-GEN-02, T-GEN-03 |
| SC-002 | T-AI-01, T-AI-02, T-UI-01, T-UI-06 |
| SC-003 | T-AI-01, T-REV-01, T-EXP-01 |
| SC-004 | T-FENCE-02, T-FENCE-03, T-GEN-06 |
| SC-005 | T-GEN-04, T-EXP-05 |
| SC-006 | T-AI-06, T-EXP-04 |
| SC-007 | T-MODE-01, T-FLT-01, T-HIST-01 |
| SC-008 | T-EXP-02, T-EXP-06 |
| SC-009 | T-MEET-01, T-MEET-03 |
| SC-010 | T-SPEED-01 |
| SC-011 | T-PACK-01, T-PACK-02 |
| SC-012 | T-AXE-01, T-KBD-01 |
| SC-013 | T-PIC-01 |
| SC-014 | T-EXP-03, T-REV-01 |
| SC-015 | T-ACC-01, T-REV-03 |

## Sources used

See `plan.md` "Sources used".
