# F-043 NFR Verification Plan (D05)

Every result from this feature is from environment mode `simulated` and is **early warning, not evidence** (NFR-005, NFR-INT-11). Evidence labels: **Observed** (run and seen in a session) or **Inferred**.

| ID | Requirement | Target | Method | Environment | Pass / fail | Evidence | Status |
|---|---|---|---|---|---|---|---|
| NV-01 | NFR-001, SC-002 (SIM-RT-03) | A working week (Monday 09:00 to Friday 17:00) in fast timing mode in about 30 minutes | (a) Unit test with a fake clock: scheduled real offsets equal simulated offsets ÷ 208 within 1 ms. (b) Opt-in `npm run scenario:reference-week`: 60 events (12 types × 5 days) against the test-only target | Developer machine; CI on request | Pass: (a) all offsets match; (b) elapsed real time 27–33 minutes. Fail otherwise | Test output; elapsed minutes in the run report | Decided 2026-12-01 (PD-03): a rate of factor 208, ±10% on 60 events. Measurable at G5 |
| NV-02 | NFR-002, SC-006 (SIM-MCK-14, Proposed) | Every part and mock ready within five minutes, no tenant, no internet | Integration test runs `npm run start:local` with outbound network blocked (socket spy refusing non-loopback); reads `elapsed-seconds` | Developer machine; CI | Recorded and reported always; never fails on time in F-043 (PD-01 option B). The 300-second limit becomes a failing check at F-048 | Start output | Decided 2026-12-01 (PD-01 B). A person adds the binding to F-048's brief (`checklists/open-items.md`) |
| NV-03 | NFR-003 (SIM-PRN-06) | Reset to known state under 60 minutes; every fault cleared | Integration test: run sets a fault on two mocks and the proxy, plays items into the test-only target, then resets; a second concurrent run is snapshotted before and after | CI | Pass: each mock run's fault `none`, clock cleared, control view empty, this run's proxy fault entry removed, second run (and its proxy fault entry) unchanged, elapsed < 60 min. Fail otherwise | Test output | Planned |
| NV-04 | NFR-004, SC-003 (SIM-PRN-07, SIM-DAT-04) | Same scenario and pack version → same order and results | Play every sample twice in fast and twice in step timing mode; compare event order and results, ignoring request identifiers and real times | CI | Pass: identical 4 of 4. Fail otherwise | Test output | Planned |
| NV-05 | NFR-005 (NFR-INT-11) | Results labelled early warning | Contract test on run report and probe report | CI | Pass: every report has `marker: "SIMULATED DATA"` and the `evidenceLabel` constant. Fail otherwise | Contract test | Planned |
| NV-07 | NFR-007 (threat model TM-01, TM-03, TM-11) | File over 64 KB, 500 steps or 200 expectations refused before play; control calls need the token (401, 403); 101st call in a minute gets 429; over-limit body refused | Contract tests T-CON-LIMITS-FILE, T-SEC-TOKEN, T-CON-LIMITS | CI | Pass: every limit refuses as stated, with no event played. Fail: any accepted | Test output | Planned |
| NV-06 | NFR-006 (NFR-INT-10, SIM-MCK-18, SIM-PRN-13) | Never deployed; no real data; no real credential | dependency-cruiser rule `product-code-never-imports-mocks`; settings schema has no credential field; T-SEC-CRED; T-SEC-SYN | CI | Pass: zero violations; non-mock tokens refused; only simulation-domain addresses. Fail otherwise | Lint and test output | Planned |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/043-scenario-engine-and-simulation/spec.md` | F-043, amended at plan feedback 1 | `cd55dda472ea` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `.specify/memory/constitution.md` | 1.1.0 | `9d434b4e4a81` |
