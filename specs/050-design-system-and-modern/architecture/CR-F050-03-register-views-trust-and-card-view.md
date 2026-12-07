# CR-F050-03: F-014 register doors — `trust` on views and cards, `view=card` (register-bff 1.1.0); screens restyled

**Raised by**: F-050 (plan) | **Owning feature**: F-014 stakeholder register (merged `9362072`) | **Decided at**: G3 of F-050
**Architecture decision**: ADR-F050-02, ADR-F050-03 | **Spec**: FR-016, FR-017, FR-023 to FR-028, FR-042

## Part A — `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` → 1.1.0

1. `info.version` 1.0.0 → 1.1.0; description adds the F-050 sentence of CR-F050-02.
2. `PersonRecordView`, `OrganisationRecordView` and `StakeholderCard`: `required` adds `trust`; `properties` adds
   `trust: {$ref: '../../050-design-system-and-modern/contracts/trust-facts.openapi.yaml#/components/schemas/TrustFacts'}`.
3. `getPersonRecord` and `getOrganisationRecord`: add parameter
   `$ref: '../../050-design-system-and-modern/contracts/trust-facts.openapi.yaml#/components/parameters/View'`; the 200
   schema becomes `oneOf` [the existing view, `StakeholderCardView`] exactly as `contracts/trust-facts.openapi.yaml`
   shows. Responses 400 (adds "a view other than record or card"), 401, 403, 404, 429, 503 unchanged otherwise.
4. No new path, write door, problem type or store operation.

**Backend**: `services/bff/src/register/register-views.ts` gains `buildCardView` (record + owner assignments +
`visible-organisation.ts`, as the user; 3 store calls); `stakeholder-cards.ts` and the views call
`records/trust-facts.ts`. **Store-call budgets** (F-014 NFR-001): unchanged for the existing views; `view=card` ≤ 3.

## Part B — `specs/014-stakeholder-register-and-organisation/contracts/register-screens-ui.md`

Text change, no behaviour change: the list, person page, organisation page, tree, people list, forms, owners,
duplicate warning, archive and confirm take the people directory family (`design-system-ui.md` UI-40 to UI-43). The
Roles seen panel becomes the content of the "Roles seen" tab (DEC-F050-08). The tree gains the organisation chart view
(UI-43) beside F-014's tree, from the same `getOrganisationTree` reply (no new read); the list view is F-014's tree with
WAI-ARIA tree keys. Every F-014 behaviour test keeps what it asserts (FR-042).

## Compatibility and rollback

Web app regenerated in the same change (`register-types.ts`). Rollback: restore both files from `50ae1a1`.

## Tests

TS-01; TS-05 (trust on views and cards equals the answer key); TS-06 (card view: fields, masking "Hidden", 404 one
body, access-log entry for a restricted card, `log_unavailable` fail-closed, no linked lists in the reply, ≤ 3 store
calls); the access probe covers `view=card` (TS-07); the F-014 suites unchanged in what they assert (TS-17).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` | 1.0.0 | `122511091703` |
| `specs/014-stakeholder-register-and-organisation/contracts/register-screens-ui.md` | F-014 | `7ac2574bcfdc` |
| `specs/050-design-system-and-modern/spec.md` | G2-approved | `4a1df4f60cc9` |
