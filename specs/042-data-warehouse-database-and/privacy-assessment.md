# Privacy and automated-decision assessment (D12): Data Warehouse, Database and Reporting Tool Connectors (F-042)

**Status**: a short draft for the compliance owner, who decides. The spec's governance flag "Scores, ranks, profiles or records opinion about a person" is **No**, so a full D12 is not required. This note is written because two new flows copy records to client systems and touch REG-003 (privacy by design).

## 1. What personal information is handled

| Data | Class | Leaves the hub? |
|---|---|---|
| `responsiblePerson`, `escalatedTo` (mapped; each is a hub user's id) | general-personal | Only if the catalogue approves `general-personal`. It approves nothing today, and the tests use `general` only |
| `madeBy`: the enum `client` or `stakeholder` (which side made the commitment, **not** a person's name; **Observed**, `commitment.schema.json`) | general | **No**: not mapped (DEC-F042-23) |
| `notes`, `stakeholderViews`, `sentiment` | opinion | **Never**; and a record that holds any of them is not sent at all |
| Reference rows | general; no person | Read only; never kept |

## 2. Purpose and minimisation

Each mapped field has a reporting use (subject, type, dates, status, rating, who is responsible, who it was escalated to). `responsiblePerson` and `escalatedTo` **are** mapped, as ids rather than names, and leave only if `general-personal` is approved for the target. `sourceInteraction` (an id) is mapped; `sourceLink` and `madeBy` are not. Free-text titles and subjects are `general` and may mention a person. Nothing is kept in the hub.

## 3. Automated decisions, scoring and profiling

None. No AI runs. The connectors make no decision about a person.

## 4. Rights and controls

- Every load and push is an export: the requester needs the export right, and only records they may see and export are copied (A-07, FS-ACC-02).
- Restricted records, records in a ring-fenced scope and records holding an opinion never leave.
- Every export is written to the access log before anything is sent, with an alert above 500 rows (FS-ACC-08, DS-19).
- Logs hold names of fields, never values.

## 5. Items for the compliance owner

| Id | Item | By |
|---|---|---|
| PRV-F042-01 | P-06 (opinion never sent) and the whole-row rule: **accepted** at plan feedback (**Decided (PF1)**) | Done |
| PRV-F042-03 | DEC-F042-23 (`madeBy` not mapped), now stated on the corrected facts above | G3 |
| PRV-F042-02 | Before live: notice to people whose records are copied to client systems, and whether `general-personal` is approved for any target (OI-01) | Before live |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `packages/canonical-model/schemas/commitment.schema.json` | F-005 | `3c0f2c9ad26b` |
