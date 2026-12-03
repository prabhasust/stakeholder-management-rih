# F-010 Release Notes (draft, T103)

**Status:** draft for the product owner. Not a release: release approval is G7.

## What users see

- **The hub frame.** After sign-in, every page sits in one frame: a header (logo, app name, status strip, user menu),
  the main navigation grouped as My work, Relationships, Engagement, Insight and Care, the page area with one heading,
  and a footer (help, support contact, privacy notice, version, Acknowledgement of Country). A skip link comes first.
- **Their own roles.** The user menu shows the user's name and their roles by their display names (for example
  "SRIH Engager"), and Sign out. The navigation lists only the pages those roles allow. A page the roles do not allow
  says which role it needs and who to ask. A page that is not built yet says so.
- **The SIMULATED DATA marker.** The status strip names the environment mode and shows "SIMULATED DATA" on every
  page, on the sign-in pages and in print. It is hidden only when both the web app and the backend say the mode is
  exactly `live`. If the two disagree the strip says "unknown" and the marker stays.
- **The privacy notice.** On the first sign-in on a browser, the notice opens and must be accepted ("I understand")
  before hub content is shown. It can be read again from the footer.
- **Smaller screens.** Between 768 and 1199 pixels the navigation shows icons with a label on focus or hover; it can
  also be collapsed at wider sizes. Below 768 pixels a bottom bar with Home and More replaces it.
- **Keyboard.** Ctrl+K opens a "Go to a page" list of the allowed pages.
- **When something fails.** If the hub stops answering after sign-in, the whole frame is replaced by "The hub is not
  available right now. Nothing you saved has been lost. Try again in a few minutes." with Try again. If one page
  fails, only that page shows "Something went wrong on this page. Try again, or go to Home."
- **In Microsoft Teams.** With the Teams tab address, the header becomes a slim bar (status strip and user menu), the
  theme follows `theme=default|dark|contrast`, and `page=` opens an allowed page.

## What a person must still supply

- **Brand values and notice text (OI-03).** App name, logo, support contact and privacy-notice text are client
  settings in the environment profile. The UST profiles hold placeholders, shown with a placeholder label. The client
  supplies the real values before release (G7).
- **Reading-level review (H7).** A named reviewer checks every shell message for about Year 8 reading level.
- **Teams host list (H6).** The security lead confirms which Teams hosts may frame the hub, in sandbox mode.

## Known limits

- **DG-06:** a change of Teams theme shows after the tab reloads. F-010 adds no Teams library; F-018 adds live events.
- **F-018:** the Teams app package and Teams single sign-on are F-018's. F-010 is tested with the Teams address
  values only, not in a real Teams client (H9).
- **Opening with the backend down:** at the very first call after sign-in, the page shows F-004's sign-in message
  ("The sign-in service is not available right now …"), not the hub-unavailable message. See
  `implementation-notes.md`, open items (FR-012).
- **Role filtering** (FS-ROL-01 to FS-ROL-04) is F-015's; the shell keeps its place empty.
