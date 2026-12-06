# ADR-F010-04 — Design tokens in one shared package with a contrast report

- **Status:** proposed (accepted only by the architect at G3)
- **Requirements driving it:** F-010 FR-017 to FR-019, FR-021, FR-028; FS §9.2 ("Tokens are held in one
  package and applied to the web app, the Power BI theme and the Teams tab"); NFR-UX-03, NFR-UX-07; FE-26.
- **Context:** the starter `apps/web/src/shared/design-tokens.css` uses names that are not FS §9.2's and holds
  no machine-readable value list, so contrast cannot be reported and F-027 cannot reuse it.
- **Options considered:**
  1. **`packages/design-tokens/` (TypeScript data checked against `contracts/design-tokens.schema.json`): FS §9.2
     names, three value sets (light, dark, contrast), every value a placeholder; the list of token pairs the
     shell uses; a script `npm run tokens:contrast` that writes the contrast report; the web app writes the
     values as CSS custom properties at start, merged with the profile's `shell.theme` overrides.**
  2. CSS only, renamed: no report, no reuse.
  3. A component library's theming (Fluent UI React): a new dependency a frame does not need (P3).
- **Decision:** Option 1. No package is added to `package.json`; the module is plain TypeScript in the
  repository's workspace layout (as `packages/canonical-model/`).
- **Consequences:** every CSS name changes (`--colour-text` → `--color-text` and so on); F-004's CSS is migrated
  in the same change. A brand change is a profile change only (FR-017). Placeholder values are accepted only
  when the report passes (no ratio is claimed in the plan).
- **Reversal:** revert the merge; the starter CSS returns.
- **Sources:** functional-spec.md v1.5 (`40af607252ed`); research.md R-08.
