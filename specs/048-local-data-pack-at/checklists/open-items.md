# Open items from the requirements checklist

**Status:** Ready for review. The seven checklist items that needed a person were decided by the product owner on 2026-12-01 (`review/plan-feedback-1.md`). The product owner also holds the tech lead, test lead, architect, security lead and compliance owner roles under WVR-001. Each decision is applied in the spec, the plan's decisions table and the design files. What is left is listed at the end: two changes only a person can make, and three plan items the feedback did not cover.

## Decided

### CHK001 (was Blocker): does a stand-in list used by automated tests count as a "supplied list"?

- **Decision:** option A, DEC-13. FR-014 now reads "the committed pack and every automated build of the committed pack screen against the test list". FR-015 now says the pipeline rule applies to real lists, and that an invented stand-in list made at test run time is allowed in automated tests. The build cannot tell a real list from an invented one, so it still refuses every supplied list when a pipeline variable is set; tests call the generator function with no pipeline variable in its environment.
- **Applied in:** `spec.md` (decision D-G3-1, FR-014, FR-015); `plan.md` (DEC-13); `research.md` R10; `test-strategy.md`; `contracts/office-holder-list-format.md` §3.

### CHK008 and CHK029: who decides "current or recent", and an old list

- **Decision:** CHK008 option A with CHK029 option B, DEC-14. A-02 is confirmed as written. The build prints a warning when the list date is older than an age the data designer sets; it prints a date and an age, never a name.
- **Applied in:** `spec.md` (D-G3-2, FR-019, A-02, Story 4 scenario 6); `research.md` R11a; `contracts/generator-cli.md` (`--max-list-age-days`, `supplied-list-old`); `test-strategy.md` TS-23.
- **Left open:** the default age when the data designer gives none. The plan proposes 365 days (P-PL-09, DEC-18).

### CHK013 and CHK014: the engager rule and the number of engagers

- **Decision:** option B, DEC-15. E is 8 of the 12 Evoenergy accounts; the top quarter of engagers (2 of 8) hold at least 45% of interactions; at least 2 engagers hold at most 2%. The FR-003 wording is changed to match.
- **Applied in:** `spec.md` (D-G3-3, FR-003); `research.md` R5, R6; `data-model.md` §1.3, §1.10; `test-strategy.md` TS-03.

### CHK015: shape thresholds looser than the SDS

- **Decision:** option C, DEC-16. The year-end rate is at most 20% of the average, as SDS §7.2 says. The two stakeholder rules stay as research R6 has them, recorded as a coarse check at Local size, with the tight figures checked at the Pilot pack.
- **Applied in:** `spec.md` (D-G3-4, FR-003); `research.md` R6; `data-model.md` §1.10; `plan.md` §Shape thresholds.

### CHK022: is the name pool large enough for a real list?

- **Decision:** option A, DEC-12. A minimum name pool per background group is a counted test; the limit stays 25. The figures are approved as proposed: at least 100 given names and 200 family names in every group.
- **Applied in:** `data-model.md` §2 rule 8; `plan.md` §Name screening step 5; `test-strategy.md` TS-24. No spec change.

### Supplied-list report (review item on TM-F048-08 and LT-F048-02)

- **Decision:** DEC-17. A supplied-list report and record carry one total of rejections, never a count for each reason or form.
- **Applied in:** `spec.md` (D-G3-5, FR-018, Story 4 scenario 2); `contracts/local-pack.schema.json` (`counts.rejectedTotal`; the three per-reason counts are `null` for a supplied list); `contracts/name-screen-report.md`; `data-model.md` §1.8, §1.9; `threat-model.md` TM-F048-08, LT-F048-02; `test-strategy.md` TS-18.

## For a person to do

| ID | What | Why an agent does not do it | By when |
|---|---|---|---|
| OPEN-01 | Add the DEC-11 terms to `governance/harness/glossary.yaml`: Local data pack, office-holder list, test list, name screening, engager, Evoenergy account, reconciliation. The glossary term owners accepted them (DEC-11) | The glossary is human-owned | Before G5 |
| OPEN-02 | Amend `governance/decisions/WVR-002-build-time-ai-writer.md` on the base branch to name F-048 (DEC-01). This checkout still holds the text that names F-003 only | `governance/decisions/**` is human-owned | Before the first task that writes static content (name lists, phrase banks, canaries, traps, write attempts, test list, probes) |

## Still open in the plan (feedback 1 did not cover them)

| ID | Item | Proposal |
|---|---|---|
| DEC-18 | Default age for the list-age warning (P-PL-09) | 365 days |
| A-PL-01 | Year-end windows use `calendarAnchorT` (2026-12-01); SDS §16 D16 is open | Accept as an assumption |
| A-PL-02 | Pipelines in use are GitHub Actions and Azure Pipelines (`CI`, `GITHUB_ACTIONS`, `TF_BUILD`) | Accept |
| OI-01 | Inference of rejected candidates by comparing builds | Open until F-036 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/048-local-data-pack-at/review/plan-feedback-1.md` | Plan feedback 1 | `e65be5154cf5` |
| `specs/048-local-data-pack-at/spec.md` | Plan feedback 1 | `f53cef76efd6` |
