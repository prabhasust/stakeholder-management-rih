# Independent review: pr gate

Pass: 3

Blocking findings: 2

Scope: the uncommitted changes on `sdd/F-039` after the merge with the base (3344ec13), checked against `review/pr-feedback-2.md` and E06. I relied on the existing G0 to G3 approvals and did not run the G5 check. Observed this pass, run together: `access-plants` (4), `f009-pack` (25, TS-F009-GEN-02 included), `messaging-seed` (14), `data-quality-earlier-keys` (6), `data-quality-pack` (19): 5 files, 68 tests, all passed. I did not re-run the other files in the author's list (`access-probe-register`, `assistant-*`, `activity-pack`, `capture-pack`, `f022-pack-seed`, `door-inventory`) or build, lint and type check; those results are the author's (Inferred).

## Stale approvals to list for the approver (first item)
- G4 is STALE because `tasks.md` carries T066, T067 and "Phase 11" text beyond ticks; `pr-feedback-1.md` item 6 accepts this and the product owner re-approves G4 at this gate.
- G3 is STALE for the plan documents the tasks told the implementer to update, including `data-model.md` section 8 (this round) and the F-004 identity contract. Expected; re-approve at this gate.

## Earlier findings (pass 2)
- `access-plants` (option b): **fixed.** Test unchanged. Pack items now carry the two personas (`PACK_VIEWERS`, `data/synthetic/f039-items.ts`); the seed's viewers are derived by `seedViewersOf`. Observed passing. The author says `sys-015/019/024` are byte-identical after regeneration (Inferred; I did not diff them). `messaging-seed` passing with the three seeds unchanged in the fixture supports this.
- `assistant-outside-send`: **fixed as ruled.** Recorded as a base failure on the coordinator's observation (feedback point 2 allows it). Not reproduced by the author.
- `assistant-offline`: **not fixed.** See Blocking 1.
- `access-probe-register`: plan entry now has `powerAppToken`, timeout not raised, author reports 143 s alone (Inferred; not re-run by me). The way the time was cut is Blocking 2.
- Worth fixing, uncommitted work and `test-results/`: **not fixed.** See Worth fixing.

## Blocking
- `implementation-notes.md` "Current state (pr gate, round 2)", point 2, and `tasks.md` T063 and T066 (unticked): `assistant-offline` still fails alone on F-039, and the comparison the feedback required (the same file alone in a clean checkout of the base commit) was not run, because the author's permissions refused `git worktree add`. Feedback says not to record a load race without that evidence, and the author did not. But the feature cannot pass G5 with a red file whose cause is unknown. Its nested run fails in `assistant-outside-send`, which is a base failure, so it is probably inherited; that is Inferred. Fix: the coordinator or a person runs `tests/system/assistant-offline.test.ts` alone in a clean checkout of the base commit. If it fails there, record it as a base failure and tick T063 and T066. If it passes there, find the F-039 cause.
- `mocks/ring-fence-probe/door-registry.ts` `sendOnce` (about lines 377-392) and its use in `probeRecordDoors`: this changes the access probe, which is the evidence for ring-fencing, so that it sends an identical request (same token, method, path and body) once per run and reuses the reply for every other target. Feedback 1 said to leave the probe code, allowance and verdict logic unchanged, and feedback 2 point 3 said "fix it within the approved plan". The author chose a probe change to save time, with no decision recorded. No test covers `sendOnce`, and none shows that a leaking reply is still caught for each target. Reusing a reply is also wrong for any door whose reply can change between calls (for example a second call that is audited, counted or refused after a first). It touches every earlier feature's door, not just F-039's. Fix: either (a) get a written decision from the product owner accepting the change and add a test with a mutation (a door that leaks for one target and not another is still reported for that target, and a 429 is not kept), or (b) revert it and cut the register plan's size instead (fewer targets per user inside the approved plan), then show the file passing alone under the 600 s limit.

## Worth fixing
- Nothing is committed since `3344ec13`. Feedback 2 point 8 asked for commits by cause in the `T### [FR-###]` format. The author reports the commit command was refused. The coordinator or a person commits by cause: seed viewers (`f039-items.ts`, `derive-seeds.ts`, `generated/`, `data-model.md`, `tests/support/`), `directory-changes.json`, the three test files and the fixture, and the probe.
- `test-results/interaction-store-calls.json` and `test-results/register-duplicate-timing.json` are still modified in the working tree (feedback point 8: restore with `git checkout HEAD -- test-results`, commit nothing under it). The notes say "`test-results/` is clean"; it is not. Restore them before the commit.
- `implementation-notes.md` is out of date in places and contradicts round 2: "Current state (pr gate, round 1)" still says `access-plants` "Not fixed, needs the product owner" and `access-probe-register` "needs a person's look"; "How to read this change" still says pack 2.32.0, `GEN-009-R25` and a BLOCKING hand-off for the review records that the merge has since settled (`GEN-036`, `GEN-009-R26`). Mark round 1 as superseded and update the reading note, so the approver does not read a closed question as open.
- `access-probe-risks.test.ts` timeout raised 600 s to 1,200 s in an earlier round (earlier feature's file): list it in the pack with its reason.
- Eight test files repeat `powerAppToken: await system.powerAppTokenFor(user)`; a shared helper would stop the next feature missing it. Advisory (RD-simple-code is not broken).
- Cite in the pack the command used for each run-alone result (feedback point 7), and which parts of WVR-E2E-01 ran.
- `messaging-seed.test.ts` comment says `V-UNVERIFIED-AT-T` 3 to 17 comes from F-031 "Inferred from FR-025's 14". It is labelled honestly; the approver may want a base-checkout check, but it does not change what is built.

## Checked and found sound
- `tests/unit/access-plants.test.ts` is untouched, and no exception was added to it (feedback point 1).
- The item order is right: F-039's items follow F-031's, none moved; earlier tests set F-039's items aside by a named list (`tests/support/f039-pack-items.ts`, generated from fixed counts that `f039-seed-items.test.ts` checks) and not by pattern, so a stranger is still an error.
- `data-quality-earlier-keys`: base commit 7ceccb8984 and every check kept; only `F039_SEEDS` and `F039_KEYS` are set aside by name. `data-quality-pack` compares with `PACK_VERSION` (point 5). The author's note that ruling B needed no F-039 removal is reasonable (the test passes).
- `directory-changes.json` `reviewRecordId` is `GEN-009-R26` and TS-F009-GEN-02 passes (Observed).
- No credential-like values or real data in the diff; test values are fake. No connector set to live, no Graph scope or region change in this round. `AGENTS.md`, `CLAUDE.md` and human-owned `governance/**` files are not touched by the run.
- Pack output counts, as the author's test pins them (10 accounts, 40 contacts, 20 calls, 30 submissions = 100 items); I did not recount `pack.json` this pass.

## Assumed defaults for the approver
None.
