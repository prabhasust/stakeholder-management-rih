Blocked

# G6 pack — F-010 Web App Shell — convergence — prepared by agent for human review

Stage: converge (B09), 2026-12-03. **Outcome: `tasks_appended`, 5 tasks (T108 to T112) in "Phase 13: Convergence".**
Prepared by the agent; it approves nothing. No commit, push or pull request was made. Mode of every run: **simulated**.

**Why "Blocked":** G6 cannot be approved yet. (1) **G5 is not approved.** There is no
`governance/approvals/010-web-app-shell/G5.yaml` and no merged F-010 pull request. The converge skill asks for merged
G5 PRs before convergence. This run went ahead because the user asked to "report and append tasks as usual", and F-008
was converged the same way before its G5. Reviewer: please confirm this order. (2) **H2 is not done.** There is no
review record for seed generation GEN-005, so 14 existing tasks and 5 failing tests are still waiting. (3) **G02 and
the FR-012 decision are still open** (T108, T109).

## 1. What you are approving

| File | SHA-256 (12) |
|---|---|
| `specs/010-web-app-shell/spec.md` (unchanged, G2) | `f8d8e959c8ae` |
| `specs/010-web-app-shell/plan.md` (unchanged, G3) | `5d9c0a90b723` |
| `specs/010-web-app-shell/tasks.md` (ticks, plus Phase 13 appended by this run) | `43a0103f565b` |
| `specs/010-web-app-shell/uat.md` (new, D09 draft, this run) | `59c86e946220` |
| `specs/010-web-app-shell/implementation-notes.md` (unchanged by this run) | `ec1accd91a19` |
| `specs/010-web-app-shell/runbook.md` | `2911a6d6242e` |
| `specs/010-web-app-shell/release-notes-draft.md` | `3bfd84a2d9a7` |
| `docs/architecture/architecture.md` (F-010 section, T098) | `456977f45e9c` |

The code is the uncommitted change set on `sdd/F-010` on top of `69445b9` (see `git status`). Reading order:
`implementation-notes.md`, "How to read this change".

**Stale approvals (expected at this stage):** the G4 check **passed** (Observed). `tasks.md` changed after G4 only
through ticks and this Phase 13 append, so a person re-approves it at the code gate. `docs/architecture/architecture.md`
was changed as T098 required.

## 2. Summary in five lines

1. The shell is built: header, navigation, page area, footer, user menu, marker, error and empty states, privacy notice, Teams slim bar, command palette and framing header. It is tested with 3,325 unit, integration and component tests.
2. Of 107 tasks, 93 are ticked. The 14 unticked tasks (T042, T045, T046, T053, T064, T068, T069, T075, T079, T084, T088, T094, T099, T107) are mostly end-to-end proofs that wait for H2.
3. The independent assessment found 5 gaps that no existing task covers. They are appended as T108 to T112: 2 need a person's decision, 1 is a small code fix and 2 are unrequested choices to justify or remove.
4. No constitution MUST principle is broken. P10 gaps are listed in `implementation-notes.md` and none is claimed as a pass.
5. All evidence comes from mocks (simulated) and is early warning only. Sandbox, real Teams client and Edge runs are for a person (H6, H9).

## 3. Trace coverage

**Requirements checked:** FR-001 to FR-031 (31), SC-001 to SC-008 (8), 52 acceptance scenarios (US1 to US9), 9 edge cases.
**Plan decisions checked:** DG-03, DG-04, DG-07, DG-08, DG-11, DG-13, DG-14, DG-15, ADR-F010-02 to 04, plus the G3
carry-ins. **Constitution:** P1 to P20 checked.

| Classification | Requirements | Evidence (mode) |
|---|---|---|
| **Met** | FR-001 to FR-006, FR-008, FR-009, FR-011, FR-013 to FR-022, FR-024, FR-027, FR-029, FR-030, FR-031 | Unit, component and e2e in simulated mode (Observed `npm test`, earlier e2e run of 64 passed, recorded in implementation-notes). FR-024: `shell-performance.json` |
| **Met, end-to-end proof waiting for H2** | FR-007, FR-025, FR-026, FR-028, FR-023; SC-001, SC-002, SC-004, SC-006 | Unit tests pass; the e2e tests over every seeded account (T045, T046, T075, T088, T107) are not written yet |
| **Partial** | FR-012 at opening (T108); US5/AC5 name on focus (T110); FR-010 in sandbox, missing and unrecognised modes in e2e (T064, not run: `SRIH_PROFILE` refused by the permission policy); FR-017 second brand in e2e (T069, same reason) | See section 4 |
| **Contradicts** | FR-025 vs F-004 identity answer-key schema (G02, T109) | 2 failing tests in `identity-answer-key.test.ts` |
| **Extra (unrequested)** | Status strip "unknown" label (T111); CSP header also on the dev server (T112) | Code read (Observed) |
| **Missing** | None | — |

`check_traceability.py --feature 010 --stage implement`: **FAILED** (Observed). No requirement lacks a task, and no task
lacks a trace ID. Three requirements have no citing test: FS-CAP-08 and NFR-UX-02 (T088), and NFR-UX-06 (T075, T107).
All three wait for H2.

**What only a real service can prove (NFR-INT-11; a person runs these in sandbox):** the access rules behind
`no_hub_role` against real Entra groups, the Teams tab in a real Teams client with the `frame-ancestors` host list (H6,
H9), Edge, and F-018's Teams SSO. Nothing in this pack counts as that evidence.

## 4. Review results (convergence findings)

| ID | Gap type | Severity | Source | Evidence | Task |
|---|---|---|---|---|---|
| C1 | partial | HIGH | US6/AC1, FR-012 | `App.tsx`: the opening `/api/me` call is F-004's sign-in call, so a backend outage at opening shows F-004's message, not the FR-012 sentence. Recorded as an open decision in implementation-notes | T108 (after the product owner decides) |
| C2 | contradicts | HIGH | FR-025, FR-026, D1 | F-004 `identity-answer-key.schema.json` fixes `hub_user_active` to `signed_in`; the board reader (DIR-USER-031) is `not_allowed`. 2 tests fail | T109 (after G02) |
| C3 | partial | MEDIUM | US5/AC5 | `design-tokens.css` `.user-menu-name` keeps the ellipsis on focus. The full name is in the accessible name, but it is not shown on focus | T110 |
| C4 | unrequested | LOW | FR-010, FR-031 | `StatusStrip.tsx` `modeText` shows "unknown" when the modes disagree. This is a PROPOSAL, not in the spec or data model | T111 |
| C5 | unrequested | LOW | plan DG-15, T092 | `vite.config.ts` sends `frame-ancestors` on `server` as well as `preview` | T112 |
| — | (no task) | LOW | Spec edge case "next page move shows Story 6 scenario 1" | Built per DG-14 (G3-approved): no call on a page move. The spec rewording is open with the product owner | None: a spec change, not code |

Existing unticked tasks that still carry remaining work, not repeated: T042, T045, T046, T053, T068, T075, T079, T084,
T088, T094 and T107 (H2); T064 and T069 (a person runs them with `SRIH_PROFILE`); T099 (green only after H2 and G02).

No E-review has run on this pack.

## 5. Assumptions and open questions

| # | Question | Owner |
|---|---|---|
| Q1 | Is converging before G5 acceptable for this feature, as with F-008? | Tech lead |
| H2 | Write `governance/approvals/004-sign-in-with-entra/directory-review-GEN-005.yaml` | Named reviewer (product owner) |
| G02 | F-004 identity answer-key schema vs board reader outcome (T109) | Product owner / tech lead |
| FR-012 | Backend down at opening: F-004's message as built, or the FR-012 message (T108) | Product owner |
| DG-14 | Reword the spec edge case on "next page move" | Product owner |
| H3 to H9 | As listed in `implementation-notes.md`, "Open items for people" | As listed |
| UAT | Run `uat.md` (27 scenarios), all `not run` | Product owner and testers |

## 6. Changes since last approval

G6 has not been approved before. Since the G5 pack, this run changed `tasks.md` (Phase 13 appended) and added
`uat.md` and this pack. No code, test, spec or plan changed.

## 7. Agent self-check

- Rules followed: A1, A4, A6 and the converge append-only rule. Only Phase 13 was added to `tasks.md`; no existing line changed. `spec.md` and `plan.md` were not touched, and no human-owned file was edited.
- The pre-hook `speckit.govgates.check` ran as the G4 check and **passed** (Observed; waiver WVR-001 noted). `check-prerequisites.sh` was refused by the permission policy, so the paths were taken from `.specify/feature.json`.
- Checks this session (**Observed**). Build: pass. Type-check: pass. Lint: pass (no errors printed). `npm test`: 7 failed, 3,325 passed, 9 skipped in 404 files. The counts match the 7 known H2 and G02 failures exactly, and the visible cause was "seed GEN-005 has no review record". Residency: pass (0 region problems, 12 existing unrecorded locations). Graph scopes: pass (0). Traceability: **failed** (3 requirements, H2).
- Not run this session: `npm run test:e2e`, `npm run test:perf:shell`, `npm run tokens:contrast`. Their last results are in `implementation-notes.md` (Observed in the earlier run).
- Security scan (gitleaks or Spectral): **not run**, not installed. The foundation secret-scan test inside `npm test` passes.
- Stop events: none in this run. Injection suspects: none.

## 8. Recommendation (the agent's, not a decision)

**Do not approve G6 yet.** First approve G5, or confirm this order. Then write the H2 record and decide G02 and FR-012.
Then run `/speckit-implement` for T042 onward and T108 to T112, and converge again.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/010-web-app-shell/spec.md` | G2-approved | `f8d8e959c8ae` |
| `specs/010-web-app-shell/plan.md` | G3-approved | `5d9c0a90b723` |
| `specs/010-web-app-shell/tasks.md` | after Phase 13 | `43a0103f565b` |
| `.specify/memory/constitution.md` | 1.1.1 | `189269216006` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/templates/F15-gate-pack-template.md` | F15 2.0.0 | not calculated |
