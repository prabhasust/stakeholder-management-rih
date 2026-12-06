# Independent review: pr gate

Pass: 2

Blocking findings: 1

Reviewed against `governance/prompts/reviews/E06-code-review.prompt.md` (2.4.0), `prompts/independent-review.md` "Later passes", the pass 1 review and `review/pr-feedback-1.md` (items a to j). Worktree at `565ffc7` plus the uncommitted pr feedback 1 round.

**First item, gate state (Observed):** `check_gate.py --feature 017 --gate G4` fails only with G3 STALE for `data-model.md`, `plan.md`, `threat-model.md` and `contracts/outlook-ports.md`. These are the four plan documents that T002, T003 and mid-build decision 1 told the implementer to change, and pr feedback 1 item 4 lists them for re-approval at this gate. G4 is not stale: `tasks.md` differs from the snapshot by one tick (T039).

## Earlier findings

| Pass 1 finding | Status |
|---|---|
| Blocking: pack version and pins undecided | **Fixed as a decision.** pr feedback 1 items 1 to 3 decide 2.7.0, name CR-F017-05 (`change-requests.md`, Proposed) and set the merge conditions. The "T016 decided" claim is corrected in `implementation-notes.md` (lines 277–283). The branch stays on 2.5.0 as the decision says. But item d's version read breaks after merge (see Blocking) |
| Commits not one per task | Accepted at this gate (pr feedback 1 item 4: squash-merge as `feat(F-017)`) |
| `recordedNewPackVersion` reads notes prose | **Fixed**, but the replacement is the new blocking finding |
| T-CAN-01 calendar owner asserts nothing | **Fixed**: `outlook-access-plants.test.ts:90–94` asserts `success` for the owner. The notes record a mutation that made it fail |
| RD-04 files over 300 lines | **Fixed** as decided. `mail-calendar-forms.ts` is now 194 lines, split into `mail-forms.ts` (127), `calendar-forms.ts` (115) and `outlook-seed-common.ts` (130). `subscription-operations.ts` (104) holds the subscription operations, and the connector is now 502 lines |
| RD-08 nested ternary | **Fixed**: `schemaCheckFor()` with early returns, `seed-routing.test.ts:24` |
| gitleaks not run | Carried to a person at G5 (pr feedback 1 item 5; `sandbox-handoff.md` §3) |
| Spectral not run (P5, deadline G5) | Carried to a person at G5 (item 5; `sandbox-handoff.md` §3) |
| G5 pack §1 and §4 accuracy | **Fixed** for §1 (`565ffc7`). §4 is mostly fixed; one count is still wrong (see Worth fixing) |
| Gateways trust the caller's `reference` | **Fixed**: `sandbox-handoff.md` §5 tells F-018 to take it only from the validated token's `oid` |

## Blocking

- `tests/support/outlook-seed-files.ts:63–91` (`basePackVersion`, `expectedNewPackVersion`), used by `tests/unit/all-seeds-pack-version.test.ts:25` and `tests/integration/outlook-mock-seed.test.ts:37`. **The expected-version test breaks permanently once F-017 merges.**
  - `basePackVersion()` reads `config/pack.json` at `git merge-base HEAD chore/sdd-factory-setup`. On the rebased branch that commit is F-014's 2.6.0, so the test expects 2.7.0 and passes. That is the only state merge condition 3 checks.
  - After the squash-merge, on the base branch, the merge base of HEAD and the base is HEAD itself. `pack.json` there is 2.7.0, so the test expects **2.8.0** and fails.
  - The same happens on every later feature branch cut from that base until it bumps the version. One feature's test then forces the next one's version.
  - The helper also throws when the local ref `chore/sdd-factory-setup` does not exist, for example in a single-branch CI clone or after the base is renamed. `F017_BASE_REF` exists only as a manual override.
  - Earlier features pin a literal: the base's version of the test has `toBe("2.5.0")`, and `sdd/F-014`'s has `toBe("2.6.0")` (**Observed**, `git show`). The implementer did what item d asked ("pack.json on the base plus one minor"), so the defect is in that instruction, and correcting it needs a decision.
  - **Fix:** the coordinator amends pr feedback 1 item d. In the rebase step (item 3), both tests assert the literal `"2.7.0"` (the F-014 pattern). Remove `basePackVersion`, `nextMinorVersion` and the git call. Add this to the item 3 merge conditions, so the version tests do not depend on git history or on branch names.

## Worth fixing

- `governance/packs/017-outlook-mail-and-calendar/G5-pack.md` §4: "**Ten** existing test files and one test helper changed". `git diff --name-status 19b86a0 -- tests` shows nine changed non-Outlook test files plus `tests/helpers/started-system.ts`, which matches the nine listed (**Observed**). Fix: say "Nine".
- **Load-timing failures in the full suite (Observed, this review).** `npm test` reported 9 failed tests in 7 files: the two accepted pack-version cases, six `tests/infra/hosting-template-*` Bicep cases that timed out at 5,000 ms, and one more. `| tail -60` cut that one from the output, so I could not identify it. My `lint` and `type-check` ran alongside the suite and added load. Run alone, the Bicep cases pass in 2.0–3.1 s each, and of the nine targeted files only the two accepted cases fail. These tests are not F-017's, but each takes about 60% of its timeout, so the suite is flaky on this machine. Fix: the hosting-template owner raises those timeouts. The G5 pack's "623 passed, 2 failed" should not be taken as reproducible, so a person reruns `npm test` on its own after the rebase.

## Assumed defaults and proposals for the approver to confirm

Unchanged from pass 1: DEC-F017-23 (1,000 ms), DEC-F017-19 (4,194,304 bytes), DEC-F017-10 (4,230 min), DEC-F017-16/17/18, D-1, D-9, D-14 to D-22, and the Story 1 scenario 8 wording. Added by this round: CR-F017-05 (Proposed; the coordinator accepted it for the F-006 and F-009 owners under DLG-001, and a person re-approves it at G5). None contradicts an approved source or weakens a control.

## Checked and found sound

- **Checks (Observed, this review):**
  - `npm run build`, `npm run lint` and `npm run type-check` exit 0. The type-check errors on the first run came from the `__probe/probe.ts` files that `root-quality-commands`/`mock-boundary` tests plant while the suite runs. They were gone afterwards, and type-check run alone passed.
  - `check_graph_scopes.py`: 0 problems.
  - `check_residency.py`: 0 region problems, 12 unrecorded locations (OI-03).
  - Targeted run of 9 files: only the two accepted pack-version cases fail ("expected '2.5.0' to be '2.6.0'"). `outlook-offline` passes 2 of 2 (41 s), `outlook-access-plants` 4 of 4, `seed-routing` 7 of 7.
- **Item f, refactor of the subscription operations:** compared line by line with the removed code. The refusal order (caller, opt-in, ref), request bodies, the address-check mapping, `failureOfReply`, reply checks and the `removed`-only-on-success rule are unchanged. Each operation still runs inside the connector's `run`, so the limiter, breaker, data-class filter and diagnostics are unchanged.
- **Item e, split of the generator:** only imports and module boundaries moved. The three mock imports point at the halves. No seed, generated file or answer key differs in `git status`, which agrees with the notes' byte-identical `npm run generate`.
- **Item j, offline exclusion:** the `--testNamePattern` negative lookahead leaves out only the two named cases. A second case asserts that the pattern rejects those names and accepts others. The exclusion is by full name, so it cannot silently drop other tests.
- **Item g, schema checks:** `schemaCheckFor` maps the same seven targets to the same checks as the old ternary.
- **CR-F017-05:** in F14 form. The before/after pins and the timing ("only at the rebase") are correct. No pin was changed on this branch, and the three pins still read 2.5.0.
- **No human-owned file outside `governance/packs/` was changed by this round. No other feature's contract changed, and no dependency was added.**

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `prompts/independent-review.md` | Unversioned | not recorded |
| `governance/prompts/reviews/E06-code-review.prompt.md` | 2.4.0 | not recorded |
| `specs/017-outlook-mail-and-calendar/review/pr-feedback-1.md` | pr gate feedback 1 | `fe0815199037` (per notes) |
| `specs/017-outlook-mail-and-calendar/reviews/pr-review.md` | pass 1 | `6aad6da5a072` (per notes) |
| `specs/017-outlook-mail-and-calendar/implementation-notes.md` | this run | worktree copy |
| `governance/packs/017-outlook-mail-and-calendar/G5-pack.md` | this run | worktree copy |
