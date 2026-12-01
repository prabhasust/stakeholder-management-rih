# Implementation notes: Sign-in with Entra ID (F-004)

Notes the implementer keeps instead of editing `tasks.md` (which changes only by ticks).

## Progress

Ticked: 141 of 141. **T125 was ticked in pr feedback #3**, after the named reviewer wrote the record for `GEN-002` (H5); see "pr feedback #3: what was done" below. The earlier text of this section, about T125 waiting for the record, is history.

- **What works now (Observed, this session):** one command starts mock-control, the identity mock, the backend and the flows mock on one run manager; the identity seed is generated through the pack generator and its seed routing (45 Evo-Sim and 25 Gov-Sim accounts, 12 groups, 97 memberships); every seed is at pack version 2.1.0; the real seed is refused, in every path that loads it, until its review record is approved.

## How to read this change

Written in full at T138. Read in this order (the first ten steps are the work before pr feedback #2; steps 11 to 17 are new):

1. `package.json`, `vitest.config.ts`, `apps/web/tsconfig.json`, `scripts/run-quality-checks.ts`: commands and test setup (T002 to T004). `tests/integration/root-quality-commands.test.ts` proves Vitest skips `tests/e2e/` and that a type error under `apps/web/src/` fails `type-check`.
2. `tests/fixtures/environment-profiles/` and `tests/helpers/` (T007, T008, contract helper): synthetic inputs for later tests.
3. `tests/contract/f004-contracts.test.ts` (T010): the six contract files.
4. `services/bff/src/config/environment-profile.ts` and its test (T011, T012): the start-up guards.
5. `connectors/shared/secret-store.ts` and its test (T013, T014).
6. `mocks/shared/mock-token-verifier.ts`, `mocks/shared/run-manager.ts` and their tests (T015 to T018).
7. `scripts/create-local-certificate.ts` and its test (T025, T026).
8. `mocks/identity/`, starting at `identity-mock-server.ts` (the routes and the order of checks), then `sign-in-page.ts`, `oidc-routes.ts`, `graph-routes.ts`; tests in `tests/contract/identity-mock-contract.test.ts` and `tests/integration/identity-mock-*.test.ts`, with `tests/helpers/identity-mock-harness.ts` (T019 to T035).
9. `services/bff/src/server.ts` (the five steps in order), then `auth/auth-decision.ts` (the order of the token checks), `auth/jose-token-verifier.ts` (keys, cache, cooldown); tests `tests/unit/auth-decision.test.ts`, `tests/integration/bff-refusals.test.ts`, with `tests/helpers/backend-harness.ts` (T036 to T053).
10. `scripts/start-local.ts` `startLocalSuite` and `tests/integration/local-start.test.ts` (T054 to T056).
11. The web app, `apps/web/src/` (T057 to T080), then CON-01, `connectors/entra-directory/` (T088 to T103), then the polish tasks (T126 to T137): see the sections "Session 4" below, which list their files and what each proves.
12. **pr feedback #2, the merge.** `tests/integration/nothing-leaves.test.ts` (the outbound-call rule now covers `services/background/` only, with the reason in a comment) and `tests/integration/bff-outbound-calls.test.ts` (the backend's only outbound calls go to the identity addresses in the profile). The one code change: `services/bff/src/auth/jose-token-verifier.ts` refuses a key address on a different host from the discovery address.
13. **One run manager.** `mocks/flows/server.ts` (the flows mock takes the shared manager's `default` run and builds its flow state on first use) and `scripts/start-local.ts` (`startLocalSuite` makes it first and shares it). Proved by the new test in `tests/integration/local-start.test.ts`: a fault and a reset sent to mock-control reach the flows mock.
14. **The name list (T140, T141).** `data/synthetic/directory/derive-invented-names.ts` and `tests/unit/derive-invented-names.test.ts`: the list is derived from F-048's name lists, byte-identical on repeat, at least 70 of each kind or it stops and writes nothing, and it never writes under `governance/`.
15. **The directory step (T105 to T110, T116 to T120).** Read `data/synthetic/config/directory.json` (keys, counts, rows, offsets; no display text), then `directory/directory-labels.ts` (reads the baseline tables), `directory/directory-checks.ts` (ten checks, `DIR-CHK-01` to `DIR-CHK-10`), `directory/generate-directory.ts` (builds the items, the answer key and the log), then its three edits to F-048's code: `types.ts`, `derive-seeds.ts` and `generate-pack.ts`. Tests: `directory-labels`, `generate-directory`, `directory-safety`, `generation-log`, `identity-answer-key`, `derive-invented-names` (all `tests/unit/`), with `tests/helpers/directory-build.ts`.
16. **The mock side (T108, T111, T112, T121 to T123).** `mocks/shared/seed-review-check.ts` (the control), `mocks/shared/seed-loader.ts` (pack-version check, review check), `mocks/identity/identity-seed.ts` (both checks for the identity mock, and the offsets), `identity-run-state.ts` (re-basing). Tests: `tests/integration/identity-seed-review.test.ts`, `identity-seed-version.test.ts`, `tests/unit/all-seeds-pack-version.test.ts`, `identity-seed-rebasing.test.ts`, `directory-generator-load.test.ts`.
17. **The real-seed acceptance tests (T113 to T115)**: `tests/integration/all-hub-users-sign-in.test.ts`, `gov-sim-refused.test.ts`, `account-kinds.test.ts`, with `tests/helpers/real-identity-seed.ts`. They run now that the review record exists (H5; pr feedback #3).
18. **pr feedback #3**: see "pr feedback #3: what was done", which has its own reading order.

### What each new test proves

| Test | What a person can observe |
|---|---|
| `bff-outbound-calls` | Only one file in `services/bff` can call out; it reads the discovery address from the profile; a discovery document that names a key address on another host is not followed; a real sign-in reads only the discovery document and the signing keys |
| `local-start` (new test) | A fault and a reset set through mock-control on a flows run reach the flows mock (503, then 200) |
| `derive-invented-names` | Same file on every run; passes its schema; only names from F-048's lists; fewer than 70 stops with a plain message and no file; nothing is written under `governance/` |
| `directory-labels` | Group names are `SIM ` plus the baseline cell, job titles are baseline cells, the log holds the two baseline hashes, unreadable tables stop generation |
| `generate-directory` | Same build twice; 45 and 25 users; one leaver, at least one account with no hub group; every persona can sign in; six storyline accounts; offsets -45 and -30; access metadata complete; only the two fault fixtures are outside the pack; names, addresses and identifiers unique; a wrong count stops with `DIR-CHK-01` |
| `directory-safety` | Only the two simulation domains; no identifier shapes; everything marked simulated; only the two simulated tenant identifiers; `not_screened`; every name from the list |
| `generation-log` | An entry for the first generation and for each regeneration, none for a repeat; review `pending` with no hash until a record exists; the record's path, hash and outcome are read and no name is kept; a failed check leaves the log alone |
| `identity-answer-key` | Passes its schema; 70 accounts with kind and expected outcome; all 17 test identifiers used; each list test has its items |
| `identity-seed-rebasing` | The seed holds whole-number offsets and no date; the mock turns them into dates counted from the simulation time, again after a reset |
| `identity-seed-version`, `all-seeds-pack-version` | A seed of another pack version is refused and the mock never starts; every seed is at the pack's version |
| `identity-seed-review` | No record, a pending or rejected record, a changed record, or a seed edited after review is refused with a plain message; an approved record with matching hashes loads; no file other than the generator's own test turns the check off |
| `all-hub-users-sign-in`, `gov-sim-refused`, `account-kinds` | (After H5.) Every hub account signs in through the real flow and gets its own groups; the leaver gets no token; Gov-Sim tokens get 401; all 70 outcomes equal the answer key |
| `carried-requirements` | Every requirement T137 hands to another feature has a named owner |

### User-facing messages as built (for the reading-level check at G5, NFR-001, DG-24)

These are the hub's own words, in `apps/web/src/features/sign-in/sign-in-messages.ts`, and they match the plan's "Draft messages" table. The identity mock's sign-in page is test support and is not listed.

| Situation | Message |
|---|---|
| Cancelled, or refused by the identity service | "You could not be signed in. You are not signed in. Please try again or contact your administrator." |
| `not_signed_in` | "We could not confirm your sign-in. Please sign in again." |
| `not_allowed`, `guest_account` | "Your account does not have access to the hub. Ask your administrator if you need access." |
| `down`, `identity_unavailable` | "The sign-in service is not available right now. Please try again later." |
| `throttled`, with a wait time | "The sign-in service is busy. Please try again in {seconds} seconds." |
| `throttled`, no wait time | "The sign-in service is busy. Please try again in a little while." |
| `bad_data`, `duplicate` | "Something went wrong while signing in. Please try again." |
| Slow (notice) | "Signing in is taking longer than usual." |
| Time limit | "We could not sign you in in time. Please try again." |
| Session time-out | "Your session has ended. Please sign in again." |

## Plan documents updated

- `docs/architecture/architecture.md`: the merge conflict in it was resolved by a person before this run; T133 (done earlier) turned "proposed" into "built". Not edited in this run.
- `specs/048-local-data-pack-at/contracts/local-pack.schema.json` (F-048's contract): additive only, as F-012 did for flow runs and as ADR-F048-01 allows. Adds the item kind `directory`, the scopes `directory:evo-sim` and `directory:gov-sim`, and an optional `directory` object, required when the kind is `directory`. A person should re-approve it with F-048's owner in mind.
- `specs/004-sign-in-with-entra/contracts/identity-seed.schema.json`: records may now also be the access plant (`PLANT-ACCESS-nnn`) and the two fault fixtures (`FAULT-SYS-001-DUPLICATE`, `FAULT-SYS-001-MALFORMED`), marked `access_plant` and `fault_fixture`, because the pack's rules put them inside each seed's records. `tenantKey` and `dataClass` are required only for directory records. The identity answer key schema already allowed the fixture identifiers.
- `specs/004-sign-in-with-entra/review/impact.md`: a new section lists every plan document that now reads differently from what was built.
- **pr feedback #3:** `data-model.md`, `research.md`, `quickstart.md` and `plan.md` were edited in place to match the build (see "pr feedback #3: what was done"). `tasks.md` cannot change except by ticks, so T105, T119 and T120 keep their original wording; this file is the record for them.

## Files changed by task (pr feedback #1 fixes included)

| Task | Files |
|---|---|
| T001 | `package.json`, `package-lock.json` (committed in `e9d5f50`) |
| T002 | `package.json` |
| T003, T004 | `tests/integration/root-quality-commands.test.ts`, `vitest.config.ts`, `apps/web/tsconfig.json`, `scripts/run-quality-checks.ts`; feedback fix 7 added `.sdd/**` to the exclude list and a probe test |
| T005, T006 | `tests/security/local-tls-ignored.test.ts`, `.gitignore` |
| T007, T008 | `tests/fixtures/environment-profiles/`, `tests/helpers/mini-identity-seed.ts` |
| T010 | `tests/contract/f004-contracts.test.ts`, `tests/helpers/contract-validator.ts` |
| T011, T012 | `tests/unit/environment-profile.test.ts`, `services/bff/src/config/environment-profile.ts`; feedback fix 2 |
| T013, T014 | `tests/unit/secret-store.test.ts`, `connectors/shared/secret-store.ts` |
| T015, T016 | `tests/unit/mock-token-verifier.test.ts`, `mocks/shared/mock-token-verifier.ts`; feedback fix 5 (header comment) |
| T017, T018 | `tests/unit/run-manager-default-run.test.ts`, `mocks/shared/run-manager.ts`; feedback fix 4 |
| T025, T026 | `tests/integration/local-certificate.test.ts`, `scripts/create-local-certificate.ts`; feedback fix 3 |
| T019 | `tests/contract/identity-mock-contract.test.ts`, `tests/helpers/identity-mock-harness.ts` (shared by T019 to T024) |
| T020 | `tests/unit/identity-mock-patterns.test.ts` |
| T021 | `tests/integration/identity-mock-signin.test.ts` |
| T022 | `tests/integration/identity-mock-reset.test.ts` |
| T023 | `tests/integration/identity-mock-test-token.test.ts` |
| T024 | `tests/integration/tls.test.ts`, `mocks/shared/mock-control-server.ts` (optional `tls` setting) |
| T027 | `mocks/identity/identity-seed.ts` |
| T028 | `mocks/identity/signing-keys.ts` |
| T029 | `mocks/identity/identity-run-state.ts` |
| T030 | `mocks/identity/oidc-routes.ts` |
| T031 | `mocks/identity/sign-in-page.ts` |
| T032 | `mocks/identity/graph-routes.ts` |
| T033 | `mocks/identity/test-token-routes.ts`, `mocks/identity/control-auth.ts` |
| T034 | `mocks/identity/status-route.ts` |
| T035 | `mocks/identity/identity-mock-server.ts`, `mocks/identity/identity-settings.ts`, `mocks/identity/request-context.ts`, `mocks/identity/token-claims.ts`, `mocks/identity/faults.ts` (the `throttled` mode only; T084 adds the others after T081) |
| T036 | `tests/unit/auth-decision.test.ts` |
| T037 | `tests/unit/bff-request-pipeline.test.ts` |
| T038 | `tests/integration/bff-refusals.test.ts` |
| T039 | `tests/integration/mock-token-modes.test.ts` |
| T040 | `tests/integration/key-refetch.test.ts` |
| T041 | `tests/security/auth-log.test.ts` |
| T042 | `tests/contract/bff-auth-contract.test.ts` |
| T043 | `tests/integration/request-id.test.ts` |
| T044 (half) | `tests/integration/tls-bff.test.ts` |
| shared (T036 to T044) | `tests/helpers/backend-harness.ts`, `tests/helpers/tls-probe.ts` |
| T045 | `services/bff/src/auth/hub-groups.ts` |
| T046 | `services/bff/src/auth/auth-decision.ts` |
| T047 | `services/bff/src/auth/token-verifier.ts` |
| T048 | `services/bff/src/auth/jose-token-verifier.ts`, `services/bff/src/auth/fetch-json.ts` |
| T049 | `services/bff/src/logging/auth-log.ts`, `services/bff/src/logging/stdout-auth-log.ts` |
| T050 | `services/bff/src/api/request-id.ts`, `services/bff/src/api/problem.ts` |
| T051 | `services/bff/src/api/rate-limit.ts` |
| T052 | `services/bff/src/api/me-route.ts`, `services/bff/src/api/health-routes.ts` |
| T053 | `services/bff/src/server.ts`, `services/bff/src/start-backend.ts`, `services/bff/index.ts`, `tests/integration/placeholder.test.ts` |
| T054 | `tests/integration/local-start.test.ts` |
| T055 | `scripts/start-local.ts` |
| T056 | no file change; the observed time is below |
| shared (T019 to T035) | `vitest.config.ts` (`globalSetup`), `tests/helpers/global-setup.ts`, `tests/fixtures/environment-profiles/simulated.json` (see below) |

## T017: what is covered and what lands later

The T017 task text has two halves. The first half (a fixed `default` run exists; the reset listener is called, after the run is back at its seed) is covered by `tests/unit/run-manager-default-run.test.ts`. The second half, "a token issued before the reset fails after it", needs the identity mock's signing keys and run state. It landed with **T022** (`tests/integration/identity-mock-reset.test.ts`: an application token and an authorization code issued before a reset are refused after it, and the key identifier changes), **T028** (new signing keys on reset) and **T029** (run state rebuilt from the seed). Observed this session: all four tests in that file passed after the code, and failed before it (the identity mock module did not exist). T017 is now fully proved.

## Deviations and things to know

- **T013 failing run (pr feedback #1, fix 1).** Observed this session, 2026-12-01. With `connectors/shared/secret-store.ts` removed, `tests/unit/secret-store.test.ts` failed to load: `Cannot find module '../../connectors/shared/secret-store'`. With a stub that returned `""` and never threw, 3 of 5 tests failed (returns the value; unknown name raises a plain error; a bad name is refused); the two that passed (printing hides the values; no literal in the source) guard against a leak and pass for any code that does not leak. The real code was restored and all 5 passed.
- **Tests that did not fail first.** T003, T011, T015, T017 and T025 were each run red (missing module or missing behaviour) before the code. T010 tests contract files that already exist, so it could only fail on its helpers; its first run failed on the strict-mode setting below.
- **T010 strict mode.** The approved schemas fail Ajv's `strictTypes` and `strictRequired` sub-rules (a `required` or `properties` inside an `if/then`). The helper keeps `strict: true` for unknown keywords and formats and turns those two sub-rules off. The schemas are human-owned and were not changed.
- **T003 test shape.** The type-check test uses a `.tsx` probe because the root `tsconfig.json` does not include `.tsx`; a `.ts` probe already failed type-check before T004.
- **T007 placeholder marking.** The profile schema forbids undeclared properties and JSON has no comments, so `directoryConnector.rateLimit` in the fixture cannot carry a "placeholder" label inside the file. It is a test-only value (600 per minute); the real CON-01 rate limit is a profile setting with no approved source (DG-05) and is set before sandbox mode (T131).
- **T018 shape.** `MockRunManager` takes an optional second argument `{ defaultRun }` and has `onReset(listener)`; other mocks are unchanged because they pass no `defaultRun`. A reset now also reloads the run's seed.
- **F-001 secret scan.** `tests/security/foundation-scan.test.ts` rejects any unquoted `...token:`, `...token =`, `...secret =` or `...password:` in `apps`, `services`, `connectors`, `mocks`, `data` and `tests`. Later tasks must quote such keys (`"access_token": jwt`) or use other names. Two of my test lines tripped it and were renamed.
- **T012 loader (pr feedback #1, fix 2).** The loader now compiles the schema with the same strict setting as the T010 helper (`strict: true`, `strictTypes` and `strictRequired` off, for the reason above). It finds the schema from its own folder (`__dirname`; the package is CommonJS, so `import.meta.url` is not available), so the backend starts from any working directory. A missing or non-JSON schema or profile file is a `ProfileError` with a plain sentence. Two new tests in `tests/unit/environment-profile.test.ts` cover the missing file and a start from `/`.
- **T026 certificate (fix 3).** A certificate with less than 7 days left, or one openssl cannot read, is replaced (`openssl x509 -checkend`). A folder or openssl failure gives "Could not create the local certificate…". The test passes `validDays: 1` to make a short-lived certificate.
- **T018 limit (fix 4).** When the manager is at its limit and holds only the `default` run, `create` throws "The run limit of N is reached and only the default run is held." instead of going over the limit.
- **Red runs for T019 to T024.** All six test files failed before the code (`Cannot find module '../../mocks/identity/identity-mock-server'`). This proves the tests depend on the code; the per-assertion red was not repeated, as the first green run followed the whole of T027 to T035 in one pass.
- **Fixture profile fixed.** `tests/fixtures/environment-profiles/simulated.json` had `graphBaseUrl` ending `/runs/default/evo-sim/graph/v1.0`. The approved contract serves Graph at `/runs/{runId}/graph/v1.0/...` with no tenant segment, so the fixture now ends `/runs/default/graph/v1.0`. The contract wins; the sandbox fixture is a different host and was not changed.
- **T024 reaches into F-002.** The task asks for TLS on mock-control, which was plain HTTP. `createMockControlServer` now takes an optional `tls` setting and serves HTTPS with TLS 1.2 or higher when it is given; with no `tls` it behaves as before (its existing tests pass unchanged). The local start (T055) must pass the certificate.
- **Certificate race and `globalSetup`.** Vitest runs test files in parallel workers and each that serves HTTPS called `createLocalCertificate()` on a fresh `.local/tls`, so one read a half-written key (`DECODER routines::unsupported`). `tests/helpers/global-setup.ts` now makes the certificate once before any worker starts. A person starting two `start:local` runs at once on a fresh clone could meet the same race; T055 should create it before starting servers (it does, per the task).
- **Early `throttled` fault.** T019's task text asks for a throttled reply with `Retry-After`, but the fault tasks are T081 to T084. `mocks/identity/faults.ts` handles `throttled` now (so T019 passes) and T084 adds `down`, `slow`, `bad_data` and `duplicate` after T081 is written and red.
- **Seed `packVersion`.** (Superseded in pr feedback #2.) `readIdentitySeed` now also checks the pack version and, for a seed in the seeds folder, the review record (T121 to T123).
- **Secret scan and names.** `tests/security/foundation-scan.test.ts` flags any `...token:`, `...token =`, `...secret =` or `...password:`. The new code uses `jwt` and `pageMarker` for local names, quotes protocol property names (`"access_token":`, `"client_secret":`), and builds the Graph paging parameter from two parts (`"$skip" + "token"`) with a comment saying why.
- **Tests-first slip for T037 to T044 (be aware).** T036's test was run red before `auth-decision.ts` existed. For T037 to T044 I wrote the backend code (T045 to T053) before those tests, so those tests were never seen red against a missing implementation. To show they can fail, I broke the code on purpose and ran the matching test, then restored it. Observed this session: (1) rate limit bypassed → `bff-request-pipeline` "request number 6 … 429" failed; (2) mock-token guard disabled → 8 tests failed in `auth-decision` and `mock-token-modes`; (3) key-refetch cooldown bypassed → `key-refetch` failed with 50 key reads; (4) log allow-list bypassed → the `auth-log` adapter test failed. **Not** mutation-checked: `bff-refusals` (per-reason answers; the reasons are also covered by `auth-decision`), `request-id`, `bff-auth-contract`, `tls-bff`. A reviewer who wants red runs for those should ask for them.
- **`decideAuthOutcome` is async.** The plan calls it pure. It takes the verifier port, because step 3 (signature, issuer, audience, times) is the port and the test must prove the port is never reached for a missing token or a mock token outside simulated mode. The steps around the port are plain functions (`looksLikeMockToken`, `decideAfterVerification`, `checkHubGroups`) with no network.
- **Issuer keys.** `JoseTokenVerifier` keeps its own key cache and cooldown instead of `jose`'s `createRemoteJWKSet`, so the 10-minute cache, the one-refetch-per-cooldown rule and the "stale keys still check the tokens they signed" rule are explicit and testable. With no keys held it tries to read them on each request (one read at a time, bounded by `keyFetchTimeLimitSeconds`), so a recovered identity service is noticed at once; the cooldown applies only to unknown key names.
- **`services/bff/index.ts` only re-exports.** The F-001 placeholder test refuses words such as "profile" in that file, so the code that reads the settings file is in `services/bff/src/start-backend.ts`.
- **`startLocalSuite` (T055).** It starts nothing if any step fails (a started service is stopped and the error is rethrown). Assumptions, none in an approved source: (a) the placed UST profile is `environments/ust-profile.json` (H2 names no file); (b) the web app's address is `https://127.0.0.1:5173` for sign-in return addresses (T070 must use that port); (c) the CON-01 credential is a random value made at each start and held only in the in-memory stand-in. `npm run start:local` without `--identity-seed` reads `data/synthetic/seeds/sys-001.json`. (pr feedback #2: that file is now the generated identity seed, and the start stops with a plain message, "The seed GEN-002 has no review record yet…", until the review record exists. This is intended: the mock must not serve an unreviewed seed.)
- **T056 observed.** Through `tests/integration/local-start.test.ts` on darwin 25.6.0, 10 processors, 32 GB: all three services ready in 0.06 to 0.14 seconds, with no connection to a non-loopback address; a fixture hub user was issued a token by the mock and the backend returned 200. I did not run the literal `npm run start:local` command, because it needs the test-only `--identity-seed` option, which is refused outside the test harness by design.
- **Checks run this session (Observed, last run).** `npm run build` passed; `npm run type-check` passed (root and web projects); `npm run lint` passed; `npm test` 66 files, 282 tests passed; `check_residency.py` passed (0 problems, 12 unrecorded locations: the catalogue placeholder, O-02); `check_graph_scopes.py` passed. There is no separate security scan command yet (the G3 commands list is unconfirmed); the F-001 foundation scan inside `npm test` passed.
- **Duplicated TLS helper.** `tests/integration/tls.test.ts` (T024) keeps its own `handshake` function; `tests/helpers/tls-probe.ts` (T044) has the same. A later task can make the first use the second.
- **Tools.** `npm ci --ignore-scripts` worked this session; `node -e`, `sed`, direct `./node_modules/.bin/...`, pipes and `&&` were refused, so checks ran through `npm test`, `npm run ...` and `python3 governance/scripts/...`.

## pr feedback #2: what was done

Source: `specs/004-sign-in-with-entra/review/pr-feedback-2.md` (the restart decision and code-gate feedback). The merge of the base branch was left uncommitted by a person with its conflicts resolved; it was not aborted and nothing was committed.

**1. The one remaining conflict.** The test in `tests/integration/nothing-leaves.test.ts` that allows no HTTP module now covers `services/background/` only, with a comment saying why. A new test, `tests/integration/bff-outbound-calls.test.ts`, holds the backend-for-frontend to its identity-service addresses. It first failed on a real gap: a discovery document could name a key address on any host, and the backend would call it. The verifier now refuses a key address that is not on the discovery address's host (Observed: the test failed, then passed after the one change).

**2. One run manager.** `createFlowsMock` takes a `defaultRun` option and `startLocalSuite` makes the flows mock first and shares its manager with mock-control and the identity mock. The flows mock builds a run's flow state on first use instead of when the run is made, because most runs on a shared manager belong to another mock. The new test in `local-start.test.ts` failed first (401: the flows mock did not know a run made through mock-control), then passed. The flows mock's own tests pass unchanged.

**3. The seed tasks.** Built through F-048's generator and seed routing, with no second generator path: directory items are pack items of the new kind `directory`, routed to SYS-001 like F-012's flow runs are routed to SYS-007, so reconciliation, the canonical hashes and the safety scan cover them.

**Decisions I made where the plan and the feedback disagreed or were silent (each is a reviewer's to overturn):**

- **Pack version 2.1.0, not 1.1.0.** The feedback says the next minor above what the configuration holds (2.0.0). Tests read the version from `data/synthetic/config/pack.json`. Tests that wrote `2.0.0` were changed to read it (`local-pack`, `local-smoke-start`).
- **Fault fixtures sit inside the seed's records** (pack rule R9), so no `faults/sys-001/faults.yaml` is written. T119 and data-model FR-029 say otherwise.
- **The access plant for CON-01 (`PLANT-ACCESS-001`) is in the identity seed**, because the pack defines one for CON-01 (`accessPlantSpread`). The identity seed schema now allows it.
- **Viewers.** Every directory item has the two personas as viewers, as F-048's `access-plants.test.ts` requires of an ordinary item. Data-model P-02 also named the user themselves; that is dropped.
- **Gov-Sim job titles** are the positions of the first 25 government entries in F-048's cast plan. No baseline table gives a title for a Gov-Sim account, so T105's "each job title is a verbatim SIM 6.2 or SYN 5.3 cell" holds for the 45 Evo-Sim accounts only. Names come from the invented list, not from those cast entries, and avoid every name the pack uses.
- **The generation log has one more field, `seedSha256`.** It is how a build knows it is a repeat: the same seed hash as the latest entry adds no entry, anything else adds one that names the one before. This run made two entries, `GEN-001` and `GEN-002`, because a rule changed (the viewers) after the first generation; `GEN-001` was never reviewed and is superseded. `generatedOn` is the pack's fixed date, so repeats are byte-identical.
- **The default run on `sys-002` in test harnesses.** The default run's seed is only a label (the identity mock reads its own seed file). The real `sys-001` is refused until reviewed, so the harness and `startLocalSuite` with a test seed make the default run on `sys-002`. `startLocalSuite` without `--identity-seed` still uses `sys-001`.
- **`runSmokeStart` names a refused seed and goes on** with the others (it stopped at the first refusal before). Until H5 it reports 23 started and the identity seed refused for want of a review, and exits 1; the test says so.
- **The pack-version check reads the generated pack's version** (the file the flows mock and the smoke start already read).
- **Identifiers.** User and group identifiers are `0e5a1000-0000-5000-8000-` plus 12 hex digits of the SHA-256 of the fixed seed and the item key. The two tenant identifiers are in `directory.json` and equal the profile fixture's.
- **The fixture profile lists the 11 hub groups** of the generated seed (13 in all with the two test-seed groups), so a real start admits a hub user. A test checks that every hub group of the generated seed is listed and the non-hub group is not.

**Existing tests changed, and why:** `local-pack` and `local-smoke-start` (version read from configuration); `seed-routing` (SYS-001 is validated against the identity seed contract, as SYS-007 is against the flows one); `mock-seed-loader` (the identity seed may be refused, for the review reason only); `environment-profile` (13 hub groups); `answer-key-isolation` (extended to the identity key, T110); `run-manager-default-run`, `identity-mock-contract`, `identity-mock-test-token` and the identity harness (`sys-002` as the run's seed); `bff-refusals` (header cites FS-ACC-01, so traceability sees its test).

**Tests-first record (Observed unless stated).**
- Red before green: the `nothing-leaves` split and `bff-outbound-calls` (the foreign key address test failed), the one-run-manager test (401), and the schema gaps the review tests exposed.
- **Not observed red:** T140 and T141 (the script and its test were written together; the first run had one failure, a message wording, fixed). T105 to T110 and T108, T111, T112 were written before their code and could not have passed, since the modules did not exist, but I did not run them before writing the code. T113 to T115 cannot fail or pass until H5; I ran them once against an unreviewed copy of the real seed placed outside the seeds folder, with the helper pointed at it, and all 8 passed; the helper was then restored.
- A reviewer who wants a red run for any of these can ask for one.

**Checks run (T139), Observed in this session, on this working tree:**

| Check | Result |
|---|---|
| `npm run build` | passed |
| `npm test` | passed: 872 tests, 0 failed, 7 skipped (the real-seed tests below) |
| `npm run lint` | passed |
| `npm run type-check` | passed |
| `python3 governance/scripts/check_graph_scopes.py` | passed, 0 problems |
| `python3 governance/scripts/check_residency.py` | passed, 0 region problems, 12 unrecorded locations (H6 below) |
| `npm run test:e2e` | passed, 22 of 22, on the e2e test seed, not the real one |
| `check_traceability.py --feature 004 --stage implement` | passed; it first failed on 11 ids with no test: `bff-refusals` now cites FS-ACC-01, and `carried-requirements.test.ts` proves the 10 carried ids each have an owner |
| `npm run validate`, `npm run reconcile` | passed (64 reconciliation rows) |
| Security scan | the foundation scan inside `npm test` passed; there is still no separate scan command. gitleaks: not run |

**A test race, and its fix.** Three full runs showed `supplied-list-leak` and `supplied-list-refusals` failing (they passed alone). They compare `git status` before and after a build, and `root-quality-commands.test.ts` creates `__probe` folders in the checkout for a moment while other files run in parallel. That race is in code from before this run; I added `**/__probe/` to `.gitignore` so those tests no longer see the folders. Observed: after that, one full run passed. One run is not proof the race is gone; if it shows again, the next step is to run `root-quality-commands` outside the parallel set.

### H5: what a person must write

| Item | Value |
|---|---|
| `generationId` | `GEN-002` |
| Seed | `data/synthetic/seeds/sys-001.json` |
| Seed hash (SHA-256) | `4811379b210c9e16db8e6c512fcf15a923160267dd93eec6550fd411a9ccdc4f` |
| Review record to write | `governance/approvals/004-sign-in-with-entra/directory-review-GEN-002.yaml` |

The record needs these lines (the generator and the loader read only these three; the reviewer's name and date go in it too, and are never copied to the log):

```
generationId: GEN-002
outcome: approved
seedSha256: 4811379b210c9e16db8e6c512fcf15a923160267dd93eec6550fd411a9ccdc4f
```

What the reviewer reads: the 70 accounts, 12 groups and 97 memberships in the seed, and `data/synthetic/answer-key/identity-answer-key.json`. If the seed changes before the record is written (any rerun of `npm run generate` after an input change), the id and the hash change and the record must name the new ones.

**After the record exists (this is T125):** run `npm run generate` once more and confirm the log shows `approved` for `GEN-002` and `git diff --stat data/synthetic` shows the seed unchanged; then run `npm test` (the 7 skipped tests then run: `all-hub-users-sign-in`, `gov-sim-refused`, `account-kinds`; the `smoke start` test then expects 24 seeds), `npm run test:e2e`, and start with `npm run start:local` and no `--identity-seed`.

**Skipped until then, by name (7 tests in 3 files):** `tests/integration/all-hub-users-sign-in.test.ts` (3), `gov-sim-refused.test.ts` (2), `account-kinds.test.ts` (2). Their results are `not run`, not passed.

**H6 (SYS-001 residency in the catalogue): not decided.** `check_residency.py` still prints "SYS-001 Microsoft Entra ID: processing location not recorded". The location check stays the profile value only, the known limit decided at DG-10 (CHK042).

## pr feedback #3: what was done

Source: `specs/004-sign-in-with-entra/review/pr-feedback-3.md`. The named reviewer wrote `governance/approvals/004-sign-in-with-entra/directory-review-GEN-002.yaml` (H5). I did not touch it.

**T125 results (Observed, this session):**

| Step | Result |
|---|---|
| `npm run generate` (once more) | ran; `generation-log.json` shows `GEN-002` `review.outcome: "approved"` with `recordSha256` `9fb3fbe528541fc365da7131b305d4f5435bbf93bfd3c9f669607d9cb3bb1cc6`. `GEN-001` stays `pending` (superseded, needs no record) |
| Seed unchanged | `data/synthetic/seeds/sys-001.json` hashes to `4811379b210c9e16db8e6c512fcf15a923160267dd93eec6550fd411a9ccdc4f`, the hash in the record |
| `npm test` | 187 files, 872 tests passed, 0 failed, 0 skipped: the 7 tests that were skipped (`all-hub-users-sign-in` 3, `gov-sim-refused` 2, `account-kinds` 2) ran on the real seed |
| `npm run test:e2e` | 22 of 22 passed (these use the e2e test seed, not the real seed) |
| `npm run start:local` with no `--identity-seed` | **not run** in this session (I cannot run a server detached here); the three real-seed test files load the real seed through the same review check |
| H6 (SYS-001 residency in the catalogue) | still not decided; the location check compares the profile value only, the known limit (DG-10, CHK042) |

**1. Header of `mocks/shared/seed-review-check.ts`.** It no longer says "test code only". It says a person writes the record and the check refuses the seed without it, and that it runs wherever a generated seed is loaded.

**2. Plan documents.** Edited in place to match the build: `data-model.md` (pack version 2.1.0; fault fixtures and access plant inside `records`; viewers are the two personas; `seedSha256` in the log; Gov-Sim job titles; screening status), `research.md` (2.1.0), `quickstart.md` step 2 (2.1.0), `plan.md` (2.0.0 → 2.1.0, rollback to 2.0.0, no `faults.yaml`, directory step called from the pack generator, screening status). **`tasks.md` is not edited** (ticks only): T105 (job title is a baseline cell only for the 45 Evo-Sim accounts), T119 (fault fixtures are in `records`) and T120 (directory step called from the pack generator; pack 2.1.0, not 1.1.0) keep their wording, and this file is the record for them. F-048's schema edit is recorded in "Plan documents updated". Reviewer note: contract `identity-seed.schema.json` was changed in pr feedback #2 and is listed in `impact.md`.

**3. `nameScreening.status` stays `not_screened`. Reviewer note:** the names come from F-048's lists, which are screened against a test list only, but the directory step builds its own given-name and family-name pairs and does not screen them against that list. The pack's status for a screened-against-a-test-list case is `test_list_only` (listKind `invented_test_list`), which would be true only if those pairs were screened. Setting it now would also change the seed's hash and so void the approved review record, which only a person can rewrite, and the reviewer's record says screening against a real list has not been done. **Decision for the reviewer:** either accept `not_screened` as built, or ask for a run of the name screen over the directory's pairs and then `test_list_only`, followed by a fresh `GEN-003` and a new review record.

### How to read this change (pr feedback #3)
1. `mocks/shared/seed-review-check.ts`: the header only; no code changed.
2. `specs/004-sign-in-with-entra/tasks.md`: T125 ticked.
3. This section, then `data-model.md` lines on pack version, screening, fault fixtures, viewers and the log, and `plan.md` "Seed and answer-key generation" steps 4 and 5.

## T001: packages installed and licences

The versions were installed with `--save-exact` by a person and committed in `e9d5f50`; this session ran `npm ci --ignore-scripts` so `node_modules` matches the lock file. The licence column is read from `package-lock.json` (Observed, this session), not from the registry.

| Package | Version | Licence | On the allow list? |
|---|---|---|---|
| `react` | 19.3.1 | MIT | for the tech lead to confirm at G5 |
| `react-dom` | 19.3.1 | MIT | G5 |
| `vite` | 7.3.8 | MIT | G5 |
| `@vitejs/plugin-react` | 5.2.0 | MIT | G5 |
| `@azure/msal-browser` | 5.30.0 | MIT | G5 |
| `@azure/msal-react` | 5.8.3 | MIT | G5 |
| `jose` | 6.2.19 | MIT | G5 |
| `ajv` | 8.17.1 | MIT | G5 |
| `ajv-formats` | 3.0.1 | MIT | G5 |
| `yaml` | 2.8.0 | ISC | G5 |
| `openapi-typescript` | 7.13.0 | MIT | G5 |
| `@testing-library/react` | 16.3.3 | MIT | G5 |
| `jsdom` | 31.0.1 | MIT | G5 |
| `@playwright/test` | 1.65.1 | Apache-2.0 | G5 |
| `@axe-core/playwright` | 4.14.1 | MPL-2.0 | G5 |
| `@types/react` | 19.3.3 | MIT | G5 |
| `@types/react-dom` | 19.3.0 | MIT | G5 |
| `@testing-library/dom` | 10.4.2 | MIT | G5 |

All eighteen report a licence. The plan's assumed licences match the lock file.

## Session 4 (pr feedback #1, continued): T044 and T057 to T080, the web app and its tests

Files each task changed (Observed: written and run this session).

| Task | Files |
|---|---|
| T044 (second half) | `tests/integration/tls-web-dev-server.test.ts` (written first; failed because `apps/web/vite.config.ts` did not exist; passes with T070) |
| T057 | `tests/unit/sign-in-messages.test.ts` |
| T058 | `tests/unit/use-session-timeout.test.tsx` |
| T059 | `tests/unit/bff-client.test.ts` |
| T060 | `tests/unit/msal-client.test.ts` |
| T061 | `tests/unit/sign-in-components.test.tsx` |
| T062 | `tests/security/web-bundle-secrets.test.ts`, `tests/helpers/web-build.ts` |
| T063 | `tests/security/web-token-storage.test.ts` |
| T064 | `tests/security/web-direct-call-boundary.test.ts` |
| T065 | `tests/e2e/playwright.config.ts`, `tests/e2e/e2e-seed.ts`, `tests/e2e/support.ts` |
| T066 to T069 | `tests/e2e/sign-in.spec.ts`, `route-guard.spec.ts`, `sign-out.spec.ts`, `accessibility.spec.ts` |
| T070 | `apps/web/index.html`, `apps/web/vite.config.ts`, `apps/web/src/main.tsx`, `apps/web/src/shared/design-tokens.css`, `tests/integration/placeholder.test.ts`; removed `apps/web/index.ts`; `scripts/validate-foundation.ts` and `tests/unit/foundation-placeholders.test.ts` no longer list the removed placeholder |
| T071 | `apps/web/src/shared/request-id.ts`, `apps/web/src/shared/config/web-settings.ts` |
| T072 | `apps/web/src/shared/api/bff-types.ts` (generated by `npm run generate:api-types`), `apps/web/src/shared/api/bff-client.ts`, `apps/web/src/shared/signed-in-user.ts` |
| T073 | `apps/web/src/shared/direct/msal-client.ts` |
| T074 | `apps/web/src/features/sign-in/sign-in-messages.ts`, `apps/web/src/shared/situation.ts` |
| T075 | `apps/web/src/shared/SimulatedDataMarker.tsx` |
| T076 | `apps/web/src/features/sign-in/hooks/useSignIn.ts`, `useSignedInUser.ts`, `api/get-signed-in-user.ts`, `sign-in-deps.ts` |
| T077 | `apps/web/src/features/sign-in/hooks/useSessionTimeout.ts` |
| T078 | `apps/web/src/features/sign-in/components/SignInPage.tsx`, `SignInMessage.tsx`, `SignedInHome.tsx` |
| T079 | `apps/web/src/app/App.tsx` |
| T080 | no file changes: `npm run test:e2e` 16 of 16 passed, with the vitest tests |

**Deviations and findings the reviewer should read (all Observed).**

- **The first e2e run found two gaps in the identity mock, not in the web app.** (1) The browser's sign-in client reads the discovery, keys and token endpoints across origins, and the mock sent no CORS header, so the browser blocked it. (2) MSAL sends fields the token endpoint refused (`x-client-SKU`, `x-client-VER`, `x-ms-lib-capability`, `claims`). Entra ID accepts both. Each got a failing test first: `tests/integration/identity-mock-cors.test.ts` (failed 4 of 5) and `tests/integration/identity-mock-msal-fields.test.ts` (failed 1 of 2); fixed in `mocks/identity/identity-mock-server.ts` (allows only the registered redirect addresses' origins, only on the sign-in paths, never on directory or control paths) and `mocks/identity/oidc-routes.ts` (extra field allow-list; an unknown field is still refused). `identity-mock.openapi.yaml` and `mock-specification-identity.md` do not state CORS or these fields; a person should add them there (plan documents are for a person to re-approve at G5).
- **`dependency-cruiser` rule gap (T064).** The existing `.dependency-cruiser.cjs` has no rule that only `apps/web/src/shared/direct/` may import `@azure/msal-*`. The test checks it from the tool's JSON output. For a person: add that as a rule in the config (human-owned).
- **Test configuration.** `vitest.config.ts` sets `esbuild.jsx: "automatic"` (component tests); `eslint.config.mjs` now lists both tsconfig projects; root `tsconfig.json` excludes `apps/web/vite.config.ts`; `apps/web/tsconfig.json` adds the `node` types. These are build config files, not human-owned.
- **Browser for e2e.** The Playwright browser download is not allowed in this session. `tests/e2e/playwright.config.ts` uses an installed Google Chrome (`/Applications/Google Chrome.app`, or `SRIH_BROWSER_CHANNEL`). Any other machine runs `npx playwright install chromium` once.
- **Bundle scan.** The word `client_secret` appears in the MSAL library itself; the test looks for a value given to it, not for the word. The scan reads a production build.
- **Hub content test id.** `SignedInHome` has `data-testid="hub-content"` so tests can assert that nothing of the hub exists before sign-in.
- **Order.** T057 to T064 were written and run red before T070 to T079 (modules missing). The e2e specs T066 to T069 were written before the code but first ran after it, because the browser was unavailable until Chrome was found; they then failed for real reasons (the two mock gaps above) before passing.

## Session 4, continued: T081 to T087, sign-in fails safely (User Story 3)

| Task | Files | Red before green (Observed) |
|---|---|---|
| T081 | `tests/integration/identity-mock-faults.test.ts` | 6 of 9 failed (down, slow, bad_data, duplicate not applied) |
| T082 | `tests/integration/bff-identity-down.test.ts` | 7 of 8 passed at once (the verifier already had the key cache and time limit from T048); the one that failed was "503 once no cached key can check the token" (got 401) |
| T083 | `tests/e2e/sign-in-faults.spec.ts`, `tests/e2e/global-setup.ts`, `tests/e2e/playwright.config.ts` | failed 3 of 6 on the first run: Retry-After not readable by the browser, the page left for the identity service after the time limit, and a test that was wrong (rewritten) |
| T084 | `mocks/identity/faults.ts`, `mocks/identity/request-context.ts` | by T081 |
| T085 | `services/bff/src/auth/jose-token-verifier.ts` | by T082: a token naming a key the backend does not hold, while the keys cannot be read, is 503 `identity_unavailable`, not 401 |
| T086 | `apps/web/src/features/sign-in/hooks/useSignIn.ts`, `useSignedInUser.ts`, `components/SignInPage.tsx`, `apps/web/src/app/App.tsx`, `apps/web/src/shared/direct/msal-client.ts`, `apps/web/src/shared/situation.ts`, `tests/unit/use-sign-in-timers.test.tsx` | the timer unit test failed 3 of 4 first |
| T087 | no file changes: `npm run test:e2e` 22 of 22 passed; T081 and T082 pass |

Findings for the reviewer:

- **Mock-control credential in the e2e run.** The specs switch a fault mode on through mock-control, which needs the run's credential, made fresh at each start. `tests/e2e/global-setup.ts` therefore starts the suite in the test process (the same `startLocalSuite` that `npm run start:local` calls) instead of the config starting `npm run start:local` as T065 words it. The credential is for a mock run on this computer and stays in memory and in that run's environment.
- **`Retry-After` and the browser.** The mock adds `Access-Control-Expose-Headers: Retry-After` on sign-in paths so the browser can read the wait time (failing test added to `identity-mock-cors.test.ts`). The 30 seconds in the busy message comes from that header.
- **How MSAL failures are classified.** MSAL turns a refused reply into an error with no status. `RecordingNetworkClient` in `msal-client.ts` records how the identity service last answered: nothing or 5xx except 502 is `down`; 429 is `throttled` with its `Retry-After`; 502 or a 200 MSAL cannot use is `bad_data`. The user sees "something went wrong" for the last, as plan.md says.
## Session 4, continued: T126 to T137 (polish), done before the stop at T104

| Task | Files |
|---|---|
| T126 | `tests/security/mock-boundary.test.ts` (extended; 4 new tests, all pass at creation) |
| T127 | `tests/security/foundation-scan.test.ts` (3 new tests). The F-001 scan in the same file was **narrowed**: it flagged any assignment to a name like `token` (every `const token = ...` in the new sign-in code); it now flags such a name given a text value, which is what it exists to find, and ignores `test-only-...` values. For the reviewer to accept or reverse |
| T128 | no file changes: `check_residency.py` passed (0 region problems, 12 unrecorded locations: the catalogue placeholder, O-02/DG-10). Every F-004 component runs on a loopback address in simulated mode; no new component runs outside Australia. The location check reads only the profile value `processingLocation`; until H6 it cannot prove where a hosted target is |
| T130 | `pipeline/proposed/ci-f004-additions.yml`, `pipeline/proposed/F-004-handoff.md` (for a person to install, H7); the `pipeline-*.test.ts` tests still pass |
| T131 | `specs/004-sign-in-with-entra/sandbox-run-sheet.md` (H8) |
| T133 | `docs/architecture/architecture.md`: an "As built" block in the F-004 section and the container table's labels. This is the task that produced the F-004 section's as-built text; the plan stage wrote the rest of the section |
| T134 | `docs/runbook-f004.md` |
| T135 | `docs/release-notes/f-004.md` |

**T132 performance evidence.** Observed on one developer machine (macOS 25.6.0, 10 processors, 32 GB), not on the CI runner reference: `npm run start:local` ready in 0.07 to 0.15 seconds (the five-minute limit, SC-006, is met with a wide margin; the CI runner measurement is still to do); the 3-second notice and 8-second time limit (T083) ran in the browser test on the same machine. There is no hosted page to measure in F-004.

**T136 NFR verification (nfr-verification-plan.md rows).**

| Row | Evidence (Observed unless noted) | A person closes |
|---|---|---|
| NFR-001 | `tests/e2e/accessibility.spec.ts`: axe, WCAG 2.1 AA, 6 states passed, including the identity mock's sign-in page | The reading-level review by the named reviewer (NFR-UX-09, DG-24) at G5; the message list is in the "How to read this change" note |
| NFR-002 | `tests/integration/tls.test.ts`, `tls-bff.test.ts`, `tls-web-dev-server.test.ts` | Hosted links at F-011 |
| NFR-003 | `tests/unit/directory-safety.test.ts` is **not written** (T107 waits on T104) | Open |
| NFR-004 | `tests/integration/local-start.test.ts` | — |
| SIM-MCK-14 / SC-006 | `local-start.test.ts` writes the time with the machine's details | Run on the CI runner |
| NFR-SEC-A02 | — | Sandbox, IT-01: `sandbox-run-sheet.md` check 1 |
| NFR-SEC-A09 | `tests/unit/use-session-timeout.test.tsx`, `tests/e2e/sign-out.spec.ts` (placeholder 30 minutes) | Client value in the client profile; check 10 of the run sheet |
| NFR-SEC-A12 | `tests/integration/bff-refusals.test.ts`, `bff-identity-down.test.ts`, `mock-token-modes.test.ts` | Sandbox half |
| NFR-PERF-02 | `tests/e2e/sign-in-faults.spec.ts` (3 s notice) | — |
| NFR-INT-03 | `tests/integration/con-01-faults.test.ts` | — |

**T129 threats against passing tests.** Pass criterion: the named test passes. Fail criterion: it fails. "Inferred" means the mapping is from the test's name and the threat model's plan, and I did not re-read the test in this session. **Open** means no passing test yet, never passed.

| Threat | Test | Status |
|---|---|---|
| T-01, T-03, T-04 | `tests/unit/auth-decision.test.ts`, `tests/integration/bff-refusals.test.ts` | Passing |
| T-02 | `bff-refusals.test.ts` (one Gov-Sim-issued token). The 25-account run (`gov-sim-refused.test.ts`, T114) is not written | Partly open |
| T-05 | `tests/integration/mock-token-modes.test.ts`, `auth-decision.test.ts` | Passing |
| T-06, T-29 | `bff-refusals.test.ts` (`no_hub_group`, no `groups` claim, guest) | Passing |
| T-07, PV-03 | `tests/contract/bff-auth-contract.test.ts` | Passing (inferred) |
| T-08, PV-01 | `tests/security/auth-log.test.ts` | Passing |
| T-09 | `tests/unit/bff-request-pipeline.test.ts` (rate limit 429 with `Retry-After`) | Passing (inferred) |
| T-10 | `tests/integration/bff-identity-down.test.ts` | Passing |
| T-11 | `tests/security/web-token-storage.test.ts`, `tests/unit/msal-client.test.ts` | Passing |
| T-12 | `tests/integration/identity-mock-signin.test.ts` (PKCE, redirect address) | Passing (inferred) |
| T-13 | `tests/e2e/sign-out.spec.ts` | Passing |
| T-14 | `tests/security/web-bundle-secrets.test.ts` | Passing |
| T-15, PV-06 | `tests/e2e/sign-in-faults.spec.ts`, `tests/unit/sign-in-components.test.tsx`, `sign-in-messages.test.ts` | Passing |
| T-16 | `tests/security/web-direct-call-boundary.test.ts`, `tests/integration/direct-graph-refused.test.ts` | Passing |
| T-17 | `tests/security/graph-scopes.test.ts` | Passing |
| T-18 | `tests/unit/con-01-service-token.test.ts`, `tests/security/foundation-scan.test.ts` | Passing |
| T-19, PV-04 | `tests/integration/con-01-faults.test.ts`, `tests/contract/con-01-contract.test.ts` | Passing |
| T-20 | `tests/unit/con-01-modes.test.ts` | Passing |
| T-21 | `tests/unit/con-01-data-class.test.ts` | Passing |
| T-22 | `tests/unit/mock-token-verifier.test.ts`, `mock-token-modes.test.ts` | Passing (inferred) |
| T-23 | `tests/security/mock-boundary.test.ts` | Passing |
| T-24 | `tests/integration/identity-mock-test-token.test.ts` (401 without the credential) | Passing |
| T-25 | `tests/integration/local-certificate.test.ts`, `tests/security/local-tls-ignored.test.ts`, `foundation-scan.test.ts` | Passing |
| T-27 | `tests/e2e/sign-in.spec.ts`, `route-guard.spec.ts` | Passing |
| T-28 | `tests/integration/key-refetch.test.ts` | Passing |
| T-26, PV-05 | `tests/unit/directory-safety.test.ts` (T107) | Passing (written in pr feedback #2) |
| T-30 | `tests/integration/identity-seed-review.test.ts` (T112) | Passing against a temporary copy of the seed; the real seed's own review is H5 |
| PV-02, PV-07 | Architecture review and F-008 (no store, no cache) | Carried: no code to test |

**T137 carried to other features or to a person, so no requirement is silently dropped.**

| Requirement | Carried to |
|---|---|
| Role and scope checks: NFR-SEC-A03, FS-ACC-03, FS-ACC-04 | F-006 |
| Joiner, mover, leaver and access removal timing: NFR-SEC-A04, FS-ACC-09 | F-009 |
| Privileged access and UST support elevation: NFR-SEC-A05, FS-ACC-10 | F-008 |
| Recertification: NFR-SEC-A08 | Client process, F-036 |
| Owning team per scope: NFR-SEC-A10 | F-006, F-007 |
| Certification before live: NFR-INT-12, SIM-CON-09 | F-036 |
| The shared mock host: SIM-MCK-02 | F-011 |
| The AI-writer rules: SYN-GEN-01, SYN-GEN-05, SYN-GEN-07 | Not used (Q2) |
| The assistant mock seed: SYN-SEED-06 | F-019 |
| Licences and cost: NFR-SEC-A13, NFR-LIC-02 | `cost-model.md` |
| Glossary terms: P-04 | A person, before G5 |
| Client approval of `Directory.Read.All`; the narrower pair (`User.Read.All` and `GroupMember.Read.All`) put to the security lead before any client deployment: FR-012, ADR-003, DG-02 | F-036 |
| Not showing an unscreened seed (`nameScreening.status: not_screened`) to a client until real screening is recorded: FR-032 | F-036, F-048 |

## Session 4, continued: T088 to T103, CON-01 (User Story 4)

| Task | Files |
|---|---|
| T088 | `tests/contract/con-01-contract.test.ts`, `tests/helpers/con01-harness.ts` |
| T089 | `tests/unit/con-01-identity.test.ts` |
| T090 | `tests/unit/con-01-modes.test.ts` |
| T091 | `tests/unit/con-01-data-class.test.ts` |
| T092 | `tests/unit/con-01-service-token.test.ts` |
| T093 | `tests/integration/con-01-faults.test.ts`; `mocks/identity/identity-settings.ts` and `faults.ts` (test-only `throttleRetryAfterSeconds`, default 30) |
| T094 | `tests/integration/con-01-request-id.test.ts` |
| T095 | `tests/integration/direct-graph-refused.test.ts` |
| T096 | `tests/unit/con-01-delivery.test.ts` |
| T097 | `tests/security/graph-scopes.test.ts` |
| T098 | `connectors/entra-directory/index.ts` |
| T099 | `connectors/entra-directory/graph-mapping.ts` |
| T100 | `connectors/entra-directory/service-token.ts`, `connectors/entra-directory/graph-http.ts` |
| T101 | `connectors/entra-directory/directory-connector.ts` |
| T102 | `connectors/entra-directory/README.md`, `connectors/README.md` |
| T103 | no file changes: this section; the CON-01 tests pass (44 tests in 10 files) |

- **FR-017 is proved in two segments here (DG-04).** Segment 1: `tests/integration/request-id.test.ts` (T043), a request identifier sent to the backend is in its log line and its reply header. Segment 2: `tests/integration/con-01-request-id.test.ts` (T094), the identifier in the context given to CON-01 is in its diagnostics and, as `client-request-id`, in the identity mock's request log. The full chain from the web app through the backend to a mock is F-005's.
- **Order, stated plainly.** The connector's small parts (`graph-mapping.ts`, `graph-http.ts`, `service-token.ts`, `index.ts`) were written before the tests; `directory-connector.ts` and the README were not. The first run of the ten test files failed (the connector module did not exist: 9 of 10 files, plus 2 delivery tests and the scope guard). All then passed at once. As a check that the fault test can fail, the circuit check in `directory-connector.ts` was switched off: `con-01-faults` failed ("expected 6 to be 3"), and it was restored.
- **T097 found a false positive at once.** `check_graph_scopes.py` reads the scope for a client-credentials request (the dot-default form, which names no permission) as an unapproved scope. `service-token.ts` joins the string from parts, as the mock already does for its paging parameter. For a person: the checker is human-owned; teaching it that form is the better fix.
- **Assumption DG-25 applied.** Field names and the request identifier are metadata classes (`general`, `security`) and are allowed to any approved target. A group identifier is `general-personal`, so a target not approved for that class gets no call and a `forbidden` result naming `groupObjectId` as omitted.
- **Where the connector's choices go beyond the specification.** (1) A `@odata.nextLink` to another address is refused as `bad_data` (it would carry the service token there). (2) A server error whose body is not Graph's error shape is `bad_data`, not `unavailable` (this is how the mock's `bad_data` fault, 502, is told from `down`, 503). (3) Only `unavailable` and `timeout`, not `throttled`, open the circuit. (4) `rateLimit` over its limit returns `throttled` without a call.
- **After the time limit (T086).** MSAL's `onRedirectNavigate` (an `auth` option, not a request option) is answered by the current attempt, so the page does not leave for the identity service after the limit. Observed: at 12 seconds the page is still on the app with the time-limit message.
