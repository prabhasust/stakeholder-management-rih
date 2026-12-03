# ADR-F010-03 — Page routing and the Teams tab without new packages

- **Status:** proposed (accepted only by the architect at G3)
- **Requirements driving it:** F-010 FR-001, FR-007, FR-013, FR-028, FR-030; OI-05; D4; P3, P15; FE-33.
- **Context:** the spec flags that a routing library would be a new dependency (OI-05). FR-028 asks the shell
  to run in a Teams tab, follow the Teams theme and open deep links; the Teams library is on the radar
  (`trial`, "only if the app is also opened as a Teams tab") but the Teams package and single sign-on are
  F-018's (OI-02).
- **Options considered:**
  1. **No new package. Routing: a small module on the browser History API over the 15 fixed catalogue paths.
     Teams: host, theme and deep-link page read once from the tab's content address
     (`?host=teams&theme={theme}&page={subEntityId}`), each checked against a fixed list.**
  2. React Router (or TanStack Router) and `@microsoft/teams-js` now.
  3. Hash routing.
- **Decision:** Option 1. No ADR-level dependency is added, so OI-05 closes with "no library".
- **Consequences:** a Teams theme change while the tab is open shows after a reload (DG-06, known limit);
  live theme events, Teams SSO and a run in a real Teams client come with F-018, which must set the tab's
  content address with these placeholders. The hosted static site must serve `index.html` for unknown paths
  (F-011).
- **Reversal:** swap `routing.ts` for a library behind the same `useCurrentPath` / `goTo` functions.
- **Sources:** technology-radar.yaml 2.7.0 (`9f509be5d13a`); frontend-standard.md 2.7.0 (`b8e12203c5c5`);
  research.md R-05, R-09.
