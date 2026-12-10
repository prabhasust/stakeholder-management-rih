# CR-F025-03 — Stakeholder register (F-014): relationship status on the list and the pages

**Status**: Proposed (G3). **Owning feature**: F-014 (merged; owner: product owner). **Needed by**: FR-017, FR-018,
F-014 A-03 ("Until F-025 adds relationship status … the status chip and filter use the record's own status"); research
R-14. Decision: DEC-F025-03.

## Part A — `listStakeholders` (contract `register-bff.openapi.yaml` 1.1.0 → 1.2.0, additive)

- New optional query `relationshipStatus`: `strong` | `steady` | `cooling` | `at-risk` | `not-assessed`.
  - For a column-profile holder: the ids matching it are worked out by F-025's `relationship-status.ts` over the people
    and organisations the door already reads (at most 1,000), then paged as today.
  - For a caller without the profile: 400 naming `relationshipStatus` (as F-006 refuses a filter on a hidden field).
- `StakeholderCard` gains `relationshipStatus` (`strong` … `not-assessed`, or null when masked) and `maskedFields`
  (array; names `relationshipStatus` when masked). `additionalProperties: false` kept.
- The existing `status` query (record status) stays, unchanged, for compatibility; the web stops offering it (FR-018).
- `services/bff/src/api/register-doors.ts` `listStakeholdersDoor` and `register/stakeholder-cards.ts` `cardsOf` call
  `relationshipStatusesOf(reader, user, stakeholderIds)`; for a non-holder it returns masked without reading.
- Store-call budget of `listStakeholders` rises by at most 10 (assessment pages) with the filter, 1 to 3 without
  (assessments `whereIn` the page's ids); F-014's budget test is updated (CR-F014-10's list).

## Part B — person and organisation pages (web)

- `apps/web/src/features/register/PersonRecordPage.tsx` and `OrganisationRecordPage.tsx` draw F-025's parts from
  `apps/web/src/features/relationships/` (registered parts, no F-014 view change):
  - the relationship status pill on the roles line, far right (`design/design-system.md` §12.1);
  - for an organisation, the header facts: relationship owner, relationship status, last interaction (design reference
    §5 without "Priority", Q3);
  - in the Summary tab: "Latest assessment", the trend, "Assessment history", and the "Record an assessment" action.
- `RegisterBadges.tsx` `StakeholderStatus` and `StakeholderCards.tsx` show the relationship status chip in place of the
  record status chip; the list's filter offers the relationship statuses to holders and nothing to non-holders.

## Part C — F-014 tests that assert no assessment

`tests/system/register-person-page.test.ts:57-60` and `tests/e2e/register-list-and-pages.spec.ts:109-121` (**Observed**:
they assert there is no assessment section) change to assert F-025's sections, taking expected values from the
relationship answer key (P10).

## Tests

TS-20 (list chips and filter per user), TS-21 (pages), F-014's contract and budget tests for the additive fields.
