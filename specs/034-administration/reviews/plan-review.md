# Independent review: plan gate

Blocking findings: 11

Pass: 1. Followed `E02-architecture-plan-review` and `E03-security-threat-review`, and the plan list of `prompts/author-self-check.md`.

- `spec.md` is unchanged since G2 (`b3e4a85065f0`). `check_gate.py --feature 034 --gate G2` passed (observed, WVR-001 in force).
- The G3 pack hashes I compared match the files.
- I read the merged code the plan relies on. I ran no tests. Where a finding says what would happen at run time, it is inferred from that code.

## Blocking

- **B1. Usage data cannot match the answer key.** `data-model.md` §5 and §11; `test-strategy.md` T-AUSE-01, T-AUSE-02, T-AMEA-05; CR-12.
  - `mocks/record-store/store.ts:146-160` overwrites `createdon` and `modifiedon` on every seeded row with the start time. Every seeded capture item would count in the current week and none in the pack's two weeks.
  - The same code shifts every seeded date by (start day − T) days, not by whole weeks. A Monday `weekStart` becomes another weekday on most run days, and AI suggestion times can cross week boundaries.
  - Sign-ins and the pick-up during tests add marks to the current week.
  - SC-005, SC-006 and Story 5 cannot pass, and no CR changes the mock's seeding.
  - The same gap applies to CR-08: it does not say whether `submittedOffsetMinutes` and the answer key's `from`/`to` move with the start day.

  Fix: decide one clock rule. Either the usage seed is rebased by whole weeks and the mock keeps seeded `createdon`/`modifiedon`, or the started system takes a fixed simulation clock that the backend also uses. Put the mock change in a CR and express the key's weeks and periods in that rule.

- **B2. `admin.action` would never be sent.** `data-model.md` §8; D-02/CR-02; ADR-F034-05.
  - The planned `detail` has a `table=` key. F-008's `DETAIL_KEYS` (`packages/security-domain/src/events/security-event.ts`) does not allow it, so the event is refused. `sendEventsOf` catches the error, so the event is dropped with only a diagnostic.
  - `withChangeLogged` sends no event at all for a create or an edit. D-02 changes only `security-events.ts`, so nothing would call the new mapping. The reference doors use `withChangeLogged`.

  This breaks FR-017 and NFR-SEC-L01. Fix: drop `table=` (the event's `record.table` already carries it) or raise a CR on F-008. Add `access-logging-steps.ts` to CR-02 and say who sends the event, and when.

- **B3. An add writes two log entries, not one.** Plan P3 reuses `withChangeLogged`; D-06 item 8; contract `addManualMeasureResult`.
  - For a create, it writes one `allowed` entry with no record id, then a second naming the new id (`access-logging-steps.ts:111-148`).
  - SC-004 requires exactly one entry with the old and new values, and T-ALOG-01 fails on two.
  - `ChangeToLog` also has no `oldValue`/`newValue`, and CR-05 does not list that file.

  Fix: design the create path (for example, the backend chooses the id before logging, so one entry is enough). State which entry carries the values and the event, and list the file in CR-05.

- **B4. The AI switch bypasses the admin change rules.** Plan "Settings"; `data-model.md` §4 `ai.enabled`; CR list "reused as is".
  - F-019's door (`ai-controls-routes.ts`) logs `settings-change` with hashes only and sends `permission.change`.
  - It takes no If-Match and no Idempotency-Key.
  - A change made on the admin screen therefore breaks FR-017 (old and new values, `admin.action`) and FR-018.
  - T-ASET-10 checks neither.

  Fix: raise a CR on F-019 to meet both, or show the switch read only in F-034, or take a spec change. Add the tests.

- **B5. The CR-03 migration cannot run as designed.** `data-model.md` §2.4; ADR-F034-02; architecture S8; T-34-05.
  - The script runs as the signed-in hub administrator.
  - Step 4 needs `countRecords`, which refuses user tokens, and the administrator cannot read interactions or assessments.
  - Counting "per code" also cannot find a code that has no row, because you can only count codes you already know.
  - The G2 carry-in "migrate without loss" rests on this check.

  Fix: name the identity that does the check, and compare "records with the field set" with the sum over known codes. Or move the check to a separate step with a stated owner and identity.

- **B6. The usage-mark writer breaks constitution P6, and the plan says there is no breach.** `data-model.md` §5.2; D-04 `markWeeklyActivity`; plan "P6 service-identity uses".
  - P6 (lines 89-91) gives a service identity **create-only** rights on system-owned records.
  - The design creates and then **updates** rows (RS-23, "create or set flags").
  - No waiver is requested.

  Fix: make the marks create-only (for example one row per week, user and mark kind, with a duplicate create ignored), or raise a waiver or constitution change for a person to decide.

- **B7. Renamed and retired types and scale values do not show on records.** FR-003, FR-005; Story 1 scenario 3; Story 2 scenario 7; T-ARET-07.
  - Records keep codes, and no design element turns a code into the current name or a "Retired" mark.
  - The existing interaction page shows the raw `interactionType` and `sentiment` values (`ProvingRecordPage.tsx:62-74`).
  - No door or screen returns assessments at all, so "the two assessments still show Cooling, marked retired" cannot be observed.

  Fix: add the code-to-name resolution (which door returns it and which screen shows it). For records no screen shows yet, record the part as not met, with the carrying feature, for the approver to accept.

- **B8. Stated limits contradict each other, so valid changes would fail.** `data-model.md` §3, §4, §8.
  - `assistant.suggestedQuestions` allows 5 × 2,000 characters, but `srih_setting.value` holds 4,000.
  - A role or group description may be 4,000 characters. As JSON in `oldValue`/`newValue` (maximum 4,000) it overflows, so the log entry is refused and the change cannot be made.

  Fix: lower the limits or widen the log columns, and test the largest allowed value.

- **B9. The contract cannot express an unknown setting row.** `admin-bff.openapi.yaml` `SettingView`; `data-model.md` §3; T-ASET-09.
  - The spec edge case requires a row with an unknown key to be listed as "Cannot be read".
  - `SettingView` requires `name`, `kind`, `unit`, `limits`, `fsDefault`, `change` and `ownedBy`. A key with no definition has none of these.

  Fix: add a second shape (`key` and `state: cannot-be-read` only) with `oneOf`.

- **B10. Reading while access settings are unusable has no design, and it changes an access rule.** Plan "Access design"; T-ASET-11; spec edge case.
  - `accessOf` gives no access at all when the settings are unusable, so the new list and F-014's list door would refuse everyone.
  - The plan says F-006's repair group may read them. No CR, contract description or ADR provides this. `listAdminSettings` is declared "configuration edit" only.
  - Today the repair group opens only F-006's own access-settings route.

  Fix: have a person decide whether the repair group gets these reads, then add the CR and contract text. Otherwise record the edge case as not met.

- **B11. The FR-008 conflict is open and the interim default breaks an approved requirement.** `review/G02-FR-008-vs-F014-FR-017.md`; DEC-F034-11.
  - The interim (option A) leaves FR-008's last sentence unmet, and T-AREF-08 is skipped.
  - The conflict is correctly raised, but the tasks stage cannot place the work without an answer.

  Fix: the approver chooses at this gate. A (amend FR-008) or B (restrict and change F-014's filter).

## Worth fixing

- **`totals` class wiring.** `decideAction` refuses any record with no scope or level, and `factsOf` defaults these only for `configuration` (`record-facts.ts:41-60`). Say that `hub-totals` and `srih_measureresult` are hub-wide and general. `areas.ts` also has a fixed class list. Add both files to CR-01.
- **Access-report refusal words.** `admin-area-ui.md` §6 and `data-model.md` §10 map `not_a_date`, `from_after_to` and `outside_retention`. F-008's reply does not carry these codes: it sends `bad_request` with an English title. Map by title, or check the period in the browser.
- **Access-report refusal logging.** Story 9 scenario 4 says the refusal is logged (F-006). F-008's door only queues an `access.denied` event and writes no F-006 log entry. State this for the approver.
- **Existing environments.** The 14 new setting rows and the change of `commitment.reminders` from prose to `[7,1,0]` exist only in the generator. In a sandbox the changes would answer 404 and reminders would show "Cannot be read". Add them to the migration or name an owner. Rollback should also cover the reminder row.
- **Order of a new role.** `ReferenceValueCreate` accepts `order`, while `data-model.md` §1 says order changes only through reorder. Say what a new value gets (for example last).
- **Reorder and paging.** The reorder body needs the whole list, but the list door is paged. Say that the screen reads every page, and what happens above 200 values.
- **Reserved category names.** The two parent rows belong to no list, so the duplicate rule misses them. A new top-level category named "Organisation type" or "Organisation status" could take over that list (`parentIdsOf` matches by name). Refuse both names.
- **Unknown commitment status.** `research.md` R-09 promises a diagnostic for it, which count-only queries cannot produce without an extra total count. Add the count or drop the promise.
- **Use target below 100.** FR-025 says Use is "Met" only when N equals M. With a target below 100 (DEC-F034-09), it is met with N below M. Have the product owner confirm this wording explicitly.
- **Contract lint** (Spectral) has not run, and TS-06 is red until the first implement task. Both are stated honestly in DEC-F034-20 and DEC-F034-23.
- **Waiver WVR-PERF-01** is not recorded in `governance/decisions/` (DEC-F034-16).

## Assumed and proposed defaults for the approver

| ID | Default the approval would confirm |
|---|---|
| CR-03 / ADR-F034-02 | Two code-keyed tables and a migration (see B5, B7). Your decision as tech lead and product owner |
| DEC-F034-04, 05, 22 | Two extra setting kinds and the limits; reminders as `[7,1,0]`; channel values |
| DEC-F034-06 | Confirmations are counted by the last change of a confirmed item |
| DEC-F034-08, 09 | `overdue` counts as open; the Use target is a percentage, default 100 |
| DEC-F034-10 | Pack choices (internal-only and retired values) |
| DEC-F034-11 | Interim leaves FR-008 partly unmet (B11) |
| DEC-F034-12, 13 | Simulated elevation seed; requester and approver shown as ids |
| DEC-F034-17, 21 | 412 for a stale version; "who checked" is typed text |
| DEC-F034-07 | Open: how long usage marks and results are kept (compliance owner) |
| DEC-F034-14, 15 | Open: no feature carries the AI spend cap or the AI field-modes screen |
| R-34-01, R-34-02 | Residual risks for the compliance owner: small counts, and "N of M" in a small pilot |

## Checked and found sound

- Every FR and SC has a row in the requirement-to-design map and a named test (B1 to B10 say where the design behind a row fails).
- The constitution check lists P1 to P20. Conditions are marked as conditions, not passes (except P6, see B6).
- No new package, connector, region, licence, Graph scope, direct call or secret in the browser. Every component has an Australian processing location.
- Access settings are kept out of the catalogue and refused on the new doors for every caller.
- The hub administrator gets counts only, with no split and no id in any reply schema. The residual risks are stated.
- Reference values have no delete route.
- The access-report page adds no door or export, and the CR-08 seed is limited to simulated mode.
- The existing log export already guards against spreadsheet formulas, which covers the new value columns once they are added to it.
- Cost (a reasoned zero for run cost) and rollback are stated.
- Architecture §15 has context, container and eight text sequences with failure paths.
