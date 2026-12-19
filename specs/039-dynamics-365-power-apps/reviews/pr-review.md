# Independent review: pr gate

Pass: 2

Blocking findings: 3

Scope: the uncommitted changes on `sdd/F-039` since the round-1 review, checked against `review/pr-feedback-1.md` (the written decision that restarted the build) and E06. I relied on the existing G0 to G3 approvals and did not run the G5 check. Observed this pass: `npx vitest run access-plants` (3 files, 1 test failed). I did not re-run the probe files, so their results below are the author's (Inferred).

## Stale approvals to list for the approver (first item)
- G4 is STALE because `tasks.md` has the T066, T067 and "Phase 11" text beyond ticks. `pr-feedback-1.md` item 6 accepts this; the product owner re-approves G4 at the code gate.

## Earlier findings (pass 1)
- Blocking: T063, T066 and T067 unticked and the full suite red. **Partly fixed.** T067 is ticked, and `implementation-notes.md` "Current state" records the base failures (Source: the coordinator's base reference suite, not Observed by the author). T063 and T066 are still unticked.
- Worth fixing, `f039-seed-routing` timeout: **fixed** (120,000 ms at `tests/contract/f039-seed-routing.test.ts:82`).
- Worth fixing, four repeated rounds in the notes: **fixed**, collapsed into one "Current state" section.
- Worth fixing, `APP_ACTIONS_BASE` between imports: **fixed** (`services/bff/src/server.ts:120`, below the imports, with a doc comment).
- Worth fixing, `test-results/*.json`: **not fixed.** Both files are still modified in the working tree (the author's permissions refused `git restore`). A person must restore them before the commit.
- Worth fixing, T062 and the full run: now answered by the coordinator's gate suite (WVR-E2E-01); fine.

## Blocking
- `tests/unit/access-plants.test.ts:104` "lets both personas see every ordinary item outside the records seed": **Observed to still fail** on F-039's pack items, whose `permittedViewers` are 25 seeded users where the test expects `MOCK-READONLY-PERSONA` and `MOCK-TEST-PERSONA`. This is a ring-fencing test, and the feedback said to stop and record the question if following the precedent would widen access. The author did that (`implementation-notes.md` line 154 gives options (a) and (b), and recommends (a), which edits the test's exceptions). Nobody has decided yet, so the feature cannot pass G5. Fix: the product owner decides (a) or (b) before approval. Option (a) means changing a test that feedback said not to change, so it needs that person's written decision. Option (b) changes the F-039 data model and seed derivation. The 30 `portal-submission` items and the other new kinds hit the same check.
- `tests/system/assistant-offline*` and `assistant-outside-send`: the coordinator listed these as new against the base. The author says there is no F-039 cause and that it is a load race in F-034's directory pick-up (`directory-pickup.ts`, listeners not awaited). That claim is **Inferred** from passing alone and failing with `--maxWorkers=2`. It does not explain why the files pass on the base under the same load. Fix: either show the same failure on the base with the same load, or find what F-039 adds (the extra seeded work at start is a likely candidate) and fix it under DEC-F031-PACK-01. Failing that, the product owner records an explicit decision to accept the race.
- `tests/system/access-probe-register.test.ts` (not in the plan of the 8 fixed files): the author reports it fails alone with and without the Power App token (510 s, then the 600 s limit) and left it unchanged. The probe fails closed when a door is not tested, and F-039 added four `app-` doors, so this file is likely to report `not-tested` for them in the gate suite. It may not have been in the coordinator's failing list only because it timed out earlier. Fix: give the register plan the `powerAppToken` as the other eight files now do, give it the longer timeout the risks probe now has (`access-probe-risks.test.ts:70`), and show it passing alone.

## Worth fixing
- All of the work is uncommitted. Feedback item 7 asked for one cause per commit; nothing is committed after `27311893`. Commit the probe fix, the seed-routing timeout, the `server.ts` move, the notes and tasks in separate commits, and leave `test-results/` out.
- The probe timeouts were raised in `access-probe-risks.test.ts` from 600 s to 1,200 s. That is a test-limit change in an earlier feature's file. The comment gives the why, so it is acceptable, but list it in the pack.
- Eight test files each build their own plan entry with the same `powerAppToken: await system.powerAppTokenFor(user)` line. A shared helper would stop the next feature missing it, as nine files have now shown. Advisory, RD-simple-code is not broken.
- `access-probe-register` and the nested `commitment-offline` results should be cited in the pack with the command used.

## Checked and found sound
- The probe fix (`powerAppToken` on each plan entry) leaves the probe code, its allowance and its verdict logic untouched, as the feedback required (Inferred from the diff: only test files changed).
- `server.ts` change is a move only; no behaviour change.
- No budget raised and no test weakened for `relationship-budgets` and `document-store-calls`; T067's text gives the Source of the base-failure claim honestly.
- No credential-like values added in the diff; the feedback cites 0 gitleaks findings in the gate suite (Source: `pr-feedback-1.md`).
- `AGENTS.md`, `CLAUDE.md` and human-owned `governance/**` files are untouched by this round.

## Assumed defaults for the approver
None. The `access-plants` choice above is an open decision, not an assumed default.
