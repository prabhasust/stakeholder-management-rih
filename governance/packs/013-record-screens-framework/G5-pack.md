Ready for review

# G5 pack — F-013 Record Screens Framework — prepared by agent for human review

Approver: code owner (held by the product owner under WVR-001). Branch `sdd/F-013`. The agent did not commit, push or
open a pull request (implement guardrails): the sdd driver's snapshot commits hold the work, and the workflow opens the
pull request after approval. The "How to read this change" note is in `implementation-notes.md` (last section).

## 1. What you are approving

The pull request diff of `sdd/F-013` against `main` for F-013's 37 tasks. Key files at the time of this pack:

| File | SHA-256 |
|---|---|
| `specs/013-record-screens-framework/tasks.md` (ticks only) | `9989ce2a23fb7f0fb03bc4e7d7652bb9fcdf0b704ecdd0874cf7a35a89fb22a5` |
| `specs/013-record-screens-framework/implementation-notes.md` | `b59688e1d2714907782dd6e4785fda225293be554f512a5d1634a4d2d3d9e38a` |
| `docs/architecture/architecture.md` (§9, T032) | `a02aff22ce177a6c924578ab8710ff2168d8f3ba83e327244146d1bcadd7685e` |
| `docs/runbook-f013.md` (T035) | `68a0aa5e0099e634810082e4b7dabdc7b581ebd8c71800b66bc613b9f3047bb8` |
| `docs/release-notes/F-013.md` (T036) | `64b440a85244658ade4c928037897f6cd53c044628b755927510d4c8f0f2bc4c` |
| `connectors/shared/retry.ts` (**PROPOSAL CR-F013-04**, F-002's file) | `32e3f5ef86fb7ad066fa5f5a25a4fd0d6b9c3848539f66eb064f2d41050577f6` |
| `tests/unit/retry-budget-boundary.test.ts` | `eecb2ed75d9b65ff7dcf18796ba7fee2846d3110ebd1292e67a9a2286d180ade` |
| `tests/e2e/framework-form.spec.ts` (T030) | `10c05a02fbd3d41ece53a1b1252c4074ae92be60ac7a865bc81121567b0c601a` |
| `apps/web/src/features/shell/components/Shell.tsx` (F-010's file; T027 and T037) | `09f3ae75a2f677794352f6f2343cb7ff919660ae7a809e1b3cdc102252a0b679` |

Also for re-approval (STALE by design): the plan documents changed at the tasks stage (list in `implementation-notes.md`,
"Plan documents updated") and `docs/architecture/architecture.md`.

## 2. Summary in five lines

- One command (`npm run start:local`) and one test helper (`startSystem()`) start the whole simulated system from one
  definition; eight older tests moved onto it with every assertion kept.
- Three read doors (list, record, search) on the backend run F-006's access decision and log; a refused record looks
  exactly like a missing one.
- The list, record page and form building blocks, and shared components, are proved on simulated-only proving pages
  against the framework answer key, with accessibility and performance checks.
- Story 4 (saves are never lost silently) is proved end to end through a **test-only** proving door (GAP-F013-01, carried
  to F-014); F-013 adds no door that changes records.
- This run found and fixed a real wrong-message bug (a throttled save could say "could not confirm"), which needs a
  one-line change in F-002's file: **your decision, CR-F013-04**.

## 3. Trace coverage

`check_traceability.py --feature 013 --stage implement`: **TRACEABILITY PASSED** (Observed): no requirement without a task,
no task without trace ids, no requirement without a test. Hand-offs (FS-INT-04, FS-MIG-06, FS-RPT-06, NFR-PERF-01 and
others) are traced by `tests/unit/f013-carried-requirements.test.ts`, which proves each has a named owner in the release
notes, not that it is met.

## 4. Review results and checks (Observed in this session)

| Check | Result |
|---|---|
| Build | passed |
| Tests (`npm test`) | 543 of 546 files passed; the 3 failing are F-012's infra template tests timing out at 5 s under full load; alone 71 of 71 pass |
| Lint, type check | passed |
| Security suite (includes F-001's repository scan) | 54 files, 352 passed |
| Secret scan (gitleaks) | **not run**: not installed |
| End to end | 278 passed, 0 failed, 2 skipped (sandbox-build tests) |
| Performance | list p95 154 ms, record page p95 96 ms (budget 3 s), search p95 63 ms (budget 5 s) |
| Residency | passed (0 region problems) |
| Graph scopes | passed (0 problems; no scope added) |
| Gate check G4 | passed |

No independent E-review was run by the agent (a builder never arranges its own review, A1 rule 11). E06 and, for this
change, E03 (access paths), E07/E08 (screens) and E12 (connector and mock) are for the reviewers.

## 5. Assumptions and open questions (owners)

- **PROPOSAL CR-F013-04** — code owner / F-002 owner, at G5: accept the `>=` in `connectors/shared/retry.ts`, or reject
  (then revert one line; the throttled form tests fail intermittently and the defect goes to F-005).
- **OI-F013-01** — architect, G5: record-store sort rule and collation against Dataverse.
- **OI-F013-04** — F-011: the hosted cursor key (fail closed until supplied).
- **A-T011-1** — architect: the one mock control is F-043's loopback HTTP server.
- **A-T013-1** — architect: F-008's privileged-access port fails closed in the started system.
- **Change to another feature's file**: `Shell.tsx` (F-010) now registers the proving extras only on a proving page,
  so F-010's own request test passes unchanged.
- Every other ASSUMPTION is listed under "Decisions taken by default" in `implementation-notes.md`.
- For a person: gitleaks; the Edge run; the sandbox hand-off (NFR-INT-11, CR-F013-01 parity).

## 6. Changes since last approval

New for G5. Since G4: `tasks.md` boxes ticked (G4 reports passed); `docs/architecture/architecture.md` §9.8 added (T032).
CR-F013-03 was applied under the G10 restart decision (`review/convergence-feedback-1.md`).

## 7. Agent self-check

- Only the listed tasks were built; `tasks.md` changed only by ticking boxes. No human-owned file was edited.
- Simulated mode only; no tenant, no internet, no live connector, no deploy, no new dependency.
- Each behaviour test was seen to fail before the code passed, except where `implementation-notes.md` says otherwise
  (T007 Inferred; the carried-requirements check at T037).
- Stop events: the earlier disk-full stop was resolved at the 17:25 restart (5.4 GB free).
- Injection suspects: none.

## 8. Recommendation (the agent's, not a decision)

**Approve with conditions:** (1) decide CR-F013-04; (2) a person runs gitleaks and the Edge suite before merge; (3) the
sandbox hand-off is scheduled with F-011's cursor key.
