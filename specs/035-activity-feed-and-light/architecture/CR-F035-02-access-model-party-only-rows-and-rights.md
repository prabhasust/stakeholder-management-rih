# CR-F035-02 — Access model (F-006): party-only rows, rights on the four tables, surfaces and probe

- **Raised by** the F-035 plan session (agent), 10 Dec 2026. Owner: product owner as F-006 owner; security lead consulted.
- **What changes:**
  - **A. Party-only rule** (ADR-F035-03): `packages/access-model/visibility.ts` reads `x-party-columns` (a list) as well
    as `x-owner-column` (the one-column case, unchanged). `decideAction` step 2 becomes "a row of a party-only table on
    which the caller is not a party is answered as not found". `RecordFacts` (`decide-action.ts:10-39`) gains
    `parties?: readonly string[]`; `factsOf` (`record-facts.ts:45-70`) fills it from the row. Every existing owner-only
    table behaves exactly as before (TS-08 runs F-006's and F-018's owner-only tests unchanged).
  - **B. Rights**: `kind-classes.ts` puts the four tables in class `business` (a table with no class is granted nothing,
    **Observed** `kind-classes.ts:16-17`). In `role-rights.ts`: every role that may `view` business records may `create`
    rows in `follow`, `mention`, `noted-mark` and `activity` (condition `party-is-caller` for the first three; for
    `activity`, `actor-is-caller`: a user can never write an entry naming someone else or no one. In this build an
    entry with no actor (a system entry) exists only in the pack; "overdue" is worked out and never written) and `edit` `follow` and
    `noted-mark` rows on which it is a party (condition `party-is-caller`); **no role** may `edit` or `delete` an
    `activity` or `mention` row, or `delete` any of the four. No update right on the record is needed to follow, mention
    or mark (spec P-02). Mirror in `mocks/record-store/role-rights-copy.ts`.
  - **C. Surfaces**: `tests/security/ring-fencing-surfaces.ts` `builtBy` gains `"F-035"` and a list `ACTIVITY_SURFACES`
    (the seven surfaces of `ring-fencing-residency.md`); `LATER_SURFACES_RULE`'s "activity feed" note points to it.
  - **D. Generic doors**: `services/bff/src/records/record-door-fields.ts` does not list the four tables, so F-013's generic
    doors refuse them (asserted by TS-08).
  - **E. Probe**: `mocks/ring-fence-probe/door-registry.ts` `RECORD_DOORS` gains `activity-feed`, `activity-record`,
    `activity-following`, `activity-social`, `activity-colleagues`, each with a case in `askRecordDoor`.
- **Why:** FR-008, FR-012 to FR-020, FR-023; P3 (one rule), P7.
- **Impact:** design — one shared rule widened, additive in behaviour; tests — F-006 decision cases for every role on the
  four tables (TS-08); risk — medium (shared access rule): mitigated by running every existing owner-only test unchanged.
- **Gates to re-approve:** none for F-006 if the existing tests pass unchanged; otherwise this CR stops at G5.
- **Decision:** pending (product owner as F-006 owner; security lead), DEC-F035-01.
