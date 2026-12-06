# Connector impact (D11): F-051

| System | Connector | Mock | Change | Reason |
|---|---|---|---|---|
| SYS-006 Dataverse | CON-08 | records mock | **One read added, no new connector operation** (ADR-F051-03, CR-F051-04) | The two Home charts need counts by organisation type, which no existing register door returns (`StakeholderCard` holds the organisation as `{ id, name }`). The new register door counts as the signed-in user through CON-08's existing read operations (or one aggregate if CON-08 can run it as the user; DEC-F051-14). The records mock gains the same grouping over the synthetic pack, with a copy of the access rules (early warning, not proof) |
| Any other catalogue system | — | — | None | Not touched. The capture inbox count and Ask are registered later by F-018 and F-028 with their own connectors |

Specification change for D11: one line in the connector and mock specification for the records mock, "grouping read by organisation type", written by the count-read build task, not by this plan (human-owned files are not edited). No sandbox step is needed. **Evidence for access rules comes from real services**: the counts' access rule is proved in sandbox mode by a person (`quickstart.md`); the mock result is early warning only. Simulated mode only; live is refused as before (baseline decision 2).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/semantics/integration-catalogue.yaml` | as in repo (SYS-006, CON-08) | `1b2e5801a998` |
| `specs/051-design-system-families-for/spec.md` | revised after plan feedback 1 | recorded in the G3 pack |
