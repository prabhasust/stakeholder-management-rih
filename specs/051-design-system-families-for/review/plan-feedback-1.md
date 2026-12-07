# plan gate feedback #1

Plan feedback 1 for F-051 (coordinator agent under DLG-001, 7 Dec 2026). This round changes the spec and the plan. The product owner looked at the app after F-050 and decided (in chat, 7 Dec 2026, recorded by the coordinator): **after F-051 merges, every screen of the app must have the theme of the design target. No compromises.** The target is `specs/051-design-system-families-for/design/target.html` (open it in a browser: Home, the stakeholder list and a person record). It is the acceptance picture for this feature. Read it before anything else.

## 1. F-051 becomes the theme feature (spec change; the coordinator re-approves G2 after this round)
Theme work across every screen is about 35 tasks. With Stories 1 to 6 it is well over the 40-task cap, and those stories add nothing a user sees today (their components appear only on the style guide until F-016, F-021, F-023 and F-035 use them). So:
- **Keep:** Story 0 (expanded below), FR-016 (slim header, collapsible groups), FR-021 (reusable components from tokens, no literals) for the components Story 0 adds, FR-024 (contrast report) for the new token pairs, FR-025 (evidence) for the changed screens, FR-026 (words), FR-027 (no copying of another product's name, logo, wording or exact layout; no photos; no score of a person), FR-032 to FR-045 as amended below.
- **Move out**, together with their stories, scenarios, success criteria and pack cases (FR-029 to FR-031 parts), recorded in `review/moved-out.md` with where each goes:
  - work record family: FR-001 to FR-003, FR-006, FR-007 → F-021 (commitments) and F-022/F-023 as they adopt them;
  - board view FR-004 → F-021; risk matrix FR-005 → F-023;
  - light social feed family FR-008 to FR-014, FR-020 (feed and drawer surfaces) → F-035 (activity feed), with the timeline parts available to F-016;
  - command bar refinements FR-015 and FR-028 → keep the existing Ctrl-K palette as it is (the header search box opens it); refinements go to the feature the product owner names for record search;
  - Ask pane frame FR-017, FR-018, FR-019 → F-028 owns its pane; F-051 only restyles it (below);
  - adoption guide FR-022 and the families' style-guide sections FR-023 → replaced by a short "Use the theme" section in the style guide naming the page, section and card components every later feature must compose.
- Change the title in spec.md to "Theme across every screen" (the folder name stays). The Input line keeps the original brief and adds the owner decision.

## 2. Story 0 expanded: the theme on every screen (spec)
Add requirements (number after FR-045), each testable by screenshot and by computed style or DOM test:
1. **Sidebar:** full height, filled with the brand token (default deep teal, #0F6E56 in the target); white text; an outline icon from the icon set already in the web app beside every item; the product mark and app name at the top; groups collapsible; current item on a darker band with a light left bar (more than colour); collapses to icons from 768 to 1199 CSS pixels and to a menu button under 768.
2. **Header:** white, with a 3 px accent line in the second brand token (default amber) along its bottom; the page title large in the brand colour; on the right the search box ("Search", Ctrl K hint) that opens the existing palette, then the initials avatar that opens the user menu.
3. **SIMULATED DATA tag:** stays on every page in simulated mode (it must be visible), but small and quiet above the page title, as in the target, not a dark block. Keep its accessible name.
4. **Canvas and cards:** light grey page background; content in white cards with radius and soft shadow tokens. Every page body is made of these cards.
5. **Section titles:** a round brand-colour badge with a white icon, then the title in the brand colour, on every card that has a title.
6. **Type strips:** cards for a kind of item (interaction, commitment, issue, risk) have a 4 px top strip in that kind's colour token, always with an icon and a word.
7. **Controls:** sentence case; primary buttons filled brand colour, secondary outlined brand colour; grid/list toggles as joined icon buttons with the selected one filled; inputs with a hairline border; status as rounded chips with a word.
8. **Type:** system font stack, medium titles, page title about 24 px; no font file.
9. **Dark and contrast sets:** each element above has its dark and contrast value; the contrast report covers every new pair.
10. **Home:** the layout of the target's panel 1: the greeting as page title; the four tiles as cards with round icon badges (shown only where the page exists for the user's role); left column "Due soon", "Recent changes" (cards with type strips, two by two), "To confirm", "Needs attention"; right column "Open risks" (green, amber, red grid with counts in words for screen readers) and "Stakeholders by organisation type" and "Organisations by type" as donut charts with a legend in words and a total. A row whose feature is not merged shows a designed empty state in the same card (badge, title, one sentence on what will appear). The two donut charts are filled now.
11. **Amend FR-041:** the donut charts may show counts of stakeholders and organisations by organisation type, counting only records the user may open. The plan names the read (an existing door with bounded paging if one fits, otherwise a new count door with an ADR, a contract and the same access rule as the list). No other count is added.

## 3. Every screen, by name (spec and plan)
Story 0 applies to every screen on the base when F-051 reaches G5. Today that is: sign-in and every sign-in message state; access refused; the shell with Home, not found, refused, not ready yet (every menu item whose feature is not built), hub unavailable, privacy notice, the more panel, the user menu and the command palette; the stakeholder list and organisation list (card and table views); person and organisation record pages with their sections; the new person and new organisation forms; the archive, confirm, move-organisation, duplicate-warning and owner-picker dialogs; the style guide; and the framework proving pages. **F-028's Ask pane and F-016's interaction screens merge before F-051 and are themed too.** At the rebase before G5, any other screen then on the base is added. The plan lists each screen with the components it composes.

## 4. Proof (spec and plan)
- **FR-044 / SC-012 replaced:** for every screen in section 3, a screenshot at 1280 by 800 in light, and for shell-home, sign-in, the stakeholder list and the person page also in dark and contrast. The G5 pack places each beside `design/target.html` (panels 1 to 3 for those three screens) and lists what matches. The coordinator checks every screenshot against the target at the stop after phase 1 and again at G5, and rejects any screen that does not match the target's sidebar, header, canvas, cards, badges and controls.
- **Automated checks** (new tests, run in the normal suite): the sidebar's computed background equals the brand token on every route; every page title is in the brand colour; every card title has an icon badge; no button, tab or menu item has text-transform uppercase; no element on any route has a colour, size or radius literal (token-use lint, fail mode).
- Behaviour, data, access rules and DOM text of existing screens do not change; behaviour tests keep their assertions. Tests that assert on visual structure the theme replaces (for example the old Home placeholder) are updated and listed for the code owners.

## 5. Plan and tasks order
Phase 1: tokens for the theme (brand, accent, canvas, card, badge, strip, dark and contrast), the shell (sidebar, header, user menu, search box), the page, card and section-title components, sign-in, Home with its tiles, empty states and donut charts (with the count read), then the stakeholder list and person page. **Stop after phase 1** for the coordinator's screenshot review. Phase 2: every other screen in section 3, the Ask pane, the style guide "Use the theme" section, dark and contrast sets, automated checks, accessibility, performance and the bundle budget, evidence. Keep within 40 tasks.

## 6. Also settle (from G2)
- The capture inbox count in the header is absent until F-018 is merged and switched on.
- Answer each worth-fixing item still open from the spec reviews: fixed, or why not.

Update the scope-coverage table, Sources used (add `design/target.html`), the G2 pack, the plan, research, data model and contracts as these changes need. Then stop at the plan gate.

## 7. From the plan review
- **Capitals against sentence case (OI-F051-01):** settled now, not at G5. The product owner decided sentence case in chat on 7 Dec 2026 and confirmed the theme target the same day. The capitals in FS section 9.2, 9.5 and S1 describe how the baseline mock-ups were drawn; the product owner, who owns the baseline content, chose sentence case. Record it in the plan as an owner decision and close the open item. ADR-F051-02 keeps it one token to reverse.
- **D14 and REG-004 (OI-F051-04, -05):** keep the plan's defaults as interim (D14 confirmed; REG-004 not engaged), listed for the compliance owner at G5.
- **Home card rules:** a Home card whose read is refused shows nothing for that card, with no error text that hints at the record, and the row shows its empty state if no card is left. A card's trust facts come from the read's reply, never from the registering feature's own values.
- **Phone width:** under 768 CSS pixels the search entry is an icon button in the header that opens the same palette.
- Fix the answer-key schema so `kind` fixes the shape of `expected`, and compile both new schemas with ajv in a test.
- Change requests CR-F051-01 to -03 stay, adjusted to the new scope.
