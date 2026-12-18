# ADR-F027-05: Organisation names and "Me" come from the hub's own reads as the viewer

**Ready for review (G3).** **Status:** Proposed (most restrictive). **Owner:** architect; compliance owner. **Date:**
2026-12-09. **Source:** FR-005, FR-012, FR-042; Q1 option A; SYS-008 `data_classes: ["general", "sensitive"]`; DC v2.4.0
handling table ("`public`, `general`: sent to a connector target if the catalogue allows"); canonical
`responsiblePerson` classed `general-personal` (**Observed** `common.schema.json:15`); F-002 `filterDataClasses` exact
match (**Observed** `data-class-filter.ts:17`); DEC-F027-05; SCH-03.

**Context.** Key relationships need organisation names (`public`), and the owner filter "Me" needs each record's
responsible person (`general-personal`). SYS-008 is approved for `general` and `sensitive` only, and the shared filter
matches classes exactly.

**Decision.** Report rows carry ids, counts, dates, types, statuses, titles and subjects only — every column `general`.
The hub reads organisation, role and topic names with F-006's `listRecords` as the viewer (`report-names.ts`), and for
`owner=me` reads the ids of the viewer's own interactions, commitments and risks as the viewer (`owner-filter.ts`, up to
10,000 per kind). The seed keeps `responsiblePersonId` as a seed-only access field for the mock's copy of the rules; it is
never returned over the vendor interface. The spec is changed to match (SCH-03).

**Consequences.** No name and no person identifier reaches SYS-008. Names shown are current, not as of the last refresh.
A few more record-store reads per view (batched). An organisation the viewer cannot read is dropped (hidden = unknown).

**Alternatives.** Treat `public` as within `general` (refused: the catalogue lists classes exactly; a reading for the
compliance owner, not this plan); carry owner ids in the dataset (refused: `general-personal`, Q1 option A).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `14193be7f1d5` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `packages/canonical-model/schemas/common.schema.json`, `connectors/shared/data-class-filter.ts` | F-005, F-002 | not hashed (read for names) |
