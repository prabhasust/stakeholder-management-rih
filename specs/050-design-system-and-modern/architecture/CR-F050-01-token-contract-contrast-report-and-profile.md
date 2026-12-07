# CR-F050-01: F-010 contracts — token contract 2.0.0, contrast report 1.1.0, environment profile 1.4.0

**Raised by**: F-050 (plan) | **Owning feature**: F-010 web app shell (merged) | **Decided at**: G3 of F-050
**Architecture decision**: ADR-F050-01, ADR-F050-02 | **Spec**: FR-002 to FR-006, FR-017, D-04, Q1, A-05

All three parts change F-010's contract files. F-050 does not edit them until this CR is accepted at G3; the
implement stage then applies them as the first contract task (P5).

## Part A — `specs/010-web-app-shell/contracts/design-tokens.schema.json` → 2.0.0

Replace the file with `specs/050-design-system-and-modern/contracts/design-tokens.schema.json`. Major version: new
required `catalogue`, `base` and `components`, and a wider required semantic set. The 19 FS §9.2 names keep their
names and constraints (D-01 `button.primary.case` const `uppercase` unchanged). **Consumers in the repository**
(**Observed**): `packages/design-tokens/*`, `apps/web/src/shared/theme/apply-tokens.ts`, the F-010 token and contrast
tests. F-027 (not built) will read 2.0.0.

## Part B — `specs/010-web-app-shell/contracts/contrast-report.schema.json` → 1.1.0

Additive. In `rows.items`:

```json
"required": ["set", "density", "foreground", "background", "kind", "ratio", "required", "passes", "usedBy"],
"properties": {
  "density": {"type": "string", "enum": ["comfortable", "compact"]},
  "usedBy": {"type": "array", "minItems": 1, "maxItems": 40, "uniqueItems": true,
             "items": {"type": "string", "pattern": "^UI-[0-9A-Z]{2,3}$"},
             "description": "The design-system-ui.md ids of the primitives and patterns that draw this pair (F-050 FR-006)"}
}
```

`rows.maxItems` 200 → 2000 (about 60 pairs × 3 sets × 2 densities). `generatedFrom` gains optional
`"schemaVersion": {"const": "1.1.0"}`. A 1.0.0 report (no density) is no longer produced.

## Part C — `specs/010-web-app-shell/contracts/environment-profile.schema.json` → adds 1.4.0

1. `schemaVersion` enum adds `"1.4.0"` (1.3.0 plus the two items below; 1.1.0 to 1.3.0 stay valid).
2. New optional **top-level** property `trustStrip` (not under `shell`, because `shell` is copied into the browser and
   this setting is keyed by ring-fence codes, which must stay on the server, FS §9.6):

```json
"trustStrip": {
  "description": "New in 1.4.0 (F-050 FR-017, Q1). Read by the backend only; never copied to the browser. One plain-words phrase per (ring fence, sensitivity) pair. A missing row gives the fixed fallback 'Only people with access to these records can see this.'",
  "type": "object",
  "additionalProperties": false,
  "required": ["whoCanSee"],
  "properties": {
    "whoCanSee": {
      "type": "array", "maxItems": 12,
      "items": {
        "type": "object", "additionalProperties": false,
        "required": ["ringFence", "sensitivity", "phrase"],
        "properties": {
          "ringFence": {"enum": ["network", "retail-facing", "network-and-retail-facing", "hub-wide"]},
          "sensitivity": {"enum": ["general", "sensitive", "restricted"]},
          "phrase": {"$ref": "#/$defs/contentValueShort"}
        }
      }
    }
  }
}
```

   Loader rules (`services/bff/src/config/environment-profile.ts`): each (ringFence, sensitivity) pair at most once;
   a phrase containing "scope" or any ring-fence code (case-insensitive) is refused with "The setting
   trustStrip.whoCanSee must not name a scope." An `if` rule limits `trustStrip` to `schemaVersion` 1.4.0.
3. `$defs.tokenOverrides` adds the new **semantic colour** tokens as `hexColour` (`color.border`, `color.focus.ring`,
   `color.avatar.background`, `color.chart.category.1` to `.8`, `color.chart.sequence.1` to `.5`) and keeps
   `additionalProperties: false`; no other new token is overridable (T-08). The description's "Only the 19 FS 9.2 token
   names" becomes "the overridable tokens of the design-token catalogue".
4. Fixtures: `tests/fixtures/environment-profiles/simulated.json`, `simulated-local.json` and the UST profile gain
   `trustStrip` with 12 neutral placeholder phrases (`status: placeholder`); `second-brand.json` gains overrides for the
   new colours (brand switch test, FR-005).

## Compatibility and rollback

Parts B and C are additive for readers. Rolling back F-050: remove `trustStrip` and the new overrides from profiles
first, then restore the three F-010 files from `50ae1a1`. No stored data changes.

## Tests (contract-first, before code)

TS-01 parses the three schemas, validates the package's generated token document against 2.0.0, each fixture profile
against 1.4.0, and refuses: a `--base-` override, a `trustStrip` phrase containing "scope", `trustStrip` in a 1.3.0
profile, a non-hex chart override.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/010-web-app-shell/contracts/design-tokens.schema.json` | F-010 | `3e23a186c317` |
| `specs/010-web-app-shell/contracts/contrast-report.schema.json` | F-010 | `3b5fd2b2caf4` |
| `specs/010-web-app-shell/contracts/environment-profile.schema.json` | 1.1.0–1.3.0 | `faa57637f12e` |
| `specs/050-design-system-and-modern/spec.md` | G2-approved | `4a1df4f60cc9` |
