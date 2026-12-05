# Cost model (D13): Assistant Connector and AI Controls (F-019)

**Ready for review (G3).** Drafted for the cost owner (`cost-owner`, `licence-consumption-register.yaml`). No price is invented; accounting treatment is finance's.

## 1. Build cost

Engineering effort of the human-and-agent pair inside the existing team (not priced here). No licence, tenant, cloud resource or package is bought for the build: simulated mode runs on the existing workstation and CI.

## 2. Run cost over three years

| Line | Register | Year 1 | Year 2 | Year 3 | Why |
|---|---|---|---|---|---|
| Copilot Studio usage | LIC-004 (`held: to_confirm`, "Capped (NFR-AI-09)") | 0 | 0 | 0 | **Zero attributable to F-019 in this build**: CON-11 cannot be enabled in sandbox or live while no AI spend cap is in force (A-11, confirmed SF3). Usage begins only after OI-05 closes; its quantity and unit cost are OI-05's |
| Azure hosting for BFF and connector | LIC-007 | 0 added | 0 added | 0 added | Runs inside the BFF already costed by F-011; no new resource |
| Simulation tenant (sandbox, by a person) | LIC-009 | 0 added | 0 added | 0 added | Existing licences; sandbox blocked until OI-05 |
| Mock | — | 0 | 0 | 0 | Local, test-only |

**Three-year total attributable to F-019: 0**, for the reasons above. New licence types: none.

## 3. Proposed class (finance confirms)

Build only. No run line until a person enables sandbox after OI-05.

## 4. Usage caps

The AI spend cap (NFR-AI-09, IT-76) is not built here (SF1 Q4). Constitution P14 is kept by a block: no sandbox or live use while no cap is in force (FR-014, A-11). Carrier and value: OI-05 and OI-09 (product owner, cost owner), with the consequence that the sandbox permission evidence waits for the cap (due before F-019's convergence gate).

## 5. Rollback cost

Revert of the merge commit and a regenerate; no tenant or cloud change; no cost.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/licence-consumption-register.yaml` | Unversioned | `edae012c8463` |
