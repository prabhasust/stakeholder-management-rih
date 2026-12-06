# Connector impact (D11): F-051

| System | Connector | Mock | Change | Reason |
|---|---|---|---|---|
| SYS-006 Dataverse | CON-08 | records mock | **No connector or mock change** (ADR-F051-03, CR-F051-04) | The two Home charts need counts by organisation type, which no existing register door returns (`StakeholderCard` holds the organisation as `{ id, name }`). The new register door counts as the signed-in user with a capped page walk through CON-08's existing read operations (DEC-F051-14, decided). The records mock already answers those reads, with its copy of the access rules (early warning, not proof) |
| Any other catalogue system | — | — | None | Not touched. The capture inbox count and Ask are registered later by F-018 and F-028 with their own connectors |

No connector or mock specification changes. There is no connector sandbox step. **Evidence for access rules comes from real services**: the counts' access rule is proved in sandbox mode by a person (`quickstart.md`); the mock result is early warning only. Simulated mode only; live is refused as before (baseline decision 2).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/semantics/integration-catalogue.yaml` | as in repo (SYS-006, CON-08) | `1b2e5801a998` |
| `specs/051-design-system-families-for/spec.md` | revised after plan feedback 1 | recorded in the G3 pack |
