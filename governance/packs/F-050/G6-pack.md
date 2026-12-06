# G6 pack — F-050 design system and modern look

**Needs input.** Converge found remaining work; five tasks (T041–T045, Phase 11) were appended. Run `/speckit-implement` for them, then converge again.

## Outcome: tasks_appended

Evidence labels: **Observed** = seen in this session; **Inferred** = reasoned or read from the implementer's notes. This session could not run `npm test` or other test commands (approval not available), so every test result below is **Inferred** from `implementation-notes.md`.

- G4 check: **Observed** passed (WVR-001 single-approver waiver noted).
- All 40 tasks (T001–T040) are ticked. **Observed.**

## Requirement status (summary)

| Group | Status | Evidence |
|---|---|---|
| FR-001 to FR-019, FR-022 to FR-028 and the theme, trust strip, density, motion and style guide work | Met (Inferred) | T040 table: axe 0 violations, contrast 246 rows 0 failing, perf budgets inside, second brand 17 passed; simulated mode |
| FR-020, FR-021, FR-029 to FR-041, FR-044 | Carried to F-051 | `review/moved-to-F-051.md` (extra scope split out, not a gap) |
| BRU-012, BRU-014 | Missing: named nowhere | `traceability.md`; T044 |
| Full test suite | Partial | 2 failed (`fs_acc_01`, `records-offline`); e2e 2 failed (order dependent); T041, T042 |
| Loosened assertions (`>= 101`, counts) | Partial | `implementation-notes.md` F-1, F-2; T043 |
| `npm run scan`, gitleaks | not run (no script, not installed); Spectral not run | T045 |

## Findings

| ID | Gap | Severity | Source | Task |
|---|---|---|---|---|
| C1 | partial | HIGH | final run, test ✘ | T041 |
| C2 | partial | MEDIUM | final run, e2e ✘ | T042 |
| C3 | partial | MEDIUM | implementation-notes F-1, F-2 | T043 |
| C4 | missing | MEDIUM | BRU-012, BRU-014 | T044 |
| C5 | partial | LOW | AGENTS.md checks | T045 |

No constitution MUST violation was found in the code read. Unrequested work: none found.

## What a person must still run in sandbox (NFR-INT-11)

Card view and `trust` against the real records store; `npm run probe` and ring-fence tests against real services; dark and contrast in a real Teams tab; the style guide in sandbox mode; the client's brand set; Spectral (tech lead). See `sandbox-handoff.md`. Access-rule, report-security and Teams evidence from mocks is early warning only.

## Stale approvals

None reported by the G4 check.

## Sources used

| Path | Version | Hash (12) |
|---|---|---|
| `specs/050-design-system-and-modern/tasks.md` | with Phase 11 | not computed |
| `specs/050-design-system-and-modern/implementation-notes.md` | as in worktree | not computed |
| `specs/050-design-system-and-modern/traceability.md` | G4 | not computed |
