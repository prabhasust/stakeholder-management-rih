# Ring-fencing and residency assessment (D14) — F-026 Accountability view

**Ready for review.** Drafted by the agent; the compliance owner decides (OI-F026-01), the security lead is consulted.

## Surfaces where a record can be seen

| Surface (CR-F026-04 id) | What it shows | Rule | Test |
|---|---|---|---|
| `accountability-list` | rows of issues, commitments, risks, grouped by owner; the list total | read as the user; second `view` check per row; totals over returned rows | TS-04, TS-06 |
| `accountability-board` | four columns, cards, column totals | same | TS-04, TS-09 |
| `accountability-board-table` | the board's items as rows, by column | same | TS-04, TS-09 |
| `accountability-owner-choices` | hub users who own a visible item | built from visible items only; no count | TS-08 |
| `accountability-stakeholder-filter` | the chosen person or organisation's name (`appliedFilters`); the picker's search (F-014 `searchStakeholders`, visible only) | read as the user; hidden = unknown, dropped, never named | TS-08 |
| `accountability-role-filter` | items with a link in a role | links read as the user | TS-07 |
| Direct links (a saved `/accountability?…` address) | as above | a hidden filter value dropped without naming it | TS-08 |

No search across hidden fields, export, notification, feed, report or AI source is added. The word "scope" is never
shown (FS 9.6).

## FS-ACC-03 (ring fence) and FS-ACC-04 (sensitivity)

- Network-scope and Retail-facing users see only their scope's items: `ACV-CANARY` and `ACV-HIDDEN-ONLY` (Retail-facing)
  are absent for Network testers, by every route (TS-04, canary sweep, access probe).
- Users without Ministerial – restricted clearance do not see `ACV-RESTRICTED` by any route (TS-04); users who may see
  it see the badge, and the read is logged (TS-12).
- Sensitivity unknown or unreadable is treated as most restrictive by F-006's read sequence (P7 fail closed); F-026 adds
  no rule of its own here.

## Residency

| Component | Location | In Australia? |
|---|---|---|
| Accountability screens | browser (web app, hosted by F-011) | Yes (local in this build) |
| Accountability doors and rules | backend-for-frontend (hosted by F-011) | Yes (local in this build) |
| CON-08 / records mock | SYS-006 Dataverse per the catalogue (Australia geography); loopback in this build | Yes |
| Pack, answer key, CI | as approved at F-001 | As approved |

Nothing new is stored, cached, logged with content or sent anywhere. Backend logs carry the operation, outcome and
request id only (as F-021's door logging).

## Decision needed

OI-F026-01: the compliance owner confirms that these surfaces meet FS-ACC-03 and FS-ACC-04, before G7 at the latest
(**Proposal**, as F-021's OI-F021-04). Until then the interim default is the same as F-021's and F-023's: built and tested
as above, not recorded as confirmed.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/026-accountability-view/spec.md` | G2-approved | `8278dd7878a7` |
| `governance/baseline/functional-spec.md` (FS section 4, FS-ACC-03, FS-ACC-04) | v1.5 | `40af607252ed` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `14193be7f1d5` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `tests/security/ring-fencing-surfaces.ts` | merged F-006 + F-021 | `5fd5f7684265` |
