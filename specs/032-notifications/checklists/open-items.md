# Open items after the plan stage (F-032)

Each item has options, a recommendation (the most restrictive workable option, DLG-001), an owner and the gate by which it
is decided. None is marked satisfied. The integration catalogue, the permission register and the standards are
human-owned: this file drafts wording; it edits none of them.

## Blocking the plan gate

### OI-F032-SVC-TEAMS — list the Teams send as a no-user service use of SYS-003 (G2 condition: G3 does not pass while open)

- **Fact (Observed)**: `integration-catalogue.yaml` 2.7.0 line 81, SYS-003 `acts_as: "signed-in user"`. F-012's job
  runner refuses a job declaring `identityByConnector: {"CON-04": "service"}` unless the row's `acts_as` contains the job's
  listed-use words (`services/background/src/domain/job.ts:113`), so the job cannot start until this is closed.
- **Options**: (A) add a named service use to SYS-003; (B) keep `signed-in user` and drop Teams delivery (in-hub only),
  which leaves FS-NOT-01 to FS-NOT-04 and FS-NOT-07 met only in the hub; (C) make SYS-003 `service` for everything,
  which widens the tab and transcript uses too.
- **Recommendation**: (A), with this wording for the catalogue owner to add to SYS-003 `acts_as` (the job checks the
  words "the notification send"):
  > `signed-in user; one service use with no user present: the notification send (F-032), which sends one activity
  > notification to one hub user, holding only the kind of notification in words and a link to that user's in-hub
  > notification list; no record fact, title, name or date; no read of any Teams content (D19, NFR-SEC-A11, MS-32)`
- **Owner**: catalogue owner (architect) and security lead. **Gate**: before G3 passes.

## Before the tasks gate (G4)

### OI-F032-SVC-OUTBOX — list the notification job's SYS-006 use

- **Fact**: SYS-006 `acts_as` lists the directory sync and the commitment reminder read only (**Observed** line 142).
- **Recommendation**: add, with the job's listed words "the notification delivery use":
  > `a third service use with no user present: the notification delivery use (F-032). It reads only srih_notification
  > rows that are pending, sending, held aside or of unknown outcome, and only their id, eventKey, kind, recordTable,
  > record, recipient, raisedOn, teamsAllowed, teamsState, scope and sensitivity; it changes only teamsState,
  > notSentReason and teamsSentOn, by a conditional update; it creates srih_notification rows for commitment reminders
  > only; it reads only the user, kind and teams columns of srih_notificationchoice for the recipients it sends to. It
  > reads no business record (D18, D19, NFR-SEC-A11, MS-18)`
- **Until listed**: the `notification-send` job is refused at registration; rows are still written and shown in the hub.
- **Owner**: catalogue owner and security lead. **Gate**: before G4.

### OI-F032-CONSULTED — add the consulted relationship to SYS-006's reminder read

- **Fact**: the listed read names "the informed relationship" only (**Observed**); the approved spec (A-03, FR-002) needs
  consulted users for overdue reminders.
- **Recommendation**: change "the informed relationship" to "the consulted and informed relationships" in SYS-006
  `acts_as`. **Until then**: Story 1 scenarios 9 and 10 are not satisfied (T-REM-09 and T-REM-10 run as expected-blocked),
  and CR-F032-03's reader change is not switched on.
- **Owner**: catalogue owner; product owner. **Gate**: before G4.

## Before the code gate (G5)

| ID | Question | Recommendation (applied as the interim) | Owner |
|---|---|---|---|
| OI-F032-RACE | Accept the one-call window after a claim (RR-01, ADR-F032-03) | Accept: the message is content-free and the window ≤ 30,000 ms | Security lead |
| DEC-F032-09 | Which scopes are ring-fenced (A-07, OI-F032-RESTRICTED) | `["retail-facing"]`; an unreadable setting means every scope | Compliance owner |
| DEC-F032-11 | List retention (P-01) | 30 days, the F-035 feed window | Compliance owner |

## Unchanged from the spec

OI-01 (Teams permission in the register, security lead, before any non-simulated use), OI-02 (recipient identifier class
in SYS-003, catalogue owner), OI-03 (SYS-003 residency, before sandbox), OI-05, OI-F032-EMAIL, OI-F032-RESTRICTED,
OI-F032-SVC-CAPTURE, OI-F032-SECALERT, OI-F032-R2CARRIERS: owners and due points as in `spec.md`.

## Checklist items

`checklists/requirements.md` (the spec checklist) has no unticked item (**Observed**). No item is carried here from it.

## Sources used

As `plan.md` "Sources used".
