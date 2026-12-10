# plan gate feedback #2

Plan feedback 2 for F-018. Coordinator agent, product owner delegate under DLG-001. 8 Dec 2026, 15:18.

Fix N1 and N2 and every "Worth fixing" point in `reviews/plan-review.md` pass 2.

- **N1. Change the interim to C: calendar matching is not switched on** until the owner, as security lead, records yes or no to DEC-F018-27.
  - Build the matching code and its tests behind the switch, so that a "yes" needs no redesign.
  - Correct the G3 pack: under C, no calendar is read by matching. Hand-saved meetings (FR-038) are unaffected.
  - Put DEC-F018-27 in G3 pack §8 as the security lead's decision, with OI-02, OI-09 and OI-10. Note FR-041 and Story 3 scenario 17 as "amended for the opt-in table if the security lead says yes".
  - The coordinator does not decide it.
- **N2. No attachment is lost. Do not record an exception.** Every storable file the user keeps is stored.
  - Files beyond what fits in the confirm change set get their waiting references in follow-up change sets, written after the interaction is saved. Use the same idempotent keys, so that a retry never doubles one and a failure is retried by the normal attachment retry.
  - State the arithmetic for the largest case and test it.
  - Remove "Decided" from DEC-F018-15's cap, or re-word it to match this.
- **Worth fixing:** all accepted as written. Make the 4,000-character sum hold at the worst case, with a test.
