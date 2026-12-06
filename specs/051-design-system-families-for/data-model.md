# Data model: Design system families for work items and the feed (F-051)

**Ready for review.** F-051 adds **no business table, field, door or stored record** (spec "Key Entities"; A-04). What follows are front-end view shapes, framework registrations, two browser session marks, and test material (pack cases, answer key, style-guide sample). Identifiers are spelled the same way here, in `plan.md` and in `contracts/`.

## 1. Tokens (CR-F051-01; token contract 2.1.0)

| Token | Tier | Value | Source |
|---|---|---|---|
| `button.primary.case` | semantic | `none` (was `uppercase`) | FR-032 (owner P-01); OI-F051-01 |
| `button.secondary.case` | semantic (new) | `none` | FR-032 |
| `tab.label.case` | semantic (new) | `none` | FR-032 |
| `component.button.primary.case` | component | → `button.primary.case` | FR-032 (CSS `--component-button-primary-case`) |
| `component.button.secondary.case` | component (new) | → `button.secondary.case` | FR-032 |
| `component.tab.label.case` | component (new) | → `tab.label.case` | FR-032 |
| `font.family` | semantic | `system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif` | FR-033 (owner P-02); R-03 |
| `font.weight.medium` | semantic (new) | `500` | FR-033 |
| `component.type.heading.size` / `.weight` / `.line` | component (new) | → `font.size.title.2` / `font.weight.strong` / `line.height.title` | FR-033 |
| `component.type.body.size` / `.weight` / `.line` | component (new) | → `font.size.body` / `font.weight.regular` / `line.height.body` | FR-033 |
| `component.type.label.size` / `.weight` | component (new) | → `font.size.small` / `font.weight.medium` | FR-033 |
| `component.type.number.size` / `.variant` | component (new) | → `font.size.body` / `font.numeric` | FR-033 |
| `component.mark.background` / `.text` | component (new) | → `color.brand.primary` / `color.brand.onPrimary` | FR-034 |
| `component.home.tile.background` / `.border` | component (new) | → `color.surface` / `color.border` (F-050) | FR-040 |
| `component.home.help.background` | component (new) | → `color.surface.alt` | FR-042 |
| `component.feed.system.background` | component (new) | → `color.surface.alt` | FR-011 |

Only semantic colour tokens and the three F-010 non-colour tokens may be overridden by a profile (F-050 rule). None of the new tokens may be overridden.

## 2. Shell and Home view shapes (front end only)

### 2.1 `HeaderControlPlace` and `HeaderControlRegistration` (`apps/web/src/shared/shell/header-controls.ts`, new)

| Field | Type | Rule |
|---|---|---|
| `place` | `"ask" \| "capture-inbox"` | Only these two places can be registered. `search` is always the search entry, and `notifications` cannot be registered in this build (FR-036) |
| `render` | `() => ReactNode` | Drawn in the place. A place with no registration is not drawn |
| return value | `() => void` | Removes the registration (used by tests) |

### 2.2 `HomeRow` and `HomeCardRegistration` (`apps/web/src/shared/records/home-card-registry.ts`, new; ADR-F051-01)

| Field | Type | Rule |
|---|---|---|
| `row` | `"to-confirm" \| "due-soon" \| "needs-attention"` | Row headings: "To confirm", "Due soon", "Needs attention" |
| `id` | string, 1–60 characters `[a-z0-9-]` | Unique per registration; a second registration with the same `id` replaces the first |
| `load` | `() => Promise<HomeCardItem[]>` | The registering feature's call to **its own existing door, as the user** |

`HomeCardItem`: `{ title: string (1–200), href: string (same-origin path), statusWord?: "Overdue" | "Due soon", trust: TrustFacts (F-050) }`. Home draws at most 5 items per row. A row with no registration, or whose `load` returns `[]`, shows its empty state (§2.4). A row whose `load` fails shows F-013's problem message for that row only.

### 2.3 `HomeTile`

| `tileKey` | Words | Navigation item (`itemKey`) | Shown when |
|---|---|---|---|
| `log-an-interaction` | "Log an interaction" | `interactions` | the item is in the user's allowed keys **and** `featurePageOf("interactions")` is registered |
| `prepare-a-briefing` | "Prepare a briefing" | `briefings` | the same rule |
| `check-commitments` | "Check commitments" | `my-commitments` | the same rule |
| `find-a-stakeholder` | "Find a stakeholder" | `stakeholders` | the same rule (true today for every role that may open the register) |

The hero button "Log an interaction" (P-04) follows the `log-an-interaction` rule.

### 2.4 `Greeting`

`part`: `"morning"` (hour < 12), `"afternoon"` (12 ≤ hour ≤ 16) or `"evening"` (hour ≥ 17). The hour is in Australia/Sydney time (Canberra). `firstName` is the first word of `ShellUserView.displayName`, or absent. The words are "Good morning, <firstName>" or "Good morning" when there is no name (A-07).

### 2.5 Session marks (`apps/web/src/shared/shell/browser-marks.ts`)

| Key | Value | Cleared |
|---|---|---|
| `srih.navGroups` (new) | JSON array of collapsed `groupKey` values from `NAVIGATION_CATALOGUE` only. Anything else is ignored on read | At sign-out (`SESSION_MARK_KEYS`) |

### 2.6 `CommandBarGroup`

`"pages"` ("Pages"), `"this-record"` ("This record") and `"create"` ("Create"). The entries are `{ key, label, run }`. Pages come from `NAVIGATION_CATALOGUE` filtered by the allowed keys. This record comes from `usePaletteEntries()` (F-013). Create comes from `allowedQuickCreates(useQuickCreateEntries(), myAccess.actions)` (F-013). No new registry.

## 3. Family view shapes (front end only)

### 3.1 `WorkItemType` and highlight facts (`apps/web/src/shared/families/work-record/highlight-facts.ts`)

| `WorkItemType` | Facts, in order (`factKey`) | Source |
|---|---|---|
| `commitment` | `dueDate`, `status`, `owner`, `madeTo` | FR-001 |
| `issue` | `status`, `owner`, `priority`, `nextReviewDate` | FR-001 |
| `risk` | `rating`, `status`, `owner`, `nextReviewDate` | FR-001; Q2 ("rating" only here) |
| `position` | `status`, `owner`, `issue`, `nextReviewDate` | FR-001; Q1 |

A fact whose field is in the record's `maskedFields` shows "Hidden" with a lock. The quick-view drawer shows the same facts (R-12).

### 3.2 `PinnedGroup` (`apps/web/src/shared/records/pinned-order.ts`)

`"overdue"` ("Overdue"): due date before today and `isClosed(record)` false. `"due-soon"` ("Due soon"): 0 to 7 days after today, both ends included, and not closed. `"rest"`: everything else, in the chosen sort. The first two groups are in due-date order. `isClosed` comes from the owning feature. For the pack and the style guide it is `status === "done"`.

### 3.3 Feed entry (`apps/web/src/shared/families/social-feed/feed-entry.ts`)

| Field | Type | Rule |
|---|---|---|
| `entryKind` | `"person" \| "system" \| "captured"` | `system` has no avatar and says "System" (FR-011) |
| `writer` | `{ displayName }` or absent for `system` | Avatar from `initials.ts` |
| `typeWord` | e.g. "Meeting", "Email", "Note" | Icon with a word |
| `occurredAt` | ISO instant | Relative words and an exact Canberra date and time (FR-008) |
| `summary` | string (≤ 2,000) | Two lines, then "Show more" |
| `people` | `{ displayName, roleWord }[]` | One chip per person, naming the role held in this interaction (D2) |
| `statusWord` | optional | Status pill |
| `capturedSource` | `"email" \| "calendar"` (captured only) | "Email" or "Calendar" (FR-012) |
| `checked` | `"ai-suggested" \| "confirmed" \| "entered" \| "not-checked"` (F-050 `TrustFacts.checked`) | AI label only while `ai-suggested` |
| `sentiment` | `"positive" \| "neutral" \| "negative"` or `null` when masked | "Positive", "Neutral", "Negative" or "Hidden" (FR-010) |
| `notes` | `{ writer, occurredAt, text }[]` | One level, oldest first, with a count (Q3) |
| `trust` | `TrustFacts` (F-050) | Trust strip (FR-020) |
| `maskedFields` | string[] | Never shown. Preview text excludes them (FR-013) |

`Acknowledgement`: `"noted" | "follow"` only. `MentionOutcome`: `"sendable" | "cannot-send"`. The words for `cannot-send` are "<name> can't open this record, so they won't get this mention." (contract §3.6).

## 4. Pack cases added (FR-029; generator config `data/synthetic/config/families-plan.json`)

Board and matrix cases are not added (`review/moved-out.md`). The existing `DS-*` cases are reused where they fit.

| Case id | What it holds | Reused or new |
|---|---|---|
| `FAM-DUE-0`, `FAM-DUE-7`, `FAM-DUE-8` | Open commitments due on the reference date, in 7 days, in 8 days | New |
| `DS-BOARD-5`, `DS-BOARD-6` | Overdue; Done with a past due date (not pinned) | Reused |
| `FAM-HDR-ISSUE`, `FAM-HDR-POS` | An issue and a position with all four facts | New |
| `FAM-HID-1` | A commitment made to a stakeholder that `engager-retail` may not open | New |
| `FAM-REL-1` | A related list where `engager-network` may open some rows and not others | New |
| `FAM-EDIT-1` | A commitment that `se-lead` may edit and `executive` may not (inline-edit offer, FR-002) | New |
| `FAM-FEED-LONG`, `FAM-FEED-SHORT` | Summaries longer than two lines, and one that fits | New |
| `FAM-NOTES-1` | An entry with three notes (one level) | New |
| `FAM-MENT-1`, `FAM-MENT-2` | A mention of a colleague who may open the record, and of one who may not | New |
| `FAM-ATT-1`, `FAM-EML-1` | Attachment (file name, type, size); saved email (sender, subject, date) | New |
| `FAM-MARKUP-1` | User text `<b>x</b>` and `<script>` characters | New |
| `FAM-SENT-1`, `FAM-SENT-2` | Sentiment visible; sentiment, stakeholder views and notes hidden for `engager-retail` | New (`DS-MASK-1` reused for the masked-field form) |
| `FAM-PILL-1` | An entry with a status pill | New |
| `DS-ROLE-1`, `DS-FEED-1/2`, `DS-CAP-1..4`, `DS-CONV-1` | People chips, system entries, captured items, conversation list | Reused |
| `FAM-TRUST-1` | One record shown on five surfaces | New (answer key only; the record is `DS-ROLE-1`) |
| `FAM-CMD-<profile>` | For each test-user profile: a page and a record from which the command bar is tested | New (answer key only) |
| `FAM-HOME-TILES-<profile>` | The tiles shown and absent for each test-user profile, with and without test page registrations | New (answer key only) |
| `FAM-HOME-NONE` | A seeded user whose role does not allow the register (sees no tile), held as the test-user profile `no-register` in `families-plan.json` | Picked by the generator from the access answer key. If none exists, the generator stops with a named error |
| `FAM-HOME-CLOCK-09`, `-14`, `-19` | Fixed times on 2026-12-01 in Canberra time and the greeting expected for a user with a first name | New (answer key only) |
| `FAM-HDRCTL-1` | Header controls shown for each switch state (none registered; Ask registered; capture count registered) | New (answer key only) |

Every person comes from the existing cast. Any new invented text (subjects, summaries, notes, file names) is written into `families-plan.json` under WVR-002, logged in `writing-audit.json` and screened (baseline decisions 4 and 5).

## 5. Answer key (FR-030; `data/synthetic/generated/families-answer-key.json`)

Schema: `contracts/families-answer-key.schema.json`. One entry per case and test-user profile. Each entry names its `tests` (TS ids of `test-strategy.md`). It is never loaded into the hub, the web bundle or a mock (TS-20 build scan, as F-050 T-08).

## 6. Style-guide sample (FR-031)

`apps/web/src/features/style-guide/style-guide-sample.json` gains a `families` block (schema `contracts/families-sample.schema.json`) built by `data/synthetic/families-sample.ts` from the pack. It is marked `simulated: true` and is byte-identical across two builds from the same configuration and seed.

## 7. State transitions

The only state is UI state: the group collapse (session), the user menu open or closed, the command bar open or closed, the drawer open or closed, the feed card expanded or collapsed, and the composer closed or open in one of two modes. Nothing is saved. No record state changes in F-051.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/051-design-system-families-for/spec.md` | G2-approved | `e8e1218eda3d` |
| `specs/050-design-system-and-modern/contracts/design-tokens.schema.json` | 2.0.0 | `b0c6991bd199` |
| `specs/050-design-system-and-modern/contracts/design-system-answer-key.schema.json` | F-050 | `74bf4a47857d` |
| `data/synthetic/config/design-system-plan.json` | pack 2.9.0 | `5b8a75dc4309` |
| `packages/design-tokens/tokens.ts` | as merged | `a601766fd4d1` |
