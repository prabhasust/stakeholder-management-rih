# Cost model (D13): F-051

**Cost owner**: product owner (budget), with the tech lead for the engineering estimate. **Finance confirms** the build-or-run class. This file proposes it and never decides accounting treatment (P14).

| Line | Build cost class | Run cost (3 years) | Reason | Proposed class |
|---|---|---|---|---|
| New licence (font, icon set, component library, design tool) | Zero | Zero | No package, font file or font service (ADR-F051-02; no new dependency). The new outline icons are inline vector paths written in the repository (A-10) | — |
| Azure resources | Zero | Zero | No new service; the web app and backend exist (F-010, F-011). CSS, components and one small read added to the existing backend | — |
| Store usage (Dataverse) | Zero | Zero beyond rounding | The count read is one read per Home visit as the user within the existing licence and request limits (a store page walk of at most 50 pages per kind in the proposed method, DEC-F051-14, or one aggregate). Home cards make no call until a later feature registers one (that feature's cost) | — |
| AI usage | Zero | Zero | No AI runs in the hub or a mock | — |
| Engineering effort | Internal team time: 38 tasks estimated (`plan.md`, 40 or fewer) | Zero | Pair development under the existing engagement | Proposal: build (part of the product), for finance to confirm |
| Support | Zero new | Zero new | No new on-call surface; "Use the theme" reduces later theme work | — |

**Three-year total of new spend: zero**, for the reasons above. No new licence type.

**Rollback**: revert the F-051 merge commit. That restores F-050's token contract 2.0.0, F-010's `shell-ui.md`, F-013's `building-blocks-ui.md` and F-014's register contract text, removes the count door, and `npm run generate` rebuilds the previous pack version. The old look returns. No stored business data changes, so rollback needs no data migration and costs nothing. The hand-off in `review/moved-out.md` stays valid.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/051-design-system-families-for/spec.md` | revised after plan feedback 1 | recorded in the G3 pack |
| `governance/standards/finops-cost-standard.md` | as in repo | `bdc75aea7663` |
| `.specify/memory/constitution.md` | 1.4.0 (P14) | `973481983343` |
