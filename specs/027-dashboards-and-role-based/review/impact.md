# Impact of PR feedback 1 on other artefacts (F-027)

**Ready for review (G5).** Prepared 2026-12-10. `S/` means `specs/027-dashboards-and-role-based/`. Reasons and Reviewer
notes are in `S/implementation-notes.md`, "PR feedback 1".

## Changed in this round

| File | Change | Re-approval |
|---|---|---|
| `S/tasks.md` | T073 to T079 ticked; nothing else | G4 stale for ticks: code gate |
| `data/synthetic/answer-key/reports-answer-key.json` | Open-ended default period (T074), by `npm run generate`; no seed changed | code gate |
| `governance/packs/027-dashboards-and-role-based/G5-pack.md` | Rebuilt for this round | G5 |

## Plan documents now behind the code (not edited)

| File | What is out of date | Who and when |
|---|---|---|
| `S/data-model.md` §2.2, §2.3, §4.6 | Open-ended period (T074) | Re-approval at the code gate |
| `S/data-model.md` §7 | Headline totals table; long tables over several slides | Re-approval at the code gate |
| `S/quickstart.md` step 17 | `npm run probe` needs `--reports-door <plan>` to test reports | Next revision |
| `S/contracts/reports-port.md`, DEC-F027-06 | No change made; breaker proposal waits for the architect | Architect |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/027-dashboards-and-role-based/review/pr-feedback-1.md` | pass 1 | not hashed |
| `specs/027-dashboards-and-role-based/reviews/pr-review.md` | pass 1 | not hashed |

---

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

---

# Impact of tasks feedback 1 on other artefacts (F-027)

**Ready for review (G4).** Prepared 2026-12-10. `S/` means `specs/027-dashboards-and-role-based/`.

## Changed in this round

| File | Change | Re-approval |
|---|---|---|
| `S/tasks.md` | Items 1 to 5 of the feedback and the worth-fixing items (see `analysis.md`, "Resolution after tasks feedback 1") | G4 |
| `S/contracts/reports-bff.openapi.yaml` | `getDashboardsAccess` gained `503` (`#/components/responses/Unavailable`). Additive; nothing else changed | G3 document: re-approved at the code gate with the other plan documents |
| `S/checklists/open-items.md` | SCH-07 recorded as an open item (G3 carry-in 1; feedback item 1) | G3 document: code gate |
| `S/analysis.md`, `governance/packs/027-dashboards-and-role-based/G4-pack.md`, `analysis-report.md` | Updated to match | G4 |

## Not changed, and why (for a person)

| File | What is out of date | Who and when |
|---|---|---|
| `S/spec.md` | FR-043, the "Manifest decision 4 (WVR-002)" row and the governance flag still say the CON-10 marker is agent-written under WVR-002 (SCH-07). Not edited: it would make G2 stale and stop converge. The plan governs | Coordinator applies at the code gate, when the spec is re-approved |
| `S/checklists/spec-changes.md` | SCH-07 not recorded here, for the same reason | With the spec edit |
| `S/plan.md` (lines 4, 18, 177, 574) | Says SCH-01 to SCH-05; SCH-06 exists | Next plan revision, or the code gate |
| `S/traceability.md` | Committed copy predates this task list; `check_traceability.py --feature 027 --stage tasks` **Observed** PASSED | Regenerate at the pack step |
| `S/test-strategy.md` | Repeats `T-FLT-07`; T-FLT-04 says "non-`general` class"; no `T-PV-05` | Next revision; T069 lists the ids |
| `S/contracts/dashboards-ui.md` §1 | Places the chart `StatusBar` in `shared/records/`; T042 and T057 name `shared/theme-components/StatusBar.tsx` | Next revision |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/027-dashboards-and-role-based/review/tasks-feedback-1.md` | pass 1 | not hashed |
| `specs/027-dashboards-and-role-based/reviews/tasks-review.md` | pass 1 | not hashed |
