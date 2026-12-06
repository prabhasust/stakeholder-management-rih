# Independent review: pr gate

Pass: 2

Blocking findings: 0

Scope: pass 1 findings, and what the fixes changed (`implementation-notes.md` "Pr feedback 1", `tasks.md`, `G5-pack.md`). The sandbox refused my attempts to run vitest, so test results below are **Inferred** from the notes and pack unless marked **Observed**. Observed by me this pass: `check_traceability.py --feature 028 --stage implement` ends `TRACEABILITY PASSED` ("Requirements without tests: none"); `data/synthetic/config/pack.json` still reads `packVersion 2.8.0`; `tasks.md` has one unticked task (T042).

First item (expected, not a finding): G3 is STALE for `plan.md` and `quickstart.md` (approved tasks told the implementer to edit them) and G4 is STALE for `tasks.md` (convergence tasks T037 to T042 were appended). A person re-approves these at this gate.

## Earlier findings
1. Open tasks T032, T036, T037 to T042: **fixed**, except T042 (see assumed defaults). `tasks.md` shows T037 to T041 ticked, with evidence in the notes.
2. Bundle budget (NFR-PERF-05): **fixed, Inferred**. The notes say the budget was not raised (173,532) and the Ask provider/session was split out of the first load. I could not re-run `bundle-size`.
3. Start-up and traceability: traceability **fixed (Observed)**. `start-command` is **Inferred** fixed: the last full `npm test` passed 738 of 739 files, and the one failure, `proxy-log`, passes alone.
4. Pack version and probe evidence: probe **fixed, Inferred**. The notes record `result=pass` with all doors `pass`, 88 record-door and 330 assistant-door attempts, all refused. Pack version is **not fixed but decided**: see below.

## Blocking
None.

## Assumed defaults, for the approver
| Item | State | Why not blocking |
|---|---|---|
| Pack version bump (FR-026, SYN-SEED-04, T042) | `pack.json` stays 2.8.0; T042 unticked. A step at the rebase takes the next free minor (2.10.0 if F-050 has merged first), and a person writes the GEN reviews for the two directory seeds. | The coordinator's G10 ruling in `governance/approvals/028-ask-in-plain-english/G4.yaml` defers it. The seeds are byte-identical to the reviewed generations (hashes recorded). Spec Story scenario 6 is **not met until that rebase step**, so the approver should not treat FR-026's version rule as done. |
| OI-02 (security lead confirms DEC-F019-05) | Open; `spec.md` still says "Before G4" | Confirmed by approving this gate. |

## Worth fixing
- Test evidence in the pack is partly **Inferred**. The full-suite run had failures that passed alone (`proxy-log`; 13 e2e failures in F-013 `framework-form`/`framework-list`, 52 passed on re-run). The cause is guessed as load or shared ports. Run those suites once on a quiet machine before merge. `npm run test:perf:ask` was not re-run after the last change.
- `.dependency-cruiser.cjs` rule `no-read-of-assistant-configuration` is only proposed (human-owned file). Until a person adds it, only test T-CONF-05 stops code reading `assistant/`.
- Code-owner sign-off is needed for edits to other features' files: F-010 (`Header.tsx`, `BottomBar.tsx`, `Shell.tsx`, `shell-frame.spec.ts`), F-019, F-006, F-043. The widened `specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json` was added to CR-F028-03 per the notes.
- Working tree deletes four tracked files under `test-results/` (`contrast-report-e2e-profile.json`, `debug-t016.txt`, `register-duplicate-timing.json`, `register-performance.json`). They are not part of the tasks. Restore them, or confirm they are run artefacts that should not be tracked.
- `gitleaks` and Spectral are `not run` (not installed). A person runs them.
- Mutation checks (T041) were recorded, but the pane tests were still written after their code. That breaks the test-first rule for T014 to T019 and is stated openly in the notes.
- The notes still carry superseded text about "2.9.0" for F-028 in earlier lines. The note at the top says so, which is acceptable, but a reader must follow it.
- I could not compare `features.yml` and `docs/roadmap.md` with `SDD_BASE_REF` or the base branch (the variables could not be read here). Pass 1 judged them base-branch changes; I did not change that view.

## Checked and found sound
- The question set is 79 questions, above the spec's minimums for off-topic and opinion cases. Counts are tested (pass 1; unchanged).
- Suggested-questions route: reads the setting as the signed-in user, refuses two conflicting rows, returns 503 rather than an empty list when the store is unavailable, and accepts `GET` only.
- Decline path: `declined` is a distinct outcome value, so assistant text never reaches the person and no message matching is used. It adds no `repeated_denials` alert (T-DECL-07, Inferred).
- Pane: it shows an answer only for outcome `answered` with text and at least one in-hub source link. Answer text is rendered as a plain string child. Exchanges stay in memory only, a late reply after reset is dropped, and a second question during one in flight is refused.
- Pass 2 changes (a lazy session hook, `bff-send.ts`, the `this` fix for `fetch`) are covered by new unit tests, per the notes. The import cycle that broke two dependency-cruiser tests is fixed.
- `check_traceability.py` passes (**Observed**). Human-owned governance files (`AGENTS.md`, `CLAUDE.md`, `governance/harness`, `standards`, `baseline`, `.github`, `.claude`, `policy`, `prompts`) show no change from the run's start commit (**Observed**, `git diff --stat 3f9d864 HEAD`, empty).
- No secret, non-Australian region, unregistered Graph scope or live connector setting seen in the code read.
