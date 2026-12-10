# G6 pack — 037-public-feeds-and-consultation — prepared by agent for human review

**Blocked.** The convergence found no work that is not already a task, but 12 tasks are still open and every one waits on H1 (two version-only review records only a person can write). The feature is not converged. The agent does not approve.

## 1. Outcome

- Result: **not converged, nothing appended**. `tasks.md` is unchanged. Every gap found is already an open task, so a new Convergence phase would only duplicate them. (**Inferred** from reading `tasks.md`, `implementation-notes.md` and the code tree.)
- 64 tasks are ticked. 12 are open: T024, T025, T026, T027, T058, T059, T063, T064, T065, T066, T074, T075.
- G4 gate check: **failed only as expected**. G3 is STALE for `plan.md`, `data-model.md` and `quickstart.md`, which T073 told the implementer to correct (listed in `implementation-notes.md`, "Plan documents updated"). A person re-approves them.
- I could not confirm from this checkout that all G5 pull requests are merged by humans. A person must confirm.

## 2. Classification (summary)

| Area | Status | Evidence (mode) |
|---|---|---|
| FR-001 to FR-021, FR-024 to FR-027 (connectors, mocks, seeds, answer key, faults, settings, engine intake) | Met where built; full-system proof **missing** until H1 | Observed by the implementer in simulated mode, as recorded in `implementation-notes.md`; not re-run by me |
| FR-022 (both mocks start with one command) | Missing: T024 to T027 | Blocked by H1 |
| FR-023 (ring-fence probe sub-doors, access refusals) | Missing: T025, T065, T066 | Blocked by H1 |
| FR-021 samples, FR-006/007 full-run lodging check | Missing: T058, T059, T063, T064 | Blocked by H1 |
| NFR verification and security close | Missing: T074, T075 | Last in order |
| Extra | `public-sources-plan.ts` split files, `source-call.ts` (declared as assumptions in the notes) | Observed in notes; low risk |

## 3. Needs a person

1. **H1**: write the identity-seed review record `GEN-025` and the change-records review `GEN-009-R15` (ids, hashes and paths in `implementation-notes.md`). Then run `/speckit-implement` for the 12 open tasks.
2. **F-048 `local-pack.schema.json`**: its `kind` enum lacks `directory-change`, `policy-item`, `consultation`, `submission`, and its viewer list lacks the two new service personas (118 messages in `tests/contract/local-pack.test.ts`). The file is human-owned; raise a G3 change request, as CR-F037-05 did. I did not add a task, because the implementer may not edit it.
3. **H2** (OI-04) before any sandbox or live use of CON-16; **H3** secret scan; **H4** OI-02 before F-045's plan.
4. Re-approve G3 for the three plan documents; accept the three version-only edits to other features' contracts.
5. Optional: the 5 s test timeout under a full parallel run; port 3000 in use on the build machine (not caused by F-037).

## 4. What a person must still run in sandbox (NFR-INT-11)

Evidence from the mocks is early warning only. Access rules, report security and any AI behaviour need real services in sandbox mode. For F-037 this is CON-15 and CON-16 against a real approved source, which does not exist yet; none is approved. Nothing was run in sandbox mode.

## 5. Checks run (this session)

| Check | Result |
|---|---|
| `check_gate.py --feature F-037 --gate G4` | Failed: G3 stale for three plan documents (expected, see section 1) |
| build, test, lint, type check, scan, residency, graph-scopes | **not run** by me (converge reads and reports only). The implementer's last recorded run (T016 to T073): build, lint and type-check pass; tests 274 failed of 691 files, all known (H1, F-048 enum, port, timeouts) |

## 6. Files

`specs/037-public-feeds-and-consultation/uat.md` (new; 12 scenarios, all not run). No other file was changed.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/037-public-feeds-and-consultation/tasks.md` | on branch `sdd/F-037` | d4e4c728d230 |
| `specs/037-public-feeds-and-consultation/implementation-notes.md` | on branch | not computed |
| `specs/037-public-feeds-and-consultation/spec.md` | G2 approved | a241ec10b892 (from G4 pack) |
