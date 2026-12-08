Ready for review

# G4 pack — 040-azure-integration-services-connector — prepared by agent for human review

Addressed to the tech lead (G4 approver; under WVR-001 the product owner). Revised 2026-12-08 after tasks feedback 1. The approver is a named person, not an agent.

## 0. Analysis result (run 2)

Critical Issues Count: 0

Open findings: five LOW, none needing action for G4. Full report: `specs/040-azure-integration-services-connector/analysis.md`; summary: `analysis-report.md`.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/040-azure-integration-services-connector/tasks.md` | `1ce05eee21b840fd360af2e6010ab6b61bc24679e9e4f850b462dd4060da8541` |
| `specs/040-azure-integration-services-connector/analysis.md` | `89c00ae273f02ca71b4b78b005cbc1d44ff4d7b974639ac151c78576f370a559` |
| `specs/040-azure-integration-services-connector/traceability.md` | `fb82b3a1a471aee5c846b88e5f0482a9933215eed2fcff6eac30608d1544e840` |

If `tasks.md` was edited after these hashes were taken, refresh them before writing the approval record.

Plan-stage files the tasks build from, not in `G3.yaml` (**Observed**): `spec.md` `9975a6e7c998`, `test-strategy.md` `5eb0005bd3d5`, `connector-specification.md` `4902ac44de61`, `mock-specification.md` `4e18bd2dabb2`, `docs/architecture/architecture.md` `c025e905f170` (changed since run 1 by the base merge `d1f5e9b`). `check_gate.py --gate G3` **Observed** PASSED.

## 2. Summary in five lines

1. 45 tasks in 10 phases; T044 (F-004 change request, before T009) and T045 (sandbox parity suite, after T034) are new, and other numbers did not change.
2. The workflow call now has its own data-class filter tests (T033).
3. The same eight-operation suite runs in simulated mode here and in sandbox mode by a person, and states which target it ran against (T045, T040).
4. Mock and seed come before connector code, refusals before any send path, and no task writes a human-owned file.
5. T043 (full test run) waits for the product owner's seed review records.

## 3. Trace coverage

FR-001 to FR-029, NFR-001 to NFR-004 and SC-001 to SC-012 each have tasks. `check_traceability.py --feature 040 --stage tasks` **Observed** `TRACEABILITY PASSED`. The scenario-by-scenario table is in `analysis.md`.

## 4. Review results

- Independent tasks review pass 1: 2 blocking (B1, B2), both applied, with every "worth fixing" item. Pass 2: not run.
- Plan review pass 2: 0 blocking; E09 and E12 run in that pass.
- Contract lint: 17 errors recorded at G3 (12 fixed by T001; 5 kept as recorded exceptions pending a ruleset decision).

## 5. Please check

1. **B1, second case:** all six fields are classed `general`, so the "required field not approved" test approves only `general-personal`, not `general`.
2. **Sandbox token (Proposal, T045):** the person running the sandbox suite names their own token module in `CON22_PARITY_TOKEN_SOURCE`; it is never committed.
3. **Out-of-range inputs (Proposal, T030):** refused as `bad_data`; the port contract names the limits but not the category.
4. **Approved documents:** `quickstart.md`, `data-model.md`, `messaging-port.md` and `threat-model.md` are changed by tasks at implement, so G3 will show them stale until the code gate.

## 6. Open items

| Item | Owner | Due |
|---|---|---|
| F-004 G3 re-approval (CR-F040-01) | Architect | G5 |
| Contract lint and the vendor-contract exception (DEC-F040-10) | Tech lead | G5 |
| Seed review records after T042 | Product owner | Round after T042 |
| OI-02, OI-03, OI-06, OI-04 catalogue entry, DEC-F040-05, DEC-F040-09 | Security lead; sandbox runner; tech lead; compliance owner | Before any sandbox run |
| WVR-PERF-01 record wording | Product owner | Any time |

## 7. Checks

- **Observed**: G3 gate check and tasks traceability passed; hashes taken with `shasum -a 256`.
- Not run: build, test, lint, type check, scan, residency, graph scopes (planning only).

## 8. Recommendation (the agent's, not a decision)

Approve G4. Items 1 to 3 of section 5 are accepted by approving unless you say otherwise.
