# Independent review: pr gate

Pass: 5

Blocking findings: 0

Scope: the uncommitted round 4 changes on `sdd/F-039` (23 files) against `review/pr-feedback-4.md` and E06. I relied on the existing G0 to G3 approvals and did not run the G5 check. Observed this pass, run together: `f039-seed-routing`, `seed-routing`, `access-plants`, `framework-pack-items`, `role-lens-pack`, `con-19-faults`, `f039-dynamics-mock`, `f039-seed-items`, `f039-offline`: 9 files, 118 tests, all passed. I did not re-run build, lint, type check, `messaging-seed`, `f009-pack`, `access-probe-*` or `data-quality-*`; those results are the author's (Inferred).

## Stale approvals to list for the approver (first item)
- G4 is STALE because `tasks.md` carries T066, T067 and "Phase 11" text beyond ticks (accepted in `pr-feedback-1.md` item 6). Re-approve at this gate.
- G3 is STALE for plan documents the tasks told the implementer to update. This round adds `data-model.md` section 8 and the mock table, `mock-specifications/dynamics-365-mock.md`, `mock-specifications/portal-site-mock.md` and `contracts/f039-seed.schema.json` (new `seedViewers`). Expected; re-approve at this gate.

## Earlier findings (pass 4)
- No blocking findings. Worth-fixing items: commits by cause are still **not done** (nothing is committed; the author's tools refuse it). The 120 s `local-start.test.ts` timeouts and the old ports in `tasks.md` are now recorded in `implementation-notes.md` as feedback 4 asked (fixed).

## Feedback 4 points checked
1. Point 1, `f039-seed-routing` t_seed_07: **fixed.** The comment in the test names the merge and the cause. The author also re-recorded five other pins and a volume (3 to 17) that the base changed; the notes say so. Passes (Observed).
2. Point 2, `seed-routing` FR-007: **fixed.** The seed record's `permittedViewers` now copies the pack item's (the two personas). The mock's reading moved to a new `seedViewers`, which holds the same values as before. Access is not widened: the mocks read exactly the list they read before. The test is unchanged and passes (Observed).
3. Point 3, `framework-pack-items` syn_seed_01: **fixed.** Passes (Observed). No item reordered.
4. Point 4, `role-lens-pack` syn_saf_09: **fixed.** Passes (Observed). The check is unchanged.
5. Base failures (`mock-boundary` T-13, `role-lens-call-budget` nfr_001, `assistant-offline`, `assistant-outside-send`) are recorded in the notes with the coordinator's evidence, no change (fixed).

## Blocking
None.

## Worth fixing
- Nothing is committed. A person or the coordinator commits by cause (`T### [FR-###] summary`) before the PR, and must not commit `test-results/`.
- `connectors/dynamics-365/SPEC.md:98` still says the seed's `permittedViewers` gives each user what Dynamics 365 would. After this round the seed's own list is `seedViewers`. Wording only; behaviour is correct.
- The dynamics mock reads `seedViewers` with no check that it exists. The one fault fixture in `sys-015` (and the matching one in `sys-019`) has none, but both stores return before `viewersOf` for a fixture, so nothing breaks (Observed in `store.ts`). A real record that lost its `seedViewers` would throw, not fail closed. The seed schema marks the field optional (`f039-seed.schema.json`), so this is not enforced there. Consider making the mock treat a missing list as "only the responsible person".
- The G5 pack should cite the command for each run-alone result and say which parts of WVR-E2E-01 ran (the coordinator runs the full `npm test`).

## Checked and found sound
- `derive-seeds.ts`: `permittedViewers: item.permittedViewers` and `seedViewers: seedViewersOf(item)` give the agreement the test needs, with a comment saying why.
- Seeds: `sys-015` has 51 `seedViewers` against 52 `permittedViewers` (the 1 difference is the fault fixture); `sys-019` 31 against 32 (the same). Consistent.
- The mocks' `rules.ts` and `description.ts` (DYN-02 text) match the code; the mock specification text is updated to match.
- `con-19-faults.test.ts` and `f039-dynamics-mock.test.ts` assert on exact per-user visible sets, so they would fail if `seedViewers` were wrong.
- No credential-like values, real data, live connector, Graph scope or region change in the diff. `AGENTS.md`, `CLAUDE.md` and human-owned `governance/**` are not touched by the run.

## Assumed defaults for the approver
None.
