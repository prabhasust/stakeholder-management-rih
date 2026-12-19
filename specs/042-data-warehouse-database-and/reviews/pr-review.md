# Independent review: pr gate

Pass: 6

Blocking findings: 0

Reviewed the round-6 changes against `review/pr-feedback-6.md` and E06. Relied on the G4 record. Round 6 is uncommitted: `implementation-notes.md`, `seeds-before.json`, and three test files (`messaging-seed`, `role-lens-key-f042-guard`, `wider-backend-seeds`).

## First item: files the person must know about
- G3 stale is expected for the plan documents listed in pass 3 (CR-F042-04). The person re-approves G3 at this gate.
- G4 stale: `tasks.md`. Not checked again this pass.
- Round 6 changes no human-owned file (`AGENTS.md`, `CLAUDE.md`, `.github/**`, `.claude/**`, `governance/**`).

## Earlier findings (pass 5)
- Blocking, `messaging-seed` t_seed_07 fails on stale fingerprints: **fixed.** `seeds-before.json` re-recorded for sys-006, sys-008, sys-016 and sys-026. Observed: `messaging-seed.test.ts` 14 of 14.
- Blocking, `wider-backend-seeds` SYS-006 3620 against 3364: **fixed.** The pinned counts are now the base's with F-031 (SYS-006 3619), and the test still demands exactly one own-G item in SYS-006 and none elsewhere. Observed: 17 of 17. The other six seeds keep their old pinned counts and pass, so none differs from the base. I did not independently recount the base seed file (a shell check was refused); I rely on the six unchanged counts and on the feedback's 3620 − 256 arithmetic. Inferred.
- Blocking, role lens guard snapshots its own output: **fixed.** The hash constant is gone. The guard reads the file at `ce3828c29ce` with `git show`, takes F-042's id out of the current file, and compares both canonical forms apart from the pack version stamp. No constant is named key/token/secret (`BASE_COMMIT`, `ROLE_LENS_PATH`). Observed: 2 of 2. It can now fail on an F-042 change to an earlier entry, which was the purpose.
- Worth fixing, own-G due date check: **fixed.** The notes record, as Observed, that no test or screen names 2027-03-31, and that the latest test clock (2027-03-15) is before it. The sentence is complete.
- Worth fixing, commits: **not fixed**, see below.
- Worth fixing, build/lint/type check results: **partly fixed**, see below.

## Blocking
None.

## Worth fixing
- Commits (feedback item 5): round 6 is not committed. `git status` shows five modified files and the untracked feedback file; the last commits are `wip(...)` ones. Feedback asked for one cause per commit in the form `T### [FR-###] summary`. The person should decide whether to accept the wip commits or ask for a split; this does not change what is built.
- `implementation-notes.md` (round-6 bullets): it does not record build, lint and type-check results as Observed, nor "gitleaks: not run: coordinator gate suite", as feedback item 6 asked. Observed by me this pass: `npm run lint` (token-use 0 findings) and `npm run type-check` finished with no errors. I did not run `npm run build` or the security scan.
- Feedback item 6 lists `data-quality-pack`, `accountability-pack`, `f022-store-budgets` and others by name. I ran the ones that exist at `tests/unit/`: `f022-pack-seed`, `capture-pack`, `framework-pack-items` (82 pass). Run alone, `data-quality-earlier-keys` passes 6 of 6. The notes do not say which of the listed files were run this round; add the list.
- `tests/unit/messaging-seed.test.ts` (new comment, ~line 173): it says sys-001 and sys-001-changes "changed by F-042" in this round, but the fixture diff shows only sys-006, sys-008, sys-016 and sys-026 moved. Reword so each file names the round it changed in.
- `tests/unit/role-lens-key-f042-guard.test.ts`: the guard needs `ce3828c29ce` in the local history. A shallow clone would fail with a git error rather than a clear message. `data-quality-earlier-keys` has the same dependency, so it is consistent, but a one-line comment would help.

## Checked and found sound
- Observed: `role-lens-key-f042-guard`, `wider-backend-seeds`, `messaging-seed`, `data-quality-earlier-keys`: 4 files, 39 tests pass.
- The generator due date (2027-03-31) is the only data change source; `npm run generate` re-run changes nothing, per the notes.
- The test change does not loosen any assertion: the F-042 count rule (one item in SYS-006, none elsewhere) is kept.
- Fake values only; no real data; no connector set to live.

Verdict: Ready for review. 0 blocking; the person decides on the commit split.
