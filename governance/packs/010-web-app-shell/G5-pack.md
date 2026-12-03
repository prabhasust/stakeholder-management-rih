Needs input

# G5 pack — F-010 Web App Shell — code — prepared by agent for human review

Status: **partial.** Every task that does not need H2 is built and checked, apart from T064, T069 and T099. Ten tasks
wait for H2 (the review record for generation GEN-005). T068 is written and passing, but stays unticked until T042 can
run after H2. Seven tests fail, all because of H2 or the open G02 decision; none comes from F-010 code. Nothing was
committed, pushed or opened as a pull request. Mode: **simulated** only.

**Continuation run 2026-12-03 (Observed):** H2 is still not done (GEN-005 review `pending`, no record file), so no
further task could be ticked. The `SRIH_PROFILE` runs for T064 and T069 were refused by the permission policy again.
Checks re-run: build, type-check, lint pass; `npm test` has the same 7 failures (H2 and G02); 64 e2e pass; both scans
pass; traceability still fails on FS-CAP-08, NFR-UX-02 and NFR-UX-06 (H2). Code and tests are unchanged since the
previous run. Only `implementation-notes.md` changed, and its hash is now `e50f073901df`.

## 1. What you are approving

Branch `sdd/F-010`. The work is the uncommitted changes on top of `69445b9` (WIP commit `7365a9b` holds the earlier
runs). The full file list is in `git status`; read it in the order given in
`specs/010-web-app-shell/implementation-notes.md`, "How to read this change".

| File | SHA-256 (first 12) |
|---|---|
| `specs/010-web-app-shell/spec.md` (unchanged, G2) | `f8d8e959c8ae` |
| `specs/010-web-app-shell/plan.md` (unchanged, G3) | `5d9c0a90b723` |
| `specs/010-web-app-shell/tasks.md` (ticks only, checked by word diff) | `9417622bb027` |
| `specs/010-web-app-shell/implementation-notes.md` | `e50f073901df` |
| `specs/010-web-app-shell/runbook.md` (new, T102) | `2911a6d6242e` |
| `specs/010-web-app-shell/release-notes-draft.md` (new, T103) | `3bfd84a2d9a7` |
| `docs/architecture/architecture.md` (F-010 section, T098) | `456977f45e9c` |
| `pipeline/proposed/ci-f010-additions.yml` (new, T097) | `cc8d2f6eaef3` |
| `pipeline/proposed/F-010-handoff.md` (new, T097) | `4cfeac8f4e80` |

Code: `apps/web/src/features/shell/**`, `apps/web/src/shared/shell/**`, `apps/web/src/app/App.tsx`, `main.tsx`,
`vite.config.ts`, `design-tokens.css`, F-004's `useSignIn.ts` (`endSession(situation)`); tests under `tests/unit/shell/`,
`tests/e2e/shell-*.spec.ts`, `tests/performance/`, `tests/security/shell-*.test.ts`.

## 2. Summary in five lines

1. After sign-in, the hub now opens in one frame: a header with the status strip and the SIMULATED DATA marker, a role-filtered navigation (with a bottom bar below 768 px), the page area, a footer and a Ctrl+K page list.
2. `GET /api/me` 1.1.0 returns the user's roles and the environment mode. An account whose groups grant no role is refused as `no_hub_role`, with the same 403 body as every other refusal.
3. The marker fails safe: it is hidden only when the web app and the backend both say exactly `live`.
4. The privacy notice must be accepted before any hub content shows. If the hub stops answering, the whole frame is replaced with a message and nothing about the user stays on screen.
5. Teams tab values (`host`, `theme`, `page`) are checked against fixed lists. The local servers send `frame-ancestors` listing the Teams hosts only.

## 3. Trace coverage

`check_traceability.py --feature 010 --stage implement` (Observed): every requirement has a task. Three requirements
have **no test yet**:
- FS-CAP-08 and NFR-UX-02: their test, `shell-teams.spec.ts`, is T088.
- NFR-UX-06: its tests are T075 and T107.

All three tests need seeded users from the reviewed seed (H2). The script prints `TRACEABILITY FAILED` for these
three only.

## 4. Review results and checks (Observed, this session)

| Check | Result |
|---|---|
| build (`npm run build`) | ✔ |
| type-check | ✔ |
| lint | ✔ |
| test (`npm test`) | ✘ 396 passed, 2 skipped, 7 failed in 6 files. 5 are H2 (the seed loader refuses GEN-005 without its review: `records-seed-version`, `local-start-simulation` ×2, `local-start-f008`, and `records-offline`, which runs the first one inside itself). 2 are G02 (`identity-answer-key` ×2) |
| security scan | ✔ `foundation-scan`, `web-bundle-secrets`, `shell-source-scan` (new), `shell-answer-key-isolation` pass. gitleaks not run |
| residency | ✔ 0 region problems (12 unrecorded locations in the catalogue, none new) |
| graph-scopes | ✔ 0 problems |
| e2e (`npm run test:e2e`) | ✔ 64 of 64 (fixture seed, simulated) |
| performance (`npm run test:perf:shell`) | ✔ p95 load 25–31 ms, largest LCP 52 ms, input 0 (no event ≥ 16 ms) |
| contrast (`npm run tokens:contrast`) | ✔ `allPass: true`, 27 rows |
| Marker in sandbox, missing and unrecognised modes; second brand | **not run** (needs `SRIH_PROFILE=…`, refused in this environment) |

No E-review has run on this code. NFR evidence per row is in the notes (T100); the threat checks for T-01 to T-21
and P-01 to P-06 are in the notes (T101).

## 5. Needs your decision, and open items

1. **H2.** The named reviewer writes `governance/approvals/004-sign-in-with-entra/directory-review-GEN-005.yaml`.
   That unblocks T042 and T042 unblocks T045, T046, T053, T075, T079, T084, T088, T094 and T107, and clears 5 of the 7
   failing tests.
2. **G02.** F-004's identity answer-key schema fixes `hub_user_active` to `signed_in`; F-010 makes the board reader
   `hub_user_active` with `not_allowed`. Choose: relax the F-004 schema (G3 change request) or give the board reader
   another account kind.
3. **FR-012 at opening.** The plan says the hub-unavailable message shows when the backend is down at opening. As
   built, that first call is F-004's sign-in call, and F-004 shows its own message. I did not change F-004's approved
   messages. Choose: accept, or raise a change request.
4. **StatusStrip "unknown"** (Proposal): when the web and backend modes disagree, the strip says "unknown" and the
   marker stays. Confirm or change.
5. **H3 to H9** as in `tasks.md`: dependency-cruiser rule (H3), glossary terms (H4), install the CI proposal (H5,
   `pipeline/proposed/F-010-handoff.md`), Teams host list in sandbox (H6), Year 8 reading review (H7), UST profiles
   (H8), sandbox / Teams client / Edge runs (H9).
6. **`test-results/` is not git-ignored.** The contrast reports written there show as untracked files. They are
   run output and should not be committed. Adding the folder to `.gitignore` is a person's choice.

## 6. Changes since the last approval

G4 approved the tasks. Since then:
- `tasks.md`: ticks only.
- `docs/architecture/architecture.md`: corrected to match what was built (T098). The changes are listed in the notes
  under "Plan documents updated".
- `plan.md` "Rollback" still says pack 2.2.0 / GEN-003. The run book and the notes record that G3 carry-in 2
  supersedes it: a revert returns to F-008's seed (pack 2.3.0, GEN-004).

## 7. Agent self-check

- Rules: no commit, push, branch or pull request; no human-owned file written. The CI proposal is under
  `pipeline/proposed/`. No new dependency. Synthetic data only. No connector set to live, no tenant, no deploy.
- Self-check list (`prompts/author-self-check.md`, Implement):
  - Counts are tested: 15 items, 9 roles, 70 answer-key accounts.
  - Each behaviour reaches what a caller sees.
  - The contract validator refuses undeclared properties.
  - Unsafe values are refused or ignored.
  - `tasks.md` changed only by ticks (word diff: 93 `[ ]`→`[x]`, nothing else).
  - The notes have "How to read this change" and the plan documents updated.
  - The P10 gaps are listed with their reasons.
- **Fixed during the self-check:**
  - A type error in `useShellSession`: a type guard narrowed the false branch wrongly.
  - The perf build was written to `apps/web/dist`, which made the F-001 foundation scan fail on minified code. It now builds to the system temporary folder.
  - Two trace IDs (FS-ROL-01, FS-ROL-04) were missing from the T052 test name.
- **Stop events:** none in this run. The earlier H2 stop is history; it is still true for the H2 tasks only.
- **Injection suspects:** none.

## 8. Recommendation (the agent's, not a decision)

Do not approve G5 yet. First, write the H2 review record and decide G02 and FR-012. Then a run can do T042 and the
H2 tasks, run T064 and T069 in every mode, and clear the remaining failures. The code that exists is ready for a
reviewer to read now.
