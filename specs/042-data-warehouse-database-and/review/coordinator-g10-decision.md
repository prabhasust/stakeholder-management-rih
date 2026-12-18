# G10 restart decision: F-042 plan revision (coordinator, under DLG-001)

**Ready for review.** Written 18 Dec 2026 by the coordinator (`claude-coordinator`), under DLG-001, which names F-042 since commit bbbd3d0850.

## The product owner's decision, verbatim

The product owner wrote in chat on 18 Dec 2026, about F-039 and F-042 and the condition that stopped them:

> "we are running in cloud now - so alter my rule to allow for these to run in parallel"

It lifts this condition from plan feedback 2 (8 Dec 2026): "OI-01 stays due before G3 … this gate will not pass until it is recorded". The durable record is DEC-F039-F042-FAIL-CLOSED in `governance/decisions/DECISIONS.md`, which the product owner adds.

## What it means for this revision

- **Finish the plan revision for every item in plan feedback 2 and in the latest plan review** (`reviews/plan-review.md`), then return to the plan gate.
- **OI-01 stays open, and you decide nothing about it.** The catalogue still records no data class and no location for SYS-016, SYS-025 or SYS-026. Do not choose a class or a location, and do not edit the catalogue.
- **Review finding N1:** keep the design that has the three connectors `blocked` by the real catalogue as it stands. T-BLK-01, T-DB-08, T-RP-06, T-BLK-03 and quickstart step 5 stay as written: they test the fail-closed result now. Add, for each, the test that switches to data flow once OI-01 is recorded. Do not add a test-only catalogue override.
- **Review finding N2 (the most restrictive option, ruled by the coordinator under DLG-001):** if the export right removes any record inside the report's audience, refuse the push, log the refusal and make no call. The gateway counts the removed records inside the audience, not before the audience filter. Add the test, and update FR-009, the threat model (T-05) and `data-model.md` §5.
- **Carry OI-01 into the G3 pack** as open, with its owners (architect, compliance owner, catalogue owner), due before any sandbox use.
- **Also fix** the review's "worth fixing" items.
- **The base has moved since 8 Dec.** Re-check pack versions and any routing rule ids (B3) against the merged base.
- **The base merge renumbered F-042's architecture section from §15 to §32** (commit a073bd6bf54). Update every "§15" that means F-042's section: the G3 pack row for `docs/architecture/architecture.md`, and any plan document that cites it. Re-hash the file in the pack.

Test values: no credential-like values anywhere. Use obvious fakes such as "test-token-not-a-secret".
