# Ring-fencing and residency assessment (D14): Data Warehouse, Database and Reporting Tool Connectors (F-042)

**Status**: a draft for the compliance owner, who decides. Simulated evidence is early warning only (CF-21, NFR-INT-11).

## 1. New places a record can be seen, sent or stored

| Surface | Kind | Who | What crosses | Door (probe) |
|---|---|---|---|---|
| Warehouse load | Export to the client's own system (SYS-016) | The signed-in person who asks | Interaction, commitment and risk rows the person may see; approved classes only | `connector-endpoints` / `warehouse-load` |
| Report push | Export to the client's reporting tool (SYS-026) | The signed-in person who asks | Commitment and risk rows in the report's audience **and** visible to the person | `connector-endpoints` / `report-push` |
| Reference read | Read through the backend (SYS-025) | The signed-in user | Project and site rows the user may see | `backend-for-frontend` / `reference-read` |
| Connector logs and diagnostics | Log | UST support | Ids, counts, classes and field names; never values | Not a door (T-WH-07, T-DB-05) |

Nothing is stored in the hub: no table, cache or queue (FR-004, FR-008).

## 2. Ring-fencing

- **One rule** (P7): every surface uses F-006's `canSee(user, scope, sensitivity)`. The report audience is turned into a `UserAccess` and checked with the same function. The mocks' copy uses the data-side mirror `userMaySee`. No second rule is written (P3).
- **Fail closed**:
  - A record with no scope or no level is refused (`missing_scope`, `missing_sensitivity`).
  - A record in `hub-wide` or `network-and-retail-facing` is not sent to the warehouse (A-08).
  - A missing audience setting refuses every push.
  - A catalogue with no approved class blocks everything (OI-01).
- **The requester limits the copy** (A-07): a load or push never carries more than the person may see. A second person's load is decided again (P7).
- **Restricted and opinion**: `restricted` records and `restricted`, `opinion` and `prohibited` fields never leave, whatever the catalogue says (handling table, DS-13; P-06 for opinion).
- **The test pack** (FR-030): the three doors join `npm run probe` (T-RFP-01). The probe fails on a row outside access or the audience, on a canary phrase at a mock, or on a reference row outside scope or level.
- **Residual**: once loaded, rows are in the client's warehouse and reporting tool. Who reads them there is decided by those systems' own row-level security (DS-12, DS-17). That is outside the hub and is evidence for a real product (RF-F042-01 below).

## 3. Residency

| Component | Data | Where | In Australia? |
|---|---|---|---|
| Gateways and CON-24, CON-25, CON-26 | in transit only | Workstation and CI now; UST Azure Australian region when hosted (F-011) | Yes |
| Warehouse, database and reporting mocks | synthetic | Loopback 127.0.0.1:3448 to 3450 | Yes (no hub data) |
| SYS-016, SYS-025, SYS-026 | as approved by OI-01 | **Not recorded** (`"<must be Australia>"`) | Unknown, so the connectors are blocked (FR-018, P-01) |
| Pack generator, seeds, answer key | synthetic | Repository | Yes |
| Build-time content writer (coding agent, WVR-002) | synthetic content only | Outside Australia, outside the hub boundary | No; covered by WVR-002, no hub data |

`python3 governance/scripts/check_residency.py` is run for the pack (G3 pack §7).

## 4. Findings

| Id | Finding | Owner | By |
|---|---|---|---|
| RF-F042-01 | Row-level security in the client warehouse and reporting tool, for their readers, is not provable in simulation. Evidence must come from the named product (DS-12, DS-17) | Compliance owner; architect | Before any live use |
| RF-F042-02 | SYS-016, SYS-025 and SYS-026 have no approved class and no recorded location (OI-01). All three connectors are blocked until both are recorded | Architect; compliance owner | G2 note: "due before G3", still open at this submission |
| RF-F042-03 | Reference data is ring-fenced (Q6). The compliance owner may later decide that some reference data is hub-wide (by change request) | Compliance owner | Any time |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/standards/data-stores-warehouse-reporting-standard.md` | 2.7.0 | `ca1bbd5eb178` |
| `packages/access-model/visibility.ts` | F-006 | `14fa8ac074c7` |
