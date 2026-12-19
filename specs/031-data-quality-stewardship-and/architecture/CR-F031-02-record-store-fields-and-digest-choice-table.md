# CR-F031-02 — F-005 record store: steward on issue and position, three dates, the digest choice table

**Status**: Proposed; approver the architect as F-005 owner (WVR-001) (DEC-F031-02). **Owner feature**: F-005 (merged).
**ADRs**: ADR-F031-01, ADR-F031-02, ADR-F031-05. All parts additive and optional; no existing field changes meaning.

| Part | Change | Files |
|---|---|---|
| A | `steward` (uuid, `general-personal`) on `issue.schema.json` and `position.schema.json`; mock columns `_srih_steward_value` | `packages/canonical-model/schemas/`, `connectors/record-store/mapping.ts`, `mocks/record-store/columns.ts` |
| B | `confirmedOn` (date-time, `general`, `readOnly` to user writes except the confirm paths, see CR-F031-06) on `interaction.schema.json`; `lastRecertifiedOn` (date-time) on `person.schema.json` (`general-personal`), `organisation.schema.json` and `position.schema.json` (`general`) | same |
| C | New table `srih_digestchoice`, canonical `digest-choice.schema.json`: `user` (`x-owner-column`), `channel` (`teams` \| `email`), `day` (weekday), common columns, `x-scope-rule: no-parent`; mock RS-21 applies through the owner column | `packages/canonical-model/schemas/digest-choice.schema.json`, mapping, mock tables |
| D | Mock audited columns gain `steward`, `nextReviewDate`, `lastRecertifiedOn` (person, organisation, issue, position) and `personStatus` (person), so the history records who, when, earlier and new (NFR-DAT-01) | `mocks/record-store/` `AUDITED_COLUMNS` |
| E | Seed form: the seed may plant `modifiedon`, `confirmedOn`, `lastRecertifiedOn` relative to T (rebased like other dates; **Observed** for `modifiedon` at `store.ts` line 232) | `mocks/record-store/store.ts` `rebaseDates` list |

**Real store**: the same columns and table in the Dataverse solution (DEC-F005-02's carrier); column audit on for part
D's columns. **Rollback**: the fields are optional; reverting removes them and the pack is regenerated.

**Evidence**: TS-02 (schema and mapping round trip), TS-09 (recertify writes both fields in one write), TS-22
(confirmedOn set on every confirm path), TS-33 (choice owner-only).
