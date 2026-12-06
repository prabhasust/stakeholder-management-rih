# NFR verification plan — F-008

**Status:** Ready for review (G3). Owner: test lead. Test IDs are defined in `test-strategy.md`.

| NFR ID | Target (from NFR spec or feature spec) | How verified | Environment | When | Evidence location | Owner |
|---|---|---|---|---|---|---|
| NFR-001 (feature) | Simulated mode only; no live, no tenant, no deploy | TS-CONN-MODE; GTE-INT-01 hook; review of settings files | Simulated | G5 | test report; hook log | Security lead |
| NFR-002 (feature) | Mock results are early warning only; each D11 lists what simulation cannot prove | Review of `connector-specifications.md` §10 | Review (E12) | G3 | this pack | Architect |
| NFR-003 (feature), NFR-ARC-02, NFR-INT-08 | Mocks local or Australian; target location recorded; outside Australia cannot be enabled | TS-CONN-LOC; `check_residency.py` | Simulated | G5 | test report; residency report | Security lead |
| NFR-004 (feature), SIM-MCK-09 | CON-12 contract tests equal in simulated and sandbox | TS-SBX-01, run by a person | Sandbox | G6 | sandbox run record | Test lead |
| NFR-005 (feature), SYN-PRN-07 | Two builds byte-identical | TS-PACK-09 | Simulated | G5 | test report | Data designer |
| NFR-SEC-A05 | Just-in-time, time-limited, approved, logged; "elevation log reviewed monthly" | TS-ELEV-*, TS-APPR-*, TS-RPT-01; the monthly review is a client process using the report (F-034 page) | Simulated now; client later | G5; monthly review after go-live | test report; review record | Security lead |
| NFR-RF-03 | No standing access for UST support administrators | TS-ELEV-01, 08, 09; end-to-end refusal is F-009 (IT-36) | Simulated (early warning) | G5; real evidence G6 in sandbox (F-009) | test report | Compliance owner |
| NFR-SEC-L01, L02 | Every event type sent to the monitoring tool | TS-EVT-01; live feed proved at the client (N5) | Simulated | G5 | test report | Security lead |
| NFR-SEC-L03 | Alerts for the named patterns, "near real time" (no figure, A-05) | TS-SIEM-01 to 08 | Simulated (mock rules) | G5; real alerting at client | test report | Security lead |
| NFR-SEC-D05 | Alert above a threshold, default 500 rows | TS-SIEM-01, 02 | Simulated | G5 | test report | Security lead |
| NFR-AI-05 (alerting part) | AI permission-test failure alert | TS-SIEM-06 | Simulated | G5 | test report | Security lead |
| NFR-DAT-01, NFR-DAT-02 | Seven-year default; no hub role can edit; compliance reviewers read | TS-RPT-02, 02b, 03, 04, 05 (audit tables append-only; the outbox is working state and is not in these tests); Dataverse role check in sandbox after F-005 is merged (OD-1) | Simulated; sandbox | G5; G6 | test report | Compliance owner |
| NFR-DAT-03 (labels part) | Retention labels listed and applied | TS-LBL-01, 02 | Simulated; sandbox (TS-SBX-01) | G5; G6 | test report | Compliance owner |
| NFR-INT-03 | Retry, never lose, report failures | TS-EVT-05, 06; TS-CONN-FAULT; TS-AUD-03 | Simulated | G5 | test report | Test lead |
| NFR-INT-05 | Three modes by one setting; live refused in simulation | TS-CONN-MODE | Simulated | G5 | test report | Tech lead |
| NFR-INT-09 | A mock for each backend, ready in five minutes (SIM-MCK-14) | TS-MOCK-01, 06 | Simulated | G5 | test report | Tech lead |
| NFR-INT-10 | Mocks never ship; mock tokens only on mocks | TS-MOCK-04; dependency-cruiser report | Simulated | G5; G7 | layering report | Tech lead |
| NFR-INT-11 | Evidence for access rules from real services | Review: no access claim offered from mocks at G6 | Review (E04, E13) | G6 | G6 pack | Test lead |
| NFR-INT-13 | Events and requests only to the client's own tools | Integration table review; IT-127 is `not_built` | Review | G3; G6 | this plan | Compliance owner |
| NFR-SEC-A06, A11 | Service identity, least permission | ADR-003 review; `check_graph_scopes.py` | Review; CI | G3; G5 | register; scan output | Security lead |
| NFR-SEC-D07 | Synthetic test data | TS-PACK-08 | Simulated | G5 | test report | Data designer |
