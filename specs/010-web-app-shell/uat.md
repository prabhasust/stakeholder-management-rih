<!-- D09 2.1.0 — drafted by the convergence assessor (B09), 2026-12-03. People run these and fill the results. -->
# User acceptance record — F-010 Web App Shell

**Needs input.** The agent drafted these scenarios from the acceptance scenarios in `spec.md` (G2-approved). People run
them and record the results. Only the business owner signs. Every account named comes from the identity seed
(SYS-001, generation GEN-005) and its expected result from `data/synthetic/answer-key/shell-answer-key.json`. Use the
answer key to pick the account; do not type a name or role list by hand (FR-027). Run in **simulated** mode unless the
row says otherwise. Sandbox and real Teams runs are for a person with UST tenant access (H9).

Before running: H2 (review record for GEN-005) must exist, or the local start refuses the seed.

## Scenarios

| UAT ID | AC / FR IDs | Persona | Steps | Expected result | Test data (generated only) |
|---|---|---|---|---|---|
| UAT-01 | US1/AC1, FR-001, FR-002, FR-022 | SRIH Engager | Sign in. Look at the first page. | Header with logo place, app name, status strip and your name; left navigation with the groups in the order My work, Relationships, Engagement, Insight, Care; page title "Home"; footer with Help, support contact, Privacy notice, version and Acknowledgement of Country | Single-role `engager` entry in the shell answer key |
| UAT-02 | US1/AC2, AC3, FR-020 | SRIH Engager | Choose Stakeholders in the menu. Press the browser's Back button. Then type the Stakeholders address directly. | The page title and tab title name Stakeholders; the item is marked current, and a screen reader says "current page". Back returns to Home. Opening the address directly gives the same page | As UAT-01 |
| UAT-03 | US1/AC6, FR-008 | SRIH Engager | Open Stakeholders. | "This part of the hub is not ready yet. Go to Home." with a Go to Home link | As UAT-01 |
| UAT-04 | US1/AC7, FR-009 | Any role | Look at the header on any page. | No search, Ask, capture inbox count or notifications control, and no header control that does nothing | Any `shell_shown` entry |
| UAT-05 | US2/AC1, FR-004 | Each of the nine roles | Sign in as the single-role account for the role. Open the user menu. | Your display name, the exact FS §2.2 role name (for example "SRIH Engager") and Sign out. No email, account name or group id anywhere | One single-role entry per role |
| UAT-06 | US2/AC2, AC3, FR-005, FR-006, SC-002 | Multi-role user; each single role | Sign in and compare the menu items with the answer-key entry. | Exactly the listed items, no more and no fewer; for several roles, every role is listed and the items are the union; no empty group | Multi-role entry; nine single-role entries |
| UAT-07 | US2/AC4, FR-007, FR-030, US9/AC5 | SRIH Engager | Type the Admin address, then `/admin/A`, then `/admin/B`. | "You can't open this page with your current access. It needs the role SRIH Hub Administrator. Ask your hub administrator." with a Go to Home link; the same text for `/admin/A` and `/admin/B` | As UAT-01 |
| UAT-08 | US2/AC5 | Board report reader; account with no hub group; disabled leaver | Try to sign in. | F-004's "not allowed" or "not signed in" page; no header, navigation or footer | The three `not_allowed` / `not_signed_in` entries |
| UAT-09 | US2/AC6, FR-020 | Any role | Open the user menu with the keyboard and press Escape. | The menu closes and focus returns to the user menu button | Any `shell_shown` entry |
| UAT-10 | US3/AC1, AC5, AC7, FR-010 | Any role | In simulated mode, open each page kind (home, not ready yet, refused, not found, sign-in, sign-in message). Print one page. Try every control in the strip. | "SIMULATED DATA" shows as readable text on every page and on the printout; nothing hides it | Any `shell_shown` entry |
| UAT-11 | US3/AC2, AC3, FR-010 | Any role | Run with the web mode set to sandbox, then missing, then an unknown value (fixture profiles `web-mode-sandbox.json`, `web-mode-missing.json`, `web-mode-unrecognised.json`). | The marker shows in every case. Against the mocks the sign-in then ends on "Something went wrong while signing in" and the hub does not open (fail closed: only simulated mode signs in against the mocks) | Fixture profiles |
| UAT-12 | US3/AC4, FR-011 | Tester | Run the component test that gives the web app alone the live value. Do not set any environment to live. | Marker absent only in that test | `StatusStrip.test.tsx` |
| UAT-13 | US3/AC6, US4/AC6, FR-023 | Any role | Show the hub at 1280, 1000, 375 and 320 pixels wide and at 200% zoom. | The marker stays visible and uncovered; no content or function lost; no sideways scrolling | Any `shell_shown` entry |
| UAT-14 | US4/AC1 to AC3, AC7, FR-020 | Keyboard and screen-reader user | Press Tab once, then tab through every control. List the regions. Move to another page. | First stop is "Skip to main content"; every control is reached in order with a visible focus mark and no trap; header, navigation, main and footer are announced; one main heading; focus moves to the heading on a page change | Any `shell_shown` entry |
| UAT-15 | US4/AC4, AC9, FR-018, FR-019 | Design lead | Read `test-results/contrast-report.json` after `npm run tokens:contrast`, and read the token set. | Every pair passes; every value is marked as a placeholder; none comes from a real organisation's brand | `packages/design-tokens` |
| UAT-16 | US4/AC5, AC8, FR-017, FR-021 | Any role | Use Windows high contrast or greyscale. Then start with `second-brand.json`. | The current item and the marker are still clear without colour; with the second brand, colours, type and spacing change with no code change | `second-brand.json` fixture |
| UAT-17 | US5/AC1 to AC4, FR-023 | Any role | View at 1280, 1000 and 375 pixels. Collapse the menu at 1280, then move to another page. | Full names at 1280; icons at 1000, each label shown on focus or hover; a bottom bar with Home and More at 375, where More opens the allowed items; the collapse choice is kept | Any `shell_shown` entry |
| UAT-18 | US5/AC5 | User with the longest display name | View at each width; tab to the user menu button. | The name shows in full or shortened, the full name is read by a screen reader and is shown on focus; nothing overlaps | Longest `displayName` in the shell answer key |
| UAT-19 | US6/AC1, FR-012 | Any role | Stop the backend (mock-control fault) at opening, and again after sign-in; then restore it and press Try again. | "The hub is not available right now. Nothing you saved has been lost. Try again in a few minutes." with Try again; no name, role or menu; Try again after recovery shows the hub. **Note:** as built, at opening F-004's sign-in message shows instead (open decision, T108) | Any `shell_shown` entry |
| UAT-20 | US6/AC2 to AC5, FR-013 to FR-016 | Any role | Open `/no-such-page`; open an empty page. | "We can't find that page. Check the address or go to Home." inside the frame; empty pages show one sentence and one action; no code, stack trace or record id anywhere | Any `shell_shown` entry |
| UAT-21 | US6/AC6 | Any role | Leave the hub idle past the session time-out, then act. | F-004's time-out message; the frame is not shown until you sign in again | Any `shell_shown` entry |
| UAT-22 | US7/AC1 to AC4, FR-022 | Any role | Sign in on a fresh browser profile; press Escape on the notice; reopen it and choose I understand; sign in again; open Privacy notice in the footer. | The notice shows first; with Escape nothing of the hub shows; after I understand the hub shows; not shown again on the same browser; the footer opens the same notice; footer values carry "Placeholder" in the UST profile | Any `shell_shown` entry |
| UAT-23 | US9/AC1 to AC3, FR-028 | Any role | Open with `?host=teams`, then `theme=dark`, `theme=contrast`, and `page=stakeholders`. **A person also runs this in a real Teams client in sandbox (H9).** | One slim bar (status strip and user menu), no second header; the theme follows; the deep link opens the page | Any `shell_shown` entry |
| UAT-24 | US9/AC4, FR-029 | Each role | Press Ctrl+K, type part of a page name, choose with Enter; press Ctrl+K again and Escape. | Only the pages the roles allow are listed; choosing opens it; Escape closes and focus returns | Single-role entries |
| UAT-25 | US9/AC6, FR-031 | Any role | Look at the status strip in simulated mode. | The mode is shown as text; space is kept for connector status | Any `shell_shown` entry |
| UAT-26 | US1/AC8, FR-024, SC-007 | Tester | Run `npm run test:perf:shell`. **Confirm on a standard client laptop at F-036.** | p95 load ≤ 3 s, largest contentful paint ≤ 2.5 s, input response ≤ 200 ms | `test-results/shell-performance.json` |
| UAT-27 | US8/AC1 to AC5, FR-025 to FR-027, SC-008 | Tester | Run `npm run generate` twice; compare `shell-answer-key.json`; inspect the running hub's loaded data. | Byte-identical; every seeded account has one entry; no answer-key entry in the hub | Pack generator |

## Results (filled by the people who ran them)

| UAT ID | Run by | Date | Environment | Result (pass / fail / not run) | Evidence | Defect ID |
|---|---|---|---|---|---|---|
| UAT-01 to UAT-27 | | | | not run | | |

## Sign-off

- Business owner (name, role, date):
- Accepted with conditions (list, owner, due):

Rules: a test report is not a sign-off; "not run" is never counted as pass; a failed scenario is a defect (B11) or a change request (F14).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/010-web-app-shell/spec.md` | G2-approved | `f8d8e959c8ae` |
| `governance/templates/D09-uat-acceptance-record.md` | D09 2.1.0 | not calculated |
