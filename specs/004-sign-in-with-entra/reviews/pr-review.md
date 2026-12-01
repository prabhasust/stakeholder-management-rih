# Independent review: pr gate

Pass: 2

Blocking findings: 1

Gates before this one: G4 and G3 checked with `check_gate.py --no-chain`; both passed (WVR-001 waiver noted). I relied on those records. `tasks.md` differs from the G4 version only by ticked boxes (Observed: the diff shows no other changed line).

## Earlier findings (pass 1)
| # | Finding | Status |
|---|---|---|
| B1 | Build covers 20 of 141 tasks | **Not fixed, narrowed.** 115 of 141 are ticked (counted: 26 `[ ]`: T104, T105-T125, T138-T141). See the blocking item below. |
| B2 | Nothing committed, no "How to read" note, no G5 pack | **Settled by decision.** `review/pr-feedback-1.md` says the driver commits and the note and pack are written when the last task is done. Still absent because T138 and T139 are not done; covered by the blocking item. |
| W1 | `implementation-notes.md` says "None yet" for architecture.md | Fixed (line 33 and the T133 row say which stage and task produced each part). |
| W2 | T013 test never seen failing | Fixed (line 95 records a missing-module run and a stub run, 3 of 5 failing). |
| W3 | T017 second half | Fixed (line 89 maps it to T022, T028, T029). |
| W4 | Ajv `strict: false` | Fixed (`environment-profile.ts:87`, `strict: true`; the two relaxations match the test helper and say why). |
| W5 | Schema path relative to the working directory | Fixed (I checked for `import.meta` use in the file; not run from another folder). |
| W6 | Certificate expiry | Fixed (`create-local-certificate.ts:23-25`, `-checkend`). |
| W7 | `run-manager.ts` cap exceeded | Fixed (`run-manager.ts:80-83` throws when only the default run is left). |
| W8 | Verifier audience comment | Fixed (`mock-token-verifier.ts:4-5`). |
| (feedback 7) | `.sdd/**` excluded from tests | Fixed (`vitest.config.ts:8`). |

## Blocking
- `specs/004-sign-in-with-entra/tasks.md` T104 to T125, T138 to T141 (User Story 5, the generated identity seed): not built, and the run stopped at T104 as the task list says (F-048 not merged; the stop note `governance/stops/2026-12-01-004-sign-in-with-entra-t104-f048.md` states this). Approving the pull request now would merge F-004 without FR-024 to FR-033 and the outcomes that depend on them: no directory seed of 45 `evo-sim` and 25 `gov-sim` users (70 accounts), no answer key, no generation log, no review-record check, pack version still 1.0.0 (T120 moves it to 1.1.0), and no acceptance tests on a real seed (T113 to T115). Also absent: the "How to read this change" note (T138, E06 check 7), the recorded five-command run (T139) and the G5 pack. Fix: a person must decide between (a) wait for F-048, restart from T104 under G10, and review at G5 when the list is done; or (b) split the feature as the stop note's option 2 says, with a re-scoped task list and G5 pack for everything except US5. I will not choose.

## Worth fixing
- `tests/security/foundation-scan.test.ts` (last `it` of "F-001 foundation security scan"): the F-001 scan was narrowed from "name followed by `:` or `=`" to "name followed by a quoted value of six or more characters". It now misses an unquoted assignment such as `password = fromSomewhere` and a quoted value under six characters. The run discloses this. Fix: the approver accepts it knowingly, or keeps the old pattern and allows the named sign-in variables explicitly.
- `.dependency-cruiser.cjs` has no rule limiting `@azure/msal-*` to `apps/web/src/shared/direct/`; the test reads the tool's output instead. The file is human-owned, so this is for a person (stop note, "Things a person should look at").
- The identity mock's added CORS, `Retry-After` exposure and extra MSAL token-request fields are in neither `mock-specification-identity.md` nor `identity-mock.openapi.yaml`, so the contract and the mock now differ. A person should add them.
- `implementation-notes.md` and the stop note say the end-to-end tests start the suite in the test process, not by `npm run start:local`. State plainly in the pull request that `start:local` is therefore not exercised by an automated test.
- The Playwright config uses an installed Google Chrome; another machine needs `npx playwright install chromium` once. Say so in the run book if it is not already there.
- `check_traceability.py` has not been run (stop note). Run it at T139.

## Checked and found sound
- Observed this session: `npm run build` passed; `npm run lint` and `npm run type-check` exited cleanly; `npm test` 90 files, 415 tests passed; `check_graph_scopes.py` 0 problems; `check_residency.py` 0 region problems (12 locations unrecorded, a warning that was there before). I did not run `npm run test:e2e` (the stop note reports 22 of 22; **Inferred** for me) or a security scan beyond the vitest security tests.
- Human-owned files: `git diff HEAD --stat` for `AGENTS.md`, `CLAUDE.md`, `governance`, `.github`, `prompts` and `.dependency-cruiser.cjs` is empty. The new file under `governance/stops/` is run output.
- No secret, private key or signed token in the code I grepped. The web app keeps its sign-in cache in `sessionStorage` only, has no Graph call and no client secret. The new F-004 secret scan checks for private key blocks, signed tokens and `client_secret` values.
- The new boundary tests do assert: no import from `mocks/` in `apps`, `services` or `connectors`; the backend's dependency graph reaches no file in `mocks/` (with a floor on modules cruised so an empty graph cannot pass); and the built web bundle holds none of five identity-mock markers.
- Pass-1 fixes in `run-manager.ts`, `environment-profile.ts`, `create-local-certificate.ts` and `mock-token-verifier.ts` are in the code and match the feedback.
- No connector set to `live` found in a grep of `connectors/entra-directory` and `services/bff/src` (the grep reached only the web app; the other two folders returned no output through the shell, so this is a partial check).

## Assumed defaults for the approver
None raised in the code reviewed.

## Verdict
Not ready for approval as a complete F-004: 1 blocking (a person decides: wait for F-048 or split the feature).
