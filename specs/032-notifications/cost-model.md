# Cost model (D13) — F-032

**Ready for review.** Cost owner: `cost-owner` in `governance/standards/licence-consumption-register.yaml` (product owner
under WVR-001). The agent does not decide accounting treatment (P14).

| Line | Build | Run (per year) | Three-year total | Reason |
|---|---|---|---|---|
| New licence | 0 | 0 | 0 | Teams is in LIC-001 (`to_confirm`); no new SKU, premium connector or SaaS |
| Sandbox | 0 new | — | 0 new | UST simulation tenant, LIC-009 (`to_confirm`), used by a person |
| New cloud resource | 0 | 0 | 0 | nothing deployed by F-032; the doors run in the existing backend and the job in the existing background service; hosting is F-011 (LIC-007; mock hub LIC-008) |
| Dataverse capacity (LIC-003) | 0 new | within the client's existing capacity | not separately priced | two small tables. Rows of `srih_notification` = (events per day × recipients per event) × days since go-live (no deletion); **sized for no deletion**: no job deletes rows (OI-F032-RETENTION is open), so rows grow without a ceiling until the compliance owner decides a period; the 30-day window (**Proposal**, P-01) only hides them from the list. `srih_notificationchoice` ≤ hub users × 5. Year-3 volumes sized by F-036 |
| Graph calls to Teams | 0 | 0 (no per-call charge known; [Confirm] with the tenant) | 0 | one call per Teams message; within the request limit (NFR-005) |
| AI | 0 | 0 | 0 | no AI behaviour; wording is fixed text |
| Run cost in this build | — | 0 | 0 | simulated mode only: workstation and CI, synthetic data, no tenant |
| Build effort | feature development (engineering time) | — | — | estimate set at G4 from `tasks.md` |

**Proposed build-or-run class** (finance confirms): build — feature development; run — licence reuse and platform
hosting (F-011).

**Rollback cost**: reverting the merge removes code, mocks, settings definitions and the two tables' definitions in the
records mock, and restores pack 2.31.0; engineering time only. No tenant, store or cloud resource exists to undo in
simulated mode.

## Sources used

As `plan.md` "Sources used".
