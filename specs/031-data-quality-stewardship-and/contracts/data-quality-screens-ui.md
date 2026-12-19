# Contract — data quality and weekly digest screens (UI)

**Status**: Proposal for G3. Source: FR-001, FR-005, FR-008, FR-010 to FR-013, FR-017, FR-018, FR-021, FR-022, FR-028;
FS 9.1, 9.4 S17 and S20, 9.6, 9.7 @ Functional Specification v1.5; NFR-UX-01, 03 to 07, 09, 10 @ Non-Functional
Specification v1.5; `design/design-system.md` (version 2 with theme version 3; the design reference of constitution
P21). Fixed words marked **Source** are the spec's (Story 8 scenario 4); every other wording is **Proposal**
(DEC-F031-12), confirmed with G3. Doors: `data-quality-bff.openapi.yaml`. Identifiers: `data-model.md`.

## UI-01 Building blocks (FR-013; P3, P21)

No F-031 screen restyles a shared part or adds local styling; tokens are the only source of colour, size and spacing
(F-050's lint). `apps/web/src/features/data-quality/` and `apps/web/src/features/digest/` hold no `.css` file.

| Part (**Observed** in this checkout) | Where | Use |
|---|---|---|
| `Page`, `SectionTitle`, `Toolbar`, `FilterPills`, `EmptyNote`, `Callout`, `KpiStrip`, `ListRow`, `ModalCard`, `ActionBar` | `apps/web/src/shared/theme-components/` | page frame, list tabs, the mine/all filter, empty states, measures strip, rows, the steward dialog |
| `Card` (list family; phone width) | `apps/web/src/shared/theme-components/Card.tsx` | each list collapses to cards at 390 px (Story 4 scenario 6) |
| `StatusPill`, `status-tones.ts` | `apps/web/src/shared/components/` | review state and stale flags, words always shown |
| `SensitivityBadge` | `apps/web/src/shared/components/SensitivityBadge.tsx` | every sensitive or restricted row and digest item (FR-019) |
| `TrustStrip` | `apps/web/src/shared/components/TrustStrip.tsx` | "Unverified" on a row, as F-014 shows it |
| `Tabs` | `apps/web/src/shared/components/Tabs.tsx` | the five lists |
| `Avatar` | `apps/web/src/shared/components/Avatar.tsx` | steward on rows |
| `ListPager` | `apps/web/src/shared/records/ListPager.tsx` | 25 rows a page (F-013) |
| `problem-messages.ts` | `apps/web/src/shared/records/problem-messages.ts` (F-013) | busy, error and retry words |
| `registerFeaturePage("data-quality", …)`, `registerFeaturePage("digest", …)` | `apps/web/src/shared/shell/feature-pages.ts` (F-010) | the two pages; the navigation item `care/data-quality` is set `built: true` by CR-F031-08 |
| F-014 `ConfirmRecord`, `OwnerPicker` and owner change | `apps/web/src/features/register/` | Confirm and Change owner from a list item (FR-011), reused not copied |

## UI-02 S17 Data quality page (`/data-quality`; FR-010 to FR-013)

- Title "Data quality". Under it the measures strip (UI-04), then five tabs with their counts:
  **Reviews due (n)**, **Stale (n)**, **Unverified (n)**, **No steward (n)**, **Leaver handover (n)**.
- On the first three tabs, a two-choice filter: "My records" / "All I can see". A data steward starts on "My
  records", the S&E lead on "All I can see" (A-07). The other two tabs say "Showing all records you can see."
- Each row: type word (Person, Organisation, Issue, Position), name (a link to the record page where one exists), steward
  name or "No steward", review date or "No review date", the reason in words (UI-05), sensitivity badge, and the
  action the user may take: **Recertify**, **Assign steward**, **Confirm**, **Change owner**. After an action the row
  shows its new state, or leaves the list, and the count changes.
- Internal people (on Stale, "All I can see" only) show no steward and no review date.
- A user who may not open the page by any route (direct address included) gets the shell's refusal page: "You do not
  have access to this page." with "Go to Home". Nothing of the page loads (Story 4 scenario 5, Story 1 scenario 6).

## UI-03 Record page section (FR-001, FR-005, FR-008; Story 2 scenarios 5, 8)

`RecordDataQualitySection` (shared, `apps/web/src/shared/data-quality/`) is placed on F-014's person and organisation
pages (CR-F031-04 part B), and named for F-022's position page and the future issue page (hand-off). It shows:
"Steward: {name}" or "No steward"; "Next review: {date}" with the review pill; the stale pill with each reason; and, for
a user allowed, **Recertify** and **Assign steward**. An internal person shows only "Moved" or "Left" when set.

## UI-04 Measures (FR-012; NFR-UX-04)

Four tiles, each with words and figures, never colour alone: "Complete: {count} of {total} ({percent}%)", "Current:
{count} of {total} ({percent}%)", "Have a steward: {count} of {total} ({percent}%)", "Unverified: {count} of {total}
({percent}%)". With no records: "No records to measure." With settings unreadable: UI-07.

## UI-05 Words for flags and reasons (FR-005, FR-007, FR-028; NFR-UX-01, NFR-UX-04)

| Value | Words (a screen reader reads the same) |
|---|---|
| `review-overdue` | "Review overdue" |
| `review-due-today` | "Review due today" |
| `no-contact` | "No confirmed contact in {stale.days} days" (seeded "No confirmed contact in 60 days", **Source** Story 3 sc. 1) |
| `moved`, `left` | "Moved", "Left" |
| two or more reasons | one pill, reasons joined: "Stale: Left; no confirmed contact in 60 days" |
| `unverified` | "Unverified" |
| `no-steward` | "No steward" |
| `steward-left` | "Steward has left" (**Source** Story 1 sc. 7) |
| `steward-no-role` | "Steward no longer has the role" (**Source**) |
| `steward-cannot-open` | "Steward can no longer see this record" (**Source**) |
| `leaver-part` | "{name} has left. They were {steward \| primary owner \| secondary owner}." |

## UI-06 Dialogs and messages (FR-002, FR-006; NFR-UX-09, NFR-UX-10)

| Case | Words |
|---|---|
| Assign steward dialog | Title "Choose a steward". A list of eligible people only (`listStewardCandidates`). Buttons "Save" and "Cancel" |
| Steward not eligible (400 `steward`) | "This person cannot be steward of this record. Choose someone from the list." |
| Recertify done | "Recertified. Next review: {date}." |
| Recertify, 412 | "Someone else recertified or changed this record a moment ago. It has been reloaded." (A-11) |
| Not allowed (403) on an action | "You cannot do this for this record." |
| Archived record | "This record is archived, so it cannot be changed." |
| Busy (429), down (503), log not written | F-013's words |

## UI-07 Settings unreadable (A-10; Story 4 scenario 9)

"Some data quality information is unavailable right now because a setting cannot be read. Support has been told. Try
again later." No count, measure or flag that needs the setting is shown.

## UI-08 Digest page (`/digest`; FR-017 to FR-019; Story 8 scenario 4)

- Title "Your weekly digest", then "For the week to {digest date}".
- Headings (**Source**): "What changed", "What is overdue", "What is next", and for the S&E lead "New interactions by
  role".
- Empty section (**Source**): "Nothing changed on your stakeholders.", "Nothing is overdue.", "Nothing is due in the next
  7 days.", "No new interactions."
- Every section empty (**Source**): only "Nothing new this week".
- A change item: "{record name} — {confirmed | changed | recertified} on {date}", the record a link, its sensitivity
  badge in words. Never "updated", a field name or a value.
- A review item: "{record name} — review {overdue since | due} {date}".
- By role: one sub-heading per role name (a retired role shows its name as held, with "(no longer used)"), then items.
- A user without a business role gets the shell's refusal page (Story 6 scenario 11).

## UI-09 Profile page card (S20; FR-021; Story 8 scenarios 1, 2, 6)

On F-018's `ProfilePage` (`apps/web/src/features/capture/ProfilePage.tsx`, CR-F031-08 part B) a card "Weekly digest":
"How we tell you" (Teams / Email), "Which day" (Monday … Sunday), "Save"; "We tell you at {time} Canberra time." When
never chosen: "You are using the default: {channel}, {day}." A link **Your weekly digest** opens `/digest`. Saved:
"Saved. Your next notice will come on {day}."

## UI-10 The notice (Story 8 scenario 4; built by F-032)

Exactly **Source**: "Your weekly digest is ready. Open it in the hub." followed by one link to `/digest`. Nothing else.

## UI-11 Keyboard and screen readers (FR-028; NFR-UX-05)

Tabs, filter, rows, actions and dialog reachable in order by keyboard with a visible focus ring of the theme; the dialog
traps focus and returns it to the button that opened it; every pill and tile has its words as text.

## UI-12 Pictures (P21; Story 4 scenario 6, Story 10)

Taken from the system started by `npm run start:local`, compared with `design/design-system.md` before G5, each
difference fixed or recorded with its reason.

| Screen | Viewports | Themes | Named states |
|---|---|---|---|
| S17 Data quality page | 1440 × 900, 1024 × 768, 390 × 844 | light, dark, contrast | Ming Raghavan "My records" on Reviews due; Kai Yadav "All I can see" on No steward; Leaver handover after the leaver change; empty list; settings unavailable; store busy |
| Assign steward dialog | 1440 × 900, 390 × 844 | light | candidates; not eligible message |
| Record page section (person, organisation) | 1440 × 900, 390 × 844 | light, dark | stale with two reasons; review overdue; internal person Left |
| Digest page | 1440 × 900, 1024 × 768, 390 × 844 | light, dark, contrast | an engager's digest; the S&E lead's with "New interactions by role"; "Nothing new this week" |
| Profile digest card | 1440 × 900, 390 × 844 | light | defaults; chosen; saved |
| Refusal page | 1440 × 900 | light | hub administrator on `/data-quality` |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/031-data-quality-stewardship-and/spec.md` | G2-approved 15 Dec 2026 | `da35b4f06d32` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `design/design-system.md` | Version 2 + theme version 3 | `0097c4b8a628` |
| `apps/web/src/shared/shell/feature-pages.ts` | merged F-010, CR-F014-03 | `a442be2672db` |
| `apps/web/src/features/capture/ProfilePage.tsx` | merged F-018 | `62e12072df97` |
| `packages/navigation-catalogue/navigation-catalogue.ts` | merged F-010 | `0823975de788` |
