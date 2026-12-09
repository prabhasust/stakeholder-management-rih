# Impact of plan feedback 1 on other artifacts (F-027)

**Ready for review (G3).**

| Artifact | Effect |
|---|---|
| `spec.md` | OI-01 "By" wording only (SCH-06). FR-010 is unchanged; the plan now meets it as written. |
| `tasks.md`, `analysis.md` | Not yet written (G3 is the gate under review). When they are, they must carry: a first task writing `T-RF-03` (`tests/security/reports-live-recheck.test.ts`) failing before `row-check.ts` gets its live re-read; the store-call count in the `T-PERF-01` quick check. |
| Seed and answer key | No change. `T-RF-03` changes records in the store after the seed's refresh; it does not reseed. |
| Contracts | `reports-bff.openapi.yaml`: `deletePersonalView` declares 400. No other contract changes (the re-read is internal to the BFF). |
| Cost | Run cost stays zero: the extra store calls use the existing records store and add no licence or resource. |
| G3 pack | Hashes, summary, review results, baseline-departure paragraph and changes section updated. |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/027-dashboards-and-role-based/review/plan-feedback-1.md` | pass 1 | not hashed |
| `specs/027-dashboards-and-role-based/reviews/plan-review.md` | pass 1 | not hashed |
