# ADR-F028-04: The Ask pane is a non-modal region whose state lives only in memory above the page area

**Status:** Proposed (G3). **Owner:** architect; tech lead. **Date:** 2026-12-06.

## Context

FS §9.3 says the Ask pane "slides in from the right on any page; keeps the page in view". FR-009 lets the user keep using the page and shows a reply even after they move to another page. FR-008 (Q2, D12) forbids keeping questions or replies anywhere: not in the hub, not in browser storage, not across reload, sign-out or close, and a reply in flight at sign-out is discarded. **Observed**: the shell frame is `Header` > `.shell-body` (`Navigation`, `PageArea`) > `BottomBar` (`Shell.tsx:106-151`); no side-panel component exists; `MorePanel` is a modal dialog; no `AbortController` is used in the web app.

## Decision

1. The pane is an `<aside>` complementary region, not a modal dialog, rendered inside `.shell-body`.
2. Its state is held by `AskPaneProvider` (React context) wrapped around `ShellFrame`, so it survives page changes in the single-page app and nothing else.
3. Nothing is written to `localStorage`, `sessionStorage`, IndexedDB, cookies or the URL.
4. `resetAskPane()` is called first by the sign-out wrapper in `App.tsx`, **and by Close and Esc** (DEC-F028-05, plan feedback 1 item 1: closing the pane clears the exchanges, the stricter reading of FR-008's "only on screen in the open window"). It aborts the in-flight request (`AbortController`, passed to the shared BFF client as an optional `signal`), clears the exchanges, closes the pane and raises a pane session number. A late reply whose session number is not the current one is dropped, so a reply that arrives after the pane was closed is never shown when it is opened again. Opening the pane again starts empty. Moving to another page does not close the pane (FR-009), so a question in flight survives a page change but not a close.
5. One question at a time (P-02).

## Consequences

- A reload, a closed window or a closed pane loses everything, as the spec requires. The next person on a shared device who opens the pane sees nothing from the last person, even if sign-out was not used.
- The cost is that a person who closes the pane by mistake loses the exchange on screen. That is accepted: the questions may name people (D12).
- The shared `createBffClient` gains one optional parameter (CR-F028-06). Existing callers are unchanged.
- The pane's state is not in a global store (FE-11).

## Alternatives considered

- **A route `/ask`**: loses the page.
- **A modal dialog**: blocks the page and traps focus.
- **`sessionStorage` for the exchanges**: forbidden by FR-008.
- **Keep the exchanges while the pane is closed (until reload or sign-out)**: the plan's first draft. Rejected at plan feedback 1: it goes beyond "only on screen in the open window" and shows a previous person's questions on a shared device.
- **Only clearing state at sign-out, no abort**: a reply parsed during sign-out could be written into the cleared pane.

## Sources

F-028 spec FR-008, FR-009, Q2, P-02, Story 1 scenarios 9 and 10; FS §9.3 @ FS v1.5 (`40af607252ed`); FE-07, FE-11, FE-17 @ frontend standard 2.7.0 (`b8e12203c5c5`).
