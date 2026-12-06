# Cost model (D13) — F-013 Record screens framework

**Ready for review.** Quantities only; no price is invented. Finance confirms the build-or-run class. Cost owner:
product owner (the cost owner role named in the G1 approval, under WVR-001).

| Line | Build or run | Quantity | Cost class (proposed) | Notes |
|---|---|---|---|---|
| Building blocks, read doors, start path, pack extension | Build | one feature's development effort (about 40 tasks, DEC-F013-07) | Build: feature development | Pair development; no vendor |
| New licence | — | 0 | — | No new package (ADR-F013-03); Vite's JavaScript API is the existing pinned devDependency |
| Azure resources | Run | 0 in F-013 | — | Nothing is deployed (AGENTS.md). Hosted run cost of the backend and web app is F-011's |
| Dataverse requests | Run | read doors ask only for shown fields, 25 rows per page by default; one extra settings read when no page size is given (DEC-F013-08); search one table | Run: licence reuse (client's Dataverse capacity) | Counted per page in TS-29; within NFR-PERF-10 headroom, usage report F-036 |
| AI usage | Run | 0 | — | No AI runs; the AI label is a display component |
| CI time | Run | the start test (< 5 min), the browser suites and the performance run add minutes per pipeline run | Run: platform (existing runner) | F-001's runner; no new service |

**Three-year total**: zero new licence and zero cloud cost from F-013 itself, because it deploys nothing and adds no
paid package; the hosted cost of the components it extends sits in F-011's model. Stated as zero with that reason.

**Rollback cost**: revert the merge (see `plan.md` "Rollback"); no data migration.

## Sources used

As `plan.md` "Sources used" (path, version and SHA-256 of every source this artifact cites).
