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
- `docs/architecture/architecture.md` §32: label "awaiting G3"; relabel when G3 is decided.
- G3 pack: hashes refreshed; the YAML parse is `not run`.

# Impact of pr feedback #4

`spec.md` and every human-owned file not edited. Downstream artefacts that depend on this round:

- `data/synthetic/**` (pack 2.32.0) is rebuilt: earlier rows unchanged, 146 `PACK-DQ-*` rows. Anything that fingerprints the pack must be re-recorded; `tests/fixtures/messaging-seed/seeds-before.json` was.
- G5 pack must state OI-F031-PACK-01 (the red counts and the rows they need), OI-F031-S3 (T-DM-08 against CR-F031-02), OI-F031-DEC01, the RS-46 renumbering note (F-022 uses RS-45 to RS-44), the T139 lens reading (R5) and the CR-F031-03 diff.
- `records-mock-rules` (T-MCK-03), `canonical-model`, `record-validation-reference` and `admin-migration` carry F-031 edits; the owners of those features should see them at merge.
- `docs/architecture` and `docs/release-notes/f-031.md`: any line that says F-031 changes earlier rows is out of date; not checked line by line (**not run**).
- `tasks.md`: T115 stays open. T139 and T143 are the per-task commits named in `implementation-notes.md`.

# Impact of pr feedback #5

`spec.md` and every human-owned file not edited. Downstream artefacts that depend on this round:

- `tests/integration/record-model-behaviour.test.ts` T-DM-08 is an earlier feature's test (F-005/F-006 record model, shared-code owner); one assertion changed under CR-F031-02, named in the PR reading note.
- G5 pack must state, for each FR-025 count, the spec number and the built number (the table in `implementation-notes.md`), OI-F031-PACK-01, OI-F031-DEC01, the earlier-feature files still red because F-031's people are visible to earlier lists (the export "15 against 11" is `leftOutRowCount`, not a column count), the RS-46 renumbering note, the T139 lens reading and the CR-F031-03 diff.
- `docs/release-notes/f-031.md`: not checked this round (**not run**); it must not say F-031 changes earlier rows or that T115 is met.
- **pr-feedback-6 (DEC-F031-PACK-01, closes OI-F031-PACK-01):** the three bullets above are superseded. FR-025 counts are met over PACK-DQ rows (256 items); earlier keys (migration, role lens, relationship, activity) gain only F-031's rows, guarded by `data-quality-earlier-keys.test.ts`; earlier tests edited: `activity-pack`, `relationship-pack`, `role-lens-earlier-filters`, two timeouts. `spec.md` FR-025 wording changes at the next spec revision. T115 is ticked on the coordinator's measurements (2226 and 2241 ms, within 40 store calls); the release notes may say it is met.
- (superseded, see above) `tasks.md`: T115 stays open (cold `view=all` 3.07 s on this machine against 3000 ms; 24 store calls against 40). Per-task commits are listed in `implementation-notes.md`.
