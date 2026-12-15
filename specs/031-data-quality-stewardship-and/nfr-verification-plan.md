# NFR verification plan (D05) — F-031 Data quality, stewardship and weekly digest

**Ready for review.**

| NFR (spec / baseline) | Target | How it is met | How it is verified | Where |
|---|---|---|---|---|
| NFR-001 / NFR-PERF-08 | notice requested within 5 minutes of its time | 5-minute job check (ADR-F031-04) | TS-28 with F-012's injected clock: request time − digest time ≤ 5 min for every holder, including a daylight-saving weekend | simulated |
| NFR-002 / NFR-PERF-02 | page and digest ≤ 3 s at the 95th percentile | store-call budgets (R-12): summary ≤ 40, list page ≤ 40, record flags ≤ 8, digest ≤ 30; batched `whereIn` reads | TS-43: 20 quick loads each; store calls counted per door. Long runs at year-3 scale in the end-to-end pass before F-036 (A-12, WVR-PERF-01) | simulated; F-036 |
| NFR-003 / NFR-UX-01 | WCAG 2.1 AA | shared components, words for every flag | TS-42 automated check; independent audit F-036 | simulated |
| NFR-004 / NFR-INT-09 | suite runs with no tenant | mocks only | TS-46 offline config | simulated |
| NFR-005 / NFR-DAT-01 | steward changes, recertifications, status marks audited 7 years | store change history (audited columns, CR-F031-02 D); retention is F-008's | TS-06, TS-09, TS-12 (history-values contract test as the audit call context) | simulated; retention by F-008 |
| NFR-DAT-07 | four measures | `measures.ts` | TS-18 | simulated |
| NFR-DAT-08, NFR-MNT-01 | periods and lists are settings, no release | F-034 catalogue (CR-F031-07) | TS-08, TS-21, TS-34 | simulated |
| NFR-DAT-09 (in part) | leaver's records stay; listed for handover | sync writes status only; handover list | TS-12, TS-20 | simulated |
| NFR-INT-03 | retry, never lose an item, report failures | F-012 runner; one item per user per week | TS-30, TS-31 | simulated |
| NFR-INT-08, NFR-INT-13 | Teams gets `general` only; hub users only | fixed notice; recipient guard | TS-32 | simulated; F-032 sends |
| NFR-SEC-A11 | as the user wherever one is present; listed service use otherwise | doors as the user; CR-F031-01 option B listed use | TS-27, TS-41 | simulated; sandbox by a person |
| NFR-SEC-L01 | restricted reads logged | F-006 read sequence | TS-25 | simulated |
| NFR-RF-01, NFR-RF-04 | new surfaces in the ring-fencing pack and probe | CR-F031-09 | TS-36 | simulated |
| NFR-UX-04, 05, 06, 07, 09, 10 | words not colour; keyboard; responsive; plain words; errors say what next | UI contract | TS-19, TS-42, TS-45 | simulated |
| NFR-AVL-02 | Canberra time | `packages/data-quality-rules` with Australia/Sydney | TS-28 | simulated |

Mocks are early warning, not proof (NFR-INT-11); sandbox checks are a person's (`quickstart.md` §4).

## Sources used

As `plan.md` "Sources used".
