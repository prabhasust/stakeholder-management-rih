# pr gate feedback #6

Code gate decision for F-016, pr review pass 5, coordinator agent (claude-coordinator), product owner delegate under DLG-001, 8 Dec 2026. **Not approved, one blocking item.** This round finishes the screens; the code is otherwise accepted.

## Done by the coordinator before this round (do not redo)
- `6f62b16`: committed the round 4 edits and `evidence/` that were left uncommitted.
- `bf20aee`: merged the base (DEC-F016-CR10, DEC-F042-OI01, F-051 replanning, constitution 1.5.0). No conflicts.
- **Secret scan:** gitleaks 8.30.1 with `.gitleaks.toml`, `--log-opts="chore/sdd-factory-setup..HEAD"`: 91 commits, no leaks found. Observed 10:20 local, at `bf20aee`. Record it in the G5 pack as "Observed by the coordinator", with the commit and time.

## Blocking: P21 applies to F-016 (constitution 1.5.0 names it), so fix the screens, then show them
Match `design/design-system.md` §12.1 and §12.4 on every screen F-016 adds or changes.

**Fix these four differences:**
1. **History tab.** The person and organisation pages get an "Interactions" tab holding the history, and the history comes out from under "Summary". The selected tab is a mint pill with a deep green underline, as §12.1 says.
2. **Summary.** Show a two-line summary on each timeline entry, not one behind "Show summary".
3. **Timeline node.** Each node is the interaction type's icon (meeting, email, and so on), not a plain dot.
4. **Logging.** Offer it once on each page: the amber "Log interaction" primary action in the record header. Remove the history's own "Log an interaction" and "Log one". The empty history says there are no interactions yet.

**Then take pictures of the started system** (`npm run start:local`, simulated mode) of every F-016 screen:
- the person and organisation history, with an entry selected and the "Selected interaction" panel;
- the interaction page;
- the log form and the edit form, with an error state;
- the source panel;
- the removed list;
- `/interactions`.

Each at 1440×900 and 390×844, in light. The person history and the interaction page also in dark and contrast. Include the empty, no-match and refused or error states where the screen has them.

**Compare each picture with §12.1 and §12.4.** Fix every difference you can. List any you keep, with the reason, in a short table in G5 pack section 2, and update gap 9. A difference is never kept by moving the check to another size, theme or state. Add a browser check for each of the four fixes.

## Decided (DLG-001)
- **"Last contact: None yet" beside confirmed meetings:** fix it on the person page in this round.
  - Take the latest confirmed interaction date from the history the page already reads, so there is no new store call and the count covers only interactions the user may open.
  - Remove the false comment in `PersonRecordPage.tsx`.
  - Correct the pack, notes and release note: the cause is F-050's card view (`register-views.ts:174` always sends null), not F-014.
  - Record the register card's empty value as a follow-up change request against F-050's card door; do not change F-050's door here.
- **`access-probe-records.test.ts` limit 240 s to 600 s:** accepted, because the file takes 381 s alone. Record it in pack gap 7, with splitting the file as a follow-up at the WVR-PERF-01 pass.
- **Q6 (Relationship Owner updates interactions of stakeholders they own as well as their own):** confirmed. It is FS 2.2's "Owned stakeholders" read as written.
- **Q1 to Q5, DEC-F016-07, DEC-F016-09, DEC-F016-12 and the build defaults** in the review's table: accepted as built.
- **Before sandbox, not this round:** list both items as open before sandbox in the pack, each with its owner:
  - connector nulls in unsecured columns (F-005, gap 5);
  - `source-check.ts` reporting a throttled or unavailable store as `denied` (a change request to F-019).

## Pack (G5)
- Correct the pass numbering, so that pass 4 and this pass 5 are both shown.
- Cite DEC-F016-CR10, and add its condition 3 (answer time and source reads) to section 4.
- Update the "How to read this change" note.
- Commit every edit and every picture, one task per commit. Leave no tracked `test-results/` file deleted.

## Tests (WVR-E2E-01: this is the G5 round)
- Run `npx vitest run --changed chore/sdd-factory-setup`, F-016's own browser specs and the 7-spec smoke set.
- Run the full `npm test` once, after the last code change, with `--maxWorkers=3`.
- Run the access tests in full only if access code changes.
- F-016 changes no shared shell, theme, framework or access model, so there is no full browser suite.
- A test that times out under load and passes when re-run alone counts as passed (DEC-TEST-LOAD-01) if listed in the pack.
