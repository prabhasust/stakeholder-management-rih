# CR-F021-01 — Record store (F-005: CON-08, records mock, canonical schema) for commitments

**Status**: Proposed (G3); decision DEC-F021-02 (architect as F-005 owner, under WVR-001). Part F is **conditional on
DEC-F021-01** and is not built until that decision is recorded. **Owning feature**: F-005 (merged). Contract version:
CON-08 port minor +1. Mock SPEC: RS-12 amended, RS-22 added, and RS-23 added (part F only).

| Part | Change | Why (F-021 id) | Files (F-005's; **Observed** today) |
|---|---|---|---|
| A | New optional fields on `commitment` (**Additive**). See "Part A fields" below | FR-008, FR-009, FR-011, FR-014; ADR-F021-03, ADR-F021-06 | `packages/canonical-model/schemas/commitment.schema.json` (today: 7 fields, lines 10-18); `types.ts` (commitment type near :494); `connectors/record-store/mapping.ts`; `mocks/record-store/record-rules.ts`; `record-store-webapi.openapi.yaml` |
| B | `status`: free text up to 50 characters becomes the enum `open` \| `in-progress` \| `done` \| `cancelled`. `x-required-on-create` gains `dueDate` and `status` (A-01). The mock refuses an off-list status or a missing one on create (RS-07 style, 400 naming the column) | FR-001, FR-007; Q2, Q3 | `commitment.schema.json:9,16`; mock `record-rules.ts` |
| C | New table `srih_commitmenthistory` (canonical `commitment-history`; ADR-F021-02). Schema `commitment-history.schema.json`: `commitment`, `field`, `fromValue`, `toValue`, `closureNote` (class sensitive), `actedBy`, `actedOn`. Scope rule `child-of:commitment` (RS-02); `table-rules.ts` entry. Mock rule **RS-22**: rows are created and read only, and every change, archive and delete is refused for every persona. This is RS-21's wording applied to this table. `applyChangeSet` accepts the table | FR-023, FR-029 | new schema file; `packages/canonical-model/table-rules.ts` (commitment at :36); `mapping.ts`; mock `record-rules.ts`, `SPEC.md` |
| D | RS-12 amended. A restore is also accepted on `srih_commitment` with `srih_removal` set. `restoreRecord` accepts `commitment`. `restoreBody` sets `{state: "active", removal: null}` for commitment as it does for interaction (today only interaction: `mapping.ts:400-401`). Every other restore is still refused | FR-011; ADR-F021-06 | `port.ts:235-236`; `mapping.ts:400-401`; connector; mock |
| E | `listRelated(ctx, "commitment", id, "consulted" \| "informed")` returns the target person ids as the user. `associate` and `disassociate` already accept these relationships (`port.ts:224`, `mapping.ts:418-419`). `listRelated` is documented today for interactions only (`port.ts:232`) | FR-006, FR-023; ADR-F021-05 | `port.ts`, connector, mock `operations.ts` |
| F | **Conditional on DEC-F021-01 (option A).** Mock rule **RS-23**: a new fixed persona `MOCK-RECORDS-REMINDER-CHECK-PERSONA`, with a run-bound token accepted in simulated mode only, built like RS-18 and RS-19 (`SPEC.md:40,43`). It may read, and never write, the listed fields described below. Any other table, field or write is refused | FR-016; ADR-F021-04 | mock `server.ts`, `record-rules.ts`, `SPEC.md`; CON-08 call context |

**Part A fields**, all class general:

| Field | Type | Set when |
|---|---|---|
| `removal` | `archived` \| `soft-deleted` \| null; store `srih_removal` | Written together with `state` |
| `dueDateSetOn` | date | At create and on each due-date change; written by the backend only |
| `closedBy` | uuid, class general-personal | When the status becomes `done` or `cancelled`; emptied on reopen |
| `closedOn` | date-time | With `closedBy` |

**Part F, what the persona may read** (DEC-F021-01 option A, narrowed): the commitment fields of ADR-F021-04 as a
two-step read, with `title` returned only for a `general` commitment (any other title read is refused), the `informed` relationship, the setting
row `commitment.reminders`, and the persons' `hubUser` for informed targets.

**Rule ids.** RS-20 is already used twice in `mocks/record-store/SPEC.md`: F-023's rating rule (:41) and F-016's draft
rule (:45) (**Observed**). F-021 takes the next free ids, RS-22 and RS-23, and does not fix the duplicate. Fixing it is
a decision for the F-005 owner, like the RS-14 clash at :54.

**Tests** (in F-021's tasks; F-005's suites must still pass):
- TS-05: each new field, the history rules (RS-22), restore on commitment, and `listRelated` for consulted and
  informed.
- TS-33: the contract test and the five fault tests per new operation and option.
- TS-13: restore through the doors.
- TS-18: part F, only after DEC-F021-01.
- TS-38: the earlier suites.

**Sandbox** (a person):
- the Dataverse column and relationship names;
- a role with create and read only on `srih_commitmenthistory` (OI-F021-03);
- the reminder-check service role (OI-F021-04).

**Rollback**: revert with F-021. Parts A, C, D, E and F are additive. Part B's enum covers every status the regenerated
pack holds. Revert it together with the pack (CR-F021-10), because the earlier pack stored `overdue`.
