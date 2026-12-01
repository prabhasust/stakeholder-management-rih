# NFR verification plan (D05): Background Service and Scheduled Work (F-012)

**Plan**: [plan.md](./plan.md). Evidence is labelled **Simulated** (early warning, produced by agent or CI) or **Sandbox** (run by a person; evidence for platform behaviour, NFR-INT-11).

| NFR | Target (restated) | Method | Evidence | Who and when | Status |
|---|---|---|---|---|---|
| NFR-INT-13 / F-012 NFR-001 | Nothing sent to an outside person or organisation on its own | TS-16, TS-17; IT-127 part in the flows mock log | Simulated test report | CI each change; full IT-127 at F-036 | Planned |
| NFR-INT-03, NFR-AVL-11 / NFR-002 | Retry, lose no item, report failures; alert UST support through SYS-011 / CON-13 | TS-08 to TS-12; IT-77 | Simulated report; IT-77 sandbox leg | CI; sandbox leg by a person each release candidate | Planned; SYS-011 route pending OI-01 |
| NFR-AVL-12 | No confirmed record lost or changed when a service stops and restarts | TS-13, TS-15 | Simulated (Inferred: stores outlive the service object) | CI; durable evidence with DEC-F012-02 at F-011 | Partly: durable evidence open |
| NFR-PERF-10 / NFR-003 | ≤ 50% of the platform request limit at peak | TS-24; request usage report | Simulated: connector holds back; Sandbox: usage report | Person, sandbox, before release | Limit value is a setting (DEC-F012-01 decided 2026-12-01); real value open with the catalogue owner until sandbox; SC-005 proved in sandbox by a person |
| NFR-PERF-07 | Calendar match within 30 minutes | Run history fields only (TS-07) | Field present and filled by test job | F-018 measures | Evidence field planned |
| NFR-PERF-08 | Notification within 5 minutes | Run history fields only (TS-07) | Field present | F-032 measures | Evidence field planned |
| NFR-SEC-A11 | Work with no user present uses a listed least-privilege service identity | TS-06; CON-09 spec §4 | Simulated report; permission review | CI; security lead at G3 | Planned |
| NFR-SEC-A05 | Held-aside content only under approved, time-limited elevation | TS-14 (test elevation) | Simulated, stand-in | CI; full with F-008 | Planned (stand-in) |
| NFR-INT-05 | Same package in simulated, sandbox, live; only settings differ | TS-04, TS-26 | Simulated; sandbox run | CI; person | Planned |
| NFR-INT-07 | Connector for the backend (CON-09) | Whole CON-09 suite | Simulated | CI | Planned |
| NFR-INT-08 | Data-class filter; Australia only | TS-18, TS-19 | Simulated | CI | Planned |
| NFR-INT-09 | Mocks start with one command, no tenant, no internet, ≤ 5 min | TS-32 | Simulated timing | CI | Planned |
| NFR-INT-10 / NFR-004 | Synthetic data only; mocks never shipped | TS-33, TS-34 | Simulated | CI | Planned |
| NFR-INT-11 | Mock access checks are early warning only | Labelling in reports; sandbox for real access | Report labels | Reviewer | Planned |
| NFR-OPS-05 (part) | Flow and job failures alert support | TS-09 | Simulated (CON-13 double) | CI; full with F-008 | Planned (stand-in) |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `specs/012-background-service-and-scheduled/spec.md` | G2-approved | `c5c7fc6d6cfa` |
