# plan gate feedback #2

G3 (plan) returned for a second revision for F-020 by the coordinator agent (claude-coordinator), product owner delegate under DLG-001, 10 Dec 2026.

Blocking (review pass 2): the sentiment gate checks a released sign-off record that nothing defines. That came from coordinator feedback item 6, which asked for a record without defining it. The coordinator replaces it with the most restrictive interim option, with no new data source:
1. Outside simulated mode, sentiment Suggest is refused in this build, whatever the administrator enters, until DEC-F020-16 is closed and a later feature defines the sign-off record. In simulated mode the administrator records the sign-off as the spec says (FR-023, Story 5 sc. 3, SC-005). Remove the released sign-off register wording from data-model.md SM-02, plan.md, connector-specification-update.md and the contract privacySignOff, and record the narrowing of FR-023, Story 5 sc. 3 and SC-005 in checklists/spec-changes.md so the spec is re-approved with it visible. Keep a test that Suggest is refused outside simulated mode with any sign-off entered.

Also fix (Worth fixing of pass 2):
2. RS-24e: a refused user-token write on srih_aisuggestion (RS-24a) also raises the security event; add a test for it.
3. Say which component reads CON11_SENTIMENT_CLASS_DECIDED and CON11_LOG_WRITER_CONTROL_VERIFIED, and where each is declared.
4. Put T-07 and R-03 in order in the threat model.
5. Pass 1 items: (a) make discarded unlogged and the AI query entry for discarded_item_closed agree (one entry is written; say so everywhere); (b) say a vague-date or no-owner draft can only be edited, not accepted, and add a T-CNF-02 case; (c) add a duplicate valueId test for ConfirmAiPart.outcomes, since uniqueItems does not enforce it.
