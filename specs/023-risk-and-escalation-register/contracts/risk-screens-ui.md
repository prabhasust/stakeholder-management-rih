# Contract — risk screens (UI)

**Status**: Proposal for G3. Source: FR-008, FR-020, FR-022, FR-024, FR-030, FR-031, NFR-002; FS 9.3 to 9.7 @ Functional
Specification v1.5; plan feedback 1 (the design foundation; F-051 is not on the base at plan stage, R-13). Message
wording is **Proposal** (DEC-F023-06), confirmed with G3, except M-20, whose words the feedback gives.

## UI-01 Building blocks: the shared design foundation (FR-030)

The product owner accepted F-051's design foundation on 7 Dec 2026. Every F-023 screen **composes the shared parts of
`design/design-system.md`**:

| Screen | Shared pattern |
|---|---|
| Every screen and dialog | §8 components; §13 rules |
| Register (table view) and escalated list | §9 list pattern |
| Risk page | §12.1 record-page pattern |
| Home "Open risks" card | §10: F-023 registers the card |

No screen restyles a shared part, and F-023 invents no local styling. The coordinator merges the base, with F-051, into
this branch **before F-023's tasks are approved**. `design/design-system.md` is not in this checkout until then, so the
parts are named here by section and the tasks stage names the components. Where that document differs from the layout
words below (UI-02, UI-04), the design document wins. The F-050 primitives (`apps/web/src/shared/components/`) and F-013
blocks (`apps/web/src/shared/records/`) are the parts in this checkout, and tokens are the only source of colour, size
and spacing (F-050's lint). A browser review at **1440 × 900 and 390 × 844** comes before G5.

**As built (DEC-F023-15)**: F-051's design foundation marks a record's type with a round icon tile and the type word,
not a coloured strip. So a risk row, panel and page carry the icon tile with the word "Risk".

**As built (pr feedback 1, T101; CR-F023-06)**: Home's "Open risks" card is registered in F-051's `open-risks` row.
It composes F-051's `Card`, and its grid is the 5 × 5 one in place of F-051's 3 × 3 illustration. It shows counts
only, so it carries no trust facts.

## UI-02 Screens

| Screen | Path | Door(s) | Notes |
|---|---|---|---|
| Register, table view | `/risks` | `listRisks`, `getRiskSettings` | columns: title, rating chip, status pill, owner, escalation flag; escalated first; heading "Risks (n)" = `total`; title search; filter bar: owner (F-014 `OwnerPicker`), status, escalated, level, category and role (from `getRiskSettings`), band (from its matrix); "Include closed" = status all; `complete: false` → M-14; `matrix: null` → M-20 above the list |
| Register, matrix view | `/risks?view=matrix` | `getRiskMatrix`, `getRiskSettings` | 5 × 5 grid, likelihood across (1 to 5), consequence up; each cell a button: count in words ("1 risk", "3 risks", "No risks"), band word, band colour; choosing a cell opens the table filtered to it; arrow keys move between cells, every cell (empty ones too) is focusable; a "Show as a table" toggle shows the same 25 cells as a table; `complete: false` → M-14; `matrix: null` → M-20, cells neutral with counts and no band |
| Risk page | `/risks/{id}` | `getRisk` | header = highlights panel: rating with band, status pill, owner, escalation ("Escalated to ELT" / "Not escalated"); one primary action (Escalate, or Clear escalation when escalated and allowed, else Edit); sensitivity badge on a restricted risk; sections: Details, Actions, People, Issues, Interactions, Escalation history. People, Issues, Interactions and Escalation history each head with their own number (`counts`, FR-008); `complete: false` → M-21 |
| Risk form (create, edit) | `/risks/new`, `/risks/{id}/edit` | `createRisk`, `updateRisk`, `getRiskSettings` | one column under 768 px; likelihood and consequence as 1 to 5 choices with words; the rating is shown, never an input; category offers active values only; owner = F-014 `OwnerPicker` (internal people). On create only, as F-014's forms do: **Team** (F-014's `TEAM_CHOICES`, "Network" or "Retail-facing", no default; sent as `scope`, and a refusal naming `scope` shows on Team) and **Sensitivity** (starts at General). `matrix: null` → M-20 beside the rating |
| Escalate dialog | on the risk page | `escalateRisk` | choose ELT or Board; on success M-07, M-08 or M-09 |
| Clear dialog | on the risk page | `clearRiskEscalation` | note field required (2,000 characters) |
| Owner, close and archive dialogs | on the risk page | `changeRiskOwner`, `closeRisk`, `archiveRisk` | owner = `OwnerPicker` |
| Link and relation dialogs | on the risk page | `addRiskPersonLink`, `endRiskPersonLink`, `addRiskRelation`, `endRiskRelation` | shown when `mayLink`. Person picker: F-014 `searchStakeholders`, people only. Role picker: `getRiskSettings.roles`, active roles of the side matching the card's `personType` (external → stakeholder, internal → client). Issue and interaction pickers: F-013 `POST /api/v1/records/issue/search` and `/api/v1/records/interaction/search`. Ending sends the entry's `version` as `If-Match` |
| Escalated list | `/risks?escalated=true&status=all` | `listEscalatedRisks` | newest escalation first; level, who, when |
| Home "Open risks" card | Home, `design-system.md` §10 | `getRiskMatrix?status=open`, `getRiskSettings` | full 5 × 5; counts and bands in words; link "Open the risk register"; a user with no visible open risk sees F-051's empty state and no number (FR-031); `complete: false` → M-14; no matrix row → M-20, cells neutral |

The navigation item `risks` (`packages/navigation-catalogue/navigation-catalogue.ts:86`, `built: false`) becomes
`built: true`, and the pages register through `registerFeaturePage("risks", { ownsSubPaths: true, render })`
(CR-F014-03's mechanism; no change to it).

## UI-03 Showing values (FR-022; FS 9.5, 9.6)

- Status, band, escalation and sensitivity: icon and word, never colour alone. Band colour: `band-colours.ts`
  (`green` → `color.status.good`, `amber` → `color.status.cooling`, `red` → `color.status.risk`; `null` → card
  surface and border tokens, words "No band set"). Text on a coloured cell meets 4.5:1 in light, dark and contrast
  themes (TS-27).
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
| M-03 | `retired_value` or unknown category or role | "That {field} is no longer in use. Choose another." |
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
| M-14 | `complete: false` on the register or matrix (the 1,000-risk cap, or a role's links cut off) | "This may not show every matching risk. Add a filter to narrow it." |
| M-15 | `wrong_side_role` | "That role doesn't fit this person. Choose a {side} role." |
| M-16 | 412 conflict | F-013's "Someone changed this first. Nothing was changed." + Reload |
| M-17 | 503 unavailable / 429 throttled / outcome_unknown / log_unavailable | F-013's existing messages (`problem-messages.ts`), input kept |
| M-18 | 403 other | F-013's "You can't do this." with the action named |
| M-19 | matrix cell with no band | "No band set" |
| M-20 | no matrix row (`matrix: null`) | "The risk matrix is not set up yet. An administrator sets it." |
| M-21 | `complete: false` on a risk page | "Some lists on this page show only the first 200 entries." |
| M-22 | `risk_archived` | "This risk is archived, so it can't be changed." |
| M-23 | `already_related` | "That is already linked to this risk. Choose another." |
| M-24 | `not_escalated` | "This risk is not escalated. Reload the page." |
| M-25 | `matrix_invalid`, `contact_not_hub_user` (no screen here; F-034) | "That setting could not be saved. Check the {field} and try again." |
| M-26 | `not_on_this_risk`, or the risk is gone (404) | F-013's not-found words, with Reload |
| M-27 | text over its limit: title 200, description and actions 4,000, clearing note 2,000. Said before anything is sent; what was typed or pasted is kept | "The {field} can be up to {n} characters. Shorten it." |
| M-28 | `complete: false` on Home's "Open risks" card, which has no filter | "This may not show every matching risk. Open the risk register to narrow it." |

## Sources used

As `plan.md` "Sources used".
