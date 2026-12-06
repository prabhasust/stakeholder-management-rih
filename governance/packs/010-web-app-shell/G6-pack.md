Ready for review

# G6 pack — F-010 Web App Shell — convergence — prepared by agent for human review

Stage: converge (B09), refreshed 2026-12-03 after **convergence feedback 2**. Prepared by the agent; it approves nothing.
No commit, push or pull request was made (the coordinator commits). Mode of every run: **simulated**.

**What changed since the last G6 pack:** the cause of the coordinator's failing `SRIH_PROFILE` runs is found and
recorded. In sandbox, missing and unrecognised web modes the sign-in **fails closed** against the mocks (F-004's sign-in
client speaks plain OpenID Connect, which the identity mock serves, only in simulated mode; F-004 T060). That is correct
behaviour, so no app code changed (feedback case (b)). The marker and closing-verification specs now check, in those
modes, the pages reachable without signing in and the fail-closed outcome. Four npm scripts run the profile runs with no
variable on the command line. **112 of 112 tasks are ticked**; all four profile runs pass (Observed).

## 1. What you are approving

| File | SHA-256 (12) |
|---|---|
| `specs/010-web-app-shell/spec.md` (unchanged, G2) | `f8d8e959c8ae` |
| `specs/010-web-app-shell/plan.md` (unchanged, G3) | `5d9c0a90b723` |
| `specs/010-web-app-shell/tasks.md` (T064, T069 ticked; T064 and T107 text per feedback item 1(b)) | `14b9a4aeae38` |
| `specs/010-web-app-shell/implementation-notes.md` (cause, decision, runs) | `5ef6aeb20cfe` |
| `specs/010-web-app-shell/review/impact.md` (feedback 2 section) | `813fb2949267` |
| `package.json` (four `test:e2e:*` scripts, no dependency) | `5e58d385e427` |
| `scripts/run-e2e-with-profile.ts` (new) | `6c9b96113020` |
| `specs/004-sign-in-with-entra/contracts/identity-answer-key.schema.json` (1.1.0, G02) | `e37057ef8dc6` |
| `data/synthetic/directory/generation-log.json` (GEN-005 review recorded) | `0e2270348fb5` |
| `pipeline/proposed/F-010-handoff.md` (uses the scripts) | `89e7f6209df2` |
| `pipeline/proposed/ci-f010-additions.yml` (uses the scripts) | `521a9d4c8179` |
| `specs/010-web-app-shell/uat.md` (UAT-11 expected result) | `424cff45a1dc` |
| `specs/010-web-app-shell/runbook.md` (step 6) | `e47a5650c0f0` |
| `specs/010-web-app-shell/release-notes-draft.md` (unchanged) | `3bfd84a2d9a7` |
| `docs/architecture/architecture.md` (unchanged, T098) | `456977f45e9c` |

The code is the uncommitted change set on `sdd/F-010` on top of `d7a7203`. Reading order: `implementation-notes.md`,
"Convergence feedback 2, applied", then "How to read this change" paragraph 11. Test files changed this round:
`tests/e2e/shell-marker.spec.ts`, `tests/e2e/shell-closing-verification.spec.ts`, `tests/e2e/shell-colour-signals.spec.ts`
(comment only), `tests/unit/shell/components/HubUnavailable.test.tsx`.

**Stale approvals (expected at this stage):** G4 is STALE because `tasks.md` changed (Observed, `check_gate.py --gate
G4`): ticks, plus the T064 and T107 text that feedback item 1(b) asked for. F-004's G3 is stale for
`identity-answer-key.schema.json` by decision (feedback 1, item 2). A person re-approves both at the code gate.

## 2. Summary in five lines

1. Cause of the 36-of-41 failures: a non-simulated web app does not sign in against the mocks; it shows F-004's "Something went wrong while signing in" with the marker (Observed). This is fail closed, by F-004's approved design.
2. In those modes the specs now check the marker on the sign-in page and the sign-in message (1280, 1000, 375, 320 px, 200% zoom, print, axe) and that the hub never opens; the signed-in cases are skipped with a stated reason.
3. Simulated mode is not weakened: the same 197 e2e tests pass; the new fail-closed test is skipped there.
4. `npm run test:e2e:mode-sandbox`, `:mode-missing`, `:mode-unrecognised` (13 passed, 12 skipped each) and `test:e2e:second-brand` (5 passed); T064 and T069 ticked.
5. All evidence is from mocks (simulated), early warning only. Sandbox, real Teams client and Edge are a person's runs (H6, H9).

## 3. Trace coverage

**Requirements checked:** FR-001 to FR-031 (31), SC-001 to SC-008 (8), the 52 acceptance scenarios of US1 to US9, and 9
edge cases. `check_traceability.py --feature 010 --stage implement`: **PASSED** (Observed).

| Classification | Requirements | Evidence (mode) |
|---|---|---|
| **Met** | FR-001 to FR-031; SC-001 to SC-008 | Unit, component, integration and e2e in simulated mode (Observed: `npm test`, `npm run test:e2e`, `npm run test:perf:shell`); the four profile runs (Observed) |
| **Met, with a stated limit** | FR-010, FR-021, SC-003 in sandbox, missing and unrecognised web modes (T064, T107) | End to end on the pages reachable without sign-in; the hub-unavailable page's marker in those modes by component test (it needs sign-in). Reviewer note R2 |
| **Decided, not a gap** | FR-012 at opening (T108); status strip "unknown" (T111); CSP on the dev server (T112) | `implementation-notes.md`, "Convergence feedback 1, applied" |
| **Contradicts** | None | — |
| **Missing** | None | — |

**What only a real service can prove (NFR-INT-11; a person runs these in sandbox):** sign-in and the marker with a
sandbox web app against the UST tenant, the access rules behind `no_hub_role` against real Entra groups, the Teams tab in
a real Teams client with the `frame-ancestors` host list (H6, H9), Edge, and F-018's Teams SSO. Nothing in this pack
counts as that evidence.

## 4. Review results

| ID | Feedback 2 item | What was done | Result (Observed) |
|---|---|---|---|
| F2-1 | Cause of the three failing mode runs | Recorded in `implementation-notes.md`; case (b): tests changed, app unchanged | Each mode 13 passed, 12 skipped |
| F2-2 | npm scripts that set `SRIH_PROFILE` | Four scripts and `scripts/run-e2e-with-profile.ts` (fixture profiles only) | All four pass; T064 and T069 ticked |
| F2-3 | No commits; re-run checks; refresh pack | Done | See section 7 |

Convergence findings C1 to C5 from feedback 1 stay closed (T108 to T112).

**Reviewer notes (none blocks G6):**
1. (R1, carried) T046 `/stakeholders/ABC`: checked with a Compliance Reviewer, since an Engager gets "not found".
2. (R1, carried) The confirming call after a 401 or 403 never reaches the backend (F-004 clears the token cache, T-13).
3. (Carried) The e2e backend runs with `backend.rateLimit` 1,000 a minute (copy under `.local/`).
4. (Carried) T079's backend-down case uses browser routing on `GET /api/me`.
5. **(R2, new)** Feedback item 1(b) lists the hub-unavailable page as reachable without signing in. It is not: `App.tsx`
   shows it only inside a signed-in session. Its marker in the three other modes is checked by
   `HubUnavailable.test.tsx` (3 new cases). Confirm, or say how an end-to-end check should reach it.

No E-review has run on this pack.

## 5. Assumptions and open questions

| # | Question | Owner |
|---|---|---|
| Q1 | G5 is still not approved (`governance/approvals/010-web-app-shell/` holds G2 to G4); confirm the order at the code gate | Tech lead |
| R1, R2 | Reviewer notes above | Product owner |
| DG-14 | Reword the spec edge case on "next page move" (carried) | Product owner |
| H3 to H9 | As listed in `implementation-notes.md`, "Open items for people" | As listed |
| UAT | Run `uat.md` (27 scenarios), all `not run` | Product owner and testers |

## 6. Changes since last approval

G6 has not been approved before. This round: no product code. Tests: mode-aware cases in `shell-marker.spec.ts` and
`shell-closing-verification.spec.ts`, a fail-closed test, three `HubUnavailable` component cases. Tooling: four npm
scripts and `scripts/run-e2e-with-profile.ts`. Documents: `tasks.md` (T064, T069, T107), `implementation-notes.md`,
`impact.md`, `uat.md` UAT-11, `runbook.md` step 6, the two `pipeline/proposed/` files. `spec.md`, `plan.md` and
`data-model.md` are unchanged.

## 7. Agent self-check

- Rules followed: A1, A4, A6 and `prompts/apply-feedback.md`. No human-owned file was edited. `tasks.md` text changed
  only for the tasks the feedback named (T064, T107).
- Checks this session (**Observed**, after the last code change): `npm run build` pass; `npm run type-check` pass;
  `npm run lint` pass; `npm test` 404 files, 3,348 passed, 2 skipped, 0 failed; `npm run test:e2e` 197 passed, 1
  skipped; the three mode scripts 13 passed, 12 skipped each; `npm run test:e2e:second-brand` 5 passed;
  `npm run test:perf:shell` 5 passed; `npm run tokens:contrast` `allPass: true`; `check_residency.py` pass (0 region
  problems, 12 existing unrecorded locations); `check_graph_scopes.py` pass (0); `check_traceability.py --feature 010
  --stage implement` pass.
- Working tree: Playwright clears `test-results/` at each run, so the tracked
  `test-results/contrast-report-e2e-profile.json` shows as deleted; restoring it with git was refused by the permission
  policy. The coordinator restores it (`git restore`) or lets a second-brand run rewrite it before committing.
  `test-results/contrast-report.json` and `test-results/shell-performance.json` are untracked outputs of this session.
- Not run: gitleaks and Spectral (not installed; the foundation secret-scan test inside `npm test` passes).
- Stop events: none. Injection suspects: none.

## 8. Recommendation (the agent's, not a decision)

**Approve G6** once reviewer note R2 is confirmed. At the code gate, re-approve G4 (`tasks.md`) and F-004's G3 for
`identity-answer-key.schema.json`.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/010-web-app-shell/spec.md` | G2-approved | `f8d8e959c8ae` |
| `specs/010-web-app-shell/plan.md` | G3-approved | `5d9c0a90b723` |
| `specs/010-web-app-shell/tasks.md` | after G4, feedback 2 | `14b9a4aeae38` |
| `specs/010-web-app-shell/review/convergence-feedback-2.md` | feedback 2 | `6bc438cfc8fd` (untracked input) |
| `specs/010-web-app-shell/review/coordinator-profile-runs/*.log` | coordinator runs | committed in `d7a7203` |
| `governance/approvals/004-sign-in-with-entra/directory-review-GEN-005.yaml` | approved | `e47196fce329` |
| `.specify/memory/constitution.md` | 1.1.1 | `189269216006` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
