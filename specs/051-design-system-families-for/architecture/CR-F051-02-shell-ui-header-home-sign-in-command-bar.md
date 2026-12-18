# CR-F051-02: F-010 shell UI: sidebar, header, user menu, navigation groups, Home, sign-in and every page's frame

**Status**: Proposed (decided at this G3) | **Changes**: `specs/010-web-app-shell/contracts/shell-ui.md` (F-010, merged) and the shell code | **Owner of the changed artifact**: F-010 tech lead | **ADR**: ADR-F051-01

The file name keeps its first words for history. The command bar change of the first plan is gone: the Ctrl-K palette stays as F-010 has it (plan feedback 1, section 1). The text below is the patch the implement stage applies to `shell-ui.md` (phase 1, the task that builds the shell). Until then `contracts/families-ui.md` §4 and §5 are the contract for these parts.

## Patch

| Section of `shell-ui.md` | Change | Requirement |
|---|---|---|
| Layout | The navigation becomes a full-height brand-colour sidebar with the product mark and app name at its top, an outline icon beside every item, the current item on a darker band with a light left bar, collapsing to icons from 768 to 1199 CSS pixels and to a menu button under 768. The main area has the grey canvas and a white header with a 3 px accent line | FR-046, FR-047, FR-049 |
| Header | The logo image becomes the token-built `ProductMark` (same `data-testid="shell-logo"`, `role="img"`, same accessible name from `shell.logo.altText`), now in the sidebar. `shell.logo.path` stays in the profile and is no longer drawn. The reserved `search` place becomes the search box ("Search", Ctrl K hint) that opens the existing palette; under 768 it is an icon button. The `ask` and `capture-inbox` places are drawn only when a control is registered (`header-controls.ts`); the capture count stays absent until F-018 registers it. `notifications` stays an empty reserved place | FR-034, FR-036, FR-047 |
| SIMULATED DATA tag | Moves from its block to a small quiet line above the page title; same words and accessible name | FR-048 |
| User menu | The button shows the initials avatar (no photo), accessible name unchanged. The menu content is unchanged | FR-035 |
| Navigation (§4) | Each group heading is a disclosure button (`aria-expanded`). The session mark `srih.navGroups` is added to the listed marks and cleared at sign-out. Whole-menu collapse unchanged | FR-016, FR-038 |
| Home | F-010's empty Home ("There is nothing on your Home page yet. Go to a page in the menu." / "Open the menu") is replaced by "My work" (`families-ui.md` §5). `SHELL_MESSAGES.homeEmpty` is removed | FR-039 to FR-042, FR-055 |
| Sign-in page | Centred card with the product mark and one sentence. The `h1`, button, flow and every message are unchanged | FR-037 |
| Every other shell page (not found, refused, not ready, hub unavailable, privacy notice, more panel, footer) | Composed from `Page` and `Card`. Words and behaviour unchanged | FR-056 |
| Command palette (§3) | **Unchanged** (name, groups, entries, Ctrl+K). Only its dialog surface takes the card tokens | FR-056 |

## Tests changed mechanically (FR-043; listed again in the G5 pack)

| Test file | What changes | Access assertion |
|---|---|---|
| `tests/unit/shell/shell-messages.test.ts` | `homeEmpty` expectations replaced by the Home words | none in this file |
| `tests/unit/shell/components/EmptyState.test.tsx` | Uses a different message for its empty-state example, because `homeEmpty` is gone | none in this file |
| Any F-010 test that finds the logo by `img` role, the name button by its visible text, or asserts the old header or navigation DOM structure | Finds by `data-testid` / accessible name; structure expectations follow the sidebar | unchanged |
| F-010 and F-013 e2e or component tests that assert the old SIMULATED DATA block's markup | Assert the tag's accessible name and visibility instead | unchanged |

The implement stage lists the final set in `implementation-notes.md` from a search for these strings and structures.

## Rollback

Revert the F-051 merge; `shell-ui.md` returns to its merged text.

## Sources

Spec FR-016, FR-034 to FR-042, FR-046 to FR-049, FR-055, FR-056 (revised); `shell-ui.md` (`dc56315f67fa`); `Header.tsx` (`10e1456e5074`); `CommandPalette.tsx` (`8ee286accb64`); `HomePage.tsx` (`d7e8b965f664`).
