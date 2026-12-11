# UI contract — F-035 activity screens (FR-001, FR-004 to FR-007, FR-011, FR-012, FR-014 to FR-021, FR-024, FR-025, FR-027, FR-028; NFR-002)

**Ready for review.** Every screen follows `design/design-system.md` version 3 (theme version 3, F-052) and reuses its
tokens and shared components (P3, P21). The feed card, the system-entry look, the noted toggle and the colleague picker
are new patterns: CR-F035-06 adds them to `design/design-system.md` first (OI-F035-03, before G4). Wording here is a
**Proposal** (DEC-F035-07). Every user or record string is rendered as React text, never markup (NFR-SEC-D08).

## UI-01 Shared parts used (no copy, no restyling)

| Part | From | Where |
|---|---|---|
| `Page`, page header with pill filters (§4) | F-050 / F-051 | feed page, Following list |
| `FilterPills` | `apps/web/src/shared/theme-components/FilterPills.tsx` | the four feed filters |
| `Card`, `ListRow` | `shared/theme-components/Card.tsx`, `ListRow` | feed card frame; Following rows |
| `Avatar`, `initialsOf` | `shared/components/Avatar.tsx`, `initials.ts` | the actor |
| `SensitivityBadge` | `shared/components/SensitivityBadge.tsx` | every item (lock icon and level name) |
| `TrustStrip` | `shared/components/TrustStrip.tsx` | every item, same place and facts as the record page (FR-004) |
| `formatRelative`, `formatDateTime` | `shared/format/date-time.ts:115, 144` | relative time and exact time |
| `Icon` `follow`, `FOLLOW_WORD` | `icon-paths.ts:52`, `design-messages.ts:32` (reserved for F-035) | Follow button |
| `SearchField`, `ListRow` | shared theme components | colleague picker |
| `EmptyState`, `ErrorState`, `LoadingState`, `ListPager` | F-013 / F-050 | states and "Show more" |
| `problemMessage` | `shared/records/problem-messages.ts:84` | busy and unavailable words (F-013) |
| `registerFeaturePage` | `shared/shell/feature-pages.ts:20` | `/feed` and its sub-paths |
| `registerRecordPageSlots` (`tabs`), `registerRecordHeaderAction` | F-013; new by CR-F035-04 | "Activity" tab; Follow and Mention actions |

New shared parts (named for later features, plan-context rule 4): `apps/web/src/shared/feed/FeedCard.tsx`,
`NotedToggle.tsx`, `RelativeTime.tsx`, `ColleaguePicker.tsx`, `feed-words.ts` (UI-04). F-031 and F-032 must build any text
about a feed item with `feed-words.ts` and never from other fields (FR-010; F-051 §4.8 intent).

## UI-02 Screens and places

| Screen / place | Path or host | Door(s) |
|---|---|---|
| Activity feed (S21) | `/feed`; navigation "My work" → "Activity feed" (item `feed`, CR-F035-05) | `listFeed` |
| Following list | `/feed/following`; link "Records you follow" on the feed page | `listFollowing`, `stopFollowing` |
| Record activity | `/feed/for/<kind>/<id>` (opened by the reserved "Feed" quick link, `QuickLinkRow.tsx:15`) and the record page's "Activity" tab (person, organisation, commitment; issue when F-022 builds its page) | `listRecordActivity` |
| Follow control | record header action (person, organisation; issue when its page exists) and on each followable feed item | `getRecordSocial`, `followRecord`, `stopFollowing` |
| Mention a colleague | record header action (all four kinds) and on each feed item ("Mention a colleague" in the item's menu) | `listColleagues`, `sendMention` |
| Noted toggle and "Noted by" | on each feed item | `markNoted`, `removeNotedMark` |
| Privacy notice paragraph | shell notice (profile setting, CR-F035-05 part C) | none |

No Home row is filled (Q1). No composer, note, reply, reaction, like, emoji, comment, share, embed, email, post or export
control exists on any F-035 surface (FR-021, FR-022); a source scan asserts it (TS-25).

## UI-03 The feed card (`FeedCard`)

In order:
1. **Actor**: initials `Avatar` and name; "You" for the caller's own change (no avatar text change); for a system entry
   no avatar, the system icon and the word "System", on the surface `component.feed.system.background` (CR-F035-06)
   — never colour alone (FR-028).
2. **What changed**, one sentence from UI-04, with the record's name and kind as an in-app link (`record.path`).
3. `SensitivityBadge` with the item's `sensitivity` (lock icon and level name, FR-011).
4. **Time**: `<time dateTime>` with relative words ("3 days ago"); its accessible name and tooltip hold the exact
   "27 Nov 2026, 10:30 am" in Canberra time, shown on hover and on focus (FR-004).
5. `TrustStrip` with the record's `trust` and `sensitivity`.
6. **Actions row**: `NotedToggle` when `mayNote`; "Follow"/"Following" when `follow.offered`; "Mention a colleague".
7. **Noted by** (actor or mention author only): "Noted by" and each colleague's name with the date ("27 Nov 2026"), or
   "Not noted yet". For the caller's own mention: each colleague it reached, with "Noted 27 Nov 2026" or "Not noted yet".

No two-line summary of the record's own text (FR-004; Q1, Q4).

## UI-04 Words (`feed-words.ts`; FR-003, FR-004, FR-010)

`<actor>` is the name, "You" or "System". `<record>` is the record's name (link). Field words come from one table
(`FIELD_WORDS`) of canonical names → words; a name not in the table is not shown (fail closed), and the table holds no
`opinion` field (TS-17 asserts it against the schemas' `x-data-class`).

| `change` | Words |
|---|---|
| `created` | "<actor> added <record>" |
| `owner-added` | "<actor> made <person> the primary owner of <record>" / "…a secondary owner of <record>" |
| `owner-removed` | "<actor> removed <person> as primary owner of <record>" / "…as a secondary owner of <record>" |
| `moved-organisation` | "<actor> moved <record> to <organisation>" |
| `interaction-confirmed` | "<actor> recorded a <type> with <record>: <subject>" |
| `details-updated` | person and organisation only; "<actor> updated <fields> on <record>" (fields joined "position title and work phone") |
| `status-changed` | "<actor> changed the status of <record> to <status word>" (commitment: Open, In progress, Done, Cancelled) |
| `owner-changed` | "<actor> made <person> responsible for <record>" |
| `due-date-changed` | "<actor> changed the due date of <record> to 27 Nov 2026" |
| `text-updated` | "<actor> updated the state of play on <record>" / "…the description…" (never the text; FR-010) |
| `stakeholder-linked` | "<actor> linked <record> to <stakeholder>" |
| `overdue` | "System: <record> is overdue" |
| `archived` | "<actor> archived <record>" |
| mention to the caller | "<author> mentioned you on <record>" (FR-017) |
| the caller's own mention | "You mentioned <names> on <record>" |

Kind words after the name: "(person)", "(organisation)", "(issue)", "(commitment)".

## UI-05 States per screen (P21 picture list)

| Screen | States |
|---|---|
| Activity feed | loading; loaded (mixed items incl. a system entry and a mention); each filter chosen, stated in words ("Showing changes to records you own"); empty (UI-07 M-01); more pages ("Show more"); incomplete (M-08); error (M-05); busy (M-06) |
| Following list | loaded; empty (M-03); after "Stop following" |
| Record activity (tab and page) | loaded; empty (M-02); error |
| Follow control | Follow; Following (`aria-pressed=true`); after a failed save (M-06, state unchanged) |
| Colleague picker | open with results; no match (M-11); 10 chosen ("Send" enabled), 11th refused (M-09); sent with a not-sent colleague (M-10); error |
| Noted toggle / Noted by | not noted; noted; author view with names; author view "Not noted yet"; mention author view |

Viewports 1440 × 900 and 390 × 844. Light theme for every state; dark and contrast for the feed page loaded state
(FR-027). Taken from the system started by `npm run start:local` in simulated mode (TS-26).

## UI-06 Keyboard and responsive (NFR-002)

- Filters, every link, "Follow", "Mention a colleague", the picker, "Noted" and "Show more" reach a visible focus by Tab;
  `FilterPills` keep their arrow-key behaviour. `NotedToggle` and Follow are `button` with `aria-pressed` and a word.
- The picker is a combobox (`role=combobox`, `aria-expanded`, listbox of options, `aria-selected`); chosen colleagues are
  a list of removable chips ("Remove <name>"). Escape closes it; focus returns to "Mention a colleague".
- "Show more" keeps the items shown; after the last page focus moves to the last item (F-016 TB-W4 rule).
- Filter state lives in memory only, never in the address or browser storage (F-013 rule).
- 1200 px and over: full shell, feed column at the design's reading width; 768 to 1199 px: navigation as icons; under
  768 px: bottom bar and one column, actions wrap under the sentence.

## UI-07 Messages (plain English; FR-025; NFR-UX-09, NFR-UX-10)

| ID | When | Words |
|---|---|---|
| M-01 | feed empty | "Nothing has changed on the records you follow or own in the last 30 days." + action "Find a stakeholder to follow" (to the register list) |
| M-02 | record activity empty | "No changes in the last 30 days." |
| M-03 | Following empty | "You are not following any records. Choose Follow on a person, organisation or issue to see its changes here." |
| M-04 | filter empty | "Nothing to show for this filter in the last 30 days." |
| M-05 | read failed (503, 429) | F-013's read words by `problemMessage(kind, "read")`, with "Try again" |
| M-06 | save failed (503 `unavailable` / `log_unavailable`, `outcome_unknown`, 429 `throttled`) | F-013's words for each problem kind, by `problemMessage(kind, "save")` (`problem-messages.ts:84`; table in `record-door-conventions.md`), unchanged. The control returns to its earlier state; nothing is shown as saved |
| M-07 | 404 | the one not-found message ("The record was not found." / "It may have been removed, or the address may be wrong.", `services/bff/src/api/problem.ts:36`) |
| M-08 | `complete: false` | "You follow or own more records than the feed can show at once. Some older changes may be missing." |
| M-09 | 0 or more than 10 chosen | "Choose from 1 to 10 colleagues." |
| M-10 | `notSent` | "The mention can't be sent to <name>." (one line per colleague, no reason; FR-016) and "Sent to <names>." when any was sent |
| M-11 | no match | "No colleague matches that name." |
| M-12 | 400 `colleagues` (not a colleague) | "One of the people chosen can't be mentioned. Choose colleagues from the list." |
| M-13 | 400 `item` (own item) | not reachable from the screen (no control is offered); "You can't mark your own update as noted." |

The word "scope" never appears (FS 9.6).

## UI-08 The privacy notice paragraph (FR-024; CR-F035-05 part C)

"The hub records which records you follow, the mentions you send and receive, and the updates you mark as noted. The
person who made an update can see who marked it as noted. Nobody else can."

## Sources used

As `plan.md` "Sources used".

## As built (T081, 11 Dec 2026)

- **Observed:** every part named in UI-01 exists at the path given (the `shared/theme-components` parts, `shared/feed/*`, `registerFeaturePage`,
  `registerRecordPageSlots`, `registerRecordHeaderAction`). The navigation item `feed` is built; `/feed`, `/feed/following` and
  `/feed/for/<kind>/<id>` are one registered feature page that owns its sub-paths.
- The differences found when the screens were opened are in `evidence/defects.md` (T074).
