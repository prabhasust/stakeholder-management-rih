# Independent review: tasks gate

Blocking findings: 0

Pass: 2. Feature F-018, 8 Dec 2026. Checked the pass 1 findings against the changed `tasks.md` (`85b22e059c35`),
`analysis.md` and the G4 pack, and checked what the changes touched.
Verdict: **Ready for review**. All four blocking findings are fixed. Four small points remain, none of which changes what
gets built.

`check_gate.py --feature 018-capture --gate G3` passed and `check_traceability.py --feature 018 --stage tasks` passed
(Observed). The `tasks.md` and `traceability.md` hashes match the G4 pack, and `analysis.md` matches its copy
(Observed). No tests were run, because nothing is built yet.

## Earlier findings

| Pass 1 finding | State |
|---|---|
| B1: no test refused a confirm the user's access does not allow | **Fixed.** T039 has the team, level and column profile cases. T045 names F-006's create decision and `writesHiddenText`, both before `once()` |
| B2: nothing tested what a confirm or close leaves behind | **Fixed.** T039 and T050 assert the four emptied columns and the rate record. T045 and T051 name both |
| B3: no kept-reply test (P7) | **Fixed.** T022, T028, T038, T039 and T060 cover the five doors. The shared rule and T025, T032, T045, T046, T061 put the access decision before `once()` |
| B4: meeting proposal and stored body not tested | **Fixed.** T021 has the CAP-C14 review case and the stored-row scan. T019 seeds the body sentences |
| Task order | **Fixed**, by "goes green at" marks. Two "passes" lines were not updated (below) |
| "View source" on a confirmed meeting and note | **Fixed** (T039). The outcomes match `source-view.ts` |
| Other user's item, `item_closed`, stale `If-Match` | **Fixed** (T038, T039) |
| Threat T-18 limits | **Mostly fixed** (T030, T053). The page limit has no data to exceed it (below) |
| Absence tests seen to fail | **Fixed** (shared rule, T038, T077) |
| Calendar data class test | **Fixed** (T006) |
| Sandbox note | **Fixed** (T080) |
| `analysis.md` M1 to M4 and the critical count | **Fixed** |

## Blocking

None.

## Worth fixing

The implementer may only tick boxes in `tasks.md`, so these can be handled in `implementation-notes.md` without another
round.

- `tasks.md` T008 and T014: they still say "T005 passes" and "TS-10 and the limit tests pass". T005 and T012 now say
  their seeded-case assertions go green at T020. Fix: read both as "except the seeded-case assertions".
- `tasks.md` T030: "a run reads at most 20 pages" names no data with more than 20 pages, so it would pass with no limit
  built. The test port in the same sentence covers only the 20 re-reads. Fix: have the port return more than 20 pages.
- `tasks.md` T053: it uses "T054's test mail port", but T053 comes first and both are marked `[P]`. Fix: write the port
  in T053, or do T054 first.
- `tasks.md` "Implementation strategy" step 1: T035 and T036 now come before US2, but T035's tests need T032 (settings)
  and T037 (profile card). Fix: record that those assertions stay failing until then.

## For the approver

These are open in `analysis.md` and the G4 pack, and approving G4 settles them: H1 to H3 (the interims as shipped
scope) and M5 (the 4,000-character note limit).

These defaults follow the G3 approval and are not findings.

| Default | What ships |
|---|---|
| DEC-F018-27 interim | Calendar matching is built but off |
| DEC-F018-05 interim | No meeting can be saved by hand |
| DEC-F018-13 interim | No Outlook add-in, so no email can be saved from Outlook |
| OI-02, OI-10 | No app registration change; real-store owner rule not proved |
| T003 (**Proposal**) | A file removed from the email ends "could not be stored", counted, with one alert |
| T003 (**Proposal**) | New words for `matching_off` and for files not stored yet |

With these, only pasted notes and seeded items reach the inbox in a normal start.

## Checked and found sound

- The changes add no task, scope, plan or contract change (`git diff`, Observed).
- The new confirm refusals use existing code paths: `refusedAndLogged`, and F-016's create decision and hidden-text
  check.
- Status and `If-Match` checks sit inside `once()`, so an allowed repeat still gets the kept reply.
- The four emptied columns match `data-model.md` §2.2. `origin` is inside `proposedSummaryAndFields`, so it is emptied
  too.
- Traceability reports no requirement without a task and no task without a trace id.

## Sources used

| Path | Version |
|---|---|
| `specs/018-capture/tasks.md`, `analysis.md`, `governance/packs/018-capture/G4-pack.md` | Draft for G4 (working tree) |
| `specs/018-capture/review/tasks-feedback-1.md` | 8 Dec 2026 |
| `specs/018-capture/spec.md`, `data-model.md`, `test-strategy.md`, `threat-model.md`, `contracts/` (parts) | G2, G3 |
| `.specify/memory/constitution.md` (P7) | Working tree |
| `services/bff/src/api/register-write-doors.ts`, `interaction-write-doors.ts`, `interactions/source-view.ts` | Working tree |
