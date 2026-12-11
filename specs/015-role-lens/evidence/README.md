# F-015 pictures for P21 (T028, TS-21)

Taken by `npm run test:e2e:shots-role-lens` from the system started by the Playwright config, simulated mode, synthetic data. Each name ends in `-1440` (1440 x 900 window, whole page) or `-390` (390 x 844). Light unless the name says dark or contrast.

Evidence: **Observed** (the spec ran, 14 of 14 passed). Looked at by eye: `person-one-role` at both sizes, `form-suggestions-light` at both sizes and `confirm-refused-1440`. The other pictures were taken but **not reviewed** by eye.

| Picture | State (contracts/role-lens-ui.md section 6) |
|---|---|
| person-all-contexts, organisation-all-contexts | All contexts |
| person-one-role, organisation-one-role | one external role chosen |
| person-pair | an internal and an external role |
| person-one-role-dark, person-one-role-contrast | one role chosen, dark and contrast |
| person-empty | W-08 (a role pair no record has) |
| person-loading, person-busy | loading; the hub is busy (W-10, a 503 was injected for the lensed read) |
| removed-all-contexts, removed-one-role | removed list |
| focus-pill-1440 | keyboard focus on a pill |
| form-suggestions-light, form-suggestions-dark | draft form: four suggested people, each with the "AI suggested" mark and Confirm |
| form-role-null | draft form: a suggested person with no role (plain row, no mark) |
| form-save-stopped | W-19: save stopped with undecided suggestions |
| form-suggestions-failed, form-more-waiting | W-18 (503 on the load, Save off) and W-21 (more waiting) |
| confirm-refused | W-20: Confirm refused for a missing role |
| focus-confirm-1440 | keyboard focus on Confirm |

## Side by side with design section 12.1 (Observed on person-one-role only)

- Same as 12.1: the lens sits under the header card and above the tabs; a chosen pill is a tick and its words; the summary line and the "records where anyone held the chosen role" note sit above the tabs; the tiles carry "with the chosen role" (W-12).
- Same at 390: the pills wrap onto lines and none is cut off; no sideways scroll (also asserted by `role-lens-a11y.spec.ts`).
- **Difference 1, recorded not fixed:** with a role chosen the **Documents** list on the page still shows a document. Documents are served by F-024's `listRecordDocuments`, which takes no lens yet (the open decision for a person in `implementation-notes.md`, `LENS_PENDING_DOORS`).
- **Difference 2, recorded not fixed:** the "Roles across linked records" chips above the lens still show the All contexts counts. That is F-014's own summary (not a list of records); `contracts/role-lens-ui.md` section 4 has no row for it. For the person to confirm.

## Form pictures (Observed on form-suggestions-light and confirm-refused)

- A suggested row is the role select, the "AI suggested" pill (icon and words), then Confirm, Add another role and Remove. At 390 the pill and buttons wrap under the select; nothing is cut off.
- The confirm-refused picture is the draft's detail page with W-20 under the actions. It lists one person only: suggested people are not links until the draft is saved.

The owner's acceptance (SC-007) is theirs, before G5; it is not recorded here.
