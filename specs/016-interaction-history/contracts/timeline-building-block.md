# Contract — the timeline building block (shared; FR-001 to FR-006, FR-003; Story 8)

**Ready for review.** The one timeline that every record page and later feature uses (ADR-F016-02). Two halves, one
definition each. **New shared modules, named for later features** (plan-context rule 4):
`services/bff/src/timeline/entry-kinds.ts` and `apps/web/src/shared/timeline/`.

## TB-01 Backend: entry kinds (`services/bff/src/timeline/entry-kinds.ts`)

```ts
/** One kind of dated record that can appear on a timeline (interaction here; commitment in F-021). */
export interface TimelineEntryKind {
  id: string;                                   // "interaction"; pattern ^[a-z][a-z-]{0,29}$
  recordTypes: readonly RecordType[];           // the record types whose timeline it contributes to
  supportedFilters: readonly TimelineFilterName[]; // filters it can apply; any other chosen filter → no entries
  /** Up to `limit` entries strictly after `after` in sort-key order, read only through F-006 as the user. */
  page(call: TimelineKindCall, after: SortKey | null, limit: number): Promise<KindPage>;
  /** Distinct filter values over its entries the user may open (≤ scanLimit entries). A kind with none leaves it out. */
  choices?(call: TimelineKindCall, scanLimit: number): Promise<KindChoices>;
}
export function registerTimelineEntryKind(kind: TimelineEntryKind): () => void;
```

- `TimelineKindCall` carries the F-006 read services for the signed-in user, the subject (record type, id, and the
  person ids worked out for it: the person itself, or the organisation's roll-up, R-04), the filters and the current
  time. A kind never receives a store connector or a service identity.
- Every entry a kind returns states `group` (`overdue` | `upcoming` | `history`) and `systemEntry` (FR-003).
- The door merges the kinds by the sort key of `data-model.md` §3, de-duplicates by `(kind, id)`, cuts at the page
  size, and signs the last key into the F-013 cursor. A kind that fails fails the whole page (503; never a partial
  page shown as complete, FR-006).
- Registration is the only change a later feature makes (FR-003; SC-008). F-016 registers `interaction`
  (`services/bff/src/interactions/interaction-entry-kind.ts`).

## TB-02 Web: the block (`apps/web/src/shared/timeline/`)

| File | Job |
|---|---|
| `Timeline.tsx` | Calls `getTimeline` through `timeline-client.ts`; shows the loading message, the two groups, "Show more", the empty state, the error state with "Try again" |
| `TimelineEntry.tsx` | One entry (design-system.md 12.1): date block ("27 Nov 2026"), the type's icon as the node on the line, subject as an `InAppLink` to `path`, status pill (icon + word), type word and time ("9:00 am" Canberra where `hasTime`), source icon when `source`, the summary when not null (always shown, at most 2 lines), people with F-013 `RoleChip` per role, a "Details" button (`aria-pressed`) that selects the entry, and the kind's own footer (interaction: "Open source"). The selected entry is tinted |
| `SelectedItemPanel.tsx`, `ParticipantsTable.tsx` | "Selected <kind>" beside the history (below it under 1024 px, where selecting moves focus to it and "Back to the history" returns): date, type, subject, the "Participants and roles" table with "Roles apply to this interaction.", and "Open <kind>" |
| `history-listener.ts` | Lets the page that holds the block hear the unfiltered entries it has read, so the person page works out "Last contact" with no second read |
| `TimelineFilters.tsx` | Date range, type, role, topic, person, owner, keyword; choices from `getTimelineFilterChoices`; the active filters in words above the entries ("Showing meetings with Regulator, from 1 Jun 2026 to 30 Nov 2026"); "Clear all filters" |
| `entry-kind-display.ts` | `registerEntryKindDisplay(kind, {icon, iconOfType?, overdueWord?, systemEntryLook?, footer?})`: how a kind looks (icons are names from the shared set); a kind with no display uses the generic one. System entries use a distinct icon and the word "System" (never colour alone, Q3) |
| `timeline-place.ts` | `registerTimelineQuickAction({key, label, kindClass, run})`. Logging an interaction is registered under `LOG_INTERACTION_ACTION_KEY` and offered by the record header, never by the block; "New commitment" (F-021) and "Save an email" (F-018) are shown in the block. Each only when registered and the user's role may create that class (FR-025; F-013 quick-create rule) |

Rules:
- TB-W1 "Upcoming and overdue" heading first, "History" second; a group with no entries is not shown; both empty →
  "No interactions yet.". The one action of the FS 9.5 empty state is the record header's "Log interaction" (pr
  feedback 6; Story 1 sc. 6 says "Log one" and needs the product owner's amendment).
- TB-W2 Overdue entries carry the overdue icon and the word "Overdue" (FS 9.2 `color.alert.overdue`, never colour
  alone; Story 8 sc. 4).
- TB-W3 The block shows only what the door returned: no count of hidden people, no "+n", no placeholder (FR-010).
- TB-W4 Paging: "Show more" sends the `nextCursor`; entries already shown stay; nothing repeats (FR-004).
  When the button goes away with the last page, focus moves to the last entry, never to the top of the page (WCAG 2.4.3).
- TB-W5 Messages are UI-07 of `interaction-screens-ui.md`; the word "scope" never appears (FR-028).
- TB-W6 Keyboard: every entry, its "Details" button, every filter and "Clear all filters" reachable with a visible focus;
  WCAG 2.1 AA (NFR-002). Filter and keyword state is held in memory only, never in the address or browser storage
  (F-013 rule; T-12).
- TB-W7 Responsive: the block fills the column it is given; F-013/F-014 pages stack it below key details and above the
  assistant under 768 CSS pixels (FR-005).

## TB-03 The record page's "Interactions" tab

The block is shown through F-013's `registerRecordPageSlots(table, {timeline})`. F-016 registers it for `person`
and `organisation`. F-014's person and organisation pages read the slot and show it on an "Interactions" tab
(design-system.md 12.1; pr feedback 6), so the slot is the single way any record page gets a timeline. The tab is
drawn while another is chosen (`keepMounted`), so the history is read once, when the page opens. On that tab the
history and the selected item take the page's two columns; the page's side cards return on the other tabs.

## TB-04 Test kind (Story 8)

The block's tests register a test-only `commitment` kind over the pack's commitments (`overdue`: due before now and
not done; `upcoming`: due later; others not shown), with no change to TB-01 or TB-02 files (checked by a file
diff in the test, SC-008). Its expected order is in the interaction answer key (FR-031 item 10).

## Sources used

As `plan.md` "Sources used".
