# Independent review: constitution gate

Blocking findings: 1

## Blocking
- `governance/packs/constitution/G1-pack.md`, "Checklist evidence", G1 item "Security lead consulted": the pack records consultation as `Not verified`, and no matching security-lead consultation record is present. The G1 checklist requires consultation and changes to agent guardrails, tool governance or human approval require it. Fix: obtain the security lead's consultation, record the result and bind it to the exact 1.1.0 draft before G1 approval.

## Worth fixing
- `governance/packs/constitution/constitution.draft.md`, sync impact report and Part C section 6: both state that `docs/roadmap.md` is not present, but `docs/roadmap.md` exists in the current checkout. `governance/packs/constitution/G1-pack.md`, section 5 "Roadmap": repeats that stale statement. Fix: review and, if appropriate, update these records to state that the roadmap is present and explicitly out of constitution scope.
- `governance/packs/constitution/constitution.draft.md`, P8: the rule requiring every AI output to receive human approval is testable and settled by the baseline manifest's O21 decision, but the gate catalogue has no dedicated per-output approval control. Fix: add or confirm a specific GTE control and named evidence before relying on P8 as an enforced non-negotiable.
- `governance/packs/constitution/constitution.draft.md`, P2, P5, P15 and P18: several cited GTE controls are proposed or partially enforced. The draft correctly discloses this, but the G1 pack should distinguish which items receive human approval now from controls that will be built later. Fix: label the gate consequence for each proposed or partial control in the G1 pack.

## Checked and found sound
- `governance/baseline/BASELINE-MANIFEST.md`: the five manifest inputs are present and their recorded hashes match the files.
- `governance/baseline/business-intent.md`: P4–P20 align with BI-01 to BI-20, including the approved record stores, Australian residency, human approval, outbound restrictions and out-of-scope portals.
- `governance/baseline/functional-spec.md` and `governance/baseline/nfr-spec.md`: P6–P14 and P18–P20 align with the cited identity, security, privacy, AI, performance, maintainability, cost and connector requirements.
- `governance/baseline/integration-simulation-spec.md`: P18 agrees with simulated development, sandbox by a person and live operation only in an approved client environment.
- `governance/baseline/synthetic-data-spec.md`: P10's synthetic-or-mocked test-data requirement is consistent with D07 and NFR-SEC-D07.
- `governance/packs/constitution/constitution.draft.md`, P1–P20: no contradiction with the approved baseline was found; the draft remains in proposal status and does not claim ratification or approval.
- `governance/packs/constitution/constitution.draft.md`, Part B Articles 1–9: the people/agent decision boundaries, read-only review role, stage order, escalation, SHA-256 approvals and tool deny-by-default stance agree with the approved harness and human-in-the-loop rules.
- `governance/packs/constitution/constitution.draft.md`, Part C: amendment, semantic-versioning and waiver rules are defined.
- `docs/roadmap.md`: the roadmap is internally sequenced as W1 foundation, W2 MVP/Pilot and W3 remaining connectors, with no invention beyond the supplied wave and feature sequence.
