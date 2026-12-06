# pr gate feedback #2

Code gate decision 2 for F-050: the rebase to pack 2.9.0 (coordinator agent under DLG-001, 7 Dec 2026). PR review pass 2 found 0 blocking findings. The polish round is accepted.

Observed by the coordinator:
- The new `evidence/after/` screenshots show no horizontal overflow, navigation as rows, the table on the card surface, one sensitivity chip and no heading box.
- `npm run tokens:contrast`: allPass true, 246 rows, 0 failing.

**Rebase done by the coordinator:** merge commit `0f2e5e4` brings in the base (F-019 merged, R-F-019).
- Generated data files (`data/synthetic/answer-key/*.json`, `data/synthetic/generated/*.json`, `seeds/sys-006.json`) take the base's version as placeholders. Regenerate them.
- Code conflicts are resolved as unions:
  - `generate-pack.ts`: design-system items plus F-019's AI switch, both answer keys, and the writing audit with the design-system invented names.
  - `ring-fencing-surfaces.ts`: `builtBy` includes F-019 and F-050.
  - `vitest.offline.config.ts`: the register suites stay moved to `register-offline`, and F-019's suites stay in `assistant-offline`.
- type-check passes.

Do now, as midbuild decision 1 set out:
1. Set the pack to **2.9.0**: `pack.json`, the packVersion consts in `specs/006-access-model/contracts/access-answer-key.schema.json` and the two F-009 contracts, and the version tests that assert the literal. Set `data/synthetic/config/directory-changes.json` `reviewRecordId` to `GEN-009-R5`.
2. Run `npm run generate`, `npm run validate` and `npm run reconcile`. Compare `seeds/sys-001.json` and `sys-001-changes.json` with the base. They must differ **only** in `packVersion` and `generationId` (GEN-015) or `reviewRecordId` (GEN-009-R5). Record the SHA-256 of both in implementation-notes. If anything else differs, stop with a G01 note naming the field.
3. Write no `governance/approvals` file. The coordinator drafts GEN-015 and GEN-009-R5 for the product owner. Until they are recorded, the tests that start the system fail on "no review record yet". That failure is expected; record it as such, by name. Every other test must pass.
4. Fix what the merge breaks in F-050's and F-019's tests: counts, fixtures, the bundle budget (the combined first load must still fit 173,532 bytes) and the offline wrapper times. Never loosen a check or raise a limit.
5. Run `npm test`, `npm run test:e2e` (ports permitting), build, lint, type-check, residency, graph scopes and `npm run tokens:contrast`, and record them. Fix the `RegisterBadges.tsx` missing space (`&&<span`).

Then stop at the pr gate.
