# F-050 design impression 1 (product owner reference, 6 Dec 2026)

**Ready for review.** The product owner shared a screenshot of a commercial AI-native CRM's record page as an
**impression** of the outcome they want from F-050. Following design-reference.md section 2 and decision 4, the
image is not kept in the repository. This note records the patterns to take, in words, and how each lands in the hub.
Take patterns only: never the product's name, logo, colours, icons, wording or exact layout.

## What the impression says overall
- A **dense but calm, information-rich record page**: much is visible at once without feeling cluttered.
- **Three zones side by side**:
  - a profile card on the left;
  - a tabbed workspace in the centre, with metric tiles, grouped sections and small charts;
  - an **AI assistant panel** on the right.
- **Small, crisp type**, thin dividers, rounded cards, generous gutters and a white canvas. One strong action button.
- **Data made visual**: big-number tiles, sparklines and trend lines sit next to the facts they explain.

## Patterns to take, and where they land

| # | Pattern in the impression | In the hub (F-050) | Family |
|---|---|---|---|
| 1 | Record title row: back arrow, record name, one primary Save, a lock icon, a "more" menu | Record header: back link, name, record type, **one** primary action, the sensitivity lock in the trust strip, a more menu | Common |
| 2 | Tag chips under the title with "add tag" | Topic and role chips under the name; adding one is allowed only where the role permits it | Common |
| 3 | A quick-link row (next steps, playbook, feed, attachments) | Quick links: Next steps (open commitments), Brief me, Feed, Documents | Common |
| 4 | Left profile card: photo, name, a key line, a row of round contact action icons, then key fields | People directory profile card: **initials avatar, never a photo**; name, position title, organisation; round action icons (log interaction, email, follow); then key facts | People directory |
| 5 | Tabs across the centre (overview, history, engagement …) | Tabs: Summary, Details, Roles seen, Timeline, Commitments, Documents | Common |
| 6 | A row of four solid-colour metric tiles with big numbers | A row of up to four **count tiles** (e.g. days since last contact, open commitments, overdue, interactions this quarter). The tile is neutral, and colour is used only when the number carries a status (overdue = alert colour, with icon and word). Counts only: **no score, grade or probability about a person** (design-reference.md section 2) | Work record, People directory |
| 7 | Grouped sections with a small coloured icon and a title, holding label-and-value pairs and a sparkline | Collapsible sections with an icon and a title. Label-and-value pairs in two columns. A small trend chart where a series exists (e.g. interactions per month), with a table equivalent for screen readers | Common |
| 8 | Right-hand AI assistant panel: greeting, suggested question chips, chat bubbles, an answer card, then suggested next actions as chips | Assistant column and Ask pane (F-019, F-028): suggested questions as chips; each answer in a card with the **AI label and its sources**; suggested next actions open a **draft for a person to review**; nothing is sent or saved by the assistant | Common (AI) |
| 9 | A side list of conversations with avatars, names, a preview line and a time | Light social feed pattern: correspondence and interaction list with initials avatars, a preview line, relative time and an unread mark (F-016, F-018) | Social feed |
| 10 | A dashboard card with headline numbers over a line chart, and a data table with status pills | The Home and dashboard style (S1, S14): headline counts above a chart, and tables with status pills (colour, icon and word) | Work record |

## Patterns NOT to take
- **The chevron stage bar across the top.** Design-reference decision 1 says no stage bar in the MVP; status is a pill. PROPOSAL for the product owner: a stage path for issue and risk lifecycles after the pilot.
- **Deal probability, "chances of closing", next-best-offer and campaign metrics.** These are sales ideas outside the Functional Specification. The assistant never predicts or scores a person or relationship.
- **Photos of people.** Initials only.
- **Bright multi-colour tiles used as decoration.** In the hub, colour carries meaning.
- The product's name, logo, orange-and-blue colours, icon set and exact layout.

## How F-050 should use this
- The spec states the outcome in these patterns and writes acceptance scenarios for each row of the table above. For example: "the record header shows at most one primary action", "a count tile that shows an overdue number uses the alert colour, an icon and a word", and "every assistant answer card shows the AI label and at least one source link".
- The plan picks the components in the F-013 framework that each row extends.
- The tasks build them, with before-and-after screenshots for the G5 pack.
