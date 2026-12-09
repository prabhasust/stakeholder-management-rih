b = 'specs/027-dashboards-and-role-based/'


def sub(f, old, new):
    p = f if f.startswith('docs') else b + f
    s = open(p).read()
    assert old in s, (f, old[:60])
    open(p, 'w').write(s.replace(old, new, 1))


sub('data-model.md', '''### 4.3 Second check of every row (`row-check.ts`; P7 "twice-checked", as F-006 `secondCheck`)

A row is kept only when:''', '''### 4.3 Second check of every row (`row-check.ts`; P7 "twice-checked", as F-006 `secondCheck`)

The second check is made on the record's **current** scope, sensitivity and state, read as the viewer at the moment of
the request (FR-010). It never relies on the values the report row carried as of the last refresh. Two steps:

1. **Live re-read** (`row-check.ts`, batching as `report-names.ts`). From the rows the service returned, take the
   distinct record ids by kind: `organisationId` (`account`), `stakeholderId` (`contact`), `interactionId`
   (`srih_interaction`), `commitmentId` (`srih_commitment`), `riskId` (`srih_risk`). Read them through F-006
   `listRecords` as the viewer (`whereIn` 100 ids a call, `fields: [id, scope, sensitivity, state, removal]`), which
   applies `canSee` live. A row whose record id the store does not return (now outside the viewer's scope or clearance,
   raised to a level the viewer lacks, deleted or unreadable) is dropped and recorded as the diagnostic
   `access.mismatch`. For every row whose record is returned, the store's `scope`, `sensitivity` and state **replace**
   the row's own before step 2. A store read that fails gives the `unavailable` outcome (§4.1), never a view from the
   row values alone (fail closed).
2. **Row rules.** A row is kept only when:''')
sub('data-model.md', '''the diagnostic `access.mismatch` (as F-006 does, **Observed** `access-reads.ts:69`). A row whose''', '''the diagnostic `access.mismatch` (as F-006 does, **Observed** `access-reads.ts:69`). Titles, subjects and dates shown in
drill-through, export and board pack are the row's own text, and a row survives only if its record survived step 1, so a
record now closed to the viewer leaves no title. A row whose''')
sub('data-model.md', '''### 4.4 Names''', '''**Store calls** (counted for the budget, plan "Performance and reliability"): step 1 adds, per request, at most
`ceil(distinct ids / 100)` calls for each of the five kinds, run in parallel with the §4.4 reads (an organisation read
for step 1 is not read twice for §4.4). The T-PERF-01 quick check counts the calls for each view on the seeded pack
2.16.0 and fails above this formula. A drill-through page repeats the reads (FR-015: nothing kept); an export or board
pack makes them once.

### 4.4 Names''')
sub('data-model.md', '''**"Counted"** means a row that: passed the hub's second check (§4.3);''', '''**"Counted"** means a row whose record passed the hub's second check on its current values (§4.3);''')

sub('threat-model.md', '''- Figures lag the store until the next refresh (DEC-F027-21); the hub's second check uses the row's scope and level as of
  the refresh, so a record that rose in sensitivity since the refresh may still be counted (not shown by name or
  content) until the next refresh. The second check cannot see a newer level without a store read per row.
''', '''- Counts of changed content lag the store until the next refresh (DEC-F027-21). Access does not lag: the hub re-reads
  each row's record as the viewer on every request (data-model §4.3), so a record raised in level or moved to a scope
  the viewer lacks adds nothing and leaves no title (T-RF-03).
''')
sub('threat-model.md', 'Hub second check of every row with F-006 `canSee`, sensitivity, class, state (`row-check.ts`, DEC-F027-08)', 'Hub second check of every row on the record\'s current scope, level and state, re-read as the viewer on every request (data-model §4.3), with F-006 `canSee`, class and state (`row-check.ts`, DEC-F027-08)')
sub('threat-model.md', '| T-RF-01; T-SBX-01 (by a person) | Pass: 0 rows outside', '| T-RF-01, T-RF-03; T-SBX-01 (by a person) | Pass: 0 rows outside')

sub('plan.md', 'and the hub\'s second check of every row with F-006\'s `canSee` (`row-check.ts`);', 'and the hub\'s second check of every row with F-006\'s `canSee` on the record\'s **current** scope, level and state, re-read as the viewer at the moment of the request (`row-check.ts`; a row the store no longer returns is dropped);')
sub('plan.md', 'T-RF-01, T-RF-02, T-RFP-01, T-CAN-01, T-PV-02 |', 'T-RF-01, T-RF-02, T-RF-03, T-RFP-01, T-CAN-01, T-PV-02 |')
sub('plan.md', '''- **As the viewer, twice-checked**: every reporting call carries the viewer's token (the service applies its row rules);
  the hub then keeps a row only if F-006's `canSee` allows it,''', '''- **As the viewer, twice-checked, live**: every reporting call carries the viewer's token (the service applies its row
  rules); the hub then re-reads the current scope, sensitivity and state of every row's record id as the viewer (F-006
  `listRecords`, `whereIn` 100) and drops any row the store no longer returns, so a level raised or a scope changed after
  the last refresh takes effect on the next request, in figures, drill-through, export and board pack (§4.3). It keeps a
  row only if F-006's `canSee` allows it on those current values,''')
sub('plan.md', 'names and "Me" reads batched (`whereIn` 100) |', 'names, "Me" and the second-check re-read batched (`whereIn` 100): the re-read adds at most `ceil(ids / 100)` store calls for each of five record kinds, in parallel (data-model §4.3) |')
sub('plan.md', 'a planted-delay run (mock `slow`) makes the check fail |', 'a planted-delay run (mock `slow`) makes the check fail; the store calls of each view are counted and must not pass the §4.3 formula (quick check only) |')
sub('plan.md', '| FR-010 | CON-10 as the viewer + `row-check.ts` + `areas.ts` | T-RF-01, T-AREA-01, T-AREA-03 |', '| FR-010 | CON-10 as the viewer + `row-check.ts` (live re-read) + `areas.ts` | T-RF-01, T-RF-03, T-AREA-01, T-AREA-03 |')
sub('plan.md', 'Choices from counted rows only; hidden = unknown | T-FILT-03, T-CAN-01 |', 'Choices from counted rows only; hidden = unknown; record level and scope re-read live | T-FILT-03, T-CAN-01, T-RF-03 |')
sub('plan.md', '| DEC-F027-08 | The hub checks every row again and drops what F-006 would not show (§4.3) |', '| DEC-F027-08 | The hub re-reads every row\'s record as the viewer at the moment of the request and drops what F-006 would not show (§4.3); the refresh-time values are not trusted |')
sub('plan.md', '| DEC-F027-21 | Figures equal the app\'s own counts when no record changed since the last refresh;', '| DEC-F027-21 | Counts equal the app\'s own counts when no record changed since the last refresh (counts only: access is decided live and never lags);')
sub('plan.md', '- **Rollback**: revert the F-027 merge commit. This removes', '- **Rollback**: revert the F-027 merge commit, then restore CR-F027-03\'s additive access-log detail keys in a follow-up commit (below). The revert removes')
sub('plan.md', '''only if CR-F027-03's pattern is kept; reverting it makes those entries fail the schema, so CR-F027-03 is kept on a
  rollback (the keys are additive).''', '''only if CR-F027-03's pattern is kept; reverting it makes those entries fail the schema, so the follow-up commit
  restores that pattern (the keys are additive).''')

sub('docs/architecture/architecture.md', 'Revert the F-027 merge commit. This removes', 'Revert the F-027 merge commit, then restore CR-F027-03\'s additive access-log detail keys in a follow-up commit. The revert removes')
sub('docs/architecture/architecture.md', '''No tenant or cloud resource changes. CR-F027-03's additive access-log detail keys are kept
on a rollback so entries already written stay valid.''', '''No tenant or cloud resource changes. The follow-up commit restores CR-F027-03's additive
access-log detail keys so entries already written stay valid.''')
sub('docs/architecture/architecture.md', '| second check of every row (`row-check.ts`, F-006 `canSee`); nothing kept (FR-015) |', '| second check of every row on the record\'s current scope and level, re-read as the viewer per request (`row-check.ts`, F-006 `canSee`); nothing kept (FR-015) |')
sub('ring-fencing-residency.md', 'SYS-008 row rules as the viewer + hub second check (`canSee`,', 'SYS-008 row rules as the viewer + hub second check on the record\'s current scope, level and state re-read as the viewer (`canSee`,')
sub('research.md', '''- **Decision (DEC-F027-08)**: `row-check.ts` keeps a row only if F-006's `canSee(viewer, scope, sensitivity)` allows it''', '''- **Decision (DEC-F027-08)**: `row-check.ts` first re-reads each row's record as the viewer (F-006 `listRecords`,
  `whereIn` 100) and drops a row the store no longer returns, so FR-010's "at the moment of the request" holds; it then
  keeps a row only if F-006's `canSee(viewer, scope, sensitivity)` on the current values allows it''')
sub('test-strategy.md', '| T-CAN-01 |', '| T-RF-03 | FR-010, FR-007, FR-017, FR-020; SC-001 | security | `tests/security/reports-live-recheck.test.ts` | **Written first; fails before the code.** After the reporting seed\'s refresh, one record\'s sensitivity is raised above the viewer\'s clearance and another is moved to a scope the viewer lacks (through the records store, no reseed). For V1 and V4: the view figures, every drill page, the xlsx and docx exports and the board pack hold neither record (no count, no title, no id) while a control record is still shown; the dropped rows are recorded as `access.mismatch`; a failing store read gives 503, not a view | Pass: neither record in any reply or file. Fail: one |\n| T-CAN-01 |')
print('ok')
