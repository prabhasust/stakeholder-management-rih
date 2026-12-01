# ADR-004 — A JSON Schema subset validator in the repository, no new package

- **Status:** Accepted by the product owner, as architect and tech lead, when the plan was approved at G3 (recorded in specs/011-azure-hosting-as-code/review/tasks-feedback-1.md)
- **Requirements driving it:** FR-004, FR-005; AGENTS.md (a new dependency needs an ADR and a G3 change request); P3, P15
- **Context:** The feature must publish a profile schema and validate profiles against it. The repository has no JSON Schema validator.
- **Options considered:**
  - **A. Validate a listed keyword subset in `scripts/profile-check/schema-subset.ts`.** Pros: no package; about one screen of readable code; messages in the product's own words; a test (TS-18) refuses any keyword outside the subset. Cons: the subset must be extended by ADR if a later schema needs more.
  - **B. Ajv.** Pros: complete and well known. Cons: a new dependency and supply-chain review for one schema; its messages need translating for the check's reasons.
  - **C. No schema, only hand-written checks.** Refused: FR-004 requires a published schema.
- **Decision:** A. Subset: `type`, `properties`, `required`, `additionalProperties` (false or a schema), `enum`, `const`, `pattern`, `minimum`, `maximum`, `minLength`, `maxLength`, `minItems`, `maxItems`, `maxProperties`, `propertyNames`, `items`, `oneOf`, `$ref` to local `$defs`; annotations `$schema`, `$id`, `title`, `description`.
- **Consequences:** Shared module for later features that publish a JSON schema. No supply-chain change.
- **Reversal:** swap the module for Ajv behind the same function; tests unchanged.
- **Sources:** research R-04; `package.json` (`ba49df9f2c24`).
