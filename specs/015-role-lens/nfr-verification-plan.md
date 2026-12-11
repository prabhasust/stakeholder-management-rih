# NFR verification plan (D05): Role lens (F-015)

| NFR | Target | How it is met | How it is verified | When |
|---|---|---|---|---|
| NFR-001 (NFR-PERF-02) | a list or record page with a role chosen or cleared loads within 3 s for 95% of requests | lens worked out in the backend over bounded reads; store-call budgets below; lens component not in the first load | budgets: TS-24 (every run). 3 s at the 95th percentile: the single end-to-end pass before F-036 (**WVR-PERF-01**, owner standing rule 7 Dec 2026; record on the base) | budgets at G5; timing before F-036 |
| NFR-PERF-01, NFR-PERF-09 | 200 users, year-3 volumes | not in scope | F-036 | F-036 |
| NFR-002 (NFR-UX-01, 04, 05, 06, 09) | WCAG 2.1 AA; keyboard; announced; not colour alone; FS 9.7; Year 8 | `contracts/role-lens-ui.md` §7; words §3 | TS-20 (axe, keyboard, screen-reader names), TS-21 pictures at 390 and 1440 | G5 |
| NFR-UX-10 | plain busy message, no change lost | W-10, W-18; lens choice kept; one change set | TS-17, TS-26 | G5 |
| NFR-003 (NFR-SEC-D07, NFR-INT-09, 10, 11) | synthetic only; offline; mock not proof | pack by script; simulated mode; evidence labels | TS-22, TS-25; G5 pack labels | G5 |
| NFR-RF-01 | ring fence holds on every lens surface | links read as the user; RS-21 | TS-16, TS-18 | G5 (mock); sandbox by a person |
| NFR-DAT-01 | who acted on a suggestion and when | `user`, `time` on the entry; access log | TS-10 | G5 |
| NFR-AI-06 | AI output labelled | `AiSuggestedMark` | TS-13, TS-20, TS-21 | G5 |

## Store-call budgets (checked by TS-24 on the Local pack)

**Corrected 11 Dec 2026 (T038, measured on the Local pack; the first figures were guessed).** Every figure now counts all of a door's store calls, including the signed-in user's settings read that every door makes (F-016's budgets count it too). The first figures left out that read, the organisation read for the suggested people, the links and roles reads of the save, and the draft-owner read the reader makes for each link it returns. Measured: choices 10, suggestions 10 (3 with none pending), save 12, confirm 10. A person re-approves this table at G5.

| Door | Budget (calls to CON-08 per request) | Basis |
|---|---|---|
| `getRoleLensChoices` | ≤ 10 on the Local pack: settings 1, role list 1, one link read per retired role (1), and one draft-owner read for each link of a retired role the reader returns (7 on the Local pack; the number grows with those links, up to the reader's page of 100: see implementation-notes.md round 7) | role list, link read per retired role |
| `listLinkedRecords` (person) | F-014's person linked-list reads + `ceil(C / 30)` link reads + one for each further page of 100 links, where `C` is the candidate records; TS-24 works `C` out from the pack and asserts the sum | R-05: links are read by `artefact` 30 ids a call |
| `listLinkedRecords` (organisation) | as person, plus F-014's roll-up (≤ 3 pages of 100 people) | R-05 |
| `getTimeline` with `lens` | F-016's post-filtered budget, unchanged | the lens joins the existing role post-filter |
| `listRemovedInteractions`, `listRecords`, `searchRecords` with lens | ≤ 50 link pages per chosen role (`maxPages` 50) + ≤ 50 pages of the list itself, matched on ids and decision facts first (W2); then **one** read of the asked fields for the shown page only, logged as one read. On the Local pack one page for every started 100 rows of each | R-06; G3 note W2 |
| `listRoleSuggestions` | ≤ 10 (settings 1, interaction 1, suggestions 1, field modes 2, switch 1, links 1, people 1, roles 1, organisations 1, and the access-log write is not counted); a draft with no pending suggestion makes ≤ 3 and no field-mode or switch read; those three are read only when a pending suggestion exists (W3) | G3 note W3 |
| `updateInteraction` (draft, suggestions present) | ≤ 12 (F-016's 6 + 6: suggestions 1, field modes 2, switch 1, people 1, roles 1, links 1 less the one F-016 already makes); none for settings when no suggestion is pending (W3) | measured |
| `confirmInteraction` | ≤ 10 on the Local pack; the hidden-links question stays one call; the field modes and switch only when a pending suggestion exists (W3) | measured |

## Observed results (T046, 11 Dec 2026)

Labels: **Observed** = run in this session and seen; **not run** = did not run, with the reason. Every result below is on the **records mock in simulated mode: early warning only**, never proof of an access rule, AI behaviour or report security (T-14).

| NFR | Result | Label |
|---|---|---|
| NFR-001 store-call budgets | `tests/system/role-lens-call-budget.test.ts` (8 tests) pass against the **corrected** table above: choices 10, suggestions 10 (3 with none pending), save 12, confirm 10, linked lists and timeline within the formula. The first table was wrong and is corrected from these measurements. | **Observed** |
| NFR-001 3 s at the 95th percentile | measured in the single end-to-end pass before F-036 (WVR-PERF-01); no `test:perf:*` script is added | **not run** (owner decision 7 Dec 2026) |
| NFR-002 axe, keyboard, names | `tests/e2e/role-lens-a11y.spec.ts`, 14 of 14 in the browser, at 1440 and 390, the lens pages and the draft form | **Observed** |
| NFR-002 pictures (TS-21) | `npm run test:e2e:shots-role-lens`, 14 of 14; pictures in `evidence/`; three looked at by eye, the rest **not reviewed** | **Observed** (taken); **not run** (full review) |
| NFR-003 offline | `npm test -- --config vitest.role-lens-offline.config.ts`: 196 of 198 on the first run; both failures are load-sensitive and pass alone (notes, round 8) | **Observed** |
| NFR-UX-10 busy and no lost change | `role-lens-door-faults.test.ts` (five modes for each door), `suggested-rows.test.tsx` (W-18 keeps what was typed) | **Observed** |
| NFR-RF-01 ring fence | `role-lens-answer-key`, `role-lens-canary-sweep`, `rs21-suggestion-access`, `role-lens-open-by-id`, and the probe (`access-probe-records`, 814 s, all attempts refused) | **Observed** on the mock; real store **not run** (sandbox, a person) |
| NFR-DAT-01 who and when | `role-suggestion-save.test.ts` and the T040 tests: `user` and `time` on each outcome row, one `edit` entry of the change set | **Observed** |
| NFR-AI-06 labelled | `AiSuggestedMark` (icon and words, with the spoken sentence W-17): `suggested-rows.test.tsx`, `role-lens-a11y.spec.ts` | **Observed** |
| Year 8 reading level of `role-lens-words.ts` | read by the author: short sentences of everyday words, no jargon ("hub", "list", "role", "records"); W-10 and W-18 are the longest at three short sentences. A reader other than the author has not read them. | **Observed** (author's reading only) |

## Dependency down

| Dependency down | What still works | What the user is told |
|---|---|---|
| Records store (CON-08) down, slow, throttled | nothing new is shown as loaded; the lens choice is kept | W-10 and "Try again" |
| AI settings unreadable, or the suggestions cannot be loaded | reading the draft works; its edit form keeps what was typed but offers no Save until "Try again" succeeds; a save or confirm of a draft answers 503, nothing changed | W-18; on save or confirm, F-016's busy message |
| Hidden-links question unavailable (sandbox, live before ADR-F016-09 conditions 3 and 4) | everything except confirming a draft | F-016's unavailable message |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `specs/015-role-lens/spec.md` | G2-approved | `f6ce17843085` |
