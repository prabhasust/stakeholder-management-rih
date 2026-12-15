# F-027 hand-off: what a person runs, decides or builds next

Written by the implementer (T068). **Nothing here has been run.** This build is simulated mode only: no connector is set
to sandbox or live, there is no tenant sign-in and no deploy. Every check below is a person's.

## What stands before a sandbox run

1. `CON10_MODE=sandbox` is refused until a person records each condition: `CON10_PROCESSING_LOCATION=Australia` (OI-02),
   `CON10_PERMISSION_APPROVED=true` (OI-01), `CON10_REQUEST_LIMIT` (the vendor's published limit), the workspace, report
   and dataset ids and the service address. The mock's run credential must not be set.
2. The viewer's token for the reporting service in sandbox is **not built**: it is the on-behalf-of exchange of
   DEC-F027-07, and the backend gives no dashboards outside simulated mode. F-019 left the same gap for its own audience
   (`specs/019-assistant-connector-and-ai/sandbox-handoff.md`).
   [NEEDS CLARIFICATION: which feature builds the product-wide sandbox on-behalf-of token source]
3. Vendor facts marked **[Confirm]** (DEC-F027-10) are checked first: the permission names and whether Execute Queries
   needs `Dataset.Read.All` only; the tenant setting that allows Execute Queries; that viewers hold only the Viewer role
   in the workspace; and the token audience `https://analysis.windows.net/powerbi/api`.

## Checks for a person

| Item | Owner | Gate | What to record |
|---|---|---|---|
| T-SBX-00 | Platform engineer, with the security lead | G7 | Each `CON10_*` sandbox flag, who set it and its record entry; the contract tests pass against the real service |
| T-SBX-01 | Product owner as security lead | G7 | The same viewers and filters give the answer key's results from the real service after a refresh; viewers hold only Viewer in the workspace; the canary sweep is clean |
| T-OBO-01 (precondition: the sandbox token source above) | Security lead; architect for the precondition | G7 | The exchanged token's audience and scopes; held in memory until it expires only; the credential used for the exchange only |
| DEC-F027-07, OI-01: add `Report.Read.All` and `Dataset.Read.All` **[Confirm names]** to the permission register, delegated only | Security lead | G7 | The register entries |
| OI-02: record the reporting service's processing location (must be Australia) | Compliance owner | G7 | The catalogue's SYS-008 `residency` |
| DEC-F027-10: confirm the vendor facts above | Platform engineer | G7 | Each fact, confirmed or corrected |
| DEC-F027-11: run the Spectral lint on this feature's contracts | Tech lead | G5 | The lint output |
| gitleaks: `gitleaks detect --source . --config .gitleaks.toml --no-banner` | The person who raises the pull request | G5 | The command's result |
| OI-F027-01: wording of the catalogue's SYS-008 `pattern` | Catalogue owner | G7 | The next catalogue revision |
| OI-F027-02: sensitivity label on export files through CON-12 or client tooling | Compliance owner | G7 | The decision |
| OI-F027-03: confirm D14, including DEC-F027-19 (a ring-fenced scope's rows carried as `general`) | Compliance owner; security lead | G7 | The decision |
| OI-F027-04: whether REG-004 (automated decision-making transparency) applies | Compliance owner | G7 | The decision |
| OI-F027-05: E09 check of the pack text and the FILTER-014 provision | Coordinator (reviewer) | G5 | The review result |
| E12-03: independent security review of the access, export and connector changes | Product owner as security lead | G5 | The review result |
| OI-06: licence quantity and price (LIC-005); no price is assumed here | Cost owner | G7 | The cost model |
| OI-09: whether reports may later carry more data classes than `general` and `sensitive` | Product owner as security lead; compliance owner | G7 | The decision |

## Carried to other features and people

| Item | Carrier | Gate | What is carried |
|---|---|---|---|
| FS-PRI-05, FR-009 | F-025 | G5 | The "Needs attention" place of the Executive view (`DashboardView.needsAttention`), which this build leaves empty |
| FS-PRI-03 | F-025 | G5 | The priority map |
| FS-MIG-06 | F-033 | G5 | Export of a list's rows |
| SIM-M365-06 | F-036 | G6 | The Microsoft 365 simulation check across the product |
| SIM-CON-09 | A person, before any connector is set live | G7 | Certification of CON-10 |
| NFR-INT-11 | T-SBX-01 | G7 | Proof of the connector against the real service |
| FR-028 | T-SBX-01, and the end-to-end speed pass before F-036 (WVR-PERF-01) | G7 | Proof of the views' speed |

## Not carried

| Item | Why |
|---|---|
| SIM-MCK-03 | Not used: CON-10 is a code connector, so there is no low-code connector definition to mock |
| SIM-DIR-01, SIM-DIR-03, SIM-DIR-05 | Not applicable by ADR-F027-01: the hub reads the reporting service as the viewer and makes no direct data connection |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/027-dashboards-and-role-based/plan.md` | approved at G3 | not hashed |
| `specs/027-dashboards-and-role-based/tasks.md` | approved at G4 (T067, T068) | not hashed |
| `specs/027-dashboards-and-role-based/research.md` | approved at G3 | not hashed |
| `specs/027-dashboards-and-role-based/test-strategy.md` | approved at G3 | not hashed |
