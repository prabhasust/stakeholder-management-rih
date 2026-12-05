# F-014 implementation notes: Stakeholder register and organisation structure

Branch `sdd/F-014`. Nothing was committed, pushed or opened as a pull request (`prompts/implement-guardrails.md`).
Evidence is **Observed** (run in this session and the result seen) unless marked **Inferred** or **not run**.

## How to read this change

Written at T040.

## Progress

| Task | Time (Canberra) | Test command | Result |
|---|---|---|---|
| T001 | 2026-12-05 18:15 | `npm test -- tests/contract/register-bff-contract.test.ts tests/contract/record-door-conventions.test.ts` | first run: 4 failed, 11 passed (finding F1 below); after the fix: 24 of 24 passed, 0 convention findings |
| T002 | 2026-12-05 18:20 | same, plus `tests/contract/records-bff-contract.test.ts`, `tests/system/record-door-problems.test.ts`, `tests/system/door-inventory.test.ts` (the other users of the changed helper) | 5 of 5 files passed |
| T003 | 2026-12-05 18:26 | `npm test -- tests/contract/record-store-{change-sets,history-values,directory-sync,organisation-fields,hierarchy,where-in,f014-faults,f014-request-id}.test.ts tests/security/audit-call-context.test.ts` | first run (Observed): **9 of 9 files failed**, `Cannot find module '../../connectors/record-store/testing/audit-call-context'` (CR-F014-01 not built yet). Shared support: `tests/support/register-store-harness.ts` |

## T001 first failing run and findings (Observed)

Command: `npm test -- tests/contract/register-bff-contract.test.ts tests/contract/record-door-conventions.test.ts`.
First run, 2026-12-05 18:13: **4 failed, 11 passed**. Every failure had one cause:

- **F1.** `References in …/register-bff.openapi.yaml go round in a loop` from `tests/helpers/openapi-refs.ts`
  `dereference`, raised by `TreeNode` (its `children` are `TreeNode`s) and `TreeView` (whose `descendants` is a
  `TreeNode`). It failed the RDC-12 check of the conventions test (both `it`s), the "every object schema refuses
  undeclared properties" check and the "every schema compiles with ajv 2020" check.
  **Not a contract defect.** A recursive schema is valid OpenAPI 3.1 / JSON Schema 2020, and a nested tree is the shape
  plan.md and `data-model.md` name. Rewriting the tree as a flat list would change field names, which T002 forbids.
  **Fix (in the test helper, not the contract):** `dereference` now writes the reference that would start a schema
  again as `{ $ref: "#<anchor>" }` and gives the schema that `$anchor`, so a validator still follows the recursion and
  a check sees each schema once. A new test proves the recursion is validated at every depth (a grandchild node with an
  undeclared `depth` property is refused).

No other finding: every `$ref` resolves (into F-006's `access-bff.openapi.yaml` and F-013's `records-bff.openapi.yaml`
only); exactly 19 operations, 8 read and 11 write, as plan.md names; no `/history` path; every object schema sets
`additionalProperties: false`; every operation declares 400, 401, 403, 429 and 503 with F-006's `Problem`; every write
takes `Idempotency-Key` and every change of a record already read takes `If-Match`; the answer-key schema compiles under
ajv 2020; the conventions check gives 0 findings against RDC-01 to RDC-12 for the 19 register doors.

**Contract files changed by T002: none** (no finding was in them).

`spectral`: **not run**. Spectral is not installed (F-008 OD-4); the checks above run as Vitest tests over the parsed YAML.

## Plan documents updated

For re-approval at the code gate (AGENTS.md "Stale approvals"; G3 will report STALE for these):

| File | Task | What changed |
|---|---|---|
| `architecture/CR-F014-01-record-store-change-sets-history-hierarchy-directory-sync.md` | T002 (a), (b) | Part B port row: `createAuditCallContext` exported only from `connectors/record-store/testing/audit-call-context.ts`, never from `connectors/record-store/index.ts`; the import check is transitive. Part B mock `store.ts` row: `records-audit` uses the run-bound, simulated-only token. Part B negative test text: transitive import scan |
| `threat-model.md` | T002 (a), (b) | T-23 control: the test-support entry point, the transitive check and the run-bound token |
| `test-strategy.md` | T002 (a), (b) | TS-44: transitive import scan, `index.ts` export check, static token refused; fail criteria to match |
| `plan.md` | T002 (c) | P17 row: S6 is the change-history-values sequence (a user's history read and the audit call context), not the removed history door |

## Changes to another feature's files outside a CR

| File | Owner | What changed and why | Owner's tests |
|---|---|---|---|
| `tests/helpers/openapi-refs.ts` | F-013 | `dereference` handles a recursive schema (finding F1) instead of throwing. Output for non-recursive schemas is unchanged | `tests/contract/records-bff-contract.test.ts`, `tests/contract/record-door-conventions.test.ts`, `tests/system/record-door-problems.test.ts`, `tests/system/door-inventory.test.ts` pass unchanged (Observed, 18:20) |
| `tests/contract/record-door-conventions.test.ts` | F-013 | Always reads the register contract (T001 asks for it) and one test that its 19 doors give 0 findings | passes (Observed) |

## Decisions taken by default

None yet.

## For a person

None yet.
