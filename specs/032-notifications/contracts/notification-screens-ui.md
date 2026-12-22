# Contract — notification screens (header control and profile section)

**Ready for review (G3).** Source: FR-014, FR-015, FR-017; Story 6 scenarios 1 to 10; FS §9.3, §9.4 S20;
NFR-UX-01 to NFR-UX-05; `design/design-system.md` §8 and §13 (constitution P21); contract
`notifications-bff.openapi.yaml`. No new visual pattern: every part below is a shared component of
`design/design-system.md` §8 or of `apps/web/src/shared/feed/`, reused, not restyled (P3, P21).

## 1. Header notifications control

- **Place**: the header place `notifications` (`apps/web/src/features/shell/components/Header.tsx`, today empty). F-032
  registers its control with `registerHeaderControl` once CR-F032-07 adds `"notifications"` to `HeaderPlace` in
  `apps/web/src/shared/shell/header-controls.ts`.
- **Button**: `IconButton` with a bell icon and the accessible name "Notifications, N unread" (or "Notifications, no
  unread"). The unread number is shown as text beside the icon; "200+" when `atLeast` is true. Source:
  `countMyUnreadNotifications`, read when the shell loads and when the panel closes.
- **Panel**: opens below the button; a list of `ListRow`s built with `FeedCard`'s parts and `feed-words.ts`
  (`feedSentence`, `dateWords`) and `RelativeTime`. Each row: the in-hub text (`whatHappened`), record kind, the date
  that matters if any, the sensitivity shown as a `StatusPill` with its word, and the row is the link to `recordPath`.
  Unread rows carry the word "Unread" and bold title text; read rows normal weight — **never colour alone**
  (NFR-UX-04). Newest first. A `GhostButton` "Mark all as read". A link "Open capture inbox" row first when the
  capture summary is present ("3 capture items waiting").
- **Opening a row** calls `markNotificationRead`, then navigates; the record page checks access again (FR-012).

## 2. Profile notification section

- On the profile page (S20), a `Card` titled "Notifications" with one row per kind: the kind words and a toggle
  "Teams" (on/off) using the shared form controls; `source` shown as text ("Your choice" / "Default").
- **Risk escalation** row: toggle shown on and disabled, with the reason as text: "Risk escalations always go to
  Teams and cannot be turned off." A save that names it is refused by the backend (400 `risk_escalation_fixed`); the
  message is shown beside the row.
- `PrimaryButton` "Save"; success and error messages in text. No email choice, no daily summary choice.

## 3. States (each pictured for P21)

| Surface | State | What is shown |
|---|---|---|
| Header panel | loading | `Skeleton` rows |
| Header panel | empty | `EmptyState` "No notifications" |
| Header panel | unread | rows with "Unread" word and bold text; count in the button |
| Header panel | all read | rows in normal weight; button "no unread" |
| Header panel | capture summary | first row "N capture items waiting", link to `/capture` |
| Header panel | error | `ErrorState` with "Try again" |
| Profile section | loading, loaded, saving, saved, error | `Skeleton`; toggles; disabled Save; text "Saved"; `ErrorState` |
| Profile section | risk escalation fixed | disabled on toggle with the reason text; refusal message after a forced save |

## 4. Keyboard and accessibility (NFR-UX-01, NFR-UX-05)

Tab order: notifications button → panel rows (Up/Down move, Enter opens) → "Mark all as read" → Escape closes and
returns focus to the button. Profile: each toggle in kind order → Save. Visible focus on every step. WCAG 2.1 AA;
text contrast at least 4.5:1, 3:1 for large text and interface parts; tokens only.

## 5. Where it is checked

| Check | Viewports and clients |
|---|---|
| Pictures of every state compared with `design/design-system.md` (P21) | 1440×900 and 390×844 (P-02), the light theme |
| Accessibility scan and keyboard walk-through (Story 6 sc. 8, 10) | both viewports |
| Browser and device matrix (Story 6 sc. 9) | current Edge, current Chrome, Teams desktop, Teams mobile |

## Sources used

As `plan.md` "Sources used".
