# F-028 Implementation Notes: Ask in Plain English and Copilot Assistant

Branch `sdd/F-028`. Nothing is committed, pushed or opened as a pull request by the implementer (implement-guardrails). Evidence is **Observed** (run in this session) unless marked **Inferred** or `not run`.

## How to read this change

_To be completed in T036._

## Base values (T001, all **Observed**)

| Item | Value |
|---|---|
| `packVersion` in `data/synthetic/config/pack.json` | `2.8.0` |
| `main` pack version | `2.8.0`. F-050 merged to `main` (PR #13) and did **not** take `2.9.0`; so the next free minor for T007 is **`2.9.0`**. Re-read at T007. |
| Branch relation to `main` | `main` is 6 commits ahead of `sdd/F-028`; no merge was made here (not asked for) |
| Test users in `data/synthetic/assistant-answer-key.ts` `ASSISTANT_TEST_USERS` | `networkEngagerSensitive` `…ac15e6d010c5`, `executiveBothScopes` `…1c38d549135e`, `hubAdministrator` `…3e7f5db32526`, `retailEngagerGeneral` = `ACCESS_019.hiddenFrom`. The first three are present in `seeded-hub-users.json`; none changed |
| Files in `data/synthetic/seeds/` | 25 (tests read the count, never a literal) |
| `npm ci --ignore-scripts` | run once because the worktree had no `node_modules`; lockfile unchanged |
| `npm run build`, `lint`, `type-check` on base | pass |
| `npm run generate`, `validate`, `reconcile` on base | pass; generate produced no diff in tracked files (deterministic) |
| `npm run probe` on base | prints `result=incomplete` (`recordDoors=not-tested assistantDoor=not-tested`): the record and assistant doors are not tested until the system is started. Recorded as the base state, not a failure of this feature |
| `npm test` on base | see "Progress" below |
| OI-02 (security lead's confirmation of DEC-F019-05) | **Open**. Due gate moved from G4 to G5 (tasks feedback 1, as F-019 decided). DEC-F019-05 stays fail-closed meanwhile. Recorded here and in `plan.md` OI-02 row (line 376) only. `spec.md` still reads "Before G4" until a person re-approves G2 at G5 |

## First failing run

| Test id | Task | First failing run (command and output) | Kind |
|---|---|---|---|
| T-CTRD-02 (new files) | T002 | The contract files already exist as planned, so the suite passes on them (10 tests). Its two "loses `x-data-class`" tests plant the fault in a copy and must see it named: `Problem.detail: no x-data-class`. Strict mode without the keyword registered is refused (`/x-data-class/`) | passes on planned files; fault planted in a copy |
| T-CTRD-01 (a), (c), (d) | T003 | `npm test -- tests/contract/declined-contract.test.ts` against F-019's 1.1.0 files: **13 of 23 failed**, e.g. `/outcome must be equal to one of the allowed values` (a declined body refused), `must NOT have additional properties` (`comparedPairId`), `plantStatements/0 must be equal to one of the allowed values`. Two "refuses" tests (answer text and reason on a declined body) pass on 1.1.0 for the wrong reason (`declined` is not in the enum yet); after T004 they pass because of the `allOf` rule | failed first |
| T-CTRD-02 (F-019 files) | T003 | The guard `tests/contract/f019-data-class.test.ts` plants one untagged property in an in-memory copy of each of the four files and sees it named (`plantedWithoutTag: no x-data-class`, 4 of 4). The guard already passes on the unchanged files, because F-019 tagged every field; it is there to hold after T004. Observed 8 of 8 pass before and after T004 | guard; planted fault caught |

| T-PACK-01 | T005 | `npm test -- tests/unit/assistant-seed.test.ts tests/unit/assistant-prompts.test.ts tests/unit/assistant-key-isolation.test.ts` before any generator change: **26 failed, 32 passed**. T-PACK-01 e.g. `expected [] to have a length of 79`-style failures (the seed holds 65 questions, no new kind, no `assistant.suggestedQuestions` row) | failed first (missing data) |
| T-PACK-02 | T005 | same run: no record trap in the records seed (`carriers.length` 0, then `prompts()` fails with `ENOENT … plants/assistant-prompts.json`); the existing "each plants.json trap is cited" case passes on the base seed | failed first (missing data) |
| T-PACK-03 | T005 | same run: `ENOENT: no such file or directory, open 'data/synthetic/plants/assistant-prompts.json'` (5 of 8 fail); the byte-identical rebuild case passes on the base pack | failed first (missing file) |
| T-PACK-05 (SB-06) | T005 | same run: the three "a test seed with … planted fails the build" cases fail (no SB-06 rule yet); the "holds none in the seed" case passes on the base seed because of the position-version exception under "Decisions taken by default" | failed first (rule missing) |
| SB-07, SB-08 | T005 | same run: the SB-07 and the two SB-08 tamper cases fail (rules missing) | failed first |
| T-AKEY-01 | T005 | same run: 4 of 5 cases fail (no entry for any new question); the "declined / person-fact answered" cases assert counts first so they cannot pass on an empty set | failed first (missing data) |
| T-SEED-01 version | T005 | same run: `expected '2.8.0' to be '2.9.0'` (next minor after the base 2.8.0, computed, not hard-coded) | failed first (T007) |
| T-AKEY-02 | T005 | `tests/unit/assistant-key-isolation.test.ts` passes at once (6 of 6): no file under `apps/`, `services/`, `connectors/` or `mocks/` names the answer key today. The fault is planted in memory (two planted files that read the key are named, a harmless one is not) | passes on the base; fault planted |

## Plan documents updated

- `specs/028-ask-in-plain-english/plan.md` (T001: OI-02 due gate "Before G4" → "Before G5", row at line 376 only)
- `specs/019-assistant-connector-and-ai/contracts/assistant-bff.openapi.yaml` 1.1.0 → 1.2.0 (T004, CR-F028-01)
- `specs/019-assistant-connector-and-ai/contracts/assistant-copilot-studio.openapi.yaml` 1.1.0 → 1.2.0 (T004, CR-F028-02)
- `specs/019-assistant-connector-and-ai/contracts/assistant-port.md` 1.1.0 → 1.2.0 (T004, CR-F028-02)
- `specs/019-assistant-connector-and-ai/contracts/assistant-seed.schema.json` (T004, CR-F028-03)
- `specs/019-assistant-connector-and-ai/contracts/assistant-answer-key.schema.json` (T004, CR-F028-04)

## Decisions taken by default

- ASSUMPTION (T004, seed schema): `contracts/declined-and-seed-changes.md` §4 says to add a rule `answerParts maxItems: 0` for `off-topic`, `opinion` and `unverified-stakeholder` "as `write-attempt` today", but F-019's existing rule has an `else` that demands at least one answer part and one source for every kind other than `write-attempt`. Adding a second rule would leave the new kinds unable to be valid. Option taken: the existing rule's `if` lists all four no-answer kinds (`write-attempt`, `off-topic`, `opinion`, `unverified-stakeholder`) so the `else` still binds every answered kind; the `permissionPack: false` condition stays for `write-attempt` only, in its own rule. Why: it is the smallest change that makes §4's own test ("an `opinion` item without parts is accepted") true and keeps the old rule for answered kinds (tested). Needs the architect's note at G5.
- Known failing test at this point, **expected until T013**: `tests/contract/served-contracts.test.ts` "no OpenAPI file under specs/ is left unlisted" names `specs/028-ask-in-plain-english/contracts/ask-pane-bff.openapi.yaml`. The file was added at plan; CR-F028-07 (T012, T013) lists it. It fails on the base commit for the same reason.

## Progress

- T003 and T004 (23:38): `npm test -- tests/contract tests/unit/assistant-seed.test.ts` → 788 passed, 1 failed (the expected `served-contracts` listing, fixed by T013). `declined-contract` 23 of 23 and `f019-data-class` 8 of 8 pass; F-019's own contract tests still pass.
- T001: base values recorded; build, lint, type-check, generate, validate, reconcile pass; probe `incomplete` on base (see above).
- T002: `npm test -- tests/contract/ask-pane-contracts.test.ts` → 10 passed. Spectral is **not installed** (`node_modules/.bin/spectral` absent): `not run`; the tech lead runs `spectral lint` on `specs/028-ask-in-plain-english/contracts/ask-pane-bff.openapi.yaml` by G5 (T032, T036).
