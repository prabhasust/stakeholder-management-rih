# ADR-F048-01 — Successor pack contract, version 2.0.0

- **Status:** accepted by the architect (the product owner under WVR-001), DEC-02, 2026-12-01; takes effect when G3 is approved (change request CR-F048-01). Plan feedback 1 also changes the screening record in the contract: `counts.rejectedTotal` is added, and the three per-reason counts are `null` for a supplied list (decision D-G3-5)
- **Requirements driving it:** FR-001 to FR-019; P5 (contracts before implementation); IA-14 (a breaking change is a new version plus a change request)
- **Context:** The F-003 contract `synthetic-pack.schema.json` sets `additionalProperties: false` on the pack, items, people and organisations. The Local pack needs fields the reconciliation and screening depend on: organisation and kind of person, links with roles, interaction and commitment detail, routing, viewers, and the screening record. A field a requirement depends on must be in the contract.
- **Options considered:**
  1. Publish a successor contract `specs/048-local-data-pack-at/contracts/local-pack.schema.json` that keeps every F-003 field and adds fields; packs from it are 2.x.
  2. Put the new fields inside the open `voiceProfile` and `mockSeedForm` objects.
  3. Edit the F-003 schema in place.
- **Decision:** Option 1. The F-003 schema remains the contract for 1.x packs. `packVersion` 2.0.0 marks the change, and every seed carries it. The mock seed contract is unchanged.
- **Consequences:** later features find the pack contract in this folder and extend it with a further minor or major version. Contract tests check the generated pack against the v2 schema with `check-structure.ts`, which refuses undeclared properties. Old 1.x files are not regenerated.
- **Reversal:** revert the merge. The generator returns to the 1.0.0 pack and the F-003 contract.
- **Sources:** F-003 `synthetic-pack.schema.json` `36674717e980`; `integration-architecture-standard.md` IA-14; spec `f53cef76efd6`.
