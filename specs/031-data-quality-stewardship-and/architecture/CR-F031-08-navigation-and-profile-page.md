# CR-F031-08 — F-010 navigation and F-018 profile page

**Status**: Proposed; approver the product owner (DEC-F031-08). **Owner features**: F-010, F-018 (merged). Additive.

## Part A — navigation (F-010)

`packages/navigation-catalogue/navigation-catalogue.ts`: the existing item `{ groupKey: "care", itemKey:
"data-quality", title: "Data quality", path: "/data-quality", built: false }` (**Observed**, line 98) becomes
`built: true`. Its role list stays as F-010 set it (SRIH Data Steward, SRIH S&E Lead). A page `digest` at `/digest`,
reached from the profile page and the notice link, not from the navigation (the shell's catalogue gains a page entry
like `PROFILE_PAGE`, `{ pageKey: "digest", title: "Your weekly digest", path: "/digest" }`).

## Part B — profile page (F-018)

`apps/web/src/features/capture/ProfilePage.tsx` renders F-031's `DigestChoiceCard`
(`apps/web/src/features/digest/DigestChoiceCard.tsx`) after the existing cards. The card is shown only to a user with a
business role (the door answers 403 otherwise and the card is left out). F-018's cards are unchanged.

**Evidence**: TS-19, TS-35.
