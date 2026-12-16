# Release notes (draft): F-030 One-click Briefing Pack

Status: **Draft**, written in the implement run of 2026-12-16. Everything runs in simulated mode on synthetic data; no tenant is signed in to and nothing is set live.

## What a person sees

- A **Briefings** item in the menu. It offers a search for an issue to brief on, and a list of your own meetings in the next 14 days (**off in this release**: no calendar event is read and there is no meetings section, until the owner decides OI-F030-MEETING-BODY; the code and tests are kept, switched off).
- **Brief me** on a person's page and an organisation's page. It opens a pack page with "Last 6 months" and "All roles" chosen. **Generate** makes the briefing.
- The briefing is a document of sections, each line with numbered sources. Choosing a number shows the source and **Open source** (to the record page) or "No page yet". Text is shown as text; no link or markup is made from a record's words.
- **Preview** shows the read-only layout with status, labels, sources and the sensitivity marking. It downloads nothing.
- A reviewer with the right can **Mark reviewed** and **Export** Word or PDF. Every page carries the sensitivity words and "SIMULATED DATA".
- Nothing is saved. The page says so (`MSG-NOT-KEPT`) and asks before the browser tab is closed or reloaded. It does not ask when you move to another page inside the app.

## Versions

- Pack version 2.31.0 (the synthetic pack), the instruction file `1.0.0`, assistant mock 1.3.0 (AST-14), CON-11 operation `proposeBriefingLines`.

## Still simulated, shut or not built

- **AI lines are shut** (DEC-F030-03; T018 to T020 are blocked). A person offered AI lines reads the interim notice and gets the "From records" history.
- Engager export (Story 5 scenario 6(b)) is refused for most Engagers (DEC-F030-04, G02-B); the very long pack caps are interim (DEC-F030-19).
- The PDF is not tagged; the Word file is the accessible format.
- Not built: the message guard and outbound drafting (Release 2), a saved pack, documents as sources, the issue page (F-022).
- Checks that only a person can run: Spectral, `gitleaks`, the sandbox hand-off (T-HAND-01 to 05), the picture comparison, real timing, `npm run probe` (it reported `incomplete` here).
