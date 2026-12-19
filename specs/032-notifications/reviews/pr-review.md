# Independent review: pr gate

Pass: 3

Blocking findings: 1

First item (expected, not a finding): G3 is STALE for plan documents the tasks told the implementer to update (T122 to T125, T133, and the 1.9.0 contract change). G4 is STALE because `tasks.md` changed by more than ticking boxes (Phase 15, T135 to T138). A person re-approves both at this gate. I did not run the G5 check. I could not read `SDD_BASE_REF` or `SDD_BASE_BRANCH`. `git diff --stat HEAD` shows nothing under `governance/`, `.github/`, `AGENTS.md` or `CLAUDE.md`.

## Earlier findings
- Pass 2 blocking (security scan not run): **Not fixed, but now owned elsewhere.** Feedback 3 item 9 gives gitleaks to the coordinator's gate suite. The dependency scan was refused to the implementer again. T111 and T121 stay unticked. The coordinator must record both scan results before approval. I treat this as a pending gate-suite item, not a new blocking finding.
- `test-results/` restore: **Not fixed** (see Worth fixing).
- T084, T085: unchanged, open for the compliance owner and the coordinator.
- T016/T134 without an ADR: **Fixed.** `docs/adr/ADR-008-optional-text-check-on-setting-definition.md` exists with status Proposed.
- T107 weakened test: **Fixed in the way feedback 3 allows.** The "not told" assertions are kept. A test was added that the hidden user is not among the permitted viewers. The gap is recorded as OI-F032-PLANT-ACCESS.

## Blocking
- `tests/integration/document-pack.test.ts` syn_chk_02 ("every earlier pack item is as it was, in order: 2,071 items and their hashes"): **Observed failing**, run alone this session. F-032 caused it. It replaces the earlier `PLANT-ACCESS-007` item (T022), and `implementation-notes.md` ("fix verification failures") says so and leaves it open. Merging would put a failing test on the base, and a person has to decide it. Fix: the owner of that check decides. The same ruling used for `data-quality-earlier-keys.test.ts` applies, where F-032's own replaced item is named in the test and the digest is re-recorded with a comment citing F-032. Or the owner decides the plant stays as it was (see OI-F032-PLANT-ACCESS), which would also remove the difference. Until then the gate cannot honestly show a green suite.

## Worth fixing
- `test-results/interaction-store-calls.json` and `test-results/register-duplicate-timing.json` are modified in the working tree (observed with `git status` and `git diff`; the budgets and timings differ). Notes item 10 says "no `test-results/` file is changed", which is false. Feedback 3 item 10 says to restore them and commit nothing there. Fix: `git checkout -- test-results`, and correct the note.
- `tests/system/f022-store-budgets.test.ts` ("each change of a position…") fails (observed). The implementer followed feedback 3 item 4 by leaving it failing and recording OI-F032-BUDGETS: 9 requests against a budget of 6 for submit and approve, 7 for return. The cause is three reads in `positionEventRows`. The owner must rule on this before merge: accept a budget change, or a contract change so the store action works out recipients. A failing test cannot merge without that ruling.
- `tests/integration/data-quality-earlier-keys.test.ts`: the added line `type Difference ={ kind: …` has a missing space before `=`. This is a cosmetic slip. The set-aside logic meets feedback item 2: named `F032_SEEDS`, `F032_KEYS` and `F032_PLANT`, no git error caught, the base commit kept. `withoutF032Rows` matches ids by regex on any string in an element, which is wide. It is acceptable because the ids are prefixed `TEAMS-` and `FAULT-SYS-003-`.
- T084 (DSAR procedure), T085 (pictures and full e2e), and the browser and full-suite runs are the coordinator's or the compliance owner's. The full `npm test`, `npm run test:e2e` and the smoke set were not run by me or by the implementer this round.
- Other features' files changed (F-005 v1.9.0 contract, F-012 `outcome_unknown`, F-006/F-009 pack pins, `access-plants.test.ts`, `activity-pack.test.ts`, `scripts/list-routes.ts`, `directory-changes.json`). List each in the G5 pack for owner re-approval.

## Checked and found sound
- Observed: `tests/security/teams-plants.test.ts` was in my run. I saw the output only up to the document-pack and budgets results, so I do not state its result. The implementer reports it passing.
- Observed: `f022-store-budgets` passes every door except the position-change one.
- Feedback items 1, 3, 5 and 6 are in the diff: PACK_VERSION from the helper, the re-recorded fingerprints with feature comments, contract 1.9.0 across the OpenAPI file, both SPEC files and the pinning tests, and ADR-008 as Proposed.
- The mock's own copy of the settings readers (`mocks/record-store/notification-settings-copy.ts`) keeps the mock from importing `packages/access-model`, in line with R-16.
- No secrets or real data in the files I opened. No governed file changed.

## Assumed defaults for the approver
| Item | Default | Where |
|---|---|---|
| Table data class | general-personal (feedback 3 confirms) | T022 |
| Pack version | 2.33.0, record-store contract 1.9.0 | feedback 3 |
| PLANT-ACCESS-007 | tests assert "not told" plus a seed check, with OI-F032-PLANT-ACCESS open | T107 |
