# UI contract: role lens and suggested roles (F-015)

**Design reference**: `design/design-system.md` version 2 (§4 page layout, §8 shared components, §12.1 record page
"Role lens pills", §13 rules). Tokens only; no pattern outside the design system (§13 rule 2). Words follow FS 9.6
(plain English, Year 8, "role" not "persona", never "scope"). Dates "27 Nov 2026", Canberra time.

## 1. Components (shared, named for later features)

| Component | File | Built from | Purpose |
|---|---|---|---|
| `RoleLens` | `apps/web/src/shared/role-lens/RoleLens.tsx` | `FilterPills` (§8) ×2, `GhostButton` | "All contexts", then the groups "Internal role" and "External role", each "Any" + one pill per role. `data-testid="role-lens"` |
| `RoleLensProvider`, `useRoleLens` | `apps/web/src/shared/role-lens/role-lens-session.tsx` | React context; `browser-marks.ts` mark `srih.roleLens` | One choice for every surface; cleared at sign-out |
| `RoleLensSummary` | `apps/web/src/shared/role-lens/RoleLensSummary.tsx` | text | States the chosen role(s) in words above the results (FR-006) |
| `RoleLensEmpty` | `apps/web/src/shared/role-lens/RoleLensEmpty.tsx` | `EmptyState` (§8) | One sentence and one action, "Show all contexts" (FR-008) |
| `AiSuggestedMark` | `apps/web/src/shared/components/AiSuggestedMark.tsx` | `Icon` + text chip (§12.2 "AI draft" chip family) | "AI suggested" beside a pre-filled role (FR-014) |
| words | `apps/web/src/shared/role-lens/role-lens-words.ts` | — | Every sentence in §3, one place |

`design/design-system.md` §8 and §12.5 gain one row each for `RoleLens` and `AiSuggestedMark` ("Built by F-015")
before the screens are built (§13 rule 2). This is a change to F-051's design file, recorded in CR-F015-04.

## 2. Behaviour

- **Groups**: two `FilterPills` groups with visible labels "Internal role" (client roles) and "External role"
  (stakeholder roles). Each group is single-select: "Any", then the roles from `getRoleLensChoices` in order; retired
  roles last with the word "Retired" after the name. Choosing a pill replaces that group's choice.
- **"All contexts"**: one control before the groups. It is shown as chosen when both groups are "Any"; using it sets both
  to "Any" in one action.
- **Persistence**: the choice is read from and written to `srih.roleLens`. Moving between pages keeps it; a reload in
  the same tab keeps it; signing out clears it (FR-007). The chosen ids are sent to `getRoleLensChoices`, so a chosen
  role that is retired stays chosen, shown with "Retired" (W-04), until the user clears it (spec Edge Cases). Only a 400
  `not_on_list` (the id is no role at all) removes it from the choice.
- **Where it sits**: under the page header, where design §4 places "optional pill filters"; on the person and
  organisation pages under the tabs, as §12.1 places "Role lens pills", and it applies to both the "Summary" and
  "Interactions" tabs.
- **With a list's own filters** (timeline): the lens sits above the list's own filter bar. The list's "Clear all
  filters" leaves the lens set (FR-022). The words above the results join the lens words and the list's own words.
- **Loading**: while choices load, the lens shows a skeleton of three pills; the list below still loads with the
  stored choice.
- **Small screens** (390 px): each group's pills wrap to more lines; nothing is cut off or hidden behind a scroll;
  each chosen pill stays visible (FR-016; Story 3 sc. 6).

## 3. Words (exact)

| Id | Where | Words |
|---|---|---|
| W-01 | "All contexts" control | All contexts |
| W-02 | group labels | Internal role · External role |
| W-03 | "Any" pill | Any |
| W-04 | retired role pill | `<role name>` Retired |
| W-05 | summary, one role | Showing records where someone was `<role>` |
| W-06 | summary, two roles | Showing records where someone was `<internal role>` and someone was `<external role>` |
| W-07 | person page, a role chosen | These are records where anyone held the chosen role, not only this person. |
| W-08 | empty, a role chosen | None of the records you can see had someone in the chosen role. |
| W-09 | empty action | Show all contexts |
| W-10 | busy (503, 429, no answer) | The hub is busy right now, so this list could not be filtered. Your role choice is kept. Try again in a moment. |
| W-11 | busy action | Try again |
| W-12 | count tiles, a role chosen | `<number>` with the chosen role |
| W-13 | linked list cut (`more`) | F-014's existing sentence for a cut list, unchanged |
| W-14 | organisation not complete | F-014's existing `rollUpIncomplete` sentence, unchanged |
| W-15 | list incomplete (more than 5,000 links in a role) | This list may not show every record with the chosen role. Choose another filter to narrow it. |
| W-16 | AI mark (visible) | AI suggested |
| W-17 | AI mark (screen reader) | Role suggested by AI. Confirm it, choose another role or remove the person. |
| W-18 | suggestions could not load (503, 429, no answer) | Suggested people could not be loaded, so this draft cannot be saved yet. Your changes are still here. Try again. (one action: "Try again", W-11) |
| W-19 | save with an undecided suggestion | F-016's sentence, word for word: Every person needs a role. Choose a role or remove: (names). |
| W-20 | confirm refused for a missing role | F-016's sentence, word for word: Each person needs a role before you can confirm. Add the missing roles. |
| W-21 | form, `more` true | There are more suggested people. Save, then edit this draft again to see them. |

**W-08 shows only when there is no next page.** A role-filtered timeline reads at most 3 store pages, so a page can be
empty with more to come (`interaction-entry-kind.ts` `readUpTo`); then the timeline shows its own "more" control and no
empty words.

W-05 and W-06 use the role names from `getRoleLensChoices`. No sentence names or counts a record or link the user may not
open.

## 4. Surfaces (FR-004; research R-04)

| Id | Surface | What the lens filters | Door |
|---|---|---|---|
| LS-01 | Person page `/stakeholders/people/{id}`, Summary tab | linked commitments, issues, risks, documents; count tiles | `listLinkedRecords` (people) |
| LS-02 | Person page, Interactions tab | timeline entries | `getTimeline` with `lens` |
| LS-03 | Organisation page `/stakeholders/organisations/{id}`, Summary tab | linked lists; count tiles | `listLinkedRecords` (organisations) |
| LS-04 | Organisation page, Interactions tab | timeline entries | `getTimeline` with `lens` |
| LS-05 | `/interactions/removed?removal=archived` and `…=soft-deleted` | removed interactions | `listRemovedInteractions` + `internalRole`, `externalRole` |
| LS-06 | `/framework/records/issue` (simulated only) | issues | `listRecords`, and `searchRecords` when a keyword is typed, with the lens |
| LS-07 | `/framework/records/commitment` (simulated only) | commitments | `listRecords`, and `searchRecords` when a keyword is typed, with the lens |
| LS-08 | `/framework/timeline` (simulated only) | timeline entries | `getTimeline` with `lens` |

Not filtered on any page: the record header, the roles line ("Roles seen"), details, owners, the trust strip and key
facts other than the count tiles (FR-004, P-02).

## 5. The interaction form (F-016's `InteractionForm`, edit of a draft)

- After the form loads, it calls `listRoleSuggestions`. Each suggestion adds one people row (F-016 `PeopleGrid`) for the
  person: role pre-filled and `AiSuggestedMark` beside it when `role` is not null; no role and no mark when `role` is
  null.
- The row counts as **decided** only when the user confirms the pre-filled role (a "Confirm" control beside the mark),
  picks a role, or removes the row. Until then the row has no role for F-016's no-role rule, and a save is stopped with
  W-19 (FR-011).
- On save the form sends, for each kept suggestion row, `suggestion: <suggestionId>` on its `LinkInput`, and the ids of
  removed suggestion rows in `rejectedSuggestions`. It never sends a role source.
- `listRoleSuggestions` fails (503, 429, no answer): W-18 above the people grid with "Try again", which asks again; no
  suggestion row; Save is not offered until the call answers, because a save would be refused (503 when the settings
  cannot be read; `suggestion_not_decided` naming people with no row when only the load failed). What the user typed is
  kept. This applies to the edit of a draft only.
- `more` true: W-21 under the people grid.
- Save order: the form sends the decisions for every suggestion row it shows. If the refusal is F-016's "too many
  changes" sentence (hand-added changes on top), saving the decisions alone first always fits.
- The mark is removed from a row once the saved link exists (the next load shows a normal row).

## 6. Pictures for P21 (constitution 1.5.0)

Captured by `tests/e2e/role-lens-screenshots.spec.ts` (`npm run test:e2e:shots-role-lens`) from the system started by
`npm run start:local`, simulated mode, compared side by side with design §12.1 and recorded in
`specs/015-role-lens/evidence/`. Each difference is fixed or recorded with its reason.

| Screen | States | Viewports | Themes |
|---|---|---|---|
| Person page (LS-01, LS-02) | All contexts; one external role chosen; a pair chosen; retired role chosen; empty (W-08); busy (W-10); loading | 1440×900, 390×844 | light all; dark and contrast for "one role chosen" |
| Organisation page (LS-03, LS-04) | one role chosen; not complete (W-14) | 1440×900, 390×844 | light |
| Removed list (LS-05) | one role chosen; empty | 1440×900, 390×844 | light |
| Interaction form with suggestions | pre-filled row with mark; row with role null; save stopped (W-19); suggestions failed (W-18); more waiting (W-21) | 1440×900, 390×844 | light; dark for the pre-filled row |
| Confirm refused (W-20) | refused | 1440×900, 390×844 | light |
| Keyboard focus on a pill and on "Confirm" | focus | 1440×900 | light, contrast |

## 7. Accessibility (NFR-002)

- Each group is a `radiogroup` with its visible label; each pill a `radio` with `aria-checked`; arrow keys move within a
  group; Tab moves between "All contexts" and the groups. The chosen pill has the mint fill **and** a tick icon **and**
  `aria-checked` (not colour alone).
- The summary (W-05, W-06) is in a polite live region, so a change of role is announced.
- `AiSuggestedMark` has visible text and the screen-reader text W-17; the "Confirm" control names the person and role.
- Focus ring 2 px deep green, 2 px offset (§6). Touch targets at least 44 px at 390 px.
- Axe checks run on every state in §6 (`@axe-core/playwright`, existing).

## 8. The lens coverage check (FR-005; ADR-F015-06)

`tests/system/role-lens-coverage.test.ts`:

1. **Contract part**: **every** read door in the served contracts (each `get`, and each `post` not declared
   `x-srih-door-kind: write`) must carry `x-srih-role-lens` with one of four values: `required` (the door takes the
   lens); `served-by:<operationId>` (an "All contexts" read whose filtered form is another door, for example F-014's
   `getPersonRecord`, served by `listLinkedRecords`); `not-a-list` with `x-srih-role-lens-reason`; or
   `no-six-type-records`. Each `required` operation must accept `internalRole` and `externalRole` (query) or `lens`
   (body), and each `served-by` target must exist and be `required`. A missing or wrong marker fails, naming the
   operation id. Every existing door's value: CR-F015-02 part C.
2. **Screen part**: every route from `scripts/list-routes.ts` is rendered in simulated mode with a recording client;
   a page that calls a `required` operation must show `data-testid="role-lens"`. A miss fails, naming the route.
3. **Exclusions by name** (`LENS_EXCLUDED_SURFACES`, each with its reason): Home and its cards (OI-F015-02); the
   Interactions page; the stakeholder list and its panel; the interaction page people table; the form pick lists
   (`PeopleGrid` people search, `OwnerPicker`, `TopicChooser`, `SourceChooser`); the Ask sources list
   (`apps/web/src/features/ask/components/SourcesList.tsx`).
4. **Self-test**: a fixture contract whose six-type list door **has no marker** fails the check, naming the door; a
   fixture page that calls a `required` door with no lens fails; a fixture with the lens and its own role filter passes
   (SC-005).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `design/design-system.md` on `b97e7df` | version 2 | `36081df7bf72` |
| `apps/web/src/shared/shell/browser-marks.ts` on `b97e7df` | F-050/F-051 | `5454738a1155` |
| `specs/015-role-lens/spec.md` | G2-approved | `f6ce17843085` |
