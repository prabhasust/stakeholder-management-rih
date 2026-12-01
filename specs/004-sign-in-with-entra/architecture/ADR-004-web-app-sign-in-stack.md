# ADR-004 — Web app sign-in stack

- **Status:** proposed (accepted only by the architect at G3)
- **Requirements driving it:** FR-001 to FR-004, FR-009, NFR-001; NFR-SEC-A01, NFR-SEC-A11, NFR-ARC-11; FE-04, FE-06, FE-07, FE-08, FE-35; constitution P4 (React and TypeScript single-page app), P15.
- **Context:** F-004 is the first feature with browser code. The radar lists React, a build tool, MSAL, unit and end-to-end test tools and axe as `proposed`, "pin at G3". FE-04 asks for API types generated from the OpenAPI contract.
- **Options considered:**
  1. **React + Vite + `@vitejs/plugin-react`; `@azure/msal-browser` + `@azure/msal-react` with redirect flow and session storage; Vitest with React Testing Library and `jsdom`; Playwright with `@axe-core/playwright`; `openapi-typescript` for API types. No component library and no server-state library yet.**
  2. As option 1 plus Fluent UI React and TanStack Query now. Ready for later screens, but adds packages F-004 does not use (P3).
  3. Popup sign-in. Blocked by browsers; weaker keyboard and screen-reader flow.
- **Decision:** Option 1. The first feature with record screens proposes the component and server-state libraries by its own ADR. `openapi-typescript` is not on the radar; it is proposed here because FE-04 forbids hand-written API types. Exact versions: pinned at install with `--save-exact` and the lock file reviewed at G5 (DG-01, decided 2026-12-01); the packages and their licences are listed in the plan's "New packages and licences" (react, react-dom, vite, @vitejs/plugin-react, @azure/msal-browser, @azure/msal-react, @testing-library/react, jsdom, @playwright/test, @axe-core/playwright, openapi-typescript).
- **Consequences:** Security — tokens in MSAL's session-storage cache only (FE-07); the browser asks for the backend scope `access_as_user` only, and not `User.Read` (CHK012, decided 2026-12-01; FE-08, O-01). Accessibility — native elements and axe checks. Cost — none. Lock-in — MSAL is Microsoft's supported library.
- **Reversal:** Swap the build tool or test tools without touching feature code; MSAL is isolated in `apps/web/src/shared/direct/msal-client.ts`.
- **Sources:** technology-radar.yaml 2.7.0 (`9f509be5d13a`); frontend-standard.md 2.7.0 (`b8e12203c5c5`); research.md R-04, R-17.
