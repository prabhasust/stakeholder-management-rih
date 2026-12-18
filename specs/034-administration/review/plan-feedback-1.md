# plan gate feedback #1

Plan gate decision for F-034, pass 1 review, product owner (also security lead under WVR-001), 8 Dec 2026. **Not approved.** Revise the plan for every item below, then return to this gate. Each choice is the more restrictive or least intrusive one.

## Product owner decisions
- **B11, FR-008 against F-014 FR-017: option B.** `includeRetired=true` is for the hub administrator only; other users get 403. F-014's register filter offers retired roles from the roles already shown on the listed records (`roles-seen.ts`), not from the full list. Raise the CR on F-014 (its code owner reviews it). Un-skip T-AREF-08. FR-008 stays as approved.
- **B4, AI switch: read-only in F-034.** The admin screen shows the AI switch's state and links to F-019's own control; it does not change it. No CR on F-019. Add a test that the admin area offers no way to change it.
- **B10, reading while access settings are unusable: no new access.** The repair group does not get these reads. Record the spec edge case as **not met** in the plan and the G3 pack, with the reason (it would widen an access rule). The admin doors refuse while the settings are unusable; say so.
- **B6, usage marks (constitution P6): create-only, no waiver.** One row per week, user and mark kind; a duplicate create is ignored. No update by the service identity.

## Other blocking findings
- **B1, one clock rule:** the usage seed is rebased by **whole weeks**, and the records mock keeps seeded `createdon` and `modifiedon`. Put the mock change in a CR. Express the answer key's weeks and periods, and CR-08's `submittedOffsetMinutes`, `from` and `to`, in that rule. Test marks written during a run are kept out of the pack's weeks.
- **B2, `admin.action`:** drop `table=` from `detail` (the event's `record.table` carries it). Add `access-logging-steps.ts` to CR-02, and say who sends the event and when, for creates and edits too.
- **B3, one log entry per add:** the backend chooses the id before logging, so one entry names the new record with its old and new values and carries the event. List `ChangeToLog` (with `oldValue` and `newValue`) in CR-05.
- **B5, migration check:** the "nothing lost" check is a **count-only query** by the listed service identity (allowed by P6, count only, no content), run as a separate step with a named owner. Compare "records with the field set" with the sum over known codes, so a code with no row is found.
- **B7, renamed and retired values on records:** add the code-to-name resolution: which door returns the current name and "Retired", and which screen shows it. For records no screen shows yet (assessments), record that part as not met with the carrying feature.
- **B8, limits:** lower the limits so the largest allowed value fits both `srih_setting.value` and the log's `oldValue` and `newValue`, and test the largest value.
- **B9, unknown setting row:** add a second shape (`key` and `state: cannot-be-read`) with `oneOf`.

## Worth fixing (all accepted)
- `hub-totals` and `srih_measureresult` are hub-wide and General; add `record-facts.ts` and `areas.ts` to CR-01.
- Access-report refusals: check the period in the browser before asking, and map F-008's `bad_request` by title as a fallback.
- Say plainly that F-008's access-report refusal queues an `access.denied` event and writes no F-006 log entry.
- Existing environments: add the 14 new setting rows and the reminder change to the migration; rollback covers the reminder row.
- A new role value goes last in order.
- Reorder: the screen reads every page; refuse reorder above 200 values with a clear message.
- Refuse the reserved category names "Organisation type" and "Organisation status".
- Unknown commitment status: drop the diagnostic promise (count-only queries cannot give it).
- Run contract lint before returning; WVR-PERF-01 is an owner decision of 7 Dec 2026, record pending.

## Defaults
- **Use target (DEC-F034-09, FR-025): stays at 100%** until the product owner sets a lower target in writing, so "Met" still means N equals M.
- CR-03 / ADR-F034-02 (two code-keyed tables and a migration), DEC-F034-04, -05, -06, -08, -10, -12, -13, -17, -21, -22: accepted.
- DEC-F034-11: replaced by option B above.
- Open for the owner: DEC-F034-07 (how long usage marks and results are kept, compliance owner); DEC-F034-14 and -15 (no feature carries the AI spend cap or the AI field-modes screen); residual risks R-34-01 and R-34-02 (compliance owner).
