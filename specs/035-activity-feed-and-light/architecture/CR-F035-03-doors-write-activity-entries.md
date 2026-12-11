# CR-F035-03 — Writers: F-014, F-016, F-018 and F-021 doors add an activity entry to their change set

- **Raised by** the F-035 plan session (agent), 10 Dec 2026. Owners: product owner (F-014, F-016, F-018, F-021 owner).
- **What changes** (ADR-F035-02; research R-02, R-03): each door below calls
  `services/bff/src/activity/activity-writes.ts` `activityWriteOf(change)` (new, F-035) and adds the write it returns (or
  none) to the change set it already sends. No door's reply, refusal or contract changes.

| Part | Door (operation) | File | Entry |
|---|---|---|---|
| A | `createPerson`, `createOrganisation` | `services/bff/src/api/register-write-doors.ts` | `created` |
| A | `updatePerson`, `updateOrganisation` | same | `details-updated` (field names, not `opinion`); `moved-organisation` when `organisation` changes |
| A | `archiveStakeholder` | same | `archived` |
| B | `changePrimaryOwner`, `addSecondaryOwner`, `endSecondaryOwner` | `api/register-owner-doors.ts` | `owner-added` / `owner-removed` with `ownerRole` (a primary change gives one removed and one added) |
| C | `confirmInteraction`; capture confirmation | `interactions/confirmed-write.ts` `confirmedInteractionWrites` (shared by `api/interaction-write-doors.ts` and `capture/confirm-capture.ts`) | `interaction-confirmed` per linked person and per distinct current organisation; when interaction writes plus entries pass 60, the entries go in separate sets of 2 to 60 written first (a lone leftover entry is carried by moving one from the previous set) and the interaction's set last; each set retried on its own, ids fixed by the change (no call time), so a second door call writes none twice (R-03, OI-F035-11) |
| D | `removeCommitment` with kind `archived` | `api/commitment-write-doors.ts` | `archived` (a soft delete writes none: the record leaves every feed, FR-009) |

- **Not changed:** F-021's create, status, due-date and owner doors (their `commitment-history` rows are read as they
  are); restore doors (no FR-003 kind). Issue writes do not exist today (the generic doors are read-only, **Observed**
  `api/record-doors.ts`); F-022 calls `activityWriteOf` when it builds them (OI-F035-07).
- **Why:** FR-003; P3 (one writer module for every door).
- **Impact:** tests — each door's existing suite runs unchanged and a new assertion checks the entry (TS-14); store calls
  per write + 1 write in the same change set (an interaction over 60 writes: + 1 or 2 more change sets); risk — low: a
  failed change set saves neither the change nor a visible entry (hidden entries of a large interaction stay hidden; a second door call derives the same entry ids, from the record, change kind, revision the change creates or capture id, `related` and `person`, and writes none again).
- **Gates to re-approve:** none for the owning features if their tests pass unchanged.
- **Decision:** pending (product owner), DEC-F035-02.
