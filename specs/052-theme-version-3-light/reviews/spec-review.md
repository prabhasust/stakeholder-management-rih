# Independent review: spec gate

Pass: 1

Blocking findings: 6

Verdict (E01): Not ready. 6 blocking.

## Blocking

- **B1. `spec.md` FR-005, FR-011, Story 1 sc. 7, Edge cases ("Under 768 px the sidebar is a drawer")**: these describe a shell that is not on the base.
  - The spec says icon-only from 768 to 1279 px, 264 px from 1280 px, and a drawer under 768 px.
  - `apps/web/src/shared/shell/shell.css` shows icon-only from 768 to **1199** px (line 441) and the full sidebar from 1200 px (line 492). Under 768 px the sidebar is `display: none` (lines 562 to 570) and a **bottom bar** is shown (line 615). FS §9.7 says the same.
  - The numbers were copied from `design-system.md` §4. A builder who follows FR-005 and FR-011 moves a breakpoint and builds a drawer, which is the layout change the owner ruled out. The bottom bar, which every 390 px screenshot shows, gets no version 3 values at all.

  Fix: state the base's real breakpoints (768 to 1199, 1200 and over, bottom bar under 768), delete "drawer", and give the bottom bar and its current item their colours and type.

- **B2. `spec.md` FR-011, FR-012, Story 2 sc. 1, SC-002**: "button sizes, column widths ... 0 px difference" cannot be met together with FR-001 and FR-003.
  - Labels shrink from 14 to 15 px down to 11 to 12 px. Anything sized by its content then gets narrower: buttons, chips, pills, tabs, and the columns of tables (no `table-layout` rule was found in the shared or register styles, so they are automatic). This is inferred from the styles, not measured.
  - The only exception allowed is a shorter card.
  - The builder must then either pin widths, which is a layout change, or loosen the check after approval.

  Fix: say what is held at 0 px (declared sizes: sidebar and rail, fixed columns, row and control heights, icons, padding, margins, gaps, radius). Say that widths set by content may follow the text. Say what a button's "size" means (height and padding).

- **B3. `spec.md` FR-007, FR-010, FR-018; Story 1 narrative**: nothing requires the other version 2 colours to change in the light set.
  - "Nothing on the screen is in the old deep green, amber or serif" has no requirement, scenario or check for colour. The ban on version 2 values is only in FR-010, which covers dark and contrast.
  - FR-007 gives no value for roles that are green or warm today (`packages/design-tokens/base.ts`): avatar fill `#E3EDE6`, "good" chip `#E4EEE7` / `#23463A`, sidebar hover `#164C3C`, sidebar rule and muted text, control edge `#8A877B`, `surface.alt` `#F2F1EB`, the tabs indicator and brand dark.
  - A build can pass every stated check with mint avatars and warm input borders on a slate screen.

  Fix: require every colour role to have a version 3 value. List the missing ones in FR-007, or say the plan lists them for the owner. Name any meaning colours that deliberately stay. Add a check that no version 2 value remains in any of the three sets.

- **B4. `spec.md` FR-001, Governance flags ("Changes a public interface or contract: Possible"), A-05**: 12 px body text breaks two published contracts, and the spec does not say so.
  - `specs/010-web-app-shell/contracts/design-tokens.schema.json:125` allows only `14px`, `15px` or `16px` for `font.size.body`.
  - `environment-profile.schema.json:345` and `packages/design-tokens/tokens.ts:125` allow a profile to set `^1[4-6]px$` only. `tests/unit/environment-profile-tokens.test.ts:58` asserts it.
  - So the contract change is certain, not "only if a new token name". It also leaves undecided whether a client profile may still set 14 to 16 px, which would override the owner's 12 px.

  Fix: set the flag to Yes (ADR and G3 change request). State what a profile may set body size to after F-052 (recommended: not overridable, or the owner picks a range). List the FR-017 test change.

- **B5. `spec.md` FR-015, Edge cases ("owner's text colours and sidebar values are not brand values"), SC-009**: this narrows the brand setting, and no cited source says it.
  - `design-system.md` §0.4 says only that the brand setting may still change brand and accent.
  - Today a profile may override every `color.*` token, and `tests/fixtures/environment-profiles/second-brand.json:139` overrides the sidebar background, hover and current item.
  - Page titles take their colour from `color.brand.primary` (`component-tokens.ts:85`), so they change with the brand unless re-pointed.
  - The spec does not say whether a profile override of sidebar or text colours is now refused (a contract change under NFR-UX-07) or still honoured. It also does not say whether navy (button, link, focus ring) is the brand or the accent colour.

  Fix: make it a question for the owner with a default. The least change is that the version 3 values are the defaults and profiles may override them as today. Say which setting drives the button, link, focus ring and title.

- **B6. `spec.md` FR-010 and Q3 (assumed default)**: the default can weaken the high-contrast set.
  - Today the contrast set is black and white with bright accents.
  - FR-010 derives it "in the same slate and navy family", and FR-018 asks only 4.5:1 and 3:1.
  - A muted slate "contrast" theme would pass every stated check while removing what the set is for (it is a Teams theme, FR-028 in `tokens.ts`).

  Fix: apply Q3 to dark only. Keep the contrast set high contrast: either unchanged apart from type, or with a floor no lower than today's ratios (at least 7:1 for text).

## Worth fixing

- **FR-018**: "the five text roles on white, the canvas, the sidebar and every tinted surface" includes `#667085` on tints, which is about 4.2:1. FR-008 forbids that use and FR-018 says the build fails. Fix: "the colour each role actually takes on each surface".
- **FR-005 against FR-009 and FR-018**: FR-005 allows keeping the failing `#DF9271` bar with a second mark. FR-009 says a failing value MUST be moved, and FR-018 fails the build on the mark. Fix: choose one (adjust the bar) so the owner knows what they will see.
- **FR-013**: the list misses states in F-016's own evidence folder, which A-02 says it was read from: the source panel, the source panel error, and the empty removed list. It also does not name the phone bottom bar. Fix: add them.
- **FR-003**: the mapping is not complete: avatar initials, product name and tagline, field error text, count-tile numbers, chart labels, tooltips. Story 1 sc. 9 cannot be tested for these. Fix: add rows or a catch-all.
- **FR-001, FR-021, SC-001**: on record pages the `h1` is a small muted line and the record name is the visible title (`records.css` lines 142 and 145). Fix: say which one is the "page title" at 18 px, and the role the other takes.
- **FR-007 canvas**: `design-system.md` §0.1 says the reference has "a white canvas", §0.4 samples `#F2F6FC`, and FS §9.2 `color.surface` says White. The coverage row claims `color.surface` without noting a departure, and OI-F052-01 does not mention it. Fix: show the owner the choice, because it is visible on every screen.
- **FR-023**: WVR-PERF-01 says quick speed checks, planted-delay tests and store-call budgets stay in every feature. FR-023 says no speed test is run and cites that waiver. The owner's 8 Dec decision is the stricter one. Fix: say which of the waiver's compensating checks still run, so the approver sees what is dropped. Existing tests inside `npm test` and `test:e2e` should not be skipped.
- **FR-021, SC-002**: "the base before F-052" is not pinned to a commit, and the rebase before G5 can add screens or change layout. A permanent 0 px check in the normal suite would also fail later features that change layout on purpose. Fix: name the base commit, say how screens added at the rebase are measured, and make the layout comparison F-052 evidence rather than a standing test.
- **FR-016, Story 5**: `design-system.md` §4, §8, §9, §12 and §13 still require serif titles, amber buttons and mint. §0 overrides only sections 1, 5 and 6, and §1 item 2 still points to the version 2 target. Later features are told to follow these. Fix: require those sections to be brought to version 3, or widen the "section 0 wins" line (a coordinator task).
- ADVISORY, **FR-003**: 12 px inputs make iOS web views zoom on focus, which affects Teams mobile (NFR-UX-02). Fix: tell the owner, or check it in the plan.

## Assumed defaults for the approver

| Question | Default | Reviewer's view |
|---|---|---|
| Q1 Text not sized by the owner | Mapped to the owner's five roles (FR-003) | Sound; the table has gaps |
| Q2 Secondary text on tinted surfaces | Takes `#596779` | Sound; fix the FR-018 wording |
| Q3 Dark and contrast sets | Derived from the light roles | Sound for dark; blocking for contrast (B6) |
| Q4 Mid-build review | Coordinator; owner at G5 | Sound |
| Q5 Design target timing | Plan stage, in the G3 pack | Sound |

Also for the owner to confirm: OI-F052-01 (12 px and `#596779` against FS §9.2).

## Checked and found sound

- G1 and baseline checks pass (`check_gate.py --gate G1`, `--baseline`, run in this review). The gate under review was not checked.
- The hashes in the G2 pack match `spec.md`, `clarifications-pending.md` and the requirements checklist. The pack's count of 13 "assumed - pending review" lines matches.
- The owner's five text roles, sidebar, selected item and button values match `design-system.md` §0.2 and the F-052 entry in `features.yml`.
- The sampled values in FR-007 match `design-system.md` §0.4.
- Contrast: spot-checked by hand (`#667085` on white, sidebar and selected; `#596779` and `#465469` on selected; `#DF9271` on selected). These agree with the spec. The other ratios were not recalculated.
- OI-F052-01 states the FS §9.2 body size and text colour departure openly.
- No integration, AI, new data or access change. Actors, data classes and governance flags are filled in; the contract flag is wrong (B4).
- No client name or reference wording was seen in the spec or the questions file.
- Speed budgets are marked deferred with the waiver, not claimed as met.

## Not run

- Traceability script, contrast report, tests and screenshots (spec stage).
- No human-owned file was changed by this review. Only this file was written.
