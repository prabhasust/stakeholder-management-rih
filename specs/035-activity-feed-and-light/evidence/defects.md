# F-035 browser review (T074): differences found and what was done

Pictures: `npm run test:e2e:shots-activity` (spec `tests/e2e/activity-screenshots.spec.ts`), taken on the started system in simulated mode. **Observed**: 18 pictures written (feed loaded in light, dark and contrast; a filter chosen; "Show more"; Following list; follow control; record Activity tab; colleague picker open), each at 1440 × 900 and 390 × 844.

| # | What was seen | Action |
|---|---|---|
| 1 | The picker showed no colleagues for the search "a". | Not a defect: the search takes 2 to 100 characters (T057). The spec types "er". Recaptured; the list shows. |
| 2 | The feed shows a link "Records you follow" under the filter words, with a wide gap above it. | Kept: it is the way to the Following list while the navigation item `feed` is blocked (see "Blocked: navigation item `feed`" in `implementation-notes.md`). The gap is the page frame's spacing; not changed (no shared part is edited by F-035). **Open for a person.** |
| 3 | Feed cards, badges, trust strip and actions match `contracts/activity-screens-ui.md` UI-04 for the cards seen. | None needed. |

**Not covered by a picture (GAP):** the error (M-05), busy (M-06), incomplete (M-08), empty-after-stop states, the picker with 10 chosen and with a not-sent colleague, and the four noted-toggle and "Noted by" states. The empty feed (M-01) is taken only when the key holds a user with an empty feed (the test skips otherwise; **Observed**: skipped in this run). Light-theme contrast is covered by `activity-a11y.spec.ts`, not by the dark and contrast pictures, which were looked at on the feed page only.
