# Independent review: plan gate

Pass: 1

Blocking findings: 1

Reviewed against E02 (architecture plan) and E03 (security threat), `prompts/author-self-check.md` (Plan and checklist), and `spec.md` as it stands.

**Spec changes since G2 (first item):** none. `spec.md` hashes to `8278dd7878a7`, which is the value the plan cites and the G2 record approved. `check_gate.py --gate G2 --feature 026-accountability-view` passed in this review (WVR-001 noted). I relied on that record and did not ask for an earlier pack. G3 was not checked, as it is the gate under review.

**Not run:** I did not parse the OpenAPI file with a YAML or JSON parser, because running Python needed approval that was not given. Instead I read the whole file and confirmed that every cross-file `$ref` target exists by name in F-006, F-013, F-014, F-021 and F-023 contracts (`RequestId`, `NoStore`, `RetryAfter`, `HubUserToken`, `Problem`, `Sensitivity`, `PageSize`, `Cursor`, `HubUserRef`, `Date`, `RoleRef`, `DueState`). The plan's P5 row stays Open, with TS-01 as the first task. That is honest.

## Blocking
- `data-model.md` §5 (`column` row), `contracts/accountability-bff.openapi.yaml` (`ColumnFilter`, `StatusFilter`), `ADR-F026-03` decision 5, `research.md` R-04, `plan.md` DEC-F026-01: **"Show all <n> in the table" can open a different set than the n it states.** The board applies `status` to each column, so its column total follows the status filter. The link opens `arrange=column&column=<c>`, and under the rule "with `column`, `status` is not applied" the table then lists every item of that column. For most status values the two sets are equal. They differ for `due-soon`: the board's Open column holds only the due-soon commitments (for example 3), but the link opens the whole Open column (for example 31 items, since due-soon commitments sit in Open). A sibling case is any `status` chosen alongside a column of another type. The plan adopted "status is ignored" only to make the Closed column's link work under the default `all-open`. That breaks FR-009 ("n counted only over items the user may open", the table "filtered to that column") and Story 3 sc. 3 (the same filters apply). It also means TS-09 and the answer key would encode a count that does not match the rows shown. Fix: change the rule so `column` replaces `status` only where `status` is `all-open`, and applies `status` in every other case. Or make "Show all" on the Closed column send `status=all`. Then update data-model §5, the OpenAPI `ColumnFilter` and `StatusFilter` text, ADR-F026-03 decision 5, R-04, DEC-F026-01 and the A2 sequence in architecture §20.4. Add a TS-09 row for `status=due-soon` with `column=open`.

## Worth fixing
1. **Threat model has no row for the cursor** (`threat-model.md` STRIDE; `plan.md` lists `accountability-query.ts` "cursor binding" and CR-F026-03 builds a "cursor key"). A cursor replayed by another user, or edited, could bypass the access decision made on page 1. Add a threat with a control (cursor bound to user and parameters, as F-013 RDC) and a pass and fail test. Also add an unknown, repeated or oversized query-parameter case to T-11 or T-12, so the "no undeclared properties" rule is tested for inputs as well as replies.
2. **Mock confusion (E03 check 10) is not stated.** `threat-model.md` should say in one line that F-026 adds no mock, that mock tokens work only on mocks, and that the records mock is not deployed to a client. Today this is only implied by "no new mock rule".
3. **`package.json` is changed but not listed.** `plan.md` Commands adds a new script `test:perf:accountability` and extends `generate:api-types`, and the generated `accountability-types.ts` follows. The "Source code" tree and the Simplicity check do not list `package.json`. Add it, so the approver sees every changed shared file. The extended script is not a new dependency, so no ADR is needed.
4. **Speed claim rests on a mock.** The default view makes up to about 31 sequential store pages (`data-model.md` §8). That passes quick checks on the records mock, but the real store's latency is unknown. WVR-PERF-01 covers the 95% measure, and TS-24 counts calls, which is good. Add one line in `nfr-verification-plan.md` saying that sandbox timing is a person's run (the calls could be issued in parallel if it is slow). Label this ADVISORY.
5. **Logging reads more than is shown** (`threat-model.md` Residual risks). Up to 1,000 rows per table are read, so every restricted row is logged even when it is not on the page. This is disclosed and errs on the side of more logging, so it is not blocking. Ask the security lead to confirm it when approving the plan.
6. **UI address names differ from contract names.** `accountability-screens-ui.md` UI-02 uses `view=table` with `column`. The contract uses `arrange=column` with `column`. State the mapping in one line, so the task author does not invent a second one.
7. **Counts differ between spec and plan.** Spec A-01 says 260, 176 and 118 rows. The plan says 132, 98 and 59 items "Observed". They are rows against distinct items (the spec says so), and the plan's 138, 108 and 65 are consistent with the added 6, 10 and 6. No change needed. Say "distinct items" in the plan's Scale row to avoid a later reader's doubt.

## Checked and found sound
- **Requirement map (E02 1):** every FR-001 to FR-020, NFR-001 to NFR-003 and SC-001 to SC-010 maps to a component and a TS row. TS-01 to TS-24 exist in `test-strategy.md` and each names a failing-first reason.
- **Constitution check (E02 2, 11):** P1 to P21 are all listed. Every `GTE-…` id cited exists in `governance/gates/gate-catalogue.yaml` (checked all 27 ids). Open items are named and not passed: P5, D14 (OI-F026-01), REG-003 (OI-F026-02), E09 for pack text (OI-F026-03), and the 95% speed measure (WVR-PERF-01).
- **No new technology (E02 3, 10):** no package, service or ADR-worthy option beyond the three ADRs. The Simplicity check ties each addition to a requirement.
- **Cost and rollback (E02 4):** `cost-model.md` states zero with its reason, names the cost owner, and the rollback is specific (revert the merge, regenerate pack 2.16.0, no migration).
- **Views (E02 6):** `docs/architecture/architecture.md` §20 holds context, containers, trust boundaries, flows and four text sequences with failure paths. It uses glossary terms and catalogue ids (SYS-006, CON-08).
- **Integration (E02 7, 8, 9):** one connector (CON-08, read only, as the user), mock unchanged, no direct call (NFR-INT-06), no business record kept by custom code, and a processing-location table all in Australia or loopback.
- **Contract:** every operation lists 400, 401, 403, 429 and 503. The rate-limit text, `additionalProperties: false`, `maxItems` and bounds on every array and integer are present. Problem types are reused, and none is added. Shared parts are `$ref`'d, not copied.
- **Plan, data model and contract agree** on identifiers, spelling and values: `AccountabilityColumn`, the `status` values, `droppedFilters` 0 to 3, `complete`, the 25-per-column cap, and the 22 pack cases (6, 10, 6). The one exception is the `column`/`status` behaviour in the blocking finding.
- **Security (E03 1 to 9):** every identity acts as the signed-in user, with no service identity. The browser holds no secret. The role step runs on the server for every door, and the refusal test is TS-11. Hidden equals unknown for every filter value (T-02, TS-08). Writes are 404 with no store call (T-08, TS-10). No kept reply (T-13). The privacy table covers a new data flow (P-01 to P-06), and the per-owner number is removed by design (Q3).
- **Reuse is real:** I confirmed `PinnedGroups.tsx` always prints `title (count)` (CR-F026-01 is needed), the navigation item `accountability` is `built: false` (CR-F026-02 is needed), and `packages/commitment-rules` holds the four files the plan names. The plan's hashes for `spec.md`, F-021's `spec.md`, `due-state.ts`, `PinnedGroups.tsx` and `sys-006.json` match the files now. The `architecture.md` hash is the pre-change one and the file is modified, which the plan states.
- **Checklist:** `checklists/requirements.md` has 16 items ticked, 0 open. No `NEEDS CLARIFICATION` remains. No spec change was made, so no `spec-changes.md` is due.
- **Human-owned files:** I saw no edit to a human-owned file other than the proposed `docs/architecture/architecture.md` §20, which the plan names and the author-self-check requires.

## Decisions the approver confirms by approving

These are named decisions or assumed defaults, not blocking. None contradicts an approved source, weakens a control, or adds scope.

| ID | Default applied | Contradicts a source or weakens a control? |
|---|---|---|
| DEC-F026-01 | `status` values and sets; Closed column empty under the default; Cancelled only in the owner list; "Show as table" opens `arrange=column` | Not as such; the `column` overrides `status` clause needs the fix above |
| DEC-F026-02 | CR-F026-01 to CR-F026-04 on merged features | No; each is additive |
| DEC-F026-03 | Pack 2.17.0 cast and 22 cases | No |
| DEC-F026-04 | Order detail (`en-AU` case-insensitive owner names, "No owner" last) | No |
| DEC-F026-05 | Message wording | No |
| DEC-F026-06 | Filter values and dropped-filter handling | No; it is the stricter option |
| OI-F026-01 to -04 | Compliance, E09, sandbox hierarchy | Open and not marked passed |
