# Ring-fencing and residency assessment — F-004 (D14)

**Status**: Draft for the compliance owner. Triggered by the spec flag "Adds a surface where a record can be
seen": the sign-in and error screens show the user's own identity, and the identity mock lists users and
groups.

## Surfaces

| Surface | What can be seen | Who | Ring-fence rule applied | Evidence |
|---|---|---|---|---|
| Web app signed-in page (`/api/me`) | The caller's own name, UPN, object identifier, group identifiers | The signed-in hub user only | No hub record is shown; no scope or sensitivity access is granted (F-006 adds them) | `bff-refusals.test.ts`; T-07 |
| Sign-in and refusal messages | Fixed plain-English text | Anyone reaching the app | No data | Component tests |
| Identity mock Graph listings | Seeded users, groups, members (synthetic) | CON-01 service identity only; user tokens get 403 | Seed `permittedViewers` copied (early warning, not evidence) | Mock contract tests |
| Identity mock status | Counts, versions, request IDs; no record values | Test runner with mock-control credential | — | Contract test |
| Backend log | Outcome, reason, request ID, object identifier | Operators; F-008 delivers to monitoring | `security` class; no name or email | `auth-log.test.ts` |

No search, report, export, notification, feed or AI source is added. F-004 changes no access rule and no
sensitivity setting (P7).

## Residency

| Component | Location now | Location when hosted | Status |
|---|---|---|---|
| Web app, backend, CON-01 | Developer workstation or CI runner (loopback) | UST Azure, Australian region (decision 6) | F-011 |
| Identity mock | Developer workstation or CI runner | Shared Australian mock host | F-011 (SIM-MCK-02) |
| Entra ID tenants (sandbox) | Not used in this build by the agent | Evo-Sim, Gov-Sim | Location to record: O-02/DG-10 |
| Logs | Standard output | Client monitoring tool | F-008 |

`python3 governance/scripts/check_residency.py`: passed with 0 region problems and 12 unrecorded locations
(Observed, this session). SYS-001 is one of the 12 ("processing location not recorded"): its catalogue
residency is the placeholder O-02/DG-10 must replace. CON-01 refuses any target whose
recorded processing location is not Australia (FR-016). **Known limit until DG-10 is decided (CHK042,
decided option B)**: the location CON-01 checks is the value the profile declares
(`directoryConnector.processingLocation`, fixed to `Australia` by the schema), so the refusal test proves
only that a different value is refused, not that the location matches the catalogue. `check_residency.py`
checks the catalogue separately.

Decision: ____ (compliance owner)

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/004-sign-in-with-entra/spec.md` | Revised at G3 feedback #1; pending re-approval at G3 | `e47ecd0ebdc5` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `54fc883f1800` |
| `governance/baseline/BASELINE-MANIFEST.md` | Decision 6 | `11ac1faacfb9` |
