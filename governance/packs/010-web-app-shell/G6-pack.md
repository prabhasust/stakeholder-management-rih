Ready for review

# G6 pack — F-010 Web App Shell — convergence — prepared by agent for human review

Stage: converge (B09), refreshed 2026-12-03 after **convergence feedback 1**. Prepared by the agent; it approves nothing.
No commit, push or pull request was made (the coordinator commits). Mode of every run: **simulated**.

**What changed since the first G6 pack:** H2 is done, and the product owner decided G02, FR-012 (T108), T111 and T112.
Every task that waited for H2 is built test-first or as the verification its task names, and T108 to T112 are done.
110 of 112 tasks are ticked. **Two remain, T064 and T069.** Their `SRIH_PROFILE` runs (other web modes, second brand)
are refused by this environment, so the coordinator runs them at the code gate (feedback item 7). The commands are in
`implementation-notes.md`, "Runs for the coordinator".

## 1. What you are approving

| File | SHA-256 (12) |
|---|---|
| `specs/010-web-app-shell/spec.md` (unchanged, G2) | `f8d8e959c8ae` |
| `specs/010-web-app-shell/plan.md` (unchanged, G3) | `5d9c0a90b723` |
| `specs/010-web-app-shell/tasks.md` (ticks only in this round) | `7e0b194aff2b` |
| `specs/010-web-app-shell/implementation-notes.md` (decisions, evidence, runs for the coordinator) | `36b2383c1614` |
| `specs/010-web-app-shell/review/impact.md` (convergence section added) | `677464bd7d1f` |
| `specs/004-sign-in-with-entra/contracts/identity-answer-key.schema.json` (1.1.0, G02) | `e37057ef8dc6` |
| `data/synthetic/directory/generation-log.json` (GEN-005 review recorded) | `0e2270348fb5` |
| `pipeline/proposed/F-010-handoff.md` (H6 note for T112) | `813fa0b807d0` |
| `pipeline/proposed/ci-f010-additions.yml` (all `shell-` specs) | `4f2e312e09fc` |
| `specs/010-web-app-shell/uat.md` (unchanged) | `59c86e946220` |
| `specs/010-web-app-shell/runbook.md` (unchanged) | `2911a6d6242e` |
| `specs/010-web-app-shell/release-notes-draft.md` (unchanged) | `3bfd84a2d9a7` |
| `docs/architecture/architecture.md` (unchanged, T098) | `456977f45e9c` |

The code is the uncommitted change set on `sdd/F-010` on top of `8abe869`. Reading order: `implementation-notes.md`,
"How to read this change" (paragraph 10 covers this round).

**Stale approvals (expected at this stage):** G4 is STALE because `tasks.md` changed through ticks only (Observed,
`check_gate.py --gate G4`). F-004's G3 is stale for `identity-answer-key.schema.json` by decision (feedback item 2). A
person re-approves both at the code gate.

## 2. Summary in five lines

1. The shell is built and every end-to-end proof that waited for H2 now runs on the reviewed seed: **197 e2e tests pass**, and every seeded account that reaches the shell is signed in once and checked against the answer key.
2. G02 is applied as an additive F-004 schema 1.1.0, with a test for each case; the board reader gets 403 `not_allowed` end to end.
3. FR-012 at opening keeps F-004's accurate message (decided); the hub-unavailable message is proved for a backend that goes down after sign-in.
4. One product change in this round: a CSS rule that shows the whole user name on keyboard focus (T110).
5. All evidence is from mocks (simulated), early warning only. Sandbox, real Teams client and Edge are a person's runs (H6, H9).

## 3. Trace coverage

**Requirements checked:** FR-001 to FR-031 (31), SC-001 to SC-008 (8), the 52 acceptance scenarios of US1 to US9, and 9
edge cases. `check_traceability.py --feature 010 --stage implement`: **PASSED** (Observed). Every requirement has a task
and a test, every task has a trace ID, and no task names an ID that is not in the spec.

| Classification | Requirements | Evidence (mode) |
|---|---|---|
| **Met** | FR-001 to FR-009, FR-011 to FR-031; SC-001, SC-002, SC-004 to SC-008 | Unit, component, integration and e2e in simulated mode (Observed: `npm test`, `npm run test:e2e`, `npm run test:perf:shell`) |
| **Met in simulated mode; other modes for the coordinator** | FR-010, FR-021, SC-003 (marker in sandbox, missing and unrecognised web modes, T064, T107); FR-019 second brand (T069) | `shell-marker.spec.ts`, `shell-closing-verification.spec.ts`, `shell-colour-signals.spec.ts` pass with the default profile; the `SRIH_PROFILE` runs are **not run** |
| **Decided, not a gap** | FR-012 at opening (T108: F-004's message accepted); status strip "unknown" (T111 accepted); CSP on the dev server (T112 kept) | `implementation-notes.md`, "Convergence feedback 1, applied" |
| **Contradicts** | None (G02 decided, schema 1.1.0) | `identity-answer-key.test.ts` 10 pass |
| **Missing** | None | — |

**What only a real service can prove (NFR-INT-11; a person runs these in sandbox):** the access rules behind
`no_hub_role` against real Entra groups, the Teams tab in a real Teams client with the `frame-ancestors` host list (H6,
H9), Edge, and F-018's Teams SSO. Nothing in this pack counts as that evidence.

## 4. Review results (convergence findings, now closed)

| ID | Finding | Decision (owner) | Task | Result (Observed) |
|---|---|---|---|---|
| C1 | FR-012 at opening shows F-004's message | F-004's message accepted, no change request (product owner) | T108 | Recorded; T079 checks both paths |
| C2 | F-004 answer-key schema vs board reader | Additive schema 1.1.0 (product owner / tech lead) | T109 | Schema tests 10/10; F-004 contract test 11/11 |
| C3 | Long name not shown on focus | Build as written | T110 | Component test failed first, then passed |
| C4 | "unknown" mode label | Accepted (product owner) | T111 | Recorded for the next plan change |
| C5 | CSP on the dev server | Kept for parity (security lead) | T112 | Header spec passes on dev and on preview |

**New reviewer notes from this round** (in `implementation-notes.md`, "Deviations"; none blocks G6):
1. T046 names a seeded Engager for `/stakeholders/ABC`, but an Engager may use Stakeholders and so sees "not found".
   The refusal of a record address is checked with a Compliance Reviewer instead. Confirm, or say which wording was meant.
2. In the running app, the confirming call after a 401 or 403 never reaches the backend. F-004 clears the token cache on
   the first refusal (threat T-13), so only one `GET /api/me` reaches the backend. The person sees the same result.
   Not changed, because changing it would change F-004's approved refusal handling.
3. The e2e backend runs with `backend.rateLimit` 1,000 a minute (fixture copy under `.local/`), because the suite signs in
   a few hundred times from one address. The 120-a-minute limit itself stays tested by F-004's integration tests.
4. T079's backend-down case uses browser routing on `GET /api/me`. The mock-control fault switches the identity mock,
   not the backend.

**Item 8 (P-offline):** `records-seed-version.test.ts` makes no network call (no `listen`, no DNS, socket or HTTP call on
its path). The one DNS error is recorded as an **environment flake**. The offline run passes.

No E-review has run on this pack.

## 5. Assumptions and open questions

| # | Question | Owner |
|---|---|---|
| Q1 | G5 is still not approved (`governance/approvals/010-web-app-shell/` holds G2 to G4). Feedback 1 carried convergence on; confirm the order at the code gate | Tech lead |
| Modes | Run the four `SRIH_PROFILE` commands (T064, T069, T107 in other modes), then tick T064 and T069 | Coordinator |
| R1, R2 | Reviewer notes 1 and 2 above | Product owner |
| DG-14 | Reword the spec edge case on "next page move" (carried from the first pack) | Product owner |
| H3 to H9 | As listed in `implementation-notes.md`, "Open items for people" | As listed |
| UAT | Run `uat.md` (27 scenarios), all `not run` | Product owner and testers |

## 6. Changes since last approval

G6 has not been approved before. Since the first G6 pack: test-first builds of T042 to T112, as listed in
`implementation-notes.md` ("Task evidence"). Changed code: one CSS rule (`apps/web/src/shared/design-tokens.css`).
Changed tests: the e2e harness (`global-setup.ts`, `e2e-seed.ts`, `support.ts`, the new `tests/helpers/shell-users.ts`),
ten new e2e specs, existing specs moved to seeded accounts, `UserMenu.test.tsx`, the performance config, and three F-004
tests changed to the G02 rule. Changed contract: F-004 answer-key schema 1.1.0. Changed data: the GEN-005 review entry
in `generation-log.json`; `npm run generate` writes the same entry. `spec.md`, `plan.md` and `data-model.md` are unchanged.

## 7. Agent self-check

- Rules followed: A1, A4, A6 and `prompts/apply-feedback.md`. `tasks.md` changed by ticks only. No human-owned file was
  edited. The two untracked files `test-results/contrast-report.json` and `test-results/shell-performance.json` are
  outputs of this session's runs.
- Checks this session (**Observed**): build pass; type-check pass; lint pass; `npm test` 404 files, 3,345 passed,
  2 skipped, 0 failed; `npm run test:e2e` 197 passed; `npm run test:perf:shell` 5 passed; `npm run tokens:contrast`
  `allPass: true`, 27 rows; `check_residency.py` pass (0 region problems, 12 existing unrecorded locations);
  `check_graph_scopes.py` pass (0); `check_traceability.py --feature 010 --stage implement` pass.
- The governance scripts ran with `python3`. The `uv run --with pyyaml --with jsonschema` form the feedback named was
  refused by the permission policy.
- Not run: the `SRIH_PROFILE` e2e runs (refused, for the coordinator); gitleaks and Spectral (not installed; the
  foundation secret-scan test inside `npm test` passes).
- Stop events: none. Injection suspects: none.

## 8. Recommendation (the agent's, not a decision)

**Approve G6 once** the coordinator's four `SRIH_PROFILE` runs pass and reviewer notes 1 and 2 are confirmed. At the
code gate, re-approve G4 (`tasks.md` ticks) and F-004's G3 for `identity-answer-key.schema.json`.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/010-web-app-shell/spec.md` | G2-approved | `f8d8e959c8ae` |
| `specs/010-web-app-shell/plan.md` | G3-approved | `5d9c0a90b723` |
| `specs/010-web-app-shell/tasks.md` | ticks after G4 | `7e0b194aff2b` |
| `specs/010-web-app-shell/review/convergence-feedback-1.md` | feedback 1 | not hashed (untracked input) |
| `governance/approvals/004-sign-in-with-entra/directory-review-GEN-005.yaml` | approved | `e47196fce329` |
| `.specify/memory/constitution.md` | 1.1.1 | `189269216006` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
