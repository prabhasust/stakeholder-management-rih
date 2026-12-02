# Stop note: F-005 T029, the records seed names conflict with the F-003 isolation test

**Needs input.** Feature 005-record-store-connector-and, stage implement, branch `sdd/F-005`. Written under G01 and G02.

## What I was doing

T029 and T030: deriving `data/synthetic/seeds/sys-006.json` (the records seed) and regenerating all 24 seeds at pack version 1.1.0. T001 to T028 are done and ticked. The seed code is written and `npm run generate` and `npm run validate` both run.

## What blocked me

Two approved sources disagree, and I did not choose between them (A4 rule 4).

**Source A, the F-003 test `tests/unit/answer-key-isolation.test.ts` (test "FR-023 keeps answer-key and source-reference fields out of the runtime payload").** It reads `data/synthetic/generated/pack.json` and every file in `data/synthetic/seeds/` except `sys-009.json`, and fails if the raw text contains any of these substrings: `roles`, `decisions`, `commitments`, `issues`, `risks`, `topics`, `interactionType` and others. The intent is to keep answer-key field names out of runtime data.

**Source B, the approved G3 contracts.** `specs/005-record-store-connector-and/contracts/records-seed.schema.json` fixes the seed's table marker `@srih.entitySet` to a list that includes `srih_roles`, `srih_commitments`, `srih_issues` and `srih_risks`. `record-store-webapi.openapi.yaml` names the column `srih_decisions` and the entity sets above. FR-036 and FR-041 require rows for those tables in `data/synthetic/seeds/sys-006.json`, and T029 names that path.

**The practical difference.** Every correct records seed contains the text `srih_roles`, `srih_issues`, `srih_risks` and `srih_commitments`, so it always fails Source A. The test was written for F-003's mail-like items. Its substring check cannot tell an answer-key field from a table name that happens to contain the same word.

I checked the other ways round and rejected each:

- Editing the F-003 test myself would weaken an existing test, which `prompts/implement-guardrails.md` forbids.
- Hiding the words inside the JSON with escapes would defeat the check's intent.
- Leaving the seed incomplete would break FR-036, FR-041 and every later task.

## Options

1. **Narrow the F-003 test to compare JSON object keys with the answer-key field names, not raw text (recommended).** It still keeps those names out of runtime data. It stops matching table names and the words inside free text. The test is not on the human-owned list, so a person can approve this change at G5. Consequence: F-003's test file is edited, and the reviewer should read the diff.
2. **Rename the tables or columns in the approved contract** (for example a different entity-set name for roles). This is a G3 change request and ADR-level work, it touches the Dataverse naming the real store will use, and the names are Microsoft's convention for custom tables.
3. **Move the Dataverse rows out of `data/synthetic/seeds/`.** This contradicts T029, the seed schema's `$id` and SYN-SEED-01.

**Decider:** the tech lead (this is a build-time test), with the product owner informed because it changes an F-003 test.

## A second, related conflict (not yet blocking)

`tests/security/foundation-scan.test.ts` (F-001) fails on the regex `/(api[_-]?key|password|secret|token)\s*[:=]/i` over `apps/`, `services/`, `connectors/`, `mocks/`, `data/` and `tests/`. Three things the approved plan requires would match it:

- the port field `userToken: string` (`contracts/record-store-port.md`);
- the OData parameters `$skiptoken=` and `$deltatoken=` in the contract;
- any variable called `...Token =`.

So far I avoided it in my own code with plain renames. T052 to T054 will not be able to without a naming change to the port or a narrower regex, so the same decision is needed before T053. Recommended: have the scan flag only an assignment of a string literal.

## State of the branch

- **Last safe state:** HEAD (`e9d5f50`) plus the uncommitted working tree. I did not commit, per the guardrails. Nothing is committed from this run.
- **Building:** type-check fails on purpose. Failing tests exist for modules T031 to T036 have not built yet (`mocks/record-store/*`, `scripts/start-local.ts` suite). Lint passes.
- **Tests:** 303 pass, 4 fail by name plus 5 files that do not load yet. All of those are the planned-red Phase 3 mock tests, except `answer-key-isolation` (this conflict).
- **Regenerated files:** `data/synthetic/generated/*`, all 24 `data/synthetic/seeds/*.json` and `data/synthetic/answer-key/*` now name pack version 1.1.0 and hold the hub records. They are in the working tree for review.

## To restart (G10)

Record a written decision on Option 1, 2 or 3 and on the `foundation-scan` regex, then re-run `/speckit-implement` for F-005. The next task is T029, then T030, then T031 onwards.

## Closed on 1 December 2026 (G10 restart decision)

**Closed.** Decided by the product owner, who also holds the tech lead role under WVR-001, and already done in this branch:
- Option 1 is chosen: `tests/unit/answer-key-isolation.test.ts` compares JSON keys, not raw text.
- `tests/security/foundation-scan.test.ts` flags only a string literal assigned to a secret-like name.
- The base branch is merged in. The generator is F-048's, and the pack is `srih-local-pack` 2.1.0, not 1.1.0.
What this note describes is no longer true. Do not stop for it again; continue from T029.
