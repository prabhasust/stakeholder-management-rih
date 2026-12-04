Ready for review

# G6 pack — F-013 Record Screens Framework — convergence — prepared by agent for human review

Stage: converge (B09), 2026-12-04. Prepared by the agent; it approves nothing. No commit, push or pull request was
made (the coordinator commits). Mode of every run: **simulated**.

**Outcome: `tasks_appended`.** All 37 tasks are ticked, and every check passes in this session (Observed). The
assessment found 3 gaps, appended as **Phase 11: Convergence, T038 to T040**:
- one constitution P3 finding: a change to F-002's shared retry rule that has no change request yet;
- one partial requirement: the command palette on a list page (FR-044, US3/AC10);
- one awareness item: edits to other features' files that no change request names.

## 1. What you are approving

| File | SHA-256 (12) |
|---|---|
| `specs/013-record-screens-framework/spec.md` (unchanged since tasks stage) | `46d06b2158a4` |
| `specs/013-record-screens-framework/plan.md` (unchanged since tasks stage) | `9b1632e95216` |
| `specs/013-record-screens-framework/tasks.md` (Phase 11 appended; nothing else changed) | `b37f3519ffef` |
| `specs/013-record-screens-framework/uat.md` (new, D09; 32 simulated + 2 sandbox scenarios, all `not run`) | `aec548742070` |
| `specs/013-record-screens-framework/implementation-notes.md` (unchanged by this stage) | `0cdaea33efb3` |
| `specs/013-record-screens-framework/change-requests.md` (unchanged; CR-F013-03) | `f1af1031a302` |
| `docs/architecture/architecture.md` §9 (T032) | `a02aff22ce17` |
| `docs/runbook-f013.md` (T035) | `68a0aa5e0099` |
| `docs/release-notes/F-013.md` (T036) | `64b440a85244` |
| `data/synthetic/answer-key/framework-answer-key.json` (pack 2.5.0, generator output) | `f0be520f9a41` |

The code is branch `sdd/F-013` at `35fa14e` plus this stage's two document changes. Reading order: the G5 pack,
then `implementation-notes.md` "How to read this change", then §3 and §4 below.

**Stale approvals (expected at this stage):** `check_gate.py --gate G4` **passed** (Observed). This stage changes
`tasks.md` (Phase 11 appended), so G4 reads STALE from now on. The plan documents updated at the tasks stage are listed
in `implementation-notes.md` "Plan documents updated". A person re-approves them at the code gate.

## 2. Summary in five lines

1. All 37 tasks are ticked. Build, 4,714 unit, integration and system tests, lint, type-check, 278 end-to-end tests, traceability, residency and graph scopes all pass this session (Observed).
2. **C1, CRITICAL (P3):** the `>=` change in F-002's `connectors/shared/retry.ts` (PROPOSAL CR-F013-04, T031) is in the code but has no change request on the owning feature's artifact → T038.
3. **C2, HIGH (partial):** Ctrl+K offers "Go to record" on a record page but not on a list page. FR-044 and US3/AC10 say "list or record" (the plan and UI contract only name the record page) → T039.
4. **C3, MEDIUM (unrequested):** eight edits to other features' files that CR-F013-01 to CR-F013-03 and the task paths do not name. One is F-010's `use-shell-session.test.tsx` timeout → T040.
5. All evidence is from mocks (simulated) and is early warning only. The read doors in sandbox, CR-F013-01 parity, Edge and gitleaks are for a person.

## 3. Trace coverage

**Checked:** FR-001 to FR-044 (FR-029 moved to F-016), SC-001 to SC-011, and the acceptance scenarios of Stories 1, 2,
3, 4, 6, 7 and 8 (Story 5 is in F-016). Also the plan decisions DEC-F013-01 to DEC-F013-08 and CR-F013-01 to
CR-F013-03, and constitution P1 to P20. `check_traceability.py --feature 013 --stage implement`: **PASSED** (Observed).

| Classification | Requirements | Evidence (mode) |
|---|---|---|
| **Met** | FR-001 to FR-028, FR-030 to FR-043; SC-001 to SC-011 | Test files named per task in `tasks.md` and the threat map in `implementation-notes.md` (T033). Re-run this session: `npm test` 547 files passed; `npm run test:e2e` 278 passed (Observed, simulated) |
| **Met through a test-only door** | FR-022 to FR-027, SC-005 (Story 4 scenarios 2 to 11) | `tests/e2e/framework-form.spec.ts`, `tests/system/framework-form.test.ts` through `tests/stand-ins/framework-write-door.ts` (never in `npm run start:local`; TS-05, TS-30). GAP-F013-01 to F-014 |
| **Partial** | FR-044, US3/AC10 (list page) | `RecordPage.tsx` registers palette entries; `RecordList.tsx` does not (Observed by reading the code) → T039 |
| **Contradicts** | Constitution P3 (CR-F013-04 not filed) | `connectors/shared/retry.ts:94` → T038 |
| **Extra (unrequested)** | Cross-feature edits listed in T040 | `git diff` since F-013 started (Observed) → T040 |
| **Handed on** | FR-029, FS-INT-04, SYN-TIM-01 (F-016); FS-ROL-01 (F-015); FS-RPT-06 (F-027); FS-MIG-06 (F-033); NFR-PERF-01, -09 (F-036); FS-ACC-10 (F-008); OI-F013-04 (F-011) | `docs/release-notes/F-013.md`, checked by `tests/unit/f013-carried-requirements.test.ts` |

**What only a real service can prove (NFR-INT-11, P18; a person runs these in sandbox):**
- the three read doors' access decisions, masking, access-log entries and refusals against UST-tenant Dataverse, as each seeded role (F-006 T107 hand-off, extended);
- CR-F013-01 sort and one-table search parity and the store's collation (OI-F013-01);
- the hosted cursor key (OI-F013-04, F-011).

Nothing in this pack counts as that evidence.

## 4. Review results

### Convergence findings

| ID | Gap | Severity | Source | Evidence | Task |
|---|---|---|---|---|---|
| C1 | contradicts | CRITICAL | Constitution P3 | `retry.ts` changed from `>` to `>=` (F-002's rule). It is recorded only as a PROPOSAL in `implementation-notes.md`; it is not in `change-requests.md` | T038 |
| C2 | partial | HIGH | FR-044, US3/AC10 | No `useRegisterPaletteEntries` in `RecordList.tsx` or the proving list; the TS-21 e2e test checks the record page only | T039 |
| C3 | unrequested | MEDIUM | tasks.md rules; P3 | Edits outside CR-F013-01 to 03: `use-shell-session.test.tsx` (F-010), `App.tsx`, `Shell.tsx`, `probe.ts`, `start-background-simulated.ts`, `simulated-access-services.ts`, `start-backend.ts`, `playwright.config.ts`. They are additive, and the owners' tests pass (Observed), but no owner has accepted them | T040 |

**Summary metrics:**
- Checked: 43 FRs (FR-029 handed on), 11 SCs and 66 acceptance scenarios; 8 plan decisions and 3 CRs; 20 constitution principles.
- Findings by gap type: missing 0, partial 1, contradicts 1, unrequested 1.
- Findings by severity: CRITICAL 1, HIGH 1, MEDIUM 1, LOW 0.

### P10 gaps for the code gate to decide (reported, not tasks)

The constitution says a test never seen failing first is reported as a P10 gap for the code gate, never as a pass. From
`implementation-notes.md`:
1. T007's first failing run is **Inferred**, not Observed.
2. T020's failing run was reported by a delegate and not seen by the parent.
3. At T024 to T026 and T030 the code was drafted before the tests. The failing run was seen by switching the code off for the run.
4. `tests/unit/f013-carried-requirements.test.ts` was never seen failing.

## 5. Assumptions and open questions

| # | Question | Owner |
|---|---|---|
| Q1 | G5 is not approved: `governance/approvals/013-record-screens-framework/` holds G2 to G4 only, and no G5 PR has been merged. This run carried on as F-010's convergence did. Confirm the order at the code gate | Tech lead |
| Q2 | Accept or reject CR-F013-04 (after T038 files it). If rejected, revert the line; the throttled save then fails intermittently, and the gap goes to F-005 as a defect | F-002 owner |
| Q3 | FR-044 on a list: is "Go to record" one entry per record on the shown page (T039's reading), or something else? | Product owner |
| Q4 | The P10 gaps in §4 | Code-gate approver |
| Q5 | ASSUMPTIONs A-T011-1 (one HTTP mock control) and A-T013-1 (elevation port fails closed) | Architect |
| UAT | Run `uat.md` (all `not run`) | Product owner and testers |

## 6. Changes since last approval

G6 has not been approved before. This stage changed only:
- `tasks.md`: Phase 11 appended;
- `uat.md`: new;
- this pack: new.

No code, `spec.md` or `plan.md` changed.

## 7. Agent self-check

- Rules followed: A1, A4, A6 and the converge skill. No human-owned file was edited. `tasks.md` was changed only by appending Phase 11.
- Checks this session, all **Observed**:

| Check | Command | Result |
|---|---|---|
| Gate | `check_gate.py --feature F-013 --gate G4` and `--gate G4` | GATE CHECK PASSED (waiver WVR-001 noted) |
| Build | `npm run build` | passed |
| Tests | `npm test` | 547 files passed; 4,714 tests passed, 19 skipped (they predate F-013), 4 todo |
| Lint | `npm run lint` | passed (exit 0) |
| Type check | `npm run type-check` | passed (exit 0) |
| End to end | `npm run test:e2e` | 278 passed, 2 skipped (sandbox-build only) |
| Traceability | `check_traceability.py --feature 013 --stage implement` | PASSED |
| Residency | `check_residency.py` | PASSED, 0 region problems |
| Graph scopes | `check_graph_scopes.py` | PASSED, 0 problems |

- **Not run:**
  - gitleaks: not installed (`which gitleaks`).
  - Spectral: not installed.
  - Edge: not available.
  - `npm run test:perf:framework`: not re-run this session. Its last Observed run is at T034.
- Working tree: the e2e run rewrote the tracked `test-results/contrast-report-e2e-profile.json`. The coordinator restores it or keeps it before committing.
- Stop events: none. Injection suspects: none.

## 8. Recommendation (the agent's, not a decision)

**Do not approve G6 yet.** Run `/speckit-implement` for T038 to T040, then converge again. C2 is a small code change. C1
and C3 need a person's decision on change requests that the implementer files.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/013-record-screens-framework/spec.md` | G2, Q2 bullet at tasks stage | `46d06b2158a4` |
| `specs/013-record-screens-framework/plan.md` | G3, updated at tasks stage | `9b1632e95216` |
| `specs/013-record-screens-framework/tasks.md` | after Phase 11 | `b37f3519ffef` |
| `specs/013-record-screens-framework/implementation-notes.md` | after T037 and the verification fix | `0cdaea33efb3` |
| `specs/013-record-screens-framework/review/convergence-feedback-1.md` | feedback 1 | `2e2581a04df2` |
| `governance/packs/013-record-screens-framework/G5-pack.md` | implement stage | `167d80cd370f` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
