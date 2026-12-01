# F-048 Cost Model (D13)

## Summary

| | Pilot (MVP) | Year 1 | Year 3 | Three-year total |
|---|---|---|---|---|
| Build | Engineering effort on F-048, unpriced (no rate is set in the repository) | - | - | Unpriced effort |
| Run | 0 | 0 | 0 | 0 |
| Total | Effort only | 0 | 0 | Effort only |

**Why run cost is zero:** the feature adds no service, Azure resource, licence, SaaS tier or AI runtime. It
adds files and a few seconds of work in pipeline jobs that F-001 already runs (`npm test`, `npm run generate`).
**Inferred:** pipeline minutes for one generation and reconciliation are a small part of the existing test job.
No figure is invented.

**New licence types:** none. **Premium connectors:** none. **AI usage:** none at run time. The build-time
writer under WVR-002 is the existing coding agent; F-048 adds no subscription.

## Cost lines

| # | Item | Register ID | Quantity | Unit cost | Monthly | Proposed class | Tag | Core or client |
|---|---|---|---|---|---|---|---|---|
| 1 | Engineering effort for F-048 | - | One feature | Not set | - | build (finance confirms) | new capability | core |
| 2 | Pipeline minutes for generation and reconciliation | QP-29 (as F-003) | Within the existing test job | 0 incremental | 0 | run | maintenance | core |
| 3 | Repository storage for the larger pack and seeds | NFR-ARC-12 (as F-003) | Kilobytes to low megabytes (**Inferred**) | 0 incremental | 0 | run | maintenance | core |

## Options compared

| Option | Three-year cost | Difference | Chosen? |
|---|---|---|---|
| Extend the generator, no new package | Effort only | - | Yes |
| Add Ajv and a CSV package | Effort plus ADR and radar work; no licence cost | Adds two dependencies to keep up to date | No (research R9) |

**Cost owner:** product owner. **Finance decides** the accounting class; this model proposes only.

**Rollback cost:** reverting the merge commit; no external state.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/048-local-data-pack-at/spec.md` | Plan feedback 1 | `f53cef76efd6` |
| `specs/003-synthetic-data-pack-and/cost-model.md` | F-003 | `fe9f452e988c` |
