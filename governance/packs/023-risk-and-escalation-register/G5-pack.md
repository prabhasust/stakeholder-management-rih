# G5 pack — F-023 risk and escalation register — prepared by agent for human review

**Needs input.** The register is built and 85 of 88 tasks are ticked. Before this can pass, a person must write two data
review records, run the tests again at pack 2.13.0 and run the secret scan. FR-031 (the Home card) is not met. This is
not a pass.

## 1. What you are approving

The files of `sdd/F-023` against its base `dafa433`: 303 files, +12,050 / -475 (counted before this pack was written).
The workflow's snapshot commits hold the work; the agent made no commit.

**Start with the pictures**: `specs/023-risk-and-escalation-register/evidence/screens/` (register as table and matrix,
risk page, forms and dialogs at 1440 and 390 px), with the review in `evidence/defects.md`.

Paths are under `specs/023-risk-and-escalation-register/` unless they start with another folder.

| File | SHA-256 (first 12) |
|---|---|
| `spec.md` (not changed) | `48f3da5ac64c` |
| `plan.md` | `a35a59826a70` |
| `tasks.md` (ticks only) | `0ae56c2ef84a` |
| `implementation-notes.md` | `4e1a8622634d` |
| `traceability.md` | `d8bf12733818` |
| `contracts/risk-bff.openapi.yaml` | `e24640e6265a` |
| `sandbox-handoff.md` | `241dfbc90e81` |
| `docs/runbook-f023.md` | `0ed656a6c8c8` |
| `docs/release-notes/F-023.md` | `d3023e81253a` |
| `data/synthetic/seeds/sys-001.json` (for review GEN-018) | `031260978463` |
| `data/synthetic/seeds/sys-001-changes.json` (for review GEN-009-R8) | `bdd177f537f3` |

## 2. Summary in five lines

1. A risk register with table and matrix views, a risk page, create and edit, owner change, close and archive.
2. Escalation to ELT and clearing it, with history and one event per escalation; people, issue and interaction links.
3. One new right (the S&E lead may escalate; a risk's owner may too) and three new record tables, in the mock only.
4. The pack is 2.13.0 with 59 risks, 3 escalated.
5. Everything ran in simulated mode, with synthetic data.

## 3. Trace coverage

- Every requirement has a task and every task a trace id.
- `check_traceability.py --stage implement` **fails**: no test cites FS-NOT-04, FS-POS-02, FS-R2-02, FS-RPT-01 or
  FS-SOC-03. They are carried to other features. No empty citation was added.
- **FR-031, Story 2 scenario 6, SC-011 and TS-39 are not met** (OI-F023-12). The script does not show this: it counts
  other features' FR-031 tests.
- Open tasks: T018 (its `npm test` needs the review records), T089 (secret scan) and T091 (both).

## 4. Check results (Observed)

No independent E-review was run by the builder (A1 rule 11).

| Check | Pack | Result |
|---|---|---|
| `npm test` | 2.10.0 | 849 files passed, 3 failed: two need ports 3000 and 5173, held by a process outside this checkout; one failed under load and passed alone |
| Browser suite, full | 2.10.0 | 1,269 passed, 354 skipped, **1 failed** (below) |
| `npm run test:perf:risks` | 2.10.0 | 2 passed; the 95% speed measure is deferred (WVR-PERF-01) |
| `npm test -- --maxWorkers=3` (latest run) | **2.13.0** | **742 files passed, 108 failed, 2 skipped** (142 tests failed). The log points to the missing GEN-018 review record; that this explains every failure is inferred until it exists |
| Six slow test files | 2.13.0 | Went over the 5 s limit in an earlier full run; no timeout with three workers |
| `generate`, `validate`, `reconcile`; build; lint; type check | 2.13.0 | pass |
| Residency; Graph scopes | 2.13.0 | pass (12 processing locations unrecorded, none added) |
| Gate G4 | - | G3 stale only for documents the tasks told the builder to update |
| `gitleaks detect` | - | **not run**: no permission in this run |

The browser failure is `register-tree` "a renamed unit" (an F-014 spec). The error is `route.fetch: Test ended`: the
test before it can finish while its request handler is still running. It passed alone (4 of 4) and failed in both full
runs. Whether it also happens without F-023 was not checked.

**The system, browser and speed tests have not run on 2.13.0**: the system does not start there yet.

Not shown by this evidence: access rules, column security and the real record store. The mocks are early warning only;
see `sandbox-handoff.md`.

## 5. Open items

| Item | Owner |
|---|---|
| Write `directory-review-GEN-018.yaml` and `change-records-review-GEN-009-R8.yaml`, then run `npm test` and `npm run test:e2e` | product owner, then coordinator |
| Run `gitleaks detect --source . --config .gitleaks.toml --no-banner` | coordinator |
| 2.13.0 assumes F-016 takes 2.12.0. GEN-017 and GEN-009-R7 (F-051) have no review record either | coordinator |
| Re-approve G3 for `plan.md`, `quickstart.md`, `risk-answer-key.schema.json`, `risk-screens-ui.md`; G4 for the ticks | coordinator |
| Accept that FR-031 is not met, or plan the Home card (OI-F023-12) | product owner |
| DEC-F023-15: a risk is marked by icon tile and the word "Risk", not a type strip | product owner |
| Spec wording: FR-030 "type strip", FR-031, the "duplicate" edge case | product owner |
| Allow the word "rating" in the risk screens only (the design test bans it elsewhere); add a "Risk matrix" pattern | design-system owner |
| E09 writing audit of the agent-written pack text in `data/synthetic/config/risk-plan.json` (OI-F023-06) | reviewer |
| Screens show "Hub user" for an owner until the internal-people sync has run, and for an administrator with no other role | code owners; F-034 |
| Slow tests close to or over the 5 s limit | code owners |
| `tests/unit/zz-debug-t016.test.ts` is on the base and writes `test-results/debug-t016.txt`. Not F-023's; left as is | code owners |
| Other open items OI-F023-01 to -11 (`plan.md`) and every `ASSUMPTION:` in the notes | their owners |

## 6. Changes to earlier features and tests

Listed under "Decisions taken by default" and "How to read this change" in the notes. The ones to look at:

- Test expectations changed where F-023 changes the fact they state: table count, the S&E lead's `approve` right, the
  quick-create menu, F-014's category list.
- The F-013 probe test's time limit went from 4 to 7 minutes.
- Shared web code: F-013's "More actions" focus, `RecordActions`, `useMayCreate`, the request sender, and F-014's
  owner picker and person page ("Open risks only").

## How to read this change

1. `contracts/risk-bff.openapi.yaml` (19 doors) and `contracts/risk-screens-ui.md` (screens and messages).
2. Store: `packages/canonical-model/`, `connectors/record-store/`, mock rules RS-20 and RS-21.
3. Who may escalate: `packages/access-model/`, then `services/bff/src/risks/escalation.ts`.
4. A read: `api/risk-door-registry.ts` → `api/risk-doors.ts` → `risks/risk-lists.ts` or `risks/risk-page.ts`.
5. A write: `api/risk-write-call.ts` holds the shared steps; then the write, escalation and link doors.
6. Screens: `apps/web/src/features/risks/`, starting at `RiskRegisterPage.tsx` and `RiskRecordPage.tsx`.
7. Test data: `data/synthetic/config/risk-plan.json`.

An escalation writes the risk, its history row and its event row together or not at all. A hidden record and a missing
record get the same reply everywhere.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `.specify/memory/constitution.md` | as on the branch | `973481983343` |
| `governance/baseline/BASELINE-MANIFEST.md` | as on the branch | `11ac1faacfb9` |
| `design/design-system.md` | as on the branch | `36081df7bf72` |
| `specs/023-risk-and-escalation-register/spec.md` | approved | `48f3da5ac64c` |
