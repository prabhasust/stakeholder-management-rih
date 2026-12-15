# Ring-fencing and residency assessment (D14): Administration (F-034)

**Needs input** (compliance owner, security lead). A draft. The spec flags these surfaces as places a record can be seen (governance flags). Each one below is named, with its role rule, scope and sensitivity behaviour, and the test that checks it.

## 1. Surfaces

| Surface (`ring-fencing-surfaces.ts` id, CR-11) | What it shows | Role rule | Scope and sensitivity | Test |
|---|---|---|---|---|
| `admin-reference-lists` | Reference values (hub-wide, general) through F-014's doors | Read: any hub role (active values); full list with retired values and change: hub administrator (CR-13) | All rows are hub-wide and general (DEC-F005-01); no business record | T-AREF-01, T-AREF-08, T-AACC-01 |
| `admin-settings` | Non-access settings | List and change: hub administrator; read one: any hub role | General; access settings never shown (FR-013) | T-ASET-01, T-AACC-04 |
| `admin-usage` | Whole-hub weekly counts | Hub administrator only (class `totals`) | Counts span **every scope and sensitivity**, but no record, id, name or split is returned | T-AUSE-04, T-AACC-03 |
| `admin-success-measures` | Six measures; whole-hub counts and manual results | Hub administrator only | As above | T-AMEA-01, T-AACC-03 |
| `access-report-page` | F-008's access report (security class) | Compliance reviewer only, decided by F-008's door | F-034 holds nothing; F-008's rules apply | T-AREP-01, T-AREP-04 |

**Existing surfaces that change** (they stay under their own surface ids):

| Surface | Change | Rule | Test |
|---|---|---|---|
| Register list (F-014) | `retiredRolesSeen` on the reply | Only from people, links and interactions the user may open | T-AREF-12 |
| Record views (F-013) | `referenceNames` | Only for a field asked for and not masked | T-AREF-03 |
| Security events | `admin.action` for admin changes | Hub-wide, general; no value | T-ALOG-01 |

## 2. Why whole-hub totals reveal no record (FR-020)

- **Count-only queries.** Each figure is one `$count` over a whole table or one status, with no filter on scope, sensitivity, organisation or person. The reply is a number, and no row or id leaves the store (CON-08 `countRecords`).
- **The administrator cannot ask for a split.** The doors take no filter other than the week.
- **Precedent:** F-006's impact preview shows the administrator four whole-hub totals for the same reason (DEC-F006-12).
- **Residual risk R-34-01:** a small count (for example "1 confirmation this week") tells the administrator that one capture item, possibly restricted, was confirmed. It does not reveal which, about whom, or its content. **Open:** the compliance owner accepts or refuses this. If refused, the option is to show counts below a threshold as "fewer than N", which would be a spec change.

## 3. Fail closed

- **Missing or unreadable access settings:** every business request is refused (F-006 FR-028), and so is every admin door and the reference-list door, **for the repair group too**. The group keeps only F-006's repair route. The spec's edge case (lists and settings open to read) is not met, because it would widen an access rule (T-ASET-11).
- **An unknown table or kind** has no class, so it is refused (`kind-classes.ts`). `srih_weeklyactivity` is unclassed on purpose.

## 4. Residency (P9)

| Component | Where | Australia? |
|---|---|---|
| Admin area and access-report page | The user's device, served by `apps/web` (workstation now; UST Azure Australian region when F-011 hosts it) | Yes |
| F-034 doors, settings catalogue, totals counter | `services/bff`, same as above | Yes |
| New tables `srih_interactiontype`, `srih_ratingvalue`, `srih_measureresult`, `srih_weeklyactivity`; log columns | SYS-006 Dataverse, Australia geography (sandbox by a person; never live in this build) | Yes |
| Records mock, simulated elevation store | Loopback on the workstation or CI runner | Yes |
| Migration script | `prepare` and `archive`: run by a person against the sandbox from an Australian workstation. `check`: run where the backend holds the service identity, never from a workstation; the credential is copied nowhere (G3 item 4) | Yes (a person confirms) |

No new region, service, SaaS product or model. No data leaves the hub.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/034-administration/spec.md` | G2-approved | `b3e4a85065f0` |
| `tests/security/ring-fencing-surfaces.ts` (observed only) | merged | `51da56668bbe` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
