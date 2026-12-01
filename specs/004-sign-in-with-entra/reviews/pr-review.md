# Independent review: pr gate

Pass: 1

Blocking findings: 2

Gates before this one: G4 and G3 checked with `check_gate.py`; both passed (WVR-001 waiver noted). I relied on those records.

## Blocking
- `specs/004-sign-in-with-entra/tasks.md` (T019 to T141): the branch builds 20 of 141 tasks (counted: 20 `[X]`, 121 `[ ]`). Phase 2 is unfinished (identity mock, T019 to T024 and T027 to T035, not started). None of User Stories 1 to 4 or the later stories exist: no `decideAuthOutcome`, no `GET /api/me`, no web app, no CON-01, no seed. `services/bff/index.ts` and `apps/web/index.ts` are still the F-001 placeholders; the web app has only `apps/web/tsconfig.json` and a `vite-env.d.ts`. Approving this would merge the F-004 pull request without the feature: FR-001 to FR-004, FR-006, FR-008, FR-010, FR-011, FR-017 to FR-024, FR-033 and the SC-001 to SC-012 outcomes have no code and no passing test. Fix: resume `/speckit-implement` from T019 and review at G5 when the tasks are done, or have the tech lead record an explicit decision to split the feature (the implement stop note offers this) and re-scope the tasks and the G5 pack. A person must decide which.
- Repository state: nothing is committed past `e9d5f50`. All F-004 work is uncommitted (`git status`: `specs/004-sign-in-with-entra/`, `services/bff/src/`, tests, scripts and others untracked), and there is no G5 pack and no pull request. AGENTS.md requires one task per commit with `T### [FR-###]` messages, and the pull request needs a "How to read this change" note that matches the diff (E06 check 7). `implementation-notes.md` says that note is "Written in full at T138", so it does not exist yet. Fix: commit task by task, and write the note and the G5 pack before the gate.

## Worth fixing
- `implementation-notes.md` "Plan documents updated": says "None yet", but `docs/architecture/architecture.md` has 153 added lines in the working tree. T133, which owns it, is not ticked. State which task produced the change, or revert it until T133.
- `implementation-notes.md` "Deviations": T013 (secret store) had no observed failing run, so `tests/unit/secret-store.test.ts` has not shown it can fail (AGENTS.md: a test must fail before the code makes it pass). Remove the code, watch the test fail, restore.
- `tests/unit/run-manager-default-run.test.ts`: T017 says "a token issued before the reset fails after it". The test covers only the listener call and the seed reload. That half lands with T028 and T022; say so in the notes.
- `services/bff/src/config/environment-profile.ts:62`: Ajv is created with `strict: false`, while the implementation notes say the T010 helper keeps strict for unknown keywords and formats. The loader therefore accepts a misspelt schema keyword silently. Use the same setting as the test helper.
- `services/bff/src/config/environment-profile.ts:15` and `:57`: the schema path is relative to the working directory, so the backend starts only from the repository root. From elsewhere it fails with a raw file-not-found error, not a plain message. Resolve the path from `import.meta.url`, or wrap the read in a `ProfileError`.
- `scripts/create-local-certificate.ts:25` and `:15`: the certificate lasts 30 days and an existing one is reused without a check. After day 30 every TLS test and `start:local` fails with a certificate error and no hint. Check the expiry (`openssl x509 -checkend`) and recreate it.
- `mocks/shared/run-manager.ts:80-83`: when the manager is at `maxRuns` and holds only the default run, nothing is dropped and the cap is exceeded. Refuse with an error in that case (unlikely at 100).
- `mocks/shared/mock-token-verifier.ts`: accepts any `aud`. That is right for a shared check (each caller judges the audience) but say so in the header comment.

## Checked and found sound
- Observed this session: `npm run build`, `npm test` (51 files, 148 tests passed), `npm run lint` and `npm run type-check` (root and web projects) all exited cleanly. I did not run the security scan, residency or graph-scopes checks.
- Human-owned files: `git diff --stat -- AGENTS.md CLAUDE.md governance .github` is empty, so the run changed none. The new `governance/stops/` and `governance/packs/` files are run output.
- No secret, key or real data in the code I read. `LocalVaultStandIn` keeps values in a private `#values` field and its errors hold the name, not the value. The certificate and key go under `.local/`, which `.gitignore` now lists.
- `mock-token-verifier.ts` checks RS256, a `MOCK-KEY-` key identifier, this run's public key, signature, issuer, tenant, `simulated: true`, `exp` and `nbf`; keys stay in memory (FR-007, SIM-MCK-18).
- `environment-profile.ts` refuses loopback hosts in sandbox and live, simulated with a client environment, and `timeLimitSeconds` not above `slowNoticeSeconds`, and delegates the live-in-simulation refusal to `selectConnectorMode`. Messages name the setting, not its value.
- `run-quality-checks.ts` fails type-check if either the root or the web project fails; `root-quality-commands.test.ts` proves a type error under `apps/web/src/` fails it.
- Packages in `implementation-notes.md` match the lock file versions and licences. The tech lead confirms the allow list at G5, as the notes say (`@axe-core/playwright` is MPL-2.0).
- `package.json` scripts (`dev:web`, `test:e2e`, `generate:api-types`) match T002 and the plan.
- The diff matches the ticked tasks (T001 to T018, T025, T026); I found nothing extra.

## Assumed defaults for the approver
None raised in the code reviewed.

## Verdict
Not ready for approval as a complete F-004: 2 blocking.
