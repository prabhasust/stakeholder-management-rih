Ready for review

# G5 pack: F-052 Theme version 3, light slate theme on every screen (prepared by agent for human review)

**Ready for review**, with four things to weigh first (§5).

## 1. What you will be approving

The branch `sdd/F-052`: theme version 3 as token values and style rules, its standing checks, and its evidence. The
layout was compared with `0f299759`; the base (F-023, F-041) was merged at `0c66553e`. How to read it:
`specs/052-theme-version-3-light/implementation-notes.md`, "How to read this change". The branch holds snapshot
commits, not one commit per task.

## 2. Summary in five lines

1. T001 to T033 are done.
2. Type and colour change on every screen. No word, control, request or data changes; `BottomBar.tsx` marks Home as current.
3. F-023's risk screens and Home's risk matrix now take the same text roles, and are pictured.
4. The 230 layout differences are accepted by the coordinator (`evidence/layout/coordinator-decision.md`, DLG-001).
5. Merge fallout fixed: the risk styles, two unused band tokens, and the start of the second-brand test run.

## 3. Trace coverage

`check_traceability.py --feature 052 --stage implement`: passed (no requirement without a task or a test).
`check_gate.py` G4 and `--baseline`: passed.

## 4. Checks (Observed 8 and 9 Dec 2026, simulated mode)

| Check | Result |
|---|---|
| Build, type check, lint (token-use 0 findings) | pass |
| Full `npm test` | 986 files, 9077 tests passed, 0 failed, 19 skipped, 4 todo |
| Full `npm run test:e2e` | 1799 passed, **94 failed**, 1273 skipped |
| The 16 files with those failures, run again on their own | 139 passed, 0 failed |
| Second brand | 288 passed (after the fix in §5.3) |
| Security scan (`foundation-scan`), mock boundary, no-font check, bundle size | pass |
| Contrast reports, package and second brand | exit 0 |
| Pictures and cast | 83 screens, 0 problems |
| `gitleaks` | no leaks at 23:27 on 8 Dec, run by the coordinator; **later commits not scanned** |
| Speed runs | not run (WVR-PERF-01) |
| Independent review of phase 2 and the last round | **not made** |

## 5. Weigh before approving

1. **The whole browser run was not clean.** The 94 failures are all in files from `risk-form` onwards, many with a 401
   or "We could not confirm your sign-in". Inferred, not proven: the shared test system stopped accepting sign-ins late
   in a 1.4 hour run while another feature's tests loaded the Mac. The same files pass on their own.
2. **Secret scan.** Run `gitleaks` over `chore/sdd-factory-setup..HEAD` again; commits followed the last scan.
3. **A shared test script changed.** `scripts/run-e2e-with-profile.ts` now uses the fixed ports, because since the base
   merge a named-profile run could not sign in. The `test:e2e:mode-*` scripts use it too and were not run.
4. **Band colours.** The risk matrix is tinted, so `color.band.ink` and `color.band.ink.risk` are drawn nowhere. They
   stay in the token and profile contracts and are listed as not checked. Recommendation: leave them.

## 6. Other matters to look at

- `evidence/after/side-by-side.md`, A to D: wide line spacing on phone record names; the avatar wrapping in the phone
  top bar; the command palette running off a phone's right edge (follow-up, not F-052); narrow columns on one proving
  page. B, C and D are as before this feature.
- Only the risk screens were pictured after the merge; the other pictures were taken before it. Six
  `shell-not-ready-risks-*` pictures are out of date and can be deleted.
- Differences from G3-approved text: `review/impact.md`, "convergence feedback 1" and "2".
- Open items: OI-F052-01 (baseline change note, G7). OI-F052-03 closes with this gate.
- The product owner opens the working app at this gate (SC-005): `npm run start:local`.
- Run book (with rollback) and release note: `docs/runbook-f052.md`, `docs/release-notes/f052.md`.

## 7. Agent self-check

- No human-owned file edited. No data under `data/` changed. No new package or service. No deploy.
- Refused in this round and not done: `git commit`; deleting the out-of-date pictures.
- `tasks.md` changed only by ticks.

## 8. Recommendation (the agent's, not a decision)

Approve once the secret scan is run again and you have looked at the working app.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/052-theme-version-3-light/spec.md` | as approved | `fef2170da7a6` |
| `specs/052-theme-version-3-light/plan.md` | as approved | `da6822c0957f` |
| `specs/052-theme-version-3-light/tasks.md` | ticks only | `045842b83c73` |
| `specs/052-theme-version-3-light/implementation-notes.md` | this round | `e61513cadcfe` |
| `specs/052-theme-version-3-light/evidence/layout/coordinator-decision.md` | 8 Dec 2026 | `0f64e58bb595` |
| `specs/052-theme-version-3-light/evidence/after/side-by-side.md` | this round | `02e04433c009` |
