# Building blocks: UI contract (F-013 FR-008 to FR-028, FR-034 to FR-038, FR-043, FR-044)

**Ready for review.** What each building block takes from the screen that uses it, what it shows, and what it
guarantees. Screens (F-014 onward) fill content; the blocks own paging, states, access display, masking, wording
and accessibility. All under `apps/web/src/shared/records/` unless named. React `19.3.1`, no new package (R-13).

## Shared rules (every block)

| Rule | Requirement |
|---|---|
| Asks the backend only through `records-client.ts` (backend-for-frontend only; no direct call, NFR-INT-06) | FR-008, FR-033 |
| Four states: loading (`aria-busy`, "Loading…"), empty (one sentence + one action, or one sentence), error (what happened + what to do, from `problem-messages.ts`), "AI unavailable" where content comes from AI | FR-014 |
| Shows only what the backend returned; a name in `maskedFields` renders `MaskedValue`: lock icon, "Hidden", and "You don't have access to this field." | FR-019 |
| Text as React text nodes only; no `dangerouslySetInnerHTML`; long values shortened with the full value in `title`-free accessible form (visible on focus, read by a screen reader) | FR-037 |
| Dates "27 Nov 2026", times in Canberra time (`shared/format/date-time.ts`) | FR-036 |
| Colours, type and spacing from F-010's tokens; colour never the only signal | FR-035, FR-038 |
| Keyboard for every action, visible focus, WCAG 2.1 AA; no loss at 200% zoom or 320 CSS pixels | FR-038 |
| Nothing from the view state in the address; only a record id in the record page's path | FR-015 |

## `RecordList`

| Prop | Type | Notes |
|---|---|---|
| `listId` | string | Key for the session view state |
| `table` | string | A business table |
| `columns` | `{ field; label; sortable?; searchable?; render? }[]` | 1 to 30; the fields asked for are exactly these (FR-008) |
| `defaultSort` | `{ field; order }` | Default order (FR-010) |
| `filters` | `{ field; label; options: { value; label }[] }[]` | Equality filters; active ones stated in words above the list: "Showing: status Open, owner You" (FR-011) |
| `views` | `"table" \| "cards" \| "both"` | `both` shows the view toggle (FR-008, Story 2 scenario 13) |
| `emptyState` | `{ sentence; action? }` | Action shown only when `allowedCreate` |
| `showArchivedOption` | boolean | Adds **Show archived**; archived rows marked "Archived" in words (FR-013) |
| `slots` | `{ roleFilter?; personalFilters?; charts?; export? }` | Places at the top; an unfilled slot is not shown (FR-011; F-015, F-027, F-033) |
| `personalViewsClient` | `PersonalViewsClient` (optional) | F-027 CR-F027-05, additive: given, the list offers saved views under its `listId`, filling `personalFilters` and `charts`; left out, the list is unchanged. `ListFilterBar` takes the matching optional prop `personalViews` (`specs/027-dashboards-and-role-based/contracts/dashboards-ui.md` §5) |
| `onOpen` | `(id) => void` | Opens the record page |

Behaviour: page size from the setting (25); "Showing 1 to 25"; **Next** only when `nextCursor`, **Previous** only
after page 1 (cursor stack in the view state); no record twice (de-duplicated by id, also for the mock's duplicate
fault); new sort returns to page 1 and sets `aria-sort` and a visually hidden "sorted by Title, ascending"; after a
page change focus moves to the list heading and a live region announces "Showing 26 to 50" (FR-009, FR-010, FR-038).
Search box (`ListSearch`): 1 to 100 characters, checked before any call with "Enter 1 to 100 characters."; empty
result and a hidden-only match look the same (empty state, no count) (FR-012). A bad-data reply shows the error state
and no partial page (edge case).

## `RecordPage`

| Prop | Type | Notes |
|---|---|---|
| `table`, `id` | string | From the path `/…/{table}/{id}` |
| `typeLabel`, `icon` | string, icon | Header |
| `headerFacts` | up to 4 `{ field; label }` | More than 4 is a programming error (thrown in development, cut to 4) |
| `statusField` | field name | Header status pill (icon and word) and foot status bar (FR-016) |
| `tabs` | `{ id; label; content }[]` | **Summary** always first |
| `summary` | `{ keyDetails; timeline?; assistant? }` | Unfilled column not shown; under 768 px stack: key details, timeline, assistant |
| `detailSections` | `{ title; fields: { field; label; editable?; required?; hint? }[] }[]` | Collapsible, two columns; pencil for editable fields the user may edit (FR-022) |
| `actions` | `{ id; label; action: Action; run }[]` | Shown only if `allowedActions` holds `action` (FR-017) |
| `whyCanISeeThis` | slot | Shown after the actions only when filled (FR-043) |

Not-found and refused records render the same "We can't find that record…" page with a link to Home (FR-020).
A Sensitive or Ministerial – restricted record shows `SensitivityBadge` in the header; every record shows its level
as text in the details (FR-018). The page registers its palette actions (FR-044).

## `RecordForm` and `useSave`

| Prop | Type | Notes |
|---|---|---|
| `fields` | `{ name; label; required?; hint?; input }[]` | "Required" in words; one column under 768 px |
| `save` | `(values, ctx: { idempotencyKey; ifMatch }) => Promise<SaveOutcome>` | The feature's own write door; F-013 provides none (FR-028) |
| `multiple` | `{ calls: SaveCall[] }` | Several single-record calls: per-call result list; **Try again** repeats the failed calls only (FR-027) |

`useSave`: one idempotency key per user action, reused by retries (FR-024); save control disabled and reading
"Saving" while in flight (FR-023); required-field check before any call, focus to the first field with a problem,
each error linked to its field (`aria-describedby`) (FR-022); on any failure the typed values stay on screen
(FR-025); on `conflict` shows **Reload** and, after reload, offers the typed values to re-apply (FR-026); on success
the status bar says "Saved" through a live region (Story 4 scenario 10). **Cancel** on an in-place edit restores the
shown value and makes no call (Story 4 scenario 11).

## Components (FR-035)

`PrimaryButton` (sentence case since F-051, at most one per view, checked in development), `SecondaryButton` (outline, sentence
case), `Tile`, `Card` (title, one sentence, metadata row, **Open**), `StatusChip` (colour, icon, word), `RoleChip`
(neutral, several allowed), `AiLabel` ("AI" tag with icon beside a value until confirmed), `SensitivityBadge` (lock
icon, level name: "Sensitive", "Ministerial – restricted"), `SourceLink` (icon with an accessible name saying what
it opens), `MaskedValue`, `TruncatedText`, `EmptyState` (F-010's, reused), `ErrorState`, `LoadingState`,
`AiUnavailableState` ("AI is not available right now. The rest of this page still works.").

## Registries (shared modules named for later features)

| Module | What a feature registers | Requirement |
|---|---|---|
| `shared/records/quick-create-registry.ts` | `{ label; kindClass; run }`; the Header's (+) lists those the user's `GET /api/v1/me/access` actions allow `create` on; hidden when none | FR-021 |
| `shared/records/palette-hook.ts` | Adds "Go to record" and the current record's allowed actions to F-010's `CommandPalette` | FR-044 |
| `shared/records/record-page-slots.ts` | Content for `whyCanISeeThis`, `summary.timeline`, `summary.assistant` | FR-016, FR-043 |
| `registerHomeCard({ row, id, load })` in `shared/records/home-card-registry.ts` (F-051 CR-F051-03) | A Home card for the rows `due-soon`, `recent-changes`, `to-confirm`, `needs-attention`, `open-risks`; `load` calls the registering feature's own door as the user and a refused read draws nothing (`specs/051-design-system-families-for/contracts/families-ui.md` §5.1) | F-051 FR-041 |

## Themed building blocks (F-051 CR-F051-03; additive)
`Page`, `Card` and `SectionTitle` (`shared/theme-components/`): every screen is a `Page` of `Card`s, every titled card
has a badge icon, and a card for a kind of item takes `kind`. `RecordHeader`, `RecordList` and the framework's page
frames take their surfaces from the same tokens, with no change to their props. `Toolbar`, `SearchField`,
`FilterSelect`, `FilterChips`, `GhostButton` and `IconButton` sit beside them (`design/design-system.md` §8).

## F-050 theme (CR-F050-02 part B; text change only, no behaviour change)
The FS §9.5 components and building blocks take the common theme (`specs/050-design-system-and-modern/contracts/design-system-ui.md`
UI-01 to UI-14, UI-20, UI-21, UI-50 to UI-56). `RecordHeader` shows the trust strip (UI-03a) in place of its header
sensitivity badge, and the title row (UI-20). Initials come from the shared `initials.ts`. `StatusChip` is also exported
as `StatusPill`. Every F-013 behaviour test keeps what it asserts (FR-042); a test that found an element by its old
inline style is changed to find it by role and name, and is recorded in F-050's `implementation-notes.md` as a locator
change.
