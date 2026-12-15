# Impact of tasks feedback #1

`spec.md` and every human-owned file not edited. Changed: `tasks.md` (133 tasks; notice machinery blocked by DEC-F031-01),
`plan.md` (dated addendum), `architecture/ADR-F031-07-no-notice-inputs-in-this-build.md` (new), `analysis.md` (update).
Still to write by the implementer (T005, T006): the "not built" notes on `contracts/digest-notice-job.md`,
`contracts/internal-person-status.md` and `connector-impact.md`, and the changed rows TS-13, TS-27, TS-33, TS-41, TS-43 in
`test-strategy.md`. The spec's scope coverage for FR-004 (position create), FR-009 (mover), FR-016 and SC-008 needs the
owner's record at the next spec change; spec.md was not touched.

# Impact of plan feedback #1

`spec.md` not edited. Downstream artifacts that depend on the changes:

- `tasks.md` (not yet written): TS-01 must be the first task; contract tests for `DigestChoiceView` take no `version`, and `stewardState` has six values.
- `test-strategy.md`: TS-33 (digest choice) should assert last-write-wins, with no `If-Match`; TS-43 also covers T-23 (page cap 400, 429 burst). Not edited in this revise.
- `docs/architecture/architecture.md` §31: label "awaiting G3"; relabel when G3 is decided.
- G3 pack: hashes refreshed; the YAML parse is `not run`.
