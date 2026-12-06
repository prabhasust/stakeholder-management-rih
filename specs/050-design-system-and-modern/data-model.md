# Data model: Design system and modern UI theme (F-050)

**Stage**: plan (Phase 1) | **Spec**: [spec.md](./spec.md) | **Research**: [research.md](./research.md)

No business table, field or door is added (spec "Key Entities"). This file defines the design-system entities, the
`trust` facts the backend adds to existing record views, two settings and the test material. Identifiers here are
spelled the same in `plan.md`, `contracts/*` and the CRs.

## 1. Design token (existing, extended)

**Source**: FS §9.2; FR-002 to FR-012; ADR-F050-01. Shape: `contracts/design-tokens.schema.json` (2.0.0, proposed).

| Attribute | Meaning |
|---|---|
| `name` | Dotted name, for example `color.focus.ring`. CSS variable: dots to hyphens (`--color-focus-ring`) |
| `tier` | `base`, `semantic` or `component` (FR-002) |
| `group` | `colour`, `type`, `space`, `radius`, `elevation`, `motion`, `density`, `focus`, `chart` |
| value per set | one value in each of `light`, `dark`, `contrast` (FR-004); for a component token, a reference to one semantic token |
| `placeholder` | `true` until the design lead records the client's value (FR-005) |
| `overridable` | `true` only for semantic colour tokens; a profile may set those (hex only) and nothing else (T-08) |

### 1.1 Base tokens (`packages/design-tokens/base.ts`)

Raw values per set: the neutral grey ramp, the accent ramp, the status hues, the chart hues, the length steps and the
shadow values. **Never a CSS variable** (R-01). Semantic tokens are written as references to base names in the
package source, resolved to values when the package builds its sets. Names: `base.<group>.<step>`, for example
`base.grey.10`.

### 1.2 Semantic tokens (`packages/design-tokens/tokens.ts`)

The 19 FS §9.2 names are unchanged (same names, same CSS variables, same constraints; `button.primary.case` stays
`uppercase`, D-01). New semantic tokens (all placeholders):

| Group | Names | Values (light / dark / contrast) or rule |
|---|---|---|
| colour | `color.border` | `#7B8794` / `#7D8995` / `#FFFFFF` |
| focus | `color.focus.ring` | `#1F5FA8` / `#7DB3E8` / `#FFFF66` |
| focus | `focus.ring.width`, `focus.ring.offset` | `3px`, `2px` in every set |
| colour | `color.avatar.background` | `#E1E5EA` / `#3A424B` / `#262626` (neutral; never per person, FR-014) |
| chart | `color.chart.category.1` to `.8` | light `#2F6DB5 #A1572B #3D7F6E #8A3F8F #5E6B12 #B23A6A #4F5DA8 #6D5A4B`; dark `#8DB8F0 #F0A877 #7FD1BC #D9A3DD #C9D46E #F29BBE #A9B3F2 #CBB8A6`; contrast `#99CCFF #FFB380 #80FFDD #F0B3FF #E6FF80 #FFB3D9 #B3BFFF #E6D5C3` (P-03) |
| chart | `color.chart.sequence.1` to `.5` | light `#6A8CAB #557A9C #43678A #335576 #234260`; dark `#6F8FAD #86A6C3 #9DBCD8 #B5D2EA #CFE6F8`; contrast `#8FB8E0 #A6C8E8 #BDD8F0 #D4E7F7 #EBF5FF` (P-03; 5 steps for the 1 to 5 scales, FS-RSK-01) |
| type | `font.size.small`, `font.size.title.3`, `font.size.title.2`, `font.size.title.1` | `13px`, `18px`, `22px`, `28px` (`font.size.body` stays 14 to 16 px, FR-003) |
| type | `font.weight.regular`, `font.weight.strong` | `400`, `600` |
| type | `font.numeric` | `tabular-nums` (fixed-width numerals for dates and counts, FR-003) |
| type | `line.height.body`, `line.height.title` | `1.5`, `1.25` |
| elevation | `elevation.1`, `elevation.2`, `elevation.3` | exactly three (FR-003): card, raised (drawer, preview card), overlay (dialogs, Ask pane). In `contrast` each is `none` and a 1 px `color.border` outline is used instead |
| radius | `radius.small`, `radius.card` (existing), `radius.pill` | `4px`, `8px`, `999px` |
| space | `space.1` to `space.6` | 1 to 6 × `space.unit` (8 px grid, FR-003) |
| motion | `motion.duration.short`, `motion.duration.medium`, `motion.easing.standard` | `120ms`, `200ms`, `cubic-bezier(0.2, 0, 0, 1)`; `0ms` under reduced motion (FR-007) |
| density | `density.row.comfortable`, `density.row.compact` | `48px`, `36px` |
| density | `density.control.comfortable`, `density.control.compact` | `40px`, `32px` |
| density | `size.target.min` | `32px` in both densities (DEC-F050-01; FR-008) |

Colour values are proposals checked by the contrast report as the first build task (TS-01, TS-03). A value that fails
is changed until the report passes (package README rule); it is never kept.

**Canvas and card (FR-001)**: the page canvas uses `color.surface.alt`, cards use `color.surface`. No new surface
token is needed (P3).

**Not overridable**: type, space, radius, elevation, motion, density and focus width tokens are fixed by the package;
a profile can change semantic colours only (and the existing `font.family`, `font.size.body`, `radius.card` patterns
F-010 allows). Brand change = settings only (FR-005).

### 1.3 Component tokens (`packages/design-tokens/component-tokens.ts`, written to `shared/theme/component-tokens.css`)

One small set per primitive, each a reference to a semantic token, for example
`component.chip.border.status-good` → `color.status.good`; `component.avatar.background` → `color.avatar.background`;
`component.card.elevation` → `elevation.1`; `component.preview.elevation` → `elevation.2`; `component.button.primary.background`
→ `color.brand.primary` or `color.brand.dark` (F-010 FR-019 rule, chosen by the contrast report). The naming rule is `contracts/design-system-ui.md` §2; the full
list lives in `component-tokens.ts` (TS-02 checks that every component token resolves to a semantic token in all three
sets and that none resolves to a base name).

## 2. Contrast pair (existing, extended)

**Source**: FR-006, NFR-UX-03; F-010 data-model 2.3. Shape: `contrast-report.schema.json` 1.1.0 (CR-F050-01 part B).

| Attribute | Meaning |
|---|---|
| `foreground`, `background` | Token names (semantic or component; component resolved to its semantic colour) |
| `kind` | `text` (4.5:1) or `large-text-or-interface` (3:1) |
| `set` | `light`, `dark`, `contrast` |
| `density` | `comfortable`, `compact` |
| `usedBy` | The primitives and patterns that draw this pair (at least one) |
| `ratio`, `required`, `passes` | As F-010 |

Added pairs (beyond F-010's nine): text and muted text on `color.avatar.background`; `color.border` on both surfaces
(interface); `color.focus.ring` on both surfaces (interface); each `color.chart.category.N` and `color.chart.sequence.N`
on `color.surface` (interface, FR-006 "each chart colour against the card surface"); each status colour, overdue and
AI colour on both surfaces as an interface part (chip border and icon); `color.link` on `color.surface.alt`;
`color.brand.onPrimary` on the chosen button background. The report fails the build if any row fails.

## 3. Trust facts (`trust`, new object on existing record views)

**Source**: FR-017, FR-018; FS §9.3, §9.5, §9.6, FS 5.2, FS 5.4; Q1; ADR-F050-02. Shape:
`contracts/trust-facts.openapi.yaml#/components/schemas/TrustFacts`. Added to F-013 `RecordView` (CR-F050-02) and to
F-014 `PersonRecordView`, `OrganisationRecordView`, `StakeholderCard` and the new `StakeholderCardView` (CR-F050-03).
Worked out by the backend from what it already reads for the access decision; no extra store call.

| Field | Type | Data class | Meaning |
|---|---|---|---|
| `whoCanSee` | string, 1 to 200 | general | The phrase for the record's (ring fence, sensitivity) pair from `trustStrip.whoCanSee`, else the fallback (§3.1) |
| `source` | enum `hub`, `directory`, `email`, `calendar`, `imported` | general | Where the record came from (§3.2) |
| `sourceLink` | object `{table, id}` or null | general | A source record or document the user may open; null unless the owning feature read it as the user. Every merged door sends null |
| `checked` | enum `ai-suggested`, `confirmed`, `entered`, `not-checked` | general | Whether a person has checked it (§3.3) |
| `unverified` | boolean | general | Same value as the view's existing `unverified` (F-014 FR-024); false where the table has no `verified` field |
| `aiSuggestedFields` | array of field names, 0 to 30, unique | general | Fields whose value is AI-suggested and not confirmed (FR-018). Every merged door sends `[]` |

The view's existing `sensitivity` is the strip's part (a). No name of who confirmed is ever sent (FR-017).

### 3.1 Who-can-see phrase (setting, new)

`trustStrip.whoCanSee`, a top-level block of the environment profile (1.4.0, CR-F050-01 part C), read by the backend
only and never copied to the browser (the profile's `shell` block is copied, so the setting is not there): at most 12 rows, one per
(`ringFence`, `sensitivity`) pair. `ringFence` is one of the canonical scopes `network`, `retail-facing`,
`network-and-retail-facing`, `hub-wide`; `sensitivity` one of `general`, `sensitive`, `restricted`; `phrase` a content
value (1 to 200 characters, `status` `placeholder` or `client_value`). The UST profile and the simulated fixtures carry
neutral placeholder phrases. A missing setting, a missing row or a scope the backend does not know gives the fallback
**"Only people with access to these records can see this."** Validation (loader and build): no phrase may contain the
word "scope" or a scope code (case-insensitive), so a setting cannot break FS §9.6. Holds no personal data.

### 3.2 Source derivation (backend)

| Condition (first that applies) | `source` | Words in the strip |
|---|---|---|
| Person with `personType = internal` | `directory` | From the directory |
| `sourceType = email` (interaction, capture item) | `email` | From an email |
| `sourceType = calendar` | `calendar` | From a calendar meeting |
| Record written by a migration batch (F-033) | `imported` | Imported |
| Any other | `hub` | Entered in the hub |

The free-text `source` field is not used (research R-05).

### 3.3 "Checked by a person" derivation (backend)

| Condition (first that applies) | `checked` | Words in the strip |
|---|---|---|
| `aiSuggestedFields` not empty | `ai-suggested` | AI-suggested, not yet confirmed (with the AI label) |
| `unverified = true`, or `source = directory` | `not-checked` | Not checked by a person (DEC-F050-06) |
| `source` is `email`, `calendar` or `imported` | `confirmed` | Confirmed by a person |
| Any other | `entered` | Entered by a person |

While `unverified` is true the strip also shows the Unverified badge in words (FR-017 (d)).

## 4. Density choice (new, browser only)

`sessionStorage` key `srih.density`, value `compact`; absent means `comfortable` (default). Written and read only in
`browser-marks.ts`, cleared at sign-out. Not sent to the backend, not stored by the hub, no personal data (Q4; F-010
data-model 3.3 pattern).

## 5. Style-guide sample (new, test and demonstration material)

`data/synthetic/generated/style-guide-sample.json`, schema `contracts/style-guide-sample.schema.json`. Produced by the
pack generator from the pack (FR-052); carries `simulated: true` and the pack version; byte-identical across two builds
of one configuration (SYN-SEED-01). Holds: tokens to show (names only; values are read from the package at run time),
people and organisations (name cases, statuses, trust cases), work records (commitments per board column, risks across
the matrix), feed entries (person and system, captured email and calendar in both states), conversations, count tiles,
series, chips, and the build-state cases. Loaded only by the lazy style-guide chunk (R-12). Never in live mode.

### 5.1 Build-state choice (style guide only)

For each of `F-021`, `F-024`, `F-030`, `F-035`: `merged` or `not-merged`. A control on the style-guide page, held in
the page's memory, default `not-merged`; read by no other screen (DEC-F050-04).

## 6. Design-system answer-key entry (new, test only)

`data/synthetic/answer-key/design-system-answer-key.json`, schema `contracts/design-system-answer-key.schema.json`. One
entry per FR-050 case and seeded user: `caseId` (`DS-<group>-<n>`), `seededUser`, the expected values FR-051 lists
(trust strip, header facts and hidden ones, initials, pinned order, board column and matrix cell, tiles, chips, quick
links, tabs and quick actions per build state, trend series and table, conversation rows, chart and list and
breadcrumb for the hidden-level case) and `tests` (the test names that use it). Never loaded into the hub or a mock
(FR-051; TS-12).

## 7. Shared value lists (one definition each, P3)

| List | Values | Where defined (first or reused) |
|---|---|---|
| Sensitivity levels | `general`, `sensitive`, `restricted` → General, Sensitive, Ministerial – restricted | Reused: F-006 `Sensitivity`, F-013 `SensitivityBadge` |
| Status tones | `good`, `steady`, `cooling`, `risk`, `overdue` | Reused: F-013 `StatusChip` |
| Person status words and tones | Active/`good`, Moved/`cooling`, Left/`steady` | Reused from F-014 `RegisterBadges.tsx`; moved to `shared/components/status-tones.ts` (DEC-F050-02) |
| Work-record status tones | as F-013 `RecordHeader` `STATUS_TONES` | Reused; moved to the same `status-tones.ts` |
| Trust source | `hub`, `directory`, `email`, `calendar`, `imported` | **First definition** (`TrustFacts.source`) |
| Checked state | `ai-suggested`, `confirmed`, `entered`, `not-checked` | **First definition** (`TrustFacts.checked`) |
| Board columns (commitments) | Open, In progress, Overdue, Done | FR-032 (screen-set; F-021 owns the meaning) |
| Pinned groups | `overdue`, `due-soon`, `rest`; due soon = within 7 days (A-03) | **First definition** (`shared/records/pinned-order.ts`) |
| Initials rule | first letter of first and last word; one letter for one word; hyphenated part = one word | **First definition** (`shared/components/initials.ts`), replacing the local `initialsOf` in F-013 `RecordHeader` |
| Density | `comfortable`, `compact` | **First definition** |
| Acknowledgements | Noted, Follow | FS-SOC-02, FS-SOC-04 (words only; F-035 owns behaviour) |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/050-design-system-and-modern/spec.md` | G2-approved | `4a1df4f60cc9` |
| `packages/design-tokens/tokens.ts` | F-010 | `046c75b7e588` |
| `specs/010-web-app-shell/contracts/design-tokens.schema.json` | F-010 | `3e23a186c317` |
| `specs/013-record-screens-framework/contracts/records-bff.openapi.yaml` | 1.0.0 | `5d03cbf76fe9` |
| `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` | 1.0.0 | `122511091703` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
