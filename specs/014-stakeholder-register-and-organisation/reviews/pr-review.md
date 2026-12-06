# Independent review: pr gate

Pass: 2

Blocking findings: 3

Reviewed: branch `sdd/F-014` at `5fcf903` (wip snapshot 16:43). Review prompt: `governance/prompts/reviews/E06-code-review.prompt.md` (v2.4.0).
Evidence labels: **Observed** means I read or ran it in this session. **Inferred** means I reasoned it. I could not run `vitest` (the
sandbox asked for approval), so test results below are the builder's, marked as such.

**First item (expected staleness, not a finding).** G3 is STALE only for the plan documents T002 told the implementer to change:
`plan.md`, `threat-model.md`, `test-strategy.md` and `architecture/CR-F014-01-…md` (the notes list them). `tasks.md` holds ticks only
(40 of 40 ticked, Observed by count). The person re-approves these at this gate. I relied on the G2 to G4 approval records.

## Earlier findings (pass 1)

| # | Pass 1 finding | Now |
|---|---|---|
| 1 | Build was 15 of 40 tasks | **Fixed.** 40 of 40 ticked; `apps/web/src/features/register/` now holds the list, person and organisation pages, forms, owners, tree, archive, confirm (Observed). Type check printed no errors (Observed, header only). |
| 2 | "Top organisation" read two ways | **Fixed.** G2 decision 2 (spec Terms, line 53) settles it as the highest ancestor the user may open. `register-answer-key.ts` `visibleAncestors` and `visible-organisation.ts` `visibleTop` both skip a hidden level (Observed). |
| 3 | People counts vs DEC-F014-15 | **Not fixed.** Builder kept the 6 earlier external people and 2 internal people, and the tests now allow them by name. No person has decided. See Blocking 2. |
| 4 | Count test could not fail | **Fixed.** `register-pack-items.test.ts:244-263` counts generated `accounts`, `contacts` and `INT-` rows. A generator that dropped rows would fail it. |
| W1 | Debug tests committed | **Partly fixed.** `tests/system/zz-debug-t016.test.ts` deleted; `tests/unit/zz-debug-t016.test.ts` still exists (Observed). |
| W2 | Records-mock search change outside a CR | **Not fixed.** `mocks/record-store/search.ts` unchanged since pass 1; still no F-005 confirmation. |
| W3 | Phone search passes without testing | **Fixed** by the T025 case that writes one `0000 0000` value (builder's note; not re-run). |
| W4 | Mock does not refuse internal-person writes | Still open; a person's decision (notes, "For a person" 6 in the earlier list). Not blocking. |
| W5 | Notes and G5 pack out of date | **Notes fixed** (final "How to read this change"). **G5 pack not fixed**, see Worth fixing. |
| W6 | Readability, commits | Not re-checked; unchanged in kind. |
| W7 | Traceability | **Fixed.** Builder Observed `TRACEABILITY PASSED` (not re-run by me). |
| W8 | Five checks | Builder Observed build, lint, type check, scan 6 of 6 pass. gitleaks not run (not installed). |

## Blocking

- **`specs/014-…/test-strategy.md` TS-39 (list ≤ 6 store calls) vs `implementation-notes.md` T038: the list door makes 34 store
  calls.** The approved TS-39 budget is list ≤ 6, person ≤ 8, organisation ≤ 16, and says "a budget exceeded" fails. The builder
  measured 34 on the list (Observed by the builder, `register-pages.perf.ts`); the cause is one roll-up (two reads) per
  organisation card for last contact (A-06). `npm run test:perf:register` therefore fails today, and so does the proposed CI job
  (SC-010). The builder left it as specified and failing, which is the right call, but approving would pass a requirement that is
  not met. Fix: a person decides one of the notes' options (a) batch the people read, (b) set the list budget to count the
  roll-up, (c) last contact on the list over the organisation's own people only. Then align the test, `nfr-verification-plan.md`
  and the code, and rerun.

- **`data/synthetic/seeds/sys-006.json`, `tests/unit/register-pack-items.test.ts:184-191, 204-206`: FR-029 and DEC-F014-15
  conflict and nobody has decided.** FR-029 keeps earlier features' items; DEC-F014-15 / T013 say 40 external people and no
  internal-person row of the records seed's own. The seed holds 46 external people (6 F-005 fixtures) and 2 internal-person rows.
  The tests now pass by adding "plus earlier features' rows" to the expected set, so they no longer check T013's counts. Users
  see 46 people in the register list. Two approved sources disagree, so the builder must not choose (A4 rule 4). Fix: a person
  decides: amend DEC-F014-15 and T013 to name the 8 earlier rows, or have F-005's owner remove or relabel them by CR. Then make the
  tests match that decision.

- **`npm test`: 4 F-009 failures plus `tests/integration/records-offline.test.ts` (5 tests), caused by this branch's pack
  change.** Builder Observed 639 of 643 files pass (`implementation-notes.md` T040). The F-009 byte-for-byte pack checks
  (`f009-pack` x2, `f009-every-change-kind`, `f009-joiner`) fail on GEN-009-R2, and `records-offline` fails with them because it
  runs the offline config that includes them. They passed before pack 2.6.0 (Inferred; I did not run the base branch). Merging
  leaves the suite red. Fix: F-009's owner decides how its checks follow a pack version change (CR-F014-07 covers the pins, not
  these byte checks); then update and rerun. Until then the "all five checks pass" rule in AGENTS.md is not met.

## Worth fixing

- `tests/unit/zz-debug-t016.test.ts`: still committed ("Temporary debug probe"). Delete it. Untracked `test-results/debug-t016.txt`
  and `register-duplicate-timing.json` are not git-ignored (only two `test-results` files are tracked); delete or ignore them.
- `governance/packs/014-stakeholder-register-and-organisation/G5-pack.md` (dated 5 Dec) still says **Blocked**, "14 of the 40 tasks",
  and points at the old seed stop. Regenerate it for T001 to T040 so the approver does not read stale evidence (E06 check 7).
  `implementation-notes.md` line 3 still says "Nothing was committed", and the older "How to read" sections are kept below the final one; trim them.
- `mocks/record-store/search.ts:19-20`: F-005's mock now searches four more person columns outside any CR (CR-F014-05 B covers
  `record-door-fields.ts` only). F-005's owner should confirm, or it becomes a CR.
- Decisions the builder left for G5 that the approver should read (each marked ASSUMPTION in the notes): search never returns archived
  records (needs F-005 CR or a BFF match); the tree omits archived units (`Under`); TS-24 "byte compare" is done in one run by moving
  children, not on a second seed; `endSecondaryOwner` field `owner` vs `assignmentId`; stale `If-Match` is 412 not F-013's 409; the
  confirm and archive dialog words need the RC-F014-RL reading check (a person marks it).
- `gitleaks` not run (not installed). Sandbox checks in `pipeline/proposed/F-014-handoff.md` are a person's. Mock results are not proof
  (AGENTS.md).
- Readability, as in pass 1: `register-doors.ts` and `register-items.ts` exceed RD-04's 300 lines; history is `wip` snapshots, not
  `T### [FR-###]` commits (RD-27); give the reasons in the PR.

## Checked and found sound

- **Protected files:** I found no change to `AGENTS.md`, `CLAUDE.md`, `.github/`, `.claude/`, `prompts/`, `governance/harness|standards|baseline|decisions|approvals`
  between `566ad11` and HEAD (`git diff --name-only`, Observed, empty output). The pass 1 check against the base still stands.
- **Counts on output:** the pass 1 counts (36 register organisations, 40 government people, 150 `INT-` interactions) now have a test that
  reads the generated rows (`register-pack-items.test.ts:244-263`).
- **Contract:** the notes and TS-02 count 19 operations, matching the contract; no route outside it answers.
- **Safety (builder Observed, not re-run):** `check_graph_scopes.py` and `check_residency.py` pass; no new dependency; no connector set to
  `live`; synthetic data only; no role names in register code.
- **Test honesty:** the builder reports the failures it could not fix, the T030 tests-after-code deviation and the TS-24 shortcut instead of
  hiding them. E2E 340 passed, 0 failed, 3 skipped (builder Observed).

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `prompts/independent-review.md` | working tree at `5fcf903` | not computed |
| `governance/prompts/reviews/E06-code-review.prompt.md` | 2.4.0 | not computed |
| `specs/014-stakeholder-register-and-organisation/spec.md`, `tasks.md`, `test-strategy.md`, `implementation-notes.md` | working tree at `5fcf903` | not computed |
| `tests/unit/register-pack-items.test.ts` | working tree at `5fcf903` | not computed |
| `governance/baseline/nfr-spec.md` | per manifest | not computed |
