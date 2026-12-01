Needs input

# G5 pack — F-048 Local Data Pack at Full Size and Name Screening — code

Status: **partial**. All behaviour is built and its tests pass, but `npm run lint` and `npm run type-check` did not run (see section 3), so two tasks (T078, T084) are left unticked and a person must run them before approving.

## 1. What you are approving

The branch `sdd/F-048`, uncommitted (the workflow commits after approval). Task list: `specs/048-local-data-pack-at/tasks.md`, 82 of 84 tasks ticked. Notes: `specs/048-local-data-pack-at/implementation-notes.md` ("How to read this change" is its first section).

Plan documents changed (G3 will report STALE for them; re-approve here): `plan.md` (DEC-18 row), `contracts/generator-cli.md` (default age wording), `quickstart.md` (expected line, test name), and `docs/architecture/architecture.md` §F-048 (output placement, reconciliation line).

## 2. Summary in five lines

- The Local pack is full size: 10 organisations, 40 government people, 12 Evoenergy accounts (8 engagers), 150 interactions, 500 links, 20 commitments, 128 source items, every SDS 9.6 plant at its exact count, 24 seeds with 2 fault fixtures each (48). Pack contract 2.0.0.
- Every invented name is screened (exact, four partial forms, collisions, look-alike pairs, the 25-candidate limit). The committed pack uses an invented test list and is marked "screened against a test list only" and "not cleared for a client showcase".
- `npm run reconcile` reads targets only from one table and fails by name on every mutation tested (18 tests).
- A supplied list stays in memory, is refused in a pipeline and inside any checkout, and no name or rejected candidate reached any output in the leak tests.
- `npm run start:local -- --smoke` starts 24 seeds on loopback (14 ms here; budget 300 s).

## 3. Checks (this session)

| Check | Result |
|---|---|
| build | **Observed** pass |
| test | **Observed** pass: 77 files, 295 tests (85 before) |
| security tests | **Observed** pass: 15 tests |
| lint | **Not run** (worktree `node_modules` empty; the script exits 1 before reaching eslint) |
| type-check | **Not run** (same) |
| residency, graph scopes | **Observed** pass |
| traceability, implement stage | **Observed** pass; no requirement without a test |
| gitleaks | **Not run** (not installed) |

## 4. Needs your decision

1. Run `npm ci`, then `npm run lint` and `npm run type-check`; send me any error.
2. A conflict between rules: F-003's isolation test forbids `interactionType` in the runtime pack; the G3-approved contract requires it. I followed the contract and narrowed the test (notes, "Changes to existing tests").
3. `required-values.schema.json` uses `oneOf` for `target`, which no whole number can satisfy. The test reads it as `anyOf`; the schema file is untouched. Fix by change request.
4. Review that every name is invented (NV-02): `tests/fixtures/name-screening/*`, `data/synthetic/persons/name-lists.json`, `cast-plan.json`.
5. OPEN-01: add the DEC-11 terms to `governance/harness/glossary.yaml`.

## 5. Changed files

Source: `data/synthetic/` (new: `check-structure`, `seeded-random`, `office-holder-list`, `screening-record`, `local-cast`, `local-interactions`, `test-plants`, `reconcile-local-pack`; changed: `types`, `name-screening`, `derive-seeds`, `reconcile-seeds`, `generate-pack`, `observability`, `validate-safety`), `scripts/start-local.ts`, `package.json` (one script, `reconcile`). Data and content: `data/synthetic/{config,content,persons,plants,reconciliation,organisations}`, regenerated `generated/`, `seeds/` and `answer-key/`, retired `persons/cast.json`. Tests: 33 new test files and 4 changed (listed in the notes). No human-owned file was changed (`governance/**`, `.github/**`, `AGENTS.md`, `CLAUDE.md`, `.claude/**`); the untracked `governance/approvals/048-…` and `governance/packs/048-…` folders were there before this run.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/048-local-data-pack-at/tasks.md` | G4, boxes ticked | `30fbc1cef074` |
| `specs/048-local-data-pack-at/plan.md` | G3, DEC-18 row changed | `9a78cbfcd119` |
| `specs/048-local-data-pack-at/quickstart.md` | G3, two lines changed | `49bd06038e9f` |
| `specs/048-local-data-pack-at/contracts/generator-cli.md` | G3, one line changed | `79300174355f` |
| `docs/architecture/architecture.md` | F-048 section changed | `e36be5928160` |
| `prompts/author-self-check.md` | Unversioned | `e3053ea6faa6` |
