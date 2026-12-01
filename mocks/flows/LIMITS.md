# Flows mock: what it leaves out (SIM-M365-05, FR-015)

Copied from `specs/012-background-service-and-scheduled/mock-specifications/flows-mock.md`. Test code; never deployed to a client (SIM-MCK-18, CF-17).

The flows mock stands in for Power Automate (SYS-007), for CON-09. It copies three operations of the Power Automate management interface, `api-version=2016-11-01` (`runFlowTrigger`, `listFlowRuns`, `getFlowRun`), from `contracts/power-automate/flows.openapi.yaml`, the same file CON-09 reads. The copied interface is accepted as the mock's proposed shape for simulated mode (DEC-F012-03); a person confirms it against the vendor's documentation before sandbox mode (plan OI-02).

## Left out

- Flow definition management (create, update, delete, enable, disable).
- Connection references.
- Run actions and inputs or outputs.
- Trigger history.
- Cancel and resubmit.
- Environment and solution management.
- Real run timing. A started run is `Running` until it is first read, then `Succeeded`.
- Licence-based limits and the real platform request limit (DEC-F012-01).
- Change notifications: none of the copied operations sends them (SIM-M365-03).
- Real access rules. The mock returns a run only to a persona in the item's `permittedViewers`. That is a copy of the rule, early warning only (NFR-INT-11).

CON-09 uses none of these.
