# Impact of plan feedback #1

`spec.md` not edited. Downstream artifacts that depend on the changes:

- `tasks.md` (not yet written): TS-01 must be the first task; contract tests for `DigestChoiceView` take no `version`, and `stewardState` has six values.
- `test-strategy.md`: TS-33 (digest choice) should assert last-write-wins, with no `If-Match`; TS-43 also covers T-23 (page cap 400, 429 burst). Not edited in this revise.
- `docs/architecture/architecture.md` §31: label "awaiting G3"; relabel when G3 is decided.
- G3 pack: hashes refreshed; the YAML parse is `not run`.
