# Stop note: F-015 pack 2.20.0 needs two review records

**Needs input** (the build carries on with tasks that do not need them; see "What is blocked")

## What I was doing
G5 feedback 1 told me to finish T010 to T012, wire `role-lens-items.ts` into `generate-pack.ts`, run `npm run generate` and
take the next free pack version. I did: the pack is now **2.20.0** (F-024 holds 2.19.0 on the base).

## What blocks
The version change regenerates the directory seed and the F-009 change records. Each is a human review record under
`governance/approvals/` (human-owned; I do not write them):

| Generated file | Id this run wrote | Record a person must write |
|---|---|---|
| `data/synthetic/seeds/sys-001.json` (directory seed) | **GEN-026** | `governance/approvals/004-sign-in-with-entra/directory-review-GEN-026.yaml` |
| `data/synthetic/seeds/sys-001-changes.json` (F-009 change records) | **GEN-009-R16** (`reviewRecordId` in `data/synthetic/config/directory-changes.json`) | `governance/approvals/009-joiners-movers-and-leavers/change-records-review-GEN-009-R16.yaml` |

As at pack 2.19.0 (F-024's notes), I expect both files to differ from the base only in the pack version and the generation
id; **Inferred**, not compared in this run. Until the two records exist, a test that starts the whole system refuses to
start for that reason alone.

## Options
1. Write the two records (copy the shape of `directory-review-GEN-025.yaml` and `change-records-review-GEN-009-R15.yaml`). Recommended.
2. Ask for pack 2.20.0 to be taken by another feature first. Not needed: nothing else holds 2.20.0.

## Who decides
The product owner (the reviewer of the earlier two records).

## What is blocked, and what is not
Blocked: any test that starts the system. Not blocked: unit, contract and pack tests (run this round), and the tasks from T013
that read no seed.

## Last safe state
`804400cf` (the merge of the base into `sdd/F-015`), before this round's uncommitted changes.
