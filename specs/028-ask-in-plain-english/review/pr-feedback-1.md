# pr gate feedback #1

Code gate decision 1 for F-028 (coordinator agent under DLG-001, 7 Dec 2026). PR review pass 1: 4 blocking findings. Finish the open work in this round. Decided:

1. **T037, bundle budget** (175,574 against 173,532 bytes gzip). The budget is not raised; it is F-010's approved number. Load the Ask provider, client and pane on demand, so the first load holds only the header button. Measure before and after, and record both. F-050 is fixing its own overage under the same budget. Whichever merges second must still fit, so leave no margin unused that you do not need.
2. **T038, `start-command` fr_001 and fr_002.** Run the file alone with ports 3000 and the mock ports free, and record the result (Observed). Three builders share this machine, so a busy port is likely. But if it fails alone, it is F-028's regression: fix the cause (the new seed, prompts or start parts), test-first.
3. **T039, traceability.** Make `check_traceability.py --feature 028 --stage implement` pass. Tag the tests that cover NFR-030 and NFR-034 with the exact ids the spec cites, or show in the notes why the spec's coverage row carries them elsewhere. Do not edit spec.md.
4. **T040, pack version.** This stays **deferred to the rebase**, per the convergence ruling: the coordinator merges F-050 first (2.9.0), then F-028 takes the next free version (2.10.0) at its rebase, and the coordinator drafts the GEN reviews for the product owner. This round, keep 2.8.0, and keep the seeds byte-identical: sys-001 `3f771cab8cec…` and sys-001-changes `0dcb00b6ed00…` (Observed now by the coordinator). Mark T040 "deferred to the rebase" in the notes, and do not tick it.
5. **T042 and T032, probe evidence.** Run the access probe against a started system with both plans, as F-019 does: `--record-doors <plan>` and `--assistant-door <plan>`, from `system.writeRecordDoorPlan()` and `system.writeAssistantDoorPlan()`, or the test that already does this. The `declined` outcome must count as nothing given. `assistantDoor=pass` and `recordDoors=pass` are required. Record the report paths and results.
6. **T041, mutation checks.** The pane code came before its tests, so for each pane test (T014 to T019) show one mutation that makes it fail, and record it. Never call them failing-first.
7. **T036, closing.** Re-run the full `npm test`, the three offline wrappers, build, lint, type-check, residency and graph scopes, and record them. Refresh the G5 pack.

Also:
- Add `specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json` to CR-F028-03.
- List the F-010 files changed (`Header.tsx`, `BottomBar.tsx`, `Shell.tsx`, `tests/e2e/shell-frame.spec.ts`) in the G5 pack for F-010's code owner.
- Put the proposed `.dependency-cruiser.cjs` rule in the pack for a person. Do not edit the file.
- Keep one "How to read this change" heading in implementation-notes.
- `features.yml` and `docs/roadmap.md` differ because of base merges (the F-051 entry and R-F-019). Say so in the notes. Do not edit them.

Then stop at the pr gate.
