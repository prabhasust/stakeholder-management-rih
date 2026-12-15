# ADR-F040-03: The connector starts only workflows on an approved list, each with what it sends onward and to whom

**Status**: Proposed (G3). **Owner**: architect; each row approved by the security lead. **Date**: 2026-12-08. **Answers**: spec OI-01 (the workflow list) and the SYS-020 catalogue note "needs an ADR".

## Context

A workflow in Azure integration services can send data onward to other systems. FR-017 limits CON-22's targets to the messaging entities and workflows named in its settings; OI-01 requires each enabled workflow to be listed with what it sends onward and to whom, approved by the security lead before it is listed, and an unlisted workflow name cannot be enabled. Nothing may reach an operational technology, energy-market or customer system (`REG-010`, IA-06).

## Decision

1. `CON22_ENABLED_WORKFLOWS` holds the only names `startWorkflow` will call. Any other name → `forbidden` (`workflow_not_enabled: <name>`) before any call.
2. A name may be put in the sandbox or any hosted setting only if it is a row of the table below, approved by the security lead. A test reads this table and fails if the settings of any non-simulated environment profile name a workflow missing from it (T-WFL-02).
3. The workflow must be idempotent on the tracking id (IA-08). The connector's `duplicate: false` does not prove a first run (the real service may not report a repeat), so no caller may rely on it for that.

| Workflow name | Environment | Sends onward | To whom | Approved by | Date |
|---|---|---|---|---|---|
| `srih-sim-event-relay` | simulated only (the messaging mock) | nothing (the mock records the call) | nobody | not needed: synthetic, mock only | — |
| *(none yet for sandbox)* | sandbox | — | — | security lead | — |

## Consequences

- In this build no workflow can be started outside the mock: the sandbox list is empty until the security lead adds a row.
- A later feature that needs a workflow adds a row here through a reviewed change.

## Sources

Spec F-040 OI-01, FR-001, FR-017; `REG-010` @ domain-overlay-applicability.md 2.4.0; integration-architecture-standard 2.7.0 IA-06, IA-08.
