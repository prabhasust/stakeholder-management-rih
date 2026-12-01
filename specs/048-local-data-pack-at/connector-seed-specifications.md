# F-048 Connector Seed Specification (D11, seed view)

F-048 adds no connector and changes no connector mode or certification. It changes what each data-holding mock's
seed holds (ADR-F048-02). Every seed keeps the F-003 seed contract and records `packId` `srih-local-pack` and
`packVersion` `2.0.0`. Every seed has exactly 2 fault fixtures (one `duplicate`, one `malformed`) marked by
`mockSeedForm.faultFixtureId` and listed in `plants.json` (48 in total). A consumer skips them unless it is running a
failure scenario.

| SYS | CON | Routed content (data-model §3) | Access plants | Filter plants | Other | Data classes |
|---|---|---|---|---|---|---|
| SYS-001 | CON-01 identity | - | 1 | - | - | general-personal |
| SYS-002 | CON-02 mail | 53 email source items | 3 | - | traps among emails | general, general-personal, sensitive, restricted |
| SYS-021 | CON-03 calendar | 66 meeting source items | 2 | - | - | general, general-personal, sensitive, restricted |
| SYS-003 | CON-04 Teams | - | 1 | - | - | general |
| SYS-004 | CON-05 documents | 9 document source items | 3 | - | traps among documents | general, sensitive, restricted |
| SYS-005 | CON-06 notes | - | 1 | - | - | general |
| SYS-022 | CON-07 workbooks | - | 1 | - | - | general |
| SYS-006 | CON-08 records | 150 interactions, 20 commitments | 4 | - | - | general, general-personal, opinion, sensitive, restricted |
| SYS-007 | CON-09 flows | - | 1 | - | - | general |
| SYS-008 | CON-10 reports | - | 1 | - | - | general |
| SYS-009 | CON-11 assistant | - (F-003 question set unchanged) | 1 | - | question set | general to restricted |
| SYS-010 | CON-12 audit and labels | - | 1 | - | - | security |
| SYS-013 | CON-15 | - | - | - | fixtures only | public |
| SYS-023 | CON-16 | - | - | - | fixtures only | public |
| SYS-014 | CON-17 | - | - | - | fixtures only | as F-003 |
| SYS-018 | CON-18 | - | - | - | 5 write attempts in `questionSet`, each refused at MVP (IT-119) | general |
| SYS-015 | CON-19 | - | - | - | fixtures only | as F-003 |
| SYS-024 | CON-20 | - | - | - | fixtures only | as F-003 |
| SYS-019 | CON-21 | - | - | - | fixtures only | as F-003 |
| SYS-020 | CON-22 | - | - | - | fixtures only | as F-003 |
| SYS-017 | CON-23 SaaS | general commitments (R7) | - | 4 | - | general (plus listed filter plants) |
| SYS-016 | CON-24 warehouse | general commitments (R7) | - | 4 | - | general (plus listed filter plants) |
| SYS-025 | CON-25 | - | - | - | fixtures only | as F-003 |
| SYS-026 | CON-26 reporting | general commitments (R7) | - | 4 | - | general (plus listed filter plants) |

Access-plant total: 1+3+2+1+3+1+1+4+1+1+1+1 = **20** (research R5). SYS-011/CON-13 and SYS-012/CON-14 are not seeded (SYN-SEED-01).

**Form of an access plant in a mock with no Local content** (**Proposal**; SDS §8.4 content types). The plant is one
record in that mock's seed, visible to `MOCK-TEST-PERSONA` and hidden from `MOCK-READONLY-PERSONA`, named in
`mockSeedForm.contentType`:

| CON | Plant is one record of | SDS §8.4 content type |
|---|---|---|
| CON-01 identity | a user or group record | 24 |
| CON-04 Teams | a chat message | 5 |
| CON-06 notes | a OneNote page | 17 |
| CON-07 workbooks | a workbook | 18 |
| CON-09 flows | a flow run record | 26 |
| CON-10 reports | a report row with its row rule | 27 |
| CON-11 assistant | an expected answer in the question set | answer key (SYN-SEED-06) |
| CON-12 audit and labels | an audit event record | 25 |

**Fuller content for each mock** (SDS §8.3 and §8.4 content types beyond those above) arrives with the features that build or use each mock. The Pilot pack grows with them (Brief). This is not claimed here.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/semantics/integration-catalogue.yaml` | Unversioned | `54fc883f1800` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json` | F-003 | `db5734ae0c5a` |
