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

# Impact of pr feedback #4

`spec.md` and every human-owned file not edited. Downstream artefacts that depend on this round:

- `data/synthetic/**` (pack 2.31.0) is rebuilt: earlier rows unchanged, 146 `PACK-DQ-*` rows. Anything that fingerprints the pack must be re-recorded; `tests/fixtures/messaging-seed/seeds-before.json` was.
- G5 pack must state OI-F031-PACK-01 (the red counts and the rows they need), OI-F031-S3 (T-DM-08 against CR-F031-02), OI-F031-DEC01, the RS-39 renumbering note (F-022 uses RS-38 to RS-44), the T139 lens reading (R5) and the CR-F031-03 diff.
- `records-mock-rules` (T-MCK-03), `canonical-model`, `record-validation-reference` and `admin-migration` carry F-031 edits; the owners of those features should see them at merge.
- `docs/architecture` and `docs/release-notes/f-031.md`: any line that says F-031 changes earlier rows is out of date; not checked line by line (**not run**).
- `tasks.md`: T115 stays open. T139 and T143 are the per-task commits named in `implementation-notes.md`.
