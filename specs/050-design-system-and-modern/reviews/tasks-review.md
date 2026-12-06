# Independent review: tasks gate

Pass: 2
Blocking findings: 0

Reviewed `tasks.md` (revision 2, 40 tasks, **Observed**: 40 task lines), `analysis.md`, `review/moved-to-F-051.md` and the `spec.md` coverage-table edit, against `E05-test-adequacy-review.prompt.md` and `prompts/author-self-check.md`. Pass 1 reviewed the 68-task revision; `tasks.md` was rewritten since, so the changed text was re-read in full.

Gate checks (**Observed**, run this pass; G4 not run, it is the gate under review):
- `check_gate.py --gate G3` → FAILED: `G2: STALE — spec.md changed after approval`. The run caused this: the tasks stage edited the coverage table of `spec.md` as tasks feedback 1 told it to. I diffed it and only the header sentence and the status column of coverage rows changed; no FR, NFR, SC or story text changed. This is the stale approval `tasks.md` and `analysis.md` C18 already declare. A person re-approves G2 together with G4. Listed here as the first item, as the stale rule asks.
- `check_traceability.py --feature 050 --stage tasks` → TRACEABILITY FAILED, "Requirements without tasks" = FR-021, FR-029 to FR-041, FR-044 and the baseline ids that serve them (BRU-012, BRU-014, FS-ACC-02, FS-COM-03, FS-COM-05, FS-NOT-01, FS-RPT-06, FS-RSK-01, FS-SOC-01 to -06, NFR-PRV-04, NFR-UX-06). Every one is on the carried-to-F-051 list in `moved-to-F-051.md`. FR-020 is not in the script's list, but `tasks.md` Coverage also marks it carried (the script finds it in a T017 trace line only through the shell wording, so check that it is not a false cover). "Tasks without trace IDs: none"; "IDs in tasks not in spec: none".

## Earlier findings (pass 1)
| Finding | Status |
|---|---|
| P7 display test (strip never "General" for unreadable sensitivity) | Fixed: T014 asserts it |
| route-decision.ts change only if needed | Fixed: T032 |
| Token-use report mode vs "fails lint" | Fixed in wording (but see worth-fixing 2: the task number is wrong) |
| CR-driven reply-shape class | Fixed: rules, T015, T036 |
| Risk allow-list for "rating" | Moved with the risk screens to F-051; F-050 has no risk screen. Fixed for this feature |
| T003 weak first failing run | Fixed: "0 files written, expected screens × 3" |
| Settings copy never holds `trustStrip` passes from the start (was T008, now T006 Part B) | **Not fixed**: see worth-fixing 3 |
| Position-record header facts undefined (analysis C4) | Moved to F-051 |
| C16 commit `tasks.md` before G4 | Still open (process): the working tree has uncommitted changes and the new `moved-to-F-051.md` is untracked |

## Blocking
None.

## Worth fixing
1. **Scope decision for the approver.** Approving G4 drops 18 whole requirement ids approved at G2 and planned at G3 (FR-020, FR-021, FR-029 to FR-041, FR-044, SC-010, SC-011, plus parts of FR-007, FR-019, FR-049) from F-050. The split was decided in `review/tasks-feedback-1.md` by the coordinator agent under the 40-task cap. F-051 is not in `features.yml` or `docs/roadmap.md` (**Observed**: no match), and no `specs/051-*` folder exists, so until the product owner adds it these requirements have no owning feature. This is not blocking because `tasks.md`, `analysis.md` and the spec table all say so and nothing is silently lost, but the person must knowingly accept it. Fix: approver confirms the split, and adds F-051 to the roadmap before or with G4.
2. tasks.md rules (line 74), T009 and `analysis.md` C1 say the token-use check turns to fail mode in **T036**, but T035 does it and the Dependencies section calls T035 "the last change to application code"; T036 is regression only. An implementer following the rules would find nothing to do in T036, or would change application code after the regression run. Fix: say T035 in the rules, T009 and analysis C1.
3. tasks.md T006 Part B, last clause ("`trustStrip` is never in the settings copy… the web settings type has no such property") then "All fail now": that clause passes from the start (nothing reads `trustStrip` in the web app yet). Plant a settings object holding `trustStrip` in the test and show it is refused, or say that clause passes from the start. Not fixed from pass 1.
4. tasks.md T034 vs T035: the after-screenshots (G3 condition 7, SC-014) are taken in T034, then T035 fixes accessibility, brand-switch and token-use findings "in the component" and can change CSS. The G5 evidence would then not show the final build. Fix: in T035, rerun T034's after run and pattern run when any CSS changed (or order T035 before T034).
5. tasks.md T031 is tagged `[US7]`, and the style guide tasks sit under "Phase 8"; US7 now means only the adoption guide, which moved. Re-tag as a F-050 style-guide task so the story map stays honest.
6. tasks.md T003 mixes the test and the list it tests (the list module is built in the same task). The recorded first failure is now a count, which is acceptable; just keep the list file in a separate commit from the spec, as the "two commits" rule says.
7. `analysis.md` C3, C11 to C14, C18 stay open for the spec owner (wording only); none changes what gets built.

## Checked and found sound
- 40 tasks, at the cap (**Observed**). Every kept requirement has a test task before its build task; the Coverage table agrees with the script output apart from the carried list.
- Access rules have both grant and refusal: T013 adds card, strip, preview card and style-guide route to `ring-fencing-surfaces.ts` with a grant and a refusal per seeded user, and covers sameness of the 404, the 503 when the log is down, 429 with Retry-After, request id, and the 3-store-call limit. P7 fail-closed display is in T014.
- All seven G3 conditions are mapped in the table at the top, including the word-boundary test with both "network" (refused) and "networking" (accepted), the 100-card reply-size test, and colour values gated by the contrast report before component tokens and screenshots.
- Guard scans plant a bad example so they are seen to fail first (T004, T006 token-use, T031 build-state scan). Pack and answer key are synthetic only, with a scan that no service imports the answer key.
- No task writes a human-owned file. CI goes to `pipeline/proposed/` (T038). Other features' contract edits are limited to the approved CR-F050-01 to -03. `package.json` changes are scripts only and T004 enforces it.
- E05 check 5 (connector fault tests) is justifiably not applicable: no connector or mock is added (`connector-impact.md`). E05 check 7: T038 lists what a person runs in sandbox mode, and Spectral stays Open for the tech lead.
- Moved work was copied whole to `moved-to-F-051.md` (12 task lines plus the id table), so nothing was dropped silently, and none of F-050's kept tasks depends on a moved one (T022 and T024 take assistant and conversation data by props).

## Assumed defaults for the approver
None. No new `(assumed - pending review)` answers; OI-F050-01 to -08 stay open and are carried by T038.
