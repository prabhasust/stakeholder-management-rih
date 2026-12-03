# ADR-002 — The hub's Document record gains `driveId` beside `driveItemId` (change request CR-F007-01)

- **Status:** proposed (the architect accepts at G3; a schema change, so AGENTS.md requires this ADR and a G3 change request, which this ADR is).
- **Requirements driving it:** FR-001; Key Entities "Document pointer"; Story 2 scenario 7; **Decision** D3 (product owner, spec feedback 1, 2026-12-03); spec proposal P-04.
- **Context:** **Observed**: F-005's canonical Document (`packages/canonical-model/schemas/document.schema.json`) holds `driveItemId` only. A Graph item id is unique only within its drive, and a move across scopes changes the drive (one library per scope), so the pointer must hold both.
- **Options considered:**
  - **A. Add an optional `driveId` (string, ≤ 200, class `general`)** to the canonical Document, its type and field list, and `srih_driveid` to the `srih_document` table in F-005's contract and mapping. Pros: additive, optional, no existing call breaks (API-10); one pointer shape across CON-05, CON-12 and the record. Cons: F-005's shared module and contract change in this feature.
  - **B. Encode both ids in `driveItemId`** (`{driveId}!{itemId}`). Cons: a hidden format inside a field; CON-12 and CON-05 would each need to split it.
  - **C. Store `webUrl` only and resolve it each time.** Cons: one more call per read, and a URL changes on a move.
- **Decision:** A. The change is made in the shared module (extended, not forked; plan-context rule 4). The storing feature (F-018, F-024) writes `driveId` and `driveItemId` together; F-007 writes no Document record.
- **Consequences:** F-005's schema-equality test (T-CM-01) and contract test are updated in the same task. The real Dataverse solution feature (DEC-F005-02) adds the column. The class is `general`, like the other pointer fields (F-005 Decision on the Document table).
- **Reversal:** revert the merge; the field is optional, so no stored record depends on it in this build.
- **Sources:** F-005 data model (`867e12f0f8bb`); spec feedback 1 (`4eed2a8383b2`); API contract standard 2.4.0 (`48086e869ec3`).
