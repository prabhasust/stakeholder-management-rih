# Cost model (D13) — F-024

**Ready for review.** Cost owner: **product owner**. The agent does not decide accounting treatment (P14). Prices are
the approved sources' (F-008 D-OD3-4); none is invented.

| Line | Build | Run (per year) | Three-year total | Reason |
|---|---|---|---|---|
| New licence | 0 | 0 | 0 | No new licence or SaaS: files live in the client's existing SharePoint (LIC-001, `to_confirm` at F-007); records in the existing Dataverse |
| New cloud resource | 0 | 0 | 0 | Nothing deployed by this feature; the doors run inside the existing backend; hosting is F-011 |
| Sensitivity-label calls (SYS-010, metered) | 0 (simulated mode is zero) | USD 0.00185 per call, paid by the client in sandbox and live; one call per upload and one per label retry; capped monthly by F-008's setting (default 1,000 calls, at most USD 1.85 a month at the cap) | at the default cap at most USD 66.60 over three years; the client sets the cap | F-008 D-OD3-4, FR-019; `DEFAULT_MONTHLY_LABEL_CALL_CAP = 1000` (**Observed** `packages/security-domain/src/settings.ts:66`) |
| SharePoint storage | 0 | within the client's existing storage | not separately priced | Local pack ≈ 80 files; volumes (2,000 MVP; 40,000 year 3, NFR 3.1) sized by F-036 |
| Dataverse capacity | 0 new | within the client's existing capacity | not separately priced | two small tables; one history row per change |
| AI | 0 | 0 | 0 | no AI behaviour |
| Build effort | feature development (engineering time) | — | — | estimate set at G4 from `tasks.md` |

**Proposed build-or-run class** (finance confirms): build — feature development; run — licence reuse, platform hosting
(F-011) and a metered label charge paid by the client.

## Sources used

As `plan.md` "Sources used".
