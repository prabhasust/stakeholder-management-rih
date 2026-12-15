# CR-F025-04 — Home card registry (F-051): reason words on a "Needs your attention" item

**Status**: Proposed (G3). **Owning feature**: F-051 (merged; owner: product owner). **Needed by**: FR-016; research
R-15. Decision: DEC-F025-04.

## Change

- `apps/web/src/shared/records/home-card-registry.ts`: `HomeCardItem` gains optional
  `reasonWords?: readonly string[]` (1 or 2 entries, each 1 to 60 characters, plain words). `statusWord` is unchanged
  ("Overdue" | "Due soon").
- `HomeRowCards.tsx` / the row's `ListRow` draws the reason words under the title, as secondary text, with no colour of
  their own (a reason is words, never a colour).
- `loadHomeRow` keeps its rules: items need trust facts and a hub path; at most 5 items; a refused read says nothing.
  F-025's items carry the stakeholder's trust facts (sensitivity) and the stakeholder's hub path.
- The row's "See all" link, when a feature registers one, goes to `/priority-map/needs-attention` (F-025 registers it).

## F-025's registration (no CR needed; F-051's documented extension)

`registerHomeCard({ row: "needs-attention", id: "relationships-needs-attention", load })` from
`apps/web/src/features/relationships/use-needs-attention-row.tsx`, called from `HomeBoard.tsx` as F-023's
`useOpenRisksCard` is (one line in `HomeBoard.tsx`, part of this CR).

## Tests

TS-23 (Home row per seeded user equals the key; empty state with no count), F-051's registry unit test extended for
`reasonWords` limits.
