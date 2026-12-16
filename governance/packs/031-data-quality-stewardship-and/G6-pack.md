Blocked

# G6 pack — F-031 Data quality, stewardship and weekly digest — prepared by agent for human review

## 0. Result
**Not converged.** 8 tasks appended as `## Phase 15: Convergence` (T134 to T141). Only 13 of 133 earlier tasks are ticked; the other 120 stay open and are the main remaining work. G4 check: **failed**, G3 STALE for `plan.md`, `threat-model.md` and three contracts. All five files are ones tasks T001, T004, T005, T006 and T021 told the implementer to edit, so this is the expected stale case; a person re-approves them (listed in `implementation-notes.md`).

## 1. Findings (Observed in code and `implementation-notes.md`; the test suites were **not run** this session)

| ID | Gap | Sev | Source | Evidence | Task |
|---|---|---|---|---|---|
| F1 | missing | HIGH | FR-001, FR-017, FR-021 | The F-005 contract has no new columns, and no task names it | T134 |
| F2 | contradicts | HIGH | FR-002, FR-006 | `recertify` grant breaks F-014 TS-28 and F-006's key (5 tests) | T135 |
| F3 | missing | HIGH | FR-012, FR-014 | F-034 contract blocks the new settings lists; T016 and T017 reverted | T136 |
| F4 | partial | HIGH | US1 to US10 | Phases 3 to 11, 13 and 14 not built; doors answer 501 | existing T024 to T131 |
| F5 | unrequested | MEDIUM | T003 | 15 other generated types files, two `test-results` files and a `tsconfig.json` option changed | T137 |
| F6 | partial | MEDIUM | NFR-004 | T002 baseline not recorded; `npm test` hit the time limit | T138 |
| F7 | partial | MEDIUM | FR-010 | `listDataQualityItems` has no role lens | T139 |
| F8 | partial | LOW | process | Contract `x-` keys and four existing tests changed, not yet in the re-approval list | T140 |
| F9 | partial | LOW | NFR-004 | Two timing-sensitive shell tests | T141 |

Constitution: not read in full this run (**not run**); no MUST violation was seen in the code in scope. Plan decisions checked: store, access model, rules package, doors, routes, navigation. Counts: missing 2, partial 5, contradicts 1, unrequested 1.

## 2. Requirements by state (code evidence only; **Observed** by reading, mode simulated)

- **Met**: none of FR-001 to FR-029 is fully met. NFR-004 (offline) not shown.
- **Partial**: FR-010 (nine doors routed, answer 501), FR-012 and FR-018 to FR-019 (rules package only: review dates, stale, digest time; 26 tests passed per notes), FR-024 (nothing).
- **Missing**: FR-001 to FR-009, FR-011, FR-013 to FR-015, FR-017, FR-020 to FR-023, FR-025 to FR-029, NFR-001 to NFR-003, NFR-005.
- **Not met by decision**: FR-016, FR-020, FR-022, SC-008, SC-009 (DEC-F031-01, nothing built, by design).

## 3. What a person must still do
- Decide CR-F031-02, CR-F031-03 and CR-F031-07 (T134 to T136), and DEC-F031-01.
- Re-approve the stale G3 files above at the code gate.
- Sandbox mode (NFR-INT-11): access rules (TS-02, TS-03), the `srih_digestchoice` owner-only rule and anything on AI or report security must be run by a person against real services. Mock results are early warning only.
- Run the UAT scenarios in `specs/031-data-quality-stewardship-and/uat.md` (draft, D09).

## Sources used
| Path | Version | Hash (12) |
|---|---|---|
| `specs/031-data-quality-stewardship-and/tasks.md` | with Phase 15 | not hashed |
| `specs/031-data-quality-stewardship-and/implementation-notes.md` | this run | not hashed |
| `governance/packs/031-data-quality-stewardship-and/G4-pack.md` | G4 | not hashed |

## Update 2026-12-16 (second converge)
**Blocked.** **Not converged.** 2 tasks appended as `## Phase 16: Convergence` (T142 HIGH, T143 MEDIUM). T134 to T136 are ticked and their code is present (**Observed**: modified F-005 contract, access model, settings catalogue and F-034 contract files in the working tree). 101 earlier tasks stay open; every one waits on the pack-version pins and the GEN-034 review record (T142), or on DEC-F031-01 (notice job, FR-016, FR-020, FR-022, SC-008 not met). Tests were **not run** this session (Inferred from `implementation-notes.md`; mock evidence is early warning only, access, AI and report-security evidence needs sandbox mode). G4 check: failed on G3 STALE only for the files T001, T004 to T006 told the implementer to update; carried on per AGENTS.md. A person re-approves them at the code gate.
