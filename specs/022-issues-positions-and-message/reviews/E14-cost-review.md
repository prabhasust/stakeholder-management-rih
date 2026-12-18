# E14 cost review: F-022 plan gate
Blocking findings: 0

Reviewer: E14 2.4.0, run independently and read-only by a reviewer agent the coordinator arranged (plan feedback 1 asked for E14 at the next review pass). Branch `sdd/F-022` at `1a1b9a5`. **Observed** means read in this review. **Inferred** means reasoned from what was read.

## Blocking
None. GTE-COST-01 asks that a D13 file exists and that every new charge is in the register (`governance/gates/gate-catalogue.yaml:278-281`). Both are true: no new licence or usage charge was found.

## Worth fixing
| ID | Severity | Location | Finding | Suggested fix | Requirement ID |
|---|---|---|---|---|---|
| W1 | Medium | `cost-model.md:6-16` | Does not follow the D13 template (`governance/templates/D13-cost-model.md:6-36`). It has no pilot, year 1 or year 3 split. No line has a register ID, class, tag or core-or-client mark. It has no guardrails section and no open-questions section. F-005 and F-006 used the full template (**Observed**). | Rewrite into D13 sections 1 to 6, as `specs/006-access-model/cost-model.md` does | FO-01, FO-05, FO-06, FO-08 (NFR-ARC-10), NFR-LIC-04 |
| W2 | Medium | `cost-model.md:10`, `:14` | One class, "build only", covers the feature, but line 10 adds client-environment rows to LIC-003, which the register classes `run` (`licence-consumption-register.yaml:12`). | Class each line; line 10 is run / usage / client, as in `specs/006-access-model/cost-model.md:26` | FO-05, NFR-LIC-04 |
| W3 | Medium | `cost-model.md:10` | Storage drivers are incomplete. There is no quantity for `srih_issueinteraction` or `srih_positionreturn` rows, and NFR 3.1 and SIM 6.4 give no figure (**Observed**). The new access-log entries (one per transition, `data-model.md:111-115`; FR-024, FR-037) also add to LIC-003 under the seven-year audit rule. | Add LIC-003 lines with quantity open, each as a question for the cost owner; do not estimate | FO-01, NFR-CAP-01 |
| W4 | Medium | `cost-model.md:10`; `plan.md:421-422` | Storage is "sized at F-036", but F-036 (`features.yml:427-438`) has no capacity sizing (**Observed**). F-005 and F-006 give LIC-003 sizing to the Dataverse solution feature of DEC-F005-02. | Name the same owner and gate, or record why F-036 | NFR-CAP-01 |
| W5 | Low | `cost-model.md:11` | The zero cost is stated as a fact, but the mechanism it depends on is still **[Confirm]** under DEC-F022-05 (`plan.md:450`; `record-store-delta.md:75-76`). ADVISORY (**Inferred**): access teams per row add team and sharing rows (LIC-003), and action calls count against users' request allowance (LIC-002). | Label the zero as an Assumption on DEC-F022-05 and add an open question | FO-04, FO-15, NFR-PERF-10 |
| W6 | Low | `cost-model.md` | It has no line for the person's sandbox run (LIC-009; `plan.md:333-336`) and none for compute of the 25 new backend operations on F-011 hosting (LIC-007; `plan.md:356`). | Add lines with a zero increase and their register IDs | FO-01 |
| W7 | Low | `cost-model.md:8`, `:12` | Build effort is "not priced" and the LIC-012 quantity is "open", with no owner or date. Line 12 mixes run AI use with build coding-agent use. | Split line 12 and list the LIC-012 quantity as a question for the cost owner | NFR-LIC-03, FO-17 |
| W8 | Low | `cost-model.md:9`, `:16` | Reused licences are not given their register IDs (LIC-002, LIC-003). | Add the IDs | NFR-LIC-01, FO-02 |
| W9 | Low | `plan.md:156`; `cost-model.md` | P14 is marked "PASS" before E14 and the cost owner's review, and the cost model has no "Sources used" table. | "PASS at plan; cost owner reviews", and add the table | A4 Output |

## Checked and found sound
- **Observed:** no new licence, SaaS product, AI model, premium connector or package (`cost-model.md:9`, `:11-12`; `plan.md:93`, `:349`, `:421`; `spec.md:541`).
- **Observed:** no invented price; every value is 0 or "not priced".
- **Observed:** the class is marked proposed, finance confirms it, and no accounting treatment is stated as decided (`cost-model.md:3-4`, `:14`; `plan.md:424`).
- **Observed:** no new Azure resource, environment or tenant (`plan.md:431`). Tagging, budgets and scale-down do not apply at G3.
- **Observed:** the year-3 volumes are quoted correctly: issues 400, positions and versions 300 (`integration-simulation-spec.md:616-617`, `:624`).
- **Observed:** at most 5 store calls per page, and no store action on a read (`plan.md:405-407`).
- **Inferred:** the rejected alternatives do not meet the requirement, so FO-04's two-design cost does not apply, except for DEC-F022-05 (W5).
- **Inferred:** SCK-08 adds no AI call, so LIC-004 and NFR-AI-09 are unchanged.

Verdict: ready for human decision (0 blocking). The cost owner decides whether W1 to W4 are fixed before G3.

## Sources used
| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/prompts/reviews/E14-cost-review.prompt.md`; `governance/templates/D13-cost-model.md` | 2.4.0 | not computed |
| `specs/022-issues-positions-and-message/cost-model.md` | G3 candidate | `8ca8a77fc12a` (G3 pack) |
| `specs/022-issues-positions-and-message/plan.md` | G3 candidate | `634b28a053f3` (G3 pack) |
| `governance/standards/finops-cost-standard.md` | 2.7.0 | not computed |
| `governance/standards/licence-consumption-register.yaml` | 2.7.0 | `edae012c8463` (plan.md) |
| `governance/baseline/nfr-spec.md`; `governance/baseline/integration-simulation-spec.md` | v1.5 | `aa7beebf95af`; `8c40d051c99b` (manifest) |

Hashes are copied from the named file, not recomputed. INJECTION-SUSPECT: none.
