Blocked

# G5 pack: F-052 Theme version 3, light slate theme on every screen (prepared by agent for human review)

**Not ready for approval.** Phase 2 is built and its checks pass on this branch. Two things need a person first (§5).

## 1. What you will be approving

The branch `sdd/F-052`: theme version 3 as token values and style rules, its standing checks, and its evidence. The
base commit is `0f299759`. How to read it: `specs/052-theme-version-3-light/implementation-notes.md`, "How to read this
change". The branch holds snapshot commits, not one commit per task.

## 2. Summary in five lines

1. T001 to T028 and T032 are done. T029, T030, T031 and T033 are open.
2. Type and colour change on every screen. No word, control, request or data changes; `BottomBar.tsx` marks Home as current.
3. The look is now checked on every screen by a standing test, and a second brand passes the same checks.
4. 230 layout differences are left: none of width, padding or gap.
5. F-023 and F-041, merged to the base since this branch started, are not in this branch.

## 3. Trace coverage

Task-to-requirement ids are as approved at G4; none changed. `check_traceability.py` was not run in this round.

## 4. Checks (Observed on this branch, simulated mode)

| Check | Result |
|---|---|
| Build, type check, lint | pass |
| Full `npm test` | 903 of 904 files; the one failure fixed and re-run, pass |
| Full `npm run test:e2e` | 1715 passed, 4 failed, 1184 skipped; the 4 pass after re-run (one needed a test fix) |
| Second brand | 279 passed |
| Security scan (`foundation-scan`), no-font check, bundle size | pass |
| Contrast reports | pass |
| Pictures and cast | 80 screens, 0 problems |
| `gitleaks` | **not run** (a person runs it) |
| Speed runs | not run (WVR-PERF-01) |
| Independent review of phase 2 | **not made** |

## 5. What blocks approval

1. **Merge `chore/sdd-factory-setup` into `sdd/F-052`.** The agent's merge was refused. After it: `risks.css` takes
   medium weight in place of strong; the risk screens join the screen checks, layout comparison and pictures; the checks
   run again. If the risk screens cannot be measured without this feature's styles, T029 says to ask the coordinator.
2. **Decide the layout differences** (`evidence/layout/triage.md`). T029 asks for 0. Recommendation: accept the height
   changes that follow smaller text and the sub-pixel rounding; look at the 10 taller organisation cards in the pictures.

## 6. Other matters to look at

- `evidence/after/side-by-side.md`, A to D: wide line spacing on phone record names; the avatar wrapping in the phone
  top bar; the command palette running off a phone's right edge; narrow columns on one proving page. B, C and D are as
  before this feature.
- Differences from G3-approved text: `review/impact.md`, "convergence feedback 1".
- Open items: OI-F052-01 (G7), OI-F052-03 (this gate).
- The product owner opens the working app at this gate (SC-005): `npm run start:local`.
- Run book and release note: `docs/runbook-f052.md`, `docs/release-notes/f052.md`.

## 7. Agent self-check

- No human-owned file edited. No data under `data/` changed. No new package or service. No deploy.
- Refused and not done: the base merge; per-task commits.
- `tasks.md` changed only by ticks.

## 8. Recommendation (the agent's, not a decision)

Do not approve yet. Do the merge, decide the triage, then run one more round for T029 to T031 and T033.
