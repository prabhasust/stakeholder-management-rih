# Research: Design system and modern UI theme (F-050)

**Stage**: plan (Phase 0) | **Date**: 2026-12-06 | **Spec**: [spec.md](./spec.md) (`4a1df4f60cc9`, the G2-approved text)

Each item is a decision the plan rests on. Labels: **Source** (with ID), **Observed** (read or run in this session),
**Assumption**, **Proposal**. No item below is a person's decision unless it says so.

The spec has no `[NEEDS CLARIFICATION]` marker. Q1 to Q5 and D-01 to D-04 were accepted at G2 (approval record
`governance/approvals/050-design-system-and-modern/G2.yaml`, notes). The G2 record asks the plan to "carry the
worth-fixing items into the plan"; R-14 to R-21 do that.

## R-01 Where the token tiers live

- **Decision**: Keep one package, `packages/design-tokens` (F-010 ADR-F010-04). Add `base.ts` (base tokens: raw
  values per set), keep `tokens.ts` for semantic tokens (the 19 FS §9.2 names unchanged, plus the new semantic names of
  `data-model.md` §1.2), and add `component-tokens.ts` (component tokens, each a reference to a semantic token).
  **Base tokens never become CSS custom properties**: `apply-tokens.ts` sets semantic tokens only, and component tokens
  are written once in `apps/web/src/shared/theme/component-tokens.css` as `var(--semantic-name)` references. A screen
  therefore *cannot* use a base token (FR-002), and the token-use check (R-11) proves no screen writes its own value.
- **Rationale**: FR-002 and FE-26 ask for three tiers and one package; making the base tier unreachable is a structural
  control, not a review rule. The FS §9.2 names stay as semantic tokens, so F-010's 19 CSS variables and every merged
  screen keep working (FR-002 "nothing merged breaks").
- **Alternatives**: a second package for base tokens (rejected: P3, two places for one concept); a token build tool
  such as Style Dictionary (rejected: a new dependency, ADR and radar change for no requirement); base tokens as CSS
  variables with a lint ban (rejected: a review control where a structural one is available).
- **Contract**: the token contract `specs/010-web-app-shell/contracts/design-tokens.schema.json` becomes 2.0.0
  (required `catalogue` and wider `tokenSet`), by ADR-F050-01 and CR-F050-01 (D-04). The proposed file is
  `contracts/design-tokens.schema.json`.

## R-02 Contrast report: every pair used, both densities

- **Decision**: Extend `token-pairs.ts` so each pair names the primitives or patterns that use it (`usedBy`), and add
  the pairs of `data-model.md` §2 (component tokens, focus ring against each surface it sits on, each chart colour
  against `color.surface`, border against both surfaces). `buildContrastReport` iterates set × density × pair.
  Colours do not change with density, so the density rows repeat the colour check; they exist so SC-001's "both
  densities" is a listed fact, not an inference. Component tokens are resolved to their semantic colour before the
  ratio is worked out. A pair whose `usedBy` is empty fails the coverage test (TS-03): every pair listed is used and
  every colour pair a component uses is listed (the token-use check extracts each component's foreground and
  background tokens from `component-tokens.css`).
- **Source**: FR-006, NFR-UX-03, F-010 FR-019 (**Observed**: `contrast.ts` already rounds down and fails the build).
- **Focus ring placement**: the ring is drawn with a 2 px offset, so the colours next to it are the surface it sits on
  (`color.surface`, `color.surface.alt`) and never the filled button. The report checks the ring against both surfaces.
- **Contract**: `contrast-report.schema.json` 1.1.0 adds `density` and `usedBy` to each row (CR-F050-01 part B).

## R-03 Who-can-see words (Q1, A-05)

- **Observed**: the ring fence does **not** reach the web app. `records-bff.openapi.yaml` (F-013) and
  `register-bff.openapi.yaml` (F-014) both say "Scope is never returned (FS 9.6)"; no view schema has a scope field.
- **Decision**: the backend works out the phrase and returns only the phrase. Each record view gains a `trust` object
  (`data-model.md` §3) whose `whoCanSee` is the text the backend-only profile setting `trustStrip.whoCanSee` gives for the
  record's (ring fence, sensitivity) pair, or the fixed fallback "Only people with access to these records can see
  this." The scope code never leaves the backend. This is a public API change: ADR-F050-02, CR-F050-02 (F-013
  `RecordView`) and CR-F050-03 (F-014 views and cards), as A-05 requires.
- **Rationale**: sending the scope code and mapping it in the browser would put the word the hub must never show
  (FS §9.6) into every reply; resolving it on the server keeps that word off the wire and is no extra store call (the
  backend already reads `scope` for the access decision, F-006).
- **Fail closed (P7)**: a scope the setting does not list, or a missing setting, gives the fallback phrase. The phrase
  grants nothing; it is words only. The sensitivity used is the one F-006/F-008 already decided (an unreadable level
  is already treated as `restricted`).
- **Alternatives**: level-only words with no API change (the spec reviewer's option B; rejected because G2 accepted Q1
  option A); scope code to the browser (rejected above).

## R-04 Hover preview card: which door (FR-016, FS §9.8)

- **Decision**: for a person or organisation, the card calls F-014's existing record door with a new optional query
  `view=card` (`getPersonRecord`, `getOrganisationRecord`; CR-F050-03). That view returns `StakeholderCardView`: the
  existing `StakeholderCard` fields (the preview's facts: name, position title, organisation, status, primary
  owner, sensitivity, unverified) plus `organisationType` (FR-016 asks for it), `maskedFields` and `trust`. For any other table (later features) the card calls F-013 `getRecord`
  with `fields` set to the facts it shows.
- **Rationale**: FR-016 requires "an existing read door" and "only the fields it shows". F-014's view code already
  works out the nearest visible organisation and the current primary owner as the user (F-014 FR-020); a card view
  skips the linked lists and Roles seen, so it costs 3 store calls instead of the person page's up to 8 (NFR-001
  budget). A `fields` read on F-013's generic door could not give the organisation's name or the primary owner without
  two more calls.
- **When it asks**: after the pointer rests 400 ms or on keyboard focus; one request per open card; no cache beyond the
  open card (`Cache-Control: no-store` is already on every reply). A touch tap follows the link (FR-016).
- **Alternatives**: a new card door (rejected: the spec forbids new doors); the full record view (rejected: asks for
  more than it shows, FS §9.8).

## R-05 Source and "checked by a person" (FR-017 (c), (d))

- **Observed**: the person and organisation `source` field is free text (`person.schema.json`, maxLength 200), so it
  cannot be mapped to the five phrases reliably. `personType`, `verified`, and on interactions and capture items
  `sourceType`, are structured.
- **Decision**: the backend derives `trust.source` from structured fields only (`data-model.md` §3.2): internal person →
  `directory`; `sourceType` email or calendar → `email`, `calendar`; a record made by a migration batch → `imported`
  (no merged feature sets it, so it is shown only on the style guide); otherwise `hub`. The free-text `source` stays a
  detail field and is not shown in the strip.
- **"Checked" state**: `ai-suggested` while `aiSuggestedFields` is non-empty; `not-checked` for an unverified record or
  a directory-synced person (written by the directory-sync identity, not by a person); `confirmed` for a verified
  record whose source is email, calendar or imported; `entered` otherwise. The words are in `data-model.md` §3.3.
  **ASSUMPTION** (DEC-F050-06): FR-017 (d) lists only "Confirmed by a person" and "Entered by a person" besides the AI
  state; for directory-synced people neither is true, so the strip says "Not checked by a person". This is the
  truthful and most restrictive reading (it never claims a check that did not happen); open item OI-F050-03 for the
  product owner.
- **AI-suggested fields**: no merged feature produces AI-suggested values on a record (F-018, F-020 are not merged), so
  every merged door returns `aiSuggestedFields: []`. The owning feature fills it when it builds its view; the strip and
  the AI label already render it. The style guide proves both states from the pack sample.

## R-06 Command bar (FR-020, Q5)

- **Observed**: `CommandPalette.tsx` (F-010) lists pages the roles allow and the entries a record page registers
  (`palette-hook.ts`, F-013 FR-044); the header's quick create lists `quick-create-registry.ts` entries filtered by
  `GET /api/v1/me/access` (F-013 FR-021).
- **Decision**: extend `CommandPalette.tsx` in place: three named groups (`Pages`, `This record`, `Create`), the third
  filled from the same quick-create registry with the same MyAccess filter the header uses (one filter function, moved
  to `quick-create-registry.ts`, used by both). No new registry. Ctrl-K inside a text field still opens it; Escape
  returns focus to the field with its text unchanged (`useModalDialog` already returns focus).
- **Alternatives**: a new command registry (rejected: P3, a second definition).

## R-07 Density (FR-008, Q4)

- **Decision**: a `data-density` attribute (`comfortable` | `compact`) on the document element, set from
  `sessionStorage` key `srih.density` (value `compact` or absent), written in `browser-marks.ts` and cleared at sign-out
  by `clearSessionMarks`, exactly as F-010 keeps the navigation choice (`useNavigationCollapse`). The switch is a
  `menuitemradio` pair in `UserMenu.tsx`. Component tokens read `--density-*` variables switched by the attribute.
- **Target size (spec review pass 1, item 1)**: the plan sets **32 × 32 CSS px** as the smallest interactive target of
  comfortable density's controls in a dense table row; compact density never goes below it. Row heights: comfortable
  48 px, compact 36 px; control heights: comfortable 40 px, compact 32 px. **Proposal** (DEC-F050-01), recorded in the
  token catalogue (`size.target.min`).

## R-08 Reduced motion (FR-007)

- **Decision**: every motion uses the `motion.duration.*` tokens; one rule in `shared/theme/motion.css`
  `@media (prefers-reduced-motion: reduce)` sets each duration to `0ms` and turns the skeleton shimmer off. No
  component sets its own duration (token-use check). The Playwright suite runs with `reducedMotion: 'reduce'` and
  asserts computed `transition-duration` and `animation-duration` are `0s` on the pane, drawer, preview card, feed
  expander and skeleton (TS-09).

## R-09 Charts, organisation chart and board without packages

- **Decision**: the small trend chart is an inline SVG drawn by `TrendChart.tsx` (polyline, points, axis labels as
  text) with a visually hidden `<table>` equivalent. The organisation chart is a nested list rendered as boxes and
  lines with CSS; zoom is a CSS `transform: scale()` of the canvas in three fixed steps (75 %, 100 %, 125 %) plus reset;
  expand and collapse are buttons with `aria-expanded`. The list view is the same tree as a WAI-ARIA tree with arrow
  keys. The board uses native HTML drag and drop for pointer moves and a "Move to…" menu for the keyboard (FR-032).
  The risk matrix is a `<table>` with row and column headers.
- **Source**: FR-012 and the user's instruction ("No new dependency without an ADR"); F-013 ADR-F013-03 (building
  blocks without new packages); technology radar 2.x (React, TypeScript, Vite approved).
- **Alternatives**: a chart library, a drag-and-drop library, an org-chart library (rejected: each is a new dependency
  that needs an ADR and adds to the first-load budget).

## R-10 Styling approach

- **Observed**: merged components use inline style objects (`chipStyle`) and one stylesheet
  (`apps/web/src/shared/design-tokens.css`).
- **Decision**: plain CSS files imported by the components (Vite handles them; no package), with class names prefixed
  `srih-`. Inline style objects move to classes so that density, reduced motion and forced colours can apply through
  media queries and attributes. `design-tokens.css` is split into `shared/theme/base.css` (elements),
  `component-tokens.css`, `motion.css`, `density.css`, and per-component files beside each component.
- **Alternatives**: CSS modules (no package needed, but it changes how every merged test finds elements; rejected for
  FR-042), CSS-in-JS (rejected: dependency).

## R-11 Proving "no value of its own" (FR-002, FR-043, SC-002)

- **Decision**: a token-use check, `scripts/check-token-use.ts`, run by `npm run lint`. It fails when, outside
  `packages/design-tokens/` and `apps/web/src/shared/theme/`: a CSS or TSX file holds a colour literal (hex, `rgb(`,
  `hsl(`, named colour), a length in `px`, `rem` or `em` other than `0` and the 1 px hairline border, a
  `transition`/`animation` duration literal, or a `var(--…)` that is not a semantic or component token name. It also
  fails when any `--base-` variable name appears anywhere (belt and braces for R-01).
- **Rationale**: SC-002 is a count (0); a check that counts is the evidence. The repository's lint runner
  (`scripts/run-quality-checks.ts`) already runs project checks; this is one more.

## R-12 Style guide page (FR-045, Q2)

- **Decision**: address `/design-system` (not in the navigation catalogue, so not in the navigation or the command
  bar). Shown only when the web settings' environment mode is exactly `simulated` or `sandbox`; any other value
  (`live`, missing, unrecognised) shows the shell's "can't find that page" page (fail closed, as F-013's proving pages
  decide on `simulated`). The page and the sample are one lazily loaded chunk (`React.lazy` with a dynamic import),
  so the first-load bundle is unchanged (FE-33) and the chunk is requested only when the address is allowed.
- **Content**: only `data/synthetic/generated/style-guide-sample.json`, produced by the pack generator (FR-052). The
  build-state choice (F-021, F-024, F-030, F-035 merged or not, FR-050) is a control on the style guide page that
  changes only the sample it renders; it is held in the page's memory and never read by any other screen
  (spec review "worth fixing" 4; DEC-F050-04). On real screens, "merged" is decided by the feature-page registry
  (R-13).

## R-13 "Absent, not disabled" on real screens (FR-055, FR-056, FR-059)

- **Decision**: a quick link, tab or quick-action icon is shown only when (a) the feature behind it has registered
  itself in an existing registry (feature pages, `shared/shell/feature-pages.ts`, for links and tabs that open a
  feature's view; quick create, for "log interaction"), and (b) the reply the page already has allows the action
  (`allowedActions`, MyAccess). In this build none of F-016, F-021, F-024, F-030, F-035 is merged, so the quick-link
  row and those tabs are absent on the register pages. No new registry.

## R-14 Spec review items carried into the plan (G2 "carry the worth-fixing items")

| Item (spec review) | Decision in this plan |
|---|---|
| Pass 1 #1 FR-008 target size | R-07: 32 × 32 CSS px (DEC-F050-01) |
| Pass 1 #2 Active, Moved, Left colours until F-025 | Reuse F-014's mapping (**Observed** `RegisterBadges.tsx`): Active = `good` (tick), Moved = `cooling` (down triangle), Left = `steady` (circle); one definition moved to `shared/components/status-tones.ts` and used by every family (DEC-F050-02) |
| Pass 1 #3 Source phrases for email, calendar, imported have no scenario | Style-guide sample cases and answer-key entries for each source value (TS-11); `design-system-ui.md` UI-03 |
| Pass 1 #4 FR-023 four facts overlap the band's other fields | The band's fixed fields (avatar, name, title, organisation, status, owners, trust strip) are the band; the "header facts" are the highlight row under it, at most four, and a fact already in the band is not repeated there (for a person: last interaction only today, others shown in the band) (DEC-F050-03) |
| Pass 1 #5 `clarifications-pending.md` wording of Q1 | Not a plan matter; the file is spec-stage history. Recorded, no change |
| Pass 1 #6 Style-guide board effect of a move | A move on the style guide changes only the page's in-memory sample and says "On this page a move changes nothing in the hub." (DEC-F050-05) |
| Pass 1 #8 S11 escalation flag missing from coverage | The matrix pattern states each risk's escalation only if F-023 supplies it; the adoption guide names S11's escalation flag as F-023's (FR-044). Recorded as a coverage note in the G3 pack |
| Pass 2: Story 10 sc. 2 refusal untestable | No merged feature has an add-chip door, so the control is absent on real screens; the backend-refusal check applies only where a merged feature provides the door (it is that feature's test). The style guide shows the control in two labelled states, "with the right to add" and "without" (DEC-F050-07) |
| Pass 2: FR-056 email icon | No merged feature carries an email action; the icon is absent for every user in this build. When its carrier is named it may only open a draft for a person to review and send nothing itself (FR-060's rule). Open item OI-F050-04 names the carrier (product owner) |
| Pass 2: FR-057 example tiles the register can supply | R-15 |
| Pass 2: build-state setting read only on the style guide | R-12 (DEC-F050-04) |
| Pass 2: "Roles seen" tab vs panel | On the themed person page the F-014 Roles seen panel is the content of the "Roles seen" tab; it is not shown twice (DEC-F050-08) |
| Pass 2: quote FR-060's two sentences in the scenario | The UI contract (UI-12) and the answer key quote them; the spec is not changed |

## R-15 Count tiles the merged register can fill (FR-057)

- **Observed** (`register-bff.openapi.yaml`): `OrganisationRecordView.lastContact` and `LinkedLists` exist;
  `PersonRecordView` has `linked` but no `lastContact`.
- **Decision**: on the person page: "Commitments", "Issues", "Risks" (counts of linked records the user may open, from
  `linked`). On the organisation page: the same three plus "Days since last contact" (from `lastContact`, worked out in
  Canberra time). No status colour on these, because "open" and "overdue" are F-021's to decide (F-014 Q2). "Overdue",
  "open commitments" and "interactions this quarter" tiles appear only on the style guide from the pack until F-021
  and F-016 supply them. No tile shows a score (FR-057, FR-063).

## R-16 Pack and answer key

- **Observed**: pack `2.6.0` (`data/synthetic/config/pack.json`); answer keys under `data/synthetic/answer-key/`;
  `invented-names.json` has no name with an apostrophe and no hyphenated name.
- **Decision**: pack `2.7.0`. New generator modules `data/synthetic/design-system-items.ts` (cases of FR-050),
  `design-system-answer-key.ts` (FR-051) and `style-guide-sample.ts` (FR-052), wired into `generate-pack.ts` after the
  register steps, logged like `register-generation-log.json`. New invented names (one word, hyphenated, apostrophe,
  too long for a card) are added to the generator's configuration by the coding agent under WVR-002, logged in
  `writing-audit.json` and screened by `name-screening.ts` (baseline decisions 4 and 5). Answer key
  `data/synthetic/answer-key/design-system-answer-key.json`, schema `contracts/design-system-answer-key.schema.json`;
  it is never loaded into the hub or a mock (a build test checks the web bundle and the mock seed).

## R-17 Performance and bundle

- **Observed**: `tests/performance/bundle-size.test.ts` holds the FE-33 budget F-010 set at its G3 (DG-08): 173,532
  bytes gzip for the first load.
- **Decision**: keep that budget (FR-046 "against the FE-33 budget set at G3"); the style guide is a lazy chunk and the
  families add CSS and small components only. Page loads are measured by a new Playwright config,
  `tests/performance/playwright.themed.config.ts`, script `test:perf:themed`, over every themed screen (3 s for 95 %;
  LCP, INP, CLS reported against 2.5 s, 200 ms, 0.1; binding once NFR-PERF-11 and FE-32 are confirmed, F-013 FR-039).

## R-18 Before-and-after screenshots (FR-046)

- **Decision**: the first build task captures "before" screenshots of every merged screen in light, dark and contrast
  from the commit this branch started at (`50ae1a1`), with the pack's data and the SIMULATED DATA tag, into
  `test-results/screenshots/before/`. The same Playwright spec runs again at the end for "after". The G5 pack lists
  them per screen and per FR-053 to FR-063.

## R-19 Icons (FR-047)

- **Observed**: `apps/web/src/shared/components/Icon.tsx` holds the hub's icon set as text glyphs (lock, ai, source,
  good, steady, cooling, risk, overdue, error), each hidden from screen readers beside a word.
- **Decision**: new icons (person, organisation, email, calendar, note, system, follow, noted, back, more, expand,
  collapse, zoom in, zoom out, reset, unread, interaction, document, commitment, issue, risk, position) are added to the
  same `Icon.tsx` as text glyphs or simple inline SVG paths drawn for the hub. No icon font, no image of another
  product's icon.

## R-20 Teams, dark and contrast

- **Observed**: F-010 FR-028 already follows the device or Teams theme (`teams-host.ts`, `apply-tokens.ts`).
- **Decision**: unchanged mechanism; every new semantic token has a value in all three sets (FR-004), and the forced
  colours block of `base.css` is extended so every status, overdue, sensitivity and AI signal keeps its icon and word
  (NFR-UX-04).

## R-21 Proposed values awaiting the product owner

P-01 (sentence case) and P-02 (typeface) stay open; the plan builds D-01 and D-02. P-03 (8 categorical, 5
sequential colours) is built as written: the matrix scales are 1 to 5 (FS-RSK-01), so five steps are needed, and eight
categories cover the series the spec names. All new values are placeholders (`placeholder: true`).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/050-design-system-and-modern/spec.md` | G2-approved | `4a1df4f60cc9` |
| `governance/approvals/050-design-system-and-modern/G2.yaml` | 2026-12-06 | `76794055d0fa` |
| `specs/050-design-system-and-modern/reviews/spec-review.md` | Pass 2 | `1405fee7cb44` |
| `specs/010-web-app-shell/contracts/design-tokens.schema.json` | F-010 | `3e23a186c317` |
| `specs/010-web-app-shell/contracts/environment-profile.schema.json` | 1.1.0 to 1.3.0 | `faa57637f12e` |
| `specs/010-web-app-shell/contracts/contrast-report.schema.json` | F-010 | `3b5fd2b2caf4` |
| `specs/013-record-screens-framework/contracts/records-bff.openapi.yaml` | 1.0.0 | `5d03cbf76fe9` |
| `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` | 1.0.0 | `122511091703` |
| `packages/design-tokens/tokens.ts`, `token-pairs.ts` | F-010 | `046c75b7e588`, `4a96603ab727` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/design-reference.md` | draft 30 Nov 2026 | `52f9b07ea5d1` |
| `governance/standards/frontend-standard.md` | 2.7.0 | `b8e12203c5c5` |
| `governance/standards/technology-radar.yaml` | as in manifest | `9f509be5d13a` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | 1 Dec 2026 | `91a1c1d7b4cf` |
