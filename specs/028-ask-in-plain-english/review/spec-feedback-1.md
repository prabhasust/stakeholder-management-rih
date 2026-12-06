# spec gate feedback #1

Spec feedback 1 for F-028 (coordinator agent under DLG-001, 6 Dec 2026). Spec review pass 1: 1 blocking finding. Q1 to Q5 defaults are accepted as written. Q3's reader rule is interim, and the compliance owner confirms it.

**Blocking: Q6 (NFR-DAT-10 against D7).** Decided as an interim choice, the least intrusive option and the one that conflicts with neither source: **option A**.
- F-028 meets "by meaning" through the Ask pane only: the assistant over Dataverse and SharePoint, no separate index. Nothing here builds an index, so the choice is cheap to reverse.
- Keyword global search across the six record types gets a **proposed carrier: F-051** (US6, the Ctrl-K command bar "for search and quick create"). The product owner confirms or names another carrier at replanning. Write this in the spec as a labelled **Proposal**, in the coverage row for NFR-DAT-10 and in OI-01.
- Replace the `[NEEDS CLARIFICATION]` marker with "(assumed - pending review)". Keep Q6 in `clarifications-pending.md`, with the decision and the owner: the product owner with the architect, G02 report before G5.
- Write the G02 report draft to `review/G02-NFR-DAT-10-vs-D7.md`: both texts, their ids, option A as the interim, and what B or C would add. Do not decide the conflict in the spec beyond the interim.

**Worth fixing (decided, all in this round):**
- "Declined" outcome: correct the sentence that F-019 already returns every state. State that the ask route (F-019 contract), the assistant mock and the AI query entry (F-008) gain a "declined" outcome. List it as an open item for the plan: an ADR and a G3 change request, because it is a public API and schema change.
- FR-024: add an opinion prompt naming a person who is not in the pack, a word-for-word compared pair, and an opinion prompt about a person whose records hold a planted opinion marker or hidden-field value. Add them to the count test. They come from the pack generator, never written by hand.
- FR-015 and FR-022: restate NFR-AI-13's seven-year rule for the AI query entry. Say the "saved as a briefing" exception does not apply, because nothing is saved. Name the declined entry's retention as the same seven-year rule; REG-006 stays a candidate for the compliance owner.
- Q5: the suggested-questions list is changed only through the settings that already exist (F-005). Nothing new is built here. Say so in Q5 and FR-002.
- Edge case: if the user signs out or closes the Teams tab with a question in flight, the reply is discarded, never shown and never kept. Add one line and one scenario.
- Keep mechanism wording out of scenarios where the outcome alone will do (advisory).

Do not change any other requirement. Then stop at the spec gate.
