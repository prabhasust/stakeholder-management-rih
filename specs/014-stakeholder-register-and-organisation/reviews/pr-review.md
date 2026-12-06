# Independent review: pr gate

Pass: 3

Blocking findings: 2

Reviewed: branch `sdd/F-014` at `43ed944` (wip snapshot 17:13), against pass 2 (`5fcf903`) and `review/pr-feedback-1.md`. Review prompt: `governance/prompts/reviews/E06-code-review.prompt.md` (v2.4.0).
Evidence labels: **Observed** means I read it in this session. **Inferred** means I reasoned it. I could not run `vitest`, `npm` or the perf test (the sandbox refused them), so every test result below is the builder's, from the stop note and `implementation-notes.md`, and is marked so.

**First item (expected staleness, not a finding).** `check_gate.py --gate G4` reports G3 STALE for `plan.md` and `threat-model.md` (Observed). These are plan documents T002 told the implementer to change. The person re-approves them at this gate. I relied on the G2 to G4 records and ran no check for G5.

## Earlier findings (pass 2)

| # | Pass 2 finding | Now |
|---|---|---|
| B1 | TS-39 list door makes 34 store calls (budget 6) | **Not fixed.** Down to 22 (builder Observed, stop note). Person 7 and organisation 9 are inside budget. The builder stopped with a G01 note, as `pr-feedback-1.md` item 1 told it to. See Blocking 1. |
| B2 | FR-029 vs DEC-F014-15 | **Partly fixed.** The test now asserts exact sets (40 ids `PACK-PER-3001`..`3040`, 6 named F-005 ids, 2 named internal rows) (Observed, `register-pack-items.test.ts:184-206`). The required record that DEC-F014-15 is amended is **not** in the notes. See Worth fixing 1. |
| B3 | F-009 byte checks and `records-offline` fail | **Not fixed.** The change records are at 2.6.0 / GEN-009-R2 (Observed in `sys-001-changes.json`), but `f009-pack` (2), `f009-every-change-kind`, `f009-joiner` and `records-offline` still fail (builder). See Blocking 2. |
| W1 | `tests/unit/zz-debug-t016.test.ts` committed | **Not fixed** (Observed: file exists). |
| W2 | Records-mock search change outside a CR | Not fixed; unchanged. |
| W5 | G5 pack stale | **Not fixed.** `governance/packs/014-…/G5-pack.md` still says Blocked, "14 of the 40 tasks", "Nothing is committed" (Observed). |
| W6, W8 | Readability, commits, gitleaks | Unchanged. |

## Blocking

- **`specs/014-…/test-strategy.md` TS-39 (list ≤ 6 store calls); `services/bff/src/register/stakeholder-cards.ts` `rollUpsOf`; `governance/stops/2026-12-06-014-pr-list-budget-needs-contract.md`: the list door still makes 22 store calls.** The approved budget is 6 and says "a budget exceeded" fails. The batching in `rollUpsOf` is sound (one `whereIn` person read for all cards; same people as `rollUpOf`; `register-card-batching.test.ts` would fail on one read per card), but `listUnder` still runs once per organisation card (CON-08 takes one id), and the page, settings and hierarchy reads add more. `npm run test:perf:register` and the proposed CI job (SC-010) fail today. The builder correctly did not loosen the budget or change what "last contact" means, and the stop note names the contract gap. Approving as it stands passes a requirement that is not met. Fix: a person decides one of the stop note's options: (1) a multi-id `listUnder` in CON-08 with an ADR and G3 change request (the builder doubts 6 is reachable even then), (2) re-set the list budget from a measured minimum by G3 change request to TS-39, `nfr-verification-plan.md` and the plan, or (3) drop the list card's roll-up last contact (changes A-06, product owner). Then align test, plan and code. Untracked stop note and `test-results/register-performance.json` are uncommitted.

- **`data/synthetic/seeds/sys-001-changes.json` and related files; `tests/unit/f009-pack.test.ts`, `tests/integration/f009-every-change-kind.test.ts`, `f009-joiner.test.ts`, `records-offline.test.ts`: `pr-feedback-1.md` item 3 was not finished, and the suite is red.** The feedback told the builder to regenerate the F-009 files at 2.6.0, record the sha256 of the new files, confirm the 14 changes (same ids and kinds) are unchanged, and name the tests that fail only because GEN-009-R2 is unreviewed, with every other F-009 test passing. The files are regenerated (Observed: 14 changes `CHG-SIM-001`..`014`, `packVersion` 2.6.0, `reviewRecordId` GEN-009-R2). But: (a) no sha256 and no "14 unchanged" statement is in the notes (Observed by grep); (b) the notes say the two `f009-pack` byte checks fail because the check builds without the generation log, so `data/synthetic/config/directory-changes.json` keeps `reviewRecordId` GEN-009-R1 (notes lines 101-104). That is a test or config mismatch, not only "review pending", so it is not covered by the expectation in the feedback; (c) `f009-joiner` JNR-02 also depends on GEN-012, whose review file does not exist (notes line 102); (d) `records-offline` fails with a 25.7 s `listRecords` timeout that is not diagnosed ("probably load", Inferred by the builder). The branch cannot merge green and AGENTS.md's "run all five before done" is not met. Fix: a person (F-009 owner / product owner) decides whether to move `reviewRecordId` to GEN-009-R2 in the config or have the check use the committed log, and records GEN-009-R2 and GEN-012 reviews (human-owned paths). The builder then adds the sha256 and unchanged-content note, lists which failures wait only on those records, and shows `records-offline` passing or diagnosed.

## Worth fixing

1. `implementation-notes.md` (feature folder, around line 339): feedback item 2 asked for a recorded amendment of DEC-F014-15 naming the 40 F-014 people plus the 6 F-005 and 2 internal rows by id. The notes still call it an open ASSUMPTION for the product owner. Add the amendment. The test is now exact, so the code is right.
2. Feedback item 4 (build, graph-scopes, residency, full `npm test` after the batching change) is **not run** in this session, per the stop note; only type check and lint pass (builder Observed). The earlier green evidence (build, 639 of 643 files) predates `stakeholder-cards.ts`. Rerun before approving.
3. `tests/unit/zz-debug-t016.test.ts`: still a "Temporary debug probe". Delete it. Add the untracked `test-results/` files to `.gitignore` or delete them; the stop note says the perf run also modified tracked `test-results/.last-run.json` and `contrast-report-e2e-profile.json` (restore with `git checkout -- test-results/`).
4. `governance/packs/014-…/G5-pack.md`: regenerate for T001 to T040 with the current failures. A person reading it today sees "Blocked, 14 of 40, nothing committed".
5. Root `implementation-notes.md` (not the feature folder) received an "F-014 verification failure triage" section. Check it is meant to be there; the feature's notes are the F-014 record.
6. `mocks/record-store/search.ts:19-20`: still four more person search columns outside a CR (F-005's owner to confirm).
7. Pass 2's list of decisions left to the approver stands (search and archived records, tree omits archived units, TS-24 shortcut, `endSecondaryOwner` field, 412 vs 409, dialog word check RC-F014-RL).
8. Readability: `register-doors.ts` and `register-items.ts` over RD-04's 300 lines; history is `wip` snapshots, not `T### [FR-###]` commits (RD-27). `gitleaks` not installed, not run.

## Checked and found sound

- **Batching change (Observed by reading).** `rollUpsOf` keeps A-06: own people plus visible units' people, `rollUpPeople` cap of 300 per organisation, reads go through the caller's reader (so ring-fence filtering of units and people still applies). `register-card-batching.test.ts` asserts a single person read over the six ids and the last-contact value including a unit's person; both would fail under the old per-card code.
- **Pack people sets.** `register-pack-items.test.ts` now asserts exact sets, not "plus earlier rows". No F-005 row was removed or relabelled.
- **Protected files.** `git diff --name-only 566ad11 HEAD` over `AGENTS.md`, `CLAUDE.md`, `.github`, `.claude`, `prompts`, `governance/harness|standards|baseline|approvals|decisions` is empty (Observed). The builder did not write the GEN-009-R2 review file (`governance/approvals/009…/` holds only R1, G2 to G5).
- **Honesty.** The builder stopped at the contract gap rather than loosening the budget, and reported what it did not run.
- **Scope.** No new dependency, no connector set to live, synthetic data only (builder; not re-run).

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `prompts/independent-review.md` | working tree at `43ed944` | not computed |
| `governance/prompts/reviews/E06-code-review.prompt.md` | 2.4.0 | not computed |
| `specs/014-stakeholder-register-and-organisation/review/pr-feedback-1.md`, `test-strategy.md`, `implementation-notes.md` | working tree at `43ed944` | not computed |
| `governance/stops/2026-12-06-014-pr-list-budget-needs-contract.md` | untracked, 6 Dec 2026 | not computed |
| `services/bff/src/register/stakeholder-cards.ts`, `tests/unit/register-card-batching.test.ts`, `tests/unit/register-pack-items.test.ts` | working tree at `43ed944` | not computed |
