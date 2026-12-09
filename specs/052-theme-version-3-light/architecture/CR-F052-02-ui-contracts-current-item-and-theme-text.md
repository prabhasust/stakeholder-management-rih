# CR-F052-02: UI contracts: the current-item marking and the theme description

**Status**: Proposed (decided at this G3) | **ADR**: ADR-F052-01 | **Owners of the changed artifacts**: F-010 tech lead (`shell-ui.md`), F-050 tech lead (`design-system-ui.md`), F-051 tech lead (`families-ui.md`)

Three merged UI contracts describe the version 2 look in words a later feature would follow. F-052 does not edit them during
the plan; one implementation task applies this patch, and the files are re-approved at the F-052 code gate.

## Patch

| File and place | Before | After |
|---|---|---|
| `specs/010-web-app-shell/contracts/shell-ui.md`, line 38 (Current item) | "`aria-current="page"`, bold text, a mint pill and a left bar" | "`aria-current="page"`, medium weight (500), the pale current tint and the warm left bar (F-052 FR-005)" |
| `shell-ui.md`, line 48 (Phone bottom bar) | Home and More | Home and More; on Home the Home item has `aria-current="page"` and the current look (F-052 FR-005, FR-012). Words and order unchanged |
| `specs/050-design-system-and-modern/contracts/design-system-ui.md`, UI-70 | "current item marked by the bar and bold (more than colour)" | "current item marked by `aria-current`, the bar and a heavier weight (more than colour)" |
| `specs/051-design-system-families-for/contracts/families-ui.md` §2 | page title 24 px, case and type values of version 1 and 2 | "Theme version 3: see `specs/052-theme-version-3-light/contracts/theme-v3-ui.md` §2 and token contract 2.2.0" |
| `families-ui.md` §4.1 | current item "an inset 4 px left bar … and bold text" | "the warm 3 px bar (`component.sidebar.current.bar`) and medium weight" |
| `families-ui.md` §7 | the version 2 review items S, H, C, B, K, T, F against F-051's `design/target.html` | kept as F-051's record, with a note: "Later screens are reviewed against `specs/052-theme-version-3-light/design/target.html` and `theme-v3-ui.md` §7 (items T1 to T8)" |

## Effect on others

- The F-010 non-colour-signal test changes its weight assertion from 700 to 500 (CR-F052-01 D). Two signals other than
  colour remain: `aria-current` and the bar (NFR-UX-04).
- No behaviour, word, door or access rule changes.
- Rollback: revert the F-052 merge.

## Sources

Spec FR-005, FR-012, FR-016 (`fef2170da7a6`); `shell-ui.md`; `design-system-ui.md` (`da6be9776590`); `families-ui.md`.
