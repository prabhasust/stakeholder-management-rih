# Test strategy (D07): Administration (F-034)

**Ready for review (G3).**

**Ground rules:**
- Every test is written first and seen to fail before its code (P10). The first failing run (command and failure) is recorded in `implementation-notes.md`.
- Test data comes only from the pack and `answer-key/admin-answer-key.json`, made by the generator (FR-033, FR-034). No test types its own names, values or expected figures.
- Every test signs in as a seeded user and asserts what a caller observes: a status, a body, a value on screen, a store row count.
- Test ids use prefixes no merged feature uses (`T-AKEY` is F-028's, so the answer-key tests are `T-ADKEY`).

## Levels and where they run

| Level | Runner and location | Start path |
|---|---|---|
| Unit (catalogue, kind checks, week maths, measure rules, migration steps, generator) | Vitest, `tests/unit/admin-*.test.ts` | none |
| Component (admin sections, the access-report page) | Vitest + Testing Library, jsdom, `tests/unit/admin-*.test.tsx` | none |
| Contract | Vitest, `tests/contract/admin-*.test.ts` | `startSystem()` for live replies |
| Integration (doors, log, events, counts, migration on the mock) | Vitest, `tests/integration/admin-*.test.ts`, through `startSystem()` (`tests/helpers/started-system.ts`) | `npm run start:local` parts |
| Browser (pages, navigation, keyboard, axe, quick speed check) | Playwright 1.65.1, `tests/e2e/admin-*.spec.ts`, `tests/e2e/access-report-*.spec.ts` | the started system |
| Security (door × user outcomes, reply sweep, probe, surfaces) | Vitest `tests/security/admin-*.test.ts`; `npm run probe` | the started system |

## Tests

| ID | Level | Requirement | What the caller observes | Pass | Fail |
|---|---|---|---|---|---|
| T-ACTR-01 | Contract | CR-03, CR-05, CR-06, CR-07 | The changed F-005, F-006, F-010 and F-014 contract files accept the new shapes and refuse undeclared properties (D-03 to D-07). Each part is run against today's file first and fails | all parts as stated; first run fails on today's files | any part not as stated |
| T-ACTR-02 | Contract | P5, FR-032 | `admin-bff.openapi.yaml`, `setting-definition.schema.json` and `admin-answer-key.schema.json` parse and validate. Every property carries `x-data-class`. F-013's RDC check (`tests/contract/record-door-conventions.test.ts`) passes on the new contract | 0 findings | a parse error or any finding |
| T-ACTR-03 | Contract | FR-009 to FR-028 | Every reply of every F-034 operation from the started system validates against the contract, with no undeclared property | 100% valid | any invalid reply |
| T-ACTR-04 | Unit (connector) + contract | CR-04, P6 | `countRecords(…, CountQuery)`: a user context is refused before any call; a table outside the allowed list and a malformed query give `bad_data` before any call; the request sent is `$count` only; the result is a number | as stated | any row, column or id requested or returned |
| T-AREF-01 | Integration | FR-001, Story 1 sc. 1 | As the administrator, `listReferenceValues(list, includeRetired=true)` for each list: every value with its state, only the list's fields, in set order, equal to `referenceLists` | equal for every list | any difference |
| T-AREF-02 | Integration | FR-002, FR-008, Story 1 sc. 2, SC-001 | Scripted step "add role": the engager's next pick-list request (`side=stakeholder`) equals `pickLists` after that step | equal | missing, wrong place, or needs a restart |
| T-AREF-03 | Integration + browser | FR-003, Story 1 sc. 3 | Rename a role, group, organisation type, category, interaction type and sentiment: each door of `data-model.md` §1.2 returns the new name for every carrier, and its screen shows it; the compliance reviewer's log read holds the old and new name. A masked `sentiment` has no `referenceNames` entry. Topics and assessments are **not tested** (not met) | both | old name or code shown, a name for a masked field, or missing from the log |
| T-AREF-04 | Integration | FR-002, Story 1 sc. 4 | `reorderReferenceValues` on `role`: the next pick list is in the new order. A stale version gives 412 and no order changes | both | partial reorder, or wrong order |
| T-AREF-05 | Integration | FR-001, FR-002, Story 1 sc. 5 | Add interaction type with internal only: the pick list includes it; the row carries `internalOnly: true`; the mock's FS-DM-02 rule accepts a confirmed interaction of that type with no external link | all three | any not |
| T-AREF-06 | Integration | FR-004, Story 1 sc. 6 | Child under parent shows under it. A parent that is the value itself or a descendant, or a value of another list, gives 400 `field: parent`, and the store is unchanged | as stated | any change stored |
| T-AREF-07 | Integration + component | FR-004, Story 1 sc. 7, edge "renamed to a retired name" | Empty, 201-character, and same-name-other-case names: 400 `field: name`, store unchanged; the page shows the words of `admin-area-ui.md` §2, including "Reinstate it instead" for a retired match | as stated | stored, or wrong words |
| T-AREF-08 | Security | FR-008 (last sentence), CR-13 | `includeRetired=true` on every list as every seeded user: 403 and logged for all but the hub administrator, who gets 200 | as stated | a retired value reaches anyone else |
| T-AREF-12 | System + component | CR-13, F-014 FR-017 | The register filter as an engager: it makes no `includeRetired=true` call; a retired role seen on a listed person is offered marked "(no longer in use)" and filtering by it works; a retired role nobody listed was seen in is not offered | as stated | the full list asked for, or the seen role missing |
| T-AREF-13 | Integration | Reserved names, new value last | Adding or renaming a category to "organisation type" or "Organisation status": 400 `field: name`. A new role gets an order after every other; a sent `order` is 400 | as stated | otherwise |
| T-AREF-14 | Integration + component | Reorder limits | A role list over 10 values reorders in one all-or-nothing change; with over 100 values the screen reads every page first; over 200 the door gives 400 `field: values` and the page shows its words | as stated | partial order, or an action offered on part of a list |
| T-AREF-09 | Integration | FR-001, Story 1 sc. 8, NFR-CAP-03 | An added stakeholder group is accepted on F-014's organisation create door at once, and shows its live-from-release | both | refused or needs a release |
| T-AREF-10 | Integration | FR-002, Story 1 sc. 9 | Add to `status-rating`: 400 `field: list`. Rename, reorder, retire and reinstate of a status value all succeed | as stated | an add stored, or another action refused |
| T-AREF-11 | Integration | FR-008 | `side=client` returns only client roles; `side` on another list is 400 `field: side` | as stated | otherwise |
| T-ARET-01 | Integration | FR-005, Story 2 sc. 1 | Retire "Former Liaison"-like scripted role: not in any pick list; every link in its carriers shows it with `retired: true` | as stated | offered, or missing on a link |
| T-ARET-02 | Integration | FR-005, Story 2 sc. 2 | A new link or record naming a retired value (role, group, topic, category, type, sentiment and status code) is refused with F-014's `retired_value` 400 or RS-21. Nothing is stored | 0 stored | any stored |
| T-ARET-03 | Integration | FR-005, Story 2 sc. 3 | An existing record carrying a retired value saves a change to another field and keeps the value | saved, value kept | refused, or value lost |
| T-ARET-04 | Integration | FR-006, Story 2 sc. 4 | Reinstate: back in the pick list in set order; one log entry with old `active: false`, new `active: true` | as stated | otherwise |
| T-ARET-05 | Integration + security | FR-006, Story 2 sc. 5, SC-002 | `DELETE` on F-014's value doors (status recorded); a user-token `DELETE` on the records mock (RS-20, 403); the CON-08 port has no delete. Afterwards the value and its carriers are unchanged | refused on every route; 0 deleted | anything deleted |
| T-ARET-06 | Integration | FR-007, Story 2 sc. 6 | Retire the last active value of a list, and the last active stakeholder-side role: 400 `field: active`, unchanged | as stated | retired |
| T-ARET-07 | Integration | FR-005, Story 2 sc. 7 (second half) | Retire `cooling`: the pick list no longer offers it; the two assessments still hold the code; a new assessment with `cooling` is refused (RS-21). **"Assessments still show it, marked retired" is not met** (no door or screen; F-025) | as stated | otherwise |
| T-ARET-08 | Browser | Edge "retired while a form is open" | A form opened before the value is retired: save refused with "retired" words; every other field still filled | as stated | input lost |
| T-AMIG-01 | Integration (mock) | FR-001, Story 1 sc. 10, CR-03 | The three steps on the pre-migration seed: every interaction's and assessment's code and the count per code equal `codeCounts`; each scale and type value is Active in FS §5.4 order; the 14 setting rows exist and reminders are `[7,1,0]`; the check passes by count-only queries as the service identity; the scale rows are archived; a second run writes nothing; a setting row with 5 names stops with no change | all | any record written, any count changed, or a row or id read by the check |
| T-AMIG-02 | Integration (mock) | Story 1 sc. 10 | A record is given a code that has no row: the check reports the field and two different totals and fails; `archive` refuses without a passing report | as stated | the check passes, or rows are archived |
| T-ASET-01 | Integration + component | FR-009, Story 3 sc. 1, FR-013 | `listAdminSettings`: each catalogue key with name, value, unit, description and FS default; no access key appears | as stated | an access key listed, or a field missing |
| T-ASET-02 | Integration | FR-009, Story 3 sc. 2 | `stale.days` to the scripted value: the next `readSetting` as each business-role seeded user returns it; one log entry with old "60" and the new value | all users | any old value read |
| T-ASET-03 | Integration | NFR-DAT-08, Story 3 sc. 3 | Changing `review.months.position` leaves `review.months.personAndOrganisation` unchanged | as stated | otherwise |
| T-ASET-04 | Integration | FR-010, Story 3 sc. 4 | For every key, each value in `settings[].refusedValues` (wrong kind, 0, negative, past the limit) gives 400 `field: value` and the stored text is unchanged | 100% refused | any stored |
| T-ASET-05 | Integration | FR-011, Story 3 sc. 5 | A notification default and the digest day and time: the next read returns the new value. The change writes exactly one row (store write count 1), so no user's own choice is touched (F-032 builds those choices) | as stated | another row written |
| T-ASET-06 | Integration | FR-011, Story 3 sc. 6 | `notification.default.riskEscalated` set to `none`: 400 `field: value`. A body with `userMayMute`: 400 naming it | both refused | stored |
| T-ASET-07 | Integration + component | FR-013, Story 3 sc. 7 | `sensitivity.levels` is shown read only with "Changed only with the access settings"; `PUT` gives 403, logged | as stated | changed |
| T-ASET-08 | Unit + component | FR-012, Story 3 sc. 8 | A test-only definition of each kind is added to the catalogue (test fixture): the BFF lists it, and the settings section renders and saves it with no admin-area code change | as stated | a code change needed |
| T-ASET-09 | Integration + contract | Edge "unknown key or wrong kind" | A row with an unknown key (listed as `key` and `state` only, valid against `UnknownSettingView`) and one with text that does not parse: shown as "Cannot be read", no value, no editor; diagnostic `setting_unreadable` holds key and reason, never the value | as stated | a value shown or logged, or an invalid reply |
| T-ASET-10 | Integration + component + browser | Plan feedback 1 B4 | The admin area offers no way to change the AI switch: its card has no control; walking the settings section sends no request to `/api/v1/ai/switch`; `PUT /api/v1/admin/settings/ai.enabled` gives 403, logged; the stored value is unchanged | as stated | any control, call or change |
| T-ASET-11 | Integration | Access settings unusable (spec edge case **not met**) | With F-006's settings made unusable: every admin door and the reference-list door give 403 to every caller, the repair group included; F-006's own repair route still works | as stated | any admin read or write allowed |
| T-ALOG-05 | Integration | Largest values (B8) | A 1,500-character description of quote characters, 5 questions of 300 quote characters and a 500-character fixed text are each saved; the log holds the whole old and new values; one more character is 400 | as stated | a refused or cut allowed value |
| T-AACC-01 | Security | FR-014, Story 4 sc. 1, SC-003 | Every F-034 door and CR-06 write × every seeded user: the outcome equals `doorOutcomes`. Each refusal is 403, unchanged, with a log entry and `access.denied` | 100% equal | any difference |
| T-AACC-02 | Browser | FR-015, Story 4 sc. 2 | As each non-administrator: no Admin item; opening `/admin` shows F-010's refused page; the request log shows no call to an admin door | as stated | an admin call made, or data shown |
| T-AACC-03 | Security | FR-016, FR-020, FR-028, Story 4 sc. 3, Story 5 sc. 4, Story 6 sc. 8, SC-003 | Every reply to the administrator during the admin script is swept for any business record id, person's name or record field from the pack (answer key's canaries and names) | 0 found | any found |
| T-AACC-04 | Security | FR-013, Story 4 sc. 4, SC-010 | Each of the seven access keys sent to `PUT /api/v1/admin/settings/{key}` and `GET /api/v1/settings/{key}` by every seeded user, the administrator included: 403, logged; the access settings are unchanged; F-006's own `PUT` still changes them with its checks | 100% refused | any change or read |
| T-AACC-05 | Integration | FR-018, Story 4 sc. 8 | The same change twice with one Idempotency-Key: one stored change, the same reply. A repeat after the caller's administrator mapping is removed: 403, logged | as stated | changed twice, or a kept reply to a refused caller |
| T-AACC-06 | Integration + browser | FR-018, Story 4 sc. 7 | A second administrator saves on a stale version: 412; the page shows "Someone changed this first. Nothing was changed." and **Reload** | as stated | stored, or other words |
| T-ALOG-01 | Integration | FR-017, Story 4 sc. 5, SC-004 | Each successful change in the script, adds included: exactly one log entry (user, time, table or setting, id, `newValue`, and `oldValue` except on an add) and one `admin.action` that F-008's builder accepts, found in the outbox; a reorder gives one of each per moved value. With the event sender failing, the entry stays. A failed store call sends no `admin.action` | counts of 1; entry kept | 0 or 2 entries or events; entry undone |
| T-ALOG-02 | Integration + browser | FR-017, Story 4 sc. 6, SC-004 | Log made unwritable: every admin change gives 503 `log_unavailable`; the store is unchanged; the page says it was not saved | 0 changes complete | any change stored |
| T-ALOG-03 | Integration | FR-017, Story 4 sc. 9 | After the script, the compliance reviewer's `listAccessLogEntries` holds every entry of T-ALOG-01; the administrator and every other seeded user get 403 | as stated | an entry missing, or a read allowed |
| T-ALOG-04 | Unit + integration | FR-017, CR-05 guard | The log writer refuses `oldValue` or `newValue` on a business table and on an access key; the action does not complete | refused | written |
| T-AUSE-01 | Integration + browser | FR-019, Story 5 sc. 1, SC-005 | On a fresh start, after one pick-up run and the `openedBy` users opening the hub: the current week is shown first and every figure equals the key's offset-0 entry | equal | any difference |
| T-AUSE-02 | Integration | FR-019, Story 5 sc. 2, SC-005 | Week offsets -2 and -1: figures equal `usageWeeks`, "accepted (including edited)" = Accepted + Edited, and they are unchanged after the run's own sign-ins and pick-up | equal | any difference |
| T-ACLK-01 | Unit (mock) | Clock rule (B1), CR-14 | The mock started on each of seven weekdays, and across a daylight-saving change: every usage row is in the week offset the pack gave it; `srih_weekstart` is a Monday; seeded `createdon` and `modifiedon` are kept; a row without them gets the start time | as stated | any row in another week |
| T-AUSE-03 | Integration + browser | FR-020, Story 5 sc. 3 | The week with a pilot user not active: "N of M" with N < M; no name on the page or in the reply | as stated | a name, or N = M |
| T-AUSE-04 | Contract | FR-020, FR-022, Story 5 sc. 4 | `UsageReport` declares no property that can hold a name, id or record field; replies validate | as stated | otherwise |
| T-AUSE-05 | Integration + browser | Story 5 sc. 5 | A week with no data: every figure 0 and "No activity recorded for this week." | as stated | otherwise |
| T-AUSE-06 | Integration | FR-021, FR-022, CR-10, P6 | `GET /api/me` by a business-role holder: one `held-business-role` and one `opened` row; a second open, and the same marks from a restarted backend, add and change no row (a duplicate create is ignored); the connector sends no update; the administrator gets no row; with the store down, `/api/me` still answers 200 and a diagnostic holds no user id; if the first mark fails, no `opened` row is made | as stated | a second row, an update, a mark for a non-business role, or `/api/me` failing |
| T-AUSE-07 | Integration | FR-021, CR-09, edge "leaver" | A pick-up marks every business-role holder for the current week. A leaver is counted in the weeks held and not after | as stated | otherwise |
| T-AUSE-08 | Unit | Edge "daylight saving" | Week starts and ends across the April and October 2026 changes are Monday 00:00 Canberra time | as stated | an hour off |
| T-AUSE-09 | Security | FR-022, RS-23 | A user token on `srih_weeklyactivities` at the mock gives 403; an update or delete by the service identity is refused; no door returns a row | as stated | a row returned or changed |
| T-AMEA-01 | Integration + browser | FR-023, Story 6 sc. 1, SC-006 | Six measures in the fixed order, each with target, value, period, "Measured in FS-…" and a status word and icon | as stated | otherwise |
| T-AMEA-02 | Integration | FR-024, Story 6 sc. 2 | On the fresh pack, the targets equal FS §11 (no person's name in the fixed text) | equal | otherwise |
| T-AMEA-03 | Integration | FR-024, Story 6 sc. 3 | Scripted change of the commitments target: the status is worked out again and equals `measures` after that step; the change is logged; a percentage stays a percentage; the fixed text is replaced whole; the Use target at 99 is 400 `field: value` | as stated | otherwise |
| T-AMEA-04 | Integration | FR-025, Story 6 sc. 4 | "Commitments" value and status equal the answer key: "Not met" because of the one migrated commitment | equal | otherwise |
| T-AMEA-05 | Integration | FR-025, Story 6 sc. 5 | "Use" = the last full week's N of M; met only when N = M > 0; with M = 0 (fixture week), "No data for this period" and "Not measured yet" | as stated | otherwise |
| T-AMEA-06 | Integration | FR-026, Story 6 sc. 6 | Capture rate (F-018), briefing time (F-030) and AI lines (F-028/F-030) show "Not measured yet" with `measuredBy` | as stated | a value or "Met" |
| T-AMEA-07 | Integration + browser | FR-027, Story 6 sc. 7 | Two results entered for one measure: the page shows the later one with date and who; both rows are in the store and two log entries exist; a change or delete at the mock is refused (RS-22) | as stated | overwritten |
| T-ASHL-01 | Browser + component | FR-029, FR-031, Story 7 sc. 1 and 2 | Admin under Care opens the admin area (not "not ready yet") with four sections; AI field modes is hidden; a test-registered section is shown | as stated | otherwise |
| T-AUX-01 | Browser | FR-030, FR-036, Story 7 sc. 3, Story 9 sc. 8, SC-007 | axe on each admin section and the access-report page at 1440, 768 and 390 wide | 0 WCAG 2.1 A or AA violations | any |
| T-AUX-02 | Browser | FR-030, SC-007 | Keyboard only: the admin script (add, rename, reorder, retire, reinstate, change a setting) and the access-report period and paging, with visible focus | completes | any step needs a pointer |
| T-AUX-03 | Browser | FR-018, FR-030, Story 7 sc. 5 | Hub made busy (429), slow (timeout) and down (no answer) on a save: F-013's words; input kept; never "Saved" | as stated | otherwise |
| T-AUX-04 | Browser (evidence, no pass/fail) | DEC-F034-19 | Screenshots of each section at 1440×900 and 390×844 for the reviewer | saved | — |
| T-ASPD-01 | Browser (quick check) | FR-030, FR-036, NFR-PERF-02 | 5 loads of each admin section and of the access-report page in simulated mode with the Local pack, each under 3 s. **The 95% repeated-load run is deferred** to the end-to-end pass (WVR-PERF-01), so SC-008 is not claimed here | 5 of 5 under 3 s | any over |
| T-APRB-01 | Security | FR-032, FR-036, Story 7 sc. 6 | `tests/system/door-inventory.test.ts` calls every F-034 operation through the started system; `npm run probe` runs each with every probe user and reports refused or no record | every door present and run; probe `pass` | a door missing or `not-tested` |
| T-APAK-01 | Unit (generator) | FR-033, Story 8 sc. 2 | The produced pack is opened and counted: each item of FR-033, with exact counts where stated (exactly one undated migrated commitment; ≥ 2 usage weeks with one inactive pilot user; each capture status, each AI action, each commitment state, one archived) | every count met | any count short |
| T-APAK-02 | Unit (generator) | SYN-PRN-07, Story 8 sc. 3, SC-009 | Two runs with the same configuration and seed: the admin key and the new items are byte-identical | identical | any byte differs |
| T-APAK-03 | Unit (generator) | FR-027, FR-033, SYN-SAF-01, SYN-SAF-02 | New names pass name screening; no name from the baseline documents (for example the FS §11 checker) is in any fixture or the key | 0 found | any |
| T-ADKEY-01 | Unit | FR-034, Story 8 sc. 1 | The key holds every part of Story 8 sc. 1, each entry with `seedItemIds` and `testIds`; it validates against the schema | as stated | a part missing |
| T-ADKEY-02 | Unit | SYN-KEY-01 | The generation log shows the key written before the items | as stated | otherwise |
| T-ADKEY-03 | Security | FR-034, NFR-SEC-D07, Story 8 sc. 4 | The started system reads no `admin-answer-key` file; no product folder names it (the existing `answer-key-not-loaded` scan, extended) | 0 reads | any |
| T-AREP-01 | Browser | FR-036, Story 9 sc. 1 | "Access report" under Care for the compliance reviewer only; for every other seeded user, the administrator included, not shown (`navigation`) | equal | otherwise |
| T-AREP-02 | Integration + browser | FR-035, Story 9 sc. 2, SC-011 | For each period in `accessReportPeriods`: the entries shown equal the expected request ids, oldest first, page by page | equal | any difference |
| T-AREP-03 | Browser + component | Story 9 sc. 3 | A start after the end, and an empty field: words beside the period and no request sent. A period outside retention: the request is refused and the retention words show. A `bad_request` with each F-008 title maps to its words; an unknown title to the general words | as stated | entries shown, or other words |
| T-AREP-04 | Browser + security | FR-035, Story 9 sc. 4 | Each other seeded user opening `/access-report`: refused page, no call, no entry in the browser. The same user calling F-008's door directly: 403 and one queued `access.denied` event; **no F-006 log entry** (stated as not met) | as stated | an entry reached |
| T-AREP-05 | Browser | FR-035, Story 9 sc. 5 | The page's requests are only `GET /bff/v1/security/access-report` | as stated | any other call |
| T-AREP-06 | Component | A-07, Story 9 sc. 6 | No export control is rendered | none | one shown |
| T-AREP-07 | Browser | Story 9 sc. 7 | An empty period shows "No access report entries for this period." | as stated | otherwise |
| T-AREP-08 | Unit (start path) | CR-08, E-34-02 | Started with mode `sandbox` or `live` (refused) the elevation store holds 0 requests from the pack; with `simulated` it holds the pack's inputs | as stated | any pack input loaded outside simulated mode |

## Success criteria to tests

| SC | Tests |
|---|---|
| SC-001 | T-AREF-02, T-AREF-04, T-ARET-04, T-ASET-02 to T-ASET-05 (the scripted run; the AI switch and the Use target are not changeable here) |
| SC-002 | T-ARET-01, T-ARET-02, T-ARET-05 |
| SC-003 | T-AACC-01, T-AACC-03 |
| SC-004 | T-ALOG-01, T-ALOG-02 |
| SC-005 | T-AUSE-01, T-AUSE-02 |
| SC-006 | T-AMEA-01 to T-AMEA-07 |
| SC-007 | T-AUX-01, T-AUX-02 |
| SC-008 | T-ASPD-01 (quick check); the 95% run at the end-to-end pass (WVR-PERF-01): **not claimed in F-034** |
| SC-009 | T-APAK-02 |
| SC-010 | T-AACC-04 |
| SC-011 | T-AREP-01, T-AREP-02, T-AREP-04 |

## What is not tested here, and why

- **Real Dataverse security roles** (no delete on reference rows, create-only on measure results, create only on `srih_weeklyactivity` with no update and no delete): no tenant. This is a sandbox check by a person after DEC-F005-02's solution feature (P18).
- **Sending notifications under the new defaults:** F-032.
- **Names on assessments and topics** (parts of FR-003, FR-005): no door or screen shows them (F-025, F-016).
- **The spec edge case on unreadable access settings:** not met; T-ASET-11 asserts the refusal instead.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/034-administration/spec.md` | G2-approved | `b3e4a85065f0` |
| `specs/034-administration/data-model.md` | this plan stage (same change set) | hash in G3 pack §1 |
| `tests/helpers/started-system.ts` (observed only) | as merged | `60858f938926` |
| `tests/e2e/playwright.config.ts` (observed only) | as merged | `64004bce9349` |
