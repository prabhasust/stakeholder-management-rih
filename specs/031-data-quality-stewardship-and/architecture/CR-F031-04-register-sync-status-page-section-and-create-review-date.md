# CR-F031-04 — F-014 register: status from the directory, the data quality section, a review date at create

**Status**: Proposed; approvers the architect (part A, with the security lead) and the product owner (parts B, C)
(DEC-F031-04). **Owner feature**: F-014 (merged). Answers spec OI-07: the sync's own write needs this CR.

## Part A — internal-people sync writes `personStatus` (ADR-F031-06)

- `connectors/record-store/port.ts` `InternalPersonFields` gains `personStatus?: "active" | "moved" | "left"`.
- `services/bff/src/directory-access/internal-people-sync.ts` takes the pick-up's `{ previous, next, changes }`
  (CR-F031-05), derives one event per account (`contracts/internal-person-status.md` IPST-02) and adds `personStatus`
  only on an event; a leaver is written (status only).
- `internal-people-sync.md` IPS-03 and mock rule **RS-18** allow `personStatus` on a row with `personType = internal`.
  Nothing else widens. `data-model.md` §2's "An account that leaves is not changed here (F-031)" is replaced by a
  pointer to IPST.
- Users are still refused every change to an internal person (`directory_owned`; FR-023, SC-007 unchanged).

## Part B — record page section

`PersonRecordPage.tsx` and `OrganisationRecordPage.tsx` place F-031's shared `RecordDataQualitySection`
(`apps/web/src/shared/data-quality/`), which calls `getRecordDataQuality`. No F-014 door or view changes.

## Part C — next review date at create (FR-004)

`createPerson` and `createOrganisation` (external) set `nextReviewDate` to today plus the setting's months when the
request has none, through `packages/data-quality-rules` `nextReviewDateFrom` and the setting read as the user. A
setting that cannot be read leaves the date empty and the record shows "No review date" (no guessed value, A-10); the
create still succeeds. F-022 does the same for positions (hand-off).

**Evidence**: TS-12, TS-13 (part A), TS-19 (part B), TS-08 (part C).
