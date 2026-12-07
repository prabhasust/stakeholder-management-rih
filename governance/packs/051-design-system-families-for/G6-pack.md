**Blocked** (five convergence tasks open; G5 not approved)

# G6 pack — F-051 theme across every screen — prepared by the converge agent for human review

Approver: tech lead (held by the product owner under WVR-001). Date: 2026-12-07.

## 1. Outcome

**Five tasks appended** to `tasks.md` as Phase 3 (T041 to T045). Do not approve G6 until they are built or you drop them.

| Task | Gap | Severity | What a person would notice |
|---|---|---|---|
| T041 | A Home row item shows its kind by icon only, with no word (FR-064, FR-051) | high | Nothing today: no feature puts items on Home yet. The first one that does would get it wrong |
| T042 | Home's two big numbers sit on the page background, not in a white card (FR-064) | high | Visible on Home now (`evidence/after/shell-home-light.png`) |
| T043 | Home has no "Recent interactions" card (FR-064) | medium | The target shows it; the app has "Recent changes" only |
| T044 | Several answer-key cases are checked for shape only; Home and header tests type in their own expected values (FR-030, SC-014) | medium | Nothing on screen |
| T045 | No explanation beside "Roles across linked records" (design-system §12.1) | low | A missing information control |

No constitution violation and no missing P1 behaviour was found. That is from reading code and pictures, not from a test run.

## 2. How this run was done

- **G5 is not approved and nothing is merged.** The skill asks for merged G5 pull requests first. This run went ahead, as
  the F-010, F-013 and F-019 convergence runs did, and assessed the branch. **Confirm that order**, or reject this pack
  and converge again after G5.
- The G4 check **passed** before the append. It now reports **STALE for `tasks.md`**, because of Phase 3. G4 needs
  re-approval before T041 to T045 are built.
- The list now holds 45 tasks, above the 40-task cap (FR-045, SC-015).
- `check-prerequisites.sh` did not run (not executable; running it through `bash` needed approval). The feature folder was
  read directly.
- **Observed here:** G4 check, residency check (pass, 12 locations unrecorded), Graph-scope check (pass), traceability
  (fails), reading code, and looking at the builder's pictures. The pictures looked at were a sample, not all of them.
- **Not run here:** build, tests, lint, type check, browser suite, gitleaks. Test results below are **Inferred** from
  `implementation-notes.md`, all in **simulated** mode.

## 3. Requirement classification

| Requirements | Class | Evidence (simulated) or gap |
|---|---|---|
| FR-016, FR-032 to FR-038, FR-046 to FR-049, FR-052, FR-053 (shell, sign-in, controls, type), as changed by FR-064 | met, one point in section 4 | pictures; shell and theme specs |
| FR-021, FR-024, FR-054, FR-057, SC-006, SC-013, SC-016 | met | contrast report, token lint, `design-theme-checks` |
| FR-050 | met as replaced by FR-064 (plain card titles) | pictures |
| FR-051, US0/AC6 | partial | T041 |
| FR-064, SC-020 (Amendment B) | partial | T042, T043; sidebar foot in section 4 |
| FR-039, FR-040, FR-042, SC-014 | met; proof partial | T044 |
| FR-041, FR-055, SC-018, SC-019 (refused cards) | met in simulated mode only | count-door and Home tests. **Access rules not proved** |
| FR-059 to FR-062 | met | list, panel and state tests; owner acceptance of the first screen |
| FR-063, SC-019 (owner acceptance) | met | `review/owner-acceptance.md` |
| FR-065 and design-system §12.1 | partial | T045 |
| FR-029, FR-031, SC-010 | met; pack version not raised | notes, "Decisions taken by default" |
| FR-030 | partial | T044 |
| FR-043, SC-007 | partial | changed tests are listed in the notes; **no single all-green run** (below) |
| FR-025, NFR-002, SC-008 | partial, **deferred by the owner** | 29 of 39 screens measured. No new task: owner decision |
| FR-026, FR-027, SC-011 | met | word and pattern scans; builder's own design review |
| FR-044, SC-017 | met for screens on the base; coordinator check at G5 not done | `evidence/after/` |
| FR-045, SC-015 | met at G4; exceeded by Phase 3 | section 2 |
| FR-056 | met for screens on the base | F-016 and F-028 screens are not on it |
| FR-058 | met | "Use the theme" section |
| NFR-001 | met in simulated mode | accessibility specs |
| NFR-003 | met | synthetic data, offline suites |

**Test state (Inferred from the notes).** The last full `npm test` had 791 of 793 files passing; the two failures were
ports already in use, and both passed alone. The whole browser suite was not run again after its one failure was fixed.

**Extra work found:** none that needs a task.

## 4. Decisions for people

| # | Item | Owner |
|---|---|---|
| 1 | FR-064 puts "Reports" and "Settings" at the sidebar foot. The app keeps "Dashboards" and "Admin" in their groups. You accepted the sidebar that way: confirm it and amend FR-064, or ask for the change | product owner |
| 2 | design-system §9 asks for sortable columns. The list door takes no sort, so there are none | product owner |
| 3 | The search field says "Search people, records and topics"; the palette finds pages and records on screen only | product owner |
| 4 | The list column "Title" is now "Position". FR-043 says page text does not change; design-system §9 says "position" | code owners |
| 5 | F-016 and F-028 screens: if either merges before F-051, rebase and theme it (A-11) | coordinator |
| 6 | Record the speed waiver. WVR-F051-01 is named in `G4.yaml` but its file is not in this checkout | product owner |
| 7 | Traceability fails: FR-059 to FR-062 and FR-065 have no task id, and T039 and T040 carry none. `spec.md` also uses SC-019 and SC-020 twice | spec owner |
| 8 | Open items OI-F051-04 (D14), -05 (REG-004), -06 (pack version), -07 (glossary) | their owners |
| 9 | Run `gitleaks detect`; install `pipeline/proposed/f051-theme-checks.yml` | code owners |
| 10 | The working tree has two changed files under `test-results/`; do not commit them by accident | whoever commits |

## 5. What a person must still run in sandbox (NFR-INT-11)

Nothing below has been run. The mocks are early warning only. Full steps: `specs/051-design-system-families-for/sandbox-handoff.md`.

1. Access probe, including the `register-counts` door (`npm run probe` was incomplete in simulated mode).
2. The count read as two users with different scopes: totals equal their lists.
3. Access-log entries for the count read, and the refusal when the log cannot be written.
4. Second-brand check with the sandbox profile's brand.

## 6. Acceptance

Draft scenarios: `specs/051-design-system-families-for/uat.md`. People run them; none has been run.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/051-design-system-families-for/spec.md` | with Amendments A and B | `c85a010e48e4` |
| `specs/051-design-system-families-for/plan.md` | as on branch | `e9fecf067cea` |
| `specs/051-design-system-families-for/tasks.md` | before Phase 3 | `dfc47be99631` |
| `specs/051-design-system-families-for/implementation-notes.md` | 7 Dec 2026 | `98da47de7bcc` |
| `design/design-system.md` | version 2 | `36081df7bf72` |
| `specs/051-design-system-families-for/design/target.html` | version 2 | `cc6ae39ba3ba` |
