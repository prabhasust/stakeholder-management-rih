# Contract — risk screens (UI)

**Status**: Proposal for G3. Source: FR-008, FR-020, FR-022, FR-024, FR-030, FR-031, NFR-002; FS 9.3 to 9.7 @ Functional
Specification v1.5; design reference section 5; F-051 `design/target.html` (branch `sdd/F-051`, not on the base at plan
stage, R-13). Message wording is **Proposal** (DEC-F023-06), confirmed with G3.

## UI-01 Building blocks (FR-030)

Every screen is built from F-050 primitives in `apps/web/src/shared/components/` (`Card`, `StatusPill`/`StatusChip`,
`SensitivityBadge`, `Chip`, `EmptyState`, `ErrorState`, `LoadingState`, `PrimaryButton`, `SecondaryButton`, `Icon`,
`Tabs`) and F-013 blocks in `apps/web/src/shared/records/` (`RecordList`, `RecordPage`, `RecordHeader`, `RecordForm`,
`ListFilterBar`, `ListSearch`, `ListPager`, `ViewToggle`, `ActionBar`, `DetailSections`, `NotFoundRecord`), styled
only with tokens (no colour, size or spacing literal; lint rule of F-050). At the rebase before G5 the page, card and
section-title parts are replaced by F-051's components (G2 approval note 1). A risk card or list item carries the risk
type strip with an icon and the word "Risk".

## UI-02 Screens

| Screen | Path | Door(s) | Notes |
|---|---|---|---|
| Register, table view | `/risks` | `listRisks`, `getRiskSettings` | columns: title, rating chip, status pill, owner, escalation flag; escalated first; heading "Risks (n)" = `total`; filter bar (owner, status, escalated, level, category, band, role) and title search; "Include closed" = status all; `complete: false` → UI-06 M-14 |
| Register, matrix view | `/risks?view=matrix` | `getRiskMatrix` | 5 × 5 grid, likelihood across (1 to 5), consequence up; each cell a button: count in words ("1 risk", "3 risks", "No risks"), band word, band colour; choosing a cell opens the table filtered to it; arrow keys move between cells, every cell (empty ones too) is focusable; a "Show as a table" toggle shows the same 25 cells as a table |
| Risk page | `/risks/{id}` | `getRisk` | header = highlights panel: rating with band, status pill, owner, escalation ("Escalated to ELT" / "Not escalated"); one primary action (Escalate, or Clear escalation when escalated and allowed, else Edit); sensitivity badge on a restricted risk; sections: Details, Actions, People, Issues and interactions, Escalation history — each list heading counts its rows as returned |
| Risk form (create, edit) | `/risks/new`, `/risks/{id}/edit` | `createRisk`, `updateRisk`, `getRiskSettings` | one column under 768 px; likelihood and consequence as 1 to 5 choices with words; the rating is shown, never an input; category offers active values only; owner picker = F-014 `OwnerPicker` (internal people) |
| Escalate dialog | on the risk page | `escalateRisk` | choose ELT or Board; on success UI-06 M-07/M-08/M-09 |
| Clear dialog | on the risk page | `clearRiskEscalation` | note field required (2,000 characters) |
| Owner, close, archive, link and relation dialogs | on the risk page | `changeRiskOwner`, `closeRisk`, `archiveRisk`, `addRiskPersonLink`, `endRiskPersonLink`, `addRiskRelation`, `endRiskRelation` | role picker offers active roles of the side matching the person |
| Escalated list | `/risks?escalated=true&status=all` | `listEscalatedRisks` | newest escalation first; level, who, when |
| Home "Open risks" card | F-051 Home (at rebase) | `getRiskMatrix?status=open` | full 5 × 5 in the target's style; counts and bands in words; link "Open the risk register"; a user with no visible open risk sees the empty state and no number (FR-031) |

The navigation item `risks` (`packages/navigation-catalogue/navigation-catalogue.ts:86`, `built: false`) becomes
`built: true`, and the pages register through `registerFeaturePage("risks", { ownsSubPaths: true, render })`
(CR-F014-03's mechanism; no change to it).

## UI-03 Showing values (FR-022; FS 9.5, 9.6)

- Status, band, escalation and sensitivity: icon and word, never colour alone. Band colour: `band-colours.ts`
  (`green` → `color.status.good`, `amber` → `color.status.cooling`, `red` → `color.status.risk`; `null` → card
  surface and border tokens, words "No band set"). Text on a coloured cell meets 4.5:1 in light, dark and contrast
  themes (TS-30).
- Dates "27 Nov 2026", Canberra time (F-013 date formatter).
- The word "scope" never shown. The word "rating" only where a risk is shown (G2 approval note 2); never beside a
  person, organisation or relationship, and not in the People section of a risk page.
- Masked description, actions or note: F-050 `MaskedValue` with its words.
- Empty description or actions: "None yet."

## UI-04 Keyboard and responsive (NFR-002; FS 9.7)

Every action by keyboard with visible focus; the matrix is a grid of buttons with arrow-key movement and a table twin;
dialogs trap focus and return it. Widths ≥ 1200 px full shell; 768 to 1199 px navigation as icons; < 768 px bottom bar,
forms one column, matrix scrolls sideways with its table twin offered first.

## UI-05 Person and organisation pages (FR-018; CR-F023-03 on F-014)

F-014's risks list (`LinkedRecordsSection`, risks part) gains an "Open risks only" toggle that keeps rows with status
`open`. No rating, band or the word "rating" on these pages (already true: `LinkedRecord` has no rating, **Observed**
`register-facts.ts:54`).

## UI-06 Messages (plain English; what happened and what to do next)

| Id | When | Words (Proposal) |
|---|---|---|
| M-01 | required field empty | "Enter a {field}." |
| M-02 | likelihood or consequence out of range | "Choose a {field} from 1 to 5." |
| M-03 | retired or unknown category | "That category is no longer in use. Choose another." |
| M-04 | `owner_cannot_own` | "This person can't own this risk. The owner must be able to open the risk and update risks — an engager, an S&E lead or a data steward." |
| M-05 | `escalation_not_allowed` | "Only the risk owner or an S&E lead can escalate this risk or clear its escalation." |
| M-06 | `closed_cannot_escalate` | "This risk is closed, so it can't be escalated." |
| M-07 | escalated, all contacts named | "Escalated to {level}. {n} people will be told." |
| M-08 | escalated, some contacts left out | "Escalated to {level}. {n} people will be told. {m} contacts can't see this risk, so they won't be told." |
| M-09 | `noContactsSet` | "Escalated to {level}. No contact is set for {level} yet, so nobody will be told. Ask your hub administrator to set one." |
| M-10 | same level again | "This risk is already escalated to {level}. Nothing was changed." |
| M-11 | `note_required` | "Add a note to say why the escalation is cleared." |
| M-12 | `escalated_cannot_close` / `escalated_cannot_archive` | "This risk is escalated. Clear the escalation with a note first." |
| M-13 | `record_not_found` | "We can't find that record. Choose another." (same for hidden and missing) |
| M-14 | `complete: false` | "Showing the first 1,000 matching risks. Add a filter to narrow the list." |
| M-15 | `wrong_side_role` | "That role doesn't fit this person. Choose a {side} role." |
| M-16 | 412 conflict | F-013's "Someone changed this first. Nothing was changed." + Reload |
| M-17 | 503 unavailable / 429 throttled / outcome_unknown / log_unavailable | F-013's existing messages (`problem-messages.ts`), input kept |
| M-18 | 403 other | F-013's "You can't do this." with the action named |
| M-19 | matrix cell with no band | "No band set" |

## Sources used

As `plan.md` "Sources used".
