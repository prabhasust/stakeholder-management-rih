Ready for review

# G3 pack — F-025 Priority, relationship status and heat map — prepared by agent for human review

Approver: architect (held by the product owner under WVR-001; delegable to the coordinator under DLG-001). The security
lead and the compliance owner decide the items marked for them. **Q2 and Q3 / D12 were not delegated at G2** and stay
with the product owner as compliance owner and security lead (OI-F025-01). `spec.md` is unchanged since G2.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/025-priority-relationship-status-and/spec.md` (unchanged; G2-approved) | `917e7f28ce77d12ad90715da0003669e16206821f1eb9fb2ee5d0ee8182fa8a3` |
| `…/plan.md` | `e983596a04c1fe3af5539759847c23f91134fc3acfe0611f235c938f3e701eda` |
| `…/research.md` | `35326336b120ce7d2522ab4aa063bb8d947f86b9396f032fa09ce721189e8db6` |
| `…/data-model.md` | `80ba2beb35b12a477a899b09abc16c6bf5d34c17dd9419e7dc047912726e9f6f` |
| `…/quickstart.md` | `9f7a6b5a9e44c536b8c6e7bc4f0cfc0f8b3c5f11d95358c3020d6df1913f6d9e` |
| `…/contracts/relationship-bff.openapi.yaml` | `d431679f0e6a3ae5d1c4129638860d3b5e090f831018fd99866d646358008872` |
| `…/contracts/relationship-settings.schema.json` | `44069e61ea6e8cc06c8afaf0f32c2d4f03848f4c20618e383f508a579739dddd` |
| `…/contracts/relationship-screens-ui.md` | `fa03a43744bcd566f7f61996ecba66cd7b7e047debbe396ffa8b8c5d36553aba` |
| `…/contracts/relationship-answer-key.schema.json` | `ffed85e3fda91a9317dcd509ba62b6923081ed6a078e9d5437ee6ef5930e1246` |
| `…/architecture/ADR-F025-01-relationship-doors-over-f006.md` | `d6c9a282a9a71ea512e1c5cd68f58acef35eac3d213b1abdf05bd145e39d5144` |
| `…/architecture/ADR-F025-02-assessments-append-only-recorded-by-owners.md` | `39e2cc615ad73d0489112ad8815987fcc730a7028769ca37b2fe557a39e799a7` |
| `…/architecture/ADR-F025-03-priority-worked-out-per-request.md` | `d25abf70ec76055d967e85e545d84f5d66f72cce9ec30410879ee71157c03b9e` |
| `…/architecture/CR-F025-01-access-model-assessment-owner-rule-and-append-only.md` | `8f04f3f5095c92287b4a33fd7e72c76ca2273319f60daa8f9d295038993d0270` |
| `…/architecture/CR-F025-02-records-mock-assessments-append-only.md` | `6b3bea30f5b099bdc24cdc2b6d0f3dd8ff125854b5dabd1355d260bfce412ccd` |
| `…/architecture/CR-F025-03-register-relationship-status-list-and-pages.md` | `8f23b8dab76fd04854fba8b2b7b767ec6d1c89cc290dd7423f0011b6479b5e23` |
| `…/architecture/CR-F025-04-home-needs-attention-reason-words.md` | `1c55f4cc0fee704f50df518daecc8fdb758779986c8caa1fae0fc1c9a77b866a` |
| `…/architecture/CR-F025-05-navigation-priority-map-built.md` | `560027e10e04b2331fdac2b782b86298b9ab62b2746c6dd2f47cb9a309d62c04` |
| `…/architecture/CR-F025-06-design-system-map-and-heat-grid-patterns.md` | `e210d8e85aaacb5bad07c293bede5822e9c2032ac824b8a13e3d8df60dc57f4a` |
| `…/architecture/CR-F025-07-shared-setting-change.md` | `3264aa1c290c7ce5c81cc13f71341e1aedbb923ff4472221c721994687ae94ff` |
| `…/threat-model.md` (D04) | `b101ff75bd3cbbfefa4d594272e362787714ef3a34ecedefe49ab650a0fa2960` |
| `…/nfr-verification-plan.md` (D05) | `529e84a37039e59075344ee057ff5d6893f84765cc5d699ec601deda8d1c46b9` |
| `…/test-strategy.md` (D07) | `3d79d5e288abafb37af2281e1c456098d347c7e786516ae7f1497b2381339700` |
| `…/connector-impact.md` (D11) | `a8bd97182c6ad41c0dde4dad8e4fc7f0ea2bb17370a2084f21ca1ecfb08efa6a` |
| `…/privacy-assessment.md` (D12) | `e4b40d9840075c8cb5ae1944efe3cb1fea185a6f263e03913925c3ad4f92c9d5` |
| `…/cost-model.md` (D13) | `c01a76a79b20e34af931923dba65de3f73033ee93f9a28e09d41366ffe810db2` |
| `…/ring-fencing-residency.md` (D14) | `761697a3960373f64d2f6ee977dd0d4687ca3fb1b10ffefa7c333b52ad65e9df` |
| `…/checklists/open-items.md` | `a723387a3061bc26dd877cd3c559ba0091da49ba02a5246369cfc345d792d889` |
| `…/checklists/spec-changes.md` | `b4ea57693d058c8d16fafee5245f341ec37ee1525be1f61f05dd17e0cc567908` |
| `…/checklists/requirements.md` (unchanged) | `bce71460c2ccb021c8fdb93917ef7273fb774acff00a65b7c4c19b1e4ebfe943` |
| `docs/architecture/architecture.md` (proposed change: new §19) | `3625c2796b84329f52ac8c9025fff9d35b05310224c08ac499e824860c753365` |

Hashes from `sha256sum` and `check_gate.py --hash` on the files as they are now (**Observed**). The pack itself is not
hashed.

## 2. Summary in five lines

1. **13 relationship doors** (7 read, 6 write) in the backend; every view is worked out over rows read as the user. No new table, column, package, service or service identity (ADR-F025-01).
2. **Recording**: only a current primary or secondary owner who holds the column profile. Assessments are append-only, by an F-006 rule and mock rule RS-22 (ADR-F025-02; CR-F025-01, -02).
3. **Priority** is ordered per request from the current weights. **No score is ever returned or shown.** The stored `priorityScore` is never written (ADR-F025-03; A-03 decided).
4. **Non-holders** of the column profile get `assessmentAccess: false` and nothing derived from an assessment (Q2). The status reason in needs-attention is for holders only.
5. **Seven CRs** on merged features (F-006, F-005 mock, F-014, F-051, F-010, design reference/F-050 tones, F-023 move). The pack generator adds 594 assessments, 600 in total.

### G2 notes applied

All five G2 "carry into the plan" notes are applied: `plan.md` "G2 notes applied", and `checklists/spec-changes.md`
(no spec edit).

## 3. Trace coverage

- **Covered**: FR-001 to FR-028, NFR-001 to NFR-003 and SC-001 to SC-010 each map to a plan component and at least one
  test (TS-01 to TS-39) in `plan.md` "Requirement-to-design map". **Observed** by reading the tables.
- `check_traceability.py --feature 025` reports FAILED only because `tasks.md` does not exist yet (expected at plan
  stage, **Observed**). It also lists FR-029, FR-041 and FR-055. These are other features' ids that the spec cites (F-023,
  F-051), not F-025 requirements.
- **Carried**: 200 users, the 9,000-assessment load data and lists beyond the 1,000 cap go to F-036 (OI-F025-06). The
  95% speed measure goes to the end-to-end pass (WVR-PERF-01). Admin screens go to F-034. The dashboard area goes to F-027.

## 4. Review results

No independent E-review of the plan has run. The agent does not arrange its own review (A1 rule 11). Checks run in this
session:

| Check | Result |
|---|---|
| `check_gate.py --feature 025 --gate G2` | PASSED (**Observed**, before and after writing) |
| `check_gate.py --baseline` | PASSED (**Observed**) |
| `check_residency.py` | PASSED: 0 region problems; 12 unrecorded locations, none added by F-025 (**Observed**) |
| `check_graph_scopes.py` | PASSED: 0 problems (**Observed**) |
| `check_traceability.py --feature 025` | FAILED: `tasks.md` missing (**Observed**, expected) |
| JSON schemas (`relationship-settings`, `relationship-answer-key`) | parse OK (`jq empty`, **Observed**) |
| OpenAPI machine parse with `$ref`s | **not run**: inline scripts are not permitted in this session. Counted by text search (**Observed**): 13 operations; 7 read doors, each with an access-probe entry; 19 closed object schemas out of 19. **TS-01 is the first task** (P5 Open) |
| build, test, lint, type check, security scan | not run (no code changed at plan stage) |

## 5. Assumptions and open questions

| ID | For you | Owner | By |
|---|---|---|---|
| DEC-F025-01 | Approve CR-F025-01 (F-006 owner rule; no edit or delete on assessments) and CR-F025-02 (RS-22) | product owner; architect; security lead | G3 |
| DEC-F025-03, -04 | Approve CR-F025-03 to -07 (CR-F025-06's design patterns by G4, OI-F025-04) | product owner | G3 |
| DEC-F025-02, -05, -07, -08, -09, -11 | Required fields; settings shape (reuse `stale.days`); orders; shared map point; wording; pack version. Recommended: as proposed | product owner | G3 |
| DEC-F025-06 | Non-holder views answer 200 `assessmentAccess: false`, not 403 | security lead | G3 |
| DEC-F025-10 | SYN 9.4's exact 4: whether earlier pack items are already stale is **not measured in this session**. The first generator task (TS-36) measures it; if needed, choose (a) or (b). Recommended (a) | product owner | when TS-36 first runs, before G5 |
| OI-F025-01 | D12: Q2, Q3, the four places where 1-to-5 values show, REG-004. **Restrictive interims stand** | compliance owner | before G7 |
| OI-F025-02 | Sandbox: store role and column security for assessments | architect; security lead; a person | first sandbox run |
| OI-F025-03 | D14 confirmation (interim as F-023's; not recorded as confirmed) | compliance owner; security lead | before G7 |
| OI-F025-05 | E09: the writing-audit provision now, the text at G5 | reviewer | G3, G5 |
| OI-F025-06 to -11 | Load data; glossary; dead `priorityScore` column; client weights; NFR-PRV-05 carrier; F-027 reuse | as `plan.md` | as `plan.md` |

Options for each item: `specs/025-priority-relationship-status-and/checklists/open-items.md`.

**Findings worth your attention** (**Observed** in the code):
- F-006's rights today do not match FR-001 and FR-004:
  - a Relationship Owner may create any assessment;
  - an Engager can never create one;
  - an S&E Lead or Data Steward may delete one.

  CR-F025-01 fixes this.
- The records mock reuses RS-20 and RS-21 for two different rules each; F-025 takes RS-22. This is noted, not fixed (CR-F025-02).
- `design/design-system.md` has no scatter or heat-grid pattern, and §13 requires adding one first (CR-F025-06).

## 6. Changes since last approval

`spec.md`: none since G2. `docs/architecture/architecture.md`: new §19 (proposed).

## 7. Agent self-check

- All 21 constitution principles (1.6.0) are mapped to gate controls in `plan.md`. **Open or waived**, not marked passed: P5, P7's D14, P8 (Q2/Q3), P12's 95% measure (WVR-PERF-01), P21's two new patterns.
- `docs/architecture/architecture.md` §19 has six text sequences, each with its failure path.
- The plan, data model and contracts use one spelling for each state, field and reason. This was re-checked, and `data-model.md` §4 was fixed to match the contract.
- The `prompts/author-self-check.md` plan list was applied.
- No human-owned file was edited. The agent-context update step was skipped, as `AGENTS.md` requires. The setup script was not run because executing it needs approval; the plan was written directly, with no template content lost.
- No stop events. INJECTION-SUSPECT: none.

## 8. Recommendation (the agent's, not a decision)

1. Run `/speckit.checklist`, then commission an independent plan review (E02/E03).
2. Decide DEC-F025-01 to -09 and -11 (recommended: as proposed). Approve G3.
3. Before the tasks are approved, accept CR-F025-06's two patterns into `design/design-system.md` (OI-F025-04).
4. Keep Q2 and Q3 restrictive until the compliance owner decides D12.

## Sources used

As `plan.md` "Sources used".

Waiting for human decision on G3.
