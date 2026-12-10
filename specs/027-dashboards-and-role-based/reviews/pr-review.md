# Independent review: pr gate

Pass: 1

Blocking findings: 2

Review prompt: `governance/prompts/reviews/E06-code-review.prompt.md`. Verdict: **Not ready: 1 critical (B1), 1 high (B2).**
Both are already written up as open tasks T073 and T074 (Phase 13 of `tasks.md`); neither is built.

Gate state (Observed): `check_gate.py --baseline` passed. `--gate G4` reports **STALE for `tasks.md`** (Phase 13 was
appended). It needs re-approval.

## Blocking

- **B1 (Critical; constitution P7 kept-reply rule, FR-014, FR-017, FR-020; T073).** A repeat is answered with no access
  decision.
  - `services/bff/src/reports/export-routes.ts`, `serveExport`: the kept reply is returned before `openExport` runs.
  - `services/bff/src/reports/personal-view-routes.ts`, `serveChange`, calls `once` (`services/bff/src/api/register-write-doors.ts:96-103`), which replays before `createView`, `changeView` or `deleteView` decides anything.
  - Result: a person whose right has since been removed gets 200 or 201, not a logged 403. A repeated refusal is not logged. A repeated create returns the view's name and filters. A repeated export returns no file, so no report data leaks there.
  - This contradicts constitution 1.3.0 ("a refused repeat is refused and logged"), `plan.md:117` and `plan.md:405` ("every request, a repeat included, is decided and read afresh"), and the repo's own rule in `idempotent-replies.ts`.
  - `tests/system/reports-idempotency.test.ts:17-48` asserts the wrong behaviour (no second log entry), so the suite passes.
  - Fix: decide access on every request before any kept reply is given, log a refused repeat, change those test cases, and add "right removed after first success gives 403, logged" for export, board pack and personal views.

- **B2 (High; FR-003, FR-004, US1 scenario 5; T074). Needs the product owner's decision.** The default period ends today,
  and commitments are filtered by due date.
  - `services/bff/src/reports/filters.ts`, `parseFilters` (`to = values.to ?? today`) and `areas.ts`, `countedCommitments`.
  - Under the default, a commitment can only show as Open or In progress if it is due today or has no due date. This follows from the rule, whatever the data. "This quarter" also ends today.
  - Observed: `evidence/screens/01-executive-data-light-1440.png` shows **4** outstanding commitments. The records seed holds 22 non-archived commitments that are not done (14 open, 5 in progress, 3 overdue; restricted ones included in this count).
  - The same rule drops an open risk raised, or a still-flagged escalation made, before the 12-month window. FR-004 says an escalation stays until its flag is cleared.
  - The code and the answer key follow `data-model.md` §2.2 and §2.3, so the tests pass; the rule itself does not meet FR-003 or FR-004.
  - Fix: the product owner chooses either (a) the T074 proposal (no upper bound for commitments by default; open risks and flagged escalations however old) or (b) keeping the rule and amending FR-003 and FR-004. Record it. For (a), change the data model, code, answer key and period words together.

## Worth fixing

- `governance/packs/027-dashboards-and-role-based/G5-pack.md` is out of date: it says "Ready for review. All tasks are ticked", while T073 to T079 are open (one critical), and it quotes the old `tasks.md` hash. Fix: rebuild the pack after Phase 13, or state the open tasks on its first lines.
- `connectors/reports/resilience.ts:569-623` with `reports-connector.ts`: one view makes nine parallel calls (eight tables and refresh status), each failure counts, the breaker opens at five and is shared by all users. One viewer's single throttled or slow view therefore stops dashboards for everyone for 30 s, and their next try says "unavailable", not "busy". Fix: count one failure per view, or leave per-user `throttled` out of the shared breaker. (ADVISORY; check against DEC-F027-06.)
- FR-018, T078: `export-content.ts` adds "SIMULATED DATA" only when `simulated` is true. Sandbox is not wired yet, but would omit it although FR-018 requires it. Fix: decide it from the connector mode.
- FR-017, T079: the four headline totals on screen (`apps/web/src/features/dashboards/DashboardAreas.tsx:14-22`) are in no export or board pack. They are also in no requirement. Fix: add them to the files or remove them from the screen.
- `services/bff/src/reports/ooxml/pptx.ts`, `tableFrame`: an area's table is always one slide. The notes say it overruns above about 60 rows; a client with that many organisations gets rows off the board pack slide. Fix: continue onto further slides.
- Constitution P16, data-model §11, T076: the default period (12 months) and page size (25) are constants in `filters.ts` and `dashboard-routes.ts`, not the planned settings.
- FR-023, T075: `RecordList.tsx` `useRecordViews` saves filter values without `recordTable`, so a record value would not be re-checked on reopening. Only the framework-proving list uses `RecordList`, and it passes no views client, so nothing reaches this today.
- FR-016, T077: `npm run probe` reports the reports door `not-tested`. A separate test probes it.
- `git status`: `test-results/register-duplicate-timing.json` is modified (a tracked result file; restore it) and `G6-pack.md` is untracked.
- Not run by anyone: `gitleaks` and the Spectral lint (P5). Run both before approval.
- The browser failures called "not this feature" (G5 pack §5) are Inferred; they were not run on the base branch.
- Constitution P10: several tests were never seen failing (`implementation-notes.md`, "P10 gaps for the code gate"). A person decides whether to accept this.

## Checked and found sound

- **Access rule on report rows** (`row-check.ts`): every row is re-read as the viewer; restricted, archived, removed and non-confirmed records are dropped; link rows need every record they name; a failed read gives no view. Matches data-model §4.3.
- **Identity** (FR-013): the connector refuses any caller that is not a signed-in user; there is no service-identity fallback. The browser calls only the backend.
- **Modes**: live is refused; sandbox is refused until location, permission and limit are recorded.
- **Errors and logs**: vendor text is not read; diagnostics carry names and counts; a report is not given if its log entry cannot be written.
- **Export files**: text is XML-escaped, no formula cells, no external links or macros in the writers read; the file is not kept.
- **Access model change**: the `personal-view` grant is limited to its own table in the role step and the allowed-areas answer; the other `ROLE_RIGHTS` readers I searched require `condition === "any"`.
- **Seed volumes** (counted): 36 organisations, 43 stakeholders, 194 confirmed interactions, 32 commitments and 46 risks, equal to the qualifying records in `sys-006.json`; plus 2 restricted plant rows and 2 fault fixtures; 7 row rules. The answer key has 240 figure sets (3 views × 10 viewers × 8 filter cases).
- **Scope**: no new dependency; `package.json` adds scripts only. A "How to read this change" note is present.
- **Not done by me**: I ran no tests or build, did not generate or open an export file, and did not read every line of the web styling, answer-key generator or test files. Test results are those recorded in the packs.

## Defaults applied, for the approver

| Default | Where |
|---|---|
| Personal views are offered on the full stakeholder list only (not Organisations or Risks) | implementation notes, T057 |
| "Left out" restricted count ignores role, topic and organisation filters, and uses a risk's created date | `restricted-left-out.ts` |
| A repeated export returns 200 with no file (see B1) | implementation notes, Phase 9 |
| Engager V1 starts at zero under "Me" with the seeded data | implementation notes, Phase 8 |
| Sandbox sign-in to the reporting service is not built | `sandbox-handoff.md` |
