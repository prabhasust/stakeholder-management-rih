# Impact of spec feedback 1 on downstream artifacts

**Feature**: F-048 Local Data Pack at Full Size and Name Screening. **Gate**: spec (G2). **Date**: 2026-12-01.

## Downstream artifacts that exist now

None. No `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`, `checklists/` beyond
`requirements.md`, or `tasks.md` exists for this feature yet, so no existing artifact is invalidated.
`checklists/requirements.md` and `governance/packs/048-local-data-pack-at/G2-pack.md` were regenerated
in this round.

## What the plan must pick up from the changed spec

| Change | Requirement | What the plan has to show |
|---|---|---|
| Tolerances decided: shares within 5 percentage points with a floor of one item; volumes within 5%; plants exact; shape rows | FR-003, FR-006, SC-001, SC-002 | The table of required values carries each value's kind (volume, share, plant, shape) and its tolerance |
| 20 access plants in total, at least one in each Microsoft mock (CON-01 to CON-12); write attempts marked to be refused at MVP | FR-002 | How the plants are spread across the 12 Microsoft mocks; the IT-119 label on each write attempt |
| Partial match and collision are closed lists | FR-010, FR-011 | The normalisation and the four partial-match forms; the list of common short forms kept with the tests |
| A match counts against any organisation; entries with no organisation are screened against all and counted | FR-009 to FR-011, FR-018 | Screening does not filter by organisation |
| Screening covers Evoenergy accounts | FR-008, FR-014, SC-004 | The build's test-list rejections include a government person and an Evoenergy account |
| Test list under a fictional test-only organisation, not in the pack | FR-014 | Where the fictional organisation is defined so it never enters the pack's 10 organisations |
| Test-list build records at least one rejection for each reason; the report lists rejected and replacement names | FR-014, FR-018, SC-003, SC-004 | How a seeded build is made to hit each case deterministically |
| Supplied list: own machine only, refused in the pipeline and inside the checkout; nothing written or printed; temporary copies removed | FR-015, FR-020, SC-005 | How the build detects the pipeline and a path inside the checkout; clean-up on failure |
| No pack reports itself cleared | FR-016, FR-017, SC-006 | No clearance switch in the build |
| IT-101 limited to the mocks that exist now; full coverage at F-036 | NFR-001, SC-007 | Which mocks exist when F-048 is built |
| Open item OI-01 (Q9) decided at F-036 | FR-004 | Nothing built; the plan must not mark it satisfied |
| Assumption A-04: the Local pack is drawn from the future Pilot pack's world, seed and cast | FR-001 | Confirmed by the product owner by G3 |

## Other features affected

- **F-036**: carries OI-01 (Q9) with A-03, clearance (FR-017), §14 gates 3 and 9, IT-101 for every mock, and the IT-109 access test.
- **F-029**: carries the IT-119 refusal test that the write-attempt plants feed.

---

# Impact of plan feedback 1 (gate G3)

**Date**: 2026-12-01. Feedback: `review/plan-feedback-1.md`. The spec changed (now `f53cef76efd6`), so the G2 approval is stale and a person re-approves the spec at this gate.

## Spec changes and what each one reaches

| Spec change | Artifacts changed to agree | Artifacts that still need a later change |
|---|---|---|
| FR-014 and FR-015 (D-G3-1) | `research.md` R10; `test-strategy.md` stand-in note; `contracts/office-holder-list-format.md` §3; `plan.md` map, DEC-13 | none |
| FR-019 and A-02 (D-G3-2) | `research.md` R11a; `contracts/generator-cli.md`; `test-strategy.md` TS-23; `architecture.md` sequence 3; `quickstart.md` | none |
| FR-003 engager, stakeholder and year-end rules (D-G3-3, D-G3-4) | `research.md` R5, R6; `data-model.md` §1.3, §1.10; `test-strategy.md` TS-03; `plan.md` §Shape thresholds, DEC-04 | `data/synthetic/reconciliation/local-required-values.json` is built at implement, from `data-model.md` §1.10 |
| FR-018 and Story 4 scenario 2 (D-G3-5) | `contracts/local-pack.schema.json`; `contracts/name-screen-report.md`; `data-model.md` §1.8, §1.9; `threat-model.md`; `test-strategy.md` TS-18; `plan.md` | none |
| AI governance flag (D-G3-6) | `plan.md`; `ring-fencing-residency.md`; `quickstart.md` | OPEN-02: waiver text on the base branch |
| P-01 accepted | `plan.md`; `spec.md` Terms used | OPEN-01: glossary, a person, before G5 |

## Plan-only changes (no spec change)

- CHK022 name pool: `data-model.md` §2 rule 8, TS-24, `plan.md` §Name screening step 5.
- Symbolic links resolved before the checkout check: `research.md` R10; `contracts/generator-cli.md`; `contracts/office-holder-list-format.md`; `threat-model.md` TM-F048-02; TS-20.
- Privacy assessment: own entry for real-name screening (§9, not in force) and the F-003 update (§10).
- F-004 dependency note: `plan.md` §Cross-feature dependencies.
- ADR-F048-01 and ADR-F048-02 marked accepted; ADR-F048-03 and ADR-F048-04 stay proposed for G3.

## Downstream artifacts

- `tasks.md` and `analysis.md` do not exist yet. When tasks are written they need tasks for TS-23 and TS-24 and for the F-004 ordering note.
- The G3 pack and the checklists are regenerated in this round.

## Other features affected

- **F-004**: builds its directory records from the name lists this feature adds, so its seed tasks need F-048 merged first.
- **F-036**: still carries OI-01, clearance, IT-101 for every mock, IT-109, and the `loadMockSeed` pack-version refusal (DEC-06).

## Tasks feedback 1 (gate G4), 2026-12-01

Only `tasks.md` was edited. No spec, plan, data model or contract file was changed at this gate.

| Downstream artifact | Effect |
|---|---|
| `analysis.md` and `governance/packs/048-local-data-pack-at/analysis-report.md` | Regenerated for the new `tasks.md` hash (`3ef2b2072780`) |
| `governance/packs/048-local-data-pack-at/G4-pack.md` | Hash, findings and decisions updated |
| `plan.md` (DEC-18 row) and `contracts/generator-cli.md` §1 | Still say open or proposed. T078 changes them to "decided" at implement; G3 will show STALE for them, a person re-approves at G5 |
| `spec.md` | Footer "G2: not approved" left as is (Reviewer note in `analysis.md` D2); editing it would make G2 stale |
