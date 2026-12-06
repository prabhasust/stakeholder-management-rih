# Phase 1a: defects found and how each was fixed

Found by looking at the pictures in this folder and by running the browser tests, 7 Dec 2026. Synthetic data only.

| # | Defect | Fix |
|---|---|---|
| 1 | The toolbar wrapped untidily: two filters per line beside the search box, with a large gap | Search, "Include archived" and the view toggle share the first line; the four filters have the second |
| 2 | With the panel open the table was cut off and scrolled sideways | Beside the panel the table shows name, organisation and status; the rest is in the panel |
| 3 | The panel's close cross took a line of its own | It sits in the top right corner, level with the name |
| 4 | Cards showed a stray "·" when a record had no position | The dot is drawn only between a position and an organisation |
| 5 | Card names were underlined blue-green links, unlike the table | Bold names, underlined on hover |
| 6 | "No stakeholders yet" and "No match" were loose lines of text | Centred in a card, like the error message |
| 7 | A person page said "Person" twice above the name, and its sections touched each other | The second label is kept for screen readers only; sections are spaced |
| 8 | Phone: the detail sheet was cut off on the left | The panel's padding is inside its width |
| 9 | Phone: four full-width filters pushed the list off the first screen | Two filters to a line |
| 10 | Tablet (1024): the table scrolled sideways | Values and headings wrap below 1280 |
| 11 | Accessibility: the two account buttons showed words that their names did not hold (WCAG 2.5.3) | The initials are drawn by the stylesheet; the sidebar button's name includes the role |
| 12 | Organisation page: tabbing out of the Move or Confirm dialog landed on a link that opened a preview, so Escape seemed not to close | The actions follow the details again, as before the redesign |

## Known and left as they are

- The unticked "Include archived" box is white in the dark and contrast sets (the browser's own drawing).
- "Include archived" is a large 32px box: the hub's minimum target size.
- On a phone the table view scrolls sideways inside its card, as before. The card view does not.
- In the full-page pictures the sidebar ends at the first screen height, and the phone's bottom bar appears mid-page. Both
  are how a full-page picture is taken; in the browser they stay in place.
