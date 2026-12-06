# UI contract: shell refresh, My work Home, work-record and social-feed families, command bar (F-051)

**Ready for review.** It extends `specs/050-design-system-and-modern/contracts/design-system-ui.md` (F-050), and F-050's §1 common rules apply to every component here. Every word shown is quoted exactly. Components live in the F-013 framework's shared folders (ADR-F050-04). Identifiers match `data-model.md`.

## 1. Common rules (in addition to F-050 §1)

- **C-1 Tokens only**: no colour, size, spacing or duration literal. `scripts/check-token-use.ts` covers `apps/web/src/shared/families/**`, `apps/web/src/features/shell/**`, `apps/web/src/features/sign-in/components/**` and `apps/web/src/features/style-guide/sections/**` (FR-021).
- **C-2 Text as text**: every user or record string renders as React text. The source scan finds 0 `dangerouslySetInnerHTML` in these folders (FR-009; NFR-SEC-D08).
- **C-3 Offered is not allowed**: a control is offered only when the server said so (`allowedActions`, MyAccess `actions`, a registration). The door decides again on every use (FR-028).
- **C-4 Hidden is "Hidden"**: a masked value (`null` and listed in `maskedFields`) shows the word "Hidden" with the lock icon, never an empty space (FS-ACC-05).
- **C-5 Reduced motion**: under `prefers-reduced-motion: reduce`, the drawer, the Ask pane frame and the feed expander have a duration of 0 (FR-019).
- **C-6 Absent, not disabled**: a tile, a header control or a composer that is not available is not in the DOM (FR-036, FR-040, FR-009).

## 2. Shell and Home (Story 0)

### 2.1 Case and type (FR-032, FR-033)
- Buttons (primary and secondary), tab labels and menu items use `text-transform: var(--component-button-primary-case)`, `--component-button-secondary-case` and `--component-tab-label-case`, all `none`. The SIMULATED DATA tag keeps its own style.
- Headings, body, labels and numbers use `--component-type-heading-*`, `--component-type-body-*`, `--component-type-label-*` and `--component-type-number-*`. The `font-family` is `var(--font-family)`. No `@font-face` and no font request.

### 2.2 Header (FR-034, FR-035, FR-036)
From left to right: **product mark** (`ProductMark`, `data-testid="shell-logo"`, `role="img"`, accessible name = `shell.logo.altText`) and **app name** (`shell.appName`), then the status strip, then the **search entry** (button, words "Search and create", visible hint "Ctrl K", `data-testid="header-search"`, opens §2.8), then the place `ask` (drawn only if registered), the place `capture-inbox` (drawn only if registered), the quick create "+" (F-013, unchanged) and the **user menu** (§2.3). There is no notifications control. The Teams host bar is unchanged (status strip and user menu).

### 2.3 User menu (FR-035)
- Button: F-050 `Avatar` with initials only (no photo), accessible name "User menu, <display name>", `aria-haspopup="menu"`, `aria-expanded`.
- Menu: the display name, the role labels, the "Spacing" group ("Comfortable", "Compact") and "Sign out". Nothing is added.

### 2.4 Navigation groups (FR-016, FR-038)
- Each group heading is `<h2><button aria-expanded aria-controls="nav-group-list-<groupKey>">` with the group title. Collapsing it hides the list. The group holding the current item starts expanded. The state is kept in `srih.navGroups` for the session.
- Current item: `aria-current="page"`, the bar mark and bold text.
- F-010's "Collapse menu" and "Expand menu" control stays as it is.

### 2.5 Sign-in page (FR-037)
A centred card (`data-testid="sign-in-card"`) holding the `ProductMark`, the existing `h1` "Stakeholder Relationship Intelligence Hub", the sentence "One trusted place to manage your stakeholder relationships." and the existing button "Sign in with your organisation account". Messages and flow are unchanged.

### 2.6 Home, "My work" (FR-039 to FR-042)
- `h1` greeting (§ data-model 2.4): "Good morning, <first name>" / "Good afternoon, <first name>" / "Good evening, <first name>", or without ", <first name>" when the name is absent.
- Summary line: **absent** in this build (A-06; filled by F-018 and F-021 through Home cards).
- Hero button "Log an interaction" (primary, sentence case): shown only by the `log-an-interaction` tile rule (P-04). It goes to the `interactions` page.
- Tiles (`data-testid="home-tile-<tileKey>"`): "Log an interaction", "Prepare a briefing", "Check commitments", "Find a stakeholder", in that order, each a link to its item's path. They are shown by the rule in data-model §2.3. A tile not shown is absent, and no empty box is left.
- Rows (`data-testid="home-row-<row>"`), each with an `h2` "To confirm", "Due soon" or "Needs attention". The empty states are:
  - To confirm: "Meetings and emails the hub captures for you to confirm will appear here."
  - Due soon: "Commitments due in the next 7 days will appear here."
  - Needs attention: "Overdue items and records due for review will appear here."
  An empty row shows no count, no record and no link.
- Help strip (`data-testid="home-help"`): "New here? Press Ctrl K to find a page or create a record. Ask your hub administrator if you can't see something you need."
- The text "There is nothing on your Home page yet" appears nowhere.

### 2.7 Home card registry (FR-041; ADR-F051-01; CR-F051-03)
`registerHomeCard({ row, id, load }) => () => void`. Home calls `load()` once per visit, after the page is drawn. While it waits the row shows F-050 `Skeleton` rows. It shows at most 5 items, each as a `Card` with its title link, an optional status word ("Overdue" or "Due soon") and the trust strip. If `load()` rejects, the row shows F-013's problem message for the problem type (`shared/records/problem-messages.ts`), and the other rows are unaffected.

### 2.8 Command bar "Search and create" (FR-015)
- Opened by Ctrl+K or Cmd+K on any page, including from inside a text field, or by the header search entry. It is a native modal `<dialog aria-label="Search and create">` with a combobox "Search and create" and a listbox holding three `role="group"` elements labelled "Pages", "This record" and "Create". An empty group is not shown.
- Typing filters the entries by label. ArrowUp and ArrowDown move through them, Enter runs one, and Escape closes the bar with focus back where it was and any text unchanged. If the bar is open, Ctrl+K keeps it open with focus in its box. If a dialog or drawer is open, the bar opens above it, and Escape returns focus inside that dialog or drawer.
- The style guide is never listed.

### 2.9 Expected visible changes, for the screenshot review (FR-044, SC-012; G2 condition 2)

| Screen | Listed visible changes (each must be visible in light, dark and contrast) |
|---|---|
| shell-home | V1 sentence-case buttons and tabs; V2 the type scale; V3 the slim header with product mark, search entry and avatar menu; V4 greeting; V5 tiles (Find a stakeholder for the seeded user); V6 three rows with empty states; V7 help strip |
| shell-sign-in | V1, V2; V8 the centred card with product mark and sentence |
| register-stakeholder-list | V1, V2, V3; V9 collapsible navigation group headings |
| register-person-page | V1, V2, V3, V9 |

The coordinator checks each listed change at the stop after phase 1 and again at G5. A listed change that is not visible fails that screen. There is no pixel threshold.

## 3. Work-record family (FR-001 to FR-003, FR-006, FR-007; board and matrix moved out)

### 3.1 `WorkRecordHeader`
Props: `type: WorkItemType`, `title`, `facts` (keyed by `factKey`), `maskedFields`, `statusWord`, `primaryAction`, `trust`. It renders the F-013 `RecordHeader` with at most 4 highlights in the data-model §3.1 order, exactly one primary action and a `StatusPill`. It never renders a stage bar.

### 3.2 `RelatedList`
Props: the F-013 `RecordList` props plus `heading`. The heading reads "<heading> (<n>)", where n is the number of rows returned for the user. It is compact and sortable by every column shown, and offers inline edit only for rows whose `allowedActions` holds `edit`.

### 3.3 `SavedViewsPlace`
It renders nothing. The style guide shows its look with "Filled by F-027".

### 3.4 Pinned groups
`pinOrder(records, { today, isClosed, sort })` returns the groups `overdue`, `due-soon` and `rest`. The headings are "Overdue" and "Due soon". Overdue items carry the overdue colour, an icon and the word "Overdue" in every view.

### 3.5 `QuickViewDrawer`
It is opened from a related record's "Quick view" button. It shows the header (title and status pill), the trust strip and the highlight facts of §3.1, with a link "Open the full record". Focus moves in, Escape closes it, and focus returns to the opener. It reads only through the doors in §6, asking only for the fields it shows.

## 4. Light social feed family (FR-008 to FR-014, FR-020)

### 4.1 `FeedCard`
In order: the avatar and name of the writer (or §4.3), the type icon and word, `<time dateTime>` with relative words ("3 days ago") and an accessible name and tooltip holding the exact "27 Nov 2026, 2:30 pm" in Canberra time, then the summary clamped to two lines with "Show more" / "Show less" (`aria-expanded`; shown only when the summary overflows), the people chips ("<name>, <role word>"), the sentiment (icon and word, or "Hidden"), the status pill if present, the trust strip in the same place as on the record page, and the acknowledgements (§4.4).

### 4.2 `CapturedItem`
A `FeedCard` with the source icon and the word "Email" or "Calendar". It carries F-050's `AiLabel` while `checked` is `ai-suggested` and has no AI label once it is `confirmed`.

### 4.3 `SystemEntry`
A distinct surface (`component.feed.system.background` → `color.surface.alt`), the word "System" and no avatar.

### 4.4 `Acknowledgements`
Two toggle buttons only, "Noted" and "Follow" (`aria-pressed`). What they save is the owning feature's (callback props). With no callback, they are not shown.

### 4.5 Composer
- Shown only when `enabled` and `roleAllows` are both true. Otherwise it is absent.
- Mode buttons: "Log an interaction" and "Add a note". While it is open, the reminder (BRU-14, Q4) shows: "Keep what you write about people professional and factual."
- Mentions: typing "@" and at least one letter opens a `listbox` of the names the owning feature supplies.
- Attachment preview: "<file name>, <type>, <size>". Email preview: "<sender>, <subject>, <date>". Long values are shortened, with the full value on focus and to a screen reader (F-013 `TruncatedText`).

### 4.6 Mention refused
When the owning feature returns `cannot-send`, the composer shows: "<name> can't open this record, so they won't get this mention."

### 4.7 Notes
Under an entry, "Notes (<n>)", oldest first, one level. A note has no reply control.

### 4.8 Preview and notification text
`feedPreviewText(entry)` builds text from `typeWord`, `writer` and the first 140 characters of `summary` only. It never uses `sentiment`, stakeholder views, notes, comments or any field in `maskedFields`. F-032 and F-035 must use it (adoption guide).

### 4.9 Conversation list
The family re-exports F-050's `ConversationList`. No copy exists (FR-014).

## 5. Ask pane frame (FR-017, FR-018 Ask part, FR-019)
`AskPaneFrame` is opened only by the registered `ask` control. At ≥ 1200 px it sits beside the page (the page stays in view). From 768 to 1199 px it overlays the page. Below 768 px it overlays full width. It is a complementary region named "Ask", with focus in on open and back on close, and Escape closes it. It holds F-050's `AssistantPanel`, and its content is F-019's and F-028's.

## 6. Doors used (no new operation; FR-006, A-04)

F-051 adds no HTTP operation. The drawer and test-feature Home cards call existing doors as the signed-in user, with the token and `X-Request-Id`, through `records-client` / `register-client`.

| Door (contract) | Used by | 401 | 403 | 404 | 429 | 503 | Error body |
|---|---|---|---|---|---|---|---|
| `GET /api/v1/records/{table}/{id}?fields=` (F-013 `records-bff.openapi.yaml`, with `trust` by CR-F050-02) | Drawer (work items, proving records); test Home card | Session expired, so F-010's sign-in flow | Refused, shown as F-013's refused message in the drawer or row | "We can't find that record. It may have been removed, or the address may be wrong." | F-013 message; no automatic retry; `Retry-After` respected on the next opening | F-013 problem message for `unavailable` or `log_unavailable`; nothing of the record shown | F-006 problem object (`type`, `title`, `status`, `requestId`); no undeclared property (the contract sets `additionalProperties: false`) |
| `GET /api/v1/register/people/{id}?view=card` and organisations (F-014, CR-F050-03) | Drawer for a person or organisation | As above | As above | As above (one body for missing, hidden and archived) | As above | As above | As above |
| `GET /api/v1/me/access` (F-006) | Command bar "Create" group (via F-013 `QuickCreate`) | As above | n/a | n/a | As above | Create group not shown | As above |

Input limits are the doors' own: `fields` is limited to the table's declared columns, and ids are UUIDs (F-013, F-014 contracts). F-051 sends no other input.

## 7. Style guide sections (FR-023)
Three new sections are added to F-050's page: "Work record" (header, related list, saved-views look with "Filled by F-027", pinned groups, drawer), "Light social feed" (feed card, captured item, system entry, acknowledgements, composer with the reminder, notes, mention refused, conversation list) and "Shell" (header, user menu, search entry, command bar, navigation groups, Ask pane frame with a style-guide-only registration, Home rows and tiles). Each is shown in light, dark and contrast and in both densities, with its empty state and the note naming the feature that fills it. Content comes only from `style-guide-sample.json` `families`. The page rules are F-050's.

## 8. Adoption guide (FR-022)
`docs/design-system/adoption-guide.md` (F-050) gains rows for the screens S1 to S21 that no merged feature has built. Each row names the family, the components, the tokens, what must not be restyled, the accessibility rules each component meets and those that stay with the feature, and `/design-system`. It names F-016, F-018, F-021 to F-023, F-026, F-028 and F-035, the `registerHomeCard` and `registerHeaderControl` calls, `feedPreviewText` for F-032 and F-035, and the moved board and matrix (F-021, F-023).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/051-design-system-families-for/spec.md` | G2-approved | `e8e1218eda3d` |
| `specs/050-design-system-and-modern/contracts/design-system-ui.md` | F-050 | `da6be9776590` |
| `specs/010-web-app-shell/contracts/shell-ui.md` | F-010 | `dc56315f67fa` |
| `specs/013-record-screens-framework/contracts/building-blocks-ui.md` | F-013 | `080c4e2ff05f` |
| `governance/baseline/functional-spec.md` | v1.5 (§9.3, §9.4 S1, §9.6, §9.7) | `40af607252ed` |
