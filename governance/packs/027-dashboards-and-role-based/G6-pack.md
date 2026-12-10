**Blocked** (seven convergence tasks open, one of them a constitution breach; G5 not approved)

# G6 pack — F-027 dashboards and role-based views — convergence round 1, prepared by the converge agent

Approvers: product owner and tech lead (WVR-001). Date: 2026-12-10.

## 1. Outcome

All 71 earlier tasks are ticked. **Seven tasks are appended** as Phase 13. Do not approve G6 yet.

| Task | Gap | Severity | What it means for you |
|---|---|---|---|
| T073 | A repeated export, board pack or personal-view change gets the kept reply with no access decision; a refused repeat is not logged (constitution P7; the plan's P7 row says the same) | **critical** | A person whose right was removed gets 200 instead of a logged 403. A repeated export holds no file. **Inferred** from `export-routes.ts` and `register-write-doors.ts`; no test run reproduces it |
| T074 | The default period ends today, so commitments due later are not counted | **high** | **The Executive view shows 0 Open and 0 In progress commitments.** Decision 1 below |
| T075 | `RecordList` saves filter values without the record's table | medium | No screen uses it yet; the next one would skip the re-check (FR-023) |
| T076 | Default period and page size are constants, not the planned settings | medium | A client cannot change them |
| T077 | `npm run probe` reports the reports door `not-tested` | medium | The door is probed by its own test only |
| T078 | The export footer follows the mock flag, not the mode | low | No effect until sandbox is built; the footer would then be missing |
| T079 | The screen's four headline totals are not in the files | low | The file holds less than the screen |

**T074 evidence (Observed).** In the answer key, V4's Executive view with no filters has `open: 0`, `in-progress: 0`,
`overdue: 4`. The seed holds many open and in-progress commitments due after the run day. The picture
`01-executive-data-light-1440.png` shows 4 outstanding commitments. The code follows `data-model.md` §2.2 and §2.3,
and the answer key uses the same rule, so every test passes. FR-003 asks for open and in-progress counts. The same rule
would also drop an open risk raised, or a still-flagged escalation made, more than 12 months ago (FR-004 says until the
flag is cleared). The synthetic data holds no such risk (**Inferred** for real data).

## 2. How this run was done

- **G5 is not approved and nothing is merged.** The skill asks for merged G5 pull requests first. As for F-023, this
  run assessed the branch. Reject this pack if you want convergence after G5 instead.
- **Gate check:** G4 passed before the append. It now reports **G4 STALE for `tasks.md`** because of Phase 13.
  Re-approve G4 before Phase 13 is built.
- `check-prerequisites.sh` did not run (the permission mode refused it); the feature folder was read directly.
- **Scope:** read in full or in the main: the server module `services/bff/src/reports/`, the connector, the Dashboards
  screen and the personal-view parts. The mock, seed, answer-key generator and Office writers were judged by their
  tests, not read line by line. No independent reviewer ran.
- The driver committed `tasks.md` and `uat.md` in a snapshot (`3b23faa367`) during this run.

## 3. Checks (all simulated mode)

| Check | Result |
|---|---|
| Offline suite for this feature, `--maxWorkers=3`, outside connections blocked | **Observed:** 618 passed, **7 failed** in 3 files (two time limits; five "other screen answered in under 3 s" checks, at 3.6 to 4.3 s) |
| Those 3 files again, `--maxWorkers=1` | **Observed:** 14 of 14 passed. **Inferred:** load, not code |
| Build; type check; lint (`token-use: 0 findings`) | **Observed:** pass |
| Baseline hashes; residency; Graph scopes; `check_traceability.py --stage implement` | **Observed:** pass (12 processing locations unrecorded, SYS-008 among them) |
| Full `npm test`, browser tests, accessibility, quick speed check, `npm run probe` | not run here; see `G5-pack.md` section 5, including the browser checks of earlier features still failing |
| `gitleaks`; Spectral | **not run** by anyone |

## 4. Requirement classification

"Met" means the code was found and a simulated test of it passed.

| Requirements | Class | Evidence or gap |
|---|---|---|
| FR-001, FR-002 | met | role-to-view data, refusals logged |
| FR-003, FR-004 | **partial** | T074 |
| FR-005 | met; settings partial | T076 |
| FR-006, FR-010 to FR-013, FR-015 | met in simulated mode | second check of each row on the current record (`row-check.ts`). **Access rules not proved** |
| FR-007 | met; settings partial | T076 |
| FR-008, FR-009 | met | refresh line; `needsAttention` empty for F-025 |
| FR-014 | met; one partial | T073 (a refused repeat is not logged) |
| FR-016 | partial | T077 |
| FR-017 | partial | T073, T079 |
| FR-018 | partial | T078 |
| FR-019 | met | the file goes to the caller only and is not kept |
| FR-020 | partial | T073 |
| FR-021 | met for the stakeholder list | the only product list on F-013's filter parts. The risk register has its own filters and offers no views (decision 3) |
| FR-022 | met | chart counted from the list's own rows; hidden during a keyword search |
| FR-023 | partial | T073, T075 |
| FR-024, FR-025, FR-027 | met | theme file, page code, AI-off tests; pictures from the implement round |
| FR-026, FR-030 | met in simulated mode | fault, retry and breaker tests |
| FR-028, NFR-001 | partial, deferred by the owner | quick check only (WVR-PERF-01) |
| FR-029, FR-031 to FR-033, FR-035, FR-036 | met | connector, contract and request-id tests |
| FR-034, FR-037 | **partial** | live and unrecorded sandbox are refused; the sandbox sign-in is not built, so sandbox cannot run (planned gap, decision 4) |
| FR-038 to FR-047 | met | mock, seed and answer-key tests |
| FR-048, FR-049 | met | views drawn from rows; the restricted sentence on view, panel and files |
| NFR-002 to NFR-004 | met | start, settings and offline tests |
| NFR-005 | met in the implement round | browser tests not run here |
| SC-001 to SC-006, SC-008 to SC-011, SC-013, SC-014 | met in simulated mode | SC-002 holds under the period rule of T074 |
| SC-007 | partial | T073, T078 |
| SC-012 | met in the implement round | not run here |

User story acceptance scenarios follow their requirements. Story 1 scenario 5 is partial (T074).

**Extra work:** the four headline totals (in T042, not in the spec). Nothing else unrequested was seen.

**Constitution P10:** the test-first gaps listed in `implementation-notes.md` still need the code gate's decision.

## 5. Decisions for people

| # | Item | Owner |
|---|---|---|
| 1 | Period rule (T074). **PROPOSAL:** with no `to` date, count commitments due at any later date, and count open risks and flagged escalations however old; interactions keep 12 months. The other choice is to keep the rule and amend FR-003 and FR-004 | product owner |
| 2 | T073 changes the T050 task text and the T-NOC-01 tests, which ask for no second log entry. The constitution wins | tech lead |
| 3 | Should the risk register offer personal views? FR-021 covers only lists built on F-013's framework | product owner |
| 4 | Which feature builds the sandbox sign-in to the reporting service | architect |
| 5 | The shared replay helper `once()` is used by many other write routes with the same pattern (**Inferred** non-conforming with P7). Not appended here: outside this feature | code owners; replanning |
| 6 | Re-approve G4 | coordinator |
| 7 | The other open items of `G5-pack.md` section 6 | their owners |

## 6. What a person must still run in sandbox (NFR-INT-11)

Nothing has been run; the mocks are early warning only. Full steps:
`specs/027-dashboards-and-role-based/sandbox-handoff.md`.

1. T-SBX-00: the sandbox settings and the contract tests against the real service.
2. T-SBX-01: the same viewers and filters give the answer key's results; the canary sweep; report row rules; speed.
3. T-OBO-01: the viewer's token (after the sign-in is built).

## 7. Acceptance

Draft scenarios: `specs/027-dashboards-and-role-based/uat.md`. People run them; none has been run.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/027-dashboards-and-role-based/spec.md` | approved | `ca88d6843ace` |
| `specs/027-dashboards-and-role-based/plan.md` | approved | `1072cebf59e4` |
| `specs/027-dashboards-and-role-based/tasks.md` | with Phase 13 | `1475714c18da` |
| `specs/027-dashboards-and-role-based/data-model.md` | approved | `f256ae58079e` |
| `specs/027-dashboards-and-role-based/implementation-notes.md` | as on branch | `bb3e6936d959` |
| `specs/027-dashboards-and-role-based/uat.md` | draft | `ab1871d6a13f` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `governance/packs/027-dashboards-and-role-based/G5-pack.md` | as on branch | `269b842d6ae5` |
| `data/synthetic/answer-key/reports-answer-key.json` | pack 2.16.0 | `d168048d96d4` |
