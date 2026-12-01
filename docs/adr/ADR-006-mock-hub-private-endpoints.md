# ADR-006 — The mock hub is reached only through private endpoints that the hub approves

- **Status:** Accepted by the product owner, as architect and security lead, when the plan was approved at G3 (recorded in specs/011-azure-hosting-as-code/review/tasks-feedback-1.md)
- **Requirements driving it:** FR-011, FR-021, FR-026; decisions D-01, D-10; AZ-08, AZ-09; NFR-SEC-N01, NFR-SEC-N02
- **Context:** The mock hub, in its own subscription, must be reachable only from the custom components of SIM-DEV, SIM-INT and SIM-DEMO, never from the internet or through an entry point. Each deploying identity has rights to its own environment only; the one cross-boundary grant is the mock key read (FR-026).
- **Options considered:**
  - **A. Private endpoints in each environment to the hub's Container Apps environment and key vault, created by the environment's deploying identity as pending connections, approved by the hub's deploying identity.** Pros: no right in another boundary; private in both postures; reachability limited to the listed environments. Cons: two passes to describe the hub (connection names and principals exist only after the environments are deployed); private DNS zones per environment (PD-02, accepted; counts by kind in the plan). Risk: inbound private endpoint on a Consumption workload profile environment to verify (S-09).
  - **B. Virtual network peering.** Cons: needs the *peer* action on the remote network, a second cross-boundary right that FR-026 does not allow; opens the whole network, not one endpoint.
  - **C. The hub behind each environment's entry point.** Refused by D-01.
- **Decision:** A. The hub's description makes G-07 and the approvals only for entries supplied at deploy time; missing ones are printed as `GRANT PENDING` or `APPROVAL PENDING`.
- **Consequences:** Security: the hub has no public route (TS-33). Cost: C-08 and C-09 in every posture. Run: a person repeats the hub deployment after each new environment.
- **Reversal:** remove `mock-hub-link.bicep` and the approvals; the hub becomes unreachable, nothing else changes.
- **Sources:** spec decisions D-01, D-10 (`9847645c67e2`); research R-07.
