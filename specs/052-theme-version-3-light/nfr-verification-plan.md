# NFR verification plan (D05): F-052 Theme version 3

**Stage**: plan | **Date**: 2026-12-08

| NFR | Target | How F-052 meets it | Verified by | When | Status |
|---|---|---|---|---|---|
| NFR-UX-01 (WCAG 2.1 AA) | AA on every screen of FR-013 | contrast floors, focus ring, reflow | TS-11 (axe + walk-throughs), TS-04 | implement (G5 evidence) | planned |
| NFR-UX-02 (Teams mobile) | no zoom on field focus | 16 px inputs under 768 px (FR-026) | TS-09 at 390 × 844 | implement | planned; device matrix **deferred** to F-036 (spec coverage table) |
| NFR-UX-03 (contrast) | text 4.5:1, parts 3:1; contrast set text 7:1 (FR-018) | token values, FR-008 rule, FR-009 adjustments | TS-04 report fails the build on any row | every `npm test` | planned |
| NFR-UX-04 (colour never alone) | every signal has a non-colour mark | `aria-current`, weight and bar; status words and icons | TS-07, TS-11 (forced colours) | implement | planned |
| NFR-UX-05, NFR-UX-06 (keyboard, responsive) | keyboard reach, visible focus, 200% zoom, 320 px | focus ring token; breakpoints unchanged | TS-11 | implement | planned |
| NFR-UX-07 (one theme, brand as settings) | look in tokens; brand from the profile | ADR-F052-01; token-use check | TS-12, TS-13 | implement | planned |
| NFR-PERF-02, NFR-PERF-11 | budgets unchanged | no new code path or request; CSS values only | **not measured in F-052** (FR-023, WVR-PERF-01, owner 8 Dec 2026); end-to-end pass before F-036 | — | deferred by decision |
| FE-33 (first-load size) | ≤ the approved budget | CSS value changes only; no new package | TS-16 (`tests/performance/bundle-size.test.ts` in `npm test`) | implement | planned |
| NFR-SEC-D07, NFR-INT-09, NFR-INT-10 | synthetic data; mocks, no tenant | existing pack and cast; simulated mode | TS-15 cast check; all suites offline | implement | planned |

No dedicated speed run or load test is planned (FR-023). The G5 pack will state this, cite WVR-PERF-01 and the owner's
decision of 8 Dec 2026, and show that no existing test was skipped (TS-14).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` | 7 Dec 2026 | `a67fcde47a33` |
