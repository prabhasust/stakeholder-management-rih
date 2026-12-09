# Data model: Theme across every screen (F-051)

**Ready for review.** F-051 adds **no business table, field or stored record**. What follows are theme tokens, front-end view shapes, framework registrations, one browser session mark, the shape of one new read (counts), and test material (pack cases, answer key, style-guide sample). Identifiers are spelled the same way here, in `plan.md` and in `contracts/`. The shapes of the moved-out families (work record, feed, command bar) are gone with their stories (`review/moved-out.md`).

## 1. Tokens (CR-F051-01; token contract 2.1.0; ADR-F051-02)

Values marked "target" are the light-set defaults taken from `design/target.html` (A-12). Dark and contrast values are set in the base tier and checked by the contrast report (FR-054, FR-024).

| Token | Tier | Value or reference | Source |
|---|---|---|---|
| `button.primary.case` | semantic | `none` (was `uppercase`) | FR-032 |
| `button.secondary.case`, `tab.label.case`, `menu.item.case` | semantic (new) | `none` | FR-032 |
| `font.family` | semantic | `system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif` | FR-033, FR-053 |
| `font.weight.medium` | semantic (new) | `500` | FR-033 |
| `radius.card` | semantic | `10px` (target; was `8px`) | FR-049 |
| `color.brand.primary` | semantic | target `#0F6E56` (value set in the base tier; default deep teal) | FR-046 |
| `color.brand.dark` | semantic | target `#085041` (current band) | FR-046 |
| `color.brand.light`, `color.brand.line` | semantic (new) | target `#E1F5EE` (avatar fill), `#9FE1CB` (light left bar, group titles) | FR-046, FR-047 |
| `color.brand.accent` | semantic (new) | target `#EF9F27` (the second brand token; amber) | FR-047 |
| `color.canvas` | semantic (new) | target `#F1F3F4` | FR-049 |
| `color.border.hairline` | semantic (new) | target `#E3E6E8` | FR-052 |
| `color.kind.interaction`, `.commitment`, `.issue`, `.risk` | semantic (new) | target `#1D9E75`, `#378ADD`, `#D4537E`, `#EF9F27` | FR-051 |
| `component.sidebar.background` / `.text` / `.group.text` | component (new) | → `color.brand.primary` / `color.brand.onPrimary` / `color.brand.line` | FR-046 |
| `component.sidebar.current.background` / `.bar` | component (new) | → `color.brand.dark` / `color.brand.line` | FR-046 |
| `component.header.background` / `.accent` | component (new) | → `color.surface` / `color.brand.accent` | FR-047 |
| `component.canvas.background` | component (new) | → `color.canvas` | FR-049 |
| `component.card.background` | component (new) | → `color.surface` (with `radius.card`, `elevation.1`) | FR-049 |
| `component.title.text` | component (new) | → `color.brand.primary` | FR-047, FR-050 |
| `component.badge.background` / `.icon` | component (new) | → `color.brand.primary` / `color.brand.onPrimary` | FR-050 |
| `component.strip.interaction` … `.risk` | component (new) | → `color.kind.*` | FR-051 |
| `component.input.border` | component (new) | → `color.border.hairline` | FR-052 |
| `component.toggle.selected.background` / `.text` | component (new) | → `color.brand.primary` / `color.brand.onPrimary` | FR-052 |
| `component.button.secondary.case`, `component.tab.label.case`, `component.menu.item.case` | component (new) | → the semantic case tokens | FR-032 |
| `component.type.page-title.size` / `.weight` | component (new) | → `font.size.title.1` (24 px) / `font.weight.medium` | FR-053 |
| `component.type.heading.size` / `.weight` / `.line` | component (new) | → `font.size.title.2` / `font.weight.medium` / `line.height.title` | FR-033 |
| `component.type.body.size` / `.weight` / `.line` | component (new) | → `font.size.body` / `font.weight.regular` / `line.height.body` | FR-033 |
| `component.type.label.size` / `.weight` | component (new) | → `font.size.small` / `font.weight.medium` | FR-033 |
| `component.type.number.size` / `.variant` | component (new) | → `font.size.body` / `font.numeric` | FR-033 |
| `component.mark.background` / `.text` | component (new) | → `color.brand.primary` / `color.brand.onPrimary` | FR-034 |
| `component.home.tile.background` / `.border` | component (new) | → `color.surface` / `color.border.hairline` | FR-040 |

Only semantic colour tokens and the three F-010 non-colour tokens may be overridden by a profile (F-050 rule): so the second brand changes `color.brand.primary`, `.dark`, `.light`, `.line` and `.accent`, and the sidebar, badges, buttons, titles and accent line follow with no code change. No component token may be overridden. The contrast pairs added are listed in CR-F051-01.

## 2. Shell and Home view shapes (front end only)

### 2.1 `HeaderControlPlace` and `HeaderControlRegistration` (`apps/web/src/shared/shell/header-controls.ts`, new)

| Field | Type | Rule |
|---|---|---|
| `place` | `"ask" \| "capture-inbox"` | Only these two places can be registered. `search` is always the search box, and `notifications` cannot be registered in this build (FR-036) |
| `render` | `() => ReactNode` | Drawn in the place. A place with no registration is not drawn |
| return value | `() => void` | Removes the registration (used by tests) |

### 2.2 `HomeRow` and `HomeCardRegistration` (`apps/web/src/shared/records/home-card-registry.ts`, new; ADR-F051-01)

| Field | Type | Rule |
|---|---|---|
| `row` | `"due-soon" \| "recent-changes" \| "to-confirm" \| "needs-attention" \| "open-risks"` | Card headings: "Due soon", "Recent changes", "To confirm", "Needs attention", "Open risks" |
| `id` | string, 1–60 characters `[a-z0-9-]` | Unique per registration; a second registration with the same `id` replaces the first |
| `load` | `() => Promise<HomeCardItem[]>` for the four item rows; `() => Promise<HomeRiskGrid>` for `open-risks` | The registering feature's call to **its own existing door, as the user** |

`HomeCardItem` (rows other than `open-risks`): `{ title: string (1–200), href: string (same-origin path), kind?: "interaction" | "commitment" | "issue" | "risk" (draws a strip, FR-051), statusWord?: "Overdue" | "Due soon", dueDate?: ISO date, occurredAt?: ISO instant, trust: TrustFacts (F-050) }`. **`trust` is the door's reply as returned** (ADR-F050-02); an item without `trust` is dropped. Home draws at most 5 items per row. `recent-changes` items carry a `kind` (a strip) and show `occurredAt` as relative words.

`HomeRiskGrid` (as changed by F-023 CR-F023-06): `{ cells: HomeRiskCell[25], href: string, notes: string[] }` with `HomeRiskCell = { likelihood: 1..5, consequence: 1..5, count: integer, bandWord: string, tone: "good" | "cooling" | "risk" | "card" }`. The band word and colour are chosen by the owning feature (how a rating is worked out is F-023's, FS-RSK-01). A grid with a cell missing or twice, a link outside the hub, or no counted risk is not drawn: the card shows its empty state.

**Outcome of a `load()`** (one rule, the same in `contracts/families-ui.md` §5.1, TS-08 and T-51-02):

| Outcome | What Home draws |
|---|---|
| Items returned | The items, with their trust strips |
| `[]` returned | Nothing for that registration |
| Refused (403 or 404) | Nothing for that registration, no text; the row shows its empty state if no registration drew an item |
| Unavailable (429, 503, network) | F-013's general problem message for that row only, naming no record |
| No registration | The row's empty state |

### 2.3 `HomeTile`

| `tileKey` | Words | Navigation item (`itemKey`) | Shown when |
|---|---|---|---|
| `log-an-interaction` | "Log an interaction" | `interactions` | the item is in the user's allowed keys **and** `featurePageOf("interactions")` is registered |
| `prepare-a-briefing` | "Prepare a briefing" | `briefings` | the same rule |
| `check-commitments` | "Check commitments" | `my-commitments` | the same rule |
| `find-a-stakeholder` | "Find a stakeholder" | `stakeholders` | the same rule (true today for every role that may open the register) |

The hero button "Log an interaction" (P-04) follows the `log-an-interaction` rule. Each tile's badge icon: `interactions`, `briefings`, `commitments`, `people` (§2.7).

### 2.4 `Greeting`

`part`: `"morning"` (hour < 12), `"afternoon"` (12 ≤ hour ≤ 16) or `"evening"` (hour ≥ 17). The hour is in Australia/Sydney time (Canberra). `firstName` is the first word of `ShellUserView.displayName`, or absent. The words are "Good morning, <firstName>" or "Good morning" when there is no name (A-07). It is the page title of Home (FR-039).

### 2.5 Session marks (`apps/web/src/shared/shell/browser-marks.ts`)

| Key | Value | Cleared |
|---|---|---|
| `srih.navGroups` (new) | JSON array of collapsed `groupKey` values from `NAVIGATION_CATALOGUE` only. Anything else is ignored on read | At sign-out (`SESSION_MARK_KEYS`) |

### 2.6 `KindWord`

The word shown with a strip (FR-051): `interaction` → "Interaction", `commitment` → "Commitment", `issue` → "Issue", `risk` → "Risk", each with its icon (`interactions`, `commitments`, `issues`, `risks`).

### 2.7 Icon for each navigation item (A-10)

| `itemKey` | Icon | `itemKey` | Icon | `itemKey` | Icon |
|---|---|---|---|---|---|
| `home` | `home` | `organisations` | `organisations` | `risks` | `risks` |
| `capture-inbox` | `inbox` | `priority-map` | `map` | `accountability` | `accountability` |
| `my-commitments` | `commitments` | `interactions` | `interactions` | `dashboards` | `dashboards` |
| `stakeholders` | `people` | `issues` | `issues` | `briefings` | `briefings` |
| `data-quality` | `data-quality` | `positions` | `positions` | `admin` | `admin` |

All 15 items of `NAVIGATION_CATALOGUE` are listed; a test fails if an item has no icon (TS-04).

## 3. Count read: `OrganisationTypeCounts` (new read, ADR-F051-03)

| Field | Type | Rule |
|---|---|---|
| `stakeholders.total`, `organisations.total` | integer 0–1,000,000 | Records the user may open, archived left out. Equal to the sum of `count` in `groups` |
| `groups[]` | at most 50 | One per organisation type with at least one record the user may open, plus "No type set" when there are records with no type; sorted by count (largest first) then name |
| `groups[].organisationType` | `{ id: uuid, name: string ≤ 200 } \| null` | `null` means "no type set" |
| `groups[].count` | integer 0–1,000,000 | |

People are counted by the type of the organisation they belong to; an organisation is counted by its own type. A person with no organisation, or whose organisation the user may not open, is counted under "No type set" (ASSUMPTION for the second case: a hidden organisation's type never shows in a count). No record id, name or field appears in the reply. The page draws at most 8 groups and sums the rest as "Other types".

## 4. Pack cases added (FR-029; generator config `data/synthetic/config/families-plan.json`, new)

The family cases (`FAM-DUE-*`, `FAM-HDR-*`, `FAM-FEED-*`, `FAM-CMD-*`, `FAM-TRUST-1` and the rest of the first plan) are not added (`review/moved-out.md`). The existing `DS-*` cases are reused where they fit.

| Case id | What it holds | Reused or new |
|---|---|---|
| `FAM-HOME-TILES-<profile>` | The tiles shown and absent for each test-user profile, with and without test page registrations | New (answer key only) |
| `FAM-HOME-NONE` | A seeded user whose role does not allow the register (sees no tile), held as the test-user profile `no-register` in `families-plan.json` | Picked by the generator from the access answer key. If none exists, the generator stops with a named error |
| `FAM-HOME-CLOCK-09`, `-14`, `-19` | Fixed times on 2026-12-01 in Canberra time and the greeting expected for a user with a first name | New (answer key only) |
| `FAM-HDRCTL-1` | Header controls shown for each switch state (none registered; Ask registered; capture count registered) | New (answer key only) |
| `FAM-ORGTYPE-1` | At least three organisation types across the cast's organisations and people, with at least one type holding records only some seeded users may open, one person with no organisation, and an archived person and organisation that are not counted | New (data and answer key) |
| `FAM-ORGTYPE-NONE` | The counts for a seeded user who may open the register but no record (profile `register-no-records`; 200 with totals 0). The `no-register` user gets 403 instead | New (data and answer key) |
| `FAM-HOME-ROWS-<state>` | Home rows with no registration, with a test card allowed, and with a test card refused | New (answer key only) |
| `FAM-KIND-1` | One synthetic record of each kind (interaction, commitment, issue, risk) for the style guide's strips | New, text under WVR-002; reuses `DS-FEED-1`, `DS-BOARD-1`, `DS-RISK-1` where they fit |

Every person comes from the existing cast. Any new invented text is written into `families-plan.json` under WVR-002, logged in `writing-audit.json` and screened (baseline decisions 4 and 5).

## 5. Answer key (FR-030; `data/synthetic/generated/families-answer-key.json`)

Schema: `contracts/families-answer-key.schema.json`. One entry per case and test-user profile. The entry's `kind` is one of `home-tiles`, `greeting`, `header-controls`, `org-type-counts`, `home-rows`, and the schema fixes the shape of `expected` for each kind (`allOf` with `if`/`then`), so a `greeting` entry holding tile lists is refused. Each entry names its `tests` (TS ids of `test-strategy.md`). It is never loaded into the hub, the web bundle or a mock (TS-20 build scan, as F-050 T-08).

## 6. Style-guide sample (FR-031)

`apps/web/src/features/style-guide/style-guide-sample.json` gains a `theme` block (schema `contracts/families-sample.schema.json`) built by `data/synthetic/theme-sample.ts` from the pack. It is marked `simulated: true` and is byte-identical across two builds from the same configuration and seed.

## 7. State transitions

The only state is UI state: the group collapse (session), the user menu open or closed, the palette open or closed (F-010), the sidebar collapsed or expanded (F-010) and a Home card loading, loaded, empty or unavailable. Nothing is saved. No record state changes in F-051.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/051-design-system-families-for/spec.md` | revised after plan feedback 1 | recorded in the G3 pack |
| `specs/051-design-system-families-for/design/target.html` | design target | `e8b004dd6bbc` |
| `specs/050-design-system-and-modern/contracts/design-tokens.schema.json` | 2.0.0 | `b0c6991bd199` |
| `specs/050-design-system-and-modern/contracts/design-system-answer-key.schema.json` | F-050 | `74bf4a47857d` |
| `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` | F-014 (`StakeholderCard`, `CardPage`) | recorded in the G3 pack |
| `packages/navigation-catalogue/navigation-catalogue.ts` | as merged | recorded in the G3 pack |
| `data/synthetic/config/design-system-plan.json` | pack 2.9.0 | `5b8a75dc4309` |
| `packages/design-tokens/tokens.ts` | as merged | `a601766fd4d1` |
