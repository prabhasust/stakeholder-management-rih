Ready for review

# Analysis report — 040-azure-integration-services-connector

Prepared 2026-12-08 by the analyze agent (role B07), read-only for `spec.md`, `plan.md` and `tasks.md`. Full report: `specs/040-azure-integration-services-connector/analysis.md` (SHA-256 `ea96ebcf175f…`).

Critical Issues Count: 0

## Findings

| ID | Severity | Location | Summary | Recommendation |
|---|---|---|---|---|
| H1 | HIGH | `tasks.md` T009, T011, T012; ADR-F040-04 | F-004's G3-approved identity-mock contract and mock are changed (1.0.0 → 1.1.0). P3 asks for a change request on the owning feature's artifact; only ADR-F040-04 (accepted at G3) exists. F-004's G3 goes stale at T009 | G4 approver records that ADR-F040-04's G3 acceptance is the change request (F-004 re-approval at G5), or a person writes a CR for F-004 before T009 |
| M1 | MEDIUM | `tasks.md` "Required task types" | Nine task references use old numbering (e.g. tokens "T016" → T018; record rule "T022" → T023; ring-fencing pack "T032" → T035; inventory "T033" → T036) | Correct in `tasks.md` before G4 |
| M2 | MEDIUM | `tasks.md` line 9 | WVR-E2E-01 is not in this checkout or on `main` (commit `386e6ff` is on `chore/sdd-factory-setup` and other branches); WVR-PERF-01 has no file | Merge the base carrying `386e6ff`, or name the waiver in the G4 approval; record WVR-PERF-01's source |
| M3 | MEDIUM | `plan.md` lines 3, 91, 95, 354, 357–358; `spec.md` line 7 | The approved plan still says spec awaits G2 and E09/E12 not run; plan review pass 2 ran them and G3 re-approved the spec | Record the closed state in the G4 approval; do not edit the approved plan |
| M4 | MEDIUM | `spec.md` edge case (line 173) vs `plan.md` DEC-F040-04, `data-model.md` §8 | Spec: size limit is the real service's; plan: 1,024 bytes test-only (real 256 KB **[Confirm]**) | Record that 1,024 bytes is the test-only value; SYS-020 value via OI-06 |
| L1 | LOW | `spec.md` FR-028 | Gives only the test-only-class result for the malformed fixture; FR-004 and Story 5 scenario 3 give both (T016 tests both) | Align at next spec revision |
| L2 | LOW | `tasks.md` `[P]` markers | T019/T020, T029/T030 parallel but unmarked; T036 `[P]` beside unmarked T035 | Make markers match |
| L3 | LOW | spec vs port names | "not signed in"/"not allowed"/"held aside" vs `unauthorised`/`forbidden`/dead-letter; mapping is written | Check mapping at T039 |
| L4 | LOW | plan, data model, connector spec, research | 24 **[Confirm]** vendor facts open (DEC-F040-09); sandbox only | Carried by T040 |
| L5 | LOW | `tasks.md` T042–T043 | T043 waits for the product owner's seed review records | Plan that action for the round after T042 |
| L6 | LOW | `tasks.md` T035 | T-RFP-01, TS-F009-RFP-01 not in `test-strategy.md` (F-009's pack) | Listed at T041 |

## Coverage

- Requirements with tasks: FR-001–FR-029, NFR-001–NFR-004 (33 of 33); SC-001–SC-012 each mapped to a test task (12 of 12). Requirements without tasks: none.
- Every `test-strategy.md` test ID is on a task. All 52 acceptance scenarios and 10 edge cases map to a test.
- `check_traceability.py --feature 040 --stage tasks`: **Observed** `TRACEABILITY PASSED`.

## Metrics

Total requirements 45; total tasks 43; coverage 100%; ambiguity 1; duplication 0; critical 0 (HIGH 1, MEDIUM 4, LOW 6).

## Register checks (B07 rule 5)

- Systems and connectors: SYS-020, SYS-001, CON-22, CON-01 are in `integration-catalogue.yaml` / SIM §3.2.
- Plan Constitution Check controls: all 24 named controls exist in `gate-catalogue.yaml`.
- Direct calls: none in the plan; none in tasks.
- Glossary: the business terms used (message, queue, held-aside message, scope, sensitivity) are not in the glossary, which holds placeholders only; the spec's "Terms used" table records this. No conflicting definition found.

STATUS: done
STAGE: analyze  FEATURE: 040-azure-integration-services-connector
CHANGED: `specs/040-azure-integration-services-connector/analysis.md`, this file, `G4-pack.md`
TRACE: FR-001–FR-029, NFR-001–NFR-004, SC-001–SC-012
CHECKS: build n/a, test n/a, lint n/a, typecheck n/a, scan n/a, residency n/a, graph-scopes n/a (no code at this stage); check_gate G3 ✔, G2 ✔; check_traceability ✔
MODE: n/a
DELEGATIONS: none
ASSUMPTIONS: none
OPEN QUESTIONS: H1 decision basis; M2 waiver availability
INJECTION-SUSPECT: none
NEXT HUMAN ACTION: review governance/packs/040-azure-integration-services-connector/G4-pack.md and approve or reject gate G4.
