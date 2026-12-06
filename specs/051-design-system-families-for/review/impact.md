# Impact of plan feedback 1 on other artifacts

Feedback: `review/plan-feedback-1.md` (7 Dec 2026). The spec changed (`checklists/spec-changes.md`), so these follow.

| Artifact | Effect | Action |
|---|---|---|
| `spec.md` | Rewritten as the theme spec | Done in this round; the coordinator re-approves G2 |
| `governance/approvals/051-design-system-families-for/G2.yaml` | Stale: the spec hash changed | Not edited (human-owned); re-approval needed |
| `governance/packs/051-design-system-families-for/G2-pack.md` | Counts, hashes, scope, assumptions out of date | Updated in this round |
| `governance/packs/051-design-system-families-for/G3-pack.md` | Plan, contracts and ADRs changed | Updated in this round |
| `plan.md`, `research.md`, `data-model.md`, `quickstart.md`, `contracts/*`, `test-strategy.md`, `threat-model.md`, `nfr-verification-plan.md`, `connector-impact.md`, `privacy-assessment.md`, `ring-fencing-residency.md`, `cost-model.md`, `checklists/*` | Rewritten or edited to the new scope | Done in this round |
| `architecture/` | ADR-F051-01 and -02 revised; ADR-F051-03 and CR-F051-04 new; CR-F051-01 to -03 adjusted | Done in this round |
| `docs/architecture/architecture.md` §14 | Revised for the theme and the count read | Done in this round |
| `clarifications-pending.md` | Q1 to Q5 marked as moved; Q6, Q7 kept | Done in this round |
| `tasks.md`, `analysis.md` | None exist yet | The tasks are written at G4 from the 38 planned tasks in `plan.md`: phase 1 stops after task 18 |
| F-010, F-013, F-014, F-050 contracts | Four change requests (CR-F051-01 to -04) | Decided at G3; patched in phase 1 |
| F-010 and other merged tests | Tests that assert visual structure the theme replaces change (FR-043) | Listed for the code owners in CR-F051-02 and the G5 pack; access assertions stay |
| `features.yml` (F-021, F-022, F-023, F-035, F-016, record-search feature) | The moved-out stories need a home | Roadmap owner (human-owned); hand-off in `review/moved-out.md` |
| F-016 and F-028 | Their screens are themed here once on the base (A-11) | The coordinator confirms they merge before F-051 reaches G5 |
| Pack generator and answer key | Fewer cases than the first plan: Story 0 and theme cases only | Tasks 2 and 3 |
