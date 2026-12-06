# spec gate feedback #1

Spec feedback 1 for F-050 (coordinator agent under DLG-001, 6 Dec 2026). The review found 0 blocking issues and the structure is good: stories 1 to 9, the trust strip, the three families, the command bar, the board and matrix views, and the proof by contrast report and screenshots. The 5 clarification defaults (Q1 to Q5) are accepted as written. D-01 to D-04 stand; P-01 and P-02 stay open for the product owner.

One gap: `governance/packs/050-design-system/design-impression-1.md` (the product owner's reference) is listed under Sources but not carried into requirements. Add requirements and acceptance scenarios (Given/When/Then, testable from the synthetic pack) for each row of its table and its "not to take" list. Put each where it belongs: the people directory, work record, social feed or common.

1. **Record title row:** a back link, name and record type, at most one primary action, and a "more" menu, with the sensitivity lock in the trust strip.
2. **Topic and role chips** under the record name. Adding a chip is shown only where the user's role allows it.
3. **A quick-link row on record pages:** Next steps (open commitments), Brief me, Feed and Documents. Each is shown only where the feature behind it is merged; otherwise it is absent, not disabled.
4. **People directory profile card:** an initials avatar; name, position title and organisation; a row of round quick-action icons (log interaction, email, follow), each with an accessible name; then key facts.
5. **Count tiles:** a row of at most four count tiles on person, organisation and work-record pages (for example days since last contact, open commitments, overdue, interactions this quarter).
   - Tiles are neutral.
   - A tile whose number carries a status uses that status's colour, an icon and a word.
   - Counts only: no score, grade, rating or probability about a person or relationship.
6. **Collapsible grouped sections:** an icon and a title, with label-and-value pairs in two columns. Where a series exists, a small trend chart sits beside the facts, with a table equivalent for screen readers. It uses the chart palette tokens.
7. **The assistant column and Ask pane look:**
   - suggested questions as chips;
   - each answer in a card with the AI label and at least one source link;
   - suggested next actions open a draft for a person to review;
   - the assistant never sends or saves.
   F-050 provides the look and the components. The behaviour stays with F-019 and F-028. State the empty and unavailable states.
8. **Conversation list** (social feed family): initials avatar, name, a one-line preview, relative time (exact date on hover or focus) and an unread mark.
9. **Home and dashboard style:** headline counts above a chart, and tables with status pills (colour, icon and word). This is the look only. The Home content carrier stays open (roadmap).
10. **"Not to take" as negative scenarios:** there is no stage bar (the status pill only; the stage path for issue and risk lifecycles stays a PROPOSAL after the pilot); no deal probability, "chances of closing" or next-best-offer; no photos; no decorative multi-colour tiles.

Add each new requirement to the scope coverage table and the style guide page (User Story 8), and list its screenshot in the proof. Keep everything presentation-only, with no new data or behaviour. Where a pattern needs data a merged feature does not provide, show the slot's empty state and name the carrier feature.
