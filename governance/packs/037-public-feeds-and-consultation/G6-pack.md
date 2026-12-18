# G6 pack — 037-public-feeds-and-consultation — prepared by agent for human review

**Needs input.** The feature is nearly converged: every earlier task is ticked and H1 is cleared. One real defect remains (T-RATE-01 fails), so two tasks were appended as Phase 13. The agent does not approve.

## 1. Outcome

- Result: **tasks appended**: Phase 13 Convergence, T077 (HIGH) and T078 (LOW). Run `/speckit-implement` for them, then converge again.
- Tasks before this run: all 76 ticked (T001 to T076).
- G4 gate check (**Observed**): failed only as expected. G3 is STALE for `plan.md`, `data-model.md` and `quickstart.md`, which T073 told the implementer to correct (listed in `implementation-notes.md`, "Plan documents updated"). A person re-approves them.
- I could not confirm from this checkout that all G5 pull requests are merged by humans. A person must confirm.

## 2. Findings

| ID | Gap | Severity | Source | Evidence (mode) | Task |
|---|---|---|---|---|---|
| F1 | partial | HIGH | FR-012, NFR-INT-03 | **Observed, simulated**: `npx vitest run tests/unit/public-sources-limits.test.ts` alone: both T-RATE-01 cases fail (11 sequential reads give 12 arrivals at the source; 31 reads at once miss the 30-success count). The implementer recorded these passing at T051, so something changed since or the fake-clock timing is fragile. | T077 |
| F2 | unrequested | LOW | hygiene | `test-results/register-duplicate-timing.json` is modified by test runs | T078 |

## 3. Classification

| Area | Status | Evidence (mode) |
|---|---|---|
| FR-001 to FR-011, FR-013 to FR-027, NFR-001 to NFR-004, NFR-SEC-A06, A11 | Met | **Observed, simulated**: 503 tests in the F-037 group, 499 passed in a run of 3 workers; the 4 failures were all T-RATE-01 (FR-012) and in a later run of the group 1 failed; `npm run type-check` passes |
| FR-012 (limiter part) | Partial | F1 above |
| FR-022, FR-023, FR-021 (start parts, probe doors, samples) | Met | Observed by the implementer (T024 to T027, T058 to T066), their test files are in the passing group |
| Traceability | One line open | `check_traceability.py --feature 037 --stage implement` **Observed**: "Requirements without tests: NFR-INT-01". The approved `traceability.md` row reads `NFR-INT-01 | T028 | n/a` (no test id). T028's test covers it. |
| Extra | `public-sources-plan.ts` split files, `source-call.ts`, `mocks/shared/public-source-*.ts` | Declared as assumptions in the notes; low risk |

## 4. Needs a person

1. **Traceability row**: `traceability.md` is approved, so raise a G03 change if the NFR-INT-01 row should name `tests/unit/public-sources-settings.test.ts`.
2. **F-048 `local-pack.schema.json`**: its `kind` enum lacks the four new kinds and its viewer list lacks the two service personas (`tests/contract/local-pack.test.ts` fails). A G3 change request on that feature.
3. **H2** (OI-04) before any sandbox or live use of CON-16; **H3** secret scan (not run); **H4** OI-02 before F-045's plan.
4. Re-approve G3 for the three plan documents; accept the three version-only edits to other features' contracts.
5. The full suite has never completed (stopped at 80 minutes). A person or a longer run should record a whole-suite count. Two `local-start-simulation` cases time out at the 5 s limit (pass at 30 s); port 3000 is in use on the build machine.
6. Confirm G5 merge state.

## 5. What a person must still run in sandbox (NFR-INT-11)

Evidence from the mocks is early warning only. Access rules, report security and any AI behaviour need real services in sandbox mode. For F-037 this is CON-15 and CON-16 against a real approved source, which does not exist yet; the 13 checks are in `sandbox-handoff.md`. Nothing here counts as access-rule evidence.

## 6. Checks run (this session)

| Check | Result |
|---|---|
| `check_gate.py --feature 037 --gate G4` | Failed as expected (G3 stale, three plan documents) |
| type-check | ✔ Observed |
| F-037 test group (41 files) | ✘ T-RATE-01 fails (F1); the rest pass |
| `check_traceability.py --feature 037 --stage implement` | ✘ NFR-INT-01 row (needs a person) |
| build, lint, scan, residency, graph-scopes, full suite | not run by me; the implementer's T074 record: build, lint, residency, graph-scopes pass; scan and full suite not run |

## 7. Files

`specs/037-public-feeds-and-consultation/tasks.md` (Phase 13 appended); `specs/037-public-feeds-and-consultation/uat.md` (header updated); this pack. No code changed.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/037-public-feeds-and-consultation/tasks.md` | on branch `sdd/F-037` | not computed |
| `specs/037-public-feeds-and-consultation/implementation-notes.md` | on branch | not computed |
| `specs/037-public-feeds-and-consultation/spec.md` | G2 approved | a241ec10b892 (from G4 pack) |
