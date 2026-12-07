# Privacy and automated-decision assessment (D12): Data Warehouse, Database and Reporting Tool Connectors (F-042)

**Status**: a short draft for the compliance owner, who decides. The spec's governance flag "Scores, ranks, profiles or records opinion about a person" is **No**, so a full D12 is not required. This note is written because two new flows copy records to client systems and touch REG-003 (privacy by design).

## 1. What personal information is handled

| Data | Class | Leaves the hub? |
|---|---|---|
| `responsiblePerson`, `escalatedTo` | general-personal | Only if the catalogue approves `general-personal`. It approves nothing today, and the tests use `general` only |
| `madeBy` | general (F-005) | **No**: not mapped (DEC-F042-23) |
| `notes`, `stakeholderViews`, `sentiment` | opinion | **Never** (P-06) |
| Reference rows | general; no person | Read only; never kept |

## 2. Purpose and minimisation

Each mapped field has a reporting use (subject, type, dates, status, rating). Link fields and names are not mapped. Nothing is kept in the hub.

## 3. Automated decisions, scoring and profiling

None. No AI runs. The connectors make no decision about a person.

## 4. Rights and controls

- The access rule limits every copy to what the requester may see (A-07).
- Restricted records never leave.
- Logs hold names of fields, never values.

## 5. Items for the compliance owner

| Id | Item | By |
|---|---|---|
| PRV-F042-01 | Confirm P-06 (opinion never sent, stricter than the handling table) | G3 |
| PRV-F042-02 | Before live: notice to people whose records are copied to client systems, and whether `general-personal` is approved for any target (OI-01) | Before live |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `packages/canonical-model/schemas/commitment.schema.json` | F-005 | `3c0f2c9ad26b` |
