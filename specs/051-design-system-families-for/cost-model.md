# Cost model (D13): F-051

**Cost owner**: product owner (budget), with the tech lead for the engineering estimate. **Finance confirms** the build-or-run class. This file proposes it and never decides accounting treatment (P14).

| Line | Build cost class | Run cost (3 years) | Reason | Proposed class |
|---|---|---|---|---|
| New licence (font, icon set, component library, design tool) | Zero | Zero | No package, font file or font service (ADR-F051-02; no new dependency) | — |
| Azure resources | Zero | Zero | No new service; the web app and backend exist (F-010, F-011). CSS, components and a larger lazy style-guide chunk only | — |
| Store usage (Dataverse) | Zero | Zero beyond rounding | A drawer opening is one read through an existing door, the same read the record page makes, within the existing licence and request limits. Home cards make no call until a later feature registers one (that feature's cost) | — |
| AI usage | Zero | Zero | No AI runs in the hub or a mock; the AI label is display only | — |
| Engineering effort | Internal team time: 38 tasks estimated (`plan.md`) | Zero | Pair development under the existing engagement | Proposal: build (part of the product), for finance to confirm |
| Support | Zero new | Zero new | No new on-call surface; the adoption guide reduces later theme work | — |

**Three-year total of new spend: zero**, for the reasons above. No new licence type.

**Rollback**: revert the F-051 merge commit. That restores F-050's token contract 2.0.0, F-010's `shell-ui.md` and F-013's `building-blocks-ui.md` text, and run `npm run generate` to rebuild the previous pack version. No stored business data changes, so rollback needs no data migration and costs nothing.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/051-design-system-families-for/spec.md` | G2-approved | `e8e1218eda3d` |
| `governance/standards/finops-cost-standard.md` | as in repo | `bdc75aea7663` |
| `.specify/memory/constitution.md` | 1.4.0 (P14) | `973481983343` |
