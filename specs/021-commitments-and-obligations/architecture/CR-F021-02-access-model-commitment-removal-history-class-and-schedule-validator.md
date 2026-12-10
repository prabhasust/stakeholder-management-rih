# CR-F021-02 — Access model (F-006): commitment removal kinds, the history table's class, the schedule validator, registries

**Status**: Proposed (G3); decision DEC-F021-03 (product owner as F-006 owner; security lead consulted). **Owning
feature**: F-006 (merged). No new role, grant or problem kind.

| Part | Change | Why (F-021 id) | Files (**Observed**) |
|---|---|---|---|
| A | `removalAllowed` decides `srih_commitment` as it decides `srih_interaction`: the kind asked must match the grant (`soft-delete` for `se_lead`, `archive` for `data_steward`), and a restore is the right of the kind that removed it. Today any table other than interactions "is not asked about the kind" and passes (`decide-action.ts:116-124`, `INTERACTION_TABLE` check at :121). `RecordFacts` already carries `removal` and `removalKind` (:122) | FR-011; ADR-F021-06 | `packages/access-model/decide-action.ts`; `services/bff/src/access/access-changes.ts` (`archiveRecord` asks `removalKind`) |
| B | Table class `srih_commitmenthistory: "business"` beside `srih_commitment: "business"` (`kind-classes.ts:15`). A table with no class grants nothing (P7), so without this row the history could not be read | FR-023, FR-029; ADR-F021-02 | `packages/access-model/kind-classes.ts` |
| C | A validator for the setting key `commitment.reminders` on the existing setting-change door. It sits beside F-016's `interaction.types` row (`services/bff/src/api/access-settings-routes.ts:49-63`). The value must parse and meet `contracts/reminder-schedule.schema.json`; otherwise 400 naming `value` and nothing changes. The door's existing rule (hub administrator only) is unchanged | FR-013; ADR-F021-07 | `services/bff/src/api/access-settings-routes.ts` |
| D | Ring-fencing registries (see below) | FR-027, FR-035 | `tests/security/ring-fencing-surfaces.ts`; `mocks/ring-fence-probe/door-registry.ts` |

**Part D, the registries:**
- **`builtBy`**: the union gains `"F-021"` (`tests/security/ring-fencing-surfaces.ts:14`).
- **`COMMITMENT_SURFACES`**: a new list built like `RISK_SURFACES` and `INTERACTION_SURFACES`. Its surfaces:
  - list;
  - board;
  - page;
  - Home summary;
  - removed list;
  - person and organisation commitments lists;
  - timeline entries;
  - the reminder answer.
- **`RECORD_DOORS`**: the five read door ids `commitment-list`, `commitment-board`, `commitment-summary`,
  `commitment-removed` and `commitment-page` are added at F-043's extension point (`door-registry.ts:74-91`; the risk
  ids at :83-85; requests at :149-154).

**Tests**: TS-13 (part A, per role and kind); TS-27 (part B, history read as each seeded user); TS-17 (part C); TS-03
and TS-04 (part D); TS-38 (F-006's suites unchanged).

**Rollback**: revert with F-021. Part A only narrows a right on commitments that FR-011 never allowed. Parts B to D are
additive.
