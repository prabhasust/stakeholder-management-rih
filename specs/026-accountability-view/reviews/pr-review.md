# Independent review: pr gate

Pass: 1

Blocking findings: 4

Scope: F-026 Accountability view, branch `sdd/F-026` (working tree against HEAD). Reviewed against E06 and `prompts/author-self-check.md` (Implement). Evidence is **Observed** by reading files and listing directories. I did not run the test suites: the command was refused in this review session, so no test result is claimed here.

## Blocking
- `specs/026-accountability-view/tasks.md` (61 of 64 tasks unticked; 3 ticked, T001 to T003): the branch builds almost none of the feature. Only the contract test (`tests/contract/accountability-bff-contract.test.ts`), the reply validator (`tests/helpers/accountability-reply-validator.ts`), the perf Playwright config, the `package.json` script and the generated `accountability-types.ts` exist. Fix: build T004 to T063 (pack, rules, three BFF doors, web list and board, access evidence), then re-present at G5.
- Backend and pack are absent (FR-001 to FR-012, FR-017 to FR-020, SC-001 to SC-010). Observed: there is no `services/bff/src/accountability/` (the directory list shows `commitments`, `risks`, and others, but no `accountability`); `data/synthetic/` has no accountability items or answer key and no `ACV-` case ids; `data/synthetic/config/pack.json` is still 2.16.0 where the spec calls for 22 new items (6 issues, 10 commitments, 6 risks) in 2.17.0. Counted against the spec: 0 of 22 new items produced. Fix: implement the generator extension, answer key, records-mock operations, and doors, test-first.
- `apps/web/src/features/accountability/` holds only `accountability-types.ts` (374 lines, generated). There is no list, board, filters, empty or error state, navigation entry or route, so the navigation item is still not built (FR-011, FR-013, FR-014, FR-015, Stories 1 to 4). The G6 pack and `implementation-notes.md` agree that nothing else exists. Fix: build the screens from F-050/F-051 parts, then add the screenshots the G5 pack requires (six, light/dark/contrast, list and board).
- `specs/026-accountability-view/tasks.md` lines 236 to 238 (T064): the converge step appended a task to `tasks.md`, which the implementer may change only by ticking boxes (AGENTS.md rules). The check may therefore report G4 as STALE; a person must re-approve G4 here. T064 is also a real defect for the build: `tests/helpers/pack-version.ts` has `BASE_PACK_VERSION = "2.15.0"`, so a pack of 2.17.0 will not match until it is set to `2.16.0` (CR-F026-05). Fix: a person re-approves G4, or moves T064 into `implementation-notes.md` and the plan.

## Worth fixing
- `specs/026-accountability-view/implementation-notes.md`: it still contains a "Stopped here" section and a "Continuation run" section recording that a subagent was refused Bash and that no task was built. These are history, but a reader will take them for current status. Tidy them when the build resumes.
- `governance/packs/026-accountability-view/G6-pack.md` is a converge pack ("not converged"), and no G5 pack exists, so there is no "How to read this change" note tied to a PR. The note in `implementation-notes.md` covers T001 to T003 only.
- `tests/contract/accountability-bff-contract.test.ts` (142 lines, 10 tests): the tests assert real things (undeclared properties refused, 401/403/429/503 per operation, `$ref` resolution, a reply with an extra property is refused, an undeclared status is refused). They test the contract only; no behaviour test exists for any FR yet, as nothing is built.
- `tests/performance/playwright.accountability.config.ts` names `testMatch: "accountability-pages.perf.ts"`, and that file does not exist, so `npm run test:perf:accountability` would run no test. It is T003's scope, but the script is advertised before it can work.
- `implementation-notes.md` says the F-021 pack test fix (667727dc) is merged in; I did not re-run `tests/integration/commitment-pack.test.ts`.

## Checked and found sound
- Changes are confined to the task scope of T001 to T003: no human-owned file (`governance/**`, `AGENTS.md`, `.github/**`, `prompts/**`) was changed by the run; the differences from `chore/sdd-factory-setup` in `governance/` are the feature's own packs and a stop note.
- `package.json`: the new script and the extra `generate:api-types` step only add the F-026 contract; the existing steps are unchanged. No new dependency.
- `tests/contract/record-door-conventions.test.ts`: the only change adds the F-026 contract to the checked list, as the approved T001 says.
- No secret, real data, region outside Australia or live connector appears in the files reviewed.
- Recorded baseline in the notes (132 issues, 98 commitments, 59 risks, pack 2.16.0) matches the figures in tasks.md T002.

## Verdict
Not ready: 4 blocking. The work is a partial start (3 of 64 tasks), not a candidate for G5. Run the implement stage for T004 onward, in several sessions, then converge again.
