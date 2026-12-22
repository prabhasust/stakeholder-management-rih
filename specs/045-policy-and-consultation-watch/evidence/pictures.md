# F-045 pictures: W1 to W5 against the design system (T-PIC-01, P21)

**Ready for review.** Pictures: `evidence/pictures/<state>-<set>-<width>.png`, taken 2026-12-18 by `tests/e2e/policy-watch-pictures.spec.ts` from the started system as seeded users (56 files: light at 1440, 1024 and 390; dark and contrast at 1440 and 390; synthetic data only). All 56 exist; the spec fails if one is missing (it did fail first, for the missing pictures).

**What was compared.** Observed: I opened `w1-list-light-1440`, `w2-consultation-q4-light-390` and `w4-receipt-contrast-1440` and compared them with `design/design-system.md`. Every other picture was **not opened by me**; its row says "none seen (not opened; same components as the opened pictures)", which is **Inferred**. A person compares the rest at G5. The differences below are recorded, not claimed as a failing test.

| State | Compared with the design system | Difference |
|---|---|---|
| w1-list | Opened (light 1440) | Long titles wrap and are underlined links, so rows are tall and uneven. The Kind cell breaks the icon and word onto two lines ("Consultation"). Published and Closes dates wrap onto two lines ("13 Dec / 2026"). The Submission column is empty for every row (no receipt recorded yet). No trust strip (the list reply carries no trust facts; plan W1). |
| w2-consultation-q4 | Opened (light 390) | The full-page capture draws the fixed bottom bar (Home, Capture, Ask, More) in the middle of the page, over "Questions for response". This is a capture effect of a full-page screenshot, not a layout fault. Key facts stack label over value (as the plan's description list); fine at 390. Suggested links: Accept and Reject sit under each name; usable. |
| w2-consultation-read-only | None seen (not opened; same components as w2-consultation-q4, with no Accept, Reject or action buttons) | none seen |
| w3-accept-person | None seen (not opened; the shared modal card) | none seen |
| w4-link-by-hand | None seen (not opened; the shared modal card) | none seen |
| w4-receipt | Opened (contrast 1440) | The dialog heading "Record a submission receipt" is plain weight, while section headings on the page ("Suggested links", "Linked issues and people") are bold. The capture was taken with the page scrolled, so the dialog sits over the suggestions list; the page behind is not visibly dimmed in the contrast set (it is black already). Save receipt uses the primary (yellow) button and has clear contrast. |
| w5-issue-page | None seen (not opened; the section is the same component as the one on W2) | none seen |
| w5-person-page | None seen (not opened; same component) | none seen |
| W1 loading | Not taken: the list shows its container while loading and the state lasts a few hundred milliseconds | not taken |
| W1 empty | Not taken: the started system always holds items | not taken |
| W1 no match | Not taken: needs a filter choice; no state hook in the spec | not taken |
| W1 error with Try again | Not taken: needs a store fault; a unit test covers the words (`watch-list.test.tsx`) | not taken |
| W1 latest read failed banner | Not taken: needs a failed read; covered by `read-banner.test.tsx` | not taken |
| W1 row with failed receipt check | Not taken: needs a portal fault; covered by `receipt.test.tsx` | not taken |
| W2 no suggestions | Not taken: every seeded consultation has suggestions for a Q4 user | not taken |
| W2 more not shown | Not taken: needs more than the shown number of matches | not taken |
| W2 submission check failed | Not taken: needs a portal fault; covered by `receipt.test.tsx` | not taken |
| W2 shown-not-stored | Not taken: needs an Executive opening an unstored item | not taken |
| W3 no role chosen | Not taken: a validation state of the dialog; covered by `accept-dialog.test.tsx` | not taken |
| W3 already decided | Not taken: needs a second user to decide first | not taken |
| W3 no longer suggested | Not taken: needs a change under the open page | not taken |
| W3 saving | Not taken: lasts a few hundred milliseconds | not taken |
| W3 store unavailable | Not taken: needs a store fault | not taken |
| W4 not found | Not taken: needs a search with no result; covered by `link-dialog.test.tsx` | not taken |
| W4 role missing | Not taken: a validation state; covered by `link-dialog.test.tsx` | not taken |
| W4 receipt wrong form | Not taken: a validation state; covered by `receipt.test.tsx` | not taken |
| W4 receipt unknown | Not taken: needs a receipt the portal does not know | not taken |
| W4 receipt another consultation | Not taken: needs a receipt of another consultation | not taken |
| W4 receipt portal down | Not taken: needs a portal fault | not taken |
| W5 loading | Not taken: lasts a few hundred milliseconds | not taken |
| W5 error | Not taken: needs a store fault | not taken |

## What this evidence cannot prove

These pictures are simulated early warning: they come from the started system over its mocks, never from a client environment. They cannot prove:

- the format, limits and location of real public sources and portals (the pictures show synthetic items only);
- that a real portal lets a service identity read a person's receipt (the receipt states shown come from the portal mock);
- real Dataverse enforcement of the watch rules (the lists shown are filtered by the records mock's copy of the access rules).

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| design/design-system.md | as on the branch | not computed |
| specs/045-policy-and-consultation-watch/plan.md (P21 screen list) | as on the branch | not computed |
