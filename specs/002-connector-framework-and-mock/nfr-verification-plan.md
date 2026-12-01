# NFR Verification Plan

| NFR ID | Target | How verified | Environment | When | Evidence |
|---|---|---|---|---|---|
| NFR-ARC-02 | Australian residency | Verify mock host location and allowed region | Simulated/approved Australian environment | G3 and release | D14, residency check |
| NFR-INT-03 | Retry safely, never lose an item, report failure | Unit, fault-injection and duplicate tests | Simulated | Every change | Test report D07 |
| NFR-INT-05 | Three modes; live only in client environments | Mode guard and live-refusal tests | Simulated | Every change | FR-006 tests |
| NFR-INT-08 | Send only approved classes; refuse outside-Australia target | Classification and location tests | Simulated | Every change | FR-004 tests |
| NFR-INT-09 | Build/pass simulated suite without tenant or external system | Offline startup test | Tenant-free, internet-free runner | Every change | SC-003 result |
| NFR-INT-10 | Mocks not deployed, no real data or cross-system credential | Package-layer check, synthetic-data scan and token test | Simulated/build | Every change | GTE-INT-02 evidence |
| NFR-INT-11 | Access/AI/report evidence comes from real services | Plan review; do not count mock evidence for these controls | Not applicable to mock | G3/G6 | Review record |
| NFR-INT-12 | Named person certifies each connector before live | D11 checklist and human review | Later client connector | G7 | D11 certificate |
| NFR-AVL-11 | Failed flows retry and no item lost | Duplicate/down/throttled tests | Simulated | Every change | D07 fault suite |
| NFR-PERF-10 | Platform requests stay within limits with 50% headroom | Later D11 value and usage report | Sandbox by person | Release | D11/D05 |
| NFR-SEC-D03 | Classifications retained | Contract schema and filter tests | Simulated | Every change | API lint and tests |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| F-002 spec | Draft, 2026-12-01 | `ea12fb441820` |
| NFR spec | v1.5 | `aa7beebf95af` |
| Quality standard | v2.7.0 | `<verify at G3>` |
