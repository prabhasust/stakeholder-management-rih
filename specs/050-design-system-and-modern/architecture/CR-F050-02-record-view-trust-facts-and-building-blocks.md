# CR-F050-02: F-013 record doors — `trust` on RecordView (records-bff 1.1.0); building blocks restyled

**Raised by**: F-050 (plan) | **Owning feature**: F-013 record screens framework (merged) | **Decided at**: G3 of F-050
**Architecture decision**: ADR-F050-02, ADR-F050-04 | **Spec**: FR-013, FR-017, FR-018, FR-042, FR-043, A-05

## Part A — `specs/013-record-screens-framework/contracts/records-bff.openapi.yaml` → 1.1.0

1. `info.version` 1.0.0 → 1.1.0; description adds: "F-050 CR-F050-02: every RecordView carries `trust`; the ring
   fence is turned into words on the server and never returned."
2. `components.schemas.RecordView.required` adds `trust`; `properties` adds
   `trust: {$ref: '../../050-design-system-and-modern/contracts/trust-facts.openapi.yaml#/components/schemas/TrustFacts'}`.
   `additionalProperties: false` stays.
3. No new path, parameter, response or problem type. `fields` is unchanged: `trust` is always returned, like `id`,
   `version`, `displayName`, `state` and `sensitivity`, because the trust strip is on every record surface.

**Backend**: `services/bff/src/api/record-doors.ts` calls the shared `records/trust-facts.ts` with the row it already
read (scope, sensitivity, personType, verified, sourceType); no extra store call. **Web**: `records-types.ts`
regenerated (`npm run generate:api-types`).

## Part B — `specs/013-record-screens-framework/contracts/building-blocks-ui.md`

Text change only, no behaviour change: the FS §9.5 components and building blocks take the common theme
(`specs/050-design-system-and-modern/contracts/design-system-ui.md` UI-01 to UI-14, UI-20, UI-21, UI-50 to UI-56);
`RecordHeader` shows the trust strip (UI-03a) in place of its header sensitivity badge, and the title row (UI-20);
initials come from the shared `initials.ts`; `StatusChip` is exported also as `StatusPill`. Every F-013 behaviour test
keeps what it asserts (FR-042); a test that finds an element by its old inline style is updated to find it by role
and name, recorded in `implementation-notes.md` as a test-locator change with no change to what it asserts.

## Compatibility and rollback

The web app is the only client; it is regenerated in the same change. Rollback: restore the file from `50ae1a1`.

## Tests

TS-01 (contract parse and `$ref` resolution); TS-05 (`trust` on every RecordView of every proving table, equal to the
answer key; no scope value in any reply body); the F-013 suites unchanged in what they assert (TS-17).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/013-record-screens-framework/contracts/records-bff.openapi.yaml` | 1.0.0 | `5d03cbf76fe9` |
| `specs/013-record-screens-framework/contracts/building-blocks-ui.md` | F-013 | `59faf3de666e` |
| `specs/050-design-system-and-modern/spec.md` | G2-approved | `4a1df4f60cc9` |
