# Independent review: pr gate

Pass: 2

Blocking findings: 2

Scope: E06 against `tasks.md`, `implementation-notes.md` (rounds 11 to 15, coordinator note 12 Dec) and the branch. The earlier checks relied on the G4 record; `check_gate.py --feature 015 --gate G4` reports only G3 STALE, listed first below.

**First item (expected, a person re-approves at this gate):** G3 is STALE for `data-model.md`, `plan.md`, `quickstart.md`, `research.md`, `threat-model.md`, `contracts/role-lens-answer-key.schema.json` and `contracts/role-lens-bff.openapi.yaml`. The notes list them (RS-21 to RS-31, section 28, pack 2.25.0, T002 marker). G4 is not reported stale; `tasks.md` has 48 of 48 ticked.

## Earlier findings (pass 1)
- 40 of 48 tasks not done: **fixed** (Observed: 48 ticked, 0 unticked; `services/bff/src/role-lens/`, `apps/web/src/shared/role-lens/` exist).
- Pack and answer key not built: **fixed** (Observed: `data/synthetic/answer-key/role-lens-answer-key.json`, `tests/helpers/role-lens-key.ts` exist; `tests/unit/role-lens-pack.test.ts` 21 of 21 pass, covering the FR-018 cases, the role split and the interaction count; `tests/system/role-lens-answer-key.test.ts` passes, 76 s). I did not count the seed rows myself; I relied on that test.
- `served-contracts` failing: **fixed** per notes (door and serving entry in T016); not re-run by me.
- Answer-key helper rule: **fixed** (helper exists and the key test passes).
- Worth-fixing items: draft rule reading and RS-21 id clash are now settled by DEC-F015-COORD-02 and the RS-31 rename; the "How to read this change" notes exist per round.

## Blocking
- `tests/system/role-lens-call-budget.test.ts` (confirmInteraction): 13 calls against a budget of 10 (notes, round 15 and coordinator note: FU-PERF-CONFIRM). The extra calls come from F-035's `confirmInteractionDoor`, but the plan's budget for this feature's confirm door is the approved number and the branch fails it. A test fails on the branch, and a person has to decide: re-approve the plan budget (with F-035's calls counted) or have F-035 reuse the link read. Fix: record that decision at this gate, then change the plan budget or the code to match, and make the test pass.
- `tests/integration/document-store-calls.test.ts` (33 calls against 25), and the related `relationship-budgets` and `relationship-priority` timings (notes, rounds 14 and 14b): they fail only because this feature's 77 role links on base records and people raise earlier features' counts (F-024 documents tab of PACK-PER-001, F-023 risk register, F-025 ASM-ROLES). The earlier keys were not regenerated for them, and the notes say the document test was returned to its base text and left failing. This feature's seed step breaks earlier features' tests; the spec says items earlier tests rely on must not be changed (FR-018). Fix: either move the added links to records those features do not read, or have each owning feature's key and budget re-approved with a decision recorded here. Do not leave the tests failing.

## Worth fixing
- `npm run probe` was `incomplete` (round 12, no system started) and is not shown re-run to a pass. T048 was ticked by the coordinator on the cloud gate suite; the pack should show the probe result.
- The log-writer change (DEC-F015-COORD-02): links and outcomes are no longer one change set; a lost outcome call gives `outcome_unknown`. The decision is for a person; the security lead should confirm.
- `tests/integration/role-suggestion-log-writer.test.ts` was written with the mock in the same sitting; test-first was not observed. It asserts refusals and creates, so it is a real test, but record the exception.
- Two tests got longer time limits (60 s and 30 s) to fit load; confirm this is not hiding slowness.
- gitleaks was reported 0 by the coordinator; I did not run it. The web type check failure (`ProposalPanel.tsx`) is on the base too.

## Checked and found sound
- Every pass-1 blocking item is now built and tested; the answer key is read through the helper in the seeded-record tests.
- The pack test and the key test pass in my run (Observed).
- DEC-F015-COORD-03 to 06 are narrow: only `config/role-lens-plan.json` and the answer key move; earlier items stay byte for byte (per notes).
- RS-28a is kept; a user token writing the AI Suggestion log is refused and has a test.
- No connector set to live, no new package or scope, no region change in the notes. Human-owned files: the run's diff against main shows governance and prompts changes that come from person updates; I did not find a run-made change.

## Assumed defaults for the approver
| Item | Default |
|---|---|
| Outcomes written through the log writer, not in the user's change set | Accepted by DEC-F015-COORD-02 (option B) |
| Pack version 2.25.0, architecture section 28, RS-31 | Provisional, base merge |
