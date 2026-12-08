# Contract: capture screens (UI)

**Ready for review (G3).** What the user sees, in which state, in which words. The screens follow
`design/design-system.md` §12.3 and §13 and reuse §8's shared components (P21, P3); nothing is restyled inside the
feature. Words are plain English (NFR-UX-04); dates "27 Nov 2026", times in Canberra time; the word "scope" never
appears (FR-031). Every status and sensitivity has a word or icon as well as colour.

## 1. Places

| Place | Where | What | Requirement |
|---|---|---|---|
| Capture inbox (S2) | `/capture-inbox` (navigation item `capture-inbox`, set `built: true` by CR-F018-05) | List of own new items on the left, the review of the selected item on the right; "Add notes" button in the page header | FR-013, FR-014, FR-025 |
| Review screen | Inside the inbox (≥ 1024 px, beside the list); full page with a back link below 1024 px | §12.3 layout (§2 below) | FR-014 to FR-017, FR-020 |
| Add notes form | Dialog from "Add notes" | One text area (at most 4,000 characters, a live count "{n} of 4,000"), "Add to capture inbox", "Cancel" | FR-025 |
| Profile page (S20, capture part) | `/profile`, from the header's user menu "Your profile" (CR-F018-05) | "Calendar matching" card: switch, notice, last change time (while matching is not switched on: the line of CAP-18 and no switch); "Your capture rate" card: date range, matched, confirmed, rate | FR-006, FR-027 |
| Header count | Header control registered by capture (F-010 `registerHeaderControl`) | "Capture inbox" with the count of own new items ("999+" above 999); hidden at 0 | FR-013 |
| Home card | F-051 `registerHomeCard`, registered from Home's lazy chunk (bundle budget) | "To confirm": the count and "Open capture inbox" | FR-013 |
| Timeline place "Save an email" | F-016 `registerTimelineQuickAction` | "Save an email from Outlook": short help text ("In Outlook, open the email and choose Save to Hub.") and "Open capture inbox" | FR-013; F-016 FR-025 |
| Bottom bar (below 768 px) | F-010 reserved `capture` place | "Capture" link to the inbox | FR-026; FS 9.7 |
| Quick log on a phone | F-016 quick action "Log an interaction" | First action on Home and in the bottom bar's More panel below 768 px | FR-026 |
| Interaction page | F-016 page; documents section added (CR-F018-04 part C) | "Documents" list (`listInteractionDocuments`); to the user who confirmed only: each own waiting attachment with its state words, and one line for files that have no reference yet | FR-021, FR-024 |
| Outlook add-in pane | `outlook-add-in/save.html` | "Saving to the hub…", then one of the outcome lines (§3) | FR-001, FR-038, FR-039 |

## 2. Review screen (§12.3, without AI until F-020; Q4)

1. **Page header**: the item's title (serif headline), a muted subtitle "Email from {sender} · {date}" / "Meeting ·
   {date} {start}–{end}" / "Notes added {date}", and a **"Not saved"** pill on the right. No "AI suggestion" pill.
2. **Stepper**: "Source" (done), "Review" (current), "Save".
3. **Card "Original email"** / **"Original meeting"** / **"Your notes"**: a "Source" chip; subject, sender or organiser,
   recipients or attendees, time; the body from `getCaptureItemSource` as plain text (never rendered as HTML; no amber
   highlight until F-020); the attachment row; "Open in Outlook" (only when the source gave an address); the line
   "Source remains linked to the saved record". A note shows its text (profile holders) or "Notes hidden" (masked).
4. **Card "Review record"**: title; type select; date and time; "People and role context" — each matched person with
   organisation and a role select (required), each unmatched address as "Not a known stakeholder" with "Add person"
   only for a role that may add a person (F-014's form), and "Add someone" to search people the user may open;
   summary; notes and stakeholder views (masked without the profile); decisions; outcomes; topics as removable chips;
   "Who can see this" (team choice, pre-selected only with one team) and "Sensitivity" (no pre-selection);
   "Attachments to keep" (tick boxes, inline images unticked, unstorable ones listed "Not saved" with the reason).
   For a note the type select starts empty and the user chooses it. When the item leaves people out, the people
   section says "{n} more people are not listed. Add them with Add someone.". "Attachments to keep" lists every file of
   the opened original; while the item leaves files out and the original has not opened, it says "{n} more files are
   not listed yet. Open the original to choose them." and "Confirm and save" is off.
   No "AI-generated" chip and no follow-up callout.
5. **Action bar**, fixed at the foot: "Nothing is saved until you confirm", "Review source", "Discard" (secondary,
   asks "Discard this item? Nothing from it will be kept.") and "Confirm and save" (primary, amber).

Edits are kept in the page only; they are never saved to the item (FR-015). A failed confirm keeps them (FR-030).
While DEC-F018-13 is not approved there is no add-in, so the empty inbox says "Nothing to confirm. Add notes, or wait
for calendar matching." (while matching is not switched on either: "Nothing to confirm. Add notes to start.") and the
timeline place says "Saving from Outlook is not switched on yet."

## 3. States and their words

| State | Words (exact) | Picture id |
|---|---|---|
| Loading | "Loading your capture inbox…" | CAP-01 |
| Empty inbox | "Nothing to confirm. Save an email from Outlook, or add notes." | CAP-02 |
| Email item | §2 with "Original email" | CAP-03 |
| Meeting item | §2 with "Original meeting" | CAP-04 |
| Note item | §2 with "Your notes" | CAP-05 |
| Paste-notes form | Add notes dialog | CAP-06 |
| Confirm refused (role missing) | "Each person needs a role before you can confirm. Add the missing roles." (F-016 words) with the person named | CAP-07 |
| Masked field | "Hidden" in notes and stakeholder views (F-013 `MaskedValue`) | CAP-08 |
| Source unavailable | "The original can't be opened right now. Try again later. You can still review and confirm." (While files are not listed, the line of §2 point 4 also shows and confirm waits for the original.) | CAP-09 |
| Confirmed | "Saved as an interaction." with "Open the interaction" | CAP-10 |
| Already recorded (closed) | "Already recorded. {Owner} saved this as an interaction." with "Open the interaction" | CAP-11 |
| Already recorded (needs owner) | "Already recorded by {owner}. Ask them to add you. You can dismiss this item." Confirm hidden | CAP-11b |
| Attachment not stored yet | On the interaction: "{file}: Not stored yet. It will be stored while you are signed in." (**Proposal**, plan review pass 3) | CAP-12 |
| Original of a matched meeting while matching is off (source outcome `matching_off`) | "Calendar matching is off, so the original meeting is not opened. You can still review and confirm." While matching is not switched on: "Calendar matching is not switched on yet, so the original meeting is not opened. You can still review and confirm." (**Proposal**, plan review pass 3) | (e2e) |
| "Add notes" refused | "Your role cannot add notes." | CAP-13 |
| Note item that can only be dismissed | "Your role cannot see these notes, so this item can only be dismissed." Confirm hidden | CAP-14 |
| Profile page | Calendar matching card (off, with the notice) and the capture rate card | CAP-15 |
| Automatic reply / No known stakeholder | A chip "Automatic reply" / "No known stakeholder" and "Dismiss" first | CAP-16 |
| Meeting cancelled | Chip "Meeting cancelled" and "Dismiss" first | CAP-17 |
| Calendar matching not switched on | Profile card: "Calendar matching is not switched on yet. Your calendar is not being matched." No switch | CAP-18 |
| Files without a reference yet | On the interaction: "{n} more files: Not stored yet." (final states: "{n} more files could not be stored.") | `tests/e2e/capture-interaction-documents.spec.ts` (TS-49 words) |
| Calendar matching notice | "Calendar matching reads your own calendar's meetings: the subject, times, and attendees' names and work emails. It offers meetings with known stakeholders in your capture inbox after they end. Private meetings are never read. You can turn it off at any time." | (in CAP-15) |
| No rate | "No matched meetings in this period." | (in CAP-15) |
| Save outcomes (add-in) | "Saved to your capture inbox." / "Already in your capture inbox." / "Already recorded as an interaction." / §`x-srih-reasons` words | AI-01 (sandbox, by a person) |
| Teams sign-in failed | "We couldn't sign you in through Teams. Sign in to continue." with "Sign in" | TM-01 |

## 4. Pictures (P21; FR-032; SC-012)

Taken from the system as `npm run start:local` starts it (simulated mode) by `npm run test:e2e:shots-capture` (new
script: `CAPTURE_SHOTS=1 playwright test --config tests/e2e/playwright.config.ts capture-screenshots.spec.ts`, then the
same with `CAPTURE_SHOTS=shipped`). The first run has the calendar matching test switch on (CAP-01 to CAP-17); the
second leaves it as shipped, off, and takes CAP-18.

- every state CAP-01 to CAP-18 at **1440×900** and **390×844**, light theme;
- CAP-03, CAP-04 and CAP-15 also in the **dark** and **contrast** themes at 1440×900 (F-050's three sets);
- written to `specs/018-capture/evidence/pictures/`, with `comparison.md` listing each picture against §12.3 and each
  difference as fixed or recorded with its reason, before G5.

AI-01 and TM-01 in real Outlook and Teams are taken by the person running the sandbox (A-04).

## 5. Keyboard and accessibility

Tab order follows the reading order; the list is a listbox (arrow keys move, Enter opens); every action is a button
or link with a visible focus ring; the fixed action bar never hides the focused field (scroll margin); the stepper is
text with `aria-current="step"`. axe checks run on CAP-02, CAP-03, CAP-06 and CAP-15 (TS-40).
