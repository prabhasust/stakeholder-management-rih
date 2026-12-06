# NFR verification plan (D05): F-051

| NFR | Target (restated) | How verified | Test | Evidence for G5 |
|---|---|---|---|---|
| NFR-UX-01 | WCAG 2.1 AA; reduced motion honoured | axe, keyboard walk-through, reduced-motion durations 0 | TS-14, TS-17 | axe report, walk-through notes |
| NFR-UX-03 | Text ≥ 4.5:1; large text and parts ≥ 3:1 | Contrast report over every F-051 pair, 3 sets × 2 densities; build fails on a failing pair | TS-03 | contrast report |
| NFR-UX-04 | Colour never the only signal | Overdue, status, sentiment, AI, current item: icon or word, checked under forced colours | TS-11, TS-12, TS-07, TS-17 | screenshots in contrast set |
| NFR-UX-05 | Keyboard operable, visible focus | Command bar, menus, groups, drawer, composer by keyboard only | TS-13, TS-17 | walk-through |
| NFR-UX-06 | Responsive per FS §9.7 (1200, 768) | Ask pane frame at 1200, 1000, 375 px; 320 px no loss | TS-14, TS-17 | screenshots |
| NFR-UX-07 | Values from tokens only | Token-use check: 0 literals | TS-04 | lint output |
| NFR-UX-09, NFR-UX-10 | Plain English, helpful words | Words scan; quoted strings present | TS-19 | scan output |
| NFR-PERF-02 | 95% of page loads ≤ 3 s | `npm run test:perf:themed` with F-051 pages | TS-18 | perf report |
| NFR-PERF-11 / FE-32, FE-33 | LCP 2.5 s, INP 200 ms, CLS 0.1 reported; first load ≤ 173,532 bytes gzip | Same run; bundle-size test | TS-18 | perf report, bundle size |
| NFR-AI-06 | AI-suggested items labelled | AI label until confirmed | TS-12 | screenshots |
| NFR-PRV-04 | No opinion in previews | `feedPreviewText` scan | TS-12 | test output |
| NFR-SEC-D07 | Synthetic data only | Pack safety, screening, WVR-002 log | TS-21 | generator output |
| NFR-SEC-D08 | User text as text | Markup case; source scan | TS-12, TS-20 | test output |
| NFR-INT-09, NFR-INT-10 | Mocks, no tenant, no internet | All suites in simulated mode on loopback | all | CI log |

Not verified here: the independent accessibility audit and the 200-user load test (F-036).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/standards/frontend-standard.md` | 2.7.0 (FE-31 to FE-35) | `b8e12203c5c5` |
