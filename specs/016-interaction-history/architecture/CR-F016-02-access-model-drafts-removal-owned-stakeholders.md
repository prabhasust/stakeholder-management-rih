# CR-F016-02 — Access model (F-006): drafts, removal rights, owned stakeholders, topics, the types setting

**Status**: Proposed; decision DEC-F016-02 (product owner as F-006 owner, security lead). All parts are additive to
F-006's one rights matrix and decision; no existing grant is weakened.

| Part | Change | Why |
|---|---|---|
| A | **Draft rule** in `decideAction` and the read steps: an `interaction` with `status = draft` is decided for any action only when `responsiblePerson` is the user, for every role; otherwise it is answered as not openable (404, not counted). A `link` whose `artefact` is an interaction the user may not open is dropped with it (`access-reads.listRecords` second check reads the artefacts `whereIn`, ≤ 100). `access-reads` sends `draftOwner` on every `interaction` list and search | FR-007, FR-019, FR-020; ADR-F016-04 |
| B | **Removal rights**: `delete` on table `interaction` takes a grant condition `soft-delete` (held by `se_lead`, in scope) or `archive` (held by `data_steward`, in scope); restore is decided as `delete` with the condition equal to the record's `removal`; a draft only for its owner (part A). Other tables keep the condition-free `delete` grant | FR-035; ADR-F016-05 |
| C | **Owned stakeholders** (Q6, pending the product owner, OI-F016-04): `edit` on `interaction` for `relationship_owner` with condition `owned-stakeholder-link` — the user is `responsiblePerson` of a person linked to the interaction or of that person's organisation record. Facts read as the user before the decision | FR-014 |
| D | `access-changes.associate` / `disassociate` decided as `edit` on the interaction, change logged first | FR-027 |
| E | Setting `interaction.types` registered with its validator (JSON array, ≤ 40 entries, unique codes, a code never removed once an interaction holds it, names ≤ 60), written by `hub_administrator` only through the existing setting-change door | FR-026; ADR-F016-03 |
| F | `tests/security/ring-fencing-surfaces.ts` `builtBy` union gains `"F-016"`; the access probe `RECORD_DOORS` gains the six F-016 read doors (`mocks/ring-fence-probe/door-registry.ts`) | FR-011; G2 condition 1 |

**Tests**: unit over every role × action × (draft own / draft other / confirmed) × removal kind (TS-07, TS-24, TS-25);
the Relationship Owner cases of Story 3 sc. 12 (TS-14); no F-016 source file names a role (import and text scan, TS-25).

**Rollback**: revert with F-016; no stored data depends on it.
