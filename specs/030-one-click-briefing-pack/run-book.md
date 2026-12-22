# Run book: F-030 One-click Briefing Pack

Status: **Partial** (T038 is not ticked). Written during the implement run of 2026-12-15 from what is built. Where a command was not run in this run, it says so. The web pages (T030 to T033) and the meetings door (T027) are built since; the commands below were run by the tests and the browser specs of this run, but `npm run start:local` and `npm run dev:web` were not run by hand.

## Start the system

- `npm run start:local` starts the simulated system (the mocks, the backend-for-frontend and the seeded pack). **Not run in this task**; the tests start the same system through `startSystem()` and did.
- `npm run dev:web` starts the web app. The briefing pages do not exist yet.
- The routes are under `/api/v1/briefings`: `POST /` (make a pack), `POST /ai-line-actions`, `POST /reviews`, `POST /exports`, `GET /issues`, `GET /meetings` (your own next 14 days; `switched-off` or `not-opted-in` when F-018's switch or the person's opt-in is off).

## Follow one request

Send `x-request-id` (a UUID). The reply echoes it, and the access log entry and the mocks' request logs carry it. A refused request is logged with `access.denied` and the same id.

## What each answer means

| Answer | Meaning | What an operator does |
|---|---|---|
| 200 with notice `ai-unavailable` | The assistant or the AI Suggestion log writer was unavailable, or a check refused every line. The pack is from records. | Try again later; if it persists, check the assistant connector and F-020's log writer (the AI lines are built, DEC-F030-03 option A). |
| notice `ai-switched-off` | The AI switch or the briefing mode is off. | See "Switch AI off" below. |
| notice `ai-not-for-role` | The user holds no create grant (Executive, Approver). | Nothing. |
| notices `lines-dropped-access`, `lines-changed`, `position-changed` | A review or export left lines out because the user's access changed or the record changed since the pack was made. | Make the pack again. |
| notice `pack-shortened` | A section or the pack was cut at its cap; the section says how many lines are not shown. | Nothing; open the source records. |
| 400 naming a field | The request was outside the contract; the reply names the field, never its value. | Fix the caller. |
| 403 `not_allowed` | The role holds no business view right or no create grant. | Check the user's role. |
| 403 `export_not_allowed` | A record the pack draws on is outside the user's export right. | Nothing; the user can still read the pack. |
| 403 `seal_not_yours` / 409 `seal_not_valid` | The seal was made for someone else, or is bad, expired (8 hours) or from before a restart of the backend. | Make the pack again. |
| 409 `not_ready` / `not_reviewed` | A review or export on a pack that is not ready, or an export before review. | Review first. |
| 413 `too_large` | A body over its limit (4,000, 70,000 or 100,000 characters). | Fix the caller. |
| 503 `unavailable` / `log_unavailable` | A read or the log write failed; nothing partial is sent. | Check the store and the access log. |

## Switch AI off and set the briefing mode

As the hub administrator: `PUT /api/v1/ai/switch` with `{"enabled": false}`, and `PUT /api/v1/ai/field-modes/briefing-pack/body` with `{"mode": "off"}` (or `suggest`). `auto` is refused with 422. Each applies to the next request.

## The calendar switch

There are two. F-018's calendar switch is not changed by this feature (DEC-F018-27). F-030 adds no switch of its own: the owner ruled on OI-F030-MEETING-BODY (option B, CR-F017-BRIEF) and the meetings door uses F-017's body-free read, which never asks for the event body. The calendar is read only while F-018's switch is on **and** the user's own opt-in is on; with either off, the Briefings page shows no meetings section and a meeting pack answers 404.

## The two diagnostics

`briefing_lines_dropped` and `pdf_characters_replaced` are named in the plan. `pdf_characters_replaced` is written by the export door (a count, never the text) with the request id. `briefing_lines_dropped` is written only by the AI path (T020), which is blocked by DEC-F030-03, so it is not written yet.

## Rollback

Revert the merge commit. The routes, pages, shared components, the CON-11 operation and AST-14, RS-28a targets if built, `isNoMoreRestricted`, the `restricted` marking, the field-mode entry and the generator slice go together; then run `npm run generate`. There is no partial rollback. **Not run in this task.**
