Needs input

# Analysis report (summary) — 028-ask-in-plain-english

Prepared 2026-12-06 by the analyze agent (role B07). Full report: `specs/028-ask-in-plain-english/analysis.md` (`84668a0dbc54`).

Critical Issues Count: 0

| Severity | Count | IDs |
|---|---|---|
| CRITICAL | 0 | — |
| HIGH | 2 | H1 (OI-02 is due before G4 and still open), H2 (T002 does not parse or check `x-data-class` on the four changed F-019 contract files, as G3 condition 1 and DEC-F028-08 ask) |
| MEDIUM | 5 | M1 (P10: several T020 and T022 sub-tests will likely pass on their first run), M2 (FR-012: a document link cannot open until F-024), M3 (the seven-year rule is not built, DEC-F028-07), M4 (T019 names a `Shell.tsx` path that does not exist), M5 (F-019 and FS-era IDs used without a prefix) |
| LOW | 7 | L1–L7 (ID padding, T021 file list, two test-strategy details missing from T015, three edge cases with no pane test, "same tone" and "Year 8" not measurable, repeated targets, plan tree omissions) |

Coverage: 32 of 32 requirements (FR-001 to FR-028 and NFR-001 to NFR-004) have at least one task; FR-012 is partly met. All 13 success criteria map to test tasks. `check_traceability.py --stage tasks` **Observed** PASSED. `check_gate.py --gate G3` **Observed** PASSED.

Constitution: no MUST principle is violated. P5 (lint not run) and P10 (first-failing evidence for regression-type tests) are named conditions.
