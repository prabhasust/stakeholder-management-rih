# Independent review: pr gate

Pass: 6

Blocking findings: 1

First item (expected, not a finding): G3 is STALE for plan documents the tasks told the implementer to update (T122 to T125, T133, contract 1.9.0, CR-F032-10, the answer-key schema `recipient` now optional). G4 is STALE because `tasks.md` changed by more than ticking boxes (Phase 15, T135 to T138). A person re-approves both at this gate. I did not run the G5 check. I did not check human-owned files against the base variables (they could not be read here).

## Earlier findings (pass 5 and feedback 6)
- Item 1, PLANT-ACCESS-007 and the plants listing: **Fixed.** Observed: `git diff 39aace2a92` shows `plants.schema.json` equal to the base and `sys-003.json` differing only in `packVersion` (2.34.0 against 2.33.0). local-pack, seed-routing, flows-seed-reconcile, teams-answer-key and access-plants pass together. The T-KEY-01 assertion has no `responsiblePersonId` fallback.
- Item 2, nothing-leaves: **Fixed.** Port added, "thirteen" with a comment naming F-032 and plan section 3 / P4, second half kept, new test showing `teams-sender.ts` imports only `connectors/teams/`. Passes.
- Item 3, bundle size: **Fixed.** Observed: `tests/performance/bundle-size.test.ts` passes (4 of 4) after `npm run build`. The note records 179,913 B.
- Item 4, commitment-served fr_016: **Fixed.** Observed: passes alone.
- Item 5, capture-observability fr_043: **Not fixed.** See Blocking.
- Item 6, document-store-calls "a quiet system": **Fixed.** Observed: passes alone. The role-filter case still fails, as on the base (feedback 6 says so).
- Item 8, `test-results/`: **Not fixed** (still modified, `test-results/interaction-store-calls.json` and `register-duplicate-timing.json`). Worth fixing, below.

## Blocking
- `tests/system/capture-observability.test.ts:96` (fr_043 save, review and source: "the reply and the records mock carry the id"): still fails. Observed: run alone, 3 failed and 12 passed, twice (once with document-store-calls, once by itself); the failure is `expected [ …(74) ] to include '<request id>'`. `implementation-notes.md` (Item 5, and "Re-verification") says it passes and that the cause was the start-up reminder run. That fix is `scripts/start-background-simulated.ts`, which this test does not use; the test starts its own system. Feedback 6 item 5 says the request id is missing from the records mock log (74 entries read here, 87 in the gate suite), so something F-032 adds still writes to the records mock log before `storeRequestIds` is read in the `beforeAll` (about line 66). Fix: find which new calls fill the log (print `system.records.requestLog()` origins), most likely the notification-send job or the notification reads started with the test system, and stop them reaching the records mock log in that window, without changing the test. Then correct the note.

## Worth fixing
1. `test-results/` is still modified against HEAD; feedback 6 item 8 asked for `git checkout HEAD -- test-results` and no commit under it. Do it as the last step, since tests rewrite the files.
2. Nothing is committed (work is staged, 34 paths, plus unstaged `evidence/notification-delivery.json`, `implementation-notes.md` and `tests/integration/teams-contract-limits.test.ts`). The note says guardrails refused commits; the coordinator commits by cause. Stage the unstaged files too.
3. The notifications are in `data/synthetic/generated/teams-notifications.json`, read beside the seed, not in `seeds/` (design choice, disclosed in the note as overrulable). A person should confirm it at G5. It also edits F-013's `ProvingPage.tsx` (new `ProvingContent.tsx`) and `canberra-date.ts` for the bundle budget; list these for owner re-approval along with the earlier cross-feature files.
4. `tasks.md` T039, T043 and T055 still say port 3455; the code uses 3458 (CR-F032-10). Say so in the pack.
5. Not run by me: full `npm test`, `--changed`, browser smoke set, e2e, gitleaks, the dependency scan, lint and type check (I ran only `npm run build`, which is `validate-foundation` and passed). The note also lists `local-start-simulation` FR-030 failing for `sys-016`, inferred as a base failure and not run on the base; the coordinator should check it.

## Checked and found sound
- Observed: build passes; commitment-served, local-start, messaging-seed, bundle-size pass (4 files, 37 tests).
- Observed: no new access plant; 20 holds.
- Teams mock stays on loopback; the sender reaches Teams only through CON-04; no Graph scope, real data or live connector seen in the diffs I read.

## Assumed defaults for the approver
| Item | Default | Where |
|---|---|---|
| Notifications held in `generated/teams-notifications.json`, not as pack items | Yes | note, round of 2026-12-19 |
| Access kind of F-032 tables | `business` | T138 |
| Pack version | 2.34.0, contract 1.9.0 | feedback 5 |
| Teams mock port | 3458 | CR-F032-10 |
| Reminder check anchored 24 h ahead at start-up in simulated mode | Yes | note, item 4 |
