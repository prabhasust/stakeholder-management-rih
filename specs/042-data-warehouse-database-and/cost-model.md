# Cost model (D13): Data Warehouse, Database and Reporting Tool Connectors (F-042)

**Status**: Proposal. The agent does not decide the accounting treatment (P14); finance confirms the class.

| Item | Build | Run, year 1 | Run, year 2 | Run, year 3 | Notes |
|---|---|---|---|---|---|
| Engineering effort (three connectors, three mocks, gateways, generator extension) | Effort only, within the UST build team | 0 | 0 | 0 | No external purchase |
| Licences | 0 | 0 | 0 | 0 | No product is named (SIM A7, A10). The warehouse, database and reporting tool are the **client's** systems (SIM A8, D12); their licences are the client's |
| Azure resources | 0 | 0 | 0 | 0 | No new resource. The mocks run on loopback in the existing local and CI start. Hosted mocks are F-011's mock hub, which this feature does not change |
| Microsoft Graph or Power Platform metered calls | 0 | 0 | 0 | 0 | None used |
| AI usage | 0 | 0 | 0 | 0 | No AI runs. Build-time content writing is under WVR-002 |

**Why the run cost is zero**: every call in this build is to a loopback mock with synthetic data. Live use is out of scope. When a product is named, its licence and any premium connector are added by change request (NFR-LIC-01, P14).

- **Proposed class**: build only; no run line.
- **Cost owner**: `cost-owner` in `governance/standards/licence-consumption-register.yaml`.

**Rollback cost**: revert the merge commit. Engineering time only (plan "Cost, run and support impact").

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
