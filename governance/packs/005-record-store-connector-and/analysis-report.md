# Specification Analysis Report — 005-record-store-connector-and

**Ready for review.** Stage: analyze, regenerated after tasks gate feedback #1 (`review/tasks-feedback-1.md`, product owner, 2026-12-01). Prepared by the agent on 2026-12-01 under `prompts/analyze-report.md`.

**Labels**: **Observed** means the agent ran a command or read a file in this session and saw the result. **Inferred** means the agent reasoned it from the text.

## Checks run in this session

| Check | Result |
|---|---|
| `check_traceability.py --feature 005 --stage tasks` | **Observed**: TRACEABILITY PASSED. No requirement without a task, no task without a trace ID, no unknown ID |
| `check_gate.py --baseline` | **Observed**: GATE CHECK PASSED |
| `check_gate.py --feature 005-record-store-connector-and --gate G3` | **Observed**: STALE, as expected. G2 is stale because `spec.md` changed (tasks gate feedback #1, `checklists/spec-changes.md` row 16). G3 is stale for `plan.md`, `research.md`, `quickstart.md`, `threat-model.md` and the contract file, which the feedback told the author to correct. A person re-approves them with this gate (AGENTS.md, stale approvals) |
| `git merge-base --is-ancestor` for `bdacbb6` and `d08acd0` | **Observed** earlier in the analyze stage: both are ancestors of HEAD (a person merged the base branch) |
| SYS-006 catalogue entry | **Observed**: `data_classes` includes `public`; there is **no rate-limit field** |
| `connectors/shared/types.ts` | **Observed**: has `TargetRateLimiter`, `createTargetRateLimiter` and `validateTargetLimits`, which refuses a connector with no rate limit (see finding L1) |
| `.specify/scripts/bash/check-prerequisites.sh` | **Not run**: needed an approval this session could not give. Paths were taken from `.specify/feature.json` and the folder listing |

## Findings

Every finding of the first analysis is closed by tasks gate feedback #1. One new finding (L1) is raised for the reviewer.

| ID | Category | Severity | Location | Summary | State |
|---|---|---|---|---|---|
| G1 | Gate condition | HIGH | tasks.md T002, T081, T086; plan DEC-F005-05 | Request limit | **Closed**: decided (DEC-F005-05). Story 6 scenario 10 and P-RATE-01 move to F-036. T086 builds only the limiter and its unit test (T081) with a test-only limit. No "if no value by G4" wording remains in the tasks, plan, spec, test strategy, NFR plan, connector specification or clarifications |
| G2 | Gate condition | HIGH | plan DEC-F005-15; connector-specification §11a; T085 | Seven [Confirm] vendor facts | **Closed**: decided. Confirmed before the first sandbox run, not before G4; the mock is built to the shapes the connector specification states; each fact stays [Confirm]; T085 lists the seven as checks for the person who runs sandbox mode |
| C1 | Coverage gap | MEDIUM | T016 | SC-006 count equality not asserted | **Closed**: T016 asserts per-table count equality both ways, fixtures excluded; test-strategy T-SEED-09 matches |
| C2 | Coverage gap | MEDIUM | T057, T095 | No `hub-wide` read test | **Closed**: T057 reads a `hub-wide` row as all six seeded users, including the support administrator with no scope; T095 records that writing reference rows belongs to F-006 and F-034 |
| O1 | Task ordering | MEDIUM | T043, T054, T055, T066 | Ordering | **Closed**: T055 now comes before T054 and T054 depends on it; T043's T-OPS-10 part passes after T066, stated in T043, T054 and "Expected open results" |
| P1 | Test-first | MEDIUM | T016, T028 | T028 had no failing test | **Closed**: T016 asserts every new hub-record text item has a writing-audit entry; T028 names that assertion as its failing test |
| C3 | Coverage gap | MEDIUM | T078 | No connector-side TLS 1.1 case | **Closed**: T078 adds a case where the connector refuses a TLS 1.1-only server |
| D1 | Stale text | LOW | plan.md line 3 | Old G2 hash | **Closed**: line 3 cites `00f0192541f6` from `G2.yaml` and says the spec changed again |
| D2 | Stale text | LOW | plan, spec, connector-specification, quickstart, clarifications, open-items | "Missing" base commits and `public` | **Closed**: text says a person merged the base branch and marks DEC-F005-09, DEC-F005-14 and OI-01 met |
| T1 | Terminology | LOW | spec.md FR-024, Story 1 scenario 3 | "Relationship comment" has no field of that name | **Open**, LOW: fix at the next spec change that is not a decision; the nearest field is Assessment "comment" |
| T2 | Wording drift | LOW | T077 | "500 ms back-off and jitter" | **Closed**: T077 uses §6's "500 ms doubling with jitter" |
| W1 | Process | LOW | git status | Folder, approvals and packs untracked | **Open**, for a person: commit the feature folder, approvals and packs on `sdd/F-005` before implement, so the G4 hashes match committed files |
| L1 | Inconsistency | MEDIUM | tasks.md T086; research R-08 | T086 said F-002 has no rate limiter. **Observed**: F-002 has `TargetRateLimiter` and `createTargetRateLimiter`, and `validateTargetLimits` refuses a connector with no rate limit. With no catalogue value, the connector needs its limit from a setting | **Handled, needs the reviewer**: T086 now reuses F-002's limiter per user at 50% and states a **PROPOSAL**: a simulation-only value in simulated mode, a refusal to start in sandbox mode until F-036 supplies one. Reverse it if you prefer another reading |

## Coverage summary

Traceability passed (**Observed**): 47 of 47 requirements (FR-001 to FR-043, NFR-001 to NFR-004) have a task; the coverage table in `tasks.md` gives each a test task that comes before its build task. Changes in this round: FR-014 now also lists T095; NFR-003 lists T081 as the limiter unit test only, because P-RATE-01 is F-036's. SC-001 to SC-012 map as before (SC-006 to T016, with the count assertion).

Requirements without tasks: none. Tasks without a mapped requirement: none.

## Constitution alignment

No principle is broken (**Inferred**, P1 to P20 against the plan, the tasks and the findings above). Two conditions, which are not passes:

- **P7**: the mock is early warning only; real access evidence comes from the sandbox suite once the DEC-F005-02 feature exists.
- **P12**: NFR-003's headroom measure is F-036's; F-005 proves the limiter only.

P10 test-first is met for every build task, T028 included.

## Metrics

- Total requirements: 47 (FR-001 to FR-043, NFR-001 to NFR-004), plus 12 success criteria
- Total tasks: 98 (T001 to T098), the same list as before; T055 now sits before T054
- Coverage: 100% (47 of 47 requirements have at least one task and one test task)
- Ambiguity count: 1 (T1)
- Duplication count: 0
- Findings: 13 listed, 10 closed by the feedback, 3 open or needing the reviewer (T1 LOW, W1 LOW, L1 MEDIUM handled by a proposal)

Critical Issues Count: 0

## Next actions

- There are no CRITICAL findings, so G4 is not blocked by this analysis.
- Re-approve `spec.md` (G2) and the plan documents (G3) together with G4; they are stale only because this feedback corrected them.
- Read L1 and the T086 proposal; commit the feature folder (W1).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/005-record-store-connector-and/spec.md` | G2-approved `00f0192541f6`, changed by tasks gate feedback #1 | `14451bb4a028` |
| `specs/005-record-store-connector-and/plan.md` | G3-approved `7abee37f5942`, corrected by tasks gate feedback #1 | `256ceaa829fa` |
| `specs/005-record-store-connector-and/tasks.md` | Tasks stage, after feedback #1 | `1b7dc64818c1` |
| `specs/005-record-store-connector-and/data-model.md` | G3-approved | `03c486b3ad1a` |
| `specs/005-record-store-connector-and/test-strategy.md` | G3, changed by feedback #1 | `544f625ca51a` |
| `specs/005-record-store-connector-and/nfr-verification-plan.md` | G3, changed by feedback #1 | `64c536e8d1cf` |
| `specs/005-record-store-connector-and/threat-model.md` | G3, changed by feedback #1 | `56707feca183` |
| `specs/005-record-store-connector-and/connector-specification.md` | G3, changed by feedback #1 | `5665ccdc7c93` |
| `specs/005-record-store-connector-and/clarifications-pending.md` | G3, changed by feedback #1 | `cb886d70f94a` |
| `specs/005-record-store-connector-and/review/tasks-feedback-1.md`, `reviews/tasks-review.md` | Tasks gate, 2026-12-01 | read only |
| `governance/approvals/005-record-store-connector-and/G2.yaml`, `G3.yaml` | 2026-12-01 | n/a (read only) |
| `governance/semantics/integration-catalogue.yaml` (SYS-006) | v2.7.0 | read only |
| `connectors/shared/types.ts` | F-002 | read only |
| `.specify/memory/constitution.md` | 1.1.0 | `9d434b4e4a81` |
| `prompts/analyze-report.md` | Unversioned | read only |
