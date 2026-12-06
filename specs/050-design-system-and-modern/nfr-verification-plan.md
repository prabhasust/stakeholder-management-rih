# NFR verification plan (D05): F-050

| NFR (spec / baseline) | Target | How it is verified | Test | Evidence at G5 | Binding? |
|---|---|---|---|---|---|
| NFR-001 / NFR-UX-01, -04, -05, -06 | WCAG 2.1 AA; keyboard with visible focus; colour never alone; FS §9.7 | axe rules, keyboard walk-through, forced colours, 200 % zoom, 320 px, widths 1200/1000/375 | TS-08, TS-09, TS-10, TS-18 | Accessibility results per themed screen and the style guide | Yes. The independent audit is F-036's |
| NFR-UX-03 | Text 4.5:1; large text and interface 3:1 | Contrast report over every used pair, 3 sets × 2 densities; build fails on any failure | TS-03 | `test-results/contrast-report.json` | Yes |
| NFR-UX-02, NFR-UX-07 | Teams themes; brand by settings only | Theme follows device/Teams (F-010 mechanism); second-brand profile run | TS-19, F-010 Teams tests | Screenshots and run log | Yes |
| NFR-UX-09, NFR-UX-10 | Plain English; helpful errors | Word scan and review of every F-050 string | TS-22 | Scan output; reviewer note | Yes |
| NFR-002 / NFR-PERF-02 | 95 % of themed page loads ≤ 3 s, simulated | `npm run test:perf:themed` (new config over every themed screen) | TS-20 | Perf report | Yes |
| NFR-002 / NFR-PERF-11, FE-32 | LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 | Measured and reported in the same run | TS-20 | Perf report | Reported; binding once NFR-PERF-11 and FE-32 are confirmed (F-013 FR-039) |
| FE-33 | First load ≤ 173,532 bytes gzip (F-010 DG-08, set at F-010's G3) | Existing bundle-size test | TS-20 | Test output | Yes (F-010 budget) |
| F-014 NFR-001 store-call budgets | Existing views unchanged; card view ≤ 3 store calls | Store-call counter in the system test | TS-06 | Test output | Yes |
| NFR-003 / NFR-SEC-D07, NFR-INT-09, -10 | Synthetic only; no tenant; no internet | Pack safety checks; suites run offline in CI | TS-12, all | CI log | Yes |
| NFR-AI-06 | AI-suggested values labelled; sources linked | Trust strip and AI label states from the sample; answer cards carry a source link | TS-08, TS-11 | Screenshots | Yes (look only; sources are F-028's) |
| NFR-PRV-04 | No opinion in feed previews | Preview field rules | TS-16 | Test output | Yes |

Load at 200 users and production monitoring: F-036 (spec NFR-002).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/050-design-system-and-modern/spec.md` | G2-approved | `4a1df4f60cc9` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/standards/frontend-standard.md` | 2.7.0 (FE-31 to FE-33) | `b8e12203c5c5` |
| `specs/010-web-app-shell/plan.md` | F-010 (DG-08) | `5d9c0a90b723` |
