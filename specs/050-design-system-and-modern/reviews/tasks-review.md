# Independent review: tasks gate

Pass: 1
Blocking findings: 0

Reviewed `tasks.md` (hash `95eb92c4e045`, matches `analysis.md`) and `analysis.md` against `E05-test-adequacy-review.prompt.md` and `prompts/author-self-check.md` (Tasks and analyze). The G3 gate check passed (**Observed**: `check_gate.py --gate G3` → GATE CHECK PASSED); I relied on that record. I did not run the G4 check, since G4 is the gate under review.

## Blocking
None.

## Worth fixing
- tasks.md T024 (line 149) vs spec FR-029 / FR-033 and `design-system-ui.md` UI-50, UI-54: the word scan bans "score", "grade" and "rating" in `design-messages.ts`, but a risk header and the risk matrix must say "rating" for a **risk**. A scan cannot tell "about a person" from "about a risk", so the implementer will have to loosen the test or the words. Fix: give T024 an allow-list of risk-rating message ids and scan every other string for the banned words (analysis C5).
- tasks.md T016 and T018 (lines 130-131): no test covers constitution P7 for display. A record whose sensitivity is unreadable, or reported at the most restrictive level, must show the Ministerial – restricted badge and never "General". The access decision already fails closed in F-006, so this is a display and test gap, not a breach. Fix: add that assertion to T016 (backend) and T018 (strip) (analysis C6).
- tasks.md T053 (line 243) lists `apps/web/src/shared/shell/route-decision.ts`, but `plan.md` says the style guide reuses F-010's route decision and lists only `style-guide-route.ts`. Changing F-010's route code touches what a user may reach. Fix: say in T053 that the file changes only if a new registered route cannot be added otherwise. Record any change in `implementation-notes.md` and rerun F-010's route tests unchanged (analysis C7).
- tasks.md lines 59-60 vs T012 (line 102) and T061: the rule says a task that adds a literal fails lint, but the token-use check runs in report mode until T061. Reword to "from T061; until then each build task shows 0 findings for its own files" (analysis C1).
- tasks.md T019 (line 132) vs T060 (line 261): a whole-reply assertion changed to include `trust` is called a "locator change", but T060 treats any non-locator change as a finding. Add a third class, "CR-driven reply-shape change", that T060 lists separately (analysis C2).
- tasks.md T008 (line 98): the part asserting the web settings copy never holds `trustStrip` passes from the start, so it is not seen to fail first. Plant a bad settings object in the test, as T005 and T007 do, or drop the claim that all of T008 fails now.
- tasks.md T003 (line 84) and T014 (line 116): their first failing runs are weak evidence (an empty list, missing cases). Record the first failure as the missing screenshot files (count 0 ≠ screens × 3), as analysis C10 says.
- analysis.md C4: the header facts for a *position* record are undefined in FR-029. Carry this to the implementer as a note, or raise it to the spec owner.
- analysis.md C3, C11-C14, C16: spec wording and process items for the spec owner. C16: commit `tasks.md` before G4 is approved. None changes what is built.

## Checked and found sound
- Every requirement has a test task before its build task. The `traceability --stage tasks` result in `analysis.md` reports 81 of 81 covered and none missing (**Inferred** from the report; I did not rerun it). The Coverage table agrees with it, and the task order follows the Dependencies section.
- Test tasks state observable outcomes (replies, refusals, computed values, counts against the answer key), not "the function exists". Guard scans plant one bad example so they are seen to fail first (T005, T007, T051, T062).
- Access rules have both grant and refusal: T017 adds card, strip, preview, drawer and style-guide route to the ring-fencing surfaces with one grant and one refusal per seeded user. It also covers 404 sameness, the access-log 503, rate limit and request id. T008 covers the ring-fence-code refusal as a whole word (G3 condition 1) and the "networking" substring case.
- All seven G3 conditions are mapped to tasks (lines 14-22). Colour proposals are gated by the contrast report (T009 before T010, before screenshots).
- Tests use the answer key and the synthetic pack only. T005 and T014 guard against the answer key leaking into services, and T014 checks the invented-name screening.
- No task writes a human-owned file. The CI workflow goes under `pipeline/proposed/` (T064). Edits to other features' contract files are covered by approved CR-F050-01 to -03 and listed for re-approval. `package.json` changes are limited to scripts, and T005 enforces it.
- Connector and mock rows are justifiably not applicable, and no connector is set to live (T052 only refuses live). T065 lists what a person must run in sandbox mode (E05 check 7). Spectral stays Open for the tech lead (G3 condition 5).
- Threat IDs T-01 to T-16 each have a task, including T-09 through T014's name screening.

## Assumed defaults for the approver
None. The tasks carry no new `(assumed - pending review)` answers. OI-F050-01 to -08 stay open as listed in the G3 notes and are carried by T065.
