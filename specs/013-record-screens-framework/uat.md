<!-- D09 2.1.0 — drafted by the convergence assessor (B09), 2026-12-04. People run these and fill the results. -->
# User acceptance record — F-013 Record Screens Framework

**Needs input.** The agent drafted these scenarios from the acceptance scenarios in `spec.md` (Stories 1, 2, 3, 4, 6, 7
and 8; Story 5 moved to F-016). People run them and record the results. Only the business owner signs.

Every account and expected result comes from the generated pack 2.5.0: accounts from the identity seed (SYS-001,
generation GEN-010) and expected records from `data/synthetic/answer-key/framework-answer-key.json` (lists
`LIST-issues` and `LIST-commitments`). Use the answer key to pick the account and the expected result. Do not type a
name, record or count by hand (FR-042). Run in **simulated** mode (`npm run start:local`) unless the row says otherwise.
The proving pages are at `/framework/records/{table}` and `/framework/records/{table}/{id}`. They exist in simulated
mode only (DEC-F013-02).

Scenarios on the form (Story 4) go through the **test-only proving door**. It exists only in the test harness
(`startSystem({ provingWriteDoor: true })`, `SRIH_TEST_HARNESS=1`) and never in `npm run start:local`. They show the
building block, not a real write door. F-014's first write door repeats them (GAP-F013-01).

Access-rule results seen against the mocks are early warning only. Evidence that counts for the access rules comes from
real services in sandbox mode, which a person runs (NFR-INT-11; `implementation-notes.md`, T034 sandbox note).

## Scenarios

| UAT ID | AC / FR IDs | Persona | Steps | Expected result | Test data (generated only) | Result |
|---|---|---|---|---|---|---|
| UAT-01 | US1/AC1, AC3, FR-001, FR-002, SC-001 | Developer or tester | With outbound network blocked, run `npm run start:local`. Then run it again with a seed of another pack version. | First run: one `result=ready` line per part, then `ready-in-seconds` under 300; no token or bearer value printed. Second run: one failure line naming the part and the reason in plain words, exit 1, no ready line, every port free | Pack 2.5.0 seeds; an older seed for the failure case | not run |
| UAT-02 | US1/AC6, FR-006 | Developer or tester | Set a connector or the profile to `live`, then run `npm run start:local`. | "Live mode is not allowed in a simulation environment. Nothing was started." Exit 1; no part started | Fixture profile | not run |
| UAT-03 | US1/AC2, AC5, FR-003, FR-005, SC-002 | Tester | On the started system, run the door inventory test and `npm run probe`. | 0 unwired operations across every served contract; the probe reports a result for each of the three read doors and every other record door | Started system | not run |
| UAT-04 | US1/AC7, FR-007 | Tester | Change a record through a test, then ask for a reset. | Every mock is back to its seed with no restart | Started system | not run |
| UAT-05 | US1/AC8 | Any seeded user | Open the web app's local address and sign in. Open each page in the menu. | The shell with "SIMULATED DATA"; every page opens without the error state | Any `shell_shown` account | not run |
| UAT-06 | US2/AC1, AC2, FR-008, FR-009, SC-003 | The seeded user who sees more than 100 issues | Open the issue proving list. Page through with **Next** to the end, then back with **Previous**. | "Showing 1 to 25" on the first page; each page equals the answer key; every record once; no **Next** on the last page | `LIST-issues`, that user's entry | not run |
| UAT-07 | US2/AC3, FR-010 | Same user | Sort by each sortable column, both directions. | Back to page 1, in the answer key's `sortedBy` order; the direction is said in words | `LIST-issues` `sortedBy` | not run |
| UAT-08 | US2/AC4, AC10, FR-011 | Any seeded user | Set two filters, then **Clear filters**. | Only records matching both; "Showing: …" in words; **Clear filters** restores the default. The role filter place is at the top only when a feature fills it | `LIST-commitments` | not run |
| UAT-09 | US2/AC5, AC6, FR-012 | Two users: one who may see the record a planned term matches, one who may not | Search each planned term. Then search with an empty box and with 101 characters. | Exactly the user's `searchHits`; the term matching only a hidden record gives the empty state and no count; 0 or 101 characters sends no request and says "Enter 1 to 100 characters." | Planned terms in the answer key | not run |
| UAT-10 | US2/AC7, FR-013 | A user with an archived record in scope | Open the list; choose **Show archived**. | Archived records hidden by default; added and marked "Archived" with the option | `archivedVisibleWithOption` | not run |
| UAT-11 | US2/AC8, FR-014 | Any seeded user | Search a keyword no record holds. | The empty state: one sentence and one action, or one sentence where no action is allowed | — | not run |
| UAT-12 | US2/AC9, FR-015 | Any seeded user | Filter, sort, search, go to page 3, open a record, then come back. | The same filter, sort, term and page; none of them in the browser's address | `LIST-issues` | not run |
| UAT-13 | US2/AC13, FR-008 | Any seeded user | Switch between **Table** and **Cards**. | Same records of the same page; the toggle says the current view in words | `LIST-issues` | not run |
| UAT-14 | US2/AC11, US4, FR-038, SC-007 | Keyboard and screen-reader user | Page, sort, filter, search, open a record and save the proving form by keyboard only. Repeat at 200% zoom and at 320 CSS pixels. In Chrome, then Edge. | Visible focus throughout; focus moves to the list heading after a page change and "Showing 26 to 50" is announced; field errors are linked to their fields; nothing lost. **Edge was not run by the agent** | Any seeded user | not run |
| UAT-15 | US2/AC12, FR-039, SC-008 | Tester | Run `npm run test:perf:framework`. | 95th percentile page load at most 3 s; search at most 5 s (simulated, Local pack) | Planned terms | not run |
| UAT-16 | US3/AC1, AC6, AC7, FR-016 | Any seeded user | Open an issue record page. Narrow the window below 768 px. | Header (icon or initials, name, type, status pill with icon and word, at most 4 facts), action bar, **Summary** first, sections collapse and expand, status bar at the foot; under 768 px the columns stack key details, timeline, assistant; an unfilled column is not shown | `LIST-issues` | not run |
| UAT-17 | US3/AC2, FR-019, SC-004 | A user without the column profile | Open an interaction with opinion fields. Inspect the network replies. | Each masked field shows "Hidden", a lock and "You don't have access to this field."; the value is in no network reply | `maskedFields` | not run |
| UAT-18 | US3/AC3, FR-018 | A user cleared for Sensitive and Ministerial – restricted | Open one record at each level. | Badge with a lock and the level name for Sensitive and Ministerial – restricted; the level as text on a General record | Records seed levels | not run |
| UAT-19 | US3/AC4, FR-017 | A view-only user | Open a record; then call the edit door directly (tester, with the proving door). | No Edit or Export shown; the direct call is refused by the backend | Proving door (test harness) | not run |
| UAT-20 | US3/AC5, FR-020, SC-004 | Any seeded user | Open by direct address a record in the user's `mayNotOpen`, then a random identifier. | The same message for both: "We can't find that record. It may have been removed, or the address may be wrong." with a link to Home | `mayNotOpen` | not run |
| UAT-21 | US3/AC8, AC9, FR-021, FR-043 | A user whose role allows the proving create entry; one whose role does not | Open a proving page, then quick create (+). Look for "Why can I see this?". | Only registered and allowed create actions; (+) hidden when there are none; the "Why can I see this?" slot only when filled, after the record's actions | Proving registrations | not run |
| UAT-22 | US3/AC10, FR-044 | Any seeded user | On a record page press Ctrl+K and run an action; press its button. **Repeat on a list page.** | "Go to record" and only allowed actions; the palette action and its button send the same request. **On a list page the agent found no "Go to record" entry (convergence finding C2)** | `LIST-issues` | not run |
| UAT-23 | US4/AC1, AC8, AC10, AC11, FR-022 | Any editor (proving door) | Save with a required field empty; enter a value the store refuses; save a valid change; edit one field in place with the pencil, then **Cancel**. | "Required" in words, no call, focus to the field; the refusal beside the field; "Saved" announced; **Cancel** restores the value and makes no call | Proving door | not run |
| UAT-24 | US4/AC2, AC3, FR-023, FR-024 | Any editor (proving door) | Press **Save** twice quickly. Drop the connection on a save and let it retry. | The control says "Saving" and is disabled; one change call in the mock's log; the retry carries the same `Idempotency-Key`; the record changes once | Proving door | not run |
| UAT-25 | US4/AC4 to AC6, FR-025, SC-005 | Any editor (proving door) | Save with the records mock throttled, slow (10 s), down and in bad-data mode, and with the backend stopped. | The Story 4 words for each case; the input stays on screen; the record is unchanged; never "Saved" | Mock fault modes | not run |
| UAT-26 | US4/AC7, FR-026 | Two editors (proving door) | Both open one record; the first saves; the second saves. | "Someone changed this first. Nothing was changed." with **Reload**; after reloading, the typed values are offered | Proving door | not run |
| UAT-27 | US4/AC9, FR-027 | Any editor (proving door) | Run a several-call action with one call made to fail; choose **Try again**. | Per-call results; never "all saved"; **Try again** repeats only the failed call | Proving door | not run |
| UAT-28 | US6/AC5, FR-024 | A user who loses access between two repeats (proving door) | Repeat a save with the same key after access is removed. | The repeat is refused and logged; an allowed repeat gets the first reply | Proving door | not run |
| UAT-29 | US6/AC2, AC3, AC4, FR-033, FR-034, SC-006 | Tester | Call each read door with refusal, missing, throttled, slow, down and identity down. Follow one request id through the logs. | The declared problem type with plain words and no internal detail; refused and missing give the same body; the same request id in the web app, backend, connector and mock logs; no keyword in any log | Started system | not run |
| UAT-30 | US6/AC6, SC-011 | A user cleared for restricted records | Open, list and search a Sensitive record; then make the access log unwritable and repeat. | One access-log entry per request; with the log unwritable, `log_unavailable` and no value | Started system | not run |
| UAT-31 | US7/AC1 to AC7, FR-035 to FR-037 | Design lead | Review the shared components in each state, with colour removed; look at a markup-looking title and a date either side of the daylight-saving change. | One primary button per view in capitals; icon and word without colour; markup shown as text; "27 Nov 2026" and Canberra time; "AI is not available right now. The rest of this page still works." | Pack markup title | not run |
| UAT-32 | US8/AC1 to AC4, FR-040 to FR-042, SC-009 | Synthetic-data owner | Run `npm run generate` twice with the same configuration and seed; compare. Inspect the started system's loaded data. | The framework answer key is byte-identical; it holds what FR-041 lists; no answer-key entry in any mock's loaded data | Pack 2.5.0 | not run |

## Sandbox (a person, UST tenant)

| UAT ID | What | Expected | Result |
|---|---|---|---|
| UAT-S1 | The three read doors as each seeded role against sandbox Dataverse (F-006 T107 hand-off, extended) | Same visible records, masked fields and refusals as the access answer key (NFR-INT-11) | not run |
| UAT-S2 | CR-F013-01 parity: sort with the id tie-breaker, one-table search with chosen columns | Same order and hits as the mock; collation confirmed (OI-F013-01) | not run |

## Sign-off

| Role | Name | Decision | Date |
|---|---|---|---|
| Business owner | | | |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/013-record-screens-framework/spec.md` | G2, Q2 bullet at tasks stage | see G6 pack |
| `data/synthetic/answer-key/framework-answer-key.json` | pack 2.5.0 | see G6 pack |
| `specs/013-record-screens-framework/implementation-notes.md` | after T037 and the verification fix | see G6 pack |
