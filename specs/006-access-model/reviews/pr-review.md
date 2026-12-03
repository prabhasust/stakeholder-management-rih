# Independent review: pr gate

Pass: 3
Feature: 006-access-model. Reviewed: `sdd/F-006` at `9824797`, plus the uncommitted working tree of revise round 2 (32 files; `git diff --stat HEAD`), and the new `tests/support/setting-rows.ts`. Followed `governance/prompts/reviews/E06-code-review.prompt.md` (v2.4.0), `review/pr-feedback-2.md`, and the rules for later passes in `prompts/independent-review.md`: earlier findings checked, the fixes checked for breakage, new findings only if blocking.

Blocking findings: 1

## Stale approvals and protected files (listed first)
- **Observed** `check_gate.py --feature 006 --gate G4`: G3 is STALE for the same seven plan documents as in Pass 2 (`data-model.md`, `plan.md`, `threat-model.md`, and the four files under `contracts/`). G4 is STALE for `tasks.md`. Round 2 changed `tasks.md` as pr feedback 2 items 4, 5 and 7 directed, and nothing else (**Observed**, `git diff HEAD --word-diff=porcelain`): nine `[ ]` → `[-]` with "(moved to F-049, CR-F006-04)"; T106 `[ ]` → `[-]` with "(security scan carried to G7, PR feedback 1 item 8)"; T085, T088 and T111 `[ ]` → `[X]`. The approver re-approves G3 and G4 at this gate.
- Round 2 changed no human-owned file. Its changes are under `services/`, `tests/`, `specs/006-access-model/`, `governance/packs/006-access-model/` (the implementer's own packs) and `test-results/`.

## Earlier findings (Pass 2)
| # | Finding | Status |
|---|---|---|
| B1 | 13 tasks open | **Fixed by decision.** CR-F006-04 moves nine tasks to F-049, T106 goes to G7, and T085, T088 and T111 are done. **Observed** count: 114 done (91 `[X]`, 23 `[x]`), 10 `[-]`, 0 open, out of 124 |
| B2 | CR-F006-03 condition 2 undecided | **Fixed.** `change-requests.md` records decision 8: "unchanged since the tasks gate" |
| B3 | Idempotency-Key replay skips the access decision | **Partly fixed.** The decision now runs before a replay on all three routes, and the named test passes. But the decision is skipped when the repeat's body fails the input check. See Blocking 1 |

Worth fixing from Pass 2:

| Item | Status |
|---|---|
| Reply map has no size cap (`idempotent-replies.ts`) | Not fixed. ADVISORY |
| Probe files written into the source tree during `npm test` | Not re-checked under load. `npm run lint` passed after the tests finished |
| Search writes one entry per table | Unchanged. For the compliance owner |
| No `failed` entry after a scope-change timeout | Moot for now: the route refuses until F-049 |
| N+1 search reads; background adapter imports BFF | Carried to F-049 (decision 22) |
| SC-003 canaries (19 of 40 swept) | Unchanged. For the approver |
| No commit per task (RD-27) | Not fixed. Only coordinator checkpoints exist |

## Blocking
1. **`services/bff/src/api/access-report-export.ts:170-177` (`refusalBeforeExportReplay`) and `services/bff/src/api/access-settings-routes.ts:255-263` (`refusalBeforeSettingsReplay`): a repeat whose body fails the input check gets the kept reply with no access decision. That reopens Pass 2 Blocking 3.**
   - Both functions run the input check first, and when it fails they return `undefined`. The callers read `undefined` as "still allowed" and give the kept reply (`access-report-export-route.ts:32`, `outcome = refusal ?? outcome`; `server.ts:461`, `routed = refusal ?? replayed`).
   - The comments justify this as "a repeat whose first reply was a 400 is given that 400 again". But the reply store keys only on caller, route and key (`idempotent-replies.ts:32`). It never compares the body. So the repeat's body need not be the first body.
   - **Inferred**, from reading the code: a reviewer exports with key K and gets the CSV page of who saw what. Their reviewer mapping is then removed. They send K again with body `{"unexpected":"x"}`. `checkedExport` fails on the undeclared property, `refusalBeforeExportReplay` returns `undefined`, and the kept CSV page is sent. There is no decision, no `refused` entry and no `access.denied`. That is exactly the scenario pr feedback 2 item 1 asked to close.
   - The settings route has the same gap: a repeat with no `If-Match` header gets the kept settings-change reply, whatever the caller's current roles.
   - The new tests (`access-report-export.test.ts` "fr_008 export, remove the role mapping, replay the same key", and the T-SET-10 refusal case) replay only the identical body. That is why they pass.

   This weakens the one-rule-for-every-door control (FR-008, FR-015, P7) on the most sensitive reply F-006 serves.
   Fix: when the repeat's input check fails, return that 400 rather than the kept reply. Or run the role decision without needing the body (the export decision uses the body only for `logQuery` in the refusal entry). Test first: export, remove the mapping, then replay the same key with an undeclared property and with a missing `If-Match`. Expect no CSV, and no kept settings reply, in either case.

## Worth fixing
- **Stale comments contradict the new behaviour (RD comment rule, "comments that say why").**
  - `services/bff/src/api/idempotent-replies.ts:4` still says "A repeat is answered before any decision, store call, log entry or event".
  - `implementation-notes.md:786` still says a repeat returns the first reply "with no second decision".

  Both now describe the defect, not the code. Fix: reword them to "decided again, then replayed".
- **`test-results/contrast-report-e2e-profile.json` is deleted and `test-results/.last-run.json` changed in the working tree.** These are F-010's artefacts, written over by test runs; F-007 had to restore them before (commit `69467f2`). Fix: the coordinator leaves both out of the F-006 commit.
- **`check_traceability.py` now also lists SIM-MCK-17 with no task.** This is expected: T093 and T098 moved to F-049 by CR-F006-04, and pr feedback 2 allows it. Fix: F-049's spec claims SIM-MCK-17, so the gap closes there.
- **A refused repeat is logged again on every repeat.** This applies to the scope change and to any refused first call. That is what pr feedback 2 item 1 asked for ("logged as usual"). But it departs from the contract wording "is not logged twice" for a refusal that is replayed. Fix: the approver confirms the reading, or the contract text is aligned in F-049.

## Assumed defaults for the approver
Unchanged from Pass 2: spec defaults Q1, Q2, Q4, Q6, Q7, Q8 and Q9 are `(assumed - pending review)`. None contradicts an approved source in the code reviewed. Decision 14 (drop `nextCursor` when a hit was dropped) is now applied in `access-reads.ts:110-114`.

## Counts checked against the specification (Observed)
| Item | Specified | Produced |
|---|---|---|
| Tasks | 124 | 114 done, 10 moved by decision (9 to F-049, 1 to G7), 0 open |
| Tests | zero failures except the five of pr feedback 1 item D | 4,399 run: 5 failed in 4 files, 4,362 passed, 28 skipped, 4 todo. The one failure I read in full is `records-seed-version` (T-SEED-04). The file and test counts match the allowed five that the notes name |
| Skipped scope-change tests | kept for F-049 | 9 `describe.skip` suites in `access-scope-change.test.ts` |

## Checked and found sound
- **Checks run this session (Observed):**
  - `npm run build`, `npm run type-check` and `npm run lint` pass (lint run after the tests);
  - `check_residency.py` passes (0 region problems);
  - `check_graph_scopes.py` passes;
  - `check_traceability.py --feature 006 --stage implement` fails only on SIM-MCK-17 (moved), BRU-003 and FS-ACC-06 (other features).
- **The replay decision, for an identical repeat body:**
  - On all three routes the current settings are read and the refusal is logged with one `refused` entry and one `access.denied`. An allowed repeat makes no store call and writes no entry.
  - `decideExporter` and `decideChange` are each shared by the first call and the replay, so the two cannot drift.
- **Decision 20 (partial write of a split entry):**
  - `access-log.ts` now holds only the parts still unwritten.
  - It keys them on the input object, and every caller of `hold` passes the same object it gave `write` (`access-logging-steps.ts:80, 137`; `access-settings-routes.ts:220`), so the fix applies on every path.
  - The new test would fail without the fix, because it checks 150 unique ids and the part numbers.
- **Decision 14:** a page that dropped a hit carries no `nextCursor`, and a page that dropped none keeps it. Both cases are tested.
- **Items 5 and 6, moved work refuses safely:**
  - The scope-change route checks its input limits, then answers 403 to every caller before any store call, with one `refused` entry and one `access.denied`. The test asserts no bound-action send and the rows unchanged.
  - A restore is refused 403 and logged (T-FC-03), with the row unchanged.
  - No route reaches `changeScopeAndSensitivity`.
- **Items 5 and 8 recorded:** CR-F006-04 is complete (tasks, requirements, carried decisions, interim behaviour), and the reading of CR-F006-03 condition 2 is recorded.
- **Decision 5:** ADR-001 to ADR-006 are marked accepted, each keeping its earlier status line.
- **The "How to read this change" note** has a "What is not yet built (F-049)" section that matches the code.
- **Policy:** no secret, no browser change, no Graph scope, no live connector, and synthetic data only in the files reviewed.

Verdict: Not ready — 1 critical (Blocking 1).
