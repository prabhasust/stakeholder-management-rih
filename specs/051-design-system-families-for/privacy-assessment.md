# Privacy and automated-decision assessment (D12): F-051

**Needs input** (compliance owner decides). Drafted because the spec's governance flag says the feed pattern shows sentiment and stakeholder views about named people (masked when hidden).

| Question | Answer | Source |
|---|---|---|
| Does F-051 collect new personal information? | No. No table, field or door is added. Feed cards, drawers and Home cards display what existing doors return for the user | Spec "Key Entities"; A-04; ADR-F051-01 |
| Does it score, rank or profile a person? | No. Nothing is scored, ranked or graded. "Rating" appears only as a risk's rating (Q2). No stage bar, probability or campaign metric (FR-027) | FR-005 (moved out), FR-027 |
| Does it show opinion about a named person? | Sentiment, stakeholder views and notes are shown only where the user may see them, with sentiment as an icon and a word. A masked field shows "Hidden". Opinion is never in previews or notification text (`feedPreviewText`) | FR-010, FR-013; NFR-PRV-04 |
| Does any AI make or suggest a decision about a person? | No AI runs. Captured items keep the AI label until a person confirms them (baseline decision 1) | FR-012; NFR-AI-06 |
| Is anything sent outside the hub? | No. There is no share, embed or post control. Nothing is sent | FR-013; BRU-12 |
| Does the composer change what is recorded? | No. It saves nothing in F-051. The BRU-14 reminder asks writers to stay professional and factual | FR-009; BRU-14 |
| New browser storage? | `srih.navGroups`: group keys only, session only, cleared at sign-out | data-model §2.5 |
| Test data | Synthetic cast only; new text under WVR-002, screened | FR-029 |

**Profiling (REG-004, To confirm)**: F-051 adds no profiling. The display of existing sentiment is covered by masking and the icon-and-word rule. **Proposal**: the compliance owner records REG-004 as not engaged by F-051, and re-checks it with F-025 (the sentiment form) and F-035 (the feed).

**Automated decision**: none.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/051-design-system-families-for/spec.md` | G2-approved | `e8e1218eda3d` |
| `governance/baseline/nfr-spec.md` | v1.5 (NFR-PRV-04, NFR-AI-06) | `aa7beebf95af` |
