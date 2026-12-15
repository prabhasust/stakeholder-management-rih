# UI contract: the Briefings page and the briefing pack page (F-030)

**Ready for review (G3).** What the screens show, their roles and names, and the test ids. Pattern: `design/design-system.md` §12.2 (merged with F-051) less the parts FR-031 drops. Components: shared ones only (§8, §12.5). The new shared components are listed in §5.

## 1. Places and paths

| Place | Path | Shown to |
|---|---|---|
| Briefings page | `/briefings` | any business role (nav item `briefings`, now built) |
| Pack page | `/briefings/for/<kind>/<id>` (`kind` = `person`, `organisation`, `issue`, `meeting`) | any business role |
| **Brief me** on person and organisation pages | F-014 `QuickLinkRow` (CR-F030-05) | as F-014 decides (role allows the `briefings` item) |
| Home tile "Prepare a briefing" | `/briefings` | as F-051 |

The administrator roles get no nav item, no tile, no **Brief me** and no page content. The page shows "You do not have access to briefings." and makes no request that returns records (FR-014).

## 2. Briefings page (`data-testid="briefings-page"`)

- **"Brief me on an issue"**: a search box (`role=searchbox`, label "Find an issue", 1 to 100 characters), then a list of titles each with **Brief me** (`listBriefingIssues`). It is there until F-022's issue page exists (B7).
- **"Your upcoming meetings"**, depending on `MeetingsState`:
  - `switched-off`: the section is not shown at all (Story 2 scenario 7);
  - `not-opted-in`: the message `MSG-CAL-OFF`;
  - `listed`: each meeting with its subject, day and time, and **Brief me**.
- People and organisations are briefed from their own pages; the page says so in one line, with a link to the register.

## 3. Pack page (`data-testid="briefing-pack"`)

**Before generating**: a filter form (`role=form`, name "Briefing filters") with:
- Time frame: a `select` of the five `TimeFrame` values in words, default "Last 6 months";
- Role filter: a checkbox group "All roles" (default, checked) plus one box per stakeholder-side role;
- **Generate** (primary).

The form is in the page, not a dialog.

**Header** (`RecordHeader`):
- serif headline "Briefing", the subject's title, the date and time generated;
- `StatusPill` "AI draft" or "Reviewed — {name}, {date}";
- `SensitivityBadge` of the pack's level;
- **Preview** (secondary);
- **Export** (primary, a menu with "Word" and "PDF"), present only when `canExport`;
- **Mark reviewed**, present only when `offersAiActions` (the create right), and enabled only when `canMarkReviewed`;
- `SimulatedDataMarker`.

**Layout by width (FS §9.7, A-08)**:
- ≥ 1200 px: "In this brief" section list | document | side panel;
- 768 to 1199 px and < 768 px: the document first; "In this brief" and the side panel open from buttons in the header ("Sections", "Evidence").

**"In this brief"** (`DocSectionNav`): the eight sections in order, each a link to its heading, with the count of lines.

**Document** (`role=document`):
- a serif title, then each section as `h2`;
- "None recorded" where `noneRecorded`;
- each line as a list item with its label word:
  - "From records": a plain row;
  - AI: an `AiDraftRow` (highlighted, `AiLabel` icon and word, **Confirm**, **Edit**, **Remove**, while `ai-draft` or `ai-edited`), and "AI, confirmed" afterwards;
- numbered citations (`CitationLink`, `[n]`);
- Open commitments as a table (Title | Owner | Due | Overdue, with "Overdue" as a word);
- Unverified key contacts carry the word "Unverified".

**Side panel**:
- **Evidence review**: "{n} statements from records" and "{m} AI statements to confirm", each a button that moves focus to the first such line. The message-guard comparison is not built; its place is an empty region kept for FS-R2-21 (FR-013).
- **Source preview**: for the selected line, each source's title, kind and sensitivity, with **Open source** (a link to `link`) or the words "No page yet".

**Notices** (`Callout`, `role=status`), in the document above the first section. Each `PackNotice` has one fixed message (§4).

**Edit**: the line's text becomes a `textarea` (label "Edit AI statement", 1 to 2,000 characters), with **Save** and **Cancel**. **Save** calls `actOnAiLine` `edit`; the line stays "AI draft".

**Preview** (`role=dialog`, name "Preview"): the pack laid out as the file would be (status, labels, sources, sensitivity on every page area), with no controls. **Close** returns focus to **Preview**. No file is made.

**Leaving** (route change or `beforeunload`) while a pack is shown gives the message `MSG-NOT-KEPT` (FR-018).

## 4. Fixed messages (one list: `apps/web/src/features/briefings/briefing-messages.ts`; Year 8; what happened and what to do)

| Id | Text |
|---|---|
| `MSG-AI-OFF` | "AI summaries are switched off. Everything below comes from records." |
| `MSG-AI-UNAVAILABLE` | "AI summaries are not available right now. Everything below comes from records. Try again later." |
| `MSG-AI-NOT-FOR-ROLE` | "AI summaries are shown only to people who can review them. Everything below comes from records." |
| `MSG-AI-LEFT-OUT` | "Some AI statements are not shown because they would draw on more restricted records." |
| `MSG-DROPPED-ACCESS` | "Some lines are not shown because of your current access." |
| `MSG-LINES-CHANGED` | "Some lines are not shown because their records changed after you reviewed them." |
| `MSG-POSITION-CHANGED` | "A position has changed since the review, so it is not included." |
| `MSG-INVITEES` | "Some people invited to this meeting are not covered." |
| `MSG-PACK-SHORTENED` | "This briefing is shortened because it is very long. Each section says how many lines are not shown. Open the source records for the full list." (shown for the notice `pack-shortened`; each cut section also says "N more lines are not shown.") |
| `MSG-CAL-OFF` | "To brief from a meeting, switch on calendar reading in your profile. You can still brief on a person, organisation or issue." |
| `MSG-NOT-KEPT` | "This briefing is not kept. If you leave, you will need to brief again." |
| `MSG-EXPORT-REFUSED` | "This briefing uses records your role does not let you export. You can still read it here." |
| `MSG-ENDED` | "This briefing has ended. Brief me again." |
| `MSG-CONFIRM-FIRST` | "Confirm or remove every AI statement before you mark the briefing reviewed." |
| `MSG-NO-SOURCE` | "There is nothing to review: no records were found for this briefing." |
| `MSG-HUB-UNAVAILABLE` | "The briefing could not be made right now. Try again in a few minutes." |
| `MSG-NO-ACCESS` | "You do not have access to briefings." |

## 5. New shared components (for later features; `apps/web/src/shared/theme-components/`)

`DocSectionNav` (section list with counts), `CitationLink` (numbered citation button that selects a source), `AiDraftRow` (highlighted AI row with the AI label and its three actions). Tokens only, no colour alone (NFR-UX-04).

## 6. Invariants (tests: `test-strategy.md`)

1. Text is rendered as text, never as HTML. The only links are citations' **Open source** and the page's own controls.
2. The page never decides `canMarkReviewed`, `canExport` or a line's state; it shows the service's values.
3. Nothing of a pack is written to `localStorage`, `sessionStorage`, IndexedDB, the URL or the history state.
4. Every request carries one request id per user action (FR-026).
5. Labels and status are words, not colour alone, and are read by screen readers.
