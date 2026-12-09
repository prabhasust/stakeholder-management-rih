**Needs input** (pictures to be retaken in theme version 3)

# F-018 screen pictures against design-system.md 12.3 and theme version 3 (T074)

Pictures taken by `npm run test:e2e:shots-capture` in simulated mode, with synthetic data. Every picture in this folder
was opened and looked at. `-whole` is the whole page (the window made as tall as the page).

## Read this first: these pictures are NOT in theme version 3

This branch has the theme version 3 design text but not the code that applies it (F-052, merged to the base branch
after this branch started). Every picture shows the **previous theme**: green sidebar, serif page titles, amber primary
button, larger type. So section 0 of the design system could not be compared. After the base branch is merged in, the
pictures must be taken again and looked at again before G5. This feature adds layout rules only, with tokens only, so it
should take the new theme. That is an inference, not something seen.

## Fixed after looking at the pictures

| What looked wrong | Seen in | Fix |
|---|---|---|
| Each person had a tall stack of buttons with long names; "Remove" wrapped alone and sat unevenly | CAP-03, 04, 07 | Short button words (the full name stays for a screen reader); the role on one line, both buttons side by side below it |
| Topics to add were one tall column of buttons | CAP-03, 04, 05 | Even columns, "+ name", with room above and below two-line names |
| On a phone the action bar took three rows and slid under the shell's bottom bar | every review at 390 | One row of three buttons, above the bottom bar |
| The search box hint was cut short ("records and to…") when the header shows a count | 1440 | The "Ctrl K" mark is dropped below 1600 px when the count shows |
| Items that can only be dismissed still showed an editable form that could never be saved | CAP-11b, 14 | No form on those items |
| Warning text sat below and away from its icon, in an over-tall box | CAP-11b, 14 | Text beside the icon |
| Calendar matching said "Off" twice | CAP-15 | The line under the switch shows only "On since …" |
| Empty gap above the steps of a saved item on a phone | CAP-11 at 390 | The empty marks box takes no room |
| The profile picture showed matching "On" where the state wanted is "off"; the sticky bar was drawn across the middle of whole-page pictures | CAP-15, whole pages | Fault in the picture script, not in the product |

Fixed in a second pass (9 Dec). The pictures were retaken with `npm run test:e2e:shots-capture` (40 and 2 passed), and
CAP-05, 08, 11b, 14, 16, 16b and 17 were opened and looked at:

| What looked wrong | Seen in | Fix |
|---|---|---|
| On a marked item "Confirm and save" was still the main button | CAP-16, 16b, 17 | "Discard" is first and is the main button; "Confirm and save" is a plain button |
| The bar said "Nothing is saved until you confirm" where nothing can be confirmed | CAP-11b, 14 | The line shows only when confirm is offered |
| A long note showed twice | CAP-05 | The text is in the Notes box only; the "Your notes" card says where it is |
| The two masked fields sat in tall gaps under their labels | CAP-08 | Label and value as F-013's other forms lay them out |

Three of these fixes are in files other features own (`PeopleGrid`, `TopicChooser`, their styles, `shell.css`,
`SecondaryButton`), so the interaction form and the header look different there too.

## Each picture against 12.3

| Picture | Compared with 12.3 and the UI contract | Differences left (numbers below) |
|---|---|---|
| CAP-01 loading | Title, loading words, skeleton rows | none |
| CAP-02 empty | One line and "Add notes" | 6 |
| CAP-inbox | List with icon, title, kind and date | 8, 9 |
| CAP-03 email (also dark, contrast) | Headline, subtitle, "Not saved", stepper, "Original email" with Source chip, attachments, linked line, form, action bar | 1, 2, 3, 4, 5, 7, 10, 11 |
| CAP-04 meeting (also dark, contrast) | As CAP-03 with "Original meeting"; unknown attendee with "Add person" | 2, 4, 7, 11 |
| CAP-05 note | "Your notes" card pointing to the Notes box; type starts empty | 2, 9, 12 |
| CAP-06 add notes | Dialog with count, Cancel and "Add to capture inbox" | 13 |
| CAP-07 role missing | Message under the people, names given; typing kept | none |
| CAP-08 masked | "Hidden" in notes and stakeholder views | 14 |
| CAP-09 source down | The exact words; form and confirm still usable | 15 |
| CAP-10 confirmed | "Saved as an interaction." and the link | none |
| CAP-11 already recorded | The exact words and the link | 17 |
| CAP-11b needs owner | The exact words; no confirm | 18 |
| CAP-12 not stored yet | The exact words on the interaction page | 19 |
| CAP-13 add notes refused | The exact words in the dialog; text kept | none |
| CAP-14 dismiss only | The exact words; "Notes hidden"; no confirm | 18 |
| CAP-15 profile (also dark, contrast) | Matching card off with the notice; rate card with three figures | 4, 11 |
| CAP-16, 16b marked | Chip; the dismiss action ("Discard") first and the main button | 8, 20 |
| CAP-17 cancelled | Chip; the dismiss action ("Discard") first and the main button | 20 |
| CAP-18 not switched on | The exact words, no switch | none |

## Differences left, with the reason

1. No "Open in Outlook": the contract shows it only when the source gives a web address, and the mail connector gives none.
2. No "AI suggestion" pill, "AI-generated" chip, highlighted text, citations or follow-up callout: F-020 adds them (Q4).
3. The attachment tick box is much larger than its text: it takes the shared minimum target size.
4. Date boxes show the browser's own format (06/12/2026), not "6 Dec 2026": native date inputs, as on other forms.
5. On a phone the review is very long (about 3,300 px), and the header, title and back link fill the top third.
6. The words differ from contract section 3, which speaks of saving from Outlook: there is no add-in yet (DEC-F018-13); section 2 gives these words.
7. Topics are chips only once chosen; before that they are "+ name" buttons.
8. The list shows "Automatic reply" indented under the date, and on the selected row the chip blends into the background. "No known stakeholder" is not on the list row, because it is worked out when the item is opened.
9. A note's list title is "Notes added 9 Dec 2026" and its headline is "Pasted notes".
10. Two serif headings stack: the page title and the item title.
11. In dark and contrast themes the date box's calendar icon can hardly be seen, or not at all. App-wide, not capture's.
12. Contract section 2 says the "Your notes" card shows the note's text. While the form is offered the text is shown in
    the editable "Notes" box instead, so it appears once. The card still shows it, or "Notes hidden", when there is no form.
13. On a phone the dialog opens scrolled to the end of a long note.
14. "Hidden You don't have access to this field." still reads as one line. Capture uses F-013's `MaskedValue` as it is
    meant to be used (the value of a labelled field, no options); the component itself puts only a space between the word
    and the sentence, on every record page. Changing it is a change to F-013's shared component, not made here.
15. "Review source" is offered although the original cannot open; it moves to the card that says so.
16. (not used)
17. A reopened, already recorded item can show the saved interaction's time (11:00 am) where the first view showed the meeting's (9:00 pm).
18. The button says "Discard" (contract section 2) while the contract's own messages say "dismiss". One label is used
    on every item; for the product owner.
19. This state is answered for the page by the picture script, so its source ("Calendar event") and its file list do not belong together.
20. A marked item still shows the full form, because it may still be confirmed.

States answered for the page by the script, not produced by a real fault: CAP-01, 08, 09, 12, 13, 14, 15 (the "off"
switch) and 17. The faults themselves are proved in `tests/integration/capture-faults.test.ts`.

## Sources used

| Path | Version | Hash |
|---|---|---|
| design/design-system.md (sections 0, 12.3) | as in this branch | not computed |
| specs/018-capture/contracts/capture-screens-ui.md (sections 2 to 4) | as in this branch | not computed |
