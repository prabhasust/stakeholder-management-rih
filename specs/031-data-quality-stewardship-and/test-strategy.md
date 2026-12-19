# Test strategy (D07) — F-031 Data quality, stewardship and weekly digest

**Ready for review.**

## Rules

- **Test first (constitution 1.6.0 P10).** Each TS row becomes a task that writes the failing test, runs it, and records
  that failing run (command and failure seen) as **Observed** evidence before the code. A test written after its code, or
  never seen to fail, is reported as a P10 gap, never as a pass.
- **Answer key, counted.** All data comes from pack 2.32.0 and `data/synthetic/answer-key/data-quality-answer-key.json`
  (FR-026). No hand-written fixture. A test that checks seeded records takes its expected results from the answer key,
  never from values typed into the test, a made-up record or the generator's rules. It counts the answer-key cases it ran
  and fails when that count is zero.
- **Today is T.** Door tests pass `now` = T (Canberra); job tests drive F-012's injected clock and the scenario engine's
  simulated time, so the answer key's "at T" values and digest times apply (A-14).
- **Served when started.** Every door, the job trigger and both pages are reached through the system started by
  `npm run start:local` (`tests/helpers/started-system.ts` `startSystem`). Every read door is run by the access probe.
- **Faults.** The five modes of `mocks/shared/fault-modes.ts` (`down`, `slow`, `throttled`, `bad_data`, `duplicate`),
  through the records mock's and the identity mock's fault switches.
- **Mocks are early warning, not proof** (NFR-INT-11). Access-rule, store-role and `modifiedOn` evidence from the real
  service is a person's in sandbox (`quickstart.md` §4).

## Test rows (pass / fail)

| ID | Level | What a caller observes (pass; fail is any difference) | Covers |
|---|---|---|---|
| TS-01 | contract | `data-quality-bff.openapi.yaml` parses; every cross-file `$ref` resolves; every object sets `additionalProperties: false`; every operation lists 400, 401, 403, 429, 503. **First task** | P5; all doors |
| TS-02 | contract | New fields and table round-trip through CON-08 mapping and the records mock; a user write naming `confirmedOn` or `lastRecertifiedOn` is 400 | CR-F031-02, ADR-F031-01/02/05 |
| TS-03 | security | Data steward and S&E lead get the page; engager, relationship owner, approver, executive, hub administrator, compliance reviewer, support administrator get 403 with the one body on every data quality door and on `/data-quality` by direct address; the reply holds no name or count | FR-010, Story 1 sc. 6, Story 4 sc. 5, SC-002 |
| TS-04 | system | "No steward" per seeded user equals the answer key (Ming Raghavan 10, Rui Saeed 5, Kai Yadav 15, Yumi Rowntree 15, plus any other the key lists); each reason is the first that applies (left, no role, cannot open) | FR-003, Story 1 sc. 5, 7, SC-002 |
| TS-05 | system | `getRecordDataQuality` shows the steward's name to every user who may open the record; 404 to one who may not | FR-001, Story 1 sc. 1 |
| TS-06 | system | Assign by data steward and by S&E lead (edit by scope): record shows the new steward; the CON-08 history-values contract test (audit call context, F-014) shows who, when, earlier and new | FR-002, Story 1 sc. 2, NFR-005 |
| TS-07 | security | Assign refused 403 for every other role and for a steward or lead whose edit does not cover the record; naming a user who left, lacks the grant, may not open it, or is unknown gives one identical 400 `steward` body; nothing changes | FR-002, Story 1 sc. 3, 4 |
| TS-08 | unit + system | A person or organisation created with no review date gets D + 6 months (position rule unit-tested at 3); after the administrator changes the period, the next create and recertify use it, earlier dates unchanged; settings unreadable → no date, create succeeds | FR-004, Story 2 sc. 1, 6 |
| TS-09 | system + e2e | Recertify from the page and from the record page: next review = today + period; `lastRecertifiedOn` set in the same write; item leaves "Reviews due"; history records who and when; works when not due | FR-006, Story 2 sc. 3, 8 |
| TS-10 | security | Recertify refused for every role but the data steward (S&E lead included), for an archived record by every route, and for an internal person; nothing changes | FR-006, FR-029, Story 2 sc. 4, 9, Story 3 sc. 10 |
| TS-11 | system | Two recertifications at once: one succeeds, the other 412 and the screen's "just recertified" words; a repeated Idempotency-Key is decided again against current access before its kept reply (P7) | FR-006, A-11 |
| TS-12 | system | Play the pack's leaver: internal person `left`, stale "left", links and records unchanged; play the rejoin: `active` with no person acting; the pick-up listener receives the run, and existing listeners still run | FR-009, Story 3 sc. 7, 9, CR-F031-05, SC-005 |
| TS-13 | system | **Changed 2026-12-15 (no mover event is built, OI-F031-DEC01):** play the mover, an acting role, a clearance change and an added second scope: **none** marks the person Moved and nothing else changes; a later pick-up with no event changes nothing; a user write to `personStatus` is 403 `directory_owned`. This row proves no wrong mark; it does not claim the mover rule. (Earlier text: play the mover: `moved`.) | FR-009, FR-029, Story 3 sc. 8, 10, Q9 |
| TS-14 | system | "Reviews due" per user equals the answer key (Ming Raghavan 14 on "My records": 9 + 4 + 1; Rui Saeed 1; each lead 15); "Review due today" on T, "Review overdue" after; positions show the flag to owner and steward | FR-005, Story 2 sc. 2, 5, SC-003 |
| TS-15 | system | Each stale case's reasons equal the answer key: none-at-all, 60 not stale, 61 stale, draft-only stale, moved, left, two reasons in one flag | FR-007, Story 3 sc. 1 to 4, SC-004 |
| TS-16 | security | `DQ-STALE-HIDDEN-CONTACT`: a user who may not open the interaction sees "no confirmed contact"; one who may sees no flag; an organisation's flag uses F-014's roll-up rule | FR-008, Story 3 sc. 5, 6, A-05 |
| TS-17 | system | Internal people appear on no Reviews due, No steward or Unverified list and in no measure; on Stale only in "All I can see" and only when Moved or Left | FR-029, Story 3 sc. 11 |
| TS-18 | system | Four measures per user equal the answer key (count, total, percent); after the administrator changes a completeness list the measure follows with no release | FR-012, FR-014, Story 4 sc. 4 |
| TS-19 | e2e | Page shows five tabs with counts, default views (A-07), each action, the new state after it; the record section on F-014 person and organisation pages | FR-010, FR-011, FR-013, Story 4 sc. 1 to 3, CR-F031-04 B |
| TS-20 | system | After the leaver change: every steward and owner part of the leaver is on "Leaver handover" with name and part; stewarded ones also on "No steward" as "Steward has left"; drafts absent; an item leaves after a new steward or owner; history records who and when | FR-015, Story 5, SC-005 |
| TS-21 | system | Each of the settings unreadable (row missing, bad text): page and flags say "unavailable", no guessed value, one diagnostic line with key and reason; stale threshold changed → next view uses it | Story 4 sc. 9, Story 3 sc. 12, A-10 |
| TS-22 | system + static | Every confirm path (`confirmInteraction`, a create already confirmed, capture confirm) sets `confirmedOn` in the same write; a static check finds no write that sets `status: confirmed` without it | CR-F031-06, ADR-F031-02 |
| TS-23 | system | Each seeded user's digest equals the answer key section by section; empty user gets "Nothing new this week"; every item links to its record; no item twice in a section | FR-017, Story 6 sc. 3, 4, 10, SC-006 |
| TS-24 | system | Kinds: changed (each of the five edit kinds), recertified, confirmed; recertified-then-edited once as recertified; occurred-before/confirmed-in shown, occurred-in/confirmed-before not; a linked-record-only change not shown; no "updated", field name or value in the reply | FR-017, Story 6 sc. 5, 5a, 6 |
| TS-25 | security | No commitment in any section; no hidden-field value; every item carries its sensitivity; a restricted read writes an access-log entry (log failure → 503, no digest); nothing of a record the user may not open, not even a count | FR-019, Story 6 sc. 4, 7, 8, 9 |
| TS-26 | system | Each lead's "New interactions by role" equals the answer key: two-role interaction under both, other-scope or above-clearance absent, retired role by its held name; no such section for other users | FR-018, Story 7, SC-007 |
| TS-27 | system | **BLOCKED by DEC-F031-01 (2026-12-15); not run; option A text kept for the owner.** A job run: the records mock's request log holds only `readNoUserSettings` and `readDigestChoices` under the no-user persona (option B; none under option A); the identity mock's log only group-member reads; recipients equal the answer key; a mapping change applies at the next run; the environment profile's mapping changed alone changes nothing | FR-016, Story 6 sc. 2, SC-008 |
| TS-28 | system | Default Monday 07:00 Canberra: a request for each holder within 5 minutes; a user who chose another day gets theirs that day; a daylight-saving weekend still gives 07:00 local | FR-016, NFR-001, Story 6 sc. 1 |
| TS-29 | system | Hub administrator, compliance reviewer and support administrator only: no request, digest door 403; a leaver before their day: no request | FR-016, Story 6 sc. 11, Edge case |
| TS-30 | system | Re-run and retry in the same week: one request per user; scheduled work stopped across two digest times then started: one request per missed user, for the latest week | FR-020, Story 6 sc. 12, 14 |
| TS-31 | fault | Outbox fails for one user: others requested, the item retried, one support alert with no content; settings, choices or directory unreadable: no request, one alert, next run tries again | FR-020, Story 6 sc. 13, Edge case |
| TS-32 | system | Each request: recipient is the user's own directory id and a hub user; text exactly "Your weekly digest is ready. Open it in the hub."; one link, the same for all; no name, value or count; the scenario `tick` runs it with `startedBy: manual` | FR-022, Story 8 sc. 3, 4, Story 6 sc. 15, SC-009 |
| TS-33 | security | A user saves their own channel and day; the next run uses them; no user reads or changes another's row (RS-21, 404); never chosen → Teams, Monday; administrator changes the defaults → next run uses them | FR-021, Story 8 sc. 1, 2 |
| TS-33 (added 2026-12-15) | system | Two saves in a row: the second wins, with no `If-Match` and no `version` (last-write-wins, DEC-F031-19). The "next run uses them" parts above are blocked with the job (DEC-F031-01) | FR-021, DEC-F031-19 |
| TS-34 | system | Through F-034's doors: periods, stale threshold, completeness lists and default channel change with no release; an unknown field code is refused on save | SC-012, CR-F031-07 |
| TS-35 | e2e | Profile card shows defaults, saves, and "Your weekly digest" opens the same digest as the notice link | Story 8 sc. 6, CR-F031-08 |
| TS-36 | security | Ring-fencing pack and Retail-side probe cover the four unblocked surfaces (Data quality page, record flags, profile digest choice, digest page; the notice surface is blocked by DEC-F031-01); every probe attempt on a Network record through them by the Retail-side probe user gets nothing; recertify and assign attempts change nothing | FR-024, Story 4 sc. 8 |
| TS-37 | system | Every door is served by `npm run start:local`; door inventory lists the nine operations (the `weekly-digest-notices` trigger is blocked by DEC-F031-01 and not served) | P10 served-when-started |
| TS-38 | unit | Rights matrix: `recertify` held by `data_steward` only; no F-031 module tests a role name except `digest-sections.ts` (DEC-F031-13) | CR-F031-03 |
| TS-39 | pack | Every FR-025 exact and minimum count with fault fixtures excluded | FR-025, Story 9 sc. 1, SC-010 |
| TS-40 | pack | Every new item has an answer-key entry naming its backends and per-user expectations; T re-based gives the same results; version 2.31.0 recorded in every seed; names screened; generator deterministic | FR-026, FR-027, Story 9 sc. 2 to 5 |
| TS-41 | contract | **BLOCKED by DEC-F031-01 (2026-12-15); not run; option A text kept for the owner.** RS-45: the no-user persona reads only the four setting rows (key, value) and choice columns; any other table, column, method or write is 403; a user token or the backend service gets none of it | CR-F031-01 |
| TS-42 | e2e a11y | Automated check: 0 WCAG 2.1 AA violations on the page, dialog, record section, digest page and profile card; keyboard-only walk-through of Stories 4 and 8 at three widths | FR-028, NFR-003, Story 10, SC-011 |
| TS-43 | performance | Quick loads: summary, a list page and the digest within 3 s at the 95th percentile of 20 loads; store calls within the R-12 budgets. **Added 2026-12-15:** a request above the F-013 `PageSize` maximum gets 400; a burst above the rate limit gets 429 with `Retry-After` | NFR-002 |
| TS-44 | security | No AI label on any F-031 screen; no call to the assistant connector during any F-031 test; records changed only by a person's action, the sync or the review-date rule | FR-023, Story 4 sc. 7 |
| TS-45 | fault | Each door under the five fault modes: F-013's words, no partial reply, nothing half written | NFR-UX-10, P11 |
| TS-46 | offline | The F-031 suite passes with no tenant and no network (offline config) | NFR-004 |
| TS-47 | e2e pictures | The pictures of `data-quality-screens-ui.md` UI-12, compared with the design reference | P21 |

## Sources used

As `plan.md` "Sources used".
