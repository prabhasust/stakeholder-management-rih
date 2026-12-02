# Independent review: plan gate

Pass: 2

Blocking findings: 0

Reviewed against E02, E03 and `prompts/author-self-check.md` (plan items), as a later pass: I checked each pass 1 finding, then what the fixes changed. Gate check: `check_gate.py --gate G2` reports **STALE** (**Observed**), which is expected here. G3 was not run. I did not read the contract files, `research.md` and the ADRs line by line. I sampled them with grep for the points below (**Inferred** elsewhere).

## First item: spec.md changed after G2 approval
`spec.md` hashes to `cd55dda472ea…` (**Observed**); G2 approved `d7433a010518…`. `checklists/spec-changes.md` lists 33 edits: 13 from the checklist resolve and 20 from plan feedback 1. These add NFR-007, four acceptance scenarios, a new refusal rule for the probe (FR-023, FR-024), week offsets (FR-005), target refusal and error (FR-011), and a webhook-door exception (FR-024). Each traces to a recorded product-owner decision in `review/plan-feedback-1.md`. The person must re-approve the spec at this gate. The G3 pack says so at its top.

## Earlier findings
- Six critical items without a decision (CHK001, 003, 004, 014, 018, 027): **fixed.**
  - PD-15 and PD-06 carry the decisions. The proxy fault is keyed by `x-scenario-run-id` (data-model line 171, `direct-call-proxy.openapi.yaml`, plan TM-15, test T-INT-TWO-RUNS), so FR-015 stands.
  - `scenario.schema.json` line 45 adds the `+Nw` form for `closes_at` and `new_at` only.
  - Target refusal and error are in the spec (Story 1 scenario 28, FR-011).
  - Spec D-09 and FR-023/FR-024 hold the refusal rule and the webhook exception.
  - `requirements-quality.md` shows 41 of 43 items ticked. The two open items (CHK009, CHK038) are open by decision.
- Stale G3 pack (hashes, spec re-approval, criticals): **fixed.** The pack lists spec `cd55dda4…` and plan `c316f73c…`, both matching the files. I re-hashed seven other listed files and they match.
- Plan and other Sources tables citing `d7433a01`: **fixed.** Every Sources table I grepped, including `architecture.md:366`, cites `cd55dda472ea`. The remaining `d7433a01` hits are historical (G2 pack, reviews, the "G2 approved at" lines).
- P7 status: **fixed.** It reads "Conditional", tied to the CHK001 and CHK015 decisions (plan line 56).
- Worth fixing items: **fixed.**
  - PD-16 covers the IA-01 touchpoint row.
  - The count is one number everywhere: 7 doors, 28 attempts, 24 reads at six doors, 4 webhook deliveries (spec, plan, data model, threat model, quickstart, architecture, OpenAPI).
  - PD-13 and PD-15 now list options.
  - The CHK009 tooling note and the radar-has-no-YAML point are covered by CR-F043-01 and PD-09.

## Worth fixing
- `research.md` line 81 and `contracts/scenario-engine.openapi.yaml` lines 692 and 722 say "24 attempts" without the "of 28" context. In the OpenAPI line 692 they sit beside "seven doors". These are correct in meaning (24 reads), but a reader could take them as the total. Add "of 28" for the same wording as elsewhere.
- **Inferred**: the pass path for read doors needs `access.denied` events that carry door and request identifier. SIM 5.2 has neither, so F-008 must add both (A-04). Until then a pass is proven only against the test-only reader. The plan and pack record this as High. Make sure F-008's intake lists it before F-008 reaches G3.
- NFR-002 (five minutes) stays report-only until F-048. The pack lists this for a person; confirm someone owns it.
- A person must make the glossary change for the retail-side terms (CHK011) before G5.

## Checked and found sound
- Requirement-to-design map covers FR-001 to FR-035, NFR-001 to NFR-007 and SC-001 to SC-008, each with a named test.
- The webhook door's refusal rule (401 or 403, no change, no event match) does not conflict with the rule that 401 at a read door means "not tested"; FR-023 states both.
- Everything runs on loopback, with no Graph scope, no cloud service and no AI. Every component has an Australian or local processing location.
- Custom code stays under `mocks/`. The one new dependency (`js-yaml` 4.3.2, MIT) has an ADR and change request CR-F043-01. The mock-control change (1.1.0) has ADR-002 and CR-F043-02.
- Threat model covers B1 to B4, with TM-15 (cross-run proxy fault) controlled and tested. Credentials are mock-only.
- Cost and rollback are stated (run cost zero, revert the merge).
- No human-owned file other than `docs/architecture/architecture.md` (which the plan stage updates) shows a change by this run in `git status`.
