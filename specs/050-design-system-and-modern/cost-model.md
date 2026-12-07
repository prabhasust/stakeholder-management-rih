# Cost model (D13): F-050

**Cost owner**: product owner (budget), with the tech lead for the engineering estimate. **Finance confirms** the
build-or-run class; this file proposes it and never decides accounting treatment (P14).

| Line | Build cost class | Run cost (3 years) | Reason | Proposed class |
|---|---|---|---|---|
| New licence (font, design tool, component library) | Zero | Zero | No font file, font service, tool or package (D-02, FR-012, ADR-F050-04) | — |
| Azure resources | Zero | Zero | No new service; the web app and backend already exist (F-010, F-011); static CSS and one lazy chunk only | — |
| Store usage (Dataverse) | Zero | Zero beyond rounding | Trust facts need no extra store call; a preview card makes 3 reads per opening as the user, within the existing licence and request limits (the same reads the person page already makes) | — |
| AI usage | Zero | Zero | No AI runs in the hub or a mock | — |
| Engineering effort | Internal team time, about one feature of the W2 wave (tasks to be counted at G4) | Zero | Pair development under the existing engagement | Proposal: build (capitalisable as part of the product), for finance to confirm |
| Support | Zero new | Zero new | The adoption guide and style guide reduce later theme work; no new on-call surface | — |

**Three-year total of new spend: zero**, with the reasons above. No new licence type.

**Rollback**: revert the F-050 merge commit; restore the three F-010 contract files, the F-013 and F-014 contracts
from `50ae1a1`; remove `trustStrip` and the new overrides from profiles before restoring profile 1.3.0; regenerate
pack 2.6.0. No stored business data changes, so rollback has no data migration and no cost.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/050-design-system-and-modern/spec.md` | G2-approved | `4a1df4f60cc9` |
| `governance/standards/finops-cost-standard.md` | as in repo | `bdc75aea7663` |
| `.specify/memory/constitution.md` | 1.4.0 (P14) | `973481983343` |
