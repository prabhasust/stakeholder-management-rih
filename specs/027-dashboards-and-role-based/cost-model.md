# Cost model (D13) — F-027

**Ready for review (G3).** Cost owner: `cost-owner` in `licence-consumption-register.yaml` (held by the product owner under
WVR-001). The agent does not decide accounting treatment or invent a price (P14).

| Line | Build | Run (per year) | Three-year total | Reason |
|---|---|---|---|---|
| Power BI viewing rights (LIC-005, `held: to_confirm`) | 0 | 0 in this build | 0 in this build | Simulated mode uses no tenant and no licence; CON-10 cannot leave simulated mode while OI-01 and OI-02 are open. From sandbox on, quantity and unit cost are OI-06's (cost owner); not stated here because the register holds `<n>` and `<...>` |
| New SaaS or licence type | 0 | 0 | 0 | none added |
| New package | 0 | 0 | 0 | none added (ADR-F027-03: Office files by the hub's own writer) |
| New cloud resource | 0 | 0 | 0 | nothing deployed; hosting is F-011; the routes run in the existing backend |
| Dataverse capacity | 0 new | within the client's existing capacity | not separately priced | one small table (`srih_personalview`, at most 50 views per list per user) |
| Power BI capacity | 0 | 0 in this build | 0 in this build | sandbox capacity and its region are a person's (OI-02); not used in simulated mode |
| AI | 0 | 0 | 0 | no AI behaviour (FR-027) |
| Messaging | 0 | 0 | 0 | the hub sends no file (FR-019) |
| Build effort | feature development (engineering time) | — | — | estimated at G4 from `tasks.md` |

**Proposed build-or-run class** (finance confirms): build — feature development; run — licence reuse (LIC-005) and
platform hosting (F-011).

**Rollback cost**: reverting the merge commit, restoring CR-F027-03's log keys in a follow-up commit, and regenerating the pack (`npm run generate`); no data migration in
simulated mode; in a hosted environment the `srih_personalview` rows are archived before the table is removed. No
licence or resource to release.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/licence-consumption-register.yaml` | Unversioned | `edae012c8463` |
| `specs/027-dashboards-and-role-based/plan.md` | this stage | `d8504a96f8a3` |
| `specs/027-dashboards-and-role-based/spec.md` | G2-approved | `6d58e4875387` |
