# Ring-fencing and residency assessment (D14): Data Warehouse, Database and Reporting Tool Connectors (F-042)

**Status**: a draft for the compliance owner, who decides. Simulated evidence is early warning only (CF-21, NFR-INT-11). **Decided (PF1)** marks `review/plan-feedback-1.md` (product owner, as compliance owner under WVR-001, 2026-12-08).

## 1. New places a record can be seen, sent or stored

| Surface | Kind | Who | What crosses | Door (probe) |
|---|---|---|---|---|
| Warehouse load | **Export** to the client's own system (SYS-016) | The signed-in person who asks, with the export right | Interaction, commitment and risk rows the person may see and export, outside any ring-fenced scope; approved classes only | `connector-endpoints` / `warehouse-load` |
| Report push | **Export** to the client's reporting tool (SYS-026) | The signed-in person who asks, who may see the whole audience | A full snapshot of commitment and risk rows in the audience and exportable by the person; refused (`EXPORT-PARTIAL`, no call) if the export right removes any record inside the audience | `connector-endpoints` / `report-push` |
| Reference read | Read through the backend (SYS-025) | The signed-in user | Project and site rows the user may see | `backend-for-frontend` / `reference-read` |
| Connector logs and diagnostics | Log | UST support | Ids, counts, classes and field names; never values | Not a door (T-WH-07, T-DB-05) |
| Access log entries (export, read) | Append-only hub log | Compliance reviewer | Who, when, record ids, counts | F-006's door |

Nothing else is stored in the hub: no table, cache or queue (FR-004, FR-008).

## 2. Ring-fencing

- **One rule** (P7): every surface uses F-006's `canSee`. The report audience is turned into a `UserAccess` and checked with the same function. Loads and pushes also apply `decideAction(…, "export", …)`. The mocks' copy uses `userMaySee`. No second rule is written (P3).
- **Ring-fenced rows never leave** (**Decided (PF1)**): the data classification standard treats any record in a ring-fenced scope as `restricted`, not sent to a connector target, and it outranks spec Q4 and FR-026. The scopes come from `access.ringFencedScopes` (today `retail-facing`). A `network-and-retail-facing` record is ring-fenced too. Spec change: `checklists/spec-changes.md` rows 6 to 12.
- **Restricted and opinion**: a `restricted` record, and a record holding any opinion value, is left out whole. If the opinion columns are hidden from the requester, the whole table is left out (fail closed).
- **Fail closed**: no scope or level; `hub-wide`; a missing audience setting; no approved class (OI-01); an access log that cannot be written.
- **The requester limits the copy** (A-07), and every run is decided again.
- **Logged** (FS-ACC-08, NFR-SEC-L01): every export, every restricted read while building one, and reference pages that hold ring-fenced rows. Bulk alert above 500 rows (DS-19).
- **The test pack** (FR-030): the three doors join `npm run probe` (T-RFP-01).

## 3. Residency

| Component | Data | Where | In Australia? |
|---|---|---|---|
| Gateways and CON-24, CON-25, CON-26 | in transit only | Workstation and CI now; UST Azure Australian region when hosted (F-011) | Yes |
| Warehouse, database and reporting mocks | synthetic | Loopback 127.0.0.1:3448 to 3450 | Yes (no hub data) |
| SYS-016, SYS-025, SYS-026 | as approved by OI-01 | **Not recorded** (`"<must be Australia>"`) | Unknown, so the connectors are blocked (FR-018, P-01) |
| Pack generator, seeds, answer key | synthetic | Repository | Yes |
| Build-time content writer (coding agent, WVR-002) | synthetic content only | Outside Australia, outside the hub boundary | No; covered by WVR-002, no hub data |

A catalogue `residency` counts as Australia only when it matches `^Australia( geography)?( \(NFR-ARC-02\))?$` (data-model §1). `python3 governance/scripts/check_residency.py` is run for the pack (G3 pack §7).

## 4. Findings and residual risks

| Id | Finding or risk | Owner | By |
|---|---|---|---|
| RF-F042-01 | Row-level security in the client warehouse and reporting tool, for their readers, is not provable in simulation (DS-12, DS-17) | Compliance owner; architect | Before any live use |
| RF-F042-02 | SYS-016, SYS-025 and SYS-026 have no approved class and no recorded location (OI-01). All three connectors are blocked until both are recorded. **Decided: DEC-F042-OI01** (2026-12-08): nothing approved yet; due before any sandbox run; sandbox and live stay refused | Architect; compliance owner | **Before any sandbox run** |
| RF-F042-03 | Reference data is ring-fenced (Q6). The compliance owner may later decide that some is hub-wide (by change request) | Compliance owner | Any time |
| RF-F042-04 | **Residual**: a record that is later archived, made restricted, moved into a ring-fenced scope, or that later gains an opinion value (so a later load would leave it out whole) **stays in the warehouse from earlier loads**. A load never recalls rows, and a re-run with nothing to send leaves them. (A report push replaces the whole dataset, so a report catches up at its next push, not before.) Recall or a full reload is a design for the named product | Compliance owner; architect | Before any live use |
| RF-F042-05 | **Residual**: a commitment's `sourceInteraction` id can point to an interaction that the requester, or the report's audience, may not see (or that was never sent). Only the id leaves; it reveals that a source interaction exists | Compliance owner | Before any live use |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/data-stores-warehouse-reporting-standard.md` | 2.7.0 | `ca1bbd5eb178` |
| `packages/access-model/visibility.ts` | F-006 | `14fa8ac074c7` |
