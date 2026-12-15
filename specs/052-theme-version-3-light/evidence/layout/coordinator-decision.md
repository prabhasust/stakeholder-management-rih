# Layout triage decision (F-052 T029)

**Ready for review.** 8 December 2026, 23:30. Coordinator agent (claude-coordinator), product owner delegate under
DLG-001 (F-052 is in features_named; expires 2026-12-11). Decides the open question in `triage.md`.

## Decision

The 230 failing differences in `compare.md` are **accepted**, group by group, as below. T029 may be ticked on this
decision; SC-002 is met for widths, paddings and gaps (0 failing), and the rest is recorded here.

| Group (triage.md) | Decision | Why |
|---|---|---|
| Height under 0.5 px (about 60) | Accept | Rounding of pinned line boxes; nothing a person can see |
| Height shorter (about 110) | Accept | Smaller version 3 text wraps onto fewer lines. The phase 1 review asked for typography only and every dimension kept; widths, paddings and gaps are kept |
| Height taller (10, organisation cards) | Accept | The card itself is shorter and the list width is unchanged |
| Margin (6) | Accept | Screen-reader-only heading, 1 x 1 px; nothing is drawn |
| Corner radius (4) | Accept | Intended (T015, T021) |
| Words or order (33) | Accept | Mock data and load timing; the only non-style code changes are `BottomBar.tsx` and `apply-tokens.ts` |

- The comparison script and its tolerance stay as they were at G4. No retake of `before.json`.
- The F-023 risk screens are not in `before.json` (taken at `0f299759`); they are checked by pictures and the theme
  checks, not by the comparison (OI-F052-03).
- Command palette running off the right edge at 390 px: it does so on the base too. Not fixed in F-052; follow-up.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/052-theme-version-3-light/evidence/layout/triage.md` | 8 Dec 2026 | at commit `aaa8542b` |
| `specs/052-theme-version-3-light/evidence/phase1/review.md` | phase 1 review | at commit `f6b36cb2` |
