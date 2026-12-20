# Independent review: pr gate

Pass: 13

Blocking findings: 0

Gate state: I did not run the G5 check (the gate under review). Expected for the person to re-approve: G3 STALE for plan documents the tasks told the run to update, and G4 STALE because `tasks.md` changed in earlier rounds. Observed by me this pass: `npx vitest run tests/unit/briefings` (16 files, 145 tests, all pass, including the new `line-wording.test.ts`). Build, lint, type check, scan, full suite and browser specs: **not run** by me (the notes record lint, type-check and the briefing browser specs passing; I did not observe them).

## Earlier findings (pass 12)
| Finding | Status |
|---|---|
| Worth fixing 1: round 15 work not committed | Round 15 is committed (b30b4bc3 and earlier). Round 16 work is now uncommitted (Worth fixing 1 below). |
| Worth fixing 2: `test-results/` and `replies.json` modified by runs | **Not fixed**, and worse (Worth fixing 1 below). |
| Worth fixing 3 to 6 | Carried; not re-raised. |

## Round 16 (pr-feedback-15): the three rulings
- Ruling 1 (font): `briefings.css` no longer sets `font-family` on `.briefing-title` or `.briefing-subject`; no serif left in the file; no new token. Matches the ruling.
- Ruling 2 (dates): `line-templates.ts` has `dateOnly` (first 10 characters). Applied to POSITION approvedOn, COMMITMENT and POINT-OVERDUE due date, POINT-REVIEW review date, POINT-STATUS assessedOn. The ruling said to pass the date at `linked-records.ts` line 42; the run did it inside the templates instead, which covers every caller and is stated in the notes. Same result, not a defect.
- Ruling 3 (full stops): `closed` helper added, used by every template that ends with a value. Recorded values are not changed. `replies.json` shows the two ".." lines now ending in one ".".
- Tests: `tests/unit/briefings/line-wording.test.ts` asserts a real outcome in each case (date part with a time-bearing input, no "..", a stop added when missing, "?" and "!" left alone, CSS rule lines carry no font-family and no "serif"). Each would fail without the fix. Notes record 7 of 8 failing before the change.

## Blocking
None.

## Worth fixing
1. The working tree is not clean for commit. Seven tracked files under `test-results/` are deleted (`contrast-report-e2e-profile.json`, `contrast-report.json`, `debug-t016.txt`, `register-performance.json`, `themed-performance.json`), two more are modified (`interaction-store-calls.json`, `register-duplicate-timing.json`), and `test-results/briefing-pictures/` is untracked. The feedback said not to commit the pictures, to remove that folder and to restore deleted tracked files. The notes admit it was not done. Fix: `git restore test-results` and remove `test-results/briefing-pictures` before committing; commit only the CSS, `line-templates.ts`, the new test, `replies.json` and the notes.
2. `tests/fixtures/briefing-web/replies.json` is regenerated on each run (a new `packId` each time). This round the change is wanted (the two ".." lines), but `packId` churn is noise in the diff. Carried.
3. `line-templates.ts` `dateOnly` for a value that is not a date (for example a missing one) gives the first 10 characters of whatever `fitted` returns. Same behaviour as before for `assessedOn`; not new. Advisory only.
4. `linked-records.ts` line 63 still passes `String(row.dueDate)` whole into the commitment table row. The ruling covers lines, so this is out of scope; if a due date can hold a time, the table shows it. Check at the next round if the owner sees it.
5. Carried from earlier passes: `risk-answer-key.json` set aside on an assumption; plan documents not reworded for the volume change; `not-a-list` markers; OI-F030-AI-WORDS; DEC-F030-19 caps; two unit tests (`directory-labels`, `identity-answer-key`) time out at 5,000 ms alone on this machine, and neither touches F-030.

## Checked and found sound
- Change is limited to the three rulings: one CSS file, one source file, one new test, the fixture and the notes. `tasks.md` is not edited. No change to `.github/`, `AGENTS.md`, `CLAUDE.md`, `governance/` or `packages/`.
- No secret, real data, region or connector-mode change; test values are short fake strings (a spot read of the new test found none next to words such as key or secret).
- Wording of templates: KC-PERSON, RISK and INTERACTION now put the closing stop after the value group and keep the "Roles:" and "People:" parts; checked by reading and by the passing briefing tests.
- Pictures: I did not view them; the notes say they were checked by eye (not observed by me).

## Assumed defaults for the approver
| Item | Default taken |
|---|---|
| Dates handled in the templates, not at each call site | Same output as the ruling; one place to change |
| `risk-answer-key.json` is F-030's own change (rows 30001, 30002) | set aside from fr_026 byte check; ruling B still compares |
| DEC-F030-19 caps | interim caps kept, owner decision open |
| Page follows position | on, by the owner's ruling of 18 Dec 2026 |
| Role-lens markers | `not-a-list` / `no-six-type-records`, owner to confirm |
