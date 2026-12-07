# pr gate feedback #2

Code gate decision for F-051, coordinator agent under DLG-001, 7 Dec 2026, about 19:55. **Not approved yet.** Do this one round, then stop at the pr gate again.

The independent pr review (`reviews/pr-review.md`) is right: the branch is behind its base. F-050 (pack 2.9.0) and F-028 (pack 2.10.0, the Ask pane) are on `chore/sdd-factory-setup`.

**Already done by the coordinator:**
- The merge is started in this worktree: `git merge --no-ff --no-commit chore/sdd-factory-setup`.
- `test-results/debug-t016.txt` takes the base's deletion.
- In commit 1ea213a, spec.md's duplicate SC-019 and SC-020 (Amendments A and B) became SC-021 and SC-022, trace ids were added to T039, T040 and T045, and rows were added to the trace table. `check_traceability.py` passes. Keep these.

## 1. Finish the merge (files with conflict markers)
- `apps/web/src/features/shell/components/Header.tsx` and `Shell.tsx`:
  - Keep F-051's themed shell.
  - Wire F-028's Ask button into the new top bar, on the right beside "+ Create", as a secondary button.
  - Wire the Ask pane so it slides in from the right on any page, as F-028 built it.
  - Keep all F-028 behaviour and tests.
- `apps/web/src/features/register/register-types.ts` and `apps/web/src/shared/records/records-types.ts`: a union of both sides.
- `tests/e2e/shell-frame.spec.ts`: a union. F-051's frame checks, plus F-028's Ask button checks.
- `tests/security/ring-fencing-surfaces.ts`: a union. `builtBy` includes F-028, F-050 and F-051.
- Resolve each file and `git add` it.
- Then commit the merge as `Merge chore/sdd-factory-setup into sdd/F-051 (pack 2.11.0)` with the trailer `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Do this before any task commit.

## 2. Pack version 2.11.0 (F-051 is the first to merge after F-028)
- Set the pack to **2.11.0** everywhere the version lives:
  - `data/synthetic/config/pack.json`;
  - the packVersion consts in the F-006 and F-009 contracts;
  - `tests/helpers/pack-version.ts` (`BASE_PACK_VERSION` is 2.10.0 on the base, so this feature's version is 2.11.0);
  - `directory-changes.json` `reviewRecordId` **GEN-009-R7**, with generation id **GEN-017**.
- Run `npm run generate`, `validate` and `reconcile`.
- `seeds/sys-001.json` and `sys-001-changes.json` must differ from the base **only** in `packVersion` and `generationId` / `reviewRecordId`. Record both SHA-256 values in `implementation-notes.md`. If anything else differs, stop with a G01 note.
- Write **no** `governance/approvals` file. The coordinator drafts GEN-017 and GEN-009-R7 for the product owner. Until those are recorded, tests that start the system fail on "no review record yet". Record those failures by name as expected; everything else must pass.

## 3. Theme the Ask pane (F-028), redoing T028 for what is now on the base
- Test first.
- Restyle `features/ask/**` (`ask-pane.css` included) with the tokens and shared parts: card surfaces, serif pane title, chips for sources, and the amber primary only for the send action.
- Add its screen-list entries.
- Take its pictures at 1440 × 900 and 390 × 844 into `evidence/after/`.
- No behaviour, access or text change to F-028.

## 4. Build T041 to T045
The 45-task total over the cap of 40 is accepted by the coordinator for this round only (logged).

## 5. Fixes from the pr review and the coordinator's picture review
Write a failing test first where behaviour changes.
1. **Kind pills and filters (review blocking 2):** when the kind is organisation, drop `roleSeen` and `status` from the view and do not offer them. A pill switch clears them. The list never sends a parameter the door refuses.
2. **Organisations list:** do not show the always-empty "Position" column when only organisations are listed. Keep F-014's header words otherwise.
3. **Card column word:** restore F-014's word on `StakeholderCards.tsx` where F-051 changed "Title" to "Position". FR-043 (page text unchanged) wins over the design file's wording.
4. **Home grid trust:** a grid card whose reply has no trust facts is dropped, the same as rows (fail closed). Test it.
5. **Framework record page (FR-049):** put the timeline and AI columns in cards, and make the record title serif, as on the person page. Retake its picture.
6. **Dark and contrast pictures:** retake them in the standard browser frame, not `?host=teams`. If a Teams-frame set is also kept, label it in `side-by-side.md`.
7. **Recorded as decisions, no code change:**
   - "Reports" and "Settings" at the sidebar foot appear only when such a page exists for the role. None exists yet, so none is shown. The coordinator words FR-064 to match.
   - The detail panel uses the existing full record read, one access-log entry per selection. That is more audit, not less, and the coordinator notes it against FR-061.

## 6. Checks, then stop
- `npm test`: re-run load-related failures alone, and record any by name.
- `npm run test:e2e` once in full after the last change. Then second brand, live-mode refusal, `tokens:contrast`, lint (token-use 0 findings), type-check, build, residency, graph scopes and `check_traceability.py`.
- `npm run probe`, including the record doors and `register-counts`.
- Speed: only the quick checks. The long runs stay deferred (owner rule, WVR-PERF-01, recorded by the owner).
- gitleaks is not installed: record "not run".
- Run `git restore test-results/` before each commit.
- Refresh the G5 pack. Measure the change against `chore/sdd-factory-setup`, not `main`.
- Stop at the pr gate. Do not write approvals.


## Resume note (coordinator, after a planned pause)
The earlier round was stopped part-way on purpose (laptop power). The merge with chore/sdd-factory-setup is STILL OPEN (MERGE_HEAD is set) and every conflict is already resolved, with 321 files staged or changed. Do not abort it or start it again. Check that no conflict markers are left, then finish step 1 (commit the merge) and carry on from step 2.
