# NFR verification plan (D05): Web App Shell (F-010)

Labels: **Proposal** until G3. "Who" is the person or job that produces the evidence; an agent produces only
simulated-mode evidence.

| NFR | Target (restated from the source) | Method | Evidence | Who | When |
|---|---|---|---|---|---|
| NFR-UX-01 | WCAG 2.1 level AA | axe on every shell page kind, width and theme; keyboard walk (test-strategy FR-020) | `test-results/` Playwright report | CI / implementer | G5 |
| NFR-UX-01 (independent audit) | Independent audit of all MVP screens | Not in F-010 (OI-01; recommended F-036) | — | Product owner names the feature | Next replanning |
| NFR-UX-02 | Current Edge and Chrome; Teams tab | Playwright Chromium always; Edge channel where installed; Teams test host by address values | Playwright report | CI; a person for a real Teams client (F-018) | G5; F-018 |
| NFR-UX-03 | Text 4.5:1; large text and interface parts 3:1 | Contrast report over every token pair and set | `test-results/contrast-report.json` | CI | G5 |
| NFR-UX-04 | Colour never the only signal | e2e with forced colours and greyscale | Playwright report | CI | G5 |
| NFR-UX-05 | Keyboard operable, visible focus, no trap | Keyboard walk; Escape tests | Playwright report | CI | G5 |
| NFR-UX-06 | Same experience across devices (FS §9.7 widths) | e2e at 1280, 1000, 375, 320 | Playwright report | CI | G5 |
| NFR-UX-07 | Tokens drive look; brand by settings | Override profile test | Vitest report | CI | G5 |
| NFR-UX-09 | Plain English, about Year 8 | Content review by a named reviewer (as F-004 DG-24) | Review note in `implementation-notes.md` | Named reviewer (product owner) | G5 |
| NFR-UX-10 | Errors say what happened and what to do | Message unit test; fault e2e | Vitest, Playwright reports | CI | G5 |
| NFR-PRV-06 | Notice on first use and in the footer | e2e fresh profile / second sign-in / footer | Playwright report | CI | G5 |
| NFR-AVL-12 | Tell users when the hub is unavailable; lose nothing | Backend `down` fault e2e | Playwright report | CI | G5 |
| NFR-PERF-02 | 95% of standard pages load within 3 s | Performance test, 20 loads per page, production build, simulated mode | `test-results/shell-performance.json` | CI | G5 |
| NFR-PERF-11 | LCP ≤ 2.5 s, input ≤ 200 ms (FE-32 proposed budgets) | Same run | Same file | CI | G5; laptop confirmation F-036 |
| FE-33 bundle budget | `<set at G3>` | DG-08: measure at the first task, budget = measured + 20%, or a figure the tech lead sets | Build-size test | Tech lead decides; CI checks | G3 decision; G5 check |
| NFR-ARC-10 | Client values are settings | Profile 1.1.0 holds every client value; source scan for hard-coded app name, contact or colour | Vitest report | CI | G5 |
| NFR-INT-02, NFR-INT-05 | No live in simulation; marker by mode | Marker unit and e2e; fixture profiles never `live` | Vitest, Playwright | CI | G5 |
| NFR-INT-11 | Sandbox by a person | Not run by an agent; F-010 needs no sandbox run beyond F-004's sign-in | — | — | — |
| NFR-SEC-D07 | Synthetic test data | Answer key generated; scan test | Vitest | CI | G5 |
| NFR-SEC-D08 | Text shown as text | Injection component test (T-03) | Vitest | CI | G5 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/standards/frontend-standard.md` | 2.7.0 | `b8e12203c5c5` |
| `specs/010-web-app-shell/spec.md` | G2-approved | `f8d8e959c8ae` |
