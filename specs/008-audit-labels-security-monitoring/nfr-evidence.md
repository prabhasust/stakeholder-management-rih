# NFR evidence — F-008 (T117)

**Ready for review.** One row for each row of `nfr-verification-plan.md`. Labels: **Observed** (run in the implement session of 2026-12-02, through the scratch runners named in `implementation-notes.md`), **Inferred** (reasoned, not run), **Held** (cannot be run yet; the reason is given), **Not run**. Nothing here is evidence for an access rule from a real service (NFR-INT-11): every run was against mocks.

Whole suite at the time of writing: 79 files, 527 passed, 2 skipped (the sandbox check, which only CON-12 has). Type-check and lint pass. **Observed.**

| NFR ID | Result | Evidence |
|---|---|---|
| NFR-001 (feature): simulated only; no live, no tenant, no deploy | **Observed**: pass for CON-13 and CON-14. CON-12 not built | `tests/integration/connector-modes-and-classes.test.ts` (live refused in developer and simulation, for both connectors); `tests/unit/security-settings.test.ts` (a live mode value is refused); `tests/security/f008-boundary.test.ts`. The GTE-INT-01 hook was not exercised by this run |
| NFR-002 (feature): D11 lists what simulation cannot prove | **Observed**: present for CON-13 and CON-14 | `connectors/security-monitoring/SPEC.md` and `connectors/privileged-access/SPEC.md` section 10; checked by `tests/unit/connector-spec-sections.test.ts`. CON-12: **Held** (T095) |
| NFR-003, NFR-ARC-02, NFR-INT-08: location recorded; outside Australia cannot be enabled | **Observed**: pass | TS-CONN-LOC in `connector-modes-and-classes.test.ts` for both connectors; `python3 governance/scripts/check_residency.py`: 0 region problems, 12 locations not recorded (all targets are "client to confirm", as the connector specifications say) |
| NFR-004, SIM-MCK-09: CON-12 contract tests equal in simulated and sandbox | **Held**: CON-12 not built (T086 to T096 held on OD-2, OD-3); sandbox is run by a person (`sandbox-handoff.md`) | None |
| NFR-005, SYN-PRN-07: two builds byte-identical | **Observed** in an earlier run of this feature | `implementation-notes.md` T037 (33 generated files identical across runs); `tests/unit/f008-pack.test.ts` (35 tests) pass in this session |
| NFR-SEC-A05: just-in-time, time-limited, approved, logged | **Observed**: pass in simulation | `tests/integration/elevation-lifecycle.test.ts` (15), `elevation-approvals.test.ts` (13), `access-report.test.ts` (10), unit tests `approval-check` (15), `derive-and-active` (18), `submit-request` (19). The monthly review is a client process |
| NFR-RF-03: no standing access for UST support administrators | **Observed**: pass in simulation (early warning only) | Lifecycle test: no approval gives no access; the check answers no at the approved end, with removal failed, and after an early end. Real evidence needs F-009 (IT-36) |
| NFR-SEC-L01, L02: every event type sent to the monitoring tool | **Observed**: pass | `tests/integration/security-event-dispatch.test.ts` (ten of ten types); `tests/unit/security-event.test.ts` |
| NFR-SEC-L03: alerts for the named patterns | **Observed**: pass in the mock's rules | `tests/unit/siem-rules/*` (20 tests); privilege-elevation alert seen in `elevation-lifecycle.test.ts`. Real alerting is the client's |
| NFR-SEC-D05: alert above a threshold, default 500 | **Observed**: pass | `tests/unit/siem-rules/threshold-rules.test.ts`; default in `tests/unit/security-settings.test.ts` |
| NFR-AI-05 (alerting part) | **Observed**: pass | `tests/unit/siem-rules/single-event-rules.test.ts` (AI permission-test failure rule) |
| NFR-DAT-01, NFR-DAT-02: seven-year default; no hub role can edit; compliance reviewers read | **Observed** against the in-memory adapters. **Held for F-005** against Dataverse | Default: `security-settings.test.ts`, `access-report.test.ts`. Append-only: `tests/unit/audit-store-append-only.test.ts` (14). PUT, PATCH and DELETE refused with 405 and logged, and the tables unchanged: `tests/contract/elevation-api-contract.test.ts`. Reader roles: report 403 for others, request 404 for others. The Dataverse role check: T104 to T107, T124 |
| NFR-DAT-03 (labels part) | **Held**: CON-12 and the labels mapping (T087, T090) not built | None |
| NFR-INT-03: retry, never lose, report failures | **Observed**: pass for CON-13 and CON-14 | `connector-faults.test.ts` (both targets), `security-event-dispatch.test.ts` (30-minute outage, throttled wait, duplicate), `observability.test.ts` (held batch reported to the run team, counts only). TS-AUD-03: **Held** |
| NFR-INT-05: three modes by one setting; live refused in simulation | **Observed**: pass for CON-13 and CON-14 | `connector-modes-and-classes.test.ts` |
| NFR-INT-09: a mock for each backend, ready in five minutes (SIM-MCK-14) | **Not run** for this feature: `npm run start:local` does not mount the F-008 mocks (T099) and the audit mock does not exist | The mocks mount on the test server and pass TS-MOCK-01 (`privileged-access-mock-contract.test.ts`, 44 tests; `security-monitoring-mock-contract.test.ts`, 25). TS-MOCK-06 and T112 are open |
| NFR-INT-10: mocks never ship; mock tokens only on mocks | **Observed**: pass for the boundary | `tests/security/f008-boundary.test.ts`: the boundary rules (including `product-code-never-imports-mocks`) have no violation; no product file imports `mocks/` or holds a mock token; a target that refuses mock tokens is reported as unauthorised. dependency-cruiser's `no-circular-dependencies` finds one cycle in F-002 code (`mocks/shared/run-manager.ts` and `status.ts`); it is not F-008's and that rule is left out of the test (see `handoff.md`) |
| NFR-INT-11: evidence for access rules from real services | **Review item**: this file makes no access claim from a mock | G6 pack |
| NFR-INT-13: events and requests only to the client's own tools | **Inferred**: no connector addresses anything but the settings' addresses; the targets are the client's tools | `connectors/*/SPEC.md` sections 5 and 8. IT-127 is `not_built` |
| NFR-SEC-A06, A11: service identity, least permission | **Observed**: `python3 governance/scripts/check_graph_scopes.py`: 0 problems. CON-12's scopes: **Held** (OD-2) | Script output |
| NFR-SEC-D07: synthetic test data | **Observed**: pass | `tests/unit/f008-pack.test.ts`, `tests/unit/name-safety.test.ts`, `tests/security/foundation-scan.test.ts`; every name in the new tests is a role-like synthetic identifier |

## Sources used

| Path | Version | Hash (12) |
|---|---|---|
| `specs/008-audit-labels-security-monitoring/nfr-verification-plan.md` | G3 draft | `eb9dd1bca958` |
| `specs/008-audit-labels-security-monitoring/tasks.md` | G4 approved | `885358165f8b` |
| `specs/008-audit-labels-security-monitoring/spec.md` | G2 approved | `a94371522242` |
