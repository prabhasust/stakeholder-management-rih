# F-035 browser review (T074): differences found and what was done

Pictures: `npm run test:e2e:shots-activity` (spec `tests/e2e/activity-screenshots.spec.ts`), taken on the started system in simulated mode. **Observed**: 18 pictures written (feed loaded in light, dark and contrast; a filter chosen; "Show more"; Following list; follow control; record Activity tab; colleague picker open), each at 1440 × 900 and 390 × 844.

| # | What was seen | Action |
|---|---|---|
| 1 | The picker showed no colleagues for the search "a". | Not a defect: the search takes 2 to 100 characters (T057). The spec types "er". Recaptured; the list shows. |
| 2 | The feed shows a link "Records you follow" under the filter words, with a wide gap above it. | Kept: it is the way to the Following list while the navigation item `feed` is blocked (see "Blocked: navigation item `feed`" in `implementation-notes.md`). The gap is the page frame's spacing; not changed (no shared part is edited by F-035). **Open for a person.** |
| 3 | Feed cards, badges, trust strip and actions match `contracts/activity-screens-ui.md` UI-04 for the cards seen. | None needed. |

**Not covered by a picture (GAP):** the error (M-05), busy (M-06), incomplete (M-08), empty-after-stop states, the picker with 10 chosen and with a not-sent colleague, and the four noted-toggle and "Noted by" states. The empty feed (M-01) is taken only when the key holds a user with an empty feed (the test skips otherwise; **Observed**: skipped in this run). Light-theme contrast is covered by `activity-a11y.spec.ts`, not by the dark and contrast pictures, which were looked at on the feed page only.

## Round 2 (11 Dec 2026, after the navigation item `feed` was built)

**Observed:** `npm run test:e2e:shots-activity` — 12 passed, 1 skipped (the empty feed: the key has no user with one). New pictures, each at 1440 and 390, opened and compared with `contracts/activity-screens-ui.md`:

| # | Picture | What was seen | Action |
|---|---|---|---|
| 4 | `feed-error-*` | The backend does not answer: the read words "The hub is not available right now. Try again in a few minutes." in the error box. F-013's read words for `no_answer` have no button. | As specified (M-05); none. |
| 5 | `feed-busy-*` | A 429 with `Retry-After`: "Something went wrong getting these records. Try again." with a "Try again" button. | As specified (M-05 covers 503 and 429); none. |
| 6 | `feed-incomplete-*` | The real reply with `complete` off: the sentence of M-08 above the cards. | As specified; none. |
| 7 | `noted-toggle-off/on/taken-away-*` | `aria-pressed` false, then true with the tick icon, then false again. | As specified (UI-06); none. |
| 8 | `colleague-picker-ten-chosen-*` | Ten chips; the 11th is refused with "Choose from 1 to 10 colleagues." and none is added. | As specified (M-09); none. |
| 9 | the left menu in every picture | "Activity feed" sits under My work after Commitments, with the list icon, and is highlighted on `/feed`. | As specified (CR-F035-05 A); the icon is the existing `list` (a new icon is a design-system change). |

The gap above the "Records you follow" link (row 2) is unchanged and still open for a person; the link is now a second way in, as the navigation item is built.

## Round 3 (11 Dec 2026)

**Observed:** `npm run test:e2e:shots-activity` — 15 passed, 0 skipped. The three gaps are now pictured, each at 1440 and 390, opened and compared with `contracts/activity-screens-ui.md`:

| # | Picture | What was seen | Action |
|---|---|---|---|
| 10 | `feed-empty-*` | M-01 words "Nothing has changed on the records you follow or own in the last 30 days." with the link "Find a stakeholder to follow". The key has no user with an empty feed, so the spec sends the real reply with `items` emptied (a route in the test; every other field is the backend's). | As specified; none. |
| 11 | `colleague-picker-not-sent-*` | After Send, the dialog shows "The mention can't be sent to <name>." with no reason (FR-016) and a Close button. The spec moves the colleague from `sent` to `notSent` in the real reply. | As specified; none. |
| 12 | `noted-by-author-*` | "Noted by" under the card's actions, a list line "<name>, <date>". The key has no seeded note by a colleague, so the spec gives one update a synthetic `notedBy` line in the real reply. | As specified; none. |

Pictures 10 to 12 use a changed reply because the seed holds no such case; they show how the screen draws the reply, not the backend's decision (that is proved by the system tests). "Empty-after-stop" is the same screen as picture 10 and is not taken again. The gap above "Records you follow" (row 2) stays open for a person; it is the page frame's spacing, a shared part.
