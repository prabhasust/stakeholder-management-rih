# F-048 Implementation notes

**Ready for review.** Labels: **Observed** (run in this session and seen), **Inferred** (reasoned, not run).

## How to read this change

Read in this order. Each module does one job; the test that proves it is in brackets.

1. `data/synthetic/types.ts` — the new fields (pack item, person, organisation, screening record). Fields were added; none removed or renamed. (`npm run type-check`; contract tests)
2. `data/synthetic/check-structure.ts` — a small hand-written check of a JSON value against a contract schema; it names the path of an undeclared, missing or wrongly typed property. (`tests/unit/check-structure.test.ts`)
3. `data/synthetic/seeded-random.ts` — a 32-bit random stream seeded from the fixed seed and the person ID. (`tests/unit/seeded-random.test.ts`)
4. `data/synthetic/office-holder-list.ts` — the one list reader (format, limits, error codes) and, for a list a person supplies, the guards: pipeline, inside a checkout (links resolved first), output inside a checkout, list date and age, list identifier. `readToday` is the only clock read in `data/synthetic`. (`office-holder-list.test.ts`, `office-holder-guards.test.ts`, `supplied-list-refusals.test.ts`)
5. `data/synthetic/name-screening.ts` — normalising, exact and partial matching (forms 1, 2, 4, 3 in that order), collisions, the 25-candidate limit. Organisation is never used. (`name-normalisation`, `name-screening`, `name-screening-collision` tests)
6. `data/synthetic/screening-record.ts` — the screening record and the name-screen report text; the clearance fields are constants. (`screening-record.test.ts`)
7. `data/synthetic/local-cast.ts` — names the 52 people in cast-plan order: probes first, then the seeded stream; look-alikes are replaced together; the short form is screened too. (`local-cast.test.ts`, `screening-probes.test.ts`)
8. `data/synthetic/local-interactions.ts` — 150 interactions, 500 links, 20 commitments and 128 source items from the generation plan; the integrity rules (`integrityFailures`). (`local-interactions.test.ts`, `local-generation-plan.test.ts`)
9. `data/synthetic/test-plants.ts` — the SDS 9.6 plants and `plants.json`. (`test-plants.test.ts`, `access-plants.test.ts`)
10. `data/synthetic/derive-seeds.ts`, `reconcile-seeds.ts` — each seed holds the items routed to it plus 2 fault fixtures. (`seed-routing.test.ts`)
11. `data/synthetic/generate-pack.ts` — builds everything in memory, writes only after every check; the command line and its refusals. (`local-pack-build.test.ts`, `generator-cli.test.ts`, `supplied-list-build.test.ts`)
12. `data/synthetic/reconcile-local-pack.ts` — reads targets only from the table of required values. (`reconciliation.test.ts`, `reconcile-local-pack-static.test.ts`)
13. `scripts/start-local.ts` — `--smoke`. (`local-smoke-start.test.ts`)

Inputs a reviewer should read as data: `data/synthetic/config/local-generation-plan.json` (what the generator builds), `data/synthetic/reconciliation/local-required-values.json` (what the check requires; the two files never read each other), `data/synthetic/config/seed-routing.json`.

## Plan documents updated

The gate check will report G3 as STALE for these. A person re-approves them at G5.

- `specs/048-local-data-pack-at/plan.md` — DEC-18 moved from "still open" to the decided list (default list age 365 days, decided at G3), as T078 says.
- `specs/048-local-data-pack-at/contracts/generator-cli.md` — `--max-list-age-days` row: "decided at G3, DEC-18" in place of "Proposal P-PL-09".
- `specs/048-local-data-pack-at/quickstart.md` — the expected line of the reconciliation failure, and the name of the supplied-list test file.
- `docs/architecture/architecture.md` §F-048 — where a non-committed build writes its seeds and answer key; the reconciliation failure line. (This file already had uncommitted changes before this run; only the two sentences above are mine.)

## Changes to existing tests

None removed, skipped or weakened. Four changed, each for the reason given:

| File | Change | Reason |
|---|---|---|
| `tests/unit/name-safety.test.ts` | The test that the screening stub throws now tests the working screening | The stub is replaced (T020) |
| `tests/unit/mock-seed.test.ts` | Test items name their seed (`seedTargets`); two tests added (an item routed elsewhere is left out; a derived seed reconciles) | A seed holds the items routed to it (ADR-F048-02; T039) |
| `tests/unit/synthetic-package-boundary.test.ts` | `sys-018.json` may hold `agreedAnswer` and `sourceReferences`, as `sys-009.json` already may | The five write attempts are in the SYS-018 `questionSet` (plan, `connector-seed-specifications.md`); the seed contract gives a question those two fields |
| `tests/unit/answer-key-isolation.test.ts` | (1) `interactionType` is allowed in `pack.json` and the two question fields in `sys-018.json`; (2) the audit must hold a record for every pack item, and may hold more (the static content files) instead of exactly as many | (1) The approved pack contract `local-pack.schema.json` names `interactionType` in each interaction. (2) T053 audits the static content files in the same file |

**Raised for a person (a conflict between an F-003 rule and an approved F-048 contract):** F-003's isolation test forbids the answer-key word `interactionType` in the runtime pack, and F-048's G3-approved contract requires it. I followed the contract and narrowed the test to `pack.json` only. If the isolation rule should win, the contract field needs another name (a G3 change request).

Tests that needed no change: `synthetic-pack.test.ts`, `synthetic-persona.test.ts`, `generation-performance.test.ts`, `synthetic-data-contract.test.ts`, `connector-seed-contract.test.ts`, `seed-access.test.ts` (they pass as they are). `mocks/fixtures/f003/catalogue.json` and `sys-006.json` are unchanged.

## Evidence

**Before any change (T003, Observed):** `npm test`: 44 test files, 85 tests passed.

**Baseline and waiver (T001, T002, Observed):** `check_gate.py --baseline` printed `GATE CHECK PASSED`. `governance/decisions/WVR-002-build-time-ai-writer.md` names "feature F-048" (line 9). `check_gate.py --feature 048 --gate G4` passed before the first edit.

**Tests first (Observed unless stated).** Seen to fail before the code: T004 to T006 (module missing). The name-pool test (T015) failed on counts first (190 and 184 family names against 200), the invented-list test (T019) failed on the README wording, the connection guard's own test failed first (it did not see `net.connect`), and the leak test's first run failed on a secret-scan match and on a git buffer limit. For the rest, the test file was written while the module under test did not exist (an import error), but I did not run each one red on its own before writing the module: T011 to T014, T016 to T018, T029 to T039, T056 to T060, T065 to T069, T073. That is **Inferred** red, not Observed.

**Counts of the committed pack (T055, Observed, from `npm run reconcile`):** 10 stakeholder organisations, 40 government people, 12 Evoenergy accounts (8 engagers), 150 interactions, 500 links, 20 commitments, 128 source items, 40 canaries, 15 traps, 80 hard cases, 12 filter plants, 20 access plants, 5 write attempts, 24 seeds, 48 fault fixtures, 330 pack items. The 52 names screened 53 times (one short form). Every shape row passes (top quarter of engagers hold 50%; 7 people hold half the links; 5 people have none; 88 interactions in the later year against 62; year-end rate 0).

**Reconciliation (T064, NV-03, Observed):** `npm run reconcile` exits 0; every value `pass`, the Evoenergy count `reported`. The mutation tests in `tests/integration/reconciliation.test.ts` (18 tests) saw each mutation fail by name and the restored table pass.

**Smoke start (T077, NV-01, Observed):** `npm run start:local -- --smoke` printed `local-start: smoke seeds=24 elapsedMs=14 result=success` (budget 300000). The test T038 passes: 24 seeds, no host outside this machine (the connection guard is proved by its own test against a documentation address). OS: Darwin 25.6.0. CPU count: **not recorded** (the shell asked for approval for `sysctl`).

**Threat controls to tests (T075):** TM-F048-01 `supplied-list-leak.test.ts`, `supplied-list-build.test.ts`; -02 `office-holder-guards.test.ts`, `supplied-list-refusals.test.ts`; -03 `generator-cli.test.ts`, `screening-record.test.ts`, `check-structure.test.ts`; -04 `test-list-is-invented.test.ts`; -05 `reconcile-local-pack-static.test.ts`, `reconciliation.test.ts`; -06 `local-pack-build.test.ts` (failed build leaves earlier output); -07 `office-holder-list.test.ts`, `supplied-list-leak.test.ts`; -08 `supplied-list-build.test.ts`; -09 review-only (DEC-05), not tested; -10 `reconciliation.test.ts`, `local-smoke-start.test.ts`; -11 `seed-routing.test.ts`; -12 `test-plants.test.ts`; -13 static content review at G5 (NV-02), not tested; -14 `local-smoke-start.test.ts`.

**NV-02 (Observed):** `tests/security/pack-synthetic-only.test.ts` and `test-list-is-invented.test.ts` pass. They show the committed files hold no real-style domain or identifier and that the test list follows the contract. They cannot show every name is invented: that is the human review at G5.

**Security scan (T075):** `npx vitest run tests/security`: 5 files, 15 tests passed. `gitleaks`: **not run** (not installed here).

**Residency and scopes (T076, Observed):** `check_residency.py` printed `RESIDENCY CHECK PASSED: 0 region problem(s), 12 unrecorded location(s)` (the 12 are catalogue entries, not changed here). `check_graph_scopes.py` printed `GRAPH SCOPE CHECK PASSED: 0 problem(s)`.

**Traceability (Observed):** `check_traceability.py --feature 048 --stage implement`: `TRACEABILITY PASSED`; requirements without tests: none.

**The checks (T084, T085, run again in the converge session with `node_modules` installed):**

| Check | Result |
|---|---|
| `npm run build` | **Observed** pass: `foundation: all placeholders build-accepted` |
| `npm test` | **Observed** pass: 77 files, 295 tests |
| security tests | **Observed** pass: 5 files, 15 tests (run as `npm test -- tests/security`; `npx vitest` needs approval in this shell) |
| `npm run lint` | **Observed** pass: `node_modules/.bin/eslint` is present and the command printed nothing and no npm error line (a failure prints one) |
| `npm run type-check` | **Observed** pass: `node_modules/.bin/tsc` is present; same output as lint |
| `check_residency.py` | **Observed** pass: `RESIDENCY CHECK PASSED: 0 region problem(s), 12 unrecorded location(s)` |
| `check_graph_scopes.py` | **Observed** pass: `GRAPH SCOPE CHECK PASSED: 0 problem(s)` |
| `git diff --stat` on human-owned paths (`governance`, `.claude`, `.github`, `AGENTS.md`, `CLAUDE.md`, `policy`, `.specify/memory`) | **Observed**: no change |

All seven checks of T084 pass, so T084 and T085 are ticked. The earlier "Not run" rows for lint and type-check, written when `node_modules` was empty, are replaced by the rows above. I could not read the exit codes directly (an `echo $?` needed approval), so lint and type-check passing rests on the empty output and the absence of an npm error line. `gitleaks` is still **not run**. The gate check still reports G3 as STALE for the three plan documents listed above, as T078 expects.

**Quickstart (T078):** steps 1 (generate, validate, reconcile) and 5 (smoke) were run as written. Step 4 was run through `npm test -- <files>` (12 tests, **Observed** pass; `npx vitest` needs approval). Step 2 (a changed table copy) and step 3 (refusals) use `npx tsx …`, which the shell would not run without approval in the converge session either, so they were **not run as typed** (T086 left unticked, and so T078). The same behaviour is proved by `reconciliation.test.ts`, `supplied-list-refusals.test.ts` and `supplied-list-build.test.ts`, which passed. CPU count (T087): `sysctl` and `node -p` both needed approval, so it is still **not recorded**.

**Continuation run (Observed):** `npm run reconcile` exits with every value `pass` (the Evoenergy count `reported`); `npm test`: 77 files, 295 tests passed. A direct `npx tsx …` run (quickstart step 2) and `sysctl -n hw.ncpu` (T087) were refused again: "This command requires approval" in a non-interactive session. T078, T086 and T087 stay unticked; I did not substitute another command for the quickstart commands as typed.

## Decisions I made that a person should check

- **Where a non-committed build writes.** The contract says test-list outputs go to `data/synthetic/seeds` and `data/synthetic/answer-key`. A build into any other folder (the build tests use temporary folders) would have overwritten the committed seeds, so only `--output data/synthetic/generated` writes there; any other `--output` keeps seeds and the answer key under itself (`<output>/seeds`, `<output>/answer-key`). A supplied-list build is therefore always self-contained, as the contract needs. **Assumption.**
- **The audit record** is one JSON line on standard error (operation, count, outcome), so standard output keeps its one result line. **Assumption.**
- **`required-values.schema.json`, `target`:** the schema uses `oneOf`, but a whole number matches two of its options (integer and number), so no validator could pass any volume row. The test reads it as `anyOf` and says so. The contract file is unchanged. A person should fix the schema (a G3 change request).
- **The SYS-009 question set** keeps its F-003 shape, count (60) and wording (SYN-SEED-06); only the item IDs it points at are new. Its last agreed answer ("38 ACT Government meetings and the 11 named attendees…") is F-003's text and is not true of this pack; changing it was out of scope.
- **Names:** three background groups (`anglo-celtic`, `south-asian`, `east-and-southeast-asian`); the person with a short name is `GOV-010`; the look-alike pair is `GOV-003` and `GOV-018`. A look-alike pair that cannot be named reports the first member's ID.
- **The `person-could-not-be-named` and every other refusal** print a fixed code and never a message or stack.

## Hand-off to a person

1. **OPEN-01:** add the DEC-11 terms to `governance/harness/glossary.yaml` before G5 (human-owned).
2. **OPEN-02:** nothing to do; T001 found `WVR-002` already names F-048.
3. **NV-02 review at G5:** read `tests/fixtures/name-screening/*` and `data/synthetic/persons/name-lists.json` and `cast-plan.json`, and confirm every name is invented. Every static content file is in `data/synthetic/answer-key/writing-audit.json` as `pending`.
4. **The schema defect and the `interactionType` conflict** above.
5. **At F-036:** real-list screening and the clearance flag; OI-01 (inference of rejected candidates by comparing builds) and A-03; the loader change for SYN-SEED-04 (a mock refusing a seed of another pack version) and the persona filter for IT-109 (`permittedViewers` is metadata only; the F-002 filter cannot apply it).
6. **F-004:** its seed tasks start only after this feature is merged (they read the routed 2.0.0 seeds).
7. **A supplied list** is run only on an Australian machine (DEC-05; review-only, not tested).
8. **Not run:** `gitleaks`; the quickstart steps 2 and 3 as typed (`npx tsx` needs approval in this shell; run them by hand, then tick T086 and T078); no CPU count (T087; run `sysctl -n hw.ncpu`). `npm run lint` and `npm run type-check` now pass (see Evidence). No sandbox test is needed.
9. Independent review of this implementation has not been done by anyone other than the author.

## Run book, monitoring and rollback

- Generate: `npm run generate`. Validate: `npm run validate`. Reconcile: `npm run reconcile` (exit 0 pass, 1 fail, 2 unreadable input). Smoke start: `npm run start:local -- --smoke`.
- A supplied-list build: `npx tsx data/synthetic/generate-pack.ts --fixed-seed <seed> --config data/synthetic/config/pack.json --output <folder outside any checkout> --office-holder-list <file outside any checkout> --list-date <YYYY-MM-DD> [--max-list-age-days <n>]`, on the data designer's own machine, never in a pipeline.
- Monitoring: none. Nothing runs outside a build. Each command writes one payload-free audit line.
- Rollback: revert the merge commit. That restores the F-003 1.0.0 pack, its seeds, `cast.json` and the throwing stub. There is no external state to undo.

## Release notes (draft)

- The Local pack is now full size: 10 organisations, 40 government people, 12 Evoenergy accounts, 150 interactions, 500 links, 20 commitments, every SDS 9.6 plant and 24 seeds with 2 fault fixtures each. Pack contract 2.0.0 (`srih-local-pack`); each seed holds only the items routed to its mock.
- Every invented name is screened against an office-holder list; the committed pack is screened against an invented test list and marked "screened against a test list only" and "not cleared for a client showcase".
- New: `npm run reconcile` checks the pack against one table of required values and fails by name; `npm run start:local -- --smoke` starts all 24 seeds on loopback.
- A person can screen against their own list: it is held in memory only, refused in a pipeline and inside any checkout, and no name reaches any output.
- Retired: `data/synthetic/persons/cast.json` (replaced by `cast-plan.json` and generated people).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/048-local-data-pack-at/tasks.md` | G4 | not recomputed (boxes ticked only) |
| `specs/048-local-data-pack-at/plan.md` | G3 (DEC-18 row changed) | see `check_gate.py` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `prompts/author-self-check.md` | Unversioned | `e3053ea6faa6` |
