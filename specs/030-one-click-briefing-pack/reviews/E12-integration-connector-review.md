# Independent review: E12 integration and connector (plan gate)
Pass: 1
Feature: 030-one-click-briefing-pack

Run by an independent reviewer subagent (read-only) during plan revise 1, as the coordinator's ruling 7 (DLG-001) required. All evidence is from reading; no commands were run and contract lint was not run (DEC-F030-14). G02-A, G02-B, DEC-F030-13, DEC-F030-04 and OI-F030-03 were not re-raised.

Blocking findings: 1 (fixed in this revise; the reviewer's own verdict was "Not ready" until it was)

## Blocking
- **E12-1, the meeting-pack flow was undefined** (port file, data-model §8, §10, §12, plan integration table, ADR-F030-02): one call or one per invitee; the calendar re-read at generate; request-id coverage of the calendar mock. **Fixed**: DEC-F030-18 (one call per pack, `subjectKind` `meeting`, uuid v5 `subjectId`, `inviteeIds` ≤ 50, one event re-read behind the switch and opt-in, log target rule); port file, data-model §8, §10, §12, plan table, T-TRACE-01 and the new T-FLT-02 updated. The seed shape for `BRF-MEETING-01` to `-04` is matched on the uuid v5.

## Worth fixing (and what the author did)
- E12-2 DEC-F030-17 had no decision row: the row is in `plan.md` "Decisions and waivers" (added earlier in this revise, before the review read it).
- E12-3 candidate list had no cut order above 400: **fixed**, data-model §3 caps.
- E12-4 no retry, back-off or breaker tests for the new operation: **fixed**, T-FLT-02.
- E12-5 vendor event schema not drafted before code: **not fixed here**, stays in the first contract task with DEC-F030-14 (parse and lint first); the port file's prose is the contract until then. For the approver.
- E12-6 sequence diagrams omit CON-11 retry, sign-in and 429 lines: **not changed here**; `docs/architecture/architecture.md` is outside this revise's file list. They are as F-019 and F-006. For the approver.
- E12-7 N1 and `checkSources` ordering: **fixed**, data-model §11 now states where the guarantee comes from.
- E12-8 CR-F030-01 wording "(security lead)": noted; DEC-F030-02 is shown as Proposed in the decisions table.
- E12-9 mock before connector in task order: for the tasks stage (AST-14 first); this revise does not change `tasks.md`.

## Checked and found sound
- Catalogue entries, patterns and IA-01 rows for every touchpoint; no direct call; no new Graph scope; vendor names stay in `connectors/assistant/`; BFF contract classes and refusals; five fault modes tested; processing locations honest; simulated only; no OT or market systems; mocks are early warning only; request ids and idempotency; synchronous call justified.
