# Independent review: E09 AI feature safety (plan gate)
Pass: 1
Feature: 030-one-click-briefing-pack

Blocking findings: 0

Run by an independent reviewer subagent (read-only) during plan revise 1, as the coordinator's ruling 7 (DLG-001) required. Evidence is **Observed** (read) unless marked. G02-A, DEC-F030-13, DEC-F030-04 and OI-F030-03 were not re-raised.

## Blocking
- None.

## Worth fixing (and what the author did)
1. `data-model.md` §7 check 4 and §11 against `test-strategy.md` T-AI-05: "no entry of any kind" holding an N1-failing id contradicts the `denied` and `withheld` entries, which hold the failing line's source ids. **Fixed in this revise** (data-model §11 and T-AI-05).
2. `research.md` R-03 said citations "1 to 20". **Fixed**: 1 to 10 (DEC-F030-17).
3. NFR-AI-02, -03, -04 (no web search), -07 and -09 have no verification row in `nfr-verification-plan.md`. **Fixed**: rows added.
4. T-AI-11 (simulated injection) is early warning only; T-HAND-02 is the proof. **Fixed**: T-AI-11 relabelled, T-HAND-02 named a sandbox entry criterion.
5. No test of the instruction file's content, and "0 to 5 insights" against "at most 8 lines". **Fixed**: clause test added (T-AI-12); the two limits stated together (at most 8 lines, of which at most 5 insights).
6. Line text beyond its citations is not screened (residual risk R-30-01). **Recorded** as a question for the security lead at G3: the person's confirm is the only control on text.

## Checked and found sound
- Input filtering and what crosses to SYS-009: ids only, class `general`, status rating never sent.
- Output handling: projection, text-only rendering, no tools.
- Every citation re-checked as the user; one failure drops the whole line.
- Human oversight: every AI line confirmed or removed before review; export accepts only digest-matched confirmed text; download is the only way out.
- Labelling, role limits, cost cap precondition, failure paths, Australia and approvals honestly stated, logging holds no AI text.

Verdict (E09 form): Ready for human decision; G02-A and the other owner items still gate approval.
