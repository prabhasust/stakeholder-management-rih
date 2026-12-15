# plan gate feedback #1

Coordinator under DLG-001 (most restrictive). Not approved. Fix the review's worth-fixing items now, so that only the owner's decision is left at the next plan gate. All paths under specs/031-data-quality-stewardship-and/. Do not edit spec.md or any human-owned file.

1. data-model.md section 3 (line 75): define the sixth stewardState value `not-stewarded` (FR-029), or drop it from contracts/data-quality-bff.openapi.yaml (line 535) and the answer-key schema (line 105). Keep all three in step.
2. changeDigestChoice (PUT /api/v1/me/digest-choice): add If-Match and a 412, or state last-write-wins and drop `version`. Pick one and record why.
3. threat-model.md: add a denial-of-service and cost-amplification threat for the doors, with its control (page and read caps, TS-43 budgets) and a test.
4. Add a Decisions row, with an owner and a gate, for the in-memory notice outbox, and state that hosted use needs a durable idempotency store (F-012 DEC-F012-02).
5. Keep TS-01 the first task, for both the order and the cross-feature $ref risk.
6. architecture.md section 31: change the label "proposal, plan stage" once G3 is decided; until then say "awaiting G3".
7. Record the YAML parse of the OpenAPI file and check_gate.py --hash as Observed in the pack.

Not to be changed in this revise (owner decisions, DLG-001 not_delegated):
- DEC-F031-01 / CR-F031-01 (Option A or B for the no-user settings read). Leave it open, with Option A (no no-user read) as the interim. Do not change the FR-016 sentence, SYS-006 acts_as, or add RS-38.
- DEC-F031-02 to -17 stay marked Proposal, with the most restrictive reading.
- OI-F031-02, -03 and -04 stay open.
