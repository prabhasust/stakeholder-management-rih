# CR-F031-03 — F-006 access model: a `recertify` grant condition for the data steward

**Status**: Proposed; approvers the product owner as F-006 owner and the security lead (DEC-F031-03). **Owner
feature**: F-006 (merged). Additive.

## Change

- `packages/access-model/role-rights.ts`: `GrantCondition` gains `"recertify"`; `ROLE_RIGHTS.data_steward.approve`
  gains `on("business", "recertify")`. No other role holds it.
- Meaning: on `approve`, condition `recertify` allows recertifying an external person, organisation or position the
  user may also `edit`; it never applies to an internal person (`directory_owned` refuses first, CR-F014-04). It is
  also the test for "may be named steward" (FR-002: "holds SRIH Data Steward").
- Same pattern as CR-F014-06's `unverified-stakeholder` (**Observed**). No role name is tested in F-031 code.

## Not changed

`Action` list, every other role's grants, `ONLY_CONDITION_ON`. Assigning a steward and opening the Data quality page use
the existing `edit` grant with condition `any` (held by `se_lead` and `data_steward`, **Observed**), as F-014's
`mayChangePrimaryOwner`.

## Mock copy

`mocks/record-store/role-rights-copy.ts` mirrors the grant (early warning only).

**Evidence**: TS-07 (assign refused to every role without `edit any`), TS-10 (recertify refused to every other role,
the S&E lead included), TS-38 (rights matrix test lists the grant once).
