# Privacy and automated-decision assessment (D12): Document Store Connector (F-007)

**Ready for review.** Drafted for the compliance owner, who decides. The spec's privacy flag ("scores, ranks, profiles or records opinion about a person") is **No**; its AI flag is **Yes** for two touchpoints. This short assessment records why no fuller assessment is needed and what the AI touchpoints are.

## 1. Personal information

| Data | About a person? | Class | Held where | Sent by CON-05? |
|---|---|---|---|---|
| Document content (letters, briefings, papers) | May name invented people and their work details | Class of the folder's level | SharePoint (the store); the documents mock in simulation | Yes, to SharePoint only |
| Seed author, reviewers | Invented people | `general-personal` | Seed only | No |
| Seed responsible person, who may see it | Seeded users | `general-personal` | Seed (mock's copy of the rule) | No |
| Audience preview | Groups, never members | `general` | Not held | — |
| Request id, diagnostics | No content | `general` | Logs (F-002 payload-free) | — |

No new field about a person is added; no opinion field is stored or sent; nothing is scored, ranked or profiled. The Document record's new `driveId` is a pointer (`general`). **Source**: DC-01 to DC-04; spec "Data and classification".

## 2. Automated decisions

None. CON-05 decides only which folder a file goes in, by a fixed rule (the parent's scope and sensitivity), and refuses a mismatch; a person or a hub feature asks for every store and move. No AI runs in the connector, the mock or the BFF.

## 3. AI touchpoints

1. **Build-time content**: invented document text added to the pack generator is written at build time by the coding agent under WVR-002 (manifest decision 4), checked by SYN-GEN-01 to SYN-GEN-07 and name screening (F-048). No hub data is involved.
2. **Injection traps**: the seed carries documents with hidden instructions for later AI tests (SIM-DAT-07). F-007 returns them unchanged and never acts on them (FR-018, T-INJ-01). The assistant's resistance is F-019 and F-028.

## 4. Conclusion for the compliance owner

**Proposal**: no full DPIA-style assessment is needed for F-007; the privacy controls are those of the threat model's LINDDUN table (L-01 to L-05). The compliance owner confirms or asks for more at G3.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/baseline/BASELINE-MANIFEST.md` (decision 4, WVR-002) | Unversioned | `11ac1faacfb9` |
