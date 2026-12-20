# G10 restart decision: F-039 plan (coordinator, under DLG-001)

**Ready for review.** Written 18 Dec 2026 by the coordinator (`claude-coordinator`), under DLG-001, which names F-039 since commit bbbd3d0850.

## The product owner's decision, verbatim

The product owner wrote in chat on 18 Dec 2026, about F-039 and F-042 and the condition that stopped them:

> "we are running in cloud now - so alter my rule to allow for these to run in parallel"

It lifts the G2 condition of 5 Dec 2026 (`governance/approvals/039-dynamics-365-power-apps/G2.yaml`): "the coordinator does not start the plan while it is open". The durable record is DEC-F039-F042-FAIL-CLOSED in `governance/decisions/DECISIONS.md`, which the product owner adds.

## What it means for the plan

- **Start the plan now.** Your stop notes of 5 and 8 Dec described the G2 condition. That condition is lifted, so it is no longer a reason to stop.
- **OI-01 stays open, and you decide nothing about it.** The catalogue still records no data class for SYS-015, SYS-024 or SYS-019, and no Australian location for SYS-015 or SYS-019. Do not choose a class or a location, and do not edit the catalogue.
- **Build fail-closed (the most restrictive option, the stop note's option D).** While OI-01 is open:
  - CON-19, CON-20 and CON-21 refuse every call that would carry data;
  - enabling CON-19 or CON-21 is refused;
  - the mocks receive no data-carrying call;
  - the tests assert each refusal.
- **The data-flowing scenarios** (IT-69, IT-116, IT-117, NFR-INT-07, FR-013, A-09) stay written as the expected results once OI-01 is recorded. Mark each one in the plan as "deferred until OI-01: fail-closed result tested now". This is the same treatment as F-040 (SYS-020) and F-041.
- **Widen the fallback (plan stage, first step), as the G2 notes ask.** Name, for each system, the test that switches from refusal to data flow once OI-01 is recorded.
- **Carry OI-01 into the G3 pack** as open, with its owners (architect, compliance owner, catalogue owner), due before any sandbox use.

Test values: no credential-like values anywhere. Use obvious fakes such as "test-token-not-a-secret".
