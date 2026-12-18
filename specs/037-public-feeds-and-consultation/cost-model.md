# Cost model (D13): F-037

**Status**: draft; finance confirms the class. Prices are not invented (cost-estimation skill).

| Item | Build | Run, years 1 to 3 | Reason |
|---|---|---|---|
| CON-15, CON-16 connectors | engineering effort only | **0** in this build | run in the caller's process; no new service |
| Feeds and portal mocks | engineering effort only | **0** | loopback on workstations and CI; never deployed (NFR-INT-10) |
| Pack additions, seeds, answer key | engineering effort only | **0** | build-time script; no AI (Decision Q5) |
| Licences | none | **0** | no licence type added; no paid public source; SYS-013 and SYS-023 list no licence in the Catalogue |
| Azure resources | none | **0** | none added; hosting is F-011's |
| AI usage | none | **0** | no AI in this feature |
| CI time | a few minutes per run for the new suites | inside the existing CI allowance | no long speed runs in features (owner rule, 7 Dec; WVR-PERF-01) |

- **Proposed class** (finance confirms): build only; no run line.
- **Cost owner**: `cost-owner` in `governance/standards/licence-consumption-register.yaml`.
- **Live (not in scope)**: a real public source may have a usage tier; that is costed when the client approves one (OI-03).

## Sources used

See `plan.md` "Sources used".
