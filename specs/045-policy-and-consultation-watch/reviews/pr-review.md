# Independent review: pr gate

Pass: 7

Blocking findings: 0

## Gate state (first item)
- G3 is expected STALE for the plan documents and contract the tasks told the implementer to update (`plan.md`, `research.md`, `contracts/policy-watch-ui.md`, `architecture/change-requests.md`, CR-F045-14). A person re-approves them at this gate. I did not run the gate check for G5.
- Base drift is not a finding.

## Earlier findings (pass 6)
- Blocking: register list UI-01 undecided. **Withdrawn by the coordinator** in `review/pr-feedback-6.md` (passes 7 of 7 and 3 of 3 on a quiet machine). Nothing to fix.
- Worth fixing: `test-results/` not restored. **Not fixed**: `git status` still shows `test-results/interaction-store-calls.json` and `register-duplicate-timing.json` modified.
- Worth fixing: nothing committed. **Not fixed**: all round 6 changes are uncommitted.
- Job-control token, full `npm test` load timeouts, bundle margin: unchanged, still open for the person.

## Feedback 6 ruling 1 (board pack export slower than base)
**Addressed.** The change is one function, `opinionFieldsOfCanonicalModel` in `packages/access-model/settings.ts:66-76`. It now caches the list once per process and returns a copy.
- The cause is credible. Each logged access write called this function through `record-facts.ts:147`, and each call read about 92 schema files. F-045 added five watch tables, so each call read more files than on the base.
- The cache is safe. The schema files do not change while the process runs. The copy stops a caller from changing the shared list. Callers in `user-access.ts:47` and `settings.ts:94` only read the list.
- The test and its limit are unchanged, as the ruling required. The implementer's notes record the measurement; the cause is not by-design data, so there is no owner decision.

## Worth fixing
- `.tmp-prof/` (CPU profile and scratch scripts) is untracked in the working tree. Delete it before commit; it must not be committed.
- `test-results/` and the uncommitted state (above). Do the checkout last. Commit as `T### [FR-009] summary` and commit nothing under `test-results/`.
- `tests/unit/opinion-fields-read-once.test.ts` header says "once, not once per request". The test asserts only that the second call reads no file, not the 92 count the notes mention. That is enough to fail if the cache were missing; the notes wording is slightly loose. Documentation only.
- The notes record that no base comparison was run here (the base 4.5 to 4.9 s is the coordinator's figure). The new timings are 1.8 to 2.1 s in the implementer's runs. Inferred for the base figures.

## Checked and found sound
- **Observed (by me):** `vitest run tests/unit/opinion-fields-read-once.test.ts tests/unit/role-lens-key-f042-guard.test.ts tests/system/reports-idempotency.test.ts`: 3 files, 11 tests pass. The case "really tries again after a failure that said to try again" took 2460 ms against the 5000 ms limit. This was one run while my machine was loaded, not three runs on a quiet machine.
- The new test counts `readFileSync` calls, so it fails if the function re-reads. The second case checks that mutating a returned list does not change the next call. Both assert real behaviour.
- The diff is limited to `packages/access-model/settings.ts`, the new unit test and notes. No human-owned file was touched by this round (`git diff HEAD` on `governance`, `.claude`, `AGENTS.md` and `CLAUDE.md` is empty). `tasks.md` is not changed.
- No secret, region, Graph scope, live connector or real data is involved. Test values are obviously fake.
- I did not run lint, type check, build, the security scan or the browser specs. I rely on the implementer's report for those.

## Assumed defaults for the approver
| Default | Where | Effect |
| --- | --- | --- |
| An administrator need not see the responsible person's id in settings until a name can be shown | `implementation-notes.md`, round 3 ruling 6 | Stricter data handling; no control weakened |
