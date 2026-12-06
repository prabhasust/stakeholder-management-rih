# CR-F051-02: F-010 shell UI: header, user menu, command bar, navigation groups, Home and sign-in

**Status**: Proposed (decided at this G3) | **Changes**: `specs/010-web-app-shell/contracts/shell-ui.md` (F-010, merged) and the shell code | **Owner of the changed artifact**: F-010 tech lead | **ADR**: ADR-F051-01

The text below is the patch the implement stage applies to `shell-ui.md` (phase 1, the task that builds the header). Until then `contracts/families-ui.md` §2 is the contract for these parts.

## Patch

| Section of `shell-ui.md` | Change | Requirement |
|---|---|---|
| Header | The logo image becomes the token-built `ProductMark` (same `data-testid="shell-logo"`, `role="img"`, the same accessible name from `shell.logo.altText`). `shell.logo.path` stays in the profile and is no longer drawn by the header. The reserved `search` place becomes the search entry "Search and create". The `ask` and `capture-inbox` places are drawn only when a control is registered (`header-controls.ts`). `notifications` stays an empty reserved place | FR-034, FR-036 |
| User menu | The button shows the initials avatar (no photo), with the accessible name unchanged. The menu content is unchanged | FR-035 |
| Command palette (§3) | Renamed **command bar "Search and create"** (dialog and combobox name). Three groups: "Pages", "This record", "Create". Cmd+K as well as Ctrl+K. Opened also by the header search entry. Same `run()` as each button | FR-015 |
| Navigation (§4) | Each group heading is a disclosure button (`aria-expanded`). The session mark `srih.navGroups` is added to the listed marks and cleared at sign-out. Whole-menu collapse unchanged | FR-016, FR-038 |
| Home | F-010's empty Home ("There is nothing on your Home page yet. Go to a page in the menu." / "Open the menu") is replaced by "My work" (`families-ui.md` §2.6). `SHELL_MESSAGES.homeEmpty` is removed | FR-039 to FR-042 |
| Sign-in page | Centred card with the product mark and one sentence. The `h1`, button, flow and messages are unchanged | FR-037 |
| Ask pane | New: `AskPaneFrame`, opened only by the registered `ask` control | FR-017 |

## Tests changed mechanically (FR-042, FR-015; listed again in the G5 pack)

| Test file | What changes | Access assertion |
|---|---|---|
| `tests/unit/shell/shell-messages.test.ts` | `homeEmpty` expectations replaced by the Home words | none in this file |
| `tests/unit/shell/components/EmptyState.test.tsx` | Uses a different message for its empty-state example, because `homeEmpty` is gone | none in this file |
| `tests/unit/shell/components/CommandPalette.test.tsx` | Name "Go to a page" becomes "Search and create"; options found inside groups | unchanged (allowed pages only) |
| Any F-010 e2e spec that finds the logo by `img` role or the name button by its visible text | Finds by `data-testid` / accessible name | unchanged |

The implement stage lists the final set in `implementation-notes.md` from a search for these strings.

## Rollback

Revert the F-051 merge; `shell-ui.md` returns to its merged text.

## Sources

Spec FR-015 to FR-017, FR-034 to FR-042 (`e8e1218eda3d`); `shell-ui.md` (`dc56315f67fa`); `Header.tsx` (`10e1456e5074`); `CommandPalette.tsx` (`8ee286accb64`); `HomePage.tsx` (`d7e8b965f664`).
