# Independent review: pr gate

Pass: 4
Feature: 006-access-model. Reviewed: `sdd/F-006` at `14e9e81`, plus the uncommitted working tree of revise round 3 (10 files; `git diff HEAD --stat`). Followed `governance/prompts/reviews/E06-code-review.prompt.md` (v2.4.0), `review/pr-feedback-3.md`, and the rules for later passes in `prompts/independent-review.md`: earlier findings checked, the fixes checked for breakage, new findings only if blocking.

Blocking findings: 0

## Stale approvals and protected files (listed first)
- **Observed** `check_gate.py --feature 006 --gate G4`: the same STALE list as Pass 3. G3 is STALE for `data-model.md`, `plan.md`, `threat-model.md` and the four files under `contracts/`. G4 is STALE for `tasks.md`. Round 3 changed none of these files (**Observed**, `git status`). The approver re-approves G3 and G4 at this gate.
- Round 3 changed no human-owned file. Its changes are under `services/bff/`, `tests/integration/`, `specs/006-access-model/` and `governance/packs/006-access-model/G5-pack.md` (the implementer's own pack).

## Earlier findings (Pass 3)
| # | Finding | Status |
|---|---|---|
| B1 | A repeat whose body fails the input check gets the kept reply with no access decision | **Fixed.** See "Checked and found sound" |

Worth fixing from Pass 3:

| Item | Status |
|---|---|
| Stale comments (`idempotent-replies.ts:4`, `implementation-notes.md:786`) | **Fixed.** Both now say "decided first, then the input is checked, then the kept reply". `server.ts`, `access-report-export-route.ts`, notes point 2a and the routes paragraph were reworded too. Round 2's "a 400 is given again" bullet is marked superseded |
| `test-results/` F-010 artefacts in the working tree | **Fixed.** Not in `git status`; `git diff 9824797 HEAD -- test-results` is empty |
| `check_traceability.py` lists SIM-MCK-17 | Unchanged, as expected (F-049) |
| A refused repeat is logged on every repeat | **Settled by decision** in pr feedback 3: "is not logged twice" applies to allowed repeats, and F-049 aligns the contract wording |
| Pass 2 carried items (reply map size cap, search entry per table, N+1 reads, SC-003 canaries, no commit per task) | Unchanged. As in Pass 3 |

## Blocking
None.

## Worth fixing
None new. Under the later-pass rules, only blocking items may be raised as new findings.

## Assumed defaults for the approver
Unchanged from Pass 3: spec defaults Q1, Q2, Q4, Q6, Q7, Q8 and Q9 are `(assumed - pending review)`. None contradicts an approved source in the code reviewed.

## Counts checked (Observed)
| Item | Specified | Produced |
|---|---|---|
| Tasks | 124 | Unchanged since Pass 3: 114 done, 10 moved by decision, 0 open. `tasks.md` is untouched this round |
| Full test run | no failures (the five GEN-009 failures should be cleared by commit `bd5c316`) | Run 1: 4,403 tests, 4,378 passed, **2 failed** in `tests/infra/hosting-template-tags.test.ts`, 19 skipped, 4 todo. That file was last changed by F-008, and F-006 does not touch it. It passed 6 of 6 when run alone, and a second full run had no failures. **Inferred:** it is flaky under load, not an F-006 defect. The G5 pack says "no failures"; the approver should know that one of my two runs failed |
| Targeted suites | — | `access-report-export` 12 of 12, `access-settings-routes` 15 of 15, `access-scope-change` 6 passed and 17 skipped (F-049) |

## Checked and found sound
- **Blocking 1 fix, export** (`access-report-export.ts:107-115`): `refusalBeforeExportReplay` now calls `decideExporter` before it acts on the body check.
  - `decideExporter` takes only `logQuery`, which is only what the refusal entry records. When the body fails its check, the query is logged as `queryRecord: "unreadable"`, as pr feedback 3 directs. That fits `srih_queryrecord` (string, maxLength 80).
  - Refused: the refusal is given. Allowed with a failed body: the 400 is given, never the kept page. Allowed with a valid body: `undefined` → the kept page.
  - The first call (`exportPage`) still checks the body first and is otherwise unchanged.
- **Blocking 1 fix, settings** (`access-settings-routes.ts:151-165`): valid input still runs the full `decideChange` / `decideSettingsChange`. Input that fails its check runs `changeRoleDecisionOf`.
  - `changeRoleDecisionOf` matches the role steps of `decideSettingsChange` and `decideRepair` (`packages/access-model/settings-change.ts:25-30, 72-73`):
    - complete settings with no role → `no_role`;
    - not `hub_administrator` → `action_not_allowed`;
    - unusable settings without the repair group → `action_not_allowed`.
  - It is fail-closed by construction: an "allowed" result only ever yields the 400, never the kept reply. Drift from `decideSettingsChange` could therefore only change a 400 into a logged 403, never leak a reply.
- **Callers:** `server.ts:186-190` (`refusal ?? replayed`) and `access-report-export-route.ts:34` (`?? outcome`) now get a non-undefined outcome for every failed-input repeat. A 400 or refusal given on a repeat is not kept (`keep` runs only on the first-call branch).
- **The tests would fail without the fix:**
  - The new cases are a refused repeat with an undeclared property, an allowed repeat with an undeclared property, a refused repeat with no If-Match, and an allowed repeat with no If-Match. Under the Pass 3 code each would get the kept 200.
  - The notes record each failing first (`expected 200 to be 403` / `400`).
  - Each test asserts the status, no CSV or kept reply, the exact refused entry (or none), and the `access.denied` event. The export refusal also asserts `srih_queryrecord: "unreadable"` against the period for a valid body.
  - All three cases pr feedback 3 names, (a), (b) and no If-Match, are covered.
- **G5 pack hashes:** all nine listed files match `shasum -a 256` (first 12 characters).
- **Checks run this session (Observed):**
  - `npm run build`, `npm run type-check` and `npm run lint` pass.
  - `check_residency.py` passes (0 region problems, 12 unrecorded locations).
  - `check_graph_scopes.py` passes (0 problems).
  - Security scan: not run (carried to G7 by pr feedback 1 item 8).
- **Scope:** round 3 changed only what pr feedback 3 asked: items 1 and 2, the notes, impact and the pack. It changed no generator, seed, spec, plan, contract or task.
- **Policy:** no secret, no browser change, no Graph scope, no live connector, and synthetic data only in the files reviewed.
- **Readability (RD):** comments say why and cite the feedback items. The new test helpers (`withAdministratorRoleRemoved`, `expectOneRefusal`, `entriesOfReply`) remove duplication without hiding the assertions.

Verdict: Ready for human decision.
