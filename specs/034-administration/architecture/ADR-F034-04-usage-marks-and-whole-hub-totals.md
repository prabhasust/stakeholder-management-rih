# ADR-F034-04: Weekly usage marks and whole-hub totals (CR-01, CR-04, CR-09, CR-10)

**Status:** Proposed (G3). **Owners:** architect; security lead and compliance owner for the privacy parts (D12). **Date:** 2026-12-08.

## Context

FR-019 to FR-022 and FR-025 ask for:
- weekly whole-hub figures: "N of M pilot users active", captures, confirmations, AI suggestions by action;
- the Commitments percentage.

They also say:
- keep no more about a person than the count needs;
- the hub administrator, who has no business rights, sees totals only;
- a new record kind for totals goes into F-006's access decision by a change request.

**Observed:**
- Nothing records that a user opened the hub (the BFF sign-in log goes to standard output only).
- Who held a business role in a past week is not kept.
- CON-08 already has a count-only service-identity operation (`countRecords`, `$count` only), used by F-006's administrator-only impact preview.

## Decision

1. **New table `srih_weeklyactivity`** (CR-04): one row per week, user (directory object id) and mark kind, `held-business-role` or `opened`.
   - **Create only, by the backend service identity** (P6; plan feedback 1, B6). The row id is derived from the three values; a duplicate create is ignored; nothing is updated or deleted.
     - `held-business-role` then `opened` on a successful `GET /api/me` by a business-role holder (CR-10);
     - `held-business-role` after each directory pick-up, through F-009's existing hook (CR-09).
   - It is in no access class, so every user token is refused (fail closed).
2. **New access class `totals`** (CR-01, the spec's CR-01), with the virtual kind `hub-totals`. Only the hub administrator may view it.
3. **How the usage and measures doors work:**
   - they decide `view` on `hub-totals` as the signed-in user;
   - then they count as the service identity with `countRecords(…, CountQuery)` (CR-04), which returns a number only;
   - they reply with totals.
4. **Week and time zone:** a week is Monday to Monday, Canberra time.
5. **One clock rule for test data** (CR-14; `data-model.md` §5.1a): the usage seed moves by whole weeks, and the mock keeps seeded `createdon` and `modifiedon`, so the answer key's weeks hold on any start day.

## Consequences

- **P6 holds:** the service identity's uses are listed and count-only, and a business record is never read by it.
- **What the administrator sees:** no person, record or id. The per-user rows never leave the store.
- **What the table holds:** monitoring of staff use, at the smallest grain the measure needs. The privacy assessment (D12) covers it. **Retention is open** (DEC-F034-07, compliance owner, before any sandbox run). Simulated mode deletes nothing, and the plan does not claim a retention rule is met.
- **Undercount risk:** a failed mark is a diagnostic, and sign-in is never blocked (P11). The usage report can undercount if the store is down when a user opens the hub. This is stated on the D05 plan.
- **Writer:** a listener after F-009's pick-up writes usage marks (CR-09, F-009's code owner); the pick-up itself is unchanged.

## Alternatives considered

- **Derive from F-006's access log.** Security-class, one reader, not written when the hub opens, and using it would repurpose an audit record.
- **SYS-011 sign-in events through F-008.** A security feed used for usage, and no `signin` event is sent today.
- **Count only users seen opening.** M would miss pilot users who never open, which is the point of "N of M".
- **Keep per-user open times.** More than the weekly count needs (FR-022).

## Sources

Spec FR-019 to FR-022, FR-025, CR-01 (G2 `b3e4a85065f0`); `connectors/record-store/record-store-connector.ts:657-673`, `services/bff/src/logging/auth-log.ts`, `packages/access-model/role-rights.ts:85-92` (Observed); constitution 1.4.0 P6.

Ready for review
