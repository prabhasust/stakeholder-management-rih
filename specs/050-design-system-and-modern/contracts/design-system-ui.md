# UI contract: design system, families and style guide (F-050)

**Status**: contract for G3; written before code (P5). Extends F-013 `contracts/building-blocks-ui.md` and F-014
`contracts/register-screens-ui.md` (CR-F050-02 part B, CR-F050-03 part B). Words are quoted exactly; a test asserts
them. Every component takes tokens only (FR-043); every state of FE-13 (loading, empty, error, AI unavailable) has a
component test (FE-35). Elements are found by role and accessible name first; `data-*` hooks below are for the few
checks a role cannot make (colour tokens, icon names).

## 1. Common rules (all components)

| Id | Rule | Source |
|---|---|---|
| UI-C1 | Colour, size, spacing, radius, elevation, motion only from semantic or component tokens; no literal (token-use check, R-11) | FR-002, FR-043, FE-26 |
| UI-C2 | Every focusable element shows the one ring: `outline: var(--focus-ring-width) solid var(--color-focus-ring); outline-offset: var(--focus-ring-offset)` | FR-009 |
| UI-C3 | Every meaning colour (status, overdue, sensitivity, AI) comes with an icon and a word; forced colours keep both | FR-001, NFR-UX-04 |
| UI-C4 | Durations from `motion.duration.*`; under `prefers-reduced-motion: reduce` every duration is 0 and the shimmer is off | FR-007 |
| UI-C5 | Interactive targets at least `size.target.min` (32 × 32 CSS px) in both densities | FR-008, DEC-F050-01 |
| UI-C6 | User text and settings text rendered as React text, never as markup (no `dangerouslySetInnerHTML`; a source scan fails on it) | FE-20, NFR-SEC-D08 |
| UI-C7 | Dates "27 Nov 2026"; times in Canberra time (F-013 `format/date-time.ts`, reused) | FR-048, FS §9.6 |
| UI-C8 | No word "scope" or "persona" in any F-050 text (a text scan fails on it) | FR-048, FS §9.6 |
| UI-C9 | "Absent, not disabled": a control whose feature is not merged, or whose right the reply does not allow, is not rendered | FR-053 to FR-056, FR-059 |
| UI-C10 | Layout per FS §9.7: ≥ 1200 px full; 768–1199 navigation icons, Ask pane overlays; < 768 one column, record columns stack details → timeline → assistant; board, matrix and organisation chart open in their table or list view (Proposal, FR-049) | FR-049 |

## 2. Component tokens (naming rule)

`component.<primitive>.<part>[.<state>]`, each a reference to one semantic token (`contracts/design-tokens.schema.json`
`components`). Examples: `component.chip.border.status-risk` → `color.status.risk`; `component.avatar.background` →
`color.avatar.background`; `component.card.elevation` → `elevation.1`; `component.preview.elevation` → `elevation.2`;
`component.dialog.elevation` → `elevation.3`; `component.button.primary.background` → the token the contrast report
names in `buttonBackgroundToken`. The full list lives in `packages/design-tokens/component-tokens.ts`; TS-02 checks each
resolves to a semantic token in all three sets.

## 3. Primitives (FR-013; one shared implementation each, `apps/web/src/shared/components/`)

| Id | Primitive | Contract | Reuses |
|---|---|---|---|
| UI-01 | `Avatar` | Initials only (`initials.ts`: first letter of first and last word; one letter for a one-word name; a hyphenated part counts as one word); neutral `color.avatar.background`; sizes small, medium, large; `aria-hidden="true"` beside a visible name, else `role="img"` with the full name as accessible name. No `<img>`, no `src` prop | New; replaces F-013 `RecordHeader` initials |
| UI-02 | `Chip` (role, topic) | Neutral border; several allowed; role chip text "<Role name> · <count>" with last date on focus and to a screen reader; never phrased as the person's own role | F-013 `RoleChip`, `chip-style` → CSS class |
| UI-03 | `StatusPill` | Colour + icon + word (`status-tones.ts`); radius `radius.pill` | F-013 `StatusChip` (renamed export kept as alias for merged code) |
| UI-04 | `SensitivityBadge` | Lock icon + level name for Sensitive and Ministerial – restricted; "General" in words for general | F-013 |
| UI-05 | `AiLabel` | Small "AI" tag with icon beside a field value until confirmed | F-013 |
| UI-06 | `SourceLink` | Icon + words of `trust.source`; a link only when `sourceLink` is not null | F-013 |
| UI-07 | `Card` | Title, one sentence, metadata row, **Open** link; `elevation.1` | F-013 |
| UI-08 | `RecordHeader` | See UI-20 (title row) and UI-21 (band) | F-013 |
| UI-09 | `Tabs` | WAI-ARIA tabs: Left/Right move, Home/End first/last, automatic activation; tabs absent when their feature is not merged | New |
| UI-10 | `EmptyState` | One sentence and one action | F-010 `shell/EmptyState` |
| UI-11 | `ErrorState` | What happened and what to do next | F-013 |
| UI-12 | `Skeleton` | Shape of the content; `aria-busy="true"` on the region and a polite live message "Loading…"; reserves the content's size so CLS ≤ 0.1; no shimmer under reduced motion | F-013 `LoadingState` |
| UI-13 | `PreviewCard` | See UI-30 | New |
| UI-14 | `TrustStrip` | See UI-03a | New |

### UI-03a Trust strip (FR-017, FR-018)

Order, always: (a) sensitivity (UI-04), (b) `trust.whoCanSee` as text, (c) source icon and words (§3.2 of the data
model) with `SourceLink` when set, (d) checked words (§3.3) with `AiLabel` when `ai-suggested`, and "Unverified" in
words while `trust.unverified`. Same component and order on record page, card, feed item, quick-view drawer and
preview card. Region with accessible name "About this record". Never a person's name, never "scope".

## 4. Common patterns (design impression rows; FR-053 to FR-060, FR-062)

| Id | Pattern | Contract |
|---|---|---|
| UI-20 | Title row (FR-053) | Back link "Back to <list name>", record name (`font.size.title.1`), record type in words, at most one primary button (absent when not allowed), "More actions" menu button. No lock icon in the row |
| UI-21 | Header band (FR-023) | Large avatar or type icon, name, position title, organisation link (with preview), status pill, owners, trust strip; highlight row of at most 4 facts not already in the band (DEC-F050-03); a fact the user may not see: "Hidden" with lock icon |
| UI-22 | Chips row (FR-054) | Topic and role chips under the name; "Add" chip control only where a merged feature provides the door and `allowedActions` holds `edit` (none in this build) |
| UI-23 | Quick-link row (FR-055) | Up to four: **Next steps** (F-021), **Brief me** (F-030), **Feed** (F-035), **Documents** (F-024); each only when its feature has registered its page and the role allows; none in this build |
| UI-24 | Profile card (FR-056) | Avatar, name, position title, organisation; round icon buttons "Log an interaction", "Email", "Follow" with accessible names, each absent until its carrier is merged (Email: OI-F050-04); then key facts. No photo |
| UI-25 | Count tiles (FR-057) | At most 4; number (`font.numeric`) + label on `color.surface`; a status-bearing number uses its status colour, icon and word; counts or day counts only |
| UI-26 | Grouped section (FR-058) | Heading button with icon and title, `aria-expanded`, Enter/Space toggle; two-column label/value list (`<dl>`); `TrendChart` beside it when a series exists: inline SVG with `role="img"` and label, plus a visually hidden table; none when no series |
| UI-27 | Tabs on a record page (FR-059) | From Summary, Details, Roles seen, Timeline, Commitments, Documents. Person page in this build: Summary, Details, Roles seen (F-014's Roles seen panel is the tab's content, DEC-F050-08); Timeline (F-016), Commitments (F-021), Documents (F-024) absent |
| UI-28 | Assistant column and Ask pane look (FR-060, FR-021) | Suggested questions as chips; each answer a card with `AiLabel` and at least one `SourceLink`; next actions as chips that open a draft for review; never sends or saves. Empty: "Ask a question to get started." Unavailable: "The assistant is not available right now. You can keep working. Try again later." Pane: right side, beside the page ≥ 1200 px, overlay 768–1199; focus in on open, back on close; not shown until F-028 switches it on |
| UI-29 | Dashboard style (FR-062) | Headline count tiles above a chart, table below with status pills; style guide only |

### UI-30 Hover preview card (FR-016, FR-027)

Opens after the pointer rests 400 ms on, or keyboard focus moves to, a person or organisation link (`InAppLink` with
`previewOf={{kind, id}}`); one `GET …/{id}?view=card` per opening. Person: avatar, name, position title,
organisation, status pill, primary owner, trust strip. Organisation: type icon, name, organisation type, parent
organisation, status pill, trust strip. A masked field: "Hidden" with lock icon. Stays open while the pointer is over
it; Escape closes it and focus stays on the link; positioned so it never covers the link (below, else above).
`role="dialog"` non-modal with the record name as accessible name, referenced by `aria-describedby` from the link.
Touch (`pointer: coarse` and no hover): no card, tap follows the link. 404: "We can't find that record. It may have
been removed, or the address may be wrong." and nothing else.

## 5. People directory family (FR-022 to FR-028)

| Id | Screen part | Contract |
|---|---|---|
| UI-40 | Stakeholder list (FR-026) | View toggle "People grid" / "Table" (F-013 `ViewToggle`), both from the same page of `listStakeholders`; grid card: avatar, name, position title, organisation, status pill, last contact, owner; facet groups Organisation, Owner, Role seen, Status; active filters stated in words; **Clear filters** |
| UI-41 | Person page (FR-023, FR-024) | UI-20, UI-21, UI-22 (roles seen chips read-only), UI-25 (R-15 tiles), UI-27 tabs, "About" section (UI-26) |
| UI-42 | Organisation page (FR-023, FR-028) | Same band with type icon; "People in this organisation" as a paged grid of cards (avatar, name, position title, status pill) |
| UI-43 | Organisation chart (FR-025) | Toolbar "Zoom in", "Zoom out", "Reset", "Show as list"; nodes with expand/collapse buttons (`aria-expanded`); selected node marked by outline and bold and `aria-current="true"`; breadcrumb `nav` "Path to the top"; nodes below level 1 start collapsed (Proposal); list view: WAI-ARIA `tree`, same nodes and order, arrow keys expand, collapse and move, Enter selects. Hidden levels absent with no gap, depth or count (F-014 FR-020) |

## 6. Work record family (FR-029 to FR-035)

| Id | Part | Contract |
|---|---|---|
| UI-50 | Work-record header (FR-029) | Highlights per design reference §5 (issue: status, owner, priority, next review date; commitment: due date, status, owner, stakeholder it was made to; risk: rating, status, owner, next review date); exactly one primary action; status pill; no stage bar |
| UI-51 | Related list (FR-030) | Heading "<Name> (<n>)", n = rows the user may open; compact sortable table (F-013 `RecordList`); inline edit only with `edit` in `allowedActions` |
| UI-52 | Saved-views place (FR-031) | Not rendered in this build; style guide shows its look with "Filled by F-027" |
| UI-53 | Board (FR-032) | Columns set by the screen (commitments: Open, In progress, Overdue, Done); card: title, owner avatar and name, due date, status pill; "Show as table" gives the same items, same order; pointer drag (native) and keyboard "Move to…" menu only with `edit` allowed; a column with more than one page of items links to the matching table. On the style guide a move changes only the sample and says "On this page a move changes nothing in the hub." (DEC-F050-05) |
| UI-54 | Risk matrix (FR-033) | `<table>`: rows Likelihood 5 to 1, columns Consequence 1 to 5; each cell states "<n> risks" in words, lists its risks (links), shows its rating in words, and a `color.chart.sequence.N` band; matching table of the same risks |
| UI-55 | Quick-view drawer (FR-034) | Side drawer, `elevation.2`, modal dialog: header, trust strip, key facts, "Open the full record"; focus in, Escape closes, focus back to opener |
| UI-56 | Pinned order (FR-035) | Groups "Overdue", "Due soon" (within 7 days), then the rest in the chosen sort (`pinned-order.ts`); overdue items: overdue colour, icon, word "Overdue" in every view |

## 7. Light social feed family (FR-036 to FR-041, FR-061)

| Id | Part | Contract |
|---|---|---|
| UI-60 | Feed card (FR-036) | Avatar and name or "System"; type icon and word; relative time ("3 days ago") in `<time datetime>` with exact date and Canberra time as visible tooltip on hover and focus and in the accessible name; summary clamped to two lines with "Show more"/"Show less" button (`aria-expanded`); people chips naming the role held in that interaction; trust strip; status pill if any |
| UI-61 | Composer (FR-037) | "Log an interaction", "Add a note"; mentions picker on "@" (listbox); attachment preview (file name, type, size); saved-email preview (sender, subject, date); threaded notes; text as text. Not rendered until its feature switches it on |
| UI-62 | Acknowledgements (FR-038) | Only "Noted" and "Follow" buttons; no like, reaction or emoji control anywhere (a scan of the built app fails on one); sentiment as icon and word from the FS 5.4 scale, "Hidden" when masked |
| UI-63 | System entry (FR-039) | `color.surface.alt` background, system icon, the word "System"; no avatar |
| UI-64 | Captured item (FR-040) | Source icon with "Email" or "Calendar" and `AiLabel` until confirmed |
| UI-65 | Hidden fields (FR-041) | No hidden field and no opinion about a named person in a card, preview or notification text; sensitivity badge always; no share control |
| UI-66 | Conversation list (FR-061) | Row: avatar, name, one-line preview, relative time as UI-60, unread icon with the word "Unread" for a screen reader; preview never shows a hidden field |

## 8. Shell (FR-019 to FR-021)

| Id | Part | Contract |
|---|---|---|
| UI-70 | Header and navigation (FR-019) | Slim header; groups as FS §9.3 with a collapse button per group (`aria-expanded`, state announced); current item marked by `aria-current`, the bar and a heavier weight (more than colour); SIMULATED DATA tag in view in every set, density, width and at 200 % zoom when mode is not live. F-010 rules on what is shown to whom unchanged |
| UI-71 | Command bar (FR-020) | Ctrl-K (and Cmd-K) opens it from anywhere, including a text field; combobox with groups "Pages", "This record", "Create"; only allowed entries; Enter runs the same function as the button; Escape closes and returns focus (to the field, text unchanged); announced as a dialog "Search and create" |
| UI-72 | Density switch (FR-008) | User menu: "Comfortable" and "Compact" as `menuitemradio`; applies at once to every screen; kept for the session |

## 9. Style guide (FR-045)

| Id | Rule |
|---|---|
| UI-80 | Address `/design-system`; not in navigation or command bar; only when mode is exactly `simulated` or `sandbox`; otherwise the shell's not-found page |
| UI-81 | Sections: Tokens (name, set, value, tier), Primitives, Common patterns, People directory, Work record, Light social feed, Shell; each with its empty state and the "Filled by F-0NN" note where a feature fills it |
| UI-82 | Controls: set (Light, Dark, Contrast), density (Comfortable, Compact), build state for F-021, F-024, F-030, F-035 (Merged, Not merged); each changes only this page |
| UI-83 | Content only from `style-guide-sample.json`; the SIMULATED DATA tag shown |

## 10. Adoption guide

`docs/design-system/adoption-guide.md` (FR-044): for each screen S1 to S21 not yet built, its family, the components to
compose, the tokens to use, what must not be restyled, and which accessibility rules the components meet and which
remain the feature's. Written in the implement stage; its outline is fixed here: one table row per screen.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/050-design-system-and-modern/spec.md` | G2-approved | `4a1df4f60cc9` |
| `governance/baseline/functional-spec.md` | v1.5 (§9) | `40af607252ed` |
| `governance/baseline/design-reference.md` | draft 30 Nov 2026 | `52f9b07ea5d1` |
| `governance/packs/050-design-system/design-impression-1.md` | 6 Dec 2026 | `219b256ba6b3` |
| `specs/013-record-screens-framework/contracts/building-blocks-ui.md` | F-013 | `59faf3de666e` |
| `specs/014-stakeholder-register-and-organisation/contracts/register-screens-ui.md` | F-014 | `7ac2574bcfdc` |
