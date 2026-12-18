# Independent review: pr gate

Pass: 9

Blocking findings: 2

Gate state: I did not run the G5 check (the gate under review). Expected for the person to re-approve: G3 STALE for the plan documents the tasks told the run to update (`plan.md`, `quickstart.md`, `contracts/briefing-bff.openapi.yaml`, `data-model.md`, and the F-048 schema and data model under CR-F048-CAL); G4 STALE because `tasks.md` changed in an earlier round (T040 comma only). Observed by me this pass: five test files run (below). Build, lint, type check, scan, gitleaks, the sweeps and the full suite I did not run (**not run**).

## Earlier findings (pass 8)
| Finding | Status |
|---|---|
| Worth fixing 1: `test-results/` and `replies.json` modified | **Not fixed.** `test-results/interaction-store-calls.json` and `register-duplicate-timing.json` are still modified in the working tree; the pack says they were "kept out of the tree". `replies.json` is now explained (regenerated, pack item 11), but it changes on every run (see Worth fixing 2). |
| Worth fixing 2: fixed page size 25 in the guard | **Fixed in intent.** `disallowedDifferences` and `pagedListDifferences` take a `pageSize`; 25 remains only as the self-test default (`earlier-keys-only-gain-briefing-ids.test.ts:89`). Observed: the guard file passes. |
| Worth fixing 3: verify round, "all timeouts" | **Corrected** by round 9. The failures were assertions from F-030's rows; the pack now has a table. Two assertion failures remain (Blocking 1). |
| Worth fixing 4 and 5 | Carried. |

## Blocking
1. `tests/system/f022-store-budgets.test.ts:51` and `tests/system/role-lens-call-budget.test.ts:165`: two tests fail by assertion with F-030's rows in the pack. Observed, run alone this pass: `listIssues, with a role filter made 23: expected 23 to be less than or equal to 19`, and `updateInteraction with a suggestion decided`, `expected 13 to be less than or equal to 10`. The notes ("Fix-failures attempt") record both as "not fixed, needs a person (budget decision)" and say the author did not check whether they fail without F-030's rows. The G5 pack's "Table of the 33 files" and its checks line do not mention them, so the pack reads as if every assertion failure is fixed. A request-count budget is an NFR-001 control, and the feedback's ruling 1 says to fix what F-030 caused. Approving as it stands either leaves two red tests or silently lets F-030's rows decide a budget. Fix: (a) run both files on the base branch to see whether they fail there; (b) if F-030's rows cause it, change F-030's rows (fewer role-linked issues or interactions in the world the measure uses) under DEC-F031-PACK-01, not the budget; (c) if the budget must move, the owner rules on it and the pack says so. Add both files to the pack table.
2. `governance/packs/030-one-click-briefing-pack/G5-pack.md` (Commits section) and the working tree: nothing from round 9 is committed. About 40 files are modified and uncommitted (regenerated answer keys, seeds, logs, `generate-pack.ts`, nine test files, the pack and notes), and the pack hands the one-cause-per-commit split to a person. `AGENTS.md` requires one task per commit, and a pull request built from an uncommitted tree has no diff to review. Fix: commit by the pack's cause numbers 1 to 11, with no file under `test-results/`; then the pack's "Fix commit" column can be filled in.

## Worth fixing
1. **`test-results/` still modified** (`interaction-store-calls.json`, `register-duplicate-timing.json`). The pack's claim that they were kept out of the tree is wrong, and feedback ruling 8 says to commit nothing there. Fix: `git checkout HEAD -- test-results/` before committing.
2. **`tests/fixtures/briefing-web/replies.json`** is regenerated on every run of the briefing-web-replies test (new pack ids, seals and dates), so it will show as modified after any full run. It is a date-dependent fixture. Fix: a task to make it deterministic, or stop the test writing it.
3. **Cause 7 goes beyond ruling 4.** The feedback said to change nothing else in the f022 pack test files. The author changed the shared reader `tests/support/f022-pack.ts` (`allRows` now drops rows matching `PACK-[A-Z]+-3\d{4}`) and said so. It is a test-support change that narrows what F-022's checks read; the approver should accept it knowingly.
4. **Ruling 3 value.** The feedback's example `test-token-not-a-secret` is matched by the scan, so the author used `test-only-not-a-secret` and left the scan unchanged. This is sound and documented.
5. **Not run:** gitleaks (needs approval in that session), the browser specs, `--changed`, the smoke set, the full suite. The pack says so. The coordinator's gate suite is the evidence. T001, T036 and T040 rightly stay unticked.
6. **The 33-file table is incomplete by its own account.** The pack says unnamed timeout files could not be matched to names. Fix: take the file list from the gate-suite report and add each file with its result alone.
7. **Open from earlier passes:** plan documents (`plan.md`, `test-strategy.md`) not reworded for the volume change; `not-a-list` markers; OI-F030-AI-WORDS; DEC-F030-19 caps.

## Checked and found sound
- Observed: `earlier-keys-only-gain-briefing-ids`, `access-plants` and `foundation-scan` pass (3 of 5 files run; the other two are Blocking 1).
- Ruling 2, security: the export cap, alert threshold, access rules and sensitivity rules are not in the diff. The access-plants fix is data only: position PACK-POS-30003 gets a `srih_audience` naming one seeded user, as the ruling asked, and the test is unchanged.
- Ruling 4: the f022 pack version expectation is the only change to `f022-pack-seed.test.ts` (2.32.0); GEN-009-R25 is set in `config/directory-changes.json` and the pack was regenerated.
- Ruling 5: the four shell tests point at Data quality, an item with no screen, with a role that is allowed it. No other expectation changed.
- Ruling 6: no new `subjectKey === "BRF-..."` literal in the diff; history not rewritten.
- The guard's page rule matches the owner's ruling of 18 Dec 2026 and takes the page size from the key.
- No change under `.github/`, `AGENTS.md`, `CLAUDE.md` or `governance/` other than the G5 pack; no credential-like value in the changed test files.
- Export-lists, activity, relationship, role-lens and migration key changes are explained as F-030's ids and the counts that follow; I read the guard's rule for each and did not recount the regenerated keys.

## Assumed defaults for the approver
| Item | Default taken |
|---|---|
| T008 seal cutting | one line at a time from the fullest section |
| T008 signature text | covers `"v1." + base64url(payload)` |
| T013 issue chooser | 50 newest, read over up to five pages |
| Log target for a meeting | first matched invitee; no matched invitee gives 503 on an AI action |
| FR-012 wording | attributed to the signed-in user, written after their create right is checked (CR-F030-FR012) |
| T023 export reads | not logged as reads; one export entry |
| DEC-F030-19 caps | interim caps kept, owner decision open |
| Volume rows only in volume runs | on, by DEC-F030-COORD-SWEEP |
| Role-lens markers | `not-a-list` / `no-six-type-records` with reasons, owner to confirm |
| Page follows position | on, by the owner's ruling of 18 Dec 2026 |
| Escalated risk date | 31 days before T, to avoid a same-day tie with F-023 |
