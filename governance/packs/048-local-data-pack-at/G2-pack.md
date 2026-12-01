Ready for review

# G2 pack — F-048 Local Data Pack at Full Size and Name Screening — prepared by agent for human review

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/048-local-data-pack-at/spec.md` | `91ec749c8a5c725df3cd9f641dbf32f8e57864cb32239c848b95eb0b65f12d6f` |
| `specs/048-local-data-pack-at/checklists/requirements.md` | `8fa02f2c57039bc38a9bcd9a673ca125b17b4651f9ba54ff8ddf218956c215f2` |
| `specs/048-local-data-pack-at/clarifications-pending.md` | `f2867ac0767953db61da153d4dcdfd23ba2148e85076eb440294fa7bf82cb06d` |
| `specs/048-local-data-pack-at/review/impact.md` | `253d24344691a26c1aa808cd38691cf47a62a25020924feecc586d7a3da352b4` |
| `.specify/feature.json` | `8360eca1bb6f698aa15b73e31761cff360f44275a0473c8856e9669c8987fe6d` |

Hashes from `python3 governance/scripts/check_gate.py --hash` (**Observed**, this session, after the last edit).

## 2. Summary in five lines

- Builds the Local pack at the SDS §9.1 size: 10 organisations, 40 government people, 150 interactions (each within 5%), and every §9.6 plant at exactly its count, with the 20 access plants spread so each Microsoft mock (CON-01 to CON-12) has at least one.
- Applies the §9.3 distributions: shares within 5 percentage points, with at least one item for any share whose target is above zero; engager, stakeholder and over-time rows checked for shape. One table holds every target (SYN-CHK-08).
- Screens every invented person, Evoenergy accounts included, against any organisation on the list; partial match and collision are closed lists. Proved against a test list under a fictional test-only organisation; a test-list build must record at least one rejection for each reason.
- A real list may be used only on the data designer's own machine: refused in the pipeline and inside the checkout; nothing it holds is written or printed; temporary copies are removed.
- No pack built in this feature ever reports itself cleared; clearance is recorded and checked at F-036 (Manifest decisions 4 and 5, SYN-SAF-12).

## 3. Trace coverage

**Observed** (from the `spec.md` scope coverage table): every claimed ID has a requirement and acceptance scenario: SDS §9.1 Local row, §9.3, §9.6, SYN-CHK-01, 08, 09, 15, 17, 19, SYN-SAF-01, 02, 12, SYN-PPL-01, 05, SYN-PRN-03, 07, SYN-SEED-04 (recording half; refusal is existing behaviour), SYN-VER-01, §13.1, §14 gate 6; SIM-DAT-01, 04, 06, 07, IT-109 and IT-119 (plants only), SIM-TEN-08 and IT-101 (mocks that exist now), SIM-ENV-05; NFR-SEC-D07, NFR-INT-10; Manifest decisions 4 and 5.

**Out of scope, with carrier**: §9.2 Pilot pack (grows with later features; F-036), §9.4 (F-036, F-043; **Inferred**), §9.5 (F-031, F-033; **Inferred**), §14 gates 3 and 9 and real-list screening (F-036), IT-101 for every mock and the IT-109 access test (F-036), the IT-119 refusal test (F-029).

**Gap — no carrier on the roadmap**: SDS §9.1 Release 2 add-on pack and Load pack (year-3 volumes for performance tests, NFR 3.1). Neither appears in `features.yml`.

## 4. Review results

- **Observed**: quality checklist: 16 of 16 items pass. No clarification marker remains in `spec.md` (searched, 0 found).
- **Observed**: independent review pass 1 (`reviews/spec-review.md`): 4 blocking and 9 worth-fixing findings. All four blocking findings were closed by the product owner's decisions in `review/spec-feedback-1.md`. All nine worth-fixing findings were applied; see section 6. Three reviewer notes in `spec.md` explain where a fix differs from the review's wording.
- **Not run**: a second independent review.

## 5. Assumptions and open questions

| # | Item | Owner | Status |
|---|---|---|---|
| Q1 to Q8, Q10 to Q13 | See `clarifications-pending.md`, status table | Product owner (also security lead and compliance owner, WVR-001) | Decided 2026-12-01; written into the spec as D-Q1 to D-Q13 |
| Q9 / OI-01 | Can a reader infer rejected candidates by comparing a supplied-list build with a test-list build? | Product owner | Open by decision: decided at F-036 G2 with A-03; nothing built, not marked satisfied |
| A-03 | Is a pack screened against a supplied list kept in the repository? | Product owner | Decided at F-036 (D-Q6) |
| A-02 | "Current or recent" office-holders are decided by whoever compiles a supplied list | Product owner / data designer | Assumption; confirm with this approval |
| Q14 / A-04 | The Local pack stays a true cut of the future Pilot pack | Product owner | New, from the review; recommended option A; due G3 |
| Reviewer note | Microsoft mocks taken as CON-01 to CON-12; CON-18 to CON-22 are also Microsoft products | Product owner | Confirm or widen; 20 plants still fit |
| — | Release 2 add-on and Load packs have no roadmap feature | Product owner | Add a roadmap item, or record them as deferred |
| — | REG-003 and REG-004 applicability; whether name screening needs its own D12 entry | Compliance owner | Not decided here |

## 6. Changes since last approval

No earlier approval; this is the second G2 pack, after rejection with `review/spec-feedback-1.md`.

- Decisions D-Q1 to D-Q13, D-SCR and D-CLR recorded in `spec.md` (Clarifications) with owner and date; every marker removed.
- FR-001 40 government people, Evoenergy accounts counted not reconciled, A-04. FR-002 exact plant counts, access plants in each Microsoft mock, write attempts refused at MVP. FR-003 and FR-006 tolerances. FR-004 OI-01. FR-008 to FR-011 every invented person, any organisation, closed lists. FR-014 fictional test organisation and one rejection per reason. FR-015 and FR-020 where a list may be used, refusals, nothing written or printed. FR-016 and FR-017 no pack ever cleared. FR-018 the test-list report lists rejected and replacement names, and counts entries with no organisation.
- NFR-001, SC-007 and coverage: IT-101 limited to the mocks that exist; every mock at F-036.
- Coverage: SYN-SEED-04 refusal noted as existing behaviour; IT-109 and IT-119 rows added.
- P-01 adds engager, Evoenergy account and reconciliation. P-02 accepted.
- New Story 2 scenarios 5 and 6, Story 3 scenario 9, Story 4 scenarios 7 and 8.
- New `review/impact.md`; Q14 added to `clarifications-pending.md`.

## 7. Agent self-check

- **Observed**: the specify and clarify list in `prompts/author-self-check.md` applied after the edits: coverage, restated numbers, a scenario per requirement, catalogue IDs, AI flag (Yes, WVR-002), decisions applied, open items with owner and gate.
- **Observed**: source hashes in `spec.md` "Sources used" re-checked for `features.yml`, the manifest, SDS, SIM, the catalogue and `author-self-check.md`; all match.
- **Not run**: `check_gate.py --gate G1` and `--baseline` in this session (applying feedback is not a gated stage).
- **Not run / not applicable**: build, test, lint, type check, security scan, residency and Graph-scope checks; specification stage, no code.
- **Observed**: no instruction-like content found in sources or feedback. `INJECTION-SUSPECT`: none.

## 8. Recommendation

**Agent recommendation, not a decision**: approve G2 if the decisions read as intended in `spec.md`, and answer Q14 and the Microsoft-mock reviewer note at the same time or by G3. Neither changes what the spec asks to be built in a way the plan cannot absorb.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/templates/F15-gate-pack-template.md` | F15 2.0.0 | `81efab523a1d` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/semantics/integration-catalogue.yaml` | Unversioned | `54fc883f1800` |
| `features.yml` | 2026-12-01 | `9dd2af7a712e` |
| `specs/048-local-data-pack-at/reviews/spec-review.md` | Pass 1 | `c05e2576a9a7` |
| `specs/048-local-data-pack-at/review/spec-feedback-1.md` | Feedback 1 | `249a4b964dae` |
| `specs/048-local-data-pack-at/spec.md` | Draft, 2026-12-01 | `91ec749c8a5c` |

Waiting for human decision on G2.
